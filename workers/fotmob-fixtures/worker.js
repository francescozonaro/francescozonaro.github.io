import { signFotmob } from "../fotmob-sign.js";

// Cloudflare Worker: proxies FotMob's public API for the FotMob Companion.
//   ?date=YYYYMMDD  -> the day's fixtures and live scores
// (match details come from the fotmob-details Worker.)
// FotMob does not send CORS headers, so the page cannot call it directly.

// Cache rule shared by every Worker on this site: cache the upstream response
// in Cloudflare's edge cache for 30 seconds (successes only, errors are never
// cached) and tell clients the same with Cache-Control.
const CACHE_TTL_SECONDS = 30;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const date = url.searchParams.get("date");

    // Enable CORS headers
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Content-Type": "application/json",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      if (!date) {
        return new Response(JSON.stringify({ error: "Missing date parameter" }), {
          status: 400,
          headers: corsHeaders,
        });
      }

      // Schedule / Live score list endpoint
      const path = `/api/data/matches?date=${date}`;
      const response = await fetch(`https://www.fotmob.com${path}`, {
        headers: { "User-Agent": "Mozilla/5.0", "x-mas": signFotmob(path) },
        cf: {
          cacheEverything: true,
          cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
        },
      });

      // Pass FotMob's errors through (uncached) instead of calling them a success.
      if (!response.ok) {
        return new Response(
          JSON.stringify({ error: `FotMob returned status ${response.status}` }),
          { status: response.status, headers: corsHeaders },
        );
      }

      const data = await response.json();

      return new Response(JSON.stringify(data), {
        status: 200,
        headers: {
          ...corsHeaders,
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }
  },
};
