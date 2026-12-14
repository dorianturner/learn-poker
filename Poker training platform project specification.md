# Poker training platform: project specification

Dec 14, 2026 · @Dior

## Purpose and scope

A free web app that takes a numerate beginner to a winning NL25 6-max cash player through short theory notes and fast, scored games. Users sign in with Google and their progress syncs across laptop and iPhone. It is hosted at no cost on Vercel's Hobby plan with a free Neon Postgres database.

- **Format covered:** online 6-max No-Limit Hold'em cash, 100bb. Tournaments, heads-up and live play are later expansions.
- **Two ways to use it:** the **learning path** (stages in order, unlocked by gates) and **practice** (any game, any time, never affects the path). Both feed the same progress and review.
- **Core loop:** read a note → play its game → see what you lose EV on → the platform serves more of that spot.
- **Scoring principle:** decisions are scored in big blinds of EV lost against a solver baseline, never as right or wrong, because solver strategies mix.
- **Content source:** preflop charts and postflop solutions generated offline by an open-source solver and shipped as static files. The app never solves during play.
- **Explanations:** every "why" is generated from computed spot features (range equity, nut advantage, equity distribution, blockers) plus the solver output, never from free text alone.
- **Accounts:** Sign in with Google only. Guests can play with progress kept on the device, and it merges into their account when they sign in.
- **Cost:** £0 to run within the free tiers. The app stays personal and non-commercial, which Vercel's Hobby plan requires.

## Learning path

Seven stages run in order, and each unlocks when a measured gate is met, so the player always knows what to work on next. Locked stages stay readable, but their games open with a notice naming the gate.

*Diagram: Seven stages, each unlocked by a measured gate (learning path · 7 stages, 5 gates)*

Real play unlocks once preflop is passed and runs alongside stages 3 to 6, so real hands feed the review queue from early on. Gates are checked on the Progress page and can be overridden by the player.

## Style

Black on white, flat, square and typographic: a documentation site that happens to contain games. The game table and cards are the only drawings.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | #ffffff | #111111 | Page |
| `--bg-muted` | #efefef | #222222 | Group headers, hover, empty bars, face-down cards |
| `--fg` | #111111 | #f2f2f2 | Text, primary buttons, filled bars, hero seat |
| `--fg-muted` | #5c5c5c | #a3a3a3 | Metadata, folded seats, key hints |
| `--rule` | #111111 | #f2f2f2 | Containers, nav boxes, header rule, cards |
| `--rule-soft` | #d6d6d6 | #3a3a3a | Row dividers, tree guide lines |
| `--focus` | #111111 | #f2f2f2 | 2px outline, 2px offset |

- **Type:** Inter for text (fallbacks Helvetica Neue, Helvetica, Arial); JetBrains Mono for numbers, card faces, hand codes and key caps. Sizes 15px/1.5 body, 13px meta, 17px row titles and breadcrumbs, 20px section headings, 32px page and game titles. Two weights: 400 and 600.
- **Spacing:** 4px base; steps 8, 12, 16, 24, 32, 48.
- **Shape:** radius 0 everywhere. 1px borders. No shadows, gradients or decorative imagery.
- **Motion:** none. State changes are instant; only hover and focus colour swaps animate, and nothing moves under reduced motion.
- **Icons:** Lucide, inlined SVG, 16px, 1.5px stroke. Only folder, file-text (notes), file-code (games), chevron, arrow-up-right, search and external-link.
- **Emphasis:** inversion, not colour. The current item, primary button and hero seat are `--fg` fill with `--bg` text. Dashed borders mean planned, locked or folded.
- **Cards:** monochrome; suit symbols carry the suit. Face-down cards are `--bg-muted` blocks.
- **Controls:** 44px minimum targets, 16px inputs, every action has a key shown in a `kbd` cap.

## Layout

Two columns: a 280px repository tree on the left and one page at a time on the right, inside a 1440px maximum width. Each tree entry has its own URL hash, so any note or game can be bookmarked.

**Sidebar (280px, sticky, own scroll)**

