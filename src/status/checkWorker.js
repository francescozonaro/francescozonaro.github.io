import { withTimeout } from "../api/fetchJson";

// "Up" means the worker answered with a success. We send each Worker its
// standard params, so any error status (400, 401, 403, 404 for a deleted
// worker, 429 when rate limited, 5xx) means something is wrong. No answer or a
// timeout also counts as down.
export async function checkWorker(url, timeoutMs = 10000) {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);

  try {
    const { ok, status } = await withTimeout(
      { label: "Worker", timeoutMs },
      async (signal) => {
        const res = await fetch(url, { cache: "no-store", signal });
        res.body?.cancel(); // only the status matters: skip downloading the body
        return res;
      },
    );
    return { up: ok, status, ms: elapsed() };
  } catch {
    return { up: false, status: null, ms: elapsed() };
  }
}
