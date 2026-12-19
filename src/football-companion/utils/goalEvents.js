const PITCH_LENGTH_M = 105;
const PITCH_WIDTH_M = 68;
const LONG_RANGE_THRESHOLD_M = 25;
const DELTA_THRESHOLD = 0.4;
const GREAT_FINISH_MAX_XG = 0.06;

function shotDistanceFromGoal(x, y) {
  const dx = x - PITCH_LENGTH_M;
  const dy = y - PITCH_WIDTH_M / 2;
  return Math.hypot(dx, dy);
}

function sanitizeScorer(raw) {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes("tbd")) return null;
  return raw;
}

function formatScorer(event) {
  const scorer = sanitizeScorer(event.player?.name);
  if (!scorer) return null;
  if (event.is_own_goal) return `${scorer} (OG)`;
  if (event.is_penalty) return `${scorer} (P)`;
  return scorer;
}

function getShotTelemetry(shot, { isOwnGoal, isPenalty }) {
  if (!shot || typeof shot.x !== "number" || typeof shot.y !== "number") {
    return {
      isLongRange: false,
      isPenalty,
      distance: null,
      x: null,
      y: null,
      crossY: null,
      crossZ: null,
      xg: null,
      xgot: null,
      delta: null,
      isGreatFinish: false,
    };
  }

  const { x, y } = shot;
  const distance = shotDistanceFromGoal(x, y);
  const xg = typeof shot.expected_goals === "number" ? shot.expected_goals : null;
  const xgot =
    typeof shot.expected_goals_on_target === "number"
      ? shot.expected_goals_on_target
      : null;
  const delta = xg !== null && xgot !== null ? xgot - xg : null;
  const isLongRange = isOwnGoal ? false : distance >= LONG_RANGE_THRESHOLD_M;

  return {
    isLongRange,
    isPenalty,
    distance,
    x,
    y,
    // Where the shot crossed the goal line (y along it, z up), in metres.
    crossY: typeof shot.goal_crossed_y === "number" ? shot.goal_crossed_y : null,
    crossZ: typeof shot.goal_crossed_z === "number" ? shot.goal_crossed_z : null,
    xg,
    xgot,
    delta,
    // Long-range goals always count, whatever the xG numbers say.
    isGreatFinish:
      isLongRange ||
      (!isOwnGoal &&
        !isPenalty &&
        delta !== null &&
        delta >= DELTA_THRESHOLD &&
        xg !== null &&
        xg < GREAT_FINISH_MAX_XG),
  };
}

// 45+3 -> 45.03, so it sorts before 46 (adding the minutes would give 48).
function sortableMinute(min, added) {
  return min + (added ?? 0) / 100;
}

// The goal's shot is the unused Goal shot by the same player, nearest in time.
function takeGoalShot(event, goalShots) {
  const id = event.player?.id;
  let best = -1;
  goalShots.forEach((shot, i) => {
    if (!id || shot.player?.id !== id) return;
    const gap = Math.abs(shot.minute - event.minute);
    if (best < 0 || gap < Math.abs(goalShots[best].minute - event.minute)) best = i;
  });
  return best < 0 ? undefined : goalShots.splice(best, 1)[0];
}

function cleanScorerName(scorerName) {
  return scorerName.replace(/\s*\((?:OG|P|\d+′?)\)/gi, "").trim();
}

export function getRedditSearchUrl(scorerName) {
  const cleanName = cleanScorerName(scorerName);
  return `https://www.reddit.com/r/soccer/search/?q=${encodeURIComponent(cleanName)}&restrict_sr=1&sort=new`;
}

export function getXSearchUrl(scorerName) {
  const cleanName = cleanScorerName(scorerName);
  return `https://x.com/search?q=${encodeURIComponent(cleanName)}&f=live`;
}

export function getGoalSearchLinks(scorerName) {
  if (!scorerName) return [];
  return [
    { type: "reddit", url: getRedditSearchUrl(scorerName) },
    { type: "x", url: getXSearchUrl(scorerName) },
  ];
}

// data = the details Worker's { events, shots, momentum }. The events say who
// scored and when; the shotmap (missing for some leagues) adds the shot's
// distance and xG. PitchAPI's event team_id is the team the goal counts for,
// own goals included.
export function extractGoalEvents(data, homeId) {
  const goalShots = (data?.shots || []).filter((s) => s.event_type === "Goal");
  const goals = (data?.events || [])
    .filter((e) => e.event_type === "goal")
    .map((event) => {
      const isOwnGoal = !!event.is_own_goal;
      const isPenalty = !!event.is_penalty;
      const shot = takeGoalShot(event, goalShots);
      return {
        scorer: formatScorer(event),
        scorerId: event.player?.id ?? null,
        teamId: event.team_id,
        time: sortableMinute(event.minute, event.minute_added),
        timeStr: event.minute_added
          ? `${event.minute}+${event.minute_added}`
          : `${event.minute}`,
        isOwnGoal,
        isHomeGoal: event.team_id === homeId,
        ...getShotTelemetry(shot, { isOwnGoal, isPenalty }),
      };
    });

  return goals.sort((a, b) => a.time - b.time);
}

// PitchAPI sometimes hasn't posted every goal event yet, or hasn't backfilled
// the shot coordinates. Data is complete once there is an event per goal in
// the scoreline, each has a scorer and - when the league has a shotmap at all
// (expectShots) - coordinates too.
export function isDetailsComplete(goals, totalGoals, expectShots) {
  return (
    goals.length === totalGoals &&
    goals.every((g) => g.scorer) &&
    (!expectShots ||
      goals.every((g) => typeof g.x === "number" && typeof g.y === "number"))
  );
}