- Brand block: "Poker Training" with "Repository" under it; links to Learning path.
- Main navigation, four rows: Today (file-code, badge = decisions due), Learning path (folder, badge = current stage of 7), Practice (file-code), Progress (file-text).
- "Repository" label, then the folder tree: one folder per stage with Notes and Games sub-groups, chevrons, folder icons and a 1px soft guide line per level. Folders collapse; state is remembered.
- Each page row: file-text icon for notes, file-code for games. Right-aligned mono badge: grade or best score for games, ✓ for read notes, "new" for unplayed games.
- Locked stages: dashed folder icon, muted text and a "Locked" label. They stay clickable and open with a notice naming the gate; their games are still playable from Practice.
- Current page row: `--bg-muted` fill, weight 600.
- Account row pinned at the foot: Google avatar and first name. It opens a menu with Export progress, Delete account and Sign out. Guests see "Sign in with Google" there instead.

**Top bar (main pane)**

- Breadcrumb of the page's folders, the last part in 600.
- Search box (320px, search icon, `/` key cap): filters the tree live; Enter opens the first match; Escape leaves.
- 1px `--rule` line under the bar.

**Page types**

1. **Learning path page (home):** H1 with the current stage and a line on how the path works; primary "Start today's 10" and secondary "Free practice" buttons.
   - Stage list: one row per stage with number, name, one-line focus, mastered spots bar and a Passed / In progress / Locked / Open label.
   - The current stage expands to show Read (its notes, ✓ when read, "Up next" on the first unread) and Play (its games with grades), plus a dashed gate box with progress towards the gate.
   - Right rail: Today card (due spots, worst first, Start), This week stats (decisions, EV lost per decision, streak, notes read) and a "Just want to play?" link to Practice.
2. **Note page:** max 760px. Meta line (note n of m, read time, read state), then sections divided by 1px `--rule` lines, an "On this page" rail, Play it buttons into its games, and previous/next links.
3. **Game page:** breadcrumb plus a **mode toggle** (Learning path | Practice) and one line saying whether the round counts towards the gate.
   - One bordered game frame, max 960px, with a HUD strip (3–4 stat cells), a timer bar for sprints, and a stage of at least 460px.
   - Three screens: intro (title, rules, key caps, Start), play, and result (grade or score, mistakes, Play again, link to Progress).
4. **Practice page:** shortcut cards (Random game, Mistake bank, Worst spot), stage and type filter chips with a game count, then a card grid of every game with stage, type, one line, best score and Play. Games beyond the current stage have dashed borders and an "Ahead of your path" tag.
5. **Progress page:** an H1 that states the finding (e.g. the costliest spot), a stats strip, an 8-week EV-lost bar chart, mastery by stage, a leaks table with Drill links, and recent rounds tagged Path or Practice.

**Responsive**

- Under 1100px: content uses the full main width.
- Under 760px: the phone layout below applies.

## Phone and installable web app

The platform is a mobile-first web app that iPhone users install from Safari with Add to Home Screen. Installed, it opens full screen on Today, works offline and keeps progress on the phone. Every game must be fully playable one-handed in portrait.

**Installable app**

- Web app manifest: name "Poker Training", short name "Poker", `display: standalone`, start URL Today, theme and background colours from `--bg`.
- 180px apple-touch-icon and a 512px icon: a black square with a white card outline, no other imagery.
- A service worker caches the app shell, all notes and the solution data for unlocked stages, so every game works offline.
- Progress is written to IndexedDB first and synced to the account (see Architecture and data), so play works offline and nothing is lost if Safari clears a website's storage. An installed iPhone app has its own cookies, separate from Safari, so the user signs in once inside the installed app.

**Phone layout (under 760px)**

- Top bar, 56px: a back link with chevron to the parent folder (replacing the breadcrumb), the page title truncated to one line, and a search icon.
- Bottom tab bar with four tabs, each icon plus label: Today (file-code), Learn (folder), Practice (file-code) and Progress (file-text).
- Learn shows the learning path: the Today card, the current stage expanded with its next note, games and gate, then the other stages. Tapping a stage opens its folder from the repository tree.
- The search icon in the top bar opens search full screen, with the keyboard up and results updating as you type. The account menu sits on the Progress tab.
- Safe areas: `viewport-fit=cover` with `env(safe-area-inset-*)` padding, so nothing sits under the notch, Dynamic Island or home indicator.
- Notes: one column, 16px body text, the Play button fixed above the tab bar.

**Games on a phone**

