import { describe, expect, it } from "vitest";
import { describeShot, longestGoal, summarizeShots } from "./shotMap";

describe("summarizeShots", () => {
  it("counts shots, on target (saved + goals), goals and xG", () => {
    const shot = (result, xg) => ({ result, xg });
    expect(
      summarizeShots([shot("goal", 0.5), shot("saved", 0.25), shot("off", 0.25), shot("off", 0)]),
    ).toEqual({ total: 4, onTarget: 2, goals: 1, xg: 1 });
  });
  it("is all zeros with no shots", () => {
    expect(summarizeShots([])).toEqual({ total: 0, onTarget: 0, goals: 0, xg: 0 });
  });
});

describe("describeShot", () => {
  const shot = {
    who: "Elmas",
    matchLabel: "Atalanta 3–0 Genoa",
    min: 28,
    result: "goal",
    xg: 0.04,
    xgot: 0.08,
    body: "RightFoot",
    situation: "RegularPlay",
  };

  it("writes who, where, when, how likely and how", () => {
    expect(describeShot(shot)).toEqual({
      title: "Elmas",
      match: "Atalanta 3–0 Genoa",
      result: "28′ · Goal",
      xg: "xG 0.04 · xGOT 0.08",
      how: "right foot · regular play",
    });
  });
  it("copes with a missing player, xGOT, body and situation", () => {
    const d = describeShot({ ...shot, who: null, xgot: null, body: null, situation: null, result: "off" });
    expect(d).toMatchObject({ title: "Unknown player", xg: "xG 0.04", how: "", result: "28′ · Off target" });
  });
});

describe("longestGoal", () => {
  it("finds the goal furthest from the middle of the goal", () => {
    const near = { result: "goal", x: 100, y: 34 };
    const far = { result: "goal", x: 75, y: 34 };
    const missed = { result: "off", x: 40, y: 34 };
    expect(longestGoal([near, missed, far])).toEqual({ shot: far, metres: 30 });
  });

  it("is null without goals", () => {
    expect(longestGoal([{ result: "saved", x: 90, y: 30 }])).toBeNull();
  });
});
