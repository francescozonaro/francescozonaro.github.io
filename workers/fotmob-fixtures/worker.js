import { fotmobWorker } from "../fotmob-proxy.js";

// Cloudflare Worker: proxies FotMob's public API for the Football Companion.
//   ?date=YYYYMMDD  -> the day's fixtures and live scores
// (match details come from the fotmob-details Worker.)
export default fotmobWorker({
  param: "date",
  pattern: /^\d{8}$/,
  buildPath: (date) => `/api/data/matches?date=${date}`,
  headers: { "User-Agent": "Mozilla/5.0" },
});
