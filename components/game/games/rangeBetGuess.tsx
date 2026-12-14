'use client';
import { useState } from 'react';
import { classOf } from '@/lib/poker/range';
import { parseCards } from '@/lib/poker/cards';
import { FLOP_CLASS_LABEL, type FlopClass } from '@/lib/poker/texture';
import { loadManifest, loadNode, type Manifest } from '@/lib/solutions';
import { pickNode, type PostflopQ } from './postflop';
import { ActionBar } from '../ActionBar';
import { PCards, cardsText } from '../Cards';
import { RangeGrid } from '../RangeGrid';
import type { GameImpl } from '../types';

const SCEN = ['btn-bb-srp', 'co-bb-srp', 'btn-co-3bp'];
let man: Manifest | null = null;

function betFreqByClass(q: PostflopQ) {
  const n = q.node;
  const acc = new Map<string, [number, number]>();
  n.hero.hands.forEach((h, i) => {
    const [a, b] = parseCards(h);
    const hc = classOf(a, b);
    const bet = n.actions.reduce((s, act, ai) => s + (act.t === 'bet' ? n.hero.s[i][ai] : 0), 0);
    const cur = acc.get(hc) ?? [0, 0];
    acc.set(hc, [cur[0] + bet * n.hero.w[i], cur[1] + n.hero.w[i]]);
  });
  return (hc: string) => {
    const v = acc.get(hc);
    return v && v[1] > 0 ? v[0] / v[1] : 0;
  };
}

const totalBet = (q: PostflopQ) => q.node.actions.reduce((s, a, i) => s + (a.t === 'bet' ? q.node.agg.freqs[i] : 0), 0);

const game: GameImpl<PostflopQ & { title: string }> = {
  keys: [{ key: '← →', label: 'Move the slider' }, { key: 'Enter', label: 'Submit' }],
  async make(ctx) {
    man ??= await loadManifest();
    const scenario = SCEN[Math.floor(ctx.rand() * SCEN.length)];
    const q = await pickNode({ game: 'range-bet-guess', scenario, line: (l) => l === 'x', hero: 'ip', spotOf: (r) => `range-bet-guess:${r[2]}`, story: () => '', speech: () => '' }, ctx);
    if (!q) return null as never;
    const sc = man?.scenarios[scenario];
    return { ...q, title: sc ? sc.title : scenario };
  },
  serialize: (q) => ({ file: q.file, key: q.key, spot: q.spot, heroIdx: q.heroIdx, offered: q.offered, meta: q.meta, title: q.title }),
  restore: async (d) => {
    const x = d as Omit<PostflopQ, 'node'> & { title: string };
    try {
      return { ...x, node: await loadNode(x.file) };
    } catch {
      return null;
    }
  },
  judge(q, a) {
    const guess = a as number;
    const actual = Math.round(totalBet(q) * 100);
    const err = Math.abs(guess - actual);
    const sizes = q.node.actions.filter((x) => x.t === 'bet').map((x, i) => `${x.label.toLowerCase()} ${Math.round(q.node.agg.freqs[q.node.actions.indexOf(x)] * 100)}%`).join(', ');
    return {
      spot: q.spot, hand: `${q.title} on ${cardsText(q.node.board)}`, action: `${guess}%`, ok: null, evLost: null, pct: Math.max(0, 100 - err),
      summary: `The range bets ${actual}%: you said ${guess}% (${err} points off)`,
      why: `Split by size: ${sizes}. Range equity ${Math.round(q.node.agg.heroEq * 100)}% vs ${Math.round(q.node.agg.villEq * 100)}%; strong hands ${Math.round(q.node.agg.heroNut * 100)}% vs ${Math.round(q.node.agg.villNut * 100)}% of each range (${FLOP_CLASS_LABEL[q.spot.split(':')[1] as FlopClass]}).`,
      footnote: q.meta,
    };
  },
  View({ q, submit, locked }) {
    const [v, setV] = useState(50);
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{q.title}. How often does the raiser&apos;s whole range bet this flop?</p>
        <PCards cards={q.node.board} label="Flop" />
        <label style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 480, margin: '0 auto' }}>
          <span className="big" style={{ textAlign: 'center' }}>{v}%</span>
          <input type="range" min={0} max={100} step={1} value={v} onChange={(e) => setV(+e.target.value)} aria-label="Betting frequency" style={{ width: '100%', minHeight: 44 }} disabled={locked} />
        </label>
        <ActionBar enabled={!locked} actions={[{ label: 'Submit', key: 'Enter', primary: true, onPress: () => submit(v) }]} />
      </>
    );
  },
  Feedback({ q }) {
    const f = betFreqByClass(q);
    return (
      <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
        <RangeGrid label="Betting frequency by hand" freq={f} />
        <div className="rgrid-legend"><span>Fill = how often each hand bets (any size)</span></div>
      </div>
    );
  },
};
export default game;
