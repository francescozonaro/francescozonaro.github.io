import { CACHE_TTL_SECONDS, fotmobWorker } from "../fotmob-proxy.js";

// Cloudflare Worker: proxies FotMob's match details for the Football Companion.
//   ?matchId=123 -> the match's details (shotmap, events, ...)
export default fotmobWorker({
  param: "matchId",
  pattern: /^\d{1,10}$/,
  // Cache-busting request to FotMob. The stamp only changes every
  // CACHE_TTL_SECONDS, so calls inside one window share a URL (and hit the
  // edge cache) while the next window still skips FotMob's own cache.
  buildPath: (matchId) => {
    const stamp = Math.floor(Date.now() / (CACHE_TTL_SECONDS * 1000));
    return `/api/data/matchDetails?matchId=${matchId}&_t=${stamp}`;
  },
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "application/json, text/plain, */*",
    "Cache-Control": "no-cache",
    Referer: "https://www.fotmob.com/",
  },
});
