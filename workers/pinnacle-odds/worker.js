// Cloudflare Worker: Pinnacle's guest API rejects requests that carry a browser
// Origin header, so the Betting Notebook calls this Worker instead. One request
// returns every tracked league with its pre-match odds in decimal format.
// Unofficial, undocumented endpoint: it can change or disappear without notice.
const BASE = "https://guest.api.arcadia.pinnacle.com/0.1";

// [Pinnacle league id, display name] in display order. Entries sharing a name
// (Serie C groups, Nations League divisions) are merged into one league.
const LEAGUES = [
  [2627, "Champions League"],
  [2436, "Serie A"],
  [2438, "Serie B"],
  [217401, "Serie C"],
  [217400, "Serie C"],
  [217399, "Serie C"],
  [1980, "Premier League"],
  [2630, "Europa League"],
  [214101, "Conference League"],
  [2196, "LaLiga"],
  [1842, "Bundesliga"],
  [2036, "Ligue 1"],
  [1977, "Championship"],
  [302451, "Nations League"],
  [200719, "Nations League"],
];

const TOTAL_LINES = [2.5];

const toDecimal = (american) =>
  +(american > 0 ? american / 100 + 1 : 100 / -american + 1).toFixed(2);

// Odds keys: 1 X 2 | DNB1 DNB2 | GG NG | O2.5 U2.5
export function buildMatches(matchups, markets) {
  const marketsOf = new Map();
  for (const mk of markets) {
    if (mk.period !== 0 || (mk.status && mk.status !== "open")) continue;
    marketsOf.set(mk.matchupId, [...(marketsOf.get(mk.matchupId) ?? []), mk]);
  }
  const specialsOf = new Map();
  for (const s of matchups) {
    if (!s.parentId || !s.special) continue;
    specialsOf.set(s.parentId, [...(specialsOf.get(s.parentId) ?? []), s]);
  }

  const matches = [];
  for (const m of matchups) {
    if (m.type !== "matchup" || m.parentId) continue;
    if (m.status !== "pending" || m.isLive) continue;
    const home = m.participants.find((p) => p.alignment === "home")?.name;
    const away = m.participants.find((p) => p.alignment === "away")?.name;
    if (!home || !away) continue;

    const odds = {};
    for (const mk of marketsOf.get(m.id) ?? []) {
      if (mk.type === "moneyline") {
        for (const p of mk.prices) {
          const key = { home: "1", draw: "X", away: "2" }[p.designation];
          if (key) odds[key] = toDecimal(p.price);
        }
      } else if (mk.type === "total" && TOTAL_LINES.includes(mk.prices[0]?.points)) {
        for (const p of mk.prices) {
          const side = p.designation === "over" ? "O" : "U";
          odds[`${side}${p.points}`] ??= toDecimal(p.price);
        }
      }
    }

    for (const s of specialsOf.get(m.id) ?? []) {
      const mk = marketsOf.get(s.id)?.[0];
      if (!mk) continue;
      const names = new Map(s.participants.map((p) => [p.id, p.name]));
      for (const p of mk.prices) {
        const name = names.get(p.participantId);
        const dec = toDecimal(p.price);
        switch (s.special.description) {
          case "Both Teams To Score?":
            if (name === "Yes") odds.GG = dec;
            else if (name === "No") odds.NG = dec;
            break;
          case "Draw No Bet":
            if (name === home) odds.DNB1 = dec;
            else if (name === away) odds.DNB2 = dec;
            break;
        }
      }
    }

    if (Object.keys(odds).length === 0) continue;
    matches.push({ id: m.id, startTime: m.startTime, home, away, odds });
  }
  return matches.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

// Cache rule shared by every Worker on this site: cache the upstream response
// in Cloudflare's edge cache for 30 seconds (successes only, errors are never
// cached) and tell clients the same with Cache-Control. A request inside the
// window reuses the cached upstream answer instead of calling it again.
const CACHE_TTL_SECONDS = 30;

// `diag` collects what happened to each upstream call, so the response can say
// whether the cache works and why calls failed: `cacheStatuses` holds
// Cloudflare's cf-cache-status (HIT, MISS, ...), `failures` one line per failure.
const oneLine = (text) => text.replace(/[^\x20-\x7e]/g, "?").slice(0, 80);

// Pinnacle's guest API now and then refuses a call with 401 "No authorization
// token provided", more often when many calls arrive at once. A refused call
// keeps being refused for a few seconds (measured 1 to 7 s), so retrying it
// right away does not help: the page asks again ~10 s later instead, and by
// then the cache holds every league that worked. To avoid bursts, never have
// more than MAX_PARALLEL calls in flight.
const MAX_PARALLEL = 4;

function createLimiter(max) {
  let active = 0;
  const waiting = [];
  const next = () => {
    if (active >= max || waiting.length === 0) return;
    active += 1;
    const { task, resolve, reject } = waiting.shift();
    task()
      .then(resolve, reject)
      .finally(() => {
        active -= 1;
        next();
      });
  };
  return (task) =>
    new Promise((resolve, reject) => {
      waiting.push({ task, resolve, reject });
      next();
    });
}

async function getJson(path, diag) {
  try {
    const res = await fetch(BASE + path, {
      headers: { Accept: "application/json" },
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
      },
    });
    diag.cacheStatuses.push(res.headers?.get("cf-cache-status") ?? "NONE");
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`${res.status} ${body}`);
    }
    return await res.json();
  } catch (err) {
    diag.failures.push(`${path} ${oneLine(String(err.message))}`);
    throw err;
  }
}

