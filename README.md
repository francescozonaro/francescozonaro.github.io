# francescozonaro.github.io

Personal site: a portfolio list, a StatsBomb gallery, and three small football
tools. React + Vite, published to GitHub Pages. Three Cloudflare Workers feed
the tools.

| Page | Route | What it does |
|---|---|---|
| Football Companion | `/#/football-companion` | Daily matches, live scores and goal stats from FotMob |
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
| `fotmob-fixtures` | `fotmob-fixtures.turtleunderablanket.workers.dev?date=YYYYMMDD` | Football Companion |
| `fotmob-details` | `fotmob-details.turtleunderablanket.workers.dev?matchId=123` | Football Companion |

FotMob and Pinnacle send no CORS headers (and Pinnacle rejects calls that carry a browser `Origin`), so the page cannot call them directly; the Workers do it server-side. Both are unofficial endpoints and can change without notice.

**Cache rule, the same for every Worker:** successful upstream answers are cached in Cloudflare's edge cache for 30 seconds (errors never), and the response says `Cache-Control: public, max-age=30`.

**Pinnacle's guest API randomly refuses some calls** with `401 "No authorization token provided"` and keeps refusing that call for a few seconds. `pinnacle-odds` reports which leagues failed (`failedLeagues`), and the Betting Notebook asks again 10 seconds later (twice at most) while showing a red warning icon. The response headers `X-Upstream-Cache` and `X-Upstream-Failures` say how each upstream call was served and why it failed.

### Adding a Worker

1. Create `workers/<name>/` with `worker.js`, `wrangler.jsonc` (`name`, `"main": "worker.js"`, `compatibility_date`) and `worker.test.js`.
2. Apply the cache rule above. For a FotMob endpoint, don't write it by hand: `export default fotmobWorker({ param, pattern, buildPath, headers })` from `workers/fotmob-proxy.js` does CORS, the cache, error passthrough and input checking (see `workers/fotmob-fixtures/worker.js`).
3. Add a `cloudflare/wrangler-action` step for it in `.github/workflows/deploy-workers.yml` (`workingDirectory: workers/<name>`).
4. Add it to `WORKERS` in `src/status/workers.js` so the Status page pings it (include standard params in `ping` if it needs them).
