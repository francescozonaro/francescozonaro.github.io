const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Looks `ids` up with `fetchOne`, at most `concurrency` at a time, and calls
// onFound(id, value) for each answer. PitchAPI answers a burst with 429, so a
// failed lookup is tried again up to `tries` times with a growing pause. An
// answer with no value (a player without a country) is final, not retried.
// Resolves with the ids that never got an answer.
export async function lookupAll(ids, fetchOne, onFound, { concurrency = 3, tries = 4, delayMs = 1500 } = {}) {
  const queue = [...ids];
  const failed = [];

  async function worker() {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      let answered = false;
      for (let attempt = 1; attempt <= tries && !answered; attempt++) {
        try {
          const value = await fetchOne(id);
          if (value) onFound(id, value);
          answered = true;
        } catch {
          if (attempt < tries) await sleep(delayMs * attempt);
        }
      }
      if (!answered) failed.push(id);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker));
  return failed;
}
