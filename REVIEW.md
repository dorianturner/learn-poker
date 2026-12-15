# Review rules

> **Starter set for the owner to edit.** These are the judgment calls that no linter makes.
> Keep it short enough that a reviewer applies all of it: promote a rule to a mechanical check
> when you can, and delete rules that never fire or keep misfiring.

How to review with these rules:

- Read the PR description, the plan (if there is one) and `docs/ARCHITECTURE.md` first.
- Every finding cites a rule ID. A finding with no rule behind it is a suggestion, not a blocker.
- Only **[blocking]** findings must be fixed before merge. Don't ask for changes that add
  abstraction or code just to satisfy a **[nit]**.
- Before posting a finding, re-read the code and confirm it is real.

## Shortcuts

### R-01 No weakened checks  [blocking]
A test, assertion or type was loosened, skipped, deleted or special-cased so the change passes.
Detect: diff of `tests/`, new `?? 0` / `|| []` fallbacks that hide a missing value, conditions on
test-only values, removed `expect` lines. The PR's "tests changed" section must justify every one.

### R-02 Root cause, not call-site patch  [blocking]
A bug fixed by special-casing one caller or one input, when the cause is in shared code.
Detect: a new `if` for one game id, seat, spot or hand string.

### R-03 Numbers come from data  [blocking]
Frequencies, EVs, sizes or ranges shown to the player are written by hand instead of read from the
charts or solves. (The app's data-honesty rule.)

## Design

### R-10 No speculative abstraction  [blocking]
A new interface, base class, factory, option or generic parameter with one implementation or
one caller. Detect: count uses of the new abstraction across the repo.
Bad: a `ChartProvider` interface with only the Leakproof charts behind it.

### R-11 Reuse before writing  [blocking]
A new helper that does what an existing one does. Detect: search `lib/poker/`, `lib/games/` and
`lib/progress/` for the same purpose before approving (card parsing, range maths, sampling,
EV loss and grading are all already there).

### R-12 Curriculum is the single source  [blocking]
Game, stage, note or gate facts written anywhere other than `content/curriculum.ts`.

### R-13 Engines stay plain TypeScript  [blocking]
Game logic in a React component, or React in `lib/games/`. Views render; engines decide.

### R-14 Locality over DRY between games  [nit]
Two games sharing a 10-line snippet is fine. Extract shared code at the third use, into the
lowest module that all users may import.

## Code

### R-20 No swallowed errors  [blocking]
An empty `catch`, or a `catch` that returns a default without logging or surfacing the error.
Sync and storage failures must reach `SyncState`.

### R-21 Comments explain why  [nit]
No comments narrating the code or the change ("added null check"). Keep the existing style:
a short header saying what the file owns and any non-obvious invariant.

### R-22 Names from the game  [nit]
Use the poker terms already in the code (spot, scenario, node, line, seat, EV lost, grade).
No new synonyms for the same thing.

## Docs

### R-30 Structure change updates the architecture  [blocking]
A new module, new dependency, new cross-module import direction or schema change without a
matching update to `docs/ARCHITECTURE.md` (and a decision record in `docs/decisions/` for
dependencies and schema).