- Actions sit in a fixed bar at the bottom of the game, full width and at least 48px tall, within thumb reach. Key caps are hidden on touch screens.
- HUD: one row of three compact stat cells. Best score moves to the result screen.
- Table: portrait 3:4, villain at top, hero at bottom, folded seats shown as small dashed labels. Five board cards must fit across a 375px screen, with each card at least 52px wide.
- Feedback after a decision opens as a bottom sheet over the table, with Next at its foot. The table stays visible above it.
- The 13×13 grid fills the width (about 26px cells on a 375px screen). Drag painting works with one finger; a long press shows the hand code.
- No accidental zoom or selection: `touch-action: manipulation` on controls, `touch-action: none` on the grid, 16px inputs, no text selection in the game stage.
- Timed games pause when the app goes to the background, and resume on a 3-2-1 count.
- Hand history import uses the Files picker to choose .txt exports.

**Performance and checks**

- App shell under 150 KB gzipped. Solution data loads per spot and is cached, so a game starts in under 1 second once installed.
- Test on a 375px iPhone (SE) and a 430px iPhone (Pro Max), in Safari and installed, portrait and landscape, light and dark, and with larger system text.

## Repository structure

The tree mirrors the learning path: one numbered folder per stage, each split into Notes and Games, plus a Today page at the top and a Review folder at the bottom. Notes and games are named for the skill, not the stage.

- **Today** (game): the daily session built by spaced repetition. Beside it in the main navigation: \*\*Learning path\*\* (home), \*\*Practice\*\* (every game, free play) and \*\*Progress\*\*
- **1 Foundations**
  - Notes: Rules and hand rankings · Positions and action order · Pot odds and equity · Outs and the rule of 2 and 4 · Combos and blockers
  - Games: Hand ranking duel · Pot odds blitz · Outs counter · Combo counter
- **2 Preflop**
  - Notes: Opening ranges by position · Big blind defence · 3-betting and facing 3-bets · Blind vs blind
  - Games: Open or fold · Paint the range · Defend or fold · 3-bet ladder
- **3 Flop**
  - Notes: Range and nut advantage · Board textures · C-bet sizing · MDF and defending
  - Games: Board sort · Range bet guess · BTN vs BB flop · CO vs BB flop · BB vs c-bet
- **4 Turn and river**
  - Notes: Turn barrels and card classes · River bluffs and blockers · Bluff-catching · Polarised and merged sizing
  - Games: Turn card sort · Barrel or give up · River bluff or check · Bluff-catcher
- **5 3-bet pots and stack depth**
  - Notes: SPR and commitment · Playing 3-bet pots
  - Games: SPR sprint · 3-bet pot flop
- **6 Exploits**
  - Notes: How low-stakes pools deviate · Reading HUD stats
  - Games: Exploit mode · Profile the player
- **7 Real play**
  - Notes: Bankroll and moving up · Mental game and tilt · Weekly study routine
  - Pages: Hand history import · Hand review · Session log
- **Review**
  - Leaks · Mistake bank

## Notes

Every note is one idea, readable in under five minutes, and ends in a game. Notes are stored as Markdown files with front matter (stage, game link, prerequisites) so they can be written and edited by hand.

Each note has the same four sections:

1. **The rule:** one or two sentences the player can carry to the table.
2. **Why:** the reasoning in terms of equity, range or nut advantage, or EV.
3. **Worked example:** one concrete hand or board with numbers.
4. **Play it:** a primary button into the linked game, filtered to this note's spots.

