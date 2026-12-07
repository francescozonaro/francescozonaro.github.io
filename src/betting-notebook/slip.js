import { readJsonObject } from "../utils/storage";

export const STORAGE_KEY = "betting-notebook-slip";

// Saved picks come back only if they are well formed and the match has not
// started yet, so the slip never carries finished games or old totals.
export function loadPicks(now = Date.now()) {
  return Object.fromEntries(
    Object.entries(readJsonObject(STORAGE_KEY)).filter(
      ([, p]) => typeof p?.odd === "number" && new Date(p.startTime).getTime() > now,
    ),
  );
}

// The slip in the order picks were added. Odds move, so a pick takes the
// current price when the loaded odds have it. Otherwise it keeps its saved
// price and is `stale` (once the odds have loaded), so the page can say so.
export function currentPicks(picks, leagues, oddsLoaded) {
  const byId = new Map(leagues.flatMap((l) => l.matches).map((m) => [m.id, m]));
  return Object.values(picks)
    .map((p) => {
      const fresh = byId.get(p.matchId)?.odds[p.key];
      return { ...p, odd: fresh ?? p.odd, stale: oddsLoaded && fresh === undefined };
    })
    .sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0));
}
