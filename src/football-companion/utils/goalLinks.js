import { countryOf } from "./countries";

// The day's goals as the globe needs them: one per goal with a known scorer,
// own goals left out (their nationality says nothing about the league).
export function collectGoals(matches, detailsMap) {
  return matches.flatMap((m) =>
    (detailsMap[m.id] ?? [])
      .filter((g) => !g.isOwnGoal && g.scorerId)
      .map((g) => ({
        playerId: g.scorerId,
        leagueId: m.leagueId,
        scorer: g.scorer,
        match: `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`,
      })),
  );
}

// Groups goals into links from the scorer's country to the league's country.
// `unplaced` counts goals whose country is unknown (not looked up yet, or not
// in the countries table).
export function buildLinks(goals, playerCountry, leagueCountry) {
  const links = new Map();
  let unplaced = 0;
  goals.forEach((goal) => {
    const from = countryOf(playerCountry[goal.playerId]);
    const to = countryOf(leagueCountry[goal.leagueId]);
    if (!from || !to) {
      unplaced += 1;
      return;
    }
    const key = `${from.code}>${to.code}`;
    if (!links.has(key)) links.set(key, { key, from, to, goals: [] });
    links.get(key).goals.push({ scorer: goal.scorer, match: goal.match });
  });
  return { links: [...links.values()], unplaced };
}
