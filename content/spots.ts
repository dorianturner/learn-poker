// Every spot the platform tracks, per game. A spot is one situation, e.g.
// "BTN vs BB flop, K–J high dry". Mastery and spaced repetition work per spot.
import { FLOP_CLASSES, FLOP_CLASS_LABEL, TURN_CLASSES, TURN_CLASS_LABEL } from '@/lib/poker/texture';
import { GAMES } from './curriculum';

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
export const COMBO_KINDS: [string, string][] = [['pair', 'Pocket pairs'], ['pair-blocked', 'Pairs with blockers'], ['suited', 'Suited hands'], ['offsuit', 'Offsuit hands'], ['any', 'Whole hands (suited + offsuit)'], ['blocked', 'Unpaired hands with blockers']];
export const RFI_SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
export const PAINT_SPOTS: [string, string][] = [['rfi-utg', 'UTG open'], ['rfi-hj', 'HJ open'], ['rfi-co', 'CO open'], ['rfi-btn', 'BTN open'], ['rfi-sb', 'SB open'], ['bb-vs-btn', 'BB defence vs BTN'], ['bb-vs-co', 'BB defence vs CO'], ['btn-vs-co-3bet', 'BTN 3-bet vs CO']];
export const LADDER_KINDS: [string, string][] = [['vs-open', 'Facing an open'], ['vs-3bet', 'Facing a 3-bet'], ['vs-4bet', 'Facing a 4-bet']];
export const SPR_BANDS: [string, string][] = [['lt3', 'SPR under 3'], ['3-6', 'SPR 3 to 6'], ['6-12', 'SPR 6 to 12'], ['gt12', 'SPR over 12']];
export const TENDENCIES: [string, string][] = [
  ['under-bluffs-river', 'Bluffs rivers half as often as equilibrium'],
  ['over-calls-river', 'Calls river bets far too often'],
  ['over-folds-river', 'Folds to river bets far too often'],
];
export const PROFILES: [string, string][] = [['nit', 'Nit'], ['station', 'Calling station'], ['lag', 'Loose-aggressive'], ['fit-or-fold', 'Fit-or-fold'], ['light-3bettor', 'Light 3-bettor'], ['reg', 'Solid regular']];

export const SPOTS: SpotDef[] = [
  ...list('hand-ranking-duel', HRD_CATS),
  ...POT_SIZES.map((s) => ({ id: `pot-odds-blitz:${s}`, game: 'pot-odds-blitz', label: `${s}% pot bet` })),
  ...list('outs-counter', OUTS_KINDS),
  ...list('combo-counter', COMBO_KINDS),
  ...RFI_SEATS.map((s) => ({ id: `open-or-fold:${s}`, game: 'open-or-fold', label: `${s} open` })),
  ...list('paint-the-range', PAINT_SPOTS),
  ...['UTG', 'HJ', 'CO', 'BTN', 'SB'].map((s) => ({ id: `defend-or-fold:${s}`, game: 'defend-or-fold', label: `BB vs ${s} open` })),
  ...list('3bet-ladder', LADDER_KINDS),
  ...fc('board-sort', 'Board sort'),
  ...fc('range-bet-guess', 'Range bet'),
  ...fc('btn-vs-bb-flop', 'BTN vs BB flop'),
  ...fc('co-vs-bb-flop', 'CO vs BB flop'),
  ...fc('bb-vs-cbet', 'BB vs c-bet'),
  ...tc('turn-card-sort', 'Turn card'),
  ...tc('barrel-or-give-up', 'Barrel'),
  ...tc('river-bluff-or-check', 'River bluff after turn'),
  ...list('bluff-catcher', [['75', 'Facing 75% river bet'], ['150', 'Facing 150% river bet']]),
  ...list('spr-sprint', SPR_BANDS),
  ...fc('3bet-pot-flop', '3-bet pot flop'),
  ...list('exploit-mode', TENDENCIES),
  ...list('profile-the-player', PROFILES),
];

export const spotLabel = (id: string) => SPOTS.find((s) => s.id === id)?.label ?? id;
export const spotGame = (id: string) => id.split(':')[0];
export const spotsOfGame = (g: string) => SPOTS.filter((s) => s.game === g);
export const spotsOfStage = (n: number) => {
  const games = new Set(GAMES.filter((g) => g.stage === n).map((g) => g.id));
  return SPOTS.filter((s) => games.has(s.game));
};
