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
  /** the line, sizes and links between decisions (6-max: imported; heads-up: from the solve) */
  line?: string;
  pot?: number;
  toCall?: number;
  /** chips the hero already has in */
  invested?: number;
  /** action -> button label with its size */
  labels?: Record<string, string>;
  /** how often the hero's own earlier actions bring each class here (absent: every class) */
  reach?: Range;
  /** the villain's last decision and action (its range here) */
  villainFrom?: { chart: string; action: string } | null;
  /** the villain's next decision after each of our raises */
  next?: Record<string, string>;
  /** short name for the spot (heads-up charts) */
  label?: string;
  /** share of all deals that reach this decision (heads-up solve) */
  frequency?: number;
  /** an average over several spots (for the hand-history scorer only) */
  aggregate?: boolean;
}

export const PREFLOP_META = data.meta;

export const HU_META = hu.meta;

type RawChart = Omit<Chart, 'actions' | 'reach'> & { actions: Record<string, string>; reach?: string };
export const CHARTS: Chart[] = ([...data.charts, ...hu.charts] as unknown as RawChart[]).map((c) => ({
  ...c,
  actions: Object.fromEntries(Object.entries(c.actions).map(([a, s]) => [a, parseRange(s)])),
  reach: c.reach === undefined ? undefined : parseRange(c.reach),
}));

/** The size in bb of an action, read from the chart's button label ("Raise 2.5bb" -> 2.5). */
export function sizeOf(chart: Chart, action: string): number {
  const m = /([0-9]+(?:\.[0-9]+)?)bb/.exec(chart.labels?.[action] ?? '');
  if (!m) throw new Error(`No size for ${action} in ${chart.id}`);
  return Number(m[1]);
}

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

/** The hands that reach this chart and take `action` (frequencies times the stored reach, if any). */
export function actionRange(chart: Chart, action: string): Range {
  const reach = chart.reach;
  return Object.fromEntries(
    ALL_CLASSES.map((hc) => [hc, (reach ? reach[hc] ?? 0 : 1) * (strategyFor(chart, hc)[action] ?? 0)]).filter(([, w]) => (w as number) > 0),
  );
}
