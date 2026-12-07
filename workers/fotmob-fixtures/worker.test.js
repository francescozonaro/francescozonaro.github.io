import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./worker";

afterEach(() => vi.unstubAllGlobals());

const ok = (body) => () =>
  Promise.resolve({ ok: true, json: async () => body });
const call = (query, init) =>
  worker.fetch(new Request(`https://w.example/${query}`, init));

describe("fotmob-fixtures worker", () => {
  it("answers 400 with CORS when no date is given", async () => {
    const res = await call("");
    expect(res.status).toBe(400);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  it("answers CORS preflight without calling FotMob", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("?date=20261129", { method: "OPTIONS" });
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the day's fixtures for ?date and caches them 30 seconds", async () => {
    const fetchMock = vi.fn(ok({ leagues: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("?date=20261129");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://www.fotmob.com/api/data/matches?date=20261129",
    );
    expect(fetchMock.mock.calls[0][1].cf).toEqual({
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 30, "300-599": 0 },
    });
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=30");
    expect(await res.json()).toEqual({ leagues: [] });
  });

  it("rejects a malformed date without calling FotMob", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const bad of ["1", "20261129&x=1", "../x"]) {
      expect((await call(`?date=${encodeURIComponent(bad)}`)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("has no ?matchId mode any more: match details come from fotmob-details", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("?matchId=5840289");
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes FotMob's error status through, uncached, instead of calling it a success", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve({ ok: false, status: 403, json: async () => ({ blocked: true }) }),
    );
    const res = await call("?date=20261129");
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "FotMob returned status 403" });
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("answers 500 with the error message when FotMob fails", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("boom")));
    const res = await call("?date=20261129");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "boom" });
  });
});
