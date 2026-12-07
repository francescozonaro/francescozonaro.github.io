import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./worker";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const call = (query) => worker.fetch(new Request(`https://w.example/${query}`));
const stubFotmob = (response) => {
  const fetchMock = vi.fn(() => Promise.resolve(response));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("fotmob-details worker", () => {
  it("answers 400 with CORS when matchId is missing", async () => {
    const res = await call("");
    expect(res.status).toBe(400);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  it("rejects a malformed matchId without calling FotMob", async () => {
    const fetchMock = stubFotmob({ ok: true, json: async () => ({}) });
    for (const bad of ["abc", "1&x=1", "12345678901"]) {
      expect((await call(`?matchId=${encodeURIComponent(bad)}`)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("caches a good answer for 30 seconds, upstream and for clients", async () => {
    const fetchMock = stubFotmob({ ok: true, json: async () => ({ a: 1 }) });
    const res = await call("?matchId=5840289");
    expect(fetchMock.mock.calls[0][1].cf).toEqual({
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 30, "300-599": 0 },
    });
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=30");
    expect(await res.json()).toEqual({ a: 1 });
  });

  it("asks FotMob for the same URL inside a 30 second window, a new one after", async () => {
    vi.useFakeTimers();
    const fetchMock = stubFotmob({ ok: true, json: async () => ({}) });
    vi.setSystemTime(new Date("2026-11-29T12:00:00Z")); // start of a window
    await call("?matchId=1");
    vi.setSystemTime(new Date("2026-11-29T12:00:20Z"));
    await call("?matchId=1");
    vi.setSystemTime(new Date("2026-11-29T12:00:31Z"));
    await call("?matchId=1");
    const urls = fetchMock.mock.calls.map((c) => c[0]);
    expect(urls[0]).toBe(urls[1]);
    expect(urls[2]).not.toBe(urls[0]);
  });

  it("passes FotMob's error status through and sends no cache header", async () => {
    stubFotmob({ ok: false, status: 503 });
    const res = await call("?matchId=1");
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("answers 500 with the error message when the request throws", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("boom")));
    const res = await call("?matchId=1");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "boom" });
  });
});
