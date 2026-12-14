// Every spot the platform tracks, per game. A spot is one situation, e.g.
// "BTN vs BB flop, K–J high dry". Mastery and spaced repetition work per spot.
import { FLOP_CLASSES, FLOP_CLASS_LABEL, TURN_CLASSES, TURN_CLASS_LABEL } from '@/lib/poker/texture';
import { GAMES, gameById } from './curriculum';

export interface SpotDef { id: string; game: string; label: string }

const fc = (game: string, prefix: string) => FLOP_CLASSES.map((c) => ({ id: `${game}:${c}`, game, label: `${prefix}, ${FLOP_CLASS_LABEL[c]}` }));
const tc = (game: string, prefix: string) => TURN_CLASSES.map((c) => ({ id: `${game}:${c}`, game, label: `${prefix}, ${TURN_CLASS_LABEL[c].toLowerCase()}` }));
const list = (game: string, items: [string, string][]) => items.map(([k, label]) => ({ id: `${game}:${k}`, game, label }));

export const HRD_CATS: [string, string][] = [
  ['high-card', 'High card vs high card'], ['pair', 'Pair decides'], ['two-pair', 'Two pair decides'], ['trips', 'Trips or set decides'],
  ['straight', 'Straight decides'], ['flush', 'Flush decides'], ['full-house', 'Full house or better decides'], ['split', 'Split pots'],
];
export const POT_SIZES = [25, 33, 50, 66, 75, 100, 125, 150, 200];
export const OUTS_KINDS: [string, string][] = [['flush', 'Flush draws'], ['straight', 'Straight draws'], ['combo', 'Combo draws'], ['made', 'Improving a made hand'], ['overcards', 'Overcards and backdoors']];
export const RFI_SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
export const LADDER_KINDS: [string, string][] = [['vs-open', 'Facing an open'], ['vs-3bet', 'Facing a 3-bet'], ['vs-4bet', 'Facing a 4-bet']];
export const TENDENCIES: [string, string][] = [
  ['under-bluffs-river', 'Bluffs rivers half as often as equilibrium'],
  ['over-calls-river', 'Calls river bets far too often'],
  ['over-folds-river', 'Folds to river bets far too often'],
];

// Seat games: which kinds of decision each seat faces (checked against lib/poker/situations in tests).
const GROUP_TEXT: Record<string, string> = { open: 'first in', 'vs-open': 'facing an open', 'vs-3bet': 'facing a 3-bet', 'vs-4bet': 'facing a 4-bet' };
export const SEAT_GAME_GROUPS: Record<string, [string, string[]]> = {
  'seat-utg': ['UTG', ['open', 'vs-3bet']],
  'seat-hj': ['HJ', ['open', 'vs-open', 'vs-3bet', 'vs-4bet']],
  'seat-co': ['CO', ['open', 'vs-open', 'vs-3bet', 'vs-4bet']],
  'seat-btn': ['BTN', ['open', 'vs-open', 'vs-3bet', 'vs-4bet']],
  'seat-sb': ['SB', ['open', 'vs-open', 'vs-3bet', 'vs-4bet']],
  'seat-bb': ['BB', ['vs-open', 'vs-4bet']],
  'hu-btn': ['HU button', ['open', 'vs-3bet', 'vs-4bet']],
  'hu-bb': ['HU big blind', ['vs-open', 'vs-3bet', 'vs-4bet']],
};
const seatSpots = (game: string) => {
  const [seat, groups] = SEAT_GAME_GROUPS[game];
  return groups.map((g) => ({ id: `${game}:${g}`, game, label: `${seat} ${GROUP_TEXT[g]}` }));
};

const ALL_SPOTS: SpotDef[] = [
  ...list('hand-ranking-duel', HRD_CATS),
  ...POT_SIZES.map((s) => ({ id: `pot-odds-blitz:${s}`, game: 'pot-odds-blitz', label: `${s}% pot bet` })),
  ...list('outs-counter', OUTS_KINDS),
  ...RFI_SEATS.map((s) => ({ id: `open-or-fold:${s}`, game: 'open-or-fold', label: `${s} open` })),
  ...['UTG', 'HJ', 'CO', 'BTN', 'SB'].map((s) => ({ id: `defend-or-fold:${s}`, game: 'defend-or-fold', label: `BB vs ${s} open` })),
  ...list('3bet-ladder', LADDER_KINDS),
  ...Object.keys(SEAT_GAME_GROUPS).flatMap(seatSpots),
  ...fc('btn-vs-bb-flop', 'C-bet or check'),
  ...fc('bb-vs-cbet', 'Defend vs c-bet'),
  ...tc('barrel-or-give-up', 'Barrel'),
  ...tc('river-bluff-or-check', 'River bluff after turn'),
  ...list('bluff-catcher', [['75', 'Facing 75% river bet'], ['150', 'Facing 150% river bet']]),
  ...fc('3bet-pot-flop', '3-bet pot flop'),
  ...list('exploit-mode', TENDENCIES),
  ...list('hu-preflop', [['sb-open', 'HU button first in'], ['bb-vs-limp', 'HU BB vs a limp'], ['bb-vs-open', 'HU BB vs a raise'], ['sb-vs-iso', 'HU button limp, facing a raise'], ['sb-vs-3bet', 'HU button facing a 3-bet'], ['bb-vs-limp-3bet', 'HU BB facing a limp-3-bet'], ['bb-vs-4bet', 'HU BB facing a 4-bet'], ['sb-vs-5bet', 'HU button facing a shove'], ['sb-vs-limp-jam', 'HU button limp-3-bet, facing a shove']]),
  ...fc('hu-cbet', 'Heads-up c-bet'),
  ...fc('hu-defend', 'Heads-up defend vs c-bet'),
];

/** Spots of playable games only: a game hidden until its solver data ships has no spots yet. */
export const SPOTS: SpotDef[] = ALL_SPOTS.filter((s) => gameById(s.game));

export const spotLabel = (id: string) => SPOTS.find((s) => s.id === id)?.label ?? id;
export const spotGame = (id: string) => id.split(':')[0];
export const spotsOfGame = (g: string) => SPOTS.filter((s) => s.game === g);
export const spotsOfStage = (n: number) => {
  const games = new Set(GAMES.filter((g) => g.stage === n).map((g) => g.id));
  return SPOTS.filter((s) => games.has(s.game));
};
