import { describe, expect, it } from "vitest";
import { buildLinks, collectGoals } from "./goalLinks";

const match = { id: "m_1", leagueId: "l_1", home: { name: "A", score: 1 }, away: { name: "B", score: 2 } };

describe("collectGoals", () => {
  it("keeps goals with a scorer id, skips own goals, and labels the match", () => {
    const detailsMap = {
      m_1: [
        { scorer: "X", scorerId: "p_x", isOwnGoal: false },
        { scorer: "Y (OG)", scorerId: "p_y", isOwnGoal: true },
        { scorer: "Z", scorerId: null, isOwnGoal: false },
      ],
    };
    expect(collectGoals([match], detailsMap)).toEqual([
      { playerId: "p_x", leagueId: "l_1", scorer: "X", match: "A 1–2 B" },
    ]);
  });
});

describe("buildLinks", () => {
  const goals = [
    { playerId: "p_1", leagueId: "l_1", scorer: "A", match: "m" },
    { playerId: "p_2", leagueId: "l_1", scorer: "B", match: "m" },
    { playerId: "p_3", leagueId: "l_1", scorer: "C", match: "m" },
    { playerId: "p_4", leagueId: "l_1", scorer: "D", match: "m" },
  ];

  it("groups goals by origin and destination country", () => {
    const { links, unplaced } = buildLinks(
      goals,
      { p_1: "BRA", p_2: "bra", p_3: "ITA" },
      { l_1: "ITA" },
    );
    expect(links.map((l) => [l.key, l.goals.length])).toEqual([["BRA>ITA", 2], ["ITA>ITA", 1]]);
    expect(unplaced).toBe(1); // p_4 has no country yet
  });

  it("counts a goal of an unknown country as unplaced", () => {
    const { links, unplaced } = buildLinks([goals[0]], { p_1: "ZZZ" }, { l_1: "ITA" });
    expect(links).toEqual([]);
    expect(unplaced).toBe(1);
  });
});
