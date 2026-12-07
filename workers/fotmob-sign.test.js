import { afterEach, expect, it, vi } from "vitest";
import { fotmobFetch, signFotmob } from "./fotmob-sign";

afterEach(() => vi.useRealTimers());

it("signs the exact URL the way FotMob's web app does", () => {
  vi.useFakeTimers();
  vi.setSystemTime(1796044215903);
  // Token captured from a real FotMob request for this URL and timestamp.
  const oldBuild = {
    foo: "production:66e53892bcbf0e219c73b9d2fc3055bd94578da8",
    buildTime: "1796041337414",
    secret: "3a608811d55c0fbb5b5c6e4f327660e63065581579558922c41a146ac77f2c0d",
  };
  expect(signFotmob("/api/data/matchDetails?matchId=5749765", oldBuild)).toBe(
    "eyJib2R5Ijp7InVybCI6Ii9hcGkvZGF0YS9tYXRjaERldGFpbHM/bWF0Y2hJZD01NzQ5NzY1IiwiY29kZSI6MTc5NjA0NDIxNTkwMywiZm9vIjoicHJvZHVjdGlvbjo2NmU1Mzg5MmJjYmYwZTIxOWM3M2I5ZDJmYzMwNTViZDk0NTc4ZGE4IiwiYnVpbGRUaW1lIjoiMTc5NjA0MTMzNzQxNCJ9LCJzaWduYXR1cmUiOiIzN0NEQTU4RDNCRTkyM0E5Njk3MTVGRkE3MUEwRDk1QiJ9",
  );
});

it("on 401, re-reads the signing values from FotMob's bundle and retries once", async () => {
  const secret = "ab".repeat(32);
  const bundle = `x={url:e,foo:"production:new",buildTime:"123"};u(\`\${JSON.stringify(n)}${secret}\`)`;
  const responses = [
    { status: 401 },
    { text: async () => 'src="/_next/static/chunks/pages/_app-abc.js"' },
    { text: async () => bundle },
    { status: 200 },
  ];
  const fetchMock = vi.fn(async () => responses.shift());
  vi.stubGlobal("fetch", fetchMock);
  const res = await fotmobFetch("/api/data/matches?date=20261205");
  expect(res.status).toBe(200);
  const token = JSON.parse(atob(fetchMock.mock.calls[3][1].headers["x-mas"]));
  expect(token.body.foo).toBe("production:new");
  vi.unstubAllGlobals();
});

it("does not refresh again within a minute of the last refresh, and survives a failed refresh", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.now() + 10 * 60_000); // past the cooldown left by the test above
  const fetchMock = vi.fn(async (url) =>
    String(url).includes("/api/") ? { status: 401 } : Promise.reject(new Error("down")),
  );
  vi.stubGlobal("fetch", fetchMock);
  // refresh fails: FotMob's 401 comes back instead of a thrown error
  expect((await fotmobFetch("/api/data/matches?date=20261205")).status).toBe(401);
  const calls = fetchMock.mock.calls.length;
  // inside the cooldown: no refresh attempt, just the one signed call
  expect((await fotmobFetch("/api/data/matches?date=20261205")).status).toBe(401);
  expect(fetchMock.mock.calls.length).toBe(calls + 1);
  vi.unstubAllGlobals();
});
