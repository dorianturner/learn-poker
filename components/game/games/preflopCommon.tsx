'use client';
import { chartById, strategyFor, PREFLOP_META, type Chart } from '@/lib/poker/preflop';
import type { Card } from '@/lib/poker/cards';
import { PCards } from '../Cards';
import type { FreqRow } from '../types';

export const ACTION_LABEL: Record<string, string> = { fold: 'Fold', call: 'Call', raise: 'Raise', '3bet': '3-bet', '4bet': '4-bet', '5bet': 'All-in', limp: 'Limp', check: 'Check', allin: 'All-in' };

/** Sprint rule for mixed charts: an action is right if its frequency is within 15 points of the top action. */
export function isAcceptable(chart: Chart, hc: string, action: string) {
  const s = strategyFor(chart, hc);
  const max = Math.max(...Object.values(s));
  return (s[action] ?? 0) >= max - 0.15;
}

export function freqRows(chart: Chart, hc: string, order: string[], chosen: string, scale?: number): FreqRow[] {
  const s = strategyFor(chart, hc);
  const max = Math.max(...order.map((a) => s[a] ?? 0));
  return order.map((a) => ({
    label: ACTION_LABEL[a] ?? a,
    freq: s[a] ?? 0,
    evLoss: scale === undefined ? null : Math.max(0, (max - (s[a] ?? 0)) * scale),
    chosen: a === chosen,
  }));
}

export function stratText(chart: Chart, hc: string) {
  const s = strategyFor(chart, hc);
  return Object.entries(s)
    .filter(([, f]) => f > 0.001)
    .sort((a, b) => b[1] - a[1])
    .map(([a, f]) => `${ACTION_LABEL[a] ?? a} ${Math.round(f * 100)}%`)
    .join(', ');
}

export function HoleCards({ cards, seat }: { cards: Card[]; seat: string }) {
  return <PCards cards={cards} label={`You · ${seat}`} />;
}

export const PREFLOP_NOTE = `Chart: ${PREFLOP_META.format}. ${PREFLOP_META.source}`;
export { chartById };
