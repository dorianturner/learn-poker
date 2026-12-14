'use client';
import Link from 'next/link';
import { useState } from 'react';
import { GAMES, STAGES, gameById, gameHref, targetText } from '@/content/curriculum';
import { spotGame, spotLabel, spotsOfStage } from '@/content/spots';
import { weeklyEv } from '@/lib/progress/stats';
import { AccountPanel, GuestBanner } from '../Account';
import { useProgress } from '../ProgressProvider';

export function EvChart({ weeks }: { weeks: { label: string; ev: number | null; n: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(0.1, ...weeks.map((w) => w.ev ?? 0));
  return (
    <figure style={{ margin: 0 }}>
      <div className="vbars" role="img" aria-label="EV lost per decision, last 8 weeks">
        {weeks.map((w, i) => (
          <div key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} tabIndex={0} style={{ position: 'relative', cursor: 'default' }} aria-label={`Week of ${w.label}: ${w.ev === null ? 'no decisions' : `${w.ev.toFixed(2)}bb per decision over ${w.n}`}`}>
            {hover === i ? (
              <span className="speech mono" style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: 4 }}>
                {w.ev === null ? 'No decisions' : `${w.ev.toFixed(2)}bb · ${w.n}`}
              </span>
            ) : null}
            <i className={w.ev === null ? 'empty' : ''} style={{ height: w.ev === null ? 2 : `${Math.max(2, (100 * w.ev) / max)}%` }} />
          </div>
        ))}
      </div>
      <div className="vlabels">{weeks.map((w, i) => <span key={i}>{w.label}</span>)}</div>
      <figcaption className="meta" style={{ marginTop: 4 }}>bb lost per EV-scored decision, by week starting. Lower is better. Max {max.toFixed(2)}bb.</figcaption>
    </figure>
  );
}

