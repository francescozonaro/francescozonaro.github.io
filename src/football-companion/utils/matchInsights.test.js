import { describe, expect, it } from "vitest";
import { extractMatchSummary, findComeback } from "./matchInsights";

const match = (home, away) => ({
  finished: true,
  home: { score: home },
  away: { score: away },
});
const goal = (isHomeGoal) => ({ isHomeGoal });

describe("findComeback", () => {
  it("finds a win after trailing", () => {
    const goals = [
      goal(false),
      goal(false),
      goal(true),
      goal(true),
      goal(true),
    ];
    expect(findComeback(match(3, 2), goals)).toEqual({
      winnerIsHome: true,
      deficit: 2,
    });
  });
  it("ignores winning after trailing by only one", () => {
    expect(
      findComeback(match(2, 1), [goal(false), goal(true), goal(true)]),
    ).toBeNull();
  });
  it("ignores a lead that was never lost and draws", () => {
    expect(
      findComeback(match(2, 1), [goal(true), goal(false), goal(true)]),
    ).toBeNull();
    expect(findComeback(match(1, 1), [goal(false), goal(true)])).toBeNull();
  });
});

describe("extractMatchSummary", () => {
  it("keeps the momentum values by minute", () => {
    const data = {
      content: { momentum: { main: { data: [{ minute: 0, value: 5 }] } } },
    };
    expect(extractMatchSummary(data)).toEqual({ momentum: [5] });
  });
  it("returns no momentum when FotMob has none", () => {
    expect(extractMatchSummary({})).toEqual({ momentum: [] });
  });
});
