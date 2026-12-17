// When to ask the details Worker for a match, and what to remember afterwards.
// Pure rules, kept out of useMatchDetails so they can be tested.

// A live match's details cost three PitchAPI calls and the free plan allows
// 15,000 a day, so a live match is asked again only when something changed
// and at most this often.
export const DETAILS_REFRESH_MS = 10 * 60 * 1000;

// What the fixtures poll can tell us changed about a match: its score, or
// that it finished.
export const detailsKey = (match) =>
  `${match.finished ? "finished" : "live"}:${match.home.score}-${match.away.score}`;

// Ask once the match has started, while no request is already running and
// until we have its final data. `last` is { at, key } of the previous request
// (none yet: ask now). After that, ask again only if `key` changed since then,
// and, unless the match just finished (its final data should not wait), only
// once DETAILS_REFRESH_MS has passed.
export function shouldFetchDetails({ started, beingFetched, done, finished, last, now, key }) {
  if (!started || beingFetched || done) return false;
  if (!last) return true;
  return last.key !== key && (finished || now - last.at >= DETAILS_REFRESH_MS);
}

// After an answer: a finished match will not change any more, so stop asking.
// Only complete data of a finished match is persisted: a live match's shots are
// still growing, and a finished one missing scorers/coords is retried on the
// next page load.
export function afterDetails({ complete, finished }) {
  return { done: finished, persist: finished && complete };
}
