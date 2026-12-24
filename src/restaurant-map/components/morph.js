export const TRIGGER = 96; // px to drag before letting go does the action
export const SETTLE_MS = 300; // how long the shape takes to shrink back into the dot
const DOT = 8;

// 0 before `from`, 1 after `to`, easing in between
function ease(value, from, to) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// The status dot of a row dragged `offset` px to the right. It stretches with
// the finger, then grows into a button. `progress` is 1 once letting go counts.
export function morph(offset) {
  const x = Math.max(0, offset);
  const progress = Math.min(1, x / TRIGGER);
  const height = DOT + 28 * ease(progress, 0.05, 0.75);
  return {
    progress,
    width: DOT + x,
    height,
    radius: height / 2 + (4 - height / 2) * ease(progress, 0.45, 1),
    label: ease(progress, 0.6, 0.95), // opacity, there is no room for it before
  };
}
