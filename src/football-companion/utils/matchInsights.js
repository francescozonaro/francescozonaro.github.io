// Per-match numbers for the Remuntadas widget, read from the same details
// payload as the goal events.

const SHOT_RESULTS = { Goal: "goal", AttemptSaved: "saved" }; // the rest: off target
const round1 = (n) => Math.round(n * 10) / 10;

// The momentum by minute (positive = home on top), empty for leagues without
// momentum coverage, and the shots in the little form the shot map draws
// (null for leagues without a shotmap). Own goals are left out: they sit at
// the scorer's own goal. x/y are metres, the attacked goal is always at x=105.
export function extractMatchSummary(data, homeId) {
  const momentum = (data?.momentum || []).map((point) => point.value);
  const shots = data?.shots
    ? data.shots
        .filter(
          (s) =>
            s.event_type !== "OwnGoal" &&
            typeof s.x === "number" &&
            typeof s.y === "number",
        )
        .map((s) => ({
          x: round1(s.x),
          y: round1(s.y),
          home: s.team_id === homeId,
          result: SHOT_RESULTS[s.event_type] ?? "off",
          xg: s.expected_goals ?? 0,
          xgot: s.expected_goals_on_target ?? null,
          min: s.minute,
          who: s.player?.name ?? null,
          body: s.shot_type ?? null, // RightFoot, LeftFoot, Head...
          situation: s.situation ?? null, // RegularPlay, Penalty...
        }))
    : null;
  return { momentum, shots };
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
