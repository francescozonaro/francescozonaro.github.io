import {
  SERVERLESS_FIXTURES_WORKER_URL,
  SERVERLESS_DETAILS_WORKER_URL,
} from "../fotmob-companion/api/fotmobApi";
import { PINNACLE_WORKER_URL } from "../betting-notebook/api/pinnacleApi";
import { getLocalDateString } from "../fotmob-companion/utils/date";

// Every Cloudflare Worker the site depends on. Add each new worker here so
// the Status page keeps pinging it. `ping` builds the URL to test, with
// standard params for workers that need them.
export const WORKERS = [
  {
    name: "fotmob-fixtures",
    usedBy: "FotMob Companion",
    ping: () =>
      `${SERVERLESS_FIXTURES_WORKER_URL}?date=${getLocalDateString().replace(/-/g, "")}`,
  },
  {
    name: "fotmob-details",
    usedBy: "FotMob Companion",
    // A finished match; swap the id if FotMob ever stops serving it.
    ping: () => `${SERVERLESS_DETAILS_WORKER_URL}?matchId=5840289`,
  },
  {
    name: "pinnacle-odds",
    usedBy: "Betting Notebook",
    ping: () => PINNACLE_WORKER_URL,
  },
];
