'use client';
// Preflop decision games built on the situation model: one game per seat, a
// general game over every 6-max spot, and the 3-bet ladder. 6-max hands are
// marked against the chart (from Leakproof, no EVs); heads-up hands are graded
// by EV lost against the platform's heads-up solve. Every option is explained.
import { isCleanEv } from '@/lib/scoring';
import { pick, type Card } from '@/lib/poker/cards';
import { PREFLOP_META, HU_META, chartById, strategyFor } from '@/lib/poker/preflop';
import { sampleClass, dealClass, edgeClasses } from '@/lib/poker/sample';
import { GROUP_LABEL, SEAT_LABEL, SITUATIONS, reachOf, situationById, situationsFor, type Group, type SeatKey, type Situation } from '@/lib/poker/situations';
import { ACTION_NAME, evOf, explain, hasEv, loadPreflopData, type PreflopData } from '@/lib/explain/preflop';
import { RangeChart, ChartLegend } from '@/components/RangeChart';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards } from './preflopCommon';
import type { GameImpl, Verdict } from '../types';

interface Q { sid: string; hc: string; cards: Card[] }

/** How often each kind of decision comes up in a round. */
const GROUP_WEIGHT: Record<Group, number> = { open: 4, 'vs-open': 3, 'vs-3bet': 2, 'vs-4bet': 1, 'vs-allin': 1 };

let DATA: PreflopData | null = null;
const load = async () => (DATA ??= await loadPreflopData());

/** A play is right when it is within 15 points of the chart's main play (so both halves of a 50/50 mix count). */
export const chartOk = (freqs: Record<string, number>, a: string) => (freqs[a] ?? 0) >= Math.max(...Object.values(freqs)) - 0.15;

const edgeCache = new Map<string, Set<string>>();
function edges(s: Situation) {
  if (!edgeCache.has(s.id)) {
    const c = chartById(s.id);
    edgeCache.set(s.id, edgeClasses((h) => 1 - strategyFor(c, h).fold));
  }
  return edgeCache.get(s.id)!;
}
const mixedHand = (s: Situation, hc: string) => {
  const st = strategyFor(chartById(s.id), hc);
  return Math.max(...Object.values(st)) < 0.9;
};

export interface SeatGameOpts {
  situations: Situation[];
  /** spot id stored with each decision */
  spotOf: (s: Situation) => string;
  /** which situations a Drill link (?spot=…) keeps */
  filter: (spot: string, s: Situation) => boolean;
  weight?: (s: Situation) => number;
  /** seat label on the hole cards */
  seatName: (s: Situation) => string;
}

