# francescozonaro.github.io

Personal site: a portfolio list, a StatsBomb gallery, three small football
tools and a shared map of restaurants. React + Vite, published to GitHub Pages. Four
Cloudflare Workers feed the tools.

| Page | Route | What it does |
|---|---|---|
| Football Companion | `/#/football-companion` | Daily matches, live scores and goal stats from PitchAPI |
| Betting Notebook | `/#/betting-notebook` | Pinnacle odds per match (1X2, DNB, GG/NG, O/U 2.5) and a bet slip |
| Taste Map | `/#/taste-map` | Restaurants tasted and to taste, linked to each home. Each passkey opens its own shared map |
| Status | `/#/status` | Pings every Worker: green or red, status code, latency, last time it answered |

## Develop

```
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, also runs the Workers' tests
npm run lint
npm run build
```

In development the Taste Map uses a local Worker with its own empty list. Create `workers/restaurant-map/.dev.vars` (format under Workers below), then run `npx wrangler@4 dev` from that folder.

## Deploy

Push to `main`. Two GitHub Actions run:

- **Deploy** (`.github/workflows/deploy.yml`): lint, test, build, publish to the `gh-pages` branch.
- **Deploy Workers** (`.github/workflows/deploy-workers.yml`): runs when anything under `workers/` changes (or by hand from the Actions tab). It runs the tests, then deploys each Worker with `cloudflare/wrangler-action`.

The Workers deploy needs two repository secrets (Settings > Secrets and variables > Actions):

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token created from the **Edit Cloudflare Workers** template (Cloudflare dashboard > Account API tokens), limited to this account.
- `CLOUDFLARE_ACCOUNT_ID`: the account id (`npx wrangler@4 whoami` prints it after `npx wrangler@4 login`).

Never edit a Worker in the Cloudflare dashboard: the repo is the source of truth and the next deploy overwrites it.

## Workers (`workers/`)

| Worker | URL | Used by |
|---|---|---|
| `pinnacle-odds` | `pinnacle-odds.turtleunderablanket.workers.dev` | Betting Notebook |
| `pitchapi-fixtures` | `pitchapi-fixtures.turtleunderablanket.workers.dev?date=YYYY-MM-DD` | Football Companion |
| `pitchapi-details` | `pitchapi-details.turtleunderablanket.workers.dev?matchId=m_abc123` | Football Companion |
| `restaurant-map` | `restaurant-map.turtleunderablanket.workers.dev` | Taste Map |

PitchAPI is an official API with a key (free plan: 15,000 requests a day), and it answers browsers only for its own origin, so the page cannot call it directly; the Workers do it server-side and keep the key. Set it once per PitchAPI Worker with `npx wrangler secret put PITCHAPI_API_KEY` (from `workers/pitchapi-fixtures/` and `workers/pitchapi-details/`); it survives redeploys. The free plan covers 77 leagues; Coppa Italia, UEFA Super Cup, Nations League and national teams are not among them. Pinnacle sends no CORS headers and rejects calls that carry a browser `Origin`; its endpoint is unofficial and can change without notice.

**`restaurant-map` is the only Worker that stores data.** The places live in its Durable Objects, which the deploy creates, and everything except `?ping` needs a passkey. Each passkey opens its own separate map; upper and lower case are the same. The only list of maps, passkeys with their homes, is the `MAPS` secret, because this repo is public. Edit it in `workers/restaurant-map/.dev.vars` (gitignored, so keep a copy somewhere safe):

```
MAPS='{
  "a passkey": [
    { "lat": 45.57, "lng": 10.23 },
    { "lat": 45.38, "lng": 9.17 }
  ]
}'
```

Then, from `workers/restaurant-map/`, run `npx wrangler@4 secret bulk .dev.vars` to send it to Cloudflare. Upper and lower case are the same, and the homes are called Home 1, Home 2 and so on, in that order. Changing a passkey opens a new, empty map; changing homes loses nothing. Each visitor gets 30 requests a minute, to slow down guessing; still avoid obvious passkeys. Never delete the Worker or its `migrations` entry: the places go with it.

**Cache rule, the same for every Worker except `restaurant-map` (never cached):** successful upstream answers are cached in Cloudflare's edge cache for 30 seconds (errors never), and the response says `Cache-Control: public, max-age=30`.

**Pinnacle's guest API randomly refuses some calls** with `401 "No authorization token provided"` and keeps refusing that call for a few seconds. `pinnacle-odds` reports which leagues failed (`failedLeagues`), and the Betting Notebook asks again 10 seconds later (twice at most) while showing a red warning icon. The response headers `X-Upstream-Cache` and `X-Upstream-Failures` say how each upstream call was served and why it failed.

### Adding a Worker

1. Create `workers/<name>/` with `worker.js`, `wrangler.jsonc` (`name`, `"main": "worker.js"`, `compatibility_date`) and `worker.test.js`.
2. Apply the cache rule above. For a PitchAPI endpoint, don't write it by hand: `export default pitchWorker({ param, pattern, load })` from `workers/pitchapi-proxy.js` does CORS, the API key, the cache, error passthrough and input checking (see `workers/pitchapi-fixtures/worker.js`).
3. Add a `cloudflare/wrangler-action` step for it in `.github/workflows/deploy-workers.yml` (`workingDirectory: workers/<name>`).
4. Add it to `WORKERS` in `src/status/workers.js` so the Status page pings it (include standard params in `ping` if it needs them).
