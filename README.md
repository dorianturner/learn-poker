# Poker Training

A free web app that takes a beginner to winning NL25 6-max cash: short notes, scored games, a learning path with measured gates, spaced repetition of your worst spots, and solver-backed postflop feedback. Black on white, installable on iPhone, works offline, syncs progress through Google sign-in.

Study and review only: it never reads a live table, and imports run after a session ends.

Deploying: see [DEPLOY.md](DEPLOY.md).

## Run it locally

Needs Node 22 (`.nvmrc`). With nvm: `nvm use`.

```sh
npm install
cp .env.example .env.local     # then fill in AUTH_SECRET (npx auth secret)
npm run dev                    # http://localhost:3000
```

Without `DATABASE_URL` the server uses **PGlite**, an in-process Postgres stored in `.pglite/`, and applies the migrations itself. Set `AUTH_DEV_LOGIN=1` and `NEXT_PUBLIC_DEV_LOGIN=1` in `.env.local` to get a **Dev sign-in** button that signs in as `dev@localhost` without Google. It only exists when `NODE_ENV` is not `production`.

`npm run dev` compiles each page the first time you open it, so the first visit to every page is slow (seconds, longer while the solver is using the CPU). For using the app rather than editing it, run the production build, where every page is prerendered and switching is instant:

```sh
npm run local        # build once (about a minute), then serve on http://localhost:3000
```

The service worker (offline, install) is only registered in this production mode.

## Tests

```sh
npm run lint      # TypeScript
npm test          # Vitest: evaluator, ranges and charts, scoring, spaced repetition,
                  # mastery, gates, server sync merge (PGlite), hand-history parser,
                  # solver output sanity
npm run build
npm run e2e       # Playwright, Chromium at 375 and 1440 px, against `next start` (port 3200)
                  # and `next dev` (port 3201, dev sign-in, throwaway PGlite in .pglite-e2e)
```

WebKit (closest to iPhone Safari) needs system libraries once: `sudo npx playwright install-deps webkit`, then `E2E_WEBKIT=1 npm run e2e`.

## Layout

```
app/                    routes: / (Learning path), /today, /practice, /progress,
                        /s/[n] stages, /n/[id] notes, /g/[id] games, /review/*, /real/*,
                        /api/auth, /api/sync, /api/progress, /api/account
components/             shell, views, game frame and the 22 games (components/game/games)
content/curriculum.ts   stages, notes, games, targets and gates: the single source for
                        the tree, the Practice grid and gate checks
content/notes/*.md      the 24 notes
content/spots.ts        spot catalogue per game (what Leaks and Today track)
data/preflop/charts.json  6-max preflop charts, imported from Leakproof (scripts/preflop/import-leakproof.ts)
data/preflop/solve/       the platform's own 6-max preflop solve, kept as a model reference
lib/poker/              cards, ranges, 7-card evaluator, textures
lib/progress/           mastery, spaced repetition, gates, Today: pure functions shared
                        by client and server
lib/store/              IndexedDB store with an outbox, and the sync client
lib/hh/                 hand-history parser and nearest-spot scorer
lib/server/             sync validation, merge and recompute
db/, drizzle/           Drizzle schema and migrations
sw/sw.ts                service worker (built by scripts/build-sw.mjs after next build)
scripts/solver/         offline batch solver (Rust)
public/solutions/       solver output: one gzipped JSON per spot, plus manifest.json.gz
```

## Progress model

Every decision is written to IndexedDB first, then queued in an outbox and posted to `/api/sync` in batches of up to 200 (at the end of a round, when the tab is hidden, and when the connection returns). The server inserts by client UUID and ignores duplicates, so retries and several devices merge by union. On first sign-in the guest's local history uploads and joins the account.

- **Spot mastery**: EV spots use the average EV lost over the last 20 decisions, scaled to a 10-decision grade (A under 0.3bb, B under 0.7bb, C under 1.2bb). Fact spots need 95% right over the last 30.
- **Spaced repetition**: a clean decision (under 0.05bb lost, or right) moves the spot along 1, 3, 7, 14, 30 days, at most once a day. A mistake brings it back tomorrow.
- **Gates**: a stage passes when every game in it meets its target in Learning path mode. Practice rounds never change gates. Gates can be overridden on Progress.

## Solver data

Postflop games read precomputed equilibrium solutions. Nothing is solved in the browser.

- Scenarios: BTN vs BB single-raised pot (40 flops, full flop, turn and river tree), CO vs BB single-raised pot (24 flops, flop decisions) and BTN vs CO 3-bet pot (24 flops, flop decisions). 100bb, no rake, ranges from the platform's preflop solve at the time (`data/preflop/solve/charts.json`), sizes as listed on every spot.
- Each flop is solved to about 0.5% of the pot (exploitability is shown on every spot).

To re-solve (needs Rust; about 2 hours on 16 cores, up to 6.5 GB RAM per flop):

```sh
npm run solve        # writes scripts/solver/jobs.json and runs the solver; skips flops already in scripts/solver/out
npm run solutions    # turns scripts/solver/out into public/solutions/*.json.gz and the manifest
```

The solver crate uses [postflop-solver](https://github.com/b-inary/postflop-solver) (AGPL-3.0). It runs only offline on your machine; the app ships its numeric output, not the solver.

## Data honesty

- 6-max preflop charts come from [Leakproof preflop ranges](https://github.com/a-hanamoto/leakproof-preflop-ranges), game `6max-100bb-norake`, version 1.0.0, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: converted to this app's chart format (frequencies floored to 4 decimals, an all-in facing an all-in recorded as a call), plus combo-weighted averages for hand-history scoring. The source file is kept at `scripts/preflop/sources/`. These charts carry no EVs, so 6-max preflop games are marked against chart frequency.
- Heads-up preflop charts and EVs are solved by the platform (`scripts/preflop/solve-hu.ts`).
- The 3-bet ladder's EV loss is an estimate from chart frequencies, labelled as one.
- Imported hands are matched to the nearest solved spot by position, pot type and board texture. The review says what each decision was matched to. Turn and river decisions from imports are listed but not scored.
- Win rates are always shown with a 95% interval.
