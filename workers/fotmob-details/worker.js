import { signFotmob } from "../fotmob-sign.js";

// Cloudflare Worker: proxies FotMob's match details for the FotMob Companion.
//   ?matchId=123 -> the match's details (shotmap, events, ...)
// FotMob does not send CORS headers, so the page cannot call it directly.

// Cache rule shared by every Worker on this site: cache the upstream response
// in Cloudflare's edge cache for 30 seconds (successes only, errors are never
// cached) and tell clients the same with Cache-Control.
const CACHE_TTL_SECONDS = 30;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const matchId = url.searchParams.get("matchId");

    if (!matchId) {
      return new Response(JSON.stringify({ error: "Missing matchId parameter" }), {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    // Cache-busting request to FotMob. The stamp only changes every
    // CACHE_TTL_SECONDS, so calls inside one window share a URL (and hit the
    // edge cache) while the next window still skips FotMob's own cache.
    const stamp = Math.floor(Date.now() / (CACHE_TTL_SECONDS * 1000));
    const path = `/api/data/matchDetails?matchId=${matchId}&_t=${stamp}`;
    const fotmobUrl = `https://www.fotmob.com${path}`;

    try {
      const response = await fetch(fotmobUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "application/json, text/plain, */*",
          "Cache-Control": "no-cache",
          Referer: "https://www.fotmob.com/",
          "x-mas": signFotmob(path),
        },
        cf: {
          cacheEverything: true,
          cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
        },
      });

      if (!response.ok) {
        return new Response(
          JSON.stringify({ error: `FotMob returned status ${response.status}` }),
          {
            status: response.status,
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
            },
          },
        );
      }

      const data = await response.json();

      return new Response(JSON.stringify(data), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  },
};