| Note | Rule it must state |
| --- | --- |
| Rules and hand rankings | Best five of seven cards; ranking order; kickers break ties |
| Positions and action order | Later position acts last postflop and can play more hands |
| Pot odds and equity | Required equity = call / (pot + bet + call) |
| Outs and the rule of 2 and 4 | Outs × 2 per card to come, × 4 from flop to river |
| Combos and blockers | Pairs 6, suited 4, offsuit 12; holding a card removes combos |
| Opening ranges by position | Ranges widen from UTG to BTN; open about 2.5bb |
| Big blind defence | Defend wide against late opens because of the price |
| 3-betting and facing 3-bets | Value plus blocker bluffs; fold most of the opening range to 3-bets |
| Blind vs blind | SB raises or folds most hands; BB defends very wide |
| Range and nut advantage | Range advantage → small, frequent bets; nut advantage → big bets |
| Board textures | Dry high boards favour the raiser; low connected boards favour the caller |
| C-bet sizing | Small on static boards, larger on dynamic boards |
| MDF and defending | Continue pot / (pot + bet) of the range against a bet |
| Turn barrels and card classes | Barrel cards that help your range or remove draws; give up on bricks for your bluffs |
| River bluffs and blockers | Bluff with hands that block calls and unblock folds |
| Bluff-catching | Call when the price beats how often they bluff; under-call low-stakes river raises |
| Polarised and merged sizing | Big bets polarise; small bets go wide and thin |
| SPR and commitment | Lower SPR means top pair can stack off |
| Playing 3-bet pots | Ranges are stronger and SPR lower, so c-bet more and smaller |
| How low-stakes pools deviate | Pools under-bluff rivers and over-call small bets: value-bet thinner, fold more to big raises |
| Reading HUD stats | VPIP, PFR, 3-bet and fold-to-c-bet map to concrete adjustments |
| Bankroll and moving up | Move up with 30–40 buy-ins, move down below 20 |
| Mental game and tilt | Name your tilt triggers; set a stop-loss before the session |
| Weekly study routine | Drill, play, mark hands, review; ratio shifts from study to play as you improve |

## Games

There are 22 games: 21 across stages 1 to 6, plus Today. All share one frame, one set of rules and one scoring model, so a new game is mostly new data.

**Shared rules**

- **Three screens:** intro (title, one-sentence rules, key caps, Start on Enter), play, and result (score or grade, new-best marker, mistakes list, Play again, link to Review).
- **Two kinds of game:** timed sprints (45–60s, a drain bar, points for speed) for facts that must be instant, and rounds (10 decisions, no clock, graded by total EV lost) for judgement.
- **Scoring:** sprints give 1 point per right answer, +1 per 5 in a row. Rounds give a grade by total EV lost over 10 decisions: A under 0.3bb, B under 0.7bb, C under 1.2bb, D above.
- **Feedback:** after every decision in a round, show each action's solver frequency as a bar, its EV loss, the player's choice in bold, and a two-sentence why built from spot features.
- **Keys:** number keys for actions in order, R and F for raise and fold, Space for next, Enter to start, / for search. Actions are buttons too.
- **Logging:** every decision is saved (game, spot id, hand, action, EV lost, time taken) for Review and spaced repetition.
- **Table view:** postflop games use the six-seat table. Hero is always bottom centre and inverted; folded seats are dashed; the villain shows two face-down cards and a speech label with their last action. The pot and board sit in the centre.
- **Mode:** every round runs as Learning path or Practice, set by the toggle on the game page. Opened from Practice, a game starts in Practice. Path rounds count towards gates. Practice rounds feed Progress, the Mistake bank and spaced repetition, but never change gates or stage status, and any game can be played in Practice whatever the stage.

| Game | Stage | Type | Player sees | Player does | Scored by |
| --- | --- | --- | --- | --- | --- |
| Hand ranking duel | 1 | Sprint | Two seven-card holdings on one board | Picks the winner, or Split | Points |
| Pot odds blitz | 1 | Sprint | Pot and bet | Picks the required equity from 4 | Points |
| Outs counter | 1 | Sprint | Hand and flop | Types the clean outs | Points |
| Combo counter | 1 | Sprint | A hand class, with board cards removed | Types the number of combos | Points |
| Open or fold | 2 | Sprint | Position and two cards, folded to hero | Raise or fold | Points |
| Paint the range | 2 | Round | Empty 13×13 grid and a spot | Paints the range by click or drag | % of combos right |
| Defend or fold | 2 | Sprint | Opener's position, BB hand | Fold, call or 3-bet | Points |
| 3-bet ladder | 2 | Round | A preflop sequence with sizes | Fold, call, 3-bet or 4-bet at each step | EV lost |
| Board sort | 3 | Sprint | A flop and two ranges | Who has the range advantage, and who has the nut advantage | Points |
| Range bet guess | 3 | Round | A flop and the raiser's range | Slider: how often the range bets | Error in percentage points |
| BTN vs BB flop | 3 | Round | Table, hero hand, BB checks | Check, bet 33% or bet 75% | EV lost |
| CO vs BB flop | 3 | Round | As above, from the cutoff | Check, bet 33% or bet 75% | EV lost |
| BB vs c-bet | 3 | Round | Hero in BB facing a c-bet | Fold, call or raise | EV lost |
| Turn card sort | 4 | Sprint | Flop, line so far and a turn card | Good or bad barrel card | Points |
| Barrel or give up | 4 | Round | Turn spot after a called c-bet | Check, bet 50% or bet 125% | EV lost |
| River bluff or check | 4 | Round | River spot with a missed hand | Check, bet 75% or bet 150% | EV lost |
| Bluff-catcher | 4 | Round | Facing a river bet, size shown | Call or fold | EV lost |
| SPR sprint | 5 | Sprint | Pot and stacks | Picks the SPR band, and whether top pair stacks off | Points |
| 3-bet pot flop | 5 | Round | 3-bet pot table, hero as 3-bettor | Check, bet 25% or bet 50% | EV lost |
| Exploit mode | 6 | Round | Any postflop game with a named villain tendency | Same actions as the base game | EV lost against the nodelocked solve |
| Profile the player | 6 | Sprint | A HUD line (VPIP, PFR, 3-bet, fold to c-bet) | Picks the best adjustment from 4 | Points |
| Today | All | Round | Ten decisions picked by spaced repetition across all unlocked games | That game's actions | EV lost and points |

