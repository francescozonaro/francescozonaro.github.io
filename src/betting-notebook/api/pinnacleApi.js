import { fetchJson } from "../../api/fetchJson";

// Deployed from workers/pinnacle-odds by the "Deploy Workers" GitHub Action.
export const PINNACLE_WORKER_URL =
  "https://pinnacle-odds.turtleunderablanket.workers.dev";

// Generous: a cold answer makes the Worker call Pinnacle 30 times.
export function fetchPinnacleOdds(signal) {
  return fetchJson(PINNACLE_WORKER_URL, { label: "Odds", signal, timeoutMs: 15000 });
}
