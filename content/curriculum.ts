// Single source for the learning path: stages, notes, games, pages and gates.
// The sidebar tree, Practice grid, Learning path page and gate checks all read this.

export type GameType = 'sprint' | 'round';

export interface GameMeta {
  id: string;
  title: string;
  stage: number; // 0 = all stages (Today)
  type: GameType;
  /** one line for cards and lists */
  line: string;
  /** sprint length in seconds */
  seconds?: number;
  /** what the Learning path gate asks of this game, in Path mode */
  target: { kind: 'points'; value: number } | { kind: 'grade'; value: 'A' | 'B' | 'C' } | { kind: 'pct'; value: number };
  /** how the game is scored, for Practice cards */
  scoredBy: string;
  /** postflop games need solver files */
  needsSolutions?: boolean;
}

export interface NoteMeta {
  id: string;
  title: string;
  stage: number;
}

export interface PageMeta {
  id: string;
  title: string;
  href: string;
}

export interface Stage {
  n: number;
  id: string;
  name: string;
  focus: string;
  notes: string[];
  games: string[];
  pages?: PageMeta[];
  /** what unlocks this stage; undefined = open from the start */
  unlockedBy?: { gate: number; text: string };
}

export const GAMES: GameMeta[] = [
  { id: 'hand-ranking-duel', title: 'Hand ranking duel', stage: 1, type: 'sprint', seconds: 60, line: 'Two holdings, one board: pick the winner.', target: { kind: 'points', value: 25 }, scoredBy: 'Points' },
  { id: 'pot-odds-blitz', title: 'Pot odds blitz', stage: 1, type: 'sprint', seconds: 45, line: 'Pot and bet: name the equity you need.', target: { kind: 'points', value: 20 }, scoredBy: 'Points' },
  { id: 'outs-counter', title: 'Outs counter', stage: 1, type: 'sprint', seconds: 60, line: 'Hand and flop: count the clean outs.', target: { kind: 'points', value: 12 }, scoredBy: 'Points' },
  { id: 'combo-counter', title: 'Combo counter', stage: 1, type: 'sprint', seconds: 60, line: 'A hand class with cards removed: count the combos.', target: { kind: 'points', value: 15 }, scoredBy: 'Points' },

  { id: 'open-or-fold', title: 'Open or fold', stage: 2, type: 'sprint', seconds: 60, line: 'Folded to you: raise or fold.', target: { kind: 'points', value: 30 }, scoredBy: 'Points' },
  { id: 'paint-the-range', title: 'Paint the range', stage: 2, type: 'round', line: 'Paint an opening or defending range on the grid.', target: { kind: 'pct', value: 85 }, scoredBy: '% of combos right' },
  { id: 'defend-or-fold', title: 'Defend or fold', stage: 2, type: 'sprint', seconds: 60, line: 'In the big blind against an open: fold, call or 3-bet.', target: { kind: 'points', value: 25 }, scoredBy: 'Points' },
  { id: '3bet-ladder', title: '3-bet ladder', stage: 2, type: 'round', line: 'Climb a preflop sequence: fold, call, 3-bet or 4-bet.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost' },

  { id: 'board-sort', title: 'Board sort', stage: 3, type: 'sprint', seconds: 60, line: 'Who has the range advantage, and who has the nuts?', target: { kind: 'points', value: 14 }, scoredBy: 'Points', needsSolutions: true },
  { id: 'range-bet-guess', title: 'Range bet guess', stage: 3, type: 'round', line: 'Guess how often the raiser’s range bets this flop.', target: { kind: 'pct', value: 88 }, scoredBy: 'Error in percentage points', needsSolutions: true },
  { id: 'btn-vs-bb-flop', title: 'BTN vs BB flop', stage: 3, type: 'round', line: 'BB checks to you on the button: check, bet 33% or 75%.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },
  { id: 'co-vs-bb-flop', title: 'CO vs BB flop', stage: 3, type: 'round', line: 'The same spot from the cutoff, against a tighter defence.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },
  { id: 'bb-vs-cbet', title: 'BB vs c-bet', stage: 3, type: 'round', line: 'In the big blind facing a c-bet: fold, call or raise.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },

  { id: 'turn-card-sort', title: 'Turn card sort', stage: 4, type: 'sprint', seconds: 60, line: 'Good or bad barrel card for the flop bettor?', target: { kind: 'points', value: 18 }, scoredBy: 'Points', needsSolutions: true },
  { id: 'barrel-or-give-up', title: 'Barrel or give up', stage: 4, type: 'round', line: 'Turn after a called c-bet: check, bet 50% or 125%.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },
  { id: 'river-bluff-or-check', title: 'River bluff or check', stage: 4, type: 'round', line: 'You missed: check, bet 75% or bet 150%.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },
  { id: 'bluff-catcher', title: 'Bluff-catcher', stage: 4, type: 'round', line: 'Facing a river bet: call or fold.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },

  { id: 'spr-sprint', title: 'SPR sprint', stage: 5, type: 'sprint', seconds: 60, line: 'Pot and stacks: name the SPR band and whether top pair stacks off.', target: { kind: 'points', value: 16 }, scoredBy: 'Points' },
  { id: '3bet-pot-flop', title: '3-bet pot flop', stage: 5, type: 'round', line: 'You 3-bet the button and got called: check, bet 25% or 50%.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true },

  { id: 'exploit-mode', title: 'Exploit mode', stage: 6, type: 'round', line: 'River spots against a named pool tendency.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost against the locked strategy', needsSolutions: true },
  { id: 'profile-the-player', title: 'Profile the player', stage: 6, type: 'sprint', seconds: 60, line: 'A HUD line: pick the best adjustment.', target: { kind: 'points', value: 12 }, scoredBy: 'Points' },

  { id: 'today', title: 'Today', stage: 0, type: 'round', line: 'Ten decisions picked by spaced repetition, worst spots first.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost and points' },
];

export const NOTES: NoteMeta[] = [
  { id: 'rules-and-hand-rankings', title: 'Rules and hand rankings', stage: 1 },
  { id: 'positions-and-action-order', title: 'Positions and action order', stage: 1 },
  { id: 'pot-odds-and-equity', title: 'Pot odds and equity', stage: 1 },
  { id: 'outs-and-the-rule-of-2-and-4', title: 'Outs and the rule of 2 and 4', stage: 1 },
  { id: 'combos-and-blockers', title: 'Combos and blockers', stage: 1 },
  { id: 'opening-ranges-by-position', title: 'Opening ranges by position', stage: 2 },
  { id: 'big-blind-defence', title: 'Big blind defence', stage: 2 },
  { id: '3-betting-and-facing-3-bets', title: '3-betting and facing 3-bets', stage: 2 },
  { id: 'blind-vs-blind', title: 'Blind vs blind', stage: 2 },
  { id: 'range-and-nut-advantage', title: 'Range and nut advantage', stage: 3 },
  { id: 'board-textures', title: 'Board textures', stage: 3 },
  { id: 'c-bet-sizing', title: 'C-bet sizing', stage: 3 },
  { id: 'mdf-and-defending', title: 'MDF and defending', stage: 3 },
  { id: 'turn-barrels-and-card-classes', title: 'Turn barrels and card classes', stage: 4 },
  { id: 'river-bluffs-and-blockers', title: 'River bluffs and blockers', stage: 4 },
  { id: 'bluff-catching', title: 'Bluff-catching', stage: 4 },
  { id: 'polarised-and-merged-sizing', title: 'Polarised and merged sizing', stage: 4 },
  { id: 'spr-and-commitment', title: 'SPR and commitment', stage: 5 },
  { id: 'playing-3-bet-pots', title: 'Playing 3-bet pots', stage: 5 },
  { id: 'how-low-stakes-pools-deviate', title: 'How low-stakes pools deviate', stage: 6 },
  { id: 'reading-hud-stats', title: 'Reading HUD stats', stage: 6 },
  { id: 'bankroll-and-moving-up', title: 'Bankroll and moving up', stage: 7 },
  { id: 'mental-game-and-tilt', title: 'Mental game and tilt', stage: 7 },
  { id: 'weekly-study-routine', title: 'Weekly study routine', stage: 7 },
];

const notesOf = (s: number) => NOTES.filter((n) => n.stage === s).map((n) => n.id);
const gamesOf = (s: number) => GAMES.filter((g) => g.stage === s).map((g) => g.id);

export const STAGES: Stage[] = [
  { n: 1, id: 'foundations', name: 'Foundations', focus: 'Hand rankings, pot odds, outs and combos until they are instant.', notes: notesOf(1), games: gamesOf(1) },
  { n: 2, id: 'preflop', name: 'Preflop', focus: 'Open, defend and 3-bet from charts you can paint from memory.', notes: notesOf(2), games: gamesOf(2), unlockedBy: { gate: 1, text: 'Gate 1: reach the target in every Foundations game in Learning path mode.' } },
  { n: 3, id: 'flop', name: 'Flop', focus: 'Read range and nut advantage, then c-bet and defend by texture.', notes: notesOf(3), games: gamesOf(3), unlockedBy: { gate: 2, text: 'Gate 2: reach the target in every Preflop game in Learning path mode.' } },
  { n: 4, id: 'turn-and-river', name: 'Turn and river', focus: 'Barrel the right cards, bluff with blockers, catch bluffs at the right price.', notes: notesOf(4), games: gamesOf(4), unlockedBy: { gate: 3, text: 'Gate 3: grade B or better in every Flop game in Learning path mode.' } },
  { n: 5, id: '3bet-pots', name: '3-bet pots and stack depth', focus: 'Lower SPR, stronger ranges: commit with the right hands.', notes: notesOf(5), games: gamesOf(5), unlockedBy: { gate: 4, text: 'Gate 4: grade B or better in every Turn and river game in Learning path mode.' } },
  { n: 6, id: 'exploits', name: 'Exploits', focus: 'Beat the low-stakes pool by deviating where it deviates.', notes: notesOf(6), games: gamesOf(6), unlockedBy: { gate: 5, text: 'Gate 5: reach the target in every 3-bet pot game in Learning path mode.' } },
  {
    n: 7, id: 'real-play', name: 'Real play', focus: 'Play, import your hands, review them and keep a session log.', notes: notesOf(7), games: [],
    pages: [
      { id: 'hand-history-import', title: 'Hand history import', href: '/real/import' },
      { id: 'hand-review', title: 'Hand review', href: '/real/review' },
      { id: 'session-log', title: 'Session log', href: '/real/sessions' },
    ],
    unlockedBy: { gate: 2, text: 'Unlocks with Gate 2 (Preflop passed) and runs alongside stages 3 to 6.' },
  },
];

export const REVIEW_PAGES: PageMeta[] = [
  { id: 'leaks', title: 'Leaks', href: '/review/leaks' },
  { id: 'mistake-bank', title: 'Mistake bank', href: '/review/mistakes' },
];

/** Gate n is passed by meeting the target in every game of stage n (gates 1 to 5). */
export const GATE_STAGE: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const noteById = (id: string) => NOTES.find((n) => n.id === id);
export const stageByN = (n: number) => STAGES.find((s) => s.n === n);

export const noteHref = (id: string) => `/n/${id}`;
export const gameHref = (id: string) => (id === 'today' ? '/today' : `/g/${id}`);
export const stageHref = (n: number) => `/s/${n}`;

export function targetText(g: GameMeta): string {
  const t = g.target;
  if (t.kind === 'points') return `${t.value} points`;
  if (t.kind === 'pct') return `${t.value}%`;
  return `grade ${t.value}`;
}

/** Ordered list of every navigable page in the tree, for search and prev/next. */
export interface TreeEntry {
  kind: 'note' | 'game' | 'page';
  id: string;
  title: string;
  href: string;
  stage: number | 'review' | 'top';
  group?: string;
}

export const TREE_ENTRIES: TreeEntry[] = [
  { kind: 'game', id: 'today', title: 'Today', href: '/today', stage: 'top' },
  ...STAGES.flatMap((s) => [
    ...s.notes.map((id) => ({ kind: 'note' as const, id, title: noteById(id)!.title, href: noteHref(id), stage: s.n, group: 'Notes' })),
    ...s.games.map((id) => ({ kind: 'game' as const, id, title: gameById(id)!.title, href: gameHref(id), stage: s.n, group: 'Games' })),
    ...(s.pages ?? []).map((p) => ({ kind: 'page' as const, id: p.id, title: p.title, href: p.href, stage: s.n, group: 'Pages' })),
  ]),
  ...REVIEW_PAGES.map((p) => ({ kind: 'page' as const, id: p.id, title: p.title, href: p.href, stage: 'review' as const })),
];
