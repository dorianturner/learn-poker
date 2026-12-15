// Single source for the learning path: stages, notes, games, pages and gates.
// The sidebar tree, Practice grid, Learning path page, gate checks, the game
// registry, the offline cache and the server's validation all read this.
import { isSolved, type Scenario } from './solved';

export interface GameMeta {
  id: string;
  title: string;
  stage: number; // 0 = all stages (Today)
  /** one line for cards and lists */
  line: string;
  /** what the Learning path gate asks of this game: its level over the last 20 decisions (4 sessions) */
  target: { readonly kind: 'grade'; readonly value: 'A' | 'B' | 'C' } | { readonly kind: 'pct'; readonly value: number };
  /** the points target of the old timed version: rounds played then still pass the gate */
  legacyPoints?: number;
  /** how the game is scored, for Practice cards */
  scoredBy: string;
  /** postflop games need solver files */
  needsSolutions?: boolean;
  /** solver scenarios the game deals from; it is listed only once at least one is solved */
  scenarios?: readonly Scenario[];
  /** extra drills: listed with the stage, but not part of its gate */
  drill?: boolean;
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
  /** folder in the tree (default: Pages) */
  group?: string;
}

export interface Stage {
  n: number;
  id: string;
  name: string;
  focus: string;
  notes: string[];
  games: string[];
  pages?: PageMeta[];
}

