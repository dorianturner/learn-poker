# 0001: Guardrails for agent-written code, and which docs stay current

Date: 2026-12-15. Status: proposed.

## Context

Most of this repo's code is written by coding agents. Agents finish the task they are given, but
left alone they drift: they take shortcuts on tests, add needless structure, and docs fall out
of step with code. The product spec has already drifted (it lists games that don't exist and
puts heads-up out of scope). Review by hand doesn't scale with agent output, and the repo had no
CI.

## Decision

1. **Quality lives in checks, not in review.** CI runs on every PR: type check, unit tests,
   module boundaries (dependency-cruiser), an escape-hatch ratchet, a doc-path check and the
   production build. `npm run check` runs the same locally.
2. **Ratchet, don't rewrite.** Existing escape hatches are baselined; the count can only go down.
   New rules are added with a baseline of existing violations, a few at a time.
3. **Protected files.** Rules, architecture docs, schema and contract tests are listed in
   `.github/CODEOWNERS` and `scripts/check/protected.mjs`. Changing them needs the owner's
   `owner-approved` label in CI, and a local Claude Code hook asks first. GitHub doesn't let a
   solo owner approve their own PR, so the label stands in for a Code Owner review.
4. **Small, typed PRs**: one intent each, a type prefix, at most 400 changed lines of code.
5. **Few living docs.** Only `AGENTS.md` (a short map), `docs/ARCHITECTURE.md` and `REVIEW.md`
   are kept current, each rule naming its enforcer. Decisions are recorded here as dated records
   that are superseded, never edited. Feature plans are disposable and live in the PR.
6. The product spec stays as the original brief and is not updated. Its still-true parts move
   into `docs/ARCHITECTURE.md` or decision records when they are next needed.

## Consequences

- PRs that touch protected files fail CI until the owner labels them. That is the point.
- Agents get fast, specific feedback (boundary and ratchet messages say how to fix the problem),
  so fewer issues reach review.
- End-to-end tests are not in CI yet (they need browsers and two servers); a later PR.
- Next steps: burn down the baselined escape hatches at the database and sync boundary, add a
  duplication check, and run mutation testing on `lib/progress` and `lib/poker`.
