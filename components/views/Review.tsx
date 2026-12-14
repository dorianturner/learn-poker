'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { gameById, gameHref, type GameMeta } from '@/content/curriculum';
import { spotGame, spotLabel } from '@/content/spots';
import { MISTAKE_EV } from '@/lib/scoring';
import { useProgress } from '../ProgressProvider';
import { GameFrame, type Source } from '../game/GameFrame';
import { hasLoader, loadGame } from '../game/registry';
import { openMistakes } from '@/lib/progress/derive';
import { SuitText } from '../game/Cards';

export function LeaksView() {
  const { d } = useProgress();
  const ev = [...d.spots.values()].filter((s) => s.avgEvLost !== null).sort((a, b) => (b.avgEvLost ?? 0) - (a.avgEvLost ?? 0));
  const facts = [...d.spots.values()].filter((s) => s.accuracy !== null && s.accuracy < 0.95).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0));
  const max = Math.max(0.01, ...ev.map((s) => s.avgEvLost ?? 0));
  const drill = (spot: string) => `${gameHref(spotGame(spot))}?mode=practice&spot=${encodeURIComponent(spot)}`;
  return (
    <div className="page">
      <h1>Leaks</h1>
      <p className="lede">Spots sorted by average EV lost over your last 20 decisions in each. Drill opens the game filtered to that spot.</p>
      <table className="t">
        <thead><tr><th>Spot</th><th className="num">Hands</th><th>bb lost per decision</th><th className="num">Grade</th><th></th></tr></thead>
        <tbody>
          {ev.map((l) => (
            <tr key={l.spot}>
              <td>{spotLabel(l.spot)}</td>
              <td className="num mono">{l.n}</td>
              <td><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="bar" style={{ flex: 1, maxWidth: 200 }}><i style={{ width: `${(100 * (l.avgEvLost ?? 0)) / max}%` }} /></span><span className="mono">{(l.avgEvLost ?? 0).toFixed(2)}</span></span></td>
              <td className="num mono">{l.grade}</td>
              <td><Link className="btn small" href={drill(l.spot)}>Drill</Link></td>
            </tr>
          ))}
          {!ev.length ? <tr><td colSpan={5} className="meta">No EV-scored decisions yet.</td></tr> : null}
        </tbody>
      </table>
      <h2 style={{ marginTop: 32 }}>Facts below 95%</h2>
      <table className="t" style={{ marginTop: 12 }}>
        <thead><tr><th>Spot</th><th className="num">Answers</th><th className="num">Accuracy</th><th></th></tr></thead>
        <tbody>
          {facts.map((l) => (
            <tr key={l.spot}><td>{spotLabel(l.spot)}</td><td className="num mono">{l.n}</td><td className="num mono">{Math.round((l.accuracy ?? 0) * 100)}%</td><td><Link className="btn small" href={drill(l.spot)}>Drill</Link></td></tr>
          ))}
          {!facts.length ? <tr><td colSpan={4} className="meta">Nothing below 95% yet.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

const MISTAKE_META: GameMeta = { id: 'mistake-bank', title: 'Mistake bank', stage: 0, type: 'round', line: 'Replay your costliest saved mistakes.', target: { kind: 'grade', value: 'B' }, scoredBy: 'EV lost and points' };

export function MistakesView() {
  const { data, ready } = useProgress();
  const [playing, setPlaying] = useState(false);
  const saved = useMemo(
    () => openMistakes(data.decisions, (x) => hasLoader(x.game) && !!gameById(x.game) && ((x.evLost ?? 0) >= MISTAKE_EV || x.correct === false)),
    [data.decisions],
  );
  const replay = useMemo(() => [...saved].sort((a, b) => (b.evLost ?? 0.3) - (a.evLost ?? 0.3)).slice(0, 10), [saved]);
  const source: Source = useMemo(() => ({
    kind: 'round', size: replay.length, scoring: 'mixed',
    next: async (i) => {
      for (let k = i; k < replay.length; k++) {
        const dcs = replay[k];
        const impl = await loadGame(dcs.game);
        const det = dcs.detail as { q: unknown };
        const q = impl.restore ? await impl.restore(det.q) : det.q;
        if (q) return { game: dcs.game, impl, q, replayOf: dcs.id };
      }
      return null;
    },
  }), [replay]);
  if (!ready) return <div className="page"><h1>Mistake bank</h1></div>;
  return (
    <div className="page">
      <h1>Mistake bank</h1>
      <p className="lede">Every decision that lost 0.3bb or more, and every missed fact, is saved here with its table and answer. Replay the ten costliest as a round: a clean replay clears the mistake.</p>
      {playing && replay.length ? (
        <GameFrame meta={MISTAKE_META} source={source} mode="practice" counts={false} title="Mistake bank replay" />
      ) : (
        <div className="btn-row" style={{ marginBottom: 24 }}>
          <button type="button" className="btn primary" disabled={!replay.length} onClick={() => setPlaying(true)}>Replay as a round</button>
        </div>
      )}
      <table className="t" style={{ marginTop: 24 }}>
        <thead><tr><th>When</th><th>Game</th><th>Spot</th><th>Hand</th><th>You</th><th className="num">Lost</th></tr></thead>
        <tbody>
          {saved.slice(0, 100).map((m) => (
            <tr key={m.id}>
              <td className="meta">{new Date(m.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
              <td>{gameById(m.game)?.title ?? m.game}</td>
              <td>{spotLabel(m.spot)}</td>
              <td className="mono" style={{ fontSize: 13 }}><SuitText text={m.hand} /></td>
              <td>{m.action}</td>
              <td className="num mono">{m.evLost !== null ? `${m.evLost.toFixed(2)}bb` : '✗'}</td>
            </tr>
          ))}
          {!saved.length ? <tr><td colSpan={6} className="meta">No mistakes saved yet.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}
