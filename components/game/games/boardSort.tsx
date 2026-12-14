'use client';
import { pick } from '@/lib/poker/cards';
import { parseCards } from '@/lib/poker/cards';
import { loadManifest, type FlopInfo, type Manifest } from '@/lib/solutions';
import { FLOP_CLASS_LABEL, type FlopClass } from '@/lib/poker/texture';
import { ActionBar } from '../ActionBar';
import { PCards, cardsText } from '../Cards';
import type { GameImpl } from '../types';

interface Q { flop: string; scenario: string; ip: string; oop: string; range: 'ip' | 'oop'; nut: 'ip' | 'oop'; info: FlopInfo; spot: string }

export function boardAnswers(f: FlopInfo) {
  const r = f.root!;
  const range = r.heroEq >= r.villEq ? 'ip' : 'oop';
  const nut = r.heroNut >= r.villNut ? 'ip' : 'oop';
  const clear = Math.abs(r.heroEq - r.villEq) >= 0.015 && Math.max(r.heroNut, r.villNut) / Math.max(0.001, Math.min(r.heroNut, r.villNut)) >= 1.2;
  return { range, nut, clear } as const;
}

let mcache: Manifest | null = null;

const game: GameImpl<Q> = {
  keys: [{ key: '1–4', label: 'Pick range / nut advantage' }],
  async make({ rand, spot }) {
    mcache ??= await loadManifest();
    const m = mcache;
    if (!m) return null as unknown as Q;
    let fl = m.flops.filter((f) => f.root && (f.scenario === 'btn-bb-srp' || f.scenario === 'co-bb-srp') && boardAnswers(f).clear);
    if (spot) {
      const w = fl.filter((f) => `board-sort:${f.flopClass}` === spot);
      if (w.length) fl = w;
    }
    if (!fl.length) return null as unknown as Q;
    const f = pick(fl, rand);
    const a = boardAnswers(f);
    const sc = m.scenarios[f.scenario];
    return { flop: f.flop, scenario: f.scenario, ip: sc.ip, oop: sc.oop, range: a.range, nut: a.nut, info: f, spot: `board-sort:${f.flopClass}` };
  },
  judge(q, a) {
    const [r, n] = (a as string).split('/');
    const name = (s: string) => (s === 'ip' ? q.ip : q.oop);
    const R = q.info.root!;
    return {
      spot: q.spot, hand: `${q.ip} vs ${q.oop} on ${cardsText(parseCards(q.flop))}`, action: `${name(r)} / ${name(n)}`,
      ok: r === q.range && n === q.nut, evLost: null,
      summary: `Range: ${name(q.range)} (${Math.round(R.heroEq * 100)}% vs ${Math.round(R.villEq * 100)}%). Nuts: ${name(q.nut)} (${Math.round(R.heroNut * 100)}% vs ${Math.round(R.villNut * 100)}% of range at 80%+ equity). ${FLOP_CLASS_LABEL[q.info.flopClass as FlopClass]}.`,
    };
  },
  View({ q, submit, locked }) {
    const opts: [string, string][] = [['ip', 'ip'], ['ip', 'oop'], ['oop', 'ip'], ['oop', 'oop']];
    const name = (s: string) => (s === 'ip' ? q.ip : q.oop);
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{q.ip} opens, {q.oop} calls. Who has the range advantage, and who has the nut advantage?</p>
        <PCards cards={parseCards(q.flop)} label="Flop" />
        <p className="meta" style={{ textAlign: 'center' }}>Answer as range / nuts</p>
        <ActionBar enabled={!locked} actions={opts.map(([r, n], i) => ({ label: `${name(r)} / ${name(n)}`, key: String(i + 1), onPress: () => submit(`${r}/${n}`) }))} />
      </>
    );
  },
};
export default game;
