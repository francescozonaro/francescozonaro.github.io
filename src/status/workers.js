import {
  SERVERLESS_FIXTURES_WORKER_URL,
  SERVERLESS_DETAILS_WORKER_URL,
} from "../football-companion/api/fotmobApi";
import { FOOTBALL_NEWS_WORKER_URL } from "../football-companion/api/newsApi";
import { PINNACLE_WORKER_URL } from "../betting-notebook/api/pinnacleApi";
import { getLocalDateString } from "../utils/date";

// Every Cloudflare Worker the site depends on. Add each new worker here so
// the Status page keeps pinging it. `ping` builds the URL to test, with
// standard params for workers that need them.
export const WORKERS = [
  {
    name: "fotmob-fixtures",
    usedBy: "Football Companion",
    ping: () =>
      `${SERVERLESS_FIXTURES_WORKER_URL}?date=${getLocalDateString().replace(/-/g, "")}`,
  },
  {
    name: "fotmob-details",
    usedBy: "Football Companion",
    // A finished match; swap the id if FotMob ever stops serving it.
    ping: () => `${SERVERLESS_DETAILS_WORKER_URL}?matchId=5840289`,
  },
  {
    name: "football-news",
    usedBy: "Football Companion",
    ping: () => FOOTBALL_NEWS_WORKER_URL,
  },
  {
    name: "pinnacle-odds",
    usedBy: "Betting Notebook",
    ping: () => PINNACLE_WORKER_URL,
  },
];
