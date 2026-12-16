import { describe, expect, it } from "vitest";
import { getMatchMinuteLabel, isMatchActive, transformMatch } from "./matchUtils";

const raw = (overrides) => ({
  id: "m_1",
  league: { id: "l_1", name: "Serie A" },
  home_team: { id: "t_h", name: "Roma", image_url: "h.webp" },
  away_team: { id: "t_a", name: "Lazio", image_url: "a.webp" },
  time_utc: "2026-12-14T17:30:00Z",
  status: "finished",
  score_home: 2,
  score_away: 1,
  ...overrides,
});

describe("transformMatch", () => {
  it("maps a finished match", () => {
    const m = transformMatch(raw());
    expect(m).toMatchObject({
      id: "m_1",
      leagueId: "l_1",
      leagueName: "Serie A",
      finished: true,
      cancelled: false,
      liveTimeShort: null,
      home: { id: "t_h", name: "Roma", score: 2 },
      away: { id: "t_a", name: "Lazio", score: 1 },
      homeLogo: "h.webp",
      awayLogo: "a.webp",
    });
    expect(getMatchMinuteLabel(m)).toBe("FT");
  });

  it("shows a started match as live, with no minute", () => {
    const m = transformMatch(raw({ status: "started" }));
    expect(isMatchActive(m)).toBe(true);
    expect(getMatchMinuteLabel(m)).toBe("LIVE");
  });

  it("shows a match not started as 0-0 at its kickoff time", () => {
    const m = transformMatch(raw({ status: "not_started", score_home: null, score_away: null }));
    expect([m.home.score, m.away.score]).toEqual([0, 0]);
    expect(isMatchActive(m)).toBe(false);
    expect(getMatchMinuteLabel(m)).toBe(m.utcTime);
  });

  it("marks a postponed match as cancelled", () => {
    expect(transformMatch(raw({ status: "postponed" })).cancelled).toBe(true);
  });
});
