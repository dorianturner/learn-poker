# Agent guide: learn-poker

A study app that takes a beginner to winning NL25 6-max cash: notes, scored games, a learning
path with gates, spaced repetition and solver-backed feedback. Next.js App Router, TypeScript
(strict), Drizzle/Postgres for sync, IndexedDB on the device, an offline Rust solver.

Read `docs/ARCHITECTURE.md` before changing structure, and `REVIEW.md` for what review checks.

## Commands

| Do | Run |
|---|---|
| Everything CI checks (run before every PR) | `npm run check` |
| Type check | `npm run lint` |
| Unit tests (about 3s) | `npm test` |
| Module boundaries | `npm run check:boundaries` |
| Escape-hatch ratchet | `npm run check:hatches` |
| Production build | `npm run build` |
| End-to-end (Playwright, slow; not in CI yet) | `npm run e2e` |
| Dev server | `npm run dev` (no env needed: PGlite stands in for Postgres) |

## Where things live

- `content/curriculum.ts`: **single source** for stages, notes, games and gates. Add a game here first.
- `components/game/registry.ts`: one loader per game; type-checked against the curriculum.
- `lib/games/`: game engines, plain TypeScript, no React. Views in `components/game/games/` only render.
- `lib/poker/`: pure poker core (cards, ranges, evaluator). Depends on nothing but `data/`.
- `lib/progress/`: pure progress maths, shared by client and server. No I/O.
- `lib/store/` (client, IndexedDB + outbox) and `lib/server/` (server sync) do the I/O.
- `lib/solutions.ts`: loads solver output through `SolutionsPort`; engines take the port as a parameter.
- `db/`, `drizzle/`: schema and migrations. Server-only.
- `public/solutions/`, `data/preflop/`: generated data. Regenerate with the scripts, never hand-edit.

## Rules

1. **Never weaken a check to make it pass.** Do not delete, skip or loosen a test or assertion,
   cast to `any`, add `@ts-ignore` or `as unknown as`, or edit the boundary rules. If a test
   looks wrong, or the task can't be done without weakening a check, **stop and report** what
   you found and why. `npm run check:hatches` fails if escape hatches increase.
2. **One PR, one intent.** Title starts with `feat:`, `fix:`, `refactor:`, `test:`, `chore:`,
   `docs:` or `perf:`. At most 400 changed lines of code. A refactor needed first is its own PR.
   A `refactor:` must not change behaviour or the contract tests.
3. **Plan first for anything non-trivial**: new module, new dependency, schema change, a change
   across more than one area of `lib/`. Write the plan (goal, approach, files, how you'll verify,
   what gets deleted) and wait for approval before coding.
4. **Protected files** (`PROTECTED` in `scripts/check/protected.mjs`) define what "correct"
   means. Don't change them to make your change pass; if one genuinely needs changing, say why
   in the PR, and review holds it to a stricter bar. The architectural subset
   (`ARCHITECTURAL`, also in `.github/CODEOWNERS`) needs the owner's `owner-approved` label.
   Never add a label yourself.
5. **Respect the boundaries.** `npm run check:boundaries` tells you how to fix a violation; follow
   its message rather than restructuring around it.
6. **Tests:** test behaviour through public functions (engines, `derive`, parsers, API routes),
   not internals. Mock only real edges (network, clock, IndexedDB, solver files).
7. **Data honesty:** numbers shown to the player come from charts and solves, never hand-written.
8. **Fill in the PR template**, including "tests changed or removed, and why".
9. If you change structure, update `docs/ARCHITECTURE.md` in the same PR. `npm run check:docs`
   fails if a doc names a file that no longer exists.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
