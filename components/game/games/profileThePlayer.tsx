'use client';
import { pick, shuffle } from '@/lib/poker/cards';
import { PROFILES } from '@/content/spots';
import { ActionBar } from '../ActionBar';
import type { GameImpl } from '../types';

type Stat = [number, number];
const ARCH: Record<string, { vpip: Stat; pfr: Stat; tb: Stat; fcb: Stat; fix: string }> = {
  nit: { vpip: [9, 14], pfr: [7, 12], tb: [2, 4], fcb: [50, 62], fix: 'Steal their blinds wide; fold to their 3-bets and big bets' },
  station: { vpip: [38, 55], pfr: [4, 10], tb: [1, 3], fcb: [18, 32], fix: 'Value-bet thinner and bigger; stop bluffing them' },
  lag: { vpip: [30, 36], pfr: [25, 31], tb: [10, 14], fcb: [32, 42], fix: 'Call down lighter and slow-play more; let them bluff into you' },
  'fit-or-fold': { vpip: [22, 28], pfr: [16, 22], tb: [5, 8], fcb: [64, 76], fix: 'C-bet small with your whole range' },
  'light-3bettor': { vpip: [24, 29], pfr: [20, 25], tb: [12, 17], fcb: [40, 50], fix: 'Widen your 4-bet bluffs and call their 3-bets wider in position' },
  reg: { vpip: [22, 27], pfr: [18, 23], tb: [6, 9], fcb: [42, 50], fix: 'Play close to equilibrium; no big adjustment from these stats' },
};

interface Q { arch: string; vpip: number; pfr: number; tb: number; fcb: number; hands: number; options: string[]; spot: string }
const r = (rand: () => number, [a, b]: Stat) => Math.round(a + rand() * (b - a));

const game: GameImpl<Q> = {
  keys: [{ key: '1–4', label: 'Pick the adjustment' }],
  make({ rand, spot }) {
    const arch = spot?.split(':')[1] ?? pick(PROFILES.map((p) => p[0]), rand);
    const a = ARCH[arch];
    const others = shuffle(Object.keys(ARCH).filter((k) => k !== arch), rand).slice(0, 3).map((k) => ARCH[k].fix);
    return {
      arch, vpip: r(rand, a.vpip), pfr: r(rand, a.pfr), tb: r(rand, a.tb), fcb: r(rand, a.fcb), hands: 300 + Math.round(rand() * 1700),
      options: shuffle([a.fix, ...others], rand), spot: `profile-the-player:${arch}`,
    };
  },
  judge(q, a) {
    const label = PROFILES.find((p) => p[0] === q.arch)![1];
    return {
      spot: q.spot, hand: `${q.vpip}/${q.pfr}/${q.tb}/${q.fcb}`, action: String(a), ok: a === ARCH[q.arch].fix, evLost: null,
      summary: `${label}: ${ARCH[q.arch].fix.toLowerCase()}`,
    };
  },
  View({ q, submit, locked }) {
    return (
      <>
        <div className="box" style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
          <div className="box-h"><span>HUD</span><span className="meta">{q.hands} hands</span></div>
          <div className="hud" style={{ borderBottom: 0 }}>
            <div><b>{q.vpip}</b><span>VPIP</span></div>
            <div><b>{q.pfr}</b><span>PFR</span></div>
            <div><b>{q.tb}</b><span>3-bet</span></div>
            <div><b>{q.fcb}</b><span>Fold to c-bet</span></div>
          </div>
        </div>
        <p className="q" style={{ textAlign: 'center' }}>Best adjustment?</p>
        <div style={{ display: 'grid', gap: 8, maxWidth: 560, margin: '0 auto', width: '100%' }}>
          <ActionBar fixed={false} stack enabled={!locked} actions={q.options.map((o, i) => ({ label: o, key: String(i + 1), onPress: () => submit(o) }))} />
        </div>
      </>
    );
  },
};
export default game;
