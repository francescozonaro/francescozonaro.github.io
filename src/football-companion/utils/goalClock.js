// Numbers behind the goal clock. The dial has a slot for every minute, and
// stoppage time has slots of its own: 1..45, then 45+1, 45+2..., then 46..90,
// then 90+1, 90+2...; so a 45+3 goal does not pile onto the 45th minute.

export const MIN_STOPPAGE_SLOTS = { first: 5, second: 8 };
export const MAX_STOPPAGE_SLOTS = 15;
const GAP_SLOTS = 2; // empty space at the top, for the kickoff

// Where a goal sits on the dial, from its sortable time (45+3 -> 45.03).
// Goals past the 90th minute (extra time) take the 90+ slots.
function place(time) {
  const minute = Math.floor(time);
  const added = Math.round((time - minute) * 100);
  if (minute > 90) return { minute: 90, added: Math.min(minute - 90, MAX_STOPPAGE_SLOTS) };
  if (minute < 1) return { minute: 1, added: 0 };
  return { minute, added: minute === 45 || minute === 90 ? added : 0 };
}

const label = ({ minute, added }) => (added ? `${minute}+${added}` : `${minute}`);

// The day's goals, one per goal, with `row` = how many goals came before it in
// the same slot (the dial stacks them outward).
export function clockGoals(matches, detailsMap) {
  const perSlot = {};
  return matches
    .flatMap((m) =>
      (detailsMap[m.id] ?? []).map((g) => {
        const slot = place(g.time);
        return {
          ...slot,
          label: label(slot),
          order: slot.minute + slot.added / 100,
          scorer: g.scorer,
          isOwnGoal: g.isOwnGoal,
          match: `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`,
        };
      }),
    )
    .sort((a, b) => a.order - b.order)
    .map((g) => ({ ...g, row: (perSlot[g.label] = (perSlot[g.label] ?? -1) + 1) }));
}

// The slot with the most goals, or null when no slot has more than one.
export function hotMinute(goals) {
  const best = goals.reduce((top, g) => (g.row > top.row ? g : top), { row: 0 });
  return best.row > 0 ? { ...best, count: best.row + 1 } : null;
}

// How many slots the two stoppage stretches get: a default, widened to fit the
// day's latest goal of each.
export function dialLayout(goals) {
  const widest = (minute, base) =>
    Math.min(MAX_STOPPAGE_SLOTS, Math.max(base, ...goals.filter((g) => g.minute === minute).map((g) => g.added)));
  const first = widest(45, MIN_STOPPAGE_SLOTS.first);
  const second = widest(90, MIN_STOPPAGE_SLOTS.second);
  return { first, second, slots: 90 + first + second };
}

// Position on the dial, as a fraction of the full turn (0 = top, clockwise),
// of an edge between slots (0 = kickoff, `layout.slots` = the final whistle).
export function edgeFraction(edge, layout) {
  return (edge + GAP_SLOTS / 2) / (layout.slots + GAP_SLOTS);
}

// The edge a minute ends on: 45 ends the first half's regular time, 46 starts
// after the first stoppage stretch.
export function minuteEdge(minute, layout) {
  return minute <= 45 ? minute : minute + layout.first;
}

// A goal sits in the middle of its slot.
export function goalFraction(goal, layout) {
  const edge = goal.added
    ? (goal.minute === 45 ? 45 : 90 + layout.first) + goal.added - 0.5
    : minuteEdge(goal.minute, layout) - 0.5;
  return edgeFraction(edge, layout);
}
