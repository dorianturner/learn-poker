# 0002: Retire the product spec

Date: 2026-12-15. Status: accepted. Supersedes decision 6 of
`docs/decisions/0001-guardrails-and-living-docs.md`.

## Context

Decision 0001.6 kept the product spec as the original brief, not kept current. In practice a
stale spec in the repo root misleads agents: they read it as current and it disagrees with the
code (it lists games that don't exist and puts heads-up out of scope).

## Decision

The product spec is deleted from the repo; git history keeps it. What the product is lives in
`content/curriculum.ts` (stages, notes, games, gates), how it is built in
`docs/ARCHITECTURE.md`, and why in these decision records.

## Consequences

- One fewer document that can drift, and nothing for an agent to mistake for current intent.
- Anyone who wants the original brief reads it from history (commit `deee6f5`).
