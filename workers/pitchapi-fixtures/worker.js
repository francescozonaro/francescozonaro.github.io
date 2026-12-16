import { pitchWorker } from "../pitchapi-proxy.js";

// Cloudflare Worker: proxies PitchAPI's fixtures for the Football Companion.
//   ?date=YYYY-MM-DD  -> the day's matches and live scores
// (match details come from the pitchapi-details Worker.)
export default pitchWorker({
  param: "date",
  pattern: /^\d{4}-\d{2}-\d{2}$/,
  load: (date, get) => get(`/date/${date}`),
});