export function ProgressView() {
  const { d, data, ready, overrideGate } = useProgress();
  const ev = data.decisions.filter((x) => x.evLost !== null);
  const evPer = ev.length ? ev.reduce((a, x) => a + (x.evLost ?? 0), 0) / ev.length : null;
  const leaks = [...d.spots.values()].filter((s) => s.avgEvLost !== null).sort((a, b) => (b.avgEvLost ?? 0) - (a.avgEvLost ?? 0));
  const costliest = leaks[0];
  const mastered = [...d.spots.values()].filter((s) => s.mastered).length;
  const rounds = [...data.rounds].sort((a, b) => b.at - a.at);
  const weeks = weeklyEv(data);
  const leakMax = Math.max(0.01, ...leaks.slice(0, 10).map((l) => l.avgEvLost ?? 0));

  return (
    <div className="page">
      <GuestBanner />
      <h1>
        {!ready ? 'Progress' : costliest && (costliest.avgEvLost ?? 0) > 0.02
          ? `Your costliest spot is ${spotLabel(costliest.spot)}: ${(costliest.avgEvLost ?? 0).toFixed(2)}bb a decision`
          : data.decisions.length ? 'No costly leaks yet: keep drilling' : 'No decisions yet'}
      </h1>
      <p className="lede">Progress is tracked per spot. A spot’s grade is its rolling EV lost (last 20) or accuracy (last 30); the review queue keeps sending you back to the worst ones.</p>

      <div className="box hud" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 32 }}>
        <div><b>{data.decisions.length}</b><span>Decisions</span></div>
        <div><b>{evPer !== null ? evPer.toFixed(2) : '–'}</b><span>bb lost per decision</span></div>
        <div><b>{data.rounds.length}</b><span>Rounds</span></div>
        <div><b>{mastered}</b><span>Spots mastered</span></div>
      </div>

      <h2>EV lost, last 8 weeks</h2>
      <div style={{ margin: '12px 0 32px', maxWidth: 720 }}><EvChart weeks={weeks} /></div>

      <h2>Mastery by stage</h2>
      <table className="t" style={{ margin: '12px 0 32px' }}>
        <thead><tr><th>Stage</th><th>Mastered spots</th><th className="num">Spots</th><th>Gate</th><th>Override</th></tr></thead>
        <tbody>
          {STAGES.filter((s) => s.games.length).map((s) => {
            const sp = spotsOfStage(s.n);
            const m = sp.filter((x) => d.spots.get(x.id)?.mastered).length;
            const g = d.gates.find((x) => x.gate === s.n);
            return (
              <tr key={s.n}>
                <td>{s.n} {s.name}</td>
                <td><span className="bar" style={{ display: 'block', maxWidth: 200 }}><i style={{ width: `${(100 * m) / sp.length}%` }} /></span></td>
                <td className="num mono">{m}/{sp.length}</td>
                <td>{g ? (g.passed ? (g.overridden ? 'Passed (override)' : 'Passed') : `${g.met.length}/${g.total} games at target`) : '–'}</td>
                <td>
                  {g ? (
                    <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', minHeight: 44 }}>
                      <input type="checkbox" checked={g.overridden || (g.passed && g.met.length < g.total)} disabled={g.met.length === g.total} onChange={(e) => overrideGate(g.gate, e.target.checked)} />
                      <span className="meta">Mark passed</span>
                    </label>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="h-row"><h2>Leaks</h2><Link href="/review/leaks" className="meta">All leaks</Link></div>
      {leaks.length ? (
        <table className="t" style={{ marginBottom: 32 }}>
          <thead><tr><th>Spot</th><th className="num">Hands</th><th>bb lost per decision</th><th></th></tr></thead>
          <tbody>
            {leaks.slice(0, 6).map((l) => (
              <tr key={l.spot}>
                <td>{spotLabel(l.spot)} <span className="meta mono">{l.grade}</span></td>
                <td className="num mono">{l.n}</td>
                <td><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="bar" style={{ flex: 1, maxWidth: 160 }}><i style={{ width: `${(100 * (l.avgEvLost ?? 0)) / leakMax}%` }} /></span><span className="mono">{(l.avgEvLost ?? 0).toFixed(2)}</span></span></td>
                <td><Link className="btn small" href={`${gameHref(spotGame(l.spot))}?mode=practice&spot=${encodeURIComponent(l.spot)}`}>Drill</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="meta" style={{ marginBottom: 32 }}>Play any round game to see where you lose EV.</p>}

      <h2>Score trend by game</h2>
      <table className="t" style={{ margin: '12px 0 32px' }}>
        <thead><tr><th>Game</th><th>Last 10 rounds</th><th className="num">Best</th><th>Gate target</th></tr></thead>
        <tbody>
          {GAMES.filter((g) => g.stage > 0 && d.bests.has(g.id)).map((g) => {
            const b = d.bests.get(g.id)!;
            const vals = b.trend.filter((x): x is number => x !== null);
            const mx = Math.max(0.01, ...vals);
            return (
              <tr key={g.id}>
                <td><Link href={gameHref(g.id)}>{g.title}</Link></td>
                <td><span className="spark" aria-label={`Last ${vals.length}: ${vals.map((v) => v.toFixed(g.target.kind === 'grade' ? 2 : 0)).join(', ')}`}>{vals.map((v, i) => <i key={i} title={v.toFixed(2)} style={{ height: `${Math.max(2, (100 * v) / mx)}%` }} />)}</span>{g.target.kind === 'grade' ? <span className="meta"> bb lost</span> : null}</td>
                <td className="num mono">{g.target.kind === 'grade' ? b.bestGrade : b.bestScore}</td>
                <td className="meta">{targetText(g)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Recent rounds</h2>
      <table className="t" style={{ margin: '12px 0 32px' }}>
        <thead><tr><th>When</th><th>Game</th><th>Mode</th><th className="num">Result</th></tr></thead>
        <tbody>
          {rounds.slice(0, 12).map((r) => (
            <tr key={r.id}>
              <td className="meta">{new Date(r.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
              <td>{gameById(r.game)?.title ?? r.game}</td>
              <td><span className={`tag${r.mode === 'path' ? ' inv' : ''}`}>{r.mode === 'path' ? 'Path' : 'Practice'}</span></td>
              <td className="num mono">{[r.score !== null ? (gameById(r.game)?.target.kind === 'pct' ? `${r.score}%` : `${r.score} pts`) : null, r.grade, r.evLost !== null ? `${r.evLost.toFixed(2)}bb` : null].filter(Boolean).join(' · ')}</td>
            </tr>
          ))}
          {!rounds.length ? <tr><td colSpan={4} className="meta">No rounds yet.</td></tr> : null}
        </tbody>
      </table>
      <AccountPanel phoneOnly />
    </div>
  );
}
