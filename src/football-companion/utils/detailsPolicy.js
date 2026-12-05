// When to ask the details Worker for a match's goals, and what to remember
// afterwards. Pure rules, kept out of useMatchDetails so they can be tested.

// Ask when there are goals to look up, no request is already running, and we
// have not already got complete data for this exact score.
export function shouldFetchDetails({ totalGoals, beingFetched, lastScore }) {
  return totalGoals > 0 && !beingFetched && lastScore !== totalGoals;
}

// After an answer: stop asking for this score once the data is complete, or the
// match is over (nothing more will change). Only complete data is persisted: a
// finished match still missing scorers/coords is retried on the next page load.
export function afterDetails({ complete, finished }) {
  return { rememberScore: complete || finished, persist: complete };
}
