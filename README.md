# francescozonaro.github.io

Personal site: a portfolio list, a StatsBomb gallery, and three small football
tools. React + Vite, published to GitHub Pages. Three Cloudflare Workers feed
the tools.

| Page | Route | What it does |
|---|---|---|
| Football Companion | `/#/football-companion` | Daily matches, live scores and goal stats from PitchAPI |
| Betting Notebook | `/#/betting-notebook` | Pinnacle odds per match (1X2, DNB, GG/NG, O/U 2.5) and a bet slip |
| Status | `/#/status` | Pings every Worker: green or red, status code, latency, last time it answered |

## Develop

```
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, also runs the Workers' tests
npm run lint
npm run build
```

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

PitchAPI is an official API with a key (free plan: 15,000 requests a day), and it answers browsers only for its own origin, so the page cannot call it directly; the Workers do it server-side and keep the key. Set it once per PitchAPI Worker with `npx wrangler secret put PITCHAPI_API_KEY` (from `workers/pitchapi-fixtures/` and `workers/pitchapi-details/`); it survives redeploys. The free plan covers 77 leagues; Coppa Italia, UEFA Super Cup, Nations League and national teams are not among them. Pinnacle sends no CORS headers and rejects calls that carry a browser `Origin`; its endpoint is unofficial and can change without notice.

**Cache rule, the same for every Worker:** successful upstream answers are cached in Cloudflare's edge cache for 30 seconds (errors never), and the response says `Cache-Control: public, max-age=30`.

**Pinnacle's guest API randomly refuses some calls** with `401 "No authorization token provided"` and keeps refusing that call for a few seconds. `pinnacle-odds` reports which leagues failed (`failedLeagues`), and the Betting Notebook asks again 10 seconds later (twice at most) while showing a red warning icon. The response headers `X-Upstream-Cache` and `X-Upstream-Failures` say how each upstream call was served and why it failed.

### Adding a Worker

1. Create `workers/<name>/` with `worker.js`, `wrangler.jsonc` (`name`, `"main": "worker.js"`, `compatibility_date`) and `worker.test.js`.
2. Apply the cache rule above. For a PitchAPI endpoint, don't write it by hand: `export default pitchWorker({ param, pattern, load })` from `workers/pitchapi-proxy.js` does CORS, the API key, the cache, error passthrough and input checking (see `workers/pitchapi-fixtures/worker.js`).
3. Add a `cloudflare/wrangler-action` step for it in `.github/workflows/deploy-workers.yml` (`workingDirectory: workers/<name>`).
4. Add it to `WORKERS` in `src/status/workers.js` so the Status page pings it (include standard params in `ping` if it needs them).
