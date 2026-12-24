// Cloudflare Worker: the saved places of the Taste Map. Each passkey (sent
// as a Bearer token) opens its own separate map, shared by everyone who knows it.
// The MAPS secret is the only list of maps, passkeys with their homes, as JSON:
// {"passkey": [{ "lat", "lng" }, ...], ...}. Upper and lower case are the same
// everywhere in it. Homes are called Home 1, Home 2... in that order. The passkey is also the name of the database, so changing one starts an
// empty map.
//   GET /?ping        -> { ok: true }, no passkey needed (Status page)
//   GET /             -> { places: [...] }, homes first
//   PUT / {place}     -> adds or replaces the restaurant with that id
//   DELETE /?id=<id>  -> removes it
// More than 30 requests a minute from one visitor get a 429 (see wrangler.jsonc).
// Every change answers with the full, updated list. Nothing here is cached:
// each person must see the other's changes.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

const ID = /^[\w-]{1,40}$/;

// Keeps only the known fields; null when any of them is not valid.
export function parsePlace(input) {
  const { id, kind, name, address, lat, lng, tried } = input ?? {};
  const inRange = (n, max) => Number.isFinite(n) && Math.abs(n) <= max;
  const valid =
    typeof id === "string" &&
    ID.test(id) &&
    kind === "restaurant" &&
    typeof name === "string" &&
    name.trim() !== "" &&
    name.length <= 100 &&
    typeof address === "string" &&
    address !== "" &&
    address.length <= 300 &&
    inRange(lat, 90) &&
    inRange(lng, 180) &&
    typeof tried === "boolean";
  return valid ? { id, kind, name: name.trim(), address, lat, lng, tried } : null;
}

// Ignores upper/lower case and the space phone keyboards add at the end.
const normalize = (passkey) => passkey.trim().toLowerCase();

const isHome = (home) => Number.isFinite(home?.lat) && Number.isFinite(home.lng);

// Map of passkey -> homes, or null when the secret is missing or malformed.
function readMaps(secret) {
  try {
    const maps = Object.entries(JSON.parse(secret.toLowerCase()));
    const valid = ([passkey, homes]) =>
      normalize(passkey) !== "" && homes.length > 0 && homes.every(isHome);
    if (maps.length === 0 || !maps.every(valid)) return null;
    return new Map(maps.map(([passkey, homes]) => [normalize(passkey), homes]));
  } catch {
    return null;
  }
}

// The passkey sent with the request. The page URL-encodes it, since headers
// cannot carry every character.
function sentPasskey(request) {
  const [scheme, value = ""] = (request.headers.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer") return "";
  try {
    return normalize(decodeURIComponent(value));
  } catch {
    return "";
  }
}

// The database, one per map. One stored key per place, so two people saving different
// places at the same time never overwrite each other.
export class Places {
  constructor(ctx) {
    this.storage = ctx.storage;
  }

  async fetch(request) {
    if (request.method === "PUT") {
      const place = parsePlace(await request.json().catch(() => null));
      if (!place) return reply({ error: "Invalid place" }, 400);
      await this.storage.put(place.id, place);
    } else if (request.method === "DELETE") {
      const id = new URL(request.url).searchParams.get("id") ?? "";
      if (!ID.test(id)) return reply({ error: "Invalid id" }, 400);
      await this.storage.delete(id);
    } else if (request.method !== "GET") {
      return reply({ error: "Method not allowed" }, 405);
    }
    return reply({ places: [...(await this.storage.list()).values()] });
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: HEADERS });
    const maps = readMaps(env.MAPS);
    if (!maps) return reply({ error: "MAPS is missing or not valid" }, 500);
    if (new URL(request.url).searchParams.has("ping")) return reply({ ok: true });

    // Counts right passkeys too: otherwise the one lucky guess would still get through.
    const visitor = request.headers.get("CF-Connecting-IP") ?? "";
    const { success } = await env.LIMITER.limit({ key: visitor });
    if (!success) return reply({ error: "Too many requests" }, 429);

    const passkey = sentPasskey(request);
    const homes = maps.get(passkey);
    if (!homes) return reply({ error: "Wrong passkey" }, 401);
    const res = await env.PLACES.get(env.PLACES.idFromName(passkey)).fetch(request);
    if (!res.ok) return res;
    const { places } = await res.json();
    const numbered = homes.map(({ lat, lng }, i) => ({
      id: `home-${i + 1}`,
      kind: "home",
      name: `Home ${i + 1}`,
      lat,
      lng,
    }));
    return reply({ places: [...numbered, ...places] });
  },
};
