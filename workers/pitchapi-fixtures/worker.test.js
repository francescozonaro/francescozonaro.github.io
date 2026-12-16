import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./worker";

afterEach(() => vi.unstubAllGlobals());

const ENV = { PITCHAPI_API_KEY: "secret" };
const reply = (body, status = 200) => () =>
  Promise.resolve({ ok: status < 400, status, json: async () => body });
const call = (query, init, env = ENV) =>
  worker.fetch(new Request(`https://w.example/${query}`, init), env);

describe("pitchapi-fixtures worker", () => {
  it("answers 400 with CORS when no date is given", async () => {
    const res = await call("");
    expect(res.status).toBe(400);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  it("answers CORS preflight without calling PitchAPI", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("?date=2026-11-29", { method: "OPTIONS" });
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the day's matches with the API key and caches them 30 seconds", async () => {
    const fetchMock = vi.fn(reply({ data: { date: "2026-11-29", matches: [] } }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("?date=2026-11-29");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.pitchapi.dev/v1/date/2026-11-29");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "X-API-KEY": "secret" });
    expect(fetchMock.mock.calls[0][1].cf).toEqual({
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 30, "300-599": 0 },
    });
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=30");
    expect(await res.json()).toEqual({ date: "2026-11-29", matches: [] });
  });

  it("rejects a malformed date without calling PitchAPI", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const bad of ["1", "20261129", "2026-11-29&x=1", "../x"]) {
      expect((await call(`?date=${encodeURIComponent(bad)}`)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes PitchAPI's error status through, uncached", async () => {
    vi.stubGlobal("fetch", reply({ error: { code: "RATE_LIMITED" } }, 429));
    const res = await call("?date=2026-11-29");
    expect(res.status).toBe(429);
    expect(res.headers.get("Cache-Control")).toBeNull();
    expect((await res.json()).error).toMatch(/429/);
  });

  it("answers 500 when the API key secret is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await call("?date=2026-11-29", undefined, {})).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
