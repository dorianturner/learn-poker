'use client';
import { useState } from 'react';
import { pick } from '@/lib/poker/cards';
import { SPR_BANDS } from '@/content/spots';
import { ActionBar } from '../ActionBar';
import type { GameImpl } from '../types';

interface Q { pot: number; hero: number; villain: number; spr: number; band: string; stackOff: boolean; label: string; spot: string }

export const bandOf = (spr: number) => (spr < 3 ? 'lt3' : spr < 6 ? '3-6' : spr <= 12 ? '6-12' : 'gt12');

const SITUATIONS: [string, () => [number, number, number]][] = [
  ['Single-raised pot', () => [5.5, 97.5, 97.5]],
  ['Single-raised pot, short villain', () => [5.5, 97.5, 20 + Math.round(Math.random() * 40)]],
  ['3-bet pot in position', () => [16.5, 92.5, 92.5]],
  ['3-bet pot out of position', () => [22.5, 89, 89]],
  ['4-bet pot', () => [45.5, 77.5, 77.5]],
  ['Limped pot', () => [3, 99, 99]],
  ['Deep single-raised pot', () => [6.5, 197, 150 + Math.round(Math.random() * 50)]],
  ['Multiway raised pot', () => [10, 97.5, 97.5]],
];

const game: GameImpl<Q> = {
  keys: [{ key: '1–4', label: 'SPR band' }, { key: 'Y / N', label: 'Top pair stacks off?' }],
  make({ rand, spot }) {
    for (let i = 0; i < 100; i++) {
      const [label, f] = pick(SITUATIONS, rand);
      const [pot0, h, v] = f();
      const pot = Math.round(pot0 * (0.9 + rand() * 0.3) * 2) / 2;
      const eff = Math.min(h, v);
      const spr = eff / pot;
      const band = bandOf(spr);
      if (spot && `spr-sprint:${band}` !== spot && i < 99) continue;
      return { pot, hero: h, villain: v, spr, band, stackOff: spr < 6, label, spot: `spr-sprint:${band}` };
    }
    throw new Error('unreachable');
  },
  judge(q, a) {
    const [band, so] = a as [string, boolean];
    const name = SPR_BANDS.find((b) => b[0] === q.band)![1];
    return {
      spot: q.spot, hand: `${q.label}: pot ${q.pot}bb, stacks ${q.hero}/${q.villain}bb`, action: `${band} · ${so ? 'yes' : 'no'}`,
      ok: band === q.band && so === q.stackOff, evLost: null,
      summary: `${Math.min(q.hero, q.villain)} ÷ ${q.pot} = ${q.spr.toFixed(1)} (${name}); top pair ${q.stackOff ? 'stacks off' : 'does not stack off'}`,
    };
  },
  View({ q, submit, locked }) {
    const [band, setBand] = useState<string | null>(null);
    return (
      <>
        <p className="meta" style={{ textAlign: 'center', margin: 0 }}>{q.label}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32 }}>
          <div style={{ textAlign: 'center' }}><p className="meta">Pot on the flop</p><p className="big">{q.pot}bb</p></div>
          <div style={{ textAlign: 'center' }}><p className="meta">Your stack</p><p className="big">{q.hero}bb</p></div>
          <div style={{ textAlign: 'center' }}><p className="meta">Villain stack</p><p className="big">{q.villain}bb</p></div>
        </div>
        {band === null ? (
          <>
            <p className="q" style={{ textAlign: 'center' }}>SPR band?</p>
            <ActionBar enabled={!locked} actions={SPR_BANDS.map(([k, l], i) => ({ label: l.replace('SPR ', ''), key: String(i + 1), onPress: () => setBand(k) }))} />
          </>
        ) : (
          <>
            <p className="q" style={{ textAlign: 'center' }}>Top pair, good kicker: happy to get it all in?</p>
            <ActionBar enabled={!locked} actions={[
              { label: 'Yes', key: 'Y', alt: ['1'], onPress: () => submit([band, true]) },
              { label: 'No', key: 'N', alt: ['2'], onPress: () => submit([band, false]) },
            ]} />
          </>
        )}
      </>
    );
  },
};
export default game;