Range bet guess and Paint the range show the answer as the 13×13 grid, with each cell filled in proportion to its bet frequency. Exploit mode reuses the base game's screen and adds a villain card above the table naming the tendency, e.g. "Bluffs rivers half as often as equilibrium".

## Progress, review and spaced repetition

Progress is tracked per spot, not per game. A spot is one situation, e.g. "BTN vs BB flop, dry K-high", and the platform keeps sending the player back to the spots where they lose the most EV.

- **Mastery per spot:** a rolling average of EV lost over the last 20 decisions in that spot, shown as A to D with the same thresholds as rounds. Sprint facts use accuracy over the last 30 answers: 95% or more is mastered.
- **Spaced repetition:** each spot gets a due date. A clean decision (under 0.05bb lost) pushes it out (1, 3, 7, 14, 30 days). A mistake brings it back tomorrow. Today draws ten due decisions, the worst-graded first.
- **Mistake bank:** every decision that lost 0.3bb or more is saved with its table view and answer, to replay as its own round.
- **Review / Leaks:** spots sorted by average EV lost, each row with its hand count, a bar, and a Drill button that opens that game filtered to the spot.
- **Review / Progress:** one row per stage with mastered spots out of total and the gate status. One line per game shows the score trend over the last 10 rounds.
- **Real-play loop (stage 7):** an imported hand history is matched to its nearest solved spot, each hero decision is scored, and decisions that lost 0.3bb or more go to the Mistake bank and the repetition queue. Session log records hands played, results in bb/100 and a 1–5 tilt rating; results are shown with a confidence interval, never as a bare win rate.
- **Storage:** on the device first (IndexedDB), then synced to the user's account in Postgres, so the same progress shows on laptop and iPhone. Export as one JSON file from the account menu.

## Accounts and sign-in

Sign in with Google is the only sign-in method, built with Auth.js v5 (`next-auth`) and its Google provider. The app asks Google only for the basic `openid`, `email` and `profile` scopes, and never for Gmail, Drive or contacts.

