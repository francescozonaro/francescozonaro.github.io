// The leagues the page follows, by PitchAPI id (ask /leagues).
// Not covered by PitchAPI, so not followed: Coppa Italia, UEFA Super Cup,
// Champions League qualifiers, Nations League, national teams (Italy, U21).
const TRACKED_LEAGUES = [
  "l_0ALvwF", // Serie A (Italy)
  "l_0jy5yE", // Serie B (Italy)
  "l_4WFCIZ", // Premier League (England)
  "l_0bfbkO", // Champions League
  "l_38d9HA", // Europa League
  "l_4DWyTT", // Championship (England)
  "l_0ErfuF", // LaLiga (Spain)
  "l_1Isor4", // Bundesliga (Germany)
  "l_3FJFUl", // Ligue 1 (France)
  "l_2ApGa4", // J. League (Japan)
  "l_2EKrnc", // K League 1 (South Korea)
  "l_2WZ2tt", // Conference League
  "l_1XLtP0", // World Cup

  // Europe, top tier (England, Germany, France, Italy and Spain are above)
  "l_3zsMpo", // Bundesliga (Austria)
  "l_2L6d1F", // First Division A (Belgium)
  "l_2tFk9k", // HNL (Croatia)
  "l_0F4I4F", // 1. Liga (Czechia)
  "l_49Zmno", // Superligaen (Denmark)
  "l_3Ci5Cg", // Veikkausliiga (Finland)
  "l_3xwVF2", // Super League 1 (Greece)
  "l_1TTHxD", // Besta deild (Iceland)
  "l_1eJSA7", // Premier Division (Ireland)
  "l_16Sq13", // Ligat ha'Al (Israel)
  "l_45xKXM", // Virsliga (Latvia)
  "l_4H43wr", // Eredivisie (Netherlands)
  "l_0uqFK8", // Eliteserien (Norway)
  "l_214sqK", // Ekstraklasa (Poland)
  "l_4QexZg", // Liga Portugal
  "l_0kSJLz", // Liga I (Romania)
  "l_2Mh0jT", // Premier League (Russia)
  "l_1LMdEO", // Premiership (Scotland)
  "l_2xBPKk", // Super Liga (Serbia)
  "l_4MU9Yh", // 1. liga (Slovakia)
  "l_1XsMdH", // Allsvenskan (Sweden)
  "l_4d6Bwl", // Super League (Switzerland)
  "l_0S1uaf", // Super Lig (Turkey)

  // South America, top tier
  "l_45VZuL", // Liga Profesional (Argentina)
  "l_4dzm4e", // Primera Division (Bolivia)
  "l_1D8Xrl", // Serie A (Brazil)
  "l_3qNjzC", // Liga de Primera (Chile)
  "l_1xXulJ", // Primera A (Colombia)
  "l_1dmt9H", // Serie A (Ecuador)
  "l_4FPF2L", // Division Profesional (Paraguay)
  "l_3uNwVX", // Liga 1 (Peru)
  "l_1TVRZW", // Primera Division (Venezuela)

  // North and Central America, top tier
  "l_3UiOcj", // Premier League (Canada)
  "l_3v84VE", // Liga MX (Mexico)
  "l_0eg6C9", // MLS (United States)
];

export function isTrackedMatch(match) {
  return !!match && TRACKED_LEAGUES.includes(match.leagueId);
}
