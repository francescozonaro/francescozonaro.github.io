import { expect, it } from "vitest";
import { PERIOD, PULSE_WIDTH, pulsePosition } from "./pulse";

it("starts just before the home, crosses the middle, then pauses", () => {
  expect(pulsePosition(0)).toBeCloseTo(-PULSE_WIDTH);
  expect(pulsePosition(PERIOD * 0.325)).toBeCloseTo(0.5);
  expect(pulsePosition(PERIOD * 0.649)).toBeCloseTo(1 + PULSE_WIDTH, 2);
  expect(pulsePosition(PERIOD * 0.8)).toBeNull();
  expect(pulsePosition(PERIOD)).toBeCloseTo(-PULSE_WIDTH);
});
