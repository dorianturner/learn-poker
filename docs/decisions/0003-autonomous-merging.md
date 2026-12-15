# 0003: Agents merge their own PRs after two independent AI approvals

Date: 2026-12-15. Status: accepted; rolling out. Supersedes decision 3 of
`docs/decisions/0001-guardrails-and-living-docs.md` where it conflicts.

## Context

The owner wants to work only at the level of what the product needs, not review ordinary PRs.
The playbook's default is that agents never merge their own code and a human reviews by risk.
A review of the repo against the playbook also found that nothing could block a merge: `main`
had no branch protection, and agents acted with the owner's admin rights.

## Decision

1. **Three identities, all GitHub Apps owned by the owner.** `learn-poker-author` opens PRs and
   turns on auto-merge. `learn-poker-review-rules` and `learn-poker-review-guard` review. None
   has admin rights. Agent sessions act as the author app, never as the owner.
2. **Two independent AI reviews are required.** Each reviewer is a fresh Claude Code session in
   CI with its own focus: *rules* checks the diff against `REVIEW.md` and cites rule IDs;
   *guard* looks for weakened checks and structure changes without docs. A workflow step, not
   the model, turns each verdict into an approval or a change request.
3. **A ruleset on `main` with no bypass actors** requires a PR, two approvals on the latest
   push (stale approvals dismissed), the `check`, `pr-rules` and both review checks, and squash
   merge. When all of that holds, GitHub auto-merges.
4. **Architectural changes are the one human gate.** A PR touching a path in `ARCHITECTURAL`
   (`scripts/check/protected.mjs`: the architecture doc, decision records, module boundaries,
   `package.json`, schema and migrations) also needs the `owner-approved` label, accepted only
   when the owner added it after the latest push. The rest of `PROTECTED` (rules, CI, check
   scripts, contract tests) is guarded by the bots: the *guard* reviewer applies a stricter bar
   to those files and blocks any change that loosens a check, and CI runs the check scripts from
   the base branch, so a PR can't change the rules it is judged by.
5. Agents never add labels, approve, or merge without auto-merge.

## Consequences

- Ordinary PRs merge with no human involved; the owner's attention goes to architectural
  changes and the weekly audit of random merged PRs.
- Bots judge changes to the rules that govern bots. The guard reviewer's stricter bar and the
  base-branch check scripts are what stop an agent loosening a check; the audit is the backstop.
- Review quality rests on the two reviewers and on CI. Taste-log entries become `REVIEW.md`
  rules or checks, as before.
- AI review runs on the owner's Claude subscription; when its usage limit is hit, PRs wait.
- `AGENTS.md` and `docs/ARCHITECTURE.md` describe this workflow once the ruleset and author app
  are live, in the PRs that make them true. Until then the ADR 0001 workflow applies.
