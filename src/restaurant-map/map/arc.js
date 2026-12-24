// A gentle curve between two screen points, always bulging upwards. `control`
// is the control point of a quadratic curve.
export function arcBetween(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const bend = dx < 0 ? -0.2 : 0.2;
  return {
    control: { x: (from.x + to.x) / 2 + dy * bend, y: (from.y + to.y) / 2 - dx * bend },
  };
}
