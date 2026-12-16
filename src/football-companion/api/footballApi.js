import { fetchJson } from "../../api/fetchJson";

export const SERVERLESS_FIXTURES_WORKER_URL =
  "https://pitchapi-fixtures.turtleunderablanket.workers.dev";
export const SERVERLESS_DETAILS_WORKER_URL =
  "https://pitchapi-details.turtleunderablanket.workers.dev";

export async function fetchFixtures(dateStr, signal) {
  const endpoint = `${SERVERLESS_FIXTURES_WORKER_URL.replace(/\/$/, "")}?date=${dateStr}`;
  return fetchJson(endpoint, { label: `Fixtures for ${dateStr}`, signal });
}

export async function fetchMatchDetails(matchId) {
  const endpoint = `${SERVERLESS_DETAILS_WORKER_URL.replace(/\/$/, "")}?matchId=${matchId}`;
  return fetchJson(endpoint, { label: `Match ${matchId} details` });
}

// The country code (PitchAPI's own) of a player id (p_...) or league id (l_...).
export async function fetchCountry(id) {
  const endpoint = `${SERVERLESS_DETAILS_WORKER_URL.replace(/\/$/, "")}?matchId=${id}`;
  return (await fetchJson(endpoint, { label: `Country of ${id}` })).country;
}
