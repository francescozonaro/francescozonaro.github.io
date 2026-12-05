import { fetchJson } from "../../api/fetchJson";

export const SERVERLESS_FIXTURES_WORKER_URL =
  "https://fotmob-fixtures.turtleunderablanket.workers.dev";
export const SERVERLESS_DETAILS_WORKER_URL =
  "https://fotmob-details.turtleunderablanket.workers.dev";

export async function fetchFixtures(dateStr, signal) {
  const dateParam = dateStr.replace(/-/g, "");
  const endpoint = `${SERVERLESS_FIXTURES_WORKER_URL.replace(/\/$/, "")}?date=${dateParam}`;
  return fetchJson(endpoint, { label: `Fixtures for ${dateStr}`, signal });
}

export async function fetchMatchDetails(matchId) {
  const endpoint = `${SERVERLESS_DETAILS_WORKER_URL.replace(/\/$/, "")}?matchId=${matchId}`;
  return fetchJson(endpoint, { label: `Match ${matchId} details` });
}
