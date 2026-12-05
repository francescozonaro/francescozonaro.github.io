import { fetchJson } from "../../api/fetchJson";

export const FOOTBALL_NEWS_WORKER_URL =
  "https://football-news.turtleunderablanket.workers.dev";

export function fetchFootballNews(signal) {
  return fetchJson(FOOTBALL_NEWS_WORKER_URL, {
    label: "Football news",
    signal,
  });
}
