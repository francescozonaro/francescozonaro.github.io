// One entry of PitchAPI's /date list. The list has no match clock, so a live
// match shows "LIVE" instead of the minute. `status` is not_started, started
// or finished.
export function transformMatch(match) {
  return {
    id: match.id,
    leagueName: match.league.name,
    leagueId: match.league.id,
    finished: match.status === "finished",
    liveTimeShort: match.status === "started" ? "LIVE" : null,
    home: {
      id: match.home_team.id,
      name: match.home_team.name || "Unknown",
      score: match.score_home ?? 0,
    },
    away: {
      id: match.away_team.id,
      name: match.away_team.name || "Unknown",
      score: match.score_away ?? 0,
    },
  };
}
