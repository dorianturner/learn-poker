// Numbers in notes and tips are written as {{...}} placeholders and filled from
// the charts and solves at build time, so the text can never drift from the data.
//
//   {{share CHART ACTION [decimals]}}  share of the hands that reach CHART taking ACTION ("18%").
//                                      ACTION may be "defend" (anything but fold).
//   {{size CHART ACTION}}               the action's size from the chart ("2.5bb")
//   {{pot CHART}} {{tocall CHART}}      pot and price at the decision ("4bb", "1.5bb")
//   {{potafter CHART}}                  pot after a call ("5.5bb")
//   {{price CHART}}                     equity a call needs: to call / pot after ("27%")
//   {{freq HAND CHART ACTION}}          how often the chart takes ACTION with HAND ("50%")
//   {{play HAND CHART}}                 the chart's play with HAND ("call", or "call 50%, 3-bet 25%, fold 25%")
//   {{eq HAND CHART ACTION}}            HAND's equity against the hands that take ACTION at CHART
//                                      (needs the equity table: server only)
//   {{range CHART ACTION}}              the hands that take ACTION at least half the time ("55+, A2s+, K9s+")
//   {{adds CHART OTHER ACTION}}         hands in CHART's range that are not in OTHER's
//   {{bet SCENARIO STREET_WHO N}}       the Nth bet size of a postflop solve ("bet btn-bb-srp flop_ip 0" -> "33%")
//   {{spot-pot SCENARIO}} {{spot-stack SCENARIO}}  pot and stacks on the flop of a postflop solve
//   {{spr SCENARIO}}                    stack-to-pot ratio on that flop ("5.6")
//   {{geo SCENARIO N}}                  the pot fraction that gets the flop stack in over N equal bets ("65%")
//   {{mix SCENS LINE CLASS I}}          how often the solve takes its Ith action (0 = check or fold) at LINE,
//                                      averaged over every solved flop of CLASS ("58%"). SCENS is a comma list
//                                      of scenarios, or ip-srp (UTG, HJ, CO and BTN against the BB). LINE writes
//                                      dealt cards as * ("x-b0-c-*-x"); on such lines CLASS is the turn class.
//                                      CLASS may be "any".
//                                      (postflop figures need the solve manifest: server only)
import { chartById, sizeOf, strategyFor, actionRange } from '@/lib/poker/preflop';
import { actionShares, chartReach } from '@/lib/poker/situations';
import { ALL_CLASSES } from '@/lib/poker/range';
import { RANKS } from '@/lib/poker/cards';
import type { PreflopData } from '@/lib/explain/preflop';
import type { ScenarioMeta, SpotRow } from '@/lib/solutions';

/** What the server passes in: the equity table and the postflop solves' settings. */
export interface FigureData { eq?: PreflopData; scenarios?: Record<string, ScenarioMeta>; spots?: SpotRow[] }
import { ACTION_WORD, equityVs } from '@/lib/explain/preflop';

const pct = (x: number, dp = 0) => `${(x * 100).toFixed(dp)}%`;
const bb = (x: number) => `${+x.toFixed(2)}bb`;
const word = (a: string) => (a === 'allin' || a === '5bet' ? 'all-in' : ACTION_WORD[a] ?? a);

function hand(h: string) {
  if (!ALL_CLASSES.includes(h)) throw new Error(`figures: unknown hand ${h}`);
  return h;
}

const DESC = [...RANKS].reverse(); // A K Q ... 2
/** Write a set of hand classes the usual way: 66+, A2s+, K9s+, A8o–A7o, 44. */
export function compactRange(set: Set<string>): string {
  const out: string[] = [];
  const pairs = DESC.filter((r) => set.has(r + r));
  const runs = <T,>(xs: T[], next: (a: T, b: T) => boolean) => xs.reduce<T[][]>((acc, x) => {
    const last = acc[acc.length - 1];
    if (last && next(last[last.length - 1], x)) last.push(x); else acc.push([x]);
    return acc;
  }, []);
  const idx = (r: string) => DESC.indexOf(r);
  for (const run of runs(pairs, (a, b) => idx(b) === idx(a) + 1)) {
    const hi = run[0], lo = run[run.length - 1];
    out.push(hi === 'A' && run.length > 1 ? `${lo}${lo}+` : run.length === 1 ? `${hi}${hi}` : `${hi}${hi}–${lo}${lo}`);
  }
  for (const t of ['s', 'o']) {
    for (const h of DESC) {
      const ks = DESC.slice(idx(h) + 1).filter((k) => set.has(`${h}${k}${t}`));
      for (const run of runs(ks, (a, b) => idx(b) === idx(a) + 1)) {
        const top = run[0], low = run[run.length - 1];
        out.push(idx(top) === idx(h) + 1 && run.length > 1 ? `${h}${low}${t}+` : run.length === 1 ? `${h}${top}${t}` : `${h}${top}${t}–${h}${low}${t}`);
      }
    }
  }
  return out.join(', ');
}
const takes = (chart: string, action: string) => {
  const c = chartById(chart), reach = c.reach;
  return new Set(ALL_CLASSES.filter((h) => (reach ? reach[h] ?? 0 : 1) * (strategyFor(c, h)[action] ?? 0) >= 0.5));
};

