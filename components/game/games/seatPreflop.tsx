'use client';
// One game per seat: every preflop decision that seat faces (open, facing an open,
// facing a 3-bet, facing a 4-bet), graded by EV lost against the preflop solve,
// with every option explained from the numbers.
import { isCleanEv } from '@/lib/scoring';
import { pick, type Card } from '@/lib/poker/cards';
import { PREFLOP_META, HU_META } from '@/lib/poker/preflop';
import { sampleClass, dealClass } from '@/lib/poker/sample';
import { GROUP_LABEL, SEAT_LABEL, reachOf, situationById, situationsFor, type Group, type SeatKey, type Situation } from '@/lib/poker/situations';
import { ACTION_NAME, evOf, explain, loadPreflopData, type PreflopData } from '@/lib/explain/preflop';
import { RangeChart, ChartLegend } from '@/components/RangeChart';
import { ActionBar } from '../ActionBar';
import { cardsText } from '../Cards';
import { HoleCards } from './preflopCommon';
import type { GameImpl } from '../types';

interface Q { sid: string; hc: string; cards: Card[] }

/** How often each kind of decision comes up in a round. */
const GROUP_WEIGHT: Record<Group, number> = { open: 4, 'vs-open': 3, 'vs-3bet': 2, 'vs-4bet': 1 };

let DATA: PreflopData | null = null;
const load = async () => (DATA ??= await loadPreflopData());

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
    keys: [{ key: '1 / F', label: 'Fold or check' }, { key: '2 / C', label: 'Call or limp' }, { key: '3 / R', label: 'Raise' }],
    async make({ rand, spot }) {
      await load();
      const pool = o.situations.filter((s) => !spot || o.filter(spot, s));
      const list = pool.length ? pool : o.situations;
      // spread each group's weight over its situations, so every group comes up evenly
      const perGroup = new Map<Group, number>();
      for (const s of list) perGroup.set(s.group, (perGroup.get(s.group) ?? 0) + 1);
      const w = (s: Situation) => (o.weight ? o.weight(s) : GROUP_WEIGHT[s.group] / perGroup.get(s.group)!);
      let x = rand() * list.reduce((a, s) => a + w(s), 0);
      const s = list.find((t) => (x -= w(t)) <= 0) ?? pick(list, rand);
      // the hands that reach this decision, leaning towards the ones where the choice is close
      const reach = s.reach.length ? reachOf(s) : null;
      const close = (hc: string) => {
        const evs = s.actions.map((a) => evOf(DATA!, s.id, hc, a)).sort((a, b) => b - a);
        const gap = evs[0] - evs[1];
        return gap < 0.4 ? 1 : gap < 1.5 ? 0.35 : 0.08;
      };
      const hc = sampleClass((h) => (reach ? reach[h] ?? 0 : 1) * close(h), rand);
      return { sid: s.id, hc, cards: dealClass(hc, rand) };
    },
    serialize: (q) => q,
    async restore(d) {
      await load();
      const q = d as Q;
      return q && situationById(q.sid) ? q : null;
    },
    judge(q, a) {
      const s = sit(q);
      const action = a as string;
      const w = explain(DATA!, s, q.hc);
      const bestEv = w.evs[w.best];
      const evLost = Math.max(0, bestEv - w.evs[action]);
      const good = isCleanEv(evLost);
      // the play made (or the best one), then the strongest alternative
      const main = good ? action : w.best;
      const other = good
        ? s.actions.filter((x) => x !== action).sort((x, y) => w.evs[y] - w.evs[x])[0]
        : action;
      const why = good
        ? `${w.perAction[main]} Why not ${ACTION_NAME[other].toLowerCase()}? ${w.perAction[other]}`
        : `${w.perAction[main]} You chose ${ACTION_NAME[other].toLowerCase()}: ${w.perAction[other]}`;
      return {
        spot: o.spotOf(s),
        hand: `${o.seatName(s)} ${s.label === 'Open' ? 'open' : s.label} ${q.hc} (${cardsText(q.cards)})`,
        action: ACTION_NAME[action] ?? action,
        ok: null,
        evLost,
        summary: good ? `Good: ${ACTION_NAME[action]}` : `Best: ${ACTION_NAME[w.best]}`,
        rows: s.actions.map((x) => ({ label: ACTION_NAME[x] ?? x, freq: w.freqs[x] ?? 0, evLoss: Math.max(0, bestEv - w.evs[x]), chosen: x === action })),
        why: `${why}${w.mixed ? ` ${w.mixed}` : ''}`,
        footnote: s.table === 'hu' ? `${HU_META.format}` : `${PREFLOP_META.format}`,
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
      const keys = ['1', '2', '3'];
      return (
        <>
          <p className="meta" style={{ textAlign: 'center', margin: 0 }}>{GROUP_LABEL[s.group]}</p>
          <p className="q" style={{ textAlign: 'center' }}>{s.line}</p>
          <p className="meta" style={{ textAlign: 'center', margin: 0 }}>Pot {s.pot}bb · 100bb stacks</p>
          <HoleCards cards={q.cards} seat={o.seatName(s)} />
          <ActionBar
            enabled={!locked}
            actions={s.actions.map((x, k) => ({
              label: s.sizes[x] ?? ACTION_NAME[x],
              key: keys[k],
              alt: x === 'fold' || x === 'check' ? ['F'] : x === 'call' || x === 'limp' ? ['C'] : ['R'],
              onPress: () => submit(x),
              primary: k === s.actions.length - 1,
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
