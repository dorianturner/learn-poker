'use client';
import { useState } from 'react';
import { pick } from '@/lib/poker/cards';
import { ALL_CLASSES, classCombos } from '@/lib/poker/range';
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { PAINT_SPOTS } from '@/content/spots';
import { ActionBar } from '../ActionBar';
import { RangeGrid } from '../RangeGrid';
import { PREFLOP_NOTE } from './preflopCommon';
import type { GameImpl } from '../types';

interface Q { key: string; title: string; spot: string }

const PROMPTS: Record<string, string> = {
  'rfi-utg': 'Paint every hand UTG opens.', 'rfi-hj': 'Paint every hand the HJ opens.', 'rfi-co': 'Paint every hand the CO opens.',
  'rfi-btn': 'Paint every hand the BTN opens.', 'rfi-sb': 'Paint every hand the SB raises when folded to.',
  'bb-vs-btn': 'Paint every hand the BB continues with (call or 3-bet) against a BTN open.',
  'bb-vs-co': 'Paint every hand the BB continues with (call or 3-bet) against a CO open.',
  'btn-vs-co-3bet': 'Paint every hand the BTN 3-bets against a CO open.',
};

/** Target frequency for a paint spot: raise, continue, or 3-bet. */
export function targetFreq(key: string, hc: string): number {
  if (key.startsWith('rfi-')) return strategyFor(chartById(key), hc).raise;
  if (key === 'btn-vs-co-3bet') return strategyFor(chartById('btn-vs-co'), hc)['3bet'];
  return 1 - strategyFor(chartById(key), hc).fold;
}

/** Score: combos right ÷ combos in (target ∪ painted). Hands mixed 25–75% count either way. */
export function paintScore(key: string, painted: Set<string>) {
  let right = 0, union = 0;
  const wrong = new Set<string>();
  for (const hc of ALL_CLASSES) {
    const f = targetFreq(key, hc), n = classCombos(hc), p = painted.has(hc);
    if (f > 0.25 && f < 0.75) {
      if (p) {
        right += n;
        union += n;
      }
      continue;
    }
    const inT = f >= 0.75;
    if (inT || p) union += n;
    if (inT && p) right += n;
    else if (inT !== p) wrong.add(hc);
  }
  return { pct: union ? (100 * right) / union : 100, wrong };
}

const game: GameImpl<Q> = {
  roundSize: 3,
  keys: [{ key: 'Click / drag', label: 'Paint' }, { key: 'C', label: 'Clear' }, { key: 'Enter', label: 'Check' }],
  make({ rand, spot, index }) {
    const key = spot?.split(':')[1] ?? (index === 0 ? pick(PAINT_SPOTS.slice(0, 5), rand)[0] : pick(PAINT_SPOTS, rand)[0]);
    return { key, title: PAINT_SPOTS.find((p) => p[0] === key)![1], spot: `paint-the-range:${key}` };
  },
  judge(q, a) {
    const painted = new Set(a as string[]);
    const { pct, wrong } = paintScore(q.key, painted);
    const missing = [...wrong].filter((h) => !painted.has(h)).slice(0, 8);
    const extra = [...wrong].filter((h) => painted.has(h)).slice(0, 8);
    return {
      spot: q.spot, hand: q.title, action: `${painted.size} hands painted`, ok: null, evLost: null, pct,
      summary: `${Math.round(pct)}% of combos right`,
      why: `${missing.length ? `Missing: ${missing.join(', ')}${wrong.size > 16 ? '…' : ''}. ` : ''}${extra.length ? `Not in the range: ${extra.join(', ')}.` : ''}${!wrong.size ? 'Every non-mixed hand is right.' : ''} Dashed cells are wrong; hands mixed between 25% and 75% count either way.`,
      footnote: PREFLOP_NOTE,
    };
  },
  View({ q, submit, locked }) {
    const [painted, setPainted] = useState<Set<string>>(new Set());
    return (
      <>
        <p className="q" style={{ textAlign: 'center' }}>{PROMPTS[q.key]}</p>
        {!locked ? (
          <RangeGrid
            label={`Paint: ${q.title}`}
            painted={painted}
            onPaint={(hc, on) => setPainted((s) => {
              const n = new Set(s);
              if (on) n.add(hc);
              else n.delete(hc);
              return n;
            })}
          />
        ) : null}
        <ActionBar
          enabled={!locked}
          actions={[
            { label: 'Clear', key: 'C', onPress: () => setPainted(new Set()) },
            { label: 'Check', key: 'Enter', onPress: () => submit([...painted]), primary: true },
          ]}
        />
      </>
    );
  },
  Feedback({ q, answer }) {
    const painted = new Set(answer as string[]);
    const { wrong } = paintScore(q.key, painted);
    return (
      <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
        <RangeGrid label={`Answer: ${q.title}`} freq={(hc) => targetFreq(q.key, hc)} wrong={wrong} />
        <div className="rgrid-legend"><span>Fill = frequency in the chart</span><span>Dashed = you got it wrong</span></div>
      </div>
    );
  },
};
export default game;
