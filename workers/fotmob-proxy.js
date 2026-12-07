import { fotmobFetch } from "./fotmob-sign.js";

// Shared by the FotMob Workers. FotMob sends no CORS headers, so the page
// cannot call it directly.

// Cache rule shared by every Worker on this site: cache the upstream response
// in Cloudflare's edge cache for 30 seconds (successes only, errors are never
// cached) and tell clients the same with Cache-Control.
export const CACHE_TTL_SECONDS = 30;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (body, status = 200, extra) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, ...extra } });

// Builds a Worker that reads one query `param`, rejects anything not matching
// `pattern` (so callers cannot make us request arbitrary FotMob URLs, each one
// missing the cache), and proxies `buildPath(value)` to FotMob.
export function fotmobWorker({ param, pattern, buildPath, headers }) {
  return {
    async fetch(request) {
      if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

      const value = new URL(request.url).searchParams.get(param);
      if (!value) return reply({ error: `Missing ${param} parameter` }, 400);
      if (!pattern.test(value)) return reply({ error: `Invalid ${param} parameter` }, 400);

      try {
        const response = await fotmobFetch(buildPath(value), {
          headers,
          cf: {
            cacheEverything: true,
            cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
          },
        });
        // Pass FotMob's errors through (uncached) instead of calling them a success.
        if (!response.ok) {
          return reply({ error: `FotMob returned status ${response.status}` }, response.status);
        }
        return reply(await response.json(), 200, {
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        });
      } catch (err) {
        return reply({ error: err.message }, 500);
      }
    },
  };
}
