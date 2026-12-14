import data from '@/data/preflop/charts.json';
import hu from '@/data/preflop/hu-charts.json';
import { ALL_CLASSES, HandClass, Range, parseRange } from './range';

export type Position = 'UTG' | 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';
export const POSITIONS: Position[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

export interface Chart {
  id: string;
  /** 6-max: rfi, vs-open, vs-3bet, vs-4bet; heads-up kinds start with hu- */
  kind: string;
  hero: string;
  villain?: string;
  title: string;
  /** action -> class -> frequency; "fold" is the remainder */
  actions: Record<string, Range>;
}

export const PREFLOP_META = data.meta;

export const HU_META = hu.meta;

export const CHARTS: Chart[] = [...data.charts, ...hu.charts].map((c) => ({
  ...c,
  actions: Object.fromEntries(Object.entries(c.actions).map(([a, s]) => [a, parseRange(s as string)])),
}));

export const chartById = (id: string) => {
  const c = CHARTS.find((x) => x.id === id);
  if (!c) throw new Error(`No chart ${id}`);
  return c;
};

/** Frequencies of every action (fold included) for one class. Sums to 1. */
export function strategyFor(chart: Chart, hc: HandClass): Record<string, number> {
  const out: Record<string, number> = {};
  let sum = 0;
  for (const [a, r] of Object.entries(chart.actions)) {
    out[a] = r[hc] ?? 0;
    sum += out[a];
  }
  out.fold = Math.max(0, 1 - sum);
  return out;
}

/** The range that takes an action (e.g. the BB calling range vs a BTN open). */
export function actionRange(chart: Chart, action: string): Range {
  if (action === 'fold') {
    return Object.fromEntries(ALL_CLASSES.map((hc) => [hc, strategyFor(chart, hc).fold]));
  }
  return chart.actions[action];
}