// ["HIT", "HIT", "MISS"] -> "HIT=2,MISS=1"
const summarize = (statuses) =>
  Object.entries(
    statuses.reduce((n, s) => ({ ...n, [s]: (n[s] ?? 0) + 1 }), {}),
  )
    .map(([status, count]) => `${status}=${count}`)
    .join(",");

const CORS = { "Access-Control-Allow-Origin": "*" };

export default {
  async fetch() {
    const diag = { cacheStatuses: [], failures: [] };
    const limit = createLimiter(MAX_PARALLEL);
    const results = await Promise.allSettled(
      LEAGUES.map(async ([id, name]) => {
        const [matchups, markets] = await Promise.all([
          limit(() => getJson(`/leagues/${id}/matchups`, diag)),
          limit(() => getJson(`/leagues/${id}/markets/straight`, diag)),
        ]);
        return { name, matches: buildMatches(matchups, markets) };
      }),
    );

    if (results.every((r) => r.status === "rejected")) {
      return new Response(JSON.stringify({ error: "Pinnacle unavailable" }), {
        status: 502,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const byName = new Map();
    for (const r of results) {
      if (r.status !== "fulfilled" || r.value.matches.length === 0) continue;
      const { name, matches } = r.value;
      const league = byName.get(name) ?? { name, matches: [] };
      league.matches = [...league.matches, ...matches].sort((a, b) =>
        a.startTime.localeCompare(b.startTime),
      );
      byName.set(name, league);
    }

    // Say which leagues are missing because their request failed, so the page
    // can tell "no matches" apart from "couldn't load".
    const failedLeagues = [
      ...new Set(
        results.flatMap((r, i) => (r.status === "rejected" ? [LEAGUES[i][1]] : [])),
      ),
    ];

    return new Response(JSON.stringify({ leagues: [...byName.values()], failedLeagues }), {
      headers: {
        ...CORS,
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        // Diagnostic: how the upstream calls were served, e.g. "HIT=30".
        "X-Upstream-Cache": summarize(diag.cacheStatuses),
        "X-Upstream-Failures": diag.failures.length ? diag.failures.join(" | ") : "none",
      },
    });
  },
};
