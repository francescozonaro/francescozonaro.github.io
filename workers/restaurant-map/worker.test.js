import { beforeEach, describe, expect, it } from "vitest";
import worker, { Places, parsePlace } from "./worker";

const PLACE = {
  id: "a1",
  kind: "restaurant",
  name: "Da Mario",
  address: "Da Mario, Via Roma, Milano",
  lat: 45.4,
  lng: 9.2,
  tried: false,
};

const HOME = { lat: 45.5, lng: 10.2 };
const OTHER_HOME = { LAT: 45.3, Lng: 9.1 };

let env;
beforeEach(() => {
  const newObject = () => {
    const stored = new Map();
    return new Places({
      storage: {
        put: async (key, value) => stored.set(key, value),
        delete: async (key) => stored.delete(key),
        list: async () => new Map(stored),
      },
    });
  };
  const objects = { "pàss word": newObject(), other: newObject() };
  env = {
    MAPS: JSON.stringify({ "Pàss Word": [HOME, OTHER_HOME], other: [HOME] }),
    LIMITER: { limit: async () => ({ success: true }) },
    PLACES: { idFromName: (name) => name, get: (id) => objects[id] },
  };
});

const call = (method, { query = "", body, passkey = "pàss word" } = {}) =>
  worker.fetch(
    new Request(`https://w.example/${query}`, {
      method,
      headers: { Authorization: `Bearer ${encodeURIComponent(passkey)}` },
      body: body && JSON.stringify(body),
    }),
    env,
  );

// The restaurants in an answer, without the homes that always come first.
const restaurants = async (res) =>
  (await (await res).json()).places.filter((p) => p.kind === "restaurant");

describe("restaurant-map worker", () => {
  it("adds, updates and deletes a place, answering the full list each time", async () => {
    expect(await restaurants(call("PUT", { body: PLACE }))).toEqual([PLACE]);
    const tried = { ...PLACE, tried: true };
    expect(await restaurants(call("PUT", { body: tried }))).toEqual([tried]);
    expect(await restaurants(call("GET"))).toEqual([tried]);
    expect(await restaurants(call("DELETE", { query: "?id=a1" }))).toEqual([]);
  });

  it("keeps each passkey's map separate", async () => {
    await call("PUT", { body: PLACE });
    expect(await restaurants(call("GET", { passkey: "other" }))).toEqual([]);
    expect(await restaurants(call("GET"))).toEqual([PLACE]);
  });

  it("answers each map's own homes, and refuses to save one", async () => {
    const homeNames = async (passkey) =>
      (await (await call("GET", { passkey })).json()).places.map((p) => p.name);
    expect(await homeNames("pàss word")).toEqual(["Home 1", "Home 2"]);
    expect(await homeNames("other")).toEqual(["Home 1"]);
    expect((await call("PUT", { body: { ...PLACE, kind: "home" } })).status).toBe(400);
  });

  it("ignores case and outer spaces in the passkey", async () => {
    for (const passkey of ["PÀSS WORD", "Pàss word "]) {
      expect((await call("GET", { passkey })).status).toBe(200);
    }
    const broken = new Request("https://w.example/", { headers: { Authorization: "Bearer %E0" } });
    expect((await worker.fetch(broken, env)).status).toBe(401);
  });

  it("refuses even the right passkey once over the limit, but still answers ping", async () => {
    env.LIMITER.limit = async () => ({ success: false });
    const res = await call("GET");
    expect(res.status).toBe(429);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect((await worker.fetch(new Request("https://w.example/?ping"), env)).status).toBe(200);
  });

  it("refuses every method without the right passkey", async () => {
    for (const method of ["GET", "PUT", "DELETE"]) {
      const body = method === "PUT" ? PLACE : undefined;
      const res = await call(method, { passkey: "nope", body });
      expect(res.status).toBe(401);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    }
    expect((await worker.fetch(new Request("https://w.example/"), env)).status).toBe(401);
    expect(await restaurants(call("GET"))).toEqual([]);
  });

  it("answers preflight and ping without a passkey", async () => {
    const preflight = await worker.fetch(new Request("https://w.example/", { method: "OPTIONS" }), env);
    expect(preflight.headers.get("Access-Control-Allow-Headers")).toContain("Authorization");
    expect((await worker.fetch(new Request("https://w.example/?ping"), env)).status).toBe(200);
  });

  it("stays closed when the maps secret is missing or malformed", async () => {
    for (const bad of [undefined, "", "plain text", "{}", '{" ":[]}', '{"a":[]}', '{"a":1}', '{"a":[{"lat":1}]}']) {
      env.MAPS = bad;
      expect((await call("GET", { passkey: "" })).status).toBe(500);
    }
  });

  it("rejects a malformed place", async () => {
    expect((await call("PUT", { body: { ...PLACE, lat: 91 } })).status).toBe(400);
    for (const bad of [
      null,
      { ...PLACE, id: "a b" },
      { ...PLACE, kind: "bar" },
      { ...PLACE, name: " " },
      { ...PLACE, name: "x".repeat(101) },
      { ...PLACE, address: "" },
      { ...PLACE, address: "x".repeat(301) },
      { ...PLACE, lng: "9" },
      { ...PLACE, tried: undefined },
    ]) {
      expect(parsePlace(bad)).toBeNull();
    }
    expect(parsePlace({ ...PLACE, extra: 1 })).toEqual(PLACE);
  });
});
