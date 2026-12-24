import { expect, it } from "vitest";
import { arcBetween } from "./arc";

it("bulges upwards in both directions", () => {
  const left = { x: 0, y: 100 };
  const right = { x: 200, y: 100 };
  expect(arcBetween(left, right).control).toEqual({ x: 100, y: 60 });
  expect(arcBetween(right, left).control).toEqual({ x: 100, y: 60 });
});
