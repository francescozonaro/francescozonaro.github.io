// Numbers and wording behind the shot map, kept out of the component so they
// can be tested.

export function summarizeShots(shots) {
  const goals = shots.filter((s) => s.result === "goal").length;
  const saved = shots.filter((s) => s.result === "saved").length;
  return {
    total: shots.length,
    onTarget: goals + saved,
    goals,
    xg: shots.reduce((sum, s) => sum + s.xg, 0),
  };
}

// The goal scored from furthest away, with its distance to the middle of the
// goal in metres (pitch 105 x 68, the attacked goal at x=105), or null.
export function longestGoal(shots) {
  return shots
    .filter((s) => s.result === "goal")
    .map((shot) => ({ shot, metres: Math.hypot(105 - shot.x, 34 - shot.y) }))
    .reduce((best, g) => (!best || g.metres > best.metres ? g : best), null);
}

const RESULT_LABELS = { goal: "Goal", saved: "Saved", off: "Off target" };

// "RightFoot" -> "right foot", "FromCorner" -> "from corner"
const words = (camel) => camel.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

// The lines of a shot's tooltip.
export function describeShot(shot) {
  const xg = `xG ${shot.xg.toFixed(2)}`;
  return {
    title: shot.who ?? "Unknown player",
    match: shot.matchLabel,
    result: `${shot.min}′ · ${RESULT_LABELS[shot.result]}`,
    xg: shot.xgot != null ? `${xg} · xGOT ${shot.xgot.toFixed(2)}` : xg,
    how: [shot.body, shot.situation].filter(Boolean).map(words).join(" · "),
  };
}
