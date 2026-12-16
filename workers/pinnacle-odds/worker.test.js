import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { buildMatches } from "./worker";

const main = {
  id: 1,
  type: "matchup",
  status: "pending",
  isLive: false,
  startTime: "2026-11-29T11:30:00Z",
  participants: [
    { alignment: "home", name: "Udinese" },
    { alignment: "away", name: "Fiorentina" },
  ],
};
const special = (id, description, participants) => ({
  id,
  parentId: 1,
  special: { description },
  participants,
});

const matchups = [
  main,
  special(3, "Both Teams To Score?", [
    { id: 30, name: "Yes" },
    { id: 31, name: "No" },
  ]),
  special(4, "Draw No Bet", [
    { id: 40, name: "Udinese" },
    { id: 41, name: "Fiorentina" },
  ]),
  { ...main, id: 9, isLive: true },
];

const markets = [
  {
    matchupId: 1,
    period: 0,
    type: "moneyline",
    status: "open",
    prices: [
      { designation: "home", price: 220 },
      { designation: "away", price: 128 },
      { designation: "draw", price: 257 },
    ],
  },
  {
    matchupId: 1,
    period: 0,
    type: "total",
    status: "open",
    prices: [
      { designation: "over", points: 2.5, price: -133 },
      { designation: "under", points: 2.5, price: 117 },
    ],
  },
  {
    matchupId: 1,
    period: 0,
    type: "total",
    status: "open",
    prices: [
      { designation: "over", points: 2.75, price: -110 },
      { designation: "under", points: 2.75, price: -110 },
    ],
  },
  {
    matchupId: 1,
    period: 1,
    type: "moneyline",
    status: "open",
    prices: [{ designation: "home", price: 999 }],
  },
  {
    matchupId: 3,
    period: 0,
    type: "moneyline",
    prices: [
      { participantId: 30, price: -167 },
      { participantId: 31, price: 142 },
    ],
  },
  {
    matchupId: 4,
    period: 0,
    type: "moneyline",
    prices: [
      { participantId: 40, price: 131 },
      { participantId: 41, price: -153 },
    ],
  },
];

describe("buildMatches", () => {
  const [match, ...rest] = buildMatches(matchups, markets);

  it("returns only the pre-match fixture, not the live one", () => {
    expect(rest).toHaveLength(0);
    expect(match).toMatchObject({ id: 1, home: "Udinese", away: "Fiorentina" });
  });

  it("converts American odds to decimal", () => {
    expect(match.odds).toMatchObject({ 1: 3.2, X: 3.57, 2: 2.28 });
    expect(match.odds["O2.5"]).toBe(1.75);
    expect(match.odds["U2.5"]).toBe(2.17);
  });

  it("maps specials to the right selections", () => {
    expect(match.odds).toMatchObject({
      GG: 1.6,
      NG: 2.42,
      DNB1: 2.31,
      DNB2: 1.65,
    });
  });

  it("ignores untracked total lines and non full-time markets", () => {
    expect(match.odds["O2.75"]).toBeUndefined();
    expect(match.odds[1]).toBe(3.2);
  });
});

describe("worker fetch handler", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("names the leagues whose request failed instead of dropping them silently", async () => {
    // Serie A (2436) fails; every other league answers with an empty list
    vi.stubGlobal("fetch", (url) =>
      String(url).includes("/leagues/2436/")
        ? Promise.reject(new Error("rate limited"))
        : Promise.resolve({ ok: true, json: async () => [] }),
    );
    const body = await (await worker.fetch()).json();
    expect(body.failedLeagues).toEqual(["Serie A"]);
  });

  it("lists a league once even when several of its groups fail", async () => {
    vi.stubGlobal("fetch", (url) =>
      [217401, 217400].some((id) => String(url).includes(`/leagues/${id}/`))
        ? Promise.reject(new Error("down"))
        : Promise.resolve({ ok: true, json: async () => [] }),
    );
    const body = await (await worker.fetch()).json();
    expect(body.failedLeagues).toEqual(["Serie C"]);
  });

  it("reports nothing failed when everything answers", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve({ ok: true, json: async () => [] }),
    );
    expect((await (await worker.fetch()).json()).failedLeagues).toEqual([]);
  });

  describe("a league Pinnacle no longer lists", () => {
    // Pinnacle lists every league but Serie C group A (217401), and refuses that one.
    const listAll = [2627, 2436, 2438, 217400, 217399, 1980, 2630, 214101, 2196, 1842, 2036, 1977, 302451, 200719].map(
      (id) => ({ id }),
    );
    const stub = (list) =>
      vi.stubGlobal("fetch", (url) => {
        if (String(url).includes("/sports/29/leagues")) return list();
        return String(url).includes("/leagues/217401/")
          ? Promise.resolve({ ok: false, status: 401, text: async () => "No authorization token provided" })
          : Promise.resolve({ ok: true, json: async () => [] });
      });
    const ok = (data) => () => Promise.resolve({ ok: true, json: async () => data });

    it("is not reported as failed", async () => {
      stub(ok(listAll));
      expect((await (await worker.fetch()).json()).failedLeagues).toEqual([]);
    });

    it("is reported when the list itself is unavailable, so a real outage shows", async () => {
      stub(() => Promise.reject(new Error("down")));
      expect((await (await worker.fetch()).json()).failedLeagues).toEqual(["Serie C"]);
    });

    it("is reported when Pinnacle does list it", async () => {
      stub(ok([...listAll, { id: 217401 }]));
      expect((await (await worker.fetch()).json()).failedLeagues).toEqual(["Serie C"]);
    });
  });

  it("still returns 502 when every league fails", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("down")));
    expect((await worker.fetch()).status).toBe(502);
  });
});

