function formatKickoffTime(utcTime) {
  if (!utcTime) return "TBD";
  return new Date(utcTime).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// One entry of PitchAPI's /date list. The list has no match clock, so a live
// match shows "LIVE" instead of the minute. `status` is not_started, started
// or finished; the cancelled words are a guess (none seen yet).
export function transformMatch(match) {
  return {
    id: match.id,
    leagueName: match.league.name,
    leagueId: match.league.id,
    finished: match.status === "finished",
    cancelled: /cancel|postpon|abandon|suspend/i.test(match.status ?? ""),
    utcTime: formatKickoffTime(match.time_utc),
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
    homeLogo: match.home_team.image_url,
    awayLogo: match.away_team.image_url,
  };
}

export function isMatchActive(match) {
  return !match.finished && !match.cancelled && !!match.liveTimeShort;
}

export function getMatchMinuteLabel(match) {
  if (match.finished) return "FT";
  if (match.cancelled) return "Cancelled";
  if (match.liveTimeShort) {
    return /^\d+(\+\d+)?$/.test(match.liveTimeShort)
      ? `${match.liveTimeShort}′`
      : match.liveTimeShort;
  }
  return match.utcTime;
}
