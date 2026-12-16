import { describe, expect, it } from "vitest";
import { buildLinks, collectGoals, totalKm } from "./goalLinks";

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

  it("leaves out goals of international competitions instead of calling them unplaced", () => {
    const { links, unplaced } = buildLinks([goals[0]], { p_1: "BRA" }, { l_1: "INT-2" });
    expect(links).toEqual([]);
    expect(unplaced).toBe(0);
  });

  it("counts a goal of an unknown country as unplaced", () => {
    const { links, unplaced } = buildLinks([goals[0]], { p_1: "ZZZ" }, { l_1: "ITA" });
    expect(links).toEqual([]);
    expect(unplaced).toBe(1);
  });
});

describe("totalKm", () => {
  const at = (lat, lon) => ({ lat, lon });

  it("sums each goal's great-circle distance, nothing for goals at home", () => {
    // A quarter of the globe is 10,007 km: the equator at 0 degrees to 90 degrees east.
    const quarter = { from: at(0, 0), to: at(0, 90), goals: [1, 2] };
    const home = { from: at(0, 0), to: at(0, 0), goals: [1] };
    expect(Math.round(totalKm([quarter, home]))).toBe(20015);
    expect(totalKm([])).toBe(0);
  });
});
