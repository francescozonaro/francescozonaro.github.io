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
    const data = { momentum: [{ minute: 0, value: 5 }] };
    expect(extractMatchSummary(data, "t_h").momentum).toEqual([5]);
  });
  it("returns no momentum when the league has none (null)", () => {
    expect(extractMatchSummary({ momentum: null }, "t_h").momentum).toEqual([]);
  });

  const shot = (o) => ({
    event_type: "Miss",
    team_id: "t_h",
    player: { id: "p_1", name: "Rossi" },
    shot_type: "RightFoot",
    situation: "RegularPlay",
    x: 90.04,
    y: 30,
    expected_goals: 0.1,
    expected_goals_on_target: null,
    minute: 5,
    ...o,
  });

  it("shrinks shots to what the map draws", () => {
    const { shots } = extractMatchSummary(
      { shots: [shot({}), shot({ event_type: "Goal", team_id: "t_a" }), shot({ event_type: "AttemptSaved" }), shot({ event_type: "Post" })] },
      "t_h",
    );
    expect(shots.map((s) => s.result)).toEqual(["off", "goal", "saved", "off"]);
    expect(shots.map((s) => s.home)).toEqual([true, false, true, true]);
    expect(shots[0]).toEqual({
      x: 90,
      y: 30,
      home: true,
      result: "off",
      xg: 0.1,
      xgot: null,
      min: 5,
      who: "Rossi",
      body: "RightFoot",
      situation: "RegularPlay",
    });
  });
  it("leaves out own goals and shots without coordinates", () => {
    const { shots } = extractMatchSummary(
      { shots: [shot({ event_type: "OwnGoal" }), shot({ x: undefined }), shot({})] },
      "t_h",
    );
    expect(shots).toHaveLength(1);
  });
  it("has null shots when the league has no shotmap, and none for an empty list", () => {
    expect(extractMatchSummary({ shots: null }, "t_h").shots).toBeNull();
    expect(extractMatchSummary({ shots: [] }, "t_h").shots).toEqual([]);
  });
});
