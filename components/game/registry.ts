import type { GameImpl } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loader = () => Promise<GameImpl<any>>;

export const LOADERS: Record<string, Loader> = {
  'hand-ranking-duel': () => import('./games/handRankingDuel').then((m) => m.default),
  'pot-odds-blitz': () => import('./games/potOddsBlitz').then((m) => m.default),
  'outs-counter': () => import('./games/outsCounter').then((m) => m.default),
  'combo-counter': () => import('./games/comboCounter').then((m) => m.default),
  'open-or-fold': () => import('./games/openOrFold').then((m) => m.default),
  'paint-the-range': () => import('./games/paintTheRange').then((m) => m.default),
  'defend-or-fold': () => import('./games/defendOrFold').then((m) => m.default),
  '3bet-ladder': () => import('./games/threeBetLadder').then((m) => m.default),
  'board-sort': () => import('./games/boardSort').then((m) => m.default),
  'range-bet-guess': () => import('./games/rangeBetGuess').then((m) => m.default),
  'btn-vs-bb-flop': () => import('./games/postflop').then((m) => m.btnVsBbFlop),
  'co-vs-bb-flop': () => import('./games/postflop').then((m) => m.coVsBbFlop),
  'bb-vs-cbet': () => import('./games/postflop').then((m) => m.bbVsCbet),
  'turn-card-sort': () => import('./games/turnCardSort').then((m) => m.default),
  'barrel-or-give-up': () => import('./games/postflop').then((m) => m.barrelOrGiveUp),
  'river-bluff-or-check': () => import('./games/postflop').then((m) => m.riverBluff),
  'bluff-catcher': () => import('./games/postflop').then((m) => m.bluffCatcher),
  'spr-sprint': () => import('./games/sprSprint').then((m) => m.default),
  '3bet-pot-flop': () => import('./games/postflop').then((m) => m.threeBetPotFlop),
  'exploit-mode': () => import('./games/exploitMode').then((m) => m.default),
  'profile-the-player': () => import('./games/profileThePlayer').then((m) => m.default),
};

const cache = new Map<string, Promise<GameImpl<any>>>(); // eslint-disable-line @typescript-eslint/no-explicit-any
export function loadGame(id: string) {
  if (!cache.has(id)) cache.set(id, LOADERS[id]());
  return cache.get(id)!;
}
