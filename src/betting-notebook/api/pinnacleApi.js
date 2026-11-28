// Deploy workers/pinnacle-odds/worker.js and point this at it.
// VITE_PINNACLE_WORKER_URL overrides it for local testing.
export const PINNACLE_WORKER_URL =
  import.meta.env.VITE_PINNACLE_WORKER_URL ??
  "https://pinnacle-odds.turtleunderablanket.workers.dev";

export async function fetchPinnacleOdds(signal) {
  const res = await fetch(PINNACLE_WORKER_URL, { cache: "no-store", signal });
  if (!res.ok) {
    throw new Error(`Odds request failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
