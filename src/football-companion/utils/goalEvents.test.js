import { describe, expect, it } from "vitest";
import {
  extractGoalEvents,
  getGoalSearchLinks,
  getRedditSearchUrl,
  getXSearchUrl,
  isDetailsComplete,
} from "./goalEvents";

const HOME = "t_home";
const AWAY = "t_away";

function goalEvent(overrides) {
  return {
    event_type: "goal",
    team_id: HOME,
    player: { id: "p_1", name: "Player" },
    minute: 10,
    minute_added: 0,
    is_own_goal: false,
    is_penalty: false,
    ...overrides,
  };
}

function goalShot(overrides) {
  return {
    event_type: "Goal",
    player: { id: "p_1", name: "Player" },
    minute: 10,
    x: 95,
    y: 34,
    expected_goals: 0.3,
    expected_goals_on_target: 0.4,
    ...overrides,
  };
}

const run = (events, shots = []) => extractGoalEvents({ events, shots }, HOME);

describe("extractGoalEvents", () => {
  it("keeps only goal events", () => {
    const goals = run([
      goalEvent({ event_type: "yellowcard" }),
      goalEvent({ event_type: "substitution" }),
      goalEvent({}),
    ]);
    expect(goals).toHaveLength(1);
  });

  it("sorts goals by time", () => {
    const goals = run([
      goalEvent({ minute: 70 }),
      goalEvent({ minute: 20 }),
      goalEvent({ minute: 45, minute_added: 2 }),
    ]);
    expect(goals.map((g) => g.timeStr)).toEqual(["20", "45+2", "70"]);
  });

  it("puts first-half stoppage time before the second half starts", () => {
    const goals = run([
      goalEvent({ minute: 46 }),
      goalEvent({ minute: 45, minute_added: 3 }),
    ]);
    expect(goals.map((g) => g.timeStr)).toEqual(["45+3", "46"]);
  });

  it("assigns goals to the home or away side by team", () => {
    const [home, away] = run([
      goalEvent({ minute: 1 }),
      goalEvent({ minute: 2, team_id: AWAY }),
    ]);
    expect(home).toMatchObject({ isHomeGoal: true, teamId: HOME });
    expect(away).toMatchObject({ isHomeGoal: false, teamId: AWAY });
  });

  it("keeps an own goal with the team it counts for and tags the scorer", () => {
    const [goal] = run([
      goalEvent({ team_id: AWAY, is_own_goal: true, player: { id: "p_9", name: "Rossi" } }),
    ]);
    expect(goal.isHomeGoal).toBe(false);
    expect(goal.scorer).toBe("Rossi (OG)");
    expect(goal.isLongRange).toBe(false);
  });

  it("tags penalties and never flags them as great finishes", () => {
    const [goal] = run(
      [goalEvent({ is_penalty: true, player: { id: "p_1", name: "Totti" } })],
      [goalShot({ expected_goals: 0.02, expected_goals_on_target: 0.9 })],
    );
    expect(goal.scorer).toBe("Totti (P)");
    expect(goal.isPenalty).toBe(true);
    expect(goal.isGreatFinish).toBe(false);
  });

  it("flags a goal from 25m or more as long range", () => {
    const [near, far] = run(
      [
        goalEvent({ minute: 1, player: { id: "p_1", name: "A" } }),
        goalEvent({ minute: 2, player: { id: "p_2", name: "B" } }),
      ],
      [
        goalShot({ minute: 1, x: 85 }),
        goalShot({ minute: 2, x: 75, player: { id: "p_2", name: "B" } }),
      ],
    );
    expect(near.isLongRange).toBe(false);
    expect(far.isLongRange).toBe(true);
    expect(Math.round(far.distance)).toBe(30);
    expect(far.isGreatFinish).toBe(true);
    expect(near.isGreatFinish).toBe(false);
  });

  it("flags a great finish only for a big xGOT-xG gap on a low xG shot", () => {
    const p = (n) => ({ id: `p_${n}`, name: `P${n}` });
    const goals = run(
      [1, 2, 3].map((n) => goalEvent({ minute: n, player: p(n) })),
      [
        goalShot({ minute: 1, player: p(1), expected_goals: 0.03, expected_goals_on_target: 0.5 }),
        goalShot({ minute: 2, player: p(2), expected_goals: 0.2, expected_goals_on_target: 0.9 }),
        goalShot({ minute: 3, player: p(3), expected_goals: 0.03, expected_goals_on_target: 0.2 }),
      ],
    );
    expect(goals.map((g) => g.isGreatFinish)).toEqual([true, false, false]);
  });

  it("pairs two goals by the same player with their own shots", () => {
    const [first, second] = run(
      [goalEvent({ minute: 10 }), goalEvent({ minute: 80 })],
      [goalShot({ minute: 80, x: 100 }), goalShot({ minute: 10, x: 90 })],
    );
    expect([first.x, second.x]).toEqual([90, 100]);
  });

  it("drops a placeholder scorer name", () => {
    const [goal] = run([goalEvent({ player: { id: "p_1", name: "TBD" } })]);
    expect(goal.scorer).toBeNull();
  });

  it("keeps the goal without telemetry when the league has no shotmap", () => {
    for (const shots of [null, undefined, []]) {
      const [goal] = extractGoalEvents({ events: [goalEvent({})], shots }, HOME);
      expect(goal.scorer).toBe("Player");
      expect(goal.x).toBeNull();
      expect(goal.distance).toBeNull();
      expect(goal.isLongRange).toBe(false);
    }
  });

  it("returns no goals for an empty or missing response", () => {
    expect(run([])).toEqual([]);
    expect(extractGoalEvents(undefined, HOME)).toEqual([]);
  });
});

describe("isDetailsComplete", () => {
  const full = { scorer: "Rossi", x: 90, y: 30 };

  it("is complete with a scored, located event per goal", () => {
    expect(isDetailsComplete([full], 1, true)).toBe(true);
  });

  it("is incomplete while there are fewer events than goals", () => {
    expect(isDetailsComplete([full], 2, true)).toBe(false);
  });

  it("is incomplete while a scorer name is missing", () => {
    expect(isDetailsComplete([{ ...full, scorer: null }], 1, true)).toBe(false);
  });

  it("needs coordinates only when the league has a shotmap", () => {
    const noCoords = { scorer: "Rossi", x: null, y: null };
    expect(isDetailsComplete([noCoords], 1, true)).toBe(false);
    expect(isDetailsComplete([noCoords], 1, false)).toBe(true);
  });
});

describe("search urls", () => {
  it("strips the (OG)/(P) tag and encodes the name", () => {
    expect(getRedditSearchUrl("José Mourinho (P)")).toContain(
      "q=Jos%C3%A9%20Mourinho&",
    );
    expect(getXSearchUrl("Rossi (OG)")).toBe(
      "https://x.com/search?q=Rossi&f=live",
    );
  });

  it("builds reddit and x links for a scorer, and none without one", () => {
    expect(getGoalSearchLinks("Rossi (P)").map((l) => l.type)).toEqual([
      "reddit",
      "x",
    ]);
    expect(getGoalSearchLinks(null)).toEqual([]);
  });
});