- **Guest first:** anyone can open the app and play without an account; progress stays on the device. A one-line banner on Progress offers "Sign in with Google to keep your progress on every device". It never blocks play.
- **Sign-in flow:** the Sign in with Google button (Google's standard button) runs Google's consent screen and returns to `/api/auth/callback/google`. The user lands back on the page they came from. On first sign-in, guest progress on that device is uploaded and merged into the new account.
- **Session:** an encrypted JWT in an HTTP-only, Secure, SameSite=Lax cookie, valid 30 days and refreshed on use. Pages never wait on the database to know who is signed in.
- **What is stored about the user:** Google account id, email, name and avatar URL. Nothing else from Google.
- **Account menu:** Export progress (JSON), Delete account (removes every row for the user, then signs out), Sign out.
- **Protected routes:** only the `/api/*` data routes need a session. Notes, games and solution files are public static files, so a signed-out user loses nothing but sync.
- **Merging rule:** decisions are append-only with a client-made id, so a merge is a union with duplicates ignored. Spot state is recomputed on the server from the merged decisions.
- **iPhone:** an installed home-screen app keeps its own cookies, separate from Safari, so sign-in happens once inside the installed app. Google sign-in must open in the app's own browser sheet, not a pop-up window.

## Architecture and data

Almost everything is static, so the free tiers go a long way. Notes, games and solver output are pre-built files served from Vercel's CDN. Serverless functions only handle sign-in and progress sync, and the database is touched only when a user syncs.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router), TypeScript | First-class on Vercel; static pages plus a few API routes |
| Styling | Plain CSS with the Style tokens as custom properties | No UI kit to fight; matches the mockup exactly |
| Notes | Markdown files with front matter, compiled at build time | Edited by hand in the repo; zero runtime cost |
| Solver data | One gzipped JSON file per spot under `/public/solutions/`, with hashed names | Served from the CDN, cached forever, loaded on demand |
| Solving | TexasSolver (or the Rust postflop-solver) run offline by a script in `/scripts` | Never runs on Vercel |
| Auth | Auth.js v5, Google provider, JWT sessions, Drizzle adapter for the user table | Standard, free, no third-party auth bill |
| Database | Neon Postgres (Free), via Drizzle ORM and Neon's serverless driver | Free, scales to zero, works over HTTP from functions |
| Offline and install | Web app manifest plus a Serwist service worker | Precaches the shell, notes and unlocked solutions |
| Local store | IndexedDB (via `idb`) | Source of truth on the device; outbox for sync |
| Tests | Vitest for scoring and scheduling; Playwright on 375px and 1440px viewports | Covers the logic and both layouts |

**Sync**

1. Every decision is written to IndexedDB at once, with a client-made id (UUID), and queued in an outbox.
2. The outbox is sent as one batch to `POST /api/sync` at the end of each round, when the app goes to the background, and when the device comes back online. Never one request per decision.
3. The server inserts new decisions (duplicates ignored), updates the user's spot state and gates, and returns the changes since the client's last sync time.
4. `GET /api/progress` returns the full state on a new device or after a reinstall.

**Database tables**

| Table | Key columns | Notes |
| --- | --- | --- |
| `users` | id, google\_sub, email, name, image, created\_at | Auth.js adapter table |
| `accounts` | user\_id, provider, provider\_account\_id | Auth.js adapter table; links Google |
| `decisions` | id (client UUID), user\_id, game, spot\_id, hand, action, ev\_lost\_bb, ms\_taken, mode (path / practice), created\_at | Append-only; about 100 bytes a row |
| `rounds` | id, user\_id, game, mode, score, grade, ev\_lost\_bb, created\_at | One row per finished round |
| `spot_state` | user\_id, spot\_id, avg\_ev\_lost, n, grade, interval\_days, due\_at | Drives Today, Leaks and mastery |
| `note_reads` | user\_id, note\_id, read\_at | ✓ marks in the tree |
| `gates` | user\_id, stage, passed\_at, overridden | Stage unlocks |
| `settings` | user\_id, json | Collapsed folders, preferences |

At about 100 bytes per decision, Neon's 1 GB free storage holds several million decisions: years of daily play for a small group of users.

## Deployment on Vercel Hobby

The app runs at £0 on Vercel's free Hobby plan with Neon's free Postgres, as long as it stays a personal, non-commercial project. Vercel's Hobby plan is restricted to non-commercial personal use only ([Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines)). Charging users, ads or sponsorship would mean moving to Pro (from $20 a month).

**Free-tier limits that matter (checked 14 December 2026)**

| Resource | Free allowance | This app's use |
| --- | --- | --- |
| Vercel CDN requests | 1,000,000 a month | Pages, notes and solution files |
| Vercel Fast Data Transfer | 100 GB a month | Solution JSON is gzipped and cached on the device after first load |
| Vercel function invocations | 1,000,000 a month | Sign-in and one sync per round only |
| Vercel Active CPU | 4 CPU-hours a month | Functions are short database calls; no solving on Vercel |
| Vercel function duration | 300 s maximum | Each sync should finish in under 1 s |
| Vercel deployments | 100 a day | Every push to `main` deploys |
| Vercel runtime logs | Kept 1 hour | Errors also go to a small `errors` table |
| Neon compute | 100 CU-hours a month per project, scales to zero after 5 minutes | Idle most of the day |
| Neon storage | 1 GB per project | Millions of decision rows |
| Neon egress | 5 GB a month per project | Sync payloads are small JSON |

If a Vercel Hobby limit is exceeded, the feature is paused, normally for 30 days ([Vercel Hobby plan](https://vercel.com/docs/plans/hobby)). If Neon runs out of compute or egress, its database is suspended until the next month and connections drop, but no data is deleted ([Neon Free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas)). The app must keep working offline in that case: games, notes and local progress carry on, and sync retries later.

**Set-up steps**

1. **Repo:** push the Next.js app to a private GitHub repo.
2. **Vercel:** import the repo as a new project on a Hobby account. Production branch `main`; every other branch gets a preview URL.
3. **Database:** add Neon from the Vercel Marketplace, or create a free Neon project and paste its pooled connection string as `DATABASE_URL`. Run Drizzle migrations from a build step or by hand (`drizzle-kit migrate`).
4. **Google Cloud:** create a project, set up the OAuth consent screen (External; app name, support email, privacy policy URL; scopes `openid`, `email`, `profile`) and publish it to production so any Google account can sign in. Create an OAuth client of type Web application.
5. **Redirect URIs:** `http://localhost:3000/api/auth/callback/google` and `https://<project>.vercel.app/api/auth/callback/google`, plus a custom domain's if one is added. Google needs exact matches, so random preview URLs can't sign in: test sign-in locally or on one fixed preview domain.
6. **Environment variables in Vercel:** `AUTH_SECRET` (made with `npx auth secret`), `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` and `DATABASE_URL`, for Production and Preview. Never committed to the repo.
7. **Domain:** the free `<project>.vercel.app` address works. A custom domain is optional and costs only the domain registration.

**Budget guards**

- Solution and note files carry `Cache-Control: public, max-age=31536000, immutable` and the service worker keeps them, so a returning user downloads them once.
- One sync request per round, never per decision; payloads are capped at 200 decisions.
- Static pages are prerendered. No server rendering for notes, games or Practice.
- No Vercel Image Optimization: icons are SVG, and there are no photos.
- A Vercel WAF rate-limit rule on `/api/*` (Hobby allows up to 3 custom rules) stops a runaway client from using up the month.
- A monthly check of Vercel Usage and the Neon dashboard is part of the routine; above 70% of any limit, look for the cause before it pauses.

## Build order

Each milestone ends deployed to production on Vercel, so there is always a working app to use on the phone.

1. **Shell:** Next.js app with the Style tokens, the sidebar, top bar and phone tab bar, and the page routes (Learning path, Note, Game, Practice, Progress) with sample content. Deploy to Vercel.
2. **Foundations content and sprints:** stage 1 notes plus Pot odds blitz, Outs counter, Combo counter and Hand ranking duel, with local progress in IndexedDB and scoring logic covered by tests.
3. **Sign-in and sync:** Auth.js with Google, Neon and Drizzle tables, `/api/sync` and `/api/progress`, guest merge, and the account menu with export and delete.
4. **Preflop:** charts as JSON; Open or fold, Paint the range, Defend or fold and 3-bet ladder; gates 1 and 2.
5. **Solver pipeline and the first round game:** an offline script batch-solves BTN vs BB single-raised pots on a representative flop set and writes the spot files. Then the table view, BTN vs BB flop with EV-loss scoring, and feature-based explanations.
6. **Progress engine:** spot state, spaced repetition, Today, Leaks, Mistake bank, the Progress page, and Path versus Practice modes.
7. **Install and offline:** manifest, icons, Serwist service worker and offline sync, tested on a real iPhone, in Safari and installed.
8. **Stages 3 to 6:** the remaining flop, turn, river, 3-bet pot and exploit games, each with its spots solved offline first.
9. **Real play:** hand-history import, matching hands to spots, and the session log.

## Out of scope and rules

The platform is a study tool only, used away from the tables; anything that could help during real-money play is out.

- **No real-time assistance:** no overlay, screen reading, table detection or live hand lookup. Hand histories are imported after a session ends. Every major site bans real-time assistance, with account closure and confiscated funds as the penalty.
- **No bots and no real-money connections:** the platform never acts at a poker site.
- **No live solving:** games read stored solutions only. Solving runs as an offline batch job.
- **Not in version 1:** tournaments and ICM, heads-up, PLO, multiway pots, sign-in methods other than Google, payments, leaderboards and other social features, sound.
- **Data honesty:** any illustrative or sample data is labelled on the page where it appears. Every solution shows the stack depth, ranges and bet sizes it was solved with.
