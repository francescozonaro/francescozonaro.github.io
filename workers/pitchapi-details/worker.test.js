import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./worker";

afterEach(() => vi.unstubAllGlobals());

const ENV = { PITCHAPI_API_KEY: "secret" };
const call = (query) => worker.fetch(new Request(`https://w.example/${query}`), ENV);
// Answers each PitchAPI path from `byPath`; a missing path is a 404.
const stubPitch = (byPath) => {
  const fetchMock = vi.fn((url) => {
    const data = byPath[new URL(url).pathname.replace("/v1", "").split("/").pop()];
    return Promise.resolve(
      data === undefined
        ? { ok: false, status: 404, json: async () => ({ error: {} }) }
        : { ok: true, status: 200, json: async () => ({ data }) },
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("pitchapi-details worker", () => {
  it("answers 400 with CORS when matchId is missing", async () => {
    const res = await call("");
    expect(res.status).toBe(400);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  it("rejects a malformed matchId without calling PitchAPI", async () => {
    const fetchMock = stubPitch({});
    for (const bad of ["abc", "5840289", "m_1&x=1", "m_", "t_abc"]) {
      expect((await call(`?matchId=${encodeURIComponent(bad)}`)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("flattens and merges events, shots and momentum, cached for 30 seconds", async () => {
    const fetchMock = stubPitch({
      events: { events: ["e"] },
      shots: { periods: [{ shots: ["a"] }, { shots: ["b"] }] },
      momentum: { points: ["m"] },
    });
    const res = await call("?matchId=m_32GhsV");
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual([
      "https://api.pitchapi.dev/v1/matches/m_32GhsV/events",
      "https://api.pitchapi.dev/v1/matches/m_32GhsV/momentum",
      "https://api.pitchapi.dev/v1/matches/m_32GhsV/shots",
    ]);
    expect(fetchMock.mock.calls[0][1].cf.cacheTtlByStatus).toEqual({ "200-299": 30, "300-599": 0 });
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=30");
    expect(await res.json()).toEqual({ events: ["e"], shots: ["a", "b"], momentum: ["m"] });
  });

  it("returns null for shots and momentum a league has no coverage for", async () => {
    stubPitch({ events: { events: ["e"] } });
    const res = await call("?matchId=m_32GhsV");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ events: ["e"], shots: null, momentum: null });
  });

  it("fails with PitchAPI's status when the events are missing", async () => {
    stubPitch({ shots: {} });
    expect((await call("?matchId=m_32GhsV")).status).toBe(404);
  });

  it("answers a player's or a league's country from their profile", async () => {
    const fetchMock = stubPitch({ p_abc: { country_code: "BRA" }, l_abc: { country_code: "JPN" }, p_none: {} });
    expect(await (await call("?matchId=p_abc")).json()).toEqual({ country: "BRA" });
    expect(await (await call("?matchId=l_abc")).json()).toEqual({ country: "JPN" });
    expect(await (await call("?matchId=p_none")).json()).toEqual({ country: null });
    expect(fetchMock.mock.calls.map(([url]) => url)).toContain("https://api.pitchapi.dev/v1/players/p_abc");
    expect(fetchMock.mock.calls.map(([url]) => url)).toContain("https://api.pitchapi.dev/v1/leagues/l_abc");
  });
});
