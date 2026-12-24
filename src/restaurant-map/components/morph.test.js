import { expect, it } from "vitest";
import { morph, TRIGGER } from "./morph";

it("is a round dot at rest and when swiped left", () => {
  const dot = { progress: 0, width: 8, height: 8, radius: 4, label: 0 };
  expect(morph(0)).toEqual(dot);
  expect(morph(-50)).toEqual(dot);
});

it("is a full button exactly when letting go counts", () => {
  expect(morph(TRIGGER)).toEqual({ progress: 1, width: 104, height: 36, radius: 4, label: 1 });
  expect(morph(TRIGGER - 1).progress).toBeLessThan(1);
  expect(morph(TRIGGER + 20).progress).toBe(1);
});
