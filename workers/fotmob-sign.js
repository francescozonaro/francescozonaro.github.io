// FotMob rejects API calls without a signed `x-mas` header (401, "x-mas-rejected").
// Their web app builds it as base64({body, signature}) where signature is the
// upper-case MD5 of JSON(body) + a fixed secret, and `url` must be the exact
// path+query being requested. `foo`, `buildTime` and the secret come from their
// web bundle (_next/static/chunks/pages/_app-*.js, search "x-mas").
// The pinned values below are only a starting point: fotmobFetch re-reads them
// from the live bundle whenever FotMob answers 401, so new builds heal themselves.
import { createHash } from "node:crypto";

const PINNED = {
  foo: "production:edf0a35fc44505537e6c0141bc19582a03ffb240",
  buildTime: "1796391363542",
  secret: "b0373f4d0743707732472d658ccc12ff7577eca80b90710e21b9b814883c99ea",
};
let params = PINNED; // lives as long as the Worker isolate

export function signFotmob(pathAndQuery, { foo, buildTime, secret } = params) {
  const body = { url: pathAndQuery, code: Date.now(), foo, buildTime };
  const signature = createHash("md5").update(JSON.stringify(body) + secret).digest("hex").toUpperCase();
  return btoa(JSON.stringify({ body, signature }));
}

// Scrapes the current foo/buildTime/secret out of FotMob's web bundle.
export async function loadFotmobParams() {
  const home = await (await fetch("https://www.fotmob.com/", { headers: { "User-Agent": "Mozilla/5.0" } })).text();
  const chunk = home.match(/_next\/static\/chunks\/pages\/_app-[^"]+\.js/)?.[0];
  if (!chunk) throw new Error("FotMob _app bundle not found");
  const js = await (await fetch(`https://www.fotmob.com/${chunk}`)).text();
  const [, foo, buildTime] = js.match(/foo:"([^"]+)",buildTime:"(\d+)"/) ?? [];
  const [, secret] = js.match(/\$\{JSON\.stringify\(\w+\)\}([0-9a-f]{64})/) ?? [];
  if (!foo || !buildTime || !secret) throw new Error("FotMob signing values not found in bundle");
  return { foo, buildTime, secret };
}

// A refresh costs 2 extra FotMob requests, so at most one per minute per Worker:
// if FotMob keeps answering 401 we must not hammer it on every call.
const REFRESH_COOLDOWN_MS = 60_000;
let lastRefreshAt = 0;

// fetch() against FotMob with a signed x-mas header; on 401, refresh the values once and retry.
export async function fotmobFetch(path, init = {}) {
  const call = () =>
    fetch(`https://www.fotmob.com${path}`, {
      ...init,
      headers: { ...init.headers, "x-mas": signFotmob(path) },
    });
  const response = await call();
  if (response.status !== 401 || Date.now() - lastRefreshAt < REFRESH_COOLDOWN_MS) return response;
  lastRefreshAt = Date.now();
  try {
    params = await loadFotmobParams();
  } catch {
    return response; // callers report FotMob's 401 instead of our internal error
  }
  return call();
}
