# Architecture

> **Draft for the owner to edit.** Built from the import graph and the code as of December 2026,
> not from the product spec. Where this says "stable" or "volatile", that is a guess to confirm.

This file says how the code is shaped and which rules hold it in shape. Every rule names what
enforces it. A rule that nothing enforces belongs in `REVIEW.md` (the AI reviewer checks it) or
nowhere. There is no product spec: what the product is lives in `content/curriculum.ts`, and why
in the decision records; see `docs/decisions/0002-retire-product-spec.md`.

## Shape

Mostly static: notes, games and solver output are built files served from the CDN. Serverless
routes handle only sign-in and progress sync. The device is the source of truth (IndexedDB with
an outbox); the server merges by client UUID.

```
app/ (routes, API)        components/ (client UI)
        │                         │
        ├──── lib/server ──── db/ │          (server only)
        │                         ├──── lib/store            (client I/O: IndexedDB, sync)
        ▼                         ▼
   lib/games   lib/hh   lib/progress (pure)
        │        │          │
        ▼        ▼          ▼
   lib/explain  lib/scoring  lib/solutions (SolutionsPort)  content/ (curriculum, spots)
        │
        ▼
   lib/poker (pure core) ── data/
```

Arrows point the way imports may go. Nothing points up.

## Modules

| Module | Owns | Stability |
|---|---|---|
| `lib/poker/` | Cards, ranges, 7-card evaluator, board textures, preflop charts | Stable |
| `lib/scoring/` | EV-loss thresholds and grades (`CLEAN_EV`, `MISTAKE_EV`) | Stable |
| `lib/solutions.ts` | Loading solver output; `SolutionsPort` interface | Stable interface |
| `lib/explain/` | Feature-based explanations of a decision | Volatile (wording) |
| `content/curriculum.ts` | Stages, notes, games, targets, gates: **the single source** | Volatile (content), stable (shape) |
| `content/spots.ts`, `content/heuristics.ts`, `content/preflop-seats.ts` | Spot catalogue, rules of thumb, seat data | Volatile |
| `lib/games/` | Game engines: deal a question, judge an answer, save and restore it | Medium |
| `lib/hh/` | Hand-history parser and nearest-spot scorer | Medium |
| `lib/progress/` | Mastery, spaced repetition, gates, Today: pure functions | Stable |
| `lib/store/` | IndexedDB store, outbox, sync client | Stable |
| `lib/server/` | Sync validation, merge, recompute | Stable |
| `db/`, `drizzle/` | Postgres schema and migrations | Stable; changes need a decision record |
| `components/game/` | Game frame, table, and one view per game in `components/game/games/` | Volatile (UI) |
| `components/views/` | Page-level views | Volatile (UI) |
| `app/` | Routes and API handlers; thin | Medium |
| `scripts/` | Offline jobs: preflop solve and import, postflop solver (Rust), solutions build | Medium |

## Rules and what enforces them

| Rule | Enforced by |
|---|---|
| No circular imports | `.dependency-cruiser.cjs`: `no-circular` |
| `lib/poker` imports only itself and `data/` | `core-is-pure` |
| `lib/` and `content/` never import `components/` or `app/` | `domain-not-ui` |
| `lib/progress` does no I/O (no store, server, db) | `progress-is-pure` |
| `db/` only from `app/api`, `auth.ts`, `lib/server` (and tests) | `db-server-only` |
| `components/` never imports server code | `server-code-not-in-client` |
| Every curriculum game has a loader, and vice versa | TypeScript: `LOADERS` is keyed by `GameId` in `components/game/registry.ts` |
| Curriculum, registry, solver data and progress agree | `tests/unit/contracts.test.ts` (protected) |
| Sync API behaviour | `tests/unit/server-contracts.test.ts` (protected) |
| No new `any`, `@ts-ignore`, double casts, skipped or focused tests | `scripts/check/escape-hatches.mjs` (ratchet; baseline in `scripts/check/escape-hatches.baseline.json`) |
| Docs name only files that exist | `scripts/check/doc-paths.mjs` |
| PR title type, 400-line cap, architectural files need the owner's `owner-approved` (since the last push) | `scripts/check/pr-rules.mjs` (CI, run from the base branch) |

## Patterns to copy

- **Adding a game:** add it to `content/curriculum.ts`, write the engine in `lib/games/` against
  `GameEngine` (`lib/games/types.ts`), its view in `components/game/games/`, and its loader in
  `components/game/registry.ts`. Engines take a `SolutionsPort` parameter instead of fetching,
  so tests pass a fake port. Model it on `lib/games/postflop.ts`.
- **Persisting something new:** a record kind in `lib/progress/records.ts`, written on the
  device through `lib/store/`, merged on the server in `lib/server/progress.ts`. Schema
  changes go through `drizzle/` migrations and a decision record.

## Tests

- **Contract tests** (protected): `tests/unit/contracts.test.ts`, `tests/unit/server-contracts.test.ts`.
  They pin how the parts agree and how sync behaves. Changing them means behaviour changed.
- **Unit tests** (everything else in `tests/unit/`): fine to rewrite when the code they cover is
  rewritten, as long as the PR says so.
- **End-to-end** (`tests/e2e/`): Playwright on phone and desktop sizes. Not run in CI yet.
- Volatile UI areas don't need unit tests; cover them through e2e.

## Known debt (baselined, to burn down)

- 27 escape hatches, mostly `as unknown as` casts at the database and sync boundary
  (`db/index.ts`, `lib/server/progress.ts`) and `GameImpl<any>` in the game registry.
- The product spec has drifted from the code (for example it lists Combo counter and Board sort,
  and puts heads-up out of scope).
