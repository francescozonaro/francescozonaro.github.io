import { describe, expect, it } from "vitest";
import { clockGoals, dialLayout, edgeFraction, goalFraction, hotMinute, minuteEdge } from "./goalClock";

const match = { id: "m_1", home: { name: "A", score: 2 }, away: { name: "B", score: 1 } };
const goal = (time, extra = {}) => ({ time, scorer: "X", isOwnGoal: false, ...extra });
const clock = (times) => clockGoals([match], { m_1: times.map((t) => goal(t)) });

describe("clockGoals", () => {
  it("gives stoppage time slots of its own, and stacks goals of the same slot", () => {
    const goals = clock([45.03, 45, 12, 45.03, 90.02]);
    expect(goals.map((g) => [g.label, g.row])).toEqual([["12", 0], ["45", 0], ["45+3", 0], ["45+3", 1], ["90+2", 0]]);
    expect(goals[0].match).toBe("A 2–1 B");
  });

  it("puts extra-time goals in the 90+ slots", () => {
    expect(clock([105]).map((g) => g.label)).toEqual(["90+15"]);
    expect(clock([140]).map((g) => g.label)).toEqual(["90+15"]); // capped
  });

  it("ignores an 'added' on a minute that has no stoppage time", () => {
    expect(clock([30.02]).map((g) => g.label)).toEqual(["30"]);
  });

  it("stacks across matches and skips matches without details", () => {
    const goals = clockGoals([match, { ...match, id: "m_2" }, { ...match, id: "m_3" }], {
      m_1: [goal(80)],
      m_2: [goal(80)],
    });
    expect(goals.map((g) => g.row)).toEqual([0, 1]);
  });
});

describe("hotMinute", () => {
  it("finds the slot with the most goals", () => {
    const hot = hotMinute(clock([10, 87, 87, 87, 30, 30]));
    expect([hot.label, hot.count]).toEqual(["87", 3]);
  });

  it("is null when every goal has its own slot", () => {
    expect(hotMinute(clock([10, 20, 45.01, 45.02]))).toBeNull();
  });
});

describe("dial layout", () => {
  it("has a default stoppage stretch, widened to fit a late goal", () => {
    expect(dialLayout(clock([10]))).toEqual({ first: 5, second: 8, slots: 103 });
    expect(dialLayout(clock([45.07, 90.1]))).toEqual({ first: 7, second: 10, slots: 107 });
  });

  it("places minutes in order around the dial, stoppage between the halves", () => {
    const layout = dialLayout([]);
    const at = (time) => goalFraction(clock([time])[0], layout);
    const order = [1, 45, 45.01, 45.05, 46, 90, 90.01].map(at);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(minuteEdge(46, layout)).toBe(51); // 46th minute starts after 5 stoppage slots
    expect(edgeFraction(0, layout)).toBeGreaterThan(0); // the gap before kickoff
    expect(edgeFraction(layout.slots, layout)).toBeLessThan(1);
  });
});
