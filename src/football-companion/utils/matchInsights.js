// Per-match numbers for the Remuntadas widget, read from the same FotMob
// details payload as the goal events.

// FotMob's momentum by minute (positive = home on top). Empty for leagues
// without momentum coverage.
export function extractMatchSummary(data) {
  const momentum = (data?.content?.momentum?.main?.data || []).map(
    (d) => d.value,
  );
  return { momentum };
}

const MIN_COMEBACK_DEFICIT = 2;

// The side that won after trailing by at least MIN_COMEBACK_DEFICIT goals, or
// null. Replays the goals in order, so it needs the full goal list.
export function findComeback(match, goals) {
  if (!match.finished || !Array.isArray(goals)) return null;
  const homeWon = match.home.score > match.away.score;
  const awayWon = match.away.score > match.home.score;
  if (!homeWon && !awayWon) return null;

  let home = 0;
  let away = 0;
  let deficit = 0;
  goals.forEach((g) => {
    if (g.isHomeGoal) home += 1;
    else away += 1;
    deficit = Math.max(deficit, homeWon ? away - home : home - away);
  });
  return deficit >= MIN_COMEBACK_DEFICIT
    ? { winnerIsHome: homeWon, deficit }
    : null;
}
