'use client';
import Link from 'next/link';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { gameById } from '@/content/curriculum';
import { spotLabel } from '@/content/spots';
import { parseFile } from '@/lib/hh/parse';
import { scoreHand, type ReviewedHand } from '@/lib/hh/score';
import type { Decision, SessionLog } from '@/lib/progress/types';
import { getKv, setKv, uuid } from '@/lib/store/db';
import { MISTAKE_EV } from '@/lib/scoring';
import { useProgress } from '../ProgressProvider';

const KV = 'reviewedHands';
const SD_BB100 = 90; // typical 6-max NL standard deviation, bb per 100 hands

export function winRateCI(hands: number, resultBb: number) {
  if (hands <= 0) return null;
  const wr = (100 * resultBb) / hands;
  const half = (1.96 * SD_BB100) / Math.sqrt(hands / 100);
  return { wr, lo: wr - half, hi: wr + half, half };
}

function evOf(h: ReviewedHand) {
  return h.decisions.reduce((a, d) => a + (d.evLost ?? 0), 0);
}

export function ImportView() {
  const { addDecisions } = useProgress();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ hands: number; skipped: number; scored: number; mistakes: number; netBb: number; date: string } | null>(null);
  const [err, setErr] = useState('');

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr('');
    try {
      let hands = 0, skipped = 0, scored = 0, mistakes = 0, netBb = 0, date = '';
      const reviewed: ReviewedHand[] = (await getKv<ReviewedHand[]>(KV)) ?? [];
      const decisions: Decision[] = [];
      for (const f of Array.from(files)) {
        const parsed = parseFile(await f.text());
        hands += parsed.hands.length;
        skipped += parsed.skipped;
        for (const h of parsed.hands) {
          const r = await scoreHand(h);
          netBb += r.netBb;
          date = date || r.date;
          const idx = reviewed.findIndex((x) => x.id === r.id);
          if (idx >= 0) reviewed[idx] = r;
          else reviewed.push(r);
          r.decisions.forEach((d, i) => {
            scored++;
            if ((d.evLost ?? 0) >= MISTAKE_EV || d.correct === false) mistakes++;
            decisions.push({
              id: `hh-${r.id}-${i}`, roundId: `hh-${r.id}`, game: d.game, spot: d.spot, hand: `${r.cards.join('')} ${r.heroSeat}${r.board.length ? ` on ${r.board.join('')}` : ''}`,
              action: d.action, evLost: d.evLost === null ? null : Math.round(d.evLost * 1000) / 1000, correct: d.correct, ms: 0, mode: 'practice',
              at: Date.parse(r.date) || Date.now(), detail: d.detail,
            });
          });
        }
      }
      await setKv(KV, reviewed.slice(-5000));
      await addDecisions(decisions);
      setResult({ hands, skipped, scored, mistakes, netBb, date });
    } catch (e) {
      setErr(`Could not read that file: ${e instanceof Error ? e.message : e}`);
    }
    setBusy(false);
  };

  return (
    <div className="page narrow">
      <h1>Hand history import</h1>
      <p className="lede">Import your hand histories after a session ends. Each hero decision is matched to its nearest chart or solved spot and scored; decisions that lost 0.3bb or more go to the Mistake bank and the review queue.</p>
      <div className="notice"><b>After the session only.</b> Do not import or study while you are playing: real-time assistance is banned on every major site. Files are read on this device; only the scored decisions sync to your account.</div>
      <label className="btn primary" style={{ cursor: 'pointer' }}>
        {busy ? 'Reading…' : 'Choose .txt hand histories'}
        <input type="file" accept=".txt,text/plain" multiple hidden onChange={(e) => onFiles(e.target.files)} disabled={busy} />
      </label>
      <p className="meta" style={{ marginTop: 12 }}>Supported: PokerStars and GGPoker No-Limit Hold&apos;em cash exports. Tournaments are skipped.</p>
      {err ? <p className="notice">{err}</p> : null}
      {result ? (
        <div className="box" style={{ marginTop: 24 }}>
          <div className="box-h">Imported</div>
          <div className="box-b">
            <p>{result.hands} hands read{result.skipped ? `, ${result.skipped} skipped` : ''}. {result.scored} decisions scored, {result.mistakes} saved as mistakes. Net result {result.netBb >= 0 ? '+' : ''}{result.netBb.toFixed(1)}bb.</p>
            <div className="btn-row">
              <Link className="btn primary" href="/real/review">Review hands</Link>
              <Link className="btn" href={`/real/sessions?hands=${result.hands}&bb=${result.netBb.toFixed(1)}&date=${result.date}`}>Log this session</Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function HandReviewView() {
  const [hands, setHands] = useState<ReviewedHand[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    getKv<ReviewedHand[]>(KV).then((h) => setHands(h ?? []));
  }, []);
  const sorted = useMemo(() => [...(hands ?? [])].sort((a, b) => evOf(b) - evOf(a) || (b.decisions.some((d) => d.correct === false) ? 1 : 0) - (a.decisions.some((d) => d.correct === false) ? 1 : 0)), [hands]);
  if (hands === null) return <div className="page"><h1>Hand review</h1></div>;
  return (
    <div className="page">
      <h1>Hand review</h1>
      <p className="lede">Imported hands, costliest first. Each decision is scored against its nearest chart or solved spot; matches are approximate and say what they were matched to.</p>
      {!hands.length ? <p>No hands yet. <Link href="/real/import">Import a hand history</Link>.</p> : null}
      <table className="t">
        <thead><tr><th>Hand</th><th>Seat</th><th>Cards</th><th>Board</th><th className="num">Net</th><th className="num">EV lost</th></tr></thead>
        <tbody>
          {sorted.slice(0, 300).map((h) => (
            <Fragment key={h.id}>
              <tr onClick={() => setOpen(open === h.id ? null : h.id)} style={{ cursor: 'pointer' }} aria-expanded={open === h.id}>
                <td className="meta mono">{h.date} #{h.id.slice(-6)}</td>
                <td>{h.heroSeat}</td>
                <td className="mono">{h.cards.join(' ')}</td>
                <td className="mono">{h.board.join(' ') || '–'}</td>
                <td className="num mono">{h.netBb >= 0 ? '+' : ''}{h.netBb.toFixed(1)}</td>
                <td className="num mono">{evOf(h) ? evOf(h).toFixed(2) : h.decisions.some((d) => d.correct === false) ? '✗' : '–'}</td>
              </tr>
              {open === h.id ? (
                <tr key={`${h.id}-d`}>
                  <td colSpan={6} style={{ background: 'var(--bg-muted)' }}>
                    <ul className="list">
                      {h.decisions.map((d, i) => (
                        <li key={i} style={{ padding: '6px 0' }}>
                          <b>{d.text}</b> → {gameById(d.game)?.title}, {spotLabel(d.spot)}: {d.evLost !== null ? `${d.evLost.toFixed(2)}bb lost` : d.correct ? 'right' : 'wrong'}
                          <div className="meta">{d.note}</div>
                        </li>
                      ))}
                      {h.unmatched.map((u, i) => <li key={`u${i}`} className="meta" style={{ padding: '6px 0' }}>{u}</li>)}
                    </ul>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SessionLogView() {
  const { data, addSession } = useProgress();
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), hands: '', bb: '', tilt: 3, note: '' });
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get('hands')) setForm((f) => ({ ...f, hands: p.get('hands') ?? '', bb: p.get('bb') ?? '', date: p.get('date') || f.date }));
  }, []);
  const sessions = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date));
  const totalHands = sessions.reduce((a, s) => a + s.hands, 0);
  const totalBb = sessions.reduce((a, s) => a + s.resultBb, 0);
  const ci = winRateCI(totalHands, totalBb);
  const save = async () => {
    const hands = parseInt(form.hands, 10), bb = parseFloat(form.bb);
    if (!(hands > 0) || Number.isNaN(bb)) return;
    const s: SessionLog = { id: uuid(), date: form.date, hands, resultBb: bb, tilt: form.tilt, note: form.note || undefined, at: Date.now() };
    await addSession(s);
    setForm((f) => ({ ...f, hands: '', bb: '', note: '' }));
  };
  const calm = sessions.filter((s) => s.tilt <= 2), tilted = sessions.filter((s) => s.tilt >= 4);
  const rate = (ss: SessionLog[]) => {
    const h = ss.reduce((a, s) => a + s.hands, 0);
    return h ? (100 * ss.reduce((a, s) => a + s.resultBb, 0)) / h : null;
  };
  return (
    <div className="page">
      <h1>Session log</h1>
      <p className="lede">Hands played, result in big blinds and a tilt rating for every session. Win rates are always shown with a 95% confidence interval: a few thousand hands say very little.</p>
      <div className="box" style={{ marginBottom: 24 }}>
        <div className="box-h">Log a session</div>
        <div className="box-b" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, alignItems: 'end' }}>
          <label className="meta">Date<input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label className="meta">Hands<input className="input mono" inputMode="numeric" value={form.hands} onChange={(e) => setForm({ ...form, hands: e.target.value.replace(/[^0-9]/g, '') })} /></label>
          <label className="meta">Result (bb)<input className="input mono" inputMode="decimal" value={form.bb} onChange={(e) => setForm({ ...form, bb: e.target.value.replace(/[^0-9.-]/g, '') })} /></label>
          <div className="meta">Tilt (1 calm, 5 on tilt)
            <div className="toggle" role="radiogroup" aria-label="Tilt rating" style={{ display: 'flex' }}>
              {[1, 2, 3, 4, 5].map((t) => <button key={t} type="button" role="radio" aria-checked={form.tilt === t} className={form.tilt === t ? 'on' : ''} style={{ flex: 1, minHeight: 44 }} onClick={() => setForm({ ...form, tilt: t })}>{t}</button>)}
            </div>
          </div>
          <label className="meta" style={{ gridColumn: '1 / -1' }}>Note<input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Triggers, stop-loss, anything worth remembering" /></label>
          <button type="button" className="btn primary" onClick={save}>Save session</button>
        </div>
      </div>
      <div className="box hud" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
        <div><b>{totalHands.toLocaleString('en-GB')}</b><span>Hands</span></div>
        <div><b>{totalBb >= 0 ? '+' : ''}{totalBb.toFixed(1)}</b><span>bb won</span></div>
        <div><b>{ci ? `${ci.wr.toFixed(1)} ± ${ci.half.toFixed(1)}` : '–'}</b><span>bb/100, 95% CI</span></div>
        <div><b>{sessions.length}</b><span>Sessions</span></div>
      </div>
      {ci ? <p className="meta">95% interval: {ci.lo.toFixed(1)} to {ci.hi.toFixed(1)} bb/100, assuming a standard deviation of {SD_BB100}bb/100 (typical for 6-max). {ci.lo > 0 ? 'The whole interval is above zero.' : 'The interval includes zero: not enough hands to tell whether you win.'}</p> : null}
      {calm.length && tilted.length ? <p className="meta">Calm sessions (tilt 1–2): {rate(calm)!.toFixed(1)} bb/100 over {calm.reduce((a, s) => a + s.hands, 0)} hands. Tilted sessions (4–5): {rate(tilted)!.toFixed(1)} bb/100 over {tilted.reduce((a, s) => a + s.hands, 0)} hands. Both are noisy.</p> : null}
      <table className="t" style={{ marginTop: 16 }}>
        <thead><tr><th>Date</th><th className="num">Hands</th><th className="num">Result (bb)</th><th className="num">bb/100</th><th className="num">Tilt</th><th>Note</th></tr></thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id}><td className="mono">{s.date}</td><td className="num mono">{s.hands}</td><td className="num mono">{s.resultBb >= 0 ? '+' : ''}{s.resultBb.toFixed(1)}</td><td className="num mono">{((100 * s.resultBb) / s.hands).toFixed(1)}</td><td className="num mono">{s.tilt}</td><td className="meta">{s.note}</td></tr>
          ))}
          {!sessions.length ? <tr><td colSpan={6} className="meta">No sessions logged yet.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}
