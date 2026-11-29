// Deployed from workers/pinnacle-odds by the "Deploy Workers" GitHub Action.
export const PINNACLE_WORKER_URL =
  "https://pinnacle-odds.turtleunderablanket.workers.dev";

export async function fetchPinnacleOdds(signal) {
  const res = await fetch(PINNACLE_WORKER_URL, { cache: "no-store", signal });
  if (!res.ok) {
    throw new Error(`Odds request failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