export function play(h: string, chart: string): string {
  const s = strategyFor(chartById(chart), hand(h));
  const list = Object.entries(s).filter(([, f]) => f >= 0.005).sort((a, b) => b[1] - a[1]);
  if (list[0][1] >= 0.95) return word(list[0][0]);
  return list.map(([a, f]) => `${word(a)} ${pct(f)}`).join(', ');
}

export function figure(token: string, data: FigureData = {}): string {
  const { eq, scenarios, spots } = data;
  const sc = () => {
    const x = scenarios?.[args[0]];
    if (!x) throw new Error(`figures: no solved scenario ${args[0]}`);
    return x;
  };
  const [fn, ...args] = token.trim().split(/\s+/);
  const c = () => chartById(args[0]);
  switch (fn) {
    case 'share': {
      const sh = actionShares(args[0], chartReach(args[0]));
      const v = args[1] === 'defend' ? 1 - (sh.fold ?? 0) : sh[args[1]];
      if (v === undefined) throw new Error(`figures: no action ${args[1]} in ${args[0]}`);
      return pct(v, Number(args[2] ?? 0));
    }
    case 'size': return bb(sizeOf(c(), args[1]));
    case 'pot': return bb(c().pot!);
    case 'tocall': return bb(c().toCall!);
    case 'potafter': return bb(c().pot! + c().toCall!);
    case 'price': return pct(c().toCall! / (c().pot! + c().toCall!));
    case 'freq': return pct(strategyFor(chartById(args[1]), hand(args[0]))[args[2]] ?? 0);
    case 'play': return play(args[0], args[1]);
    case 'eq': {
      if (!eq) throw new Error('figures: {{eq}} needs the equity table');
      return pct(equityVs(eq, hand(args[0]), actionRange(chartById(args[1]), args[2])));
    }
    case 'range': return compactRange(takes(args[0], args[1]));
    case 'adds': {
      const other = takes(args[1], args[2]);
      return compactRange(new Set([...takes(args[0], args[2])].filter((h) => !other.has(h))));
    }
    case 'bet': {
      const v = (sc().sizes[args[1]] ?? '').split(',').map((x) => x.trim()).filter(Boolean)[Number(args[2])];
      if (!v) throw new Error(`figures: no size ${args[1]} ${args[2]} in ${args[0]}`);
      return v;
    }
    case 'spot-pot': return bb(sc().pot_bb);
    case 'spot-stack': return bb(sc().stack_bb);
    case 'spr': return (sc().stack_bb / sc().pot_bb).toFixed(1);
    case 'mix': return pct(mix(spots, args));
    case 'geo': return pct((Math.pow(1 + 2 * (sc().stack_bb / sc().pot_bb), 1 / Number(args[1])) - 1) / 2);
    default: throw new Error(`figures: unknown {{${token}}}`);
  }
}

const SCEN_ALIAS: Record<string, string[]> = { 'ip-srp': ['utg-bb-srp', 'hj-bb-srp', 'co-bb-srp', 'btn-bb-srp'] };

/** The average frequency of one action over the solved spots of a line and board class. */
export function mix(spots: SpotRow[] | undefined, [scens, line, cls, idx]: string[]): number {
  if (!spots) throw new Error('figures: {{mix}} needs the solve manifest');
  const want = new Set(scens.split(',').flatMap((x) => SCEN_ALIAS[x] ?? [x]));
  const dealt = line.includes('*');
  const rows = spots.filter((r) => {
    const [sc, , l] = r[0].split('/');
    return want.has(sc) && l.replace(/[2-9TJQKA][cdhs]/g, '*') === line && (cls === 'any' || (dealt ? r[3] : r[2]) === cls);
  });
  const i = Number(idx);
  if (!rows.length || !(i >= 0) || rows.some((r) => r[5].length !== rows[0][5].length || i >= r[5].length)) throw new Error(`figures: no spots for {{mix ${scens} ${line} ${cls} ${idx}}}`);
  return rows.reduce((a, r) => a + r[5][i], 0) / rows.length;
}

/** Replace every {{...}} in a text. Unknown tokens throw, so a bad note fails the build. */
export const fillFigures = (text: string, data: FigureData = {}) => text.replace(/\{\{([^}]+)\}\}/g, (_, t: string) => figure(t, data));