export function makeSeatGame(o: SeatGameOpts): GameImpl<Q> {
  const sit = (q: Q) => situationById(q.sid)!;
  return {
    keys: [{ key: '1 / F', label: 'Fold or check' }, { key: '2 / C', label: 'Call or limp' }, { key: '3 / R', label: 'Raise' }, { key: '4', label: 'All-in' }],
    async make({ rand, spot }) {
      await load();
      const pool = o.situations.filter((s) => !spot || o.filter(spot, s));
      const list = pool.length ? pool : o.situations;
      // spread each group's weight over its situations, so every kind of decision comes up
      const perGroup = new Map<Group, number>();
      for (const s of list) perGroup.set(s.group, (perGroup.get(s.group) ?? 0) + 1);
      const w = (s: Situation) => (o.weight ? o.weight(s) : GROUP_WEIGHT[s.group] / perGroup.get(s.group)!);
      let x = rand() * list.reduce((a, s) => a + w(s), 0);
      const s = list.find((t) => (x -= w(t)) <= 0) ?? pick(list, rand);
      // the hands that reach this decision, leaning towards the ones where the choice is close
      const reach = reachOf(s);
      const close = hasEv(DATA!, s.id)
        ? (hc: string) => {
            const evs = s.actions.map((a) => evOf(DATA!, s.id, hc, a)).sort((a, b) => b - a);
            const gap = evs[0] - evs[1];
            return gap < 0.4 ? 1 : gap < 1.5 ? 0.35 : 0.08;
          }
        : (hc: string) => (edges(s).has(hc) || mixedHand(s, hc) ? 1 : 0.25);
      const hc = sampleClass((h) => (reach[h] ?? 0) * close(h), rand);
      return { sid: s.id, hc, cards: dealClass(hc, rand) };
    },
    serialize: (q) => q,
    async restore(d) {
      await load();
      const q = d as Q;
      return q && q.sid && situationById(q.sid) ? q : null;
    },
    judge(q, a): Verdict {
      const s = sit(q);
      const action = a as string;
      const w = explain(DATA!, s, q.hc);
      const name = (x: string) => ACTION_NAME[x] ?? x;
      const hand = `${o.seatName(s)} ${s.group === 'open' ? 'first in' : s.label} ${q.hc} (${cardsText(q.cards)})`;
      const footnote = s.table === 'hu' ? HU_META.format : `${PREFLOP_META.format} ${PREFLOP_META.source}`;
      const whyOf = (good: boolean) => {
        const main = good ? action : w.best;
        const other = good
          ? s.actions.filter((x) => x !== action).sort((x, y) => (w.evs ? w.evs[y] - w.evs[x] : (w.freqs[y] ?? 0) - (w.freqs[x] ?? 0)))[0]
          : action;
        const rest = other ? ` ${good ? `Why not ${name(other).toLowerCase()}?` : `You chose ${name(other).toLowerCase()}:`} ${w.perAction[other]}` : '';
        return `${w.perAction[main]}${rest}${w.mixed ? ` ${w.mixed}` : ''}`;
      };
      if (w.evs) {
        const evs = w.evs;
        const bestEv = evs[w.best];
        const evLost = Math.max(0, bestEv - evs[action]);
        const good = isCleanEv(evLost);
        return {
          spot: o.spotOf(s), hand, action: name(action), ok: null, evLost,
          summary: good ? `Good: ${name(action)}` : `Best: ${name(w.best)}`,
          rows: s.actions.map((x) => ({ label: name(x), freq: w.freqs[x] ?? 0, evLoss: Math.max(0, bestEv - evs[x]), chosen: x === action })),
          why: whyOf(good), footnote, heuristic: { heroIP: s.heroIP ?? undefined, group: s.group, seat: s.seat, villain: s.villain ?? undefined, chart: s.id },
        };
      }
      // 6-max: marked against the chart
      const top = Math.max(...s.actions.map((x) => w.freqs[x] ?? 0));
      const ok = chartOk(Object.fromEntries(s.actions.map((x) => [x, w.freqs[x] ?? 0])), action);
      return {
        spot: o.spotOf(s), hand, action: name(action), ok, evLost: null,
        pct: Math.round((100 * (w.freqs[action] ?? 0)) / (top || 1)),
        summary: ok ? `Good: ${name(action)}` : `Chart: ${name(w.best)}`,
        rows: s.actions.map((x) => ({ label: name(x), freq: w.freqs[x] ?? 0, evLoss: null, chosen: x === action })),
        why: whyOf(ok), footnote, heuristic: { heroIP: s.heroIP ?? undefined, group: s.group, seat: s.seat, villain: s.villain ?? undefined, chart: s.id },
      };
    },
    Feedback({ q }) {
      const s = sit(q);
      const w = DATA ? explain(DATA, s, q.hc) : null;
      if (!w) return null;
      return (
        <details className="explain">
          <summary>Every option explained, and the chart</summary>
          <div>
            <p style={{ margin: 0 }}>{w.hand}</p>
            <ul className="opt-list">
              {s.actions.map((a) => (
                <li key={a}><b>{ACTION_NAME[a]}.</b> {w.perAction[a]}</li>
              ))}
            </ul>
            <p style={{ margin: 0 }}>{w.range}</p>
            <p style={{ margin: 0 }}>{w.family}</p>
            <RangeChart s={s} selected={q.hc} />
            <ChartLegend s={s} />
          </div>
        </details>
      );
    },
    View({ q, submit, locked }) {
      const s = sit(q);
      const keys = ['1', '2', '3', '4'];
      return (
        <>
          <p className="meta" style={{ textAlign: 'center', margin: 0 }}>{o.seatName(s)} · {GROUP_LABEL[s.group]}</p>
          <p className="q" style={{ textAlign: 'center' }}>{s.line}</p>
          <p className="meta" style={{ textAlign: 'center', margin: 0 }}>Pot {s.pot}bb · 100bb stacks</p>
          <HoleCards cards={q.cards} seat={o.seatName(s)} />
          <ActionBar
            enabled={!locked}
            actions={s.actions.map((x, k) => ({
              label: s.sizes[x] ?? ACTION_NAME[x],
              key: keys[k],
              alt: x === 'fold' || x === 'check' ? ['F'] : x === 'call' || x === 'limp' ? ['C'] : x === 'allin' || x === '5bet' ? [] : ['R'],
              onPress: () => submit(x),
            }))}
          />
        </>
      );
    },
  };
}

/** The game for one seat: spots are `<game id>:<group>`. */
export function seatGame(seat: SeatKey, gameId: string) {
  return makeSeatGame({
    situations: situationsFor(seat),
    spotOf: (s) => `${gameId}:${s.group}`,
    filter: (spot, s) => spot === `${gameId}:${s.group}`,
    seatName: () => SEAT_LABEL[seat],
  });
}

export const seatUtg = seatGame('UTG', 'seat-utg');
export const seatHj = seatGame('HJ', 'seat-hj');
export const seatCo = seatGame('CO', 'seat-co');
export const seatBtn = seatGame('BTN', 'seat-btn');
export const seatSb = seatGame('SB', 'seat-sb');
export const seatBb = seatGame('BB', 'seat-bb');
export const huBtn = seatGame('HU-BTN', 'hu-btn');
export const huBb = seatGame('HU-BB', 'hu-bb');

const SIX = SITUATIONS.filter((s) => s.table === '6max');
const ladderGroup = (s: Situation) => (s.group === 'vs-allin' ? 'vs-4bet' : s.group);

/** Every 6-max spot from every seat: the general preflop game. */
export const preflopAny = makeSeatGame({
  situations: SIX,
  spotOf: (s) => `preflop-any:${s.group}`,
  filter: (spot, s) => spot === `preflop-any:${s.group}`,
  seatName: (s) => SEAT_LABEL[s.seat],
});

/** After the open: facing opens, 3-bets, 4-bets and shoves, from every seat. */
const LADDER = SIX.filter((s) => s.group !== 'open');
const LADDER_WEIGHT: Record<string, number> = { 'vs-open': 3, 'vs-3bet': 2, 'vs-4bet': 2 };
export const threeBetLadder = makeSeatGame({
  situations: LADDER,
  spotOf: (s) => `3bet-ladder:${ladderGroup(s)}`,
  filter: (spot, s) => spot === `3bet-ladder:${ladderGroup(s)}`,
  weight: (s) => LADDER_WEIGHT[ladderGroup(s)] / LADDER.filter((t) => ladderGroup(t) === ladderGroup(s)).length,
  seatName: (s) => SEAT_LABEL[s.seat],
});
