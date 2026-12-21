This project is for fetching movie screening data and displaying it will filtering capabilities.
The project aggregates data from multiple sites and also merges film data from top movie lists. 

## Data refresh

The frontend reads the schedule from the Cloudflare Worker (`cloudflare-worker/`), which serves it from KV.
A cron trigger in `cloudflare-worker/wrangler.toml` asks the backend (`/api/movies/cinematheque/days`) to scrape
the next `FETCH_DAYS` (45) days and merges the per-day results into what it already has:

- A day that failed to fetch (error, timeout, or the site's rate-limit page) keeps its previous data.
- The source drops screenings once they are past, so a refresh keeps a day's stored screenings whose time has
  already passed (`/api/schedule` still includes today's). Future ones it no longer lists are removed.
- A scrape that found no movies at all is rejected, so a broken scrape never wipes the site.
- Days are stored as one KV value per month and kept permanently (past days stay as history, about 60 KB
  per month, far below KV's 25 MiB value limit; KV values without an expiry never expire). The served
  schedule only contains today onwards, and the UI only lists days that were actually fetched.

The backend is a stateless scraper; the worker is the only writer to KV.

- `GET /api/schedule` returns `{ updatedAt, dates, movies }` (what the frontend uses).
- `GET /api/history` lists the months that have past days, newest first; `GET /api/history/YYYY-MM` returns
  that month's past days in the schedule's shape (for the `/history` page).
- `GET /api/screened` returns every movie ever stored with all its screening times (for the list pages).
  This and the month list are rebuilt on every refresh (or on first request after a deploy).
- `GET /api/health` shows when the data was last refreshed, and which days failed.
- `.github/workflows/check-data.yml` checks `/api/health` daily (and on demand) and fails, so GitHub emails the
  owner, if it is unreachable, older than 26 hours, empty, missing dates, or has no screenings 7 days ahead.
- Each movie can carry `director`, `languages`, `subtitles` (empty means none) and `durationMinutes`, and each
  screening a `ticketUrl`; all are optional. Films sharing a title stay separate when their years differ.
- `POST /api/refresh` triggers a refresh on demand (rate-limited to once per 5 minutes).

The worker deploys from GitHub Actions (`.github/workflows/check-worker.yml`): every push is type-checked and
validated, and pushes to `main` run `yarn deploy` (deploy, then refresh and verify the data). This needs the
`CLOUDFLARE_API_TOKEN` (the "Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID` repository secrets;
without them the deploy job is skipped.

## Frontend loading

The page is built so everything needed for the first screen downloads in parallel with the JS bundle:

- `index.html` preloads the schedule, the two critical fonts (self-hosted; the title font is subset to its
  letters) and the background image, which an inline script picks before any JS runs.
- Backgrounds ship as AVIF with a WebP fallback (add new ones with `yarn optimize-background <image>`).
- The last schedule is kept in `localStorage` and rendered immediately, then revalidated with an ETag.
- A service worker (`public/sw.js`) serves the hashed JS/CSS and backgrounds from cache on repeat visits. Pages are
  fetched from the network first (so a deploy shows up on the next load), falling back to the cached page when
  offline or after 2.5 s.

## Pages

- `/` the schedule, `/history` past days (loaded a month at a time as you scroll, with search across all
  of history). The schedule shows only screenings that have not started yet (Israel time); times link to
  the ticket page, the date count expands the film's other dates, and the star saves a film (in this
  browser only; see the Saved filter). Search (title or director) and filters are kept in the URL
  (`/?q=fellini&f=pre-2020,saved`). A note appears if the data is more than 36 hours old.
- `/lists/ss-directors-2022`, `/lists/ss-critics-2022`, the same for `2012`, and `/lists/tspdt-1000`: the Sight & Sound
  directors' and critics' polls (a card shows one badge per poll, the newest edition the film is on) and They Shoot Pictures, Don't They?'s 1,000 Greatest Films, each film
  linked to IMDb and to when the cinematheque screened it. Schedule and history cards get badges with the
  rank. The datasets are built by `frontend/scripts/lists/build-lists.py`
  (sources and the matching rules are described there and in `src/lists/match.ts`; matching is strict:
  same normalized title and a year within one).
- Routing uses TanStack Router (`frontend/src/router.tsx`). GitHub Pages only serves files, so the build
  writes a copy of `index.html` for each route.
- The film stills at the top of each page, their framing and credits are in `frontend/src/backgrounds.ts`.
  `?debugbg` on any page shows a picker to flip through them (`?debugbg=<name>` opens a specific one).

## Code quality

All three packages (`frontend`, `cloudflare-worker`, `backend-node`) are TypeScript with `strict` and
`noUncheckedIndexedAccess`, linted with typescript-eslint's `strict-type-checked` rules plus a ban on type
assertions (`as`) and non-null assertions (`!`). Data from the network, KV and the list files is validated
with zod instead of being cast. Each package runs `yarn typecheck`/`yarn lint`/`yarn test` in CI (Node 24).
TypeScript is pinned to 6.0, the newest version typescript-eslint supports.

For local development run the worker (`cd cloudflare-worker && yarn dev`, port 8787) and the frontend
(`cd frontend && yarn dev`); set `VITE_API_URL` to point the frontend at another API.
