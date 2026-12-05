// Cloudflare Worker: the Guardian's football opinion and analysis pieces (the
// "headline | Author" articles) for the Football Companion. Returns the
// editors' picks first, then the newest ones, as
// [{ id, title, url, trail, image, date }].
// The Guardian API key is a Worker secret (GUARDIAN_API_KEY), never in the page.

// News changes slowly, so unlike the match Workers this caches for 10 minutes.
const CACHE_TTL_SECONDS = 600;
const GUARDIAN_URL = "https://content.guardianapis.com/football";
// "|" is OR in the Guardian's tag filter: only comment and analysis articles.
const EDITORIAL_TAGS = "tone/comment|tone/analysis";

export function toStory(item) {
  return {
    id: item.id,
    title: item.webTitle,
    url: item.webUrl,
    trail: item.fields?.trailText ?? null,
    image: item.fields?.thumbnail ?? null,
    date: item.webPublicationDate,
  };
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Content-Type": "application/json",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (!env.GUARDIAN_API_KEY) {
      return new Response(
        JSON.stringify({ error: "Missing GUARDIAN_API_KEY" }),
        {
          status: 500,
          headers: corsHeaders,
        },
      );
    }

    try {
      const params = new URLSearchParams({
        "api-key": env.GUARDIAN_API_KEY,
        tag: EDITORIAL_TAGS,
        "show-editors-picks": "true",
        "show-fields": "trailText,thumbnail",
        "page-size": "10",
      });
      const response = await fetch(`${GUARDIAN_URL}?${params}`, {
        cf: {
          cacheEverything: true,
          cacheTtlByStatus: { "200-299": CACHE_TTL_SECONDS, "300-599": 0 },
        },
      });

      // Pass the Guardian's errors through (uncached) without echoing the URL, which holds the key.
      if (!response.ok) {
        return new Response(
          JSON.stringify({
            error: `Guardian returned status ${response.status}`,
          }),
          { status: response.status, headers: corsHeaders },
        );
      }

      const { response: body } = await response.json();
      // With the tag filter both lists are editorial; a piece can be in both.
      const items = [...(body?.editorsPicks ?? []), ...(body?.results ?? [])];
      const stories = items
        .filter((item, i) => items.findIndex((o) => o.id === item.id) === i)
        .map(toStory);

      return new Response(JSON.stringify(stories), {
        status: 200,
        headers: {
          ...corsHeaders,
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        },
      });
    } catch {
      return new Response(
        JSON.stringify({ error: "Guardian request failed" }),
        {
          status: 500,
          headers: corsHeaders,
        },
      );
    }
  },
};
