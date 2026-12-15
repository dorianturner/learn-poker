import type { GameImpl } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loader = () => Promise<GameImpl<any>>;

export const LOADERS: Record<string, Loader> = {
  'hand-ranking-duel': () => import('./games/handRankingDuel').then((m) => m.default),
  'pot-odds-blitz': () => import('./games/potOddsBlitz').then((m) => m.default),
  'outs-counter': () => import('./games/outsCounter').then((m) => m.default),
  'open-or-fold': () => import('./games/openOrFold').then((m) => m.default),
  'defend-or-fold': () => import('./games/defendOrFold').then((m) => m.default),
  '3bet-ladder': () => import('./games/seatPreflop').then((m) => m.threeBetLadder),
  'preflop-any': () => import('./games/seatPreflop').then((m) => m.preflopAny),
  'seat-utg': () => import('./games/seatPreflop').then((m) => m.seatUtg),
  'seat-hj': () => import('./games/seatPreflop').then((m) => m.seatHj),
  'seat-co': () => import('./games/seatPreflop').then((m) => m.seatCo),
  'seat-btn': () => import('./games/seatPreflop').then((m) => m.seatBtn),
  'seat-sb': () => import('./games/seatPreflop').then((m) => m.seatSb),
  'seat-bb': () => import('./games/seatPreflop').then((m) => m.seatBb),
  'hu-btn': () => import('./games/seatPreflop').then((m) => m.huBtn),
  'hu-bb': () => import('./games/seatPreflop').then((m) => m.huBb),
  'btn-vs-bb-flop': () => import('./games/postflop').then((m) => m.btnVsBbFlop),
  'bb-vs-cbet': () => import('./games/postflop').then((m) => m.bbVsCbet),
  'barrel-or-give-up': () => import('./games/postflop').then((m) => m.barrelOrGiveUp),
  'river-bluff-or-check': () => import('./games/postflop').then((m) => m.riverBluff),
  'bluff-catcher': () => import('./games/postflop').then((m) => m.bluffCatcher),
  '3bet-pot-flop': () => import('./games/postflop').then((m) => m.threeBetPotFlop),
  'hu-preflop': () => import('./games/headsUpPreflop').then((m) => m.default),
  'hu-cbet': () => import('./games/postflop').then((m) => m.huCbet),
  'hu-defend': () => import('./games/postflop').then((m) => m.huDefend),
  'exploit-mode': () => import('./games/exploitMode').then((m) => m.default),
};

const cache = new Map<string, Promise<GameImpl<any>>>(); // eslint-disable-line @typescript-eslint/no-explicit-any
export function loadGame(id: string) {
  if (!cache.has(id)) cache.set(id, LOADERS[id]());
  return cache.get(id)!;
}
