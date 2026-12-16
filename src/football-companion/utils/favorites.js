// PitchAPI ids (ask /leagues, or a league's /matches for team ids).
// Not covered by PitchAPI, so not followed: Coppa Italia, UEFA Super Cup,
// Champions League qualifiers, Nations League, national teams (Italy, U21).
const FAVORITE_TEAMS = [
  "t_32jSEF", // Barcelona
  "t_2SNuEh", // Swansea City
  "t_0RhqmW", // Roma
  "t_0DiXbX", // Seattle Sounders FC
];

const FAVORITE_LEAGUES = [
  "l_0ALvwF", // Serie A (Italy)
  "l_0jy5yE", // Serie B (Italy)
  "l_4WFCIZ", // Premier League (England)
  "l_0bfbkO", // Champions League
  "l_38d9HA", // Europa League
  "l_4DWyTT", // Championship (England)
  "l_0ErfuF", // LaLiga (Spain)
  "l_1Isor4", // Bundesliga (Germany)
  "l_3FJFUl", // Ligue 1 (France)
  "l_2ApGa4", // J. League: TEMPORARY, only so there is data to test with while Europe is on break
];

function isFavoriteTeam(teamId) {
  return FAVORITE_TEAMS.includes(teamId);
}

function isMatchInFavoriteLeagues(leagueId) {
  return FAVORITE_LEAGUES.includes(leagueId);
}

export function isFavoriteMatch(match) {
  if (!match) return false;
  return (
    isMatchInFavoriteLeagues(match.leagueId) ||
    isFavoriteTeam(match.home.id) ||
    isFavoriteTeam(match.away.id)
  );
}

export function isFavoriteTeamMatch(match) {
  if (!match) return false;
  return isFavoriteTeam(match.home.id) || isFavoriteTeam(match.away.id);
}