describe("cache rule", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("caches upstream successes for 30 seconds, never errors, and says so to clients", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => [] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch();
    expect(fetchMock.mock.calls[0][1].cf).toEqual({
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 30, "300-599": 0 },
    });
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=30");
  });
});

describe("X-Upstream-Cache diagnostic", () => {
  afterEach(() => vi.unstubAllGlobals());

  const answer = (status) =>
    Promise.resolve({
      ok: true,
      headers: new Headers(status ? { "cf-cache-status": status } : {}),
      json: async () => [],
    });

  it("counts how the upstream calls were served", async () => {
    // Serie A's two calls miss, everything else hits
    vi.stubGlobal("fetch", (url) =>
      answer(String(url).includes("/leagues/2436/") ? "MISS" : "HIT"),
    );
    const res = await worker.fetch();
    expect(res.headers.get("X-Upstream-Cache")).toBe("HIT=28,MISS=2");
  });

  it("says NONE when Cloudflare sends no cache status", async () => {
    vi.stubGlobal("fetch", () => answer(null));
    const res = await worker.fetch();
    expect(res.headers.get("X-Upstream-Cache")).toBe("NONE=30");
  });
});

describe("X-Upstream-Failures diagnostic", () => {
  afterEach(() => vi.unstubAllGlobals());

  const fine = () =>
    Promise.resolve({ ok: true, headers: new Headers(), json: async () => [] });

  it("says none when every call worked", async () => {
    vi.stubGlobal("fetch", fine);
    expect((await worker.fetch()).headers.get("X-Upstream-Failures")).toBe("none");
  });

  it("names the failing call, its status and the start of the body", async () => {
    vi.stubGlobal("fetch", (url) =>
      String(url).includes("/leagues/2436/matchups")
        ? Promise.resolve({
            ok: false,
            status: 429,
            headers: new Headers(),
            text: async () => "slow down\nplease",
          })
        : fine(),
    );
    const res = await worker.fetch();
    expect(res.headers.get("X-Upstream-Failures")).toBe(
      "/leagues/2436/matchups 429 slow down?please",
    );
    expect((await res.json()).failedLeagues).toEqual(["Serie A"]);
  });

  it("names a call that threw instead of answering", async () => {
    vi.stubGlobal("fetch", (url) =>
      String(url).includes("/leagues/2438/markets/straight")
        ? Promise.reject(new Error("Network connection lost"))
        : fine(),
    );
    expect((await worker.fetch()).headers.get("X-Upstream-Failures")).toBe(
      "/leagues/2438/markets/straight Network connection lost",
    );
  });

  it("does not retry a refused call: Pinnacle keeps refusing it for seconds", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 401,
        headers: new Headers(),
        text: async () => "No authorization token provided",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await worker.fetch();
    expect(fetchMock).toHaveBeenCalledTimes(31); // one try per call, plus the league list
  });
});

describe("timeout and partial answers", () => {
  afterEach(() => vi.unstubAllGlobals());

  const fine = () =>
    Promise.resolve({ ok: true, headers: new Headers(), json: async () => [] });

  it("gives every Pinnacle call an abort signal so a hung call cannot hang the answer", async () => {
    const fetchMock = vi.fn(fine);
    vi.stubGlobal("fetch", fetchMock);
    await worker.fetch();
    expect(fetchMock.mock.calls).toHaveLength(31);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("lets clients cache a complete answer but not one with leagues missing", async () => {
    vi.stubGlobal("fetch", fine);
    expect((await worker.fetch()).headers.get("Cache-Control")).toBe("public, max-age=30");

    vi.stubGlobal("fetch", (url) =>
      String(url).includes("/leagues/2436/") ? Promise.reject(new Error("down")) : fine(),
    );
    const partial = await worker.fetch();
    expect((await partial.json()).failedLeagues).toEqual(["Serie A"]);
    expect(partial.headers.get("Cache-Control")).toBe("no-store");
  });
});
