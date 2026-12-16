// Shared by the PitchAPI Workers. PitchAPI answers browsers only for its own
// origin and needs an API key, so the page cannot call it directly: the key
// lives in each Worker's PITCHAPI_API_KEY secret (`wrangler secret put`).

// Cache rule shared by every Worker on this site: cache the upstream response
// in Cloudflare's edge cache for 30 seconds (successes only, errors are never
// cached) and tell clients the same with Cache-Control.
export const CACHE_TTL_SECONDS = 30;

const API = "https://api.pitchapi.dev/v1";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (body, status = 200, extra) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, ...extra } });

// Builds a Worker that reads one query `param`, rejects anything not matching
// `pattern` (so callers cannot make us request arbitrary PitchAPI URLs, each
// one missing the cache), and answers with `load(value, get)`. `get(path)`
// fetches one PitchAPI path and returns its `data`; it throws on a non-2xx.
export function pitchWorker({ param, pattern, load }) {
  return {
    async fetch(request, env) {
      if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

      const value = new URL(request.url).searchParams.get(param);
      if (!value) return reply({ error: `Missing ${param} parameter` }, 400);
      if (!pattern.test(value)) return reply({ error: `Invalid ${param} parameter` }, 400);
      if (!env?.PITCHAPI_API_KEY) return reply({ error: "PITCHAPI_API_KEY is not set" }, 500);

      const get = async (path) => {
        const response = await fetch(`${API}${path}`, {
          headers: { "X-API-KEY": env.PITCHAPI_API_KEY },
          cf: {
            cacheEverything: true,
            cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
          },
        });
        if (!response.ok) {
          throw Object.assign(new Error(`PitchAPI returned status ${response.status}`), {
            status: response.status,
          });
        }
        return (await response.json()).data;
      };

      try {
        return reply(await load(value, get), 200, {
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        });
      } catch (err) {
        // Pass PitchAPI's errors through (uncached) instead of calling them a success.
        return reply({ error: err.message }, err.status ?? 500);
      }
    },
  };
}
