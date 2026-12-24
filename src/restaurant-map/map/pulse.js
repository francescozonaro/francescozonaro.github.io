export const PERIOD = 8000; // ms between two pulses on the same line
const TRAVEL = 0.65; // share of that spent moving; the rest is a pause

export const PULSE_WIDTH = 0.22; // reach of the glow on each side, as a share of the line

// Where the middle of the glow is: 0 = home, 1 = restaurant, a bit outside both
// while it fades in and out, null during the pause. `phase` (0 to 1) shifts it.
export function pulsePosition(time, phase = 0) {
  const progress = ((time / PERIOD + phase) % 1) / TRAVEL;
  if (progress >= 1) return null;
  const eased = progress * progress * (3 - 2 * progress);
  return -PULSE_WIDTH + eased * (1 + 2 * PULSE_WIDTH);
}