/** Every game that exists in code. Use GAMES (the playable ones) everywhere else. */
export const ALL_GAMES = [
  { id: 'hand-ranking-duel', title: 'Hand ranking duel', stage: 1, line: 'Two holdings, one board: pick the winner.', target: { kind: 'pct', value: 80 }, legacyPoints: 25, scoredBy: 'Good answers' },
  { id: 'pot-odds-blitz', title: 'Pot odds', stage: 1, line: 'Pot and bet: name the equity you need.', target: { kind: 'pct', value: 80 }, legacyPoints: 20, scoredBy: 'Good answers' },
  { id: 'outs-counter', title: 'Outs counter', stage: 1, line: 'Hand and flop: count the clean outs.', target: { kind: 'pct', value: 80 }, legacyPoints: 12, scoredBy: 'Good answers' },

  { id: 'open-or-fold', title: 'Open or fold', stage: 2, line: 'Folded to you: raise or fold.', target: { kind: 'pct', value: 80 }, legacyPoints: 30, scoredBy: 'Good answers' },
  { id: 'defend-or-fold', title: 'Defend or fold', stage: 2, line: 'In the big blind against an open: fold, call or 3-bet.', target: { kind: 'pct', value: 80 }, legacyPoints: 25, scoredBy: 'Good answers' },
  { id: '3bet-ladder', title: '3-bet ladder', stage: 2, line: 'After the open, from every seat: facing opens, 3-bets, 4-bets and shoves.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays' },
  { id: 'preflop-any', title: 'Preflop: any seat', stage: 2, line: 'A random seat and spot from the 6-max charts: make the play.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-utg', title: 'UTG preflop', stage: 2, line: 'Every UTG decision: open, then face 3-bets and shoves.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-hj', title: 'HJ preflop', stage: 2, line: 'Every hijack decision: open, face an open, a 3-bet or a 4-bet.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-co', title: 'CO preflop', stage: 2, line: 'Every cutoff decision: open, face an open, a 3-bet or a 4-bet.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-btn', title: 'BTN preflop', stage: 2, line: 'Every button decision: open, face an open, a 3-bet or a 4-bet.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-sb', title: 'SB preflop', stage: 2, line: 'Every small blind decision: open, face an open, a 3-bet or a 4-bet.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },
  { id: 'seat-bb', title: 'BB preflop', stage: 2, line: 'Every big blind decision: defend against each seat, then face a 4-bet.', target: { kind: 'pct', value: 80 }, scoredBy: 'Good plays', drill: true },

  { id: 'btn-vs-bb-flop', title: 'C-bet or check', stage: 3, line: 'You opened, the big blind called and checked: check, or bet small or big.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-bb-srp', 'co-bb-srp', 'hj-bb-srp', 'utg-bb-srp'] },
  { id: 'bb-vs-cbet', title: 'Defend vs c-bet', stage: 3, line: 'In the big blind facing a c-bet: fold, call or raise.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-bb-srp'] },

  { id: 'barrel-or-give-up', title: 'Barrel or give up', stage: 4, line: 'Turn after a called c-bet: check, or bet small or big.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-bb-srp'] },
  { id: 'river-bluff-or-check', title: 'River bluff or check', stage: 4, line: 'You missed: check, or bet small or big.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-bb-srp'] },
  { id: 'bluff-catcher', title: 'Bluff-catcher', stage: 4, line: 'Facing a river bet: call or fold.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-bb-srp'] },

  { id: '3bet-pot-flop', title: '3-bet pot flop', stage: 5, line: 'You 3-bet the button and got called: check, or bet small or big.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['btn-co-3bp'] },

  { id: 'exploit-mode', title: 'Exploit mode', stage: 6, line: 'River spots against a named pool tendency.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost against the locked strategy', needsSolutions: true, scenarios: ['btn-bb-srp'] },

  { id: 'hu-preflop', title: 'Heads-up preflop', stage: 8, line: 'Two players: every preflop decision from the button and the big blind.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost' },
  { id: 'hu-btn', title: 'Heads-up button', stage: 2, line: 'Every decision on the heads-up button: open or limp, then face raises.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', drill: true },
  { id: 'hu-bb', title: 'Heads-up big blind', stage: 2, line: 'Every decision in the heads-up big blind: limps, raises and shoves.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', drill: true },
  { id: 'hu-cbet', title: 'Heads-up c-bet', stage: 8, line: 'You raised the button, the BB called and checked: check, or bet small or big.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['hu-srp'] },
  { id: 'hu-defend', title: 'Heads-up defend', stage: 8, line: 'In the big blind facing the button’s c-bet: fold, call or raise.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost', needsSolutions: true, scenarios: ['hu-srp'] },

  { id: 'whats-the-play', title: "What's the play?", stage: 0, line: 'A real hand from any stage you have unlocked: make the decision.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost' },
] as const satisfies readonly GameMeta[];

export type GameId = (typeof ALL_GAMES)[number]['id'];

/** A game is playable when it needs no solver data, or at least one of its scenarios is solved. */
export const isPlayable = (g: GameMeta) => !g.scenarios || g.scenarios.some(isSolved);
/** The solved scenarios a game may deal from right now. */
export const solvedScenarios = (g: GameMeta): Scenario[] => (g.scenarios ?? []).filter(isSolved);

/** Playable games: the curriculum, the spots list, routes and gates only see these. */
export const GAMES: GameMeta[] = (ALL_GAMES as readonly GameMeta[]).filter(isPlayable);

export const NOTES: NoteMeta[] = [
  { id: 'poker-words', title: 'Poker words', stage: 1 },
  { id: 'rules-and-hand-rankings', title: 'Rules and hand rankings', stage: 1 },
  { id: 'positions-and-action-order', title: 'Positions and action order', stage: 1 },
  { id: 'pot-odds-and-equity', title: 'Pot odds and equity', stage: 1 },
  { id: 'outs-and-the-rule-of-2-and-4', title: 'Outs and the rule of 2 and 4', stage: 1 },
  { id: 'combos-and-blockers', title: 'Combos and blockers', stage: 1 },
  { id: 'heuristics-foundations', title: 'Foundations heuristics', stage: 1 },
  { id: 'opening-ranges-by-position', title: 'Opening ranges by position', stage: 2 },
  { id: 'big-blind-defence', title: 'Big blind defence', stage: 2 },
  { id: '3-betting-and-facing-3-bets', title: '3-betting and facing 3-bets', stage: 2 },
  { id: 'blind-vs-blind', title: 'Blind vs blind', stage: 2 },
  { id: 'heuristics-preflop', title: 'Preflop heuristics', stage: 2 },
  { id: 'range-and-nut-advantage', title: 'Range and nut advantage', stage: 3 },
  { id: 'board-textures', title: 'Board textures', stage: 3 },
  { id: 'c-bet-sizing', title: 'C-bet sizing', stage: 3 },
  { id: 'mdf-and-defending', title: 'MDF and defending', stage: 3 },
  { id: 'heuristics-flop', title: 'Flop heuristics', stage: 3 },
  { id: 'turn-barrels-and-card-classes', title: 'Turn barrels and card classes', stage: 4 },
  { id: 'river-bluffs-and-blockers', title: 'River bluffs and blockers', stage: 4 },
  { id: 'bluff-catching', title: 'Bluff-catching', stage: 4 },
  { id: 'polarised-and-merged-sizing', title: 'Polarised and merged sizing', stage: 4 },
  { id: 'heuristics-turn-and-river', title: 'Turn and river heuristics', stage: 4 },
  { id: 'spr-and-commitment', title: 'SPR and commitment', stage: 5 },
  { id: 'playing-3-bet-pots', title: 'Playing 3-bet pots', stage: 5 },
  { id: 'heuristics-3bet-pots', title: '3-bet pot heuristics', stage: 5 },
  { id: 'how-low-stakes-pools-deviate', title: 'How low-stakes pools deviate', stage: 6 },
  { id: 'reading-hud-stats', title: 'Reading HUD stats', stage: 6 },
  { id: 'heuristics-exploits', title: 'Exploit heuristics', stage: 6 },
  { id: 'bankroll-and-moving-up', title: 'Bankroll and moving up', stage: 7 },
  { id: 'mental-game-and-tilt', title: 'Mental game and tilt', stage: 7 },
  { id: 'weekly-study-routine', title: 'Weekly study routine', stage: 7 },
  { id: 'heuristics-real-play', title: 'Real-play heuristics', stage: 7 },
  { id: 'heads-up-basics', title: 'Heads-up basics', stage: 8 },
  { id: 'heuristics-heads-up', title: 'Heads-up heuristics', stage: 8 },
];

const notesOf = (s: number) => NOTES.filter((n) => n.stage === s).map((n) => n.id);
const gamesOf = (s: number) => GAMES.filter((g) => g.stage === s).map((g) => g.id);

export const STAGES: Stage[] = [
  { n: 1, id: 'foundations', name: 'Foundations', focus: 'Hand rankings, pot odds, outs and combos until they are instant.', notes: notesOf(1), games: gamesOf(1) },
  {
    n: 2, id: 'preflop', name: 'Preflop', focus: 'Open, defend and 3-bet from charts you can paint from memory.', notes: notesOf(2), games: gamesOf(2),
    pages: [
      ...(['utg', 'hj', 'co', 'btn', 'sb', 'bb'] as const).map((k) => ({ id: `chart-${k}`, title: `${k.toUpperCase()} chart`, href: `/charts/${k}`, group: '6-max' })),
      { id: 'chart-hu-btn', title: 'Button chart', href: '/charts/hu-btn', group: 'Heads-up' },
      { id: 'chart-hu-bb', title: 'Big blind chart', href: '/charts/hu-bb', group: 'Heads-up' },
    ],
  },
  { n: 3, id: 'flop', name: 'Flop', focus: 'Read range and nut advantage, then c-bet and defend by texture.', notes: notesOf(3), games: gamesOf(3) },
  { n: 4, id: 'turn-and-river', name: 'Turn and river', focus: 'Barrel the right cards, bluff with blockers, catch bluffs at the right price.', notes: notesOf(4), games: gamesOf(4) },
  { n: 5, id: '3bet-pots', name: '3-bet pots and stack depth', focus: 'Lower SPR, stronger ranges: commit with the right hands.', notes: notesOf(5), games: gamesOf(5) },
  { n: 6, id: 'exploits', name: 'Exploits', focus: 'Beat the low-stakes pool by deviating where it deviates.', notes: notesOf(6), games: gamesOf(6) },
  {
    n: 7, id: 'real-play', name: 'Real play', focus: 'Play, import your hands, review them and keep a session log.', notes: notesOf(7), games: [],
    pages: [
      { id: 'hand-history-import', title: 'Hand history import', href: '/real/import' },
      { id: 'hand-review', title: 'Hand review', href: '/real/review' },
      { id: 'session-log', title: 'Session log', href: '/real/sessions' },
    ],
  },
  {
    n: 8, id: 'heads-up', name: 'Heads-up', focus: 'Two players: play almost every hand, defend wide, and use position.', notes: notesOf(8), games: gamesOf(8),

  },
];

export const REVIEW_PAGES: PageMeta[] = [
  { id: 'leaks', title: 'Leaks', href: '/review/leaks' },
  { id: 'mistake-bank', title: 'Mistake bank', href: '/review/mistakes' },
];

export const gameById = (id: string): GameMeta | undefined => GAMES.find((g) => g.id === id);
/** The stage a game belongs to (0 for top-level games, undefined when unknown or not playable). */
export const stageOfGame = (id: string) => gameById(id)?.stage;
/** The games a stage's gate asks for (its drills are left out). */
export const gateGames = (s: Stage) => s.games.filter((id) => !gameById(id)?.drill);
/**
 * Gate n is passed by meeting the target in every gate game of stage n (drills
 * are left out). Every stage with gate games has a gate (derived, never hard-coded).
 * Gates mark progress; they never lock anything.
 */
export const GATE_STAGES: number[] = STAGES.filter((s) => gateGames(s).length > 0).map((s) => s.n);

export const noteById = (id: string) => NOTES.find((n) => n.id === id);
export const stageByN = (n: number) => STAGES.find((s) => s.n === n);

export const noteHref = (id: string) => `/n/${id}`;
export const gameHref = (id: string) => (id === 'whats-the-play' ? '/play' : `/g/${id}`);
export const stageHref = (n: number) => `/s/${n}`;

export function targetText(g: GameMeta): string {
  const t = g.target;
  if (t.kind === 'pct') return `${t.value}% good over the last 20`;
  return `grade ${t.value} over the last 20`;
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
  { kind: 'game', id: 'whats-the-play', title: "What's the play?", href: '/play', stage: 'top' },
  ...STAGES.flatMap((s) => [
    ...s.notes.map((id) => ({ kind: 'note' as const, id, title: noteById(id)!.title, href: noteHref(id), stage: s.n, group: 'Notes' })),
    ...s.games.map((id) => ({ kind: 'game' as const, id, title: gameById(id)!.title, href: gameHref(id), stage: s.n, group: 'Games' })),
    ...(s.pages ?? []).map((p) => ({ kind: 'page' as const, id: p.id, title: p.title, href: p.href, stage: s.n, group: p.group ?? 'Pages' })),
  ]),
  ...REVIEW_PAGES.map((p) => ({ kind: 'page' as const, id: p.id, title: p.title, href: p.href, stage: 'review' as const })),
];
