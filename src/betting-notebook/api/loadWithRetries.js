// Calls `fetchData`, hands the answer to `onData`, and while `isClean(answer)`
// is false asks again after `delayMs`, at most `retries` more times. A failed
// retry keeps what the first answer already showed; only a failed first call
// goes to `onError`. Returns a function that cancels everything.
export function loadWithRetries({
  fetchData,
  isClean,
  onData,
  onError,
  delayMs = 10000,
  retries = 2,
}) {
  let timer;
  let cancelled = false;

  async function run(retriesLeft) {
    try {
      const data = await fetchData();
      if (cancelled) return;
      onData(data);
      if (!isClean(data) && retriesLeft > 0) {
        timer = setTimeout(() => run(retriesLeft - 1), delayMs);
      }
    } catch (err) {
      if (cancelled) return;
      if (retriesLeft === retries) onError(err);
    }
  }

  run(retries);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}
