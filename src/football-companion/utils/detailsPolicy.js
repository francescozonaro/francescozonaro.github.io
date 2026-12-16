// When to ask the details Worker for a match, and what to remember afterwards.
// Pure rules, kept out of useMatchDetails so they can be tested.

// Ask once the match has started, while no request is already running and
// until we have its final data. A live match is asked again on every poll:
// its shots and goals keep growing.
export function shouldFetchDetails({ started, beingFetched, done }) {
  return started && !beingFetched && !done;
}

// After an answer: a finished match will not change any more, so stop asking.
// Only complete data of a finished match is persisted: a live match's shots are
// still growing, and a finished one missing scorers/coords is retried on the
// next page load.
export function afterDetails({ complete, finished }) {
  return { done: finished, persist: finished && complete };
}
