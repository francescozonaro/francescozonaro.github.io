import {
  SERVERLESS_FIXTURES_WORKER_URL,
  SERVERLESS_DETAILS_WORKER_URL,
} from "../football-companion/api/footballApi";
import { PINNACLE_WORKER_URL } from "../betting-notebook/api/pinnacleApi";
import { RESTAURANT_MAP_WORKER_URL } from "../restaurant-map/api/placesApi";
import { getLocalDateString } from "../utils/date";

// Every Cloudflare Worker the site depends on. Add each new worker here so
// the Status page keeps pinging it. `ping` builds the URL to test, with
// standard params for workers that need them.
export const WORKERS = [
  {
    name: "pitchapi-fixtures",
    usedBy: "Football Companion",
    ping: () => `${SERVERLESS_FIXTURES_WORKER_URL}?date=${getLocalDateString()}`,
  },
  {
    name: "pitchapi-details",
    usedBy: "Football Companion",
    // A finished match; swap the id if PitchAPI ever stops serving it.
    ping: () => `${SERVERLESS_DETAILS_WORKER_URL}?matchId=m_32GhsV`,
  },
  {
    name: "pinnacle-odds",
    usedBy: "Betting Notebook",
    ping: () => PINNACLE_WORKER_URL,
  },
  {
    name: "restaurant-map",
    usedBy: "Taste Map",
    ping: () => `${RESTAURANT_MAP_WORKER_URL}/?ping`,
  },
];
