'use client';
import { GAME_RULES } from '@/content/game-rules';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameMeta } from '@/content/curriculum';
import { gradeRound, MISTAKE_EV, pointsFor, type Grade } from '@/lib/scoring';
import type { Decision, Mode, Round } from '@/lib/progress/types';
import { uuid } from '@/lib/store/db';
import { rng } from '@/lib/poker/cards';
import { useProgress } from '../ProgressProvider';
import { useKeys } from './ActionBar';
import type { GameImpl, Verdict } from './types';

export interface Item {
  game: string;
  impl: GameImpl<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  q: unknown;
}

export interface Source {
  kind: 'sprint' | 'round';
  size: number;
  seconds?: number;
  /** returns null when there is nothing (more) to play */
  next: (index: number, rand: () => number) => Promise<Item | null>;
  /** scoring shown on the result screen */
  scoring: 'points' | 'grade' | 'pct' | 'mixed';
}

type Phase = 'intro' | 'play' | 'result';

interface Played {
  item: Item;
  answer: unknown;
  verdict: Verdict;
  ms: number;
}

export interface RoundSummary {
  score: number | null;
  grade: Grade | null;
  evLost: number | null;
  points: number;
}

function summarise(played: Played[], scoring: Source['scoring'], points: number): RoundSummary {
  const ev = played.map((p) => p.verdict.evLost).filter((x): x is number => x !== null);
  const pcts = played.map((p) => p.verdict.pct).filter((x): x is number => x !== undefined);
  const evTotal = ev.length ? ev.reduce((a, b) => a + b, 0) : null;
  if (scoring === 'points') return { score: points, grade: null, evLost: null, points };
  if (scoring === 'pct') return { score: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0, grade: null, evLost: null, points };
  if (scoring === 'grade') return { score: null, grade: gradeRound(ev), evLost: evTotal, points };
  return { score: points, grade: ev.length ? gradeRound(ev) : null, evLost: evTotal, points };
}

function FeedbackPanel({ verdict, onNext, last, item, answer }: { verdict: Verdict; onNext: () => void; last: boolean; item: Item; answer: unknown }) {
  const Custom = item.impl.Feedback;
  return (
    <div className="feedback sheet" role="region" aria-label="Feedback" aria-live="polite">
      <div className="h-row" style={{ margin: 0 }}>
        <b>{verdict.summary}</b>
        {verdict.evLost !== null ? <span className="mono">{verdict.evLost < 0.005 ? '0.00bb' : `−${verdict.evLost.toFixed(2)}bb`}</span> : null}
      </div>
      {Custom ? <Custom q={item.q} answer={answer} verdict={verdict} /> : null}
      {verdict.rows ? (
        <div style={{ display: 'grid', gap: 6 }}>
          {verdict.rows.map((r) => (
            <div key={r.label} className={`freq-row${r.chosen ? ' chosen' : ''}`}>
              <span>{r.label}</span>
              <span className="bar"><i style={{ width: `${Math.round(r.freq * 100)}%` }} /></span>
              <span className="mono" style={{ textAlign: 'right' }}>{Math.round(r.freq * 100)}%</span>
              <span className="mono" style={{ textAlign: 'right' }}>{r.evLoss === null ? '' : r.evLoss < 0.005 ? 'best' : `−${r.evLoss.toFixed(2)}`}</span>
            </div>
          ))}
        </div>
      ) : null}
      {verdict.why ? <p className="why" style={{ margin: 0 }}>{verdict.why}</p> : null}
      {verdict.footnote ? <p className="meta" style={{ margin: 0 }}>{verdict.footnote}</p> : null}
      <button type="button" className="btn primary next-btn" onClick={onNext} autoFocus>
        {last ? 'See result' : 'Next'} <kbd className="key">Space</kbd>
      </button>
    </div>
  );
}

export function GameFrame({ meta, source, mode, counts, title, extraIntro }: { meta: GameMeta; source: Source; mode: Mode; counts: boolean; title?: string; extraIntro?: React.ReactNode }) {
  const { recordRound, d } = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [item, setItem] = useState<Item | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [answer, setAnswer] = useState<unknown>(null);
  const [played, setPlayed] = useState<Played[]>([]);
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [remaining, setRemaining] = useState((source.seconds ?? 0) * 1000);
  const [paused, setPaused] = useState(false);
  const [countIn, setCountIn] = useState<number | null>(null);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [prevBest, setPrevBest] = useState<{ score: number | null; grade: string | null }>({ score: null, grade: null });
  const [empty, setEmpty] = useState(false);
  const rand = useRef(rng());
  const frameRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const roundId = useRef('');
  const playedRef = useRef<Played[]>([]);
  const pointsRef = useRef(0);
  const finished = useRef(false);
  const sprint = source.kind === 'sprint';

  const load = useCallback(async (i: number) => {
    const it = await source.next(i, rand.current);
    if (!it) return false;
    setItem(it);
    setVerdict(null);
    setAnswer(null);
    shownAt.current = performance.now();
    return true;
  }, [source]);

  const finish = useCallback(async () => {
    if (finished.current) return;
    finished.current = true;
    const ps = playedRef.current;
    const sum = summarise(ps, source.scoring, pointsRef.current);
    setSummary(sum);
    setPhase('result');
    if (!ps.length) return;
    const at = Date.now();
    const round: Round = { id: roundId.current, game: meta.id, mode, score: sum.score, grade: sum.grade, evLost: sum.evLost, n: ps.length, at };
    const decisions: Decision[] = ps.map((p, i) => ({
      id: uuid(), roundId: roundId.current, game: p.item.game, spot: p.verdict.spot, hand: p.verdict.hand, action: p.verdict.action,
      evLost: p.verdict.evLost === null ? null : Math.round(p.verdict.evLost * 1000) / 1000,
      correct: p.verdict.ok, ms: Math.round(p.ms), mode, at: at - (ps.length - i),
      detail: (p.verdict.evLost ?? 0) >= MISTAKE_EV || p.verdict.ok === false ? { q: p.item.impl.serialize ? p.item.impl.serialize(p.item.q) : p.item.q, answer: p.answer } : undefined,
    }));
    await recordRound(round, decisions);
  }, [meta.id, mode, recordRound, source.scoring]);

  const start = useCallback(async () => {
    const b = d.bests.get(meta.id);
    setPrevBest({ score: b?.bestScore ?? null, grade: b?.bestGrade ?? null });
    roundId.current = uuid();
    playedRef.current = [];
    pointsRef.current = 0;
    finished.current = false;
    setPlayed([]);
    setPoints(0);
    setStreak(0);
    setFlash(null);
    setSummary(null);
    setRemaining((source.seconds ?? 0) * 1000);
    setPaused(false);
    rand.current = rng();
    const ok = await load(0);
    if (!ok) {
      setEmpty(true);
      return;
    }
    setEmpty(false);
    setPhase('play');
    // on a phone, bring the whole game into view above the fixed action bar
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 759px)').matches) frameRef.current?.scrollIntoView({ block: 'start' });
    });
  }, [d.bests, load, meta.id, source.seconds]);

  const submit = useCallback((a: unknown) => {
    if (!item || verdict || phase !== 'play' || paused || countIn !== null) return;
    const v = item.impl.judge(item.q, a);
    const p: Played = { item, answer: a, verdict: v, ms: performance.now() - shownAt.current };
    playedRef.current = [...playedRef.current, p];
    setPlayed(playedRef.current);
    if (v.ok !== null) {
      const r = pointsFor(v.ok, streak);
      pointsRef.current += r.points;
      setPoints(pointsRef.current);
      setStreak(r.streak);
    }
    if (sprint) {
      setFlash({ ok: !!v.ok, text: v.summary });
      if (playedRef.current.length >= source.size) {
        finish();
        return;
      }
      load(playedRef.current.length).then((more) => { if (!more) finish(); });
    } else {
      setAnswer(a);
      setVerdict(v);
    }
  }, [countIn, finish, item, load, paused, phase, source.size, sprint, streak, verdict]);

  const next = useCallback(() => {
    if (!verdict) return;
    if (playedRef.current.length >= source.size) {
      finish();
      return;
    }
    load(playedRef.current.length).then((more) => { if (!more) finish(); });
  }, [finish, load, source.size, verdict]);

  // sprint clock with pause in the background and a 3-2-1 resume
  useEffect(() => {
    if (!sprint || phase !== 'play' || paused || countIn !== null) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      setRemaining((r) => {
        const nr = r - dt;
        if (nr <= 0) {
          clearInterval(t);
          setTimeout(finish, 0);
          return 0;
        }
        return nr;
      });
    }, 100);
    return () => clearInterval(t);
  }, [countIn, finish, paused, phase, sprint]);

  useEffect(() => {
    if (!sprint || phase !== 'play') return;
    const onVis = () => {
      if (document.visibilityState === 'hidden') setPaused(true);
      else setCountIn(3);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [phase, sprint]);

  useEffect(() => {
    if (countIn === null) return;
    if (countIn === 0) {
      setCountIn(null);
      setPaused(false);
      return;
    }
    const t = setTimeout(() => setCountIn((c) => (c === null ? null : c - 1)), 700);
    return () => clearTimeout(t);
  }, [countIn]);

  useKeys(
    phase === 'intro' || phase === 'result'
      ? { Enter: start }
      : verdict
        ? { ' ': next, Space: next, Enter: next }
        : {},
    true,
  );

  const name = title ?? meta.title;

  // ---------- intro ----------
  if (phase === 'intro') {
    return (
      <div className="frame">
        <div className="stage center">
          <h1>{name}</h1>
          <p style={{ maxWidth: 520 }}>{GAME_RULES[meta.id]}</p>
          {extraIntro}
          <p className="meta">
            {sprint ? `${source.seconds} seconds. 1 point per right answer, +1 for every 5 in a row.` : source.scoring === 'pct' ? `${source.size} decisions, no clock. Scored by ${meta.scoredBy.toLowerCase()}.` : `${source.size} decisions, no clock. Graded by total EV lost: A under 0.3bb, B under 0.7bb, C under 1.2bb.`}
          </p>
          {item === null && empty ? <p className="notice">Nothing to play here yet. {meta.needsSolutions ? 'This game needs solved spots for this filter.' : ''}</p> : null}
          <button type="button" className="btn primary" onClick={start} style={{ minWidth: 200 }}>
            Start <kbd className="key">Enter</kbd>
          </button>
          <p className="meta">{counts ? 'This round counts towards the gate.' : 'Practice round: feeds Progress and review, never the gate.'}</p>
        </div>
      </div>
    );
  }

  // ---------- result ----------
  if (phase === 'result' && summary) {
    const mistakes = played
      .filter((p) => (p.verdict.ok === false) || (p.verdict.evLost ?? 0) >= 0.05 || (p.verdict.pct !== undefined && p.verdict.pct < 90))
      .sort((a, b) => (b.verdict.evLost ?? 0) - (a.verdict.evLost ?? 0));
    const newBest =
      played.length > 0 &&
      (summary.score !== null && source.scoring !== 'grade' ? prevBest.score === null || summary.score > prevBest.score : summary.grade !== null && (prevBest.grade === null || summary.grade < prevBest.grade));
    return (
      <div className="frame">
        <div className="stage">
          <p className="meta">{name} · {mode === 'path' ? 'Learning path' : 'Practice'} round</p>
          <div className="result-head">
            <span className="result-score">
              {source.scoring === 'grade' ? summary.grade : source.scoring === 'pct' ? `${summary.score}%` : summary.score}
            </span>
            <span>
              {source.scoring === 'points' ? 'points' : source.scoring === 'pct' ? meta.scoredBy.toLowerCase() : source.scoring === 'mixed' ? `points${summary.grade ? ` · grade ${summary.grade}` : ''}` : 'grade'}
              {summary.evLost !== null ? <span className="meta"> · {summary.evLost.toFixed(2)}bb lost over {played.filter((p) => p.verdict.evLost !== null).length} decisions</span> : null}
              {sprint ? <span className="meta"> · {played.filter((p) => p.verdict.ok).length}/{played.length} right</span> : null}
            </span>
            {newBest ? <span className="tag inv">New best</span> : null}
          </div>
          {played.length === 0 ? <p className="meta">No decisions were made, so nothing was saved.</p> : null}
          {mistakes.length ? (
            <div className="mistakes">
              <h2 style={{ marginBottom: 8 }}>Mistakes</h2>
              <table className="t">
                <tbody>
                  {mistakes.slice(0, 12).map((p, i) => (
                    <tr key={i}>
                      <td>{p.verdict.hand}</td>
                      <td>{p.verdict.summary}</td>
                      <td className="num mono">{p.verdict.evLost !== null ? `−${p.verdict.evLost.toFixed(2)}bb` : p.verdict.pct !== undefined ? `${Math.round(p.verdict.pct)}%` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : played.length ? (
            <p>No mistakes worth listing. Clean round.</p>
          ) : null}
          <div className="btn-row">
            <button type="button" className="btn primary" onClick={start}>
              Play again <kbd className="key">Enter</kbd>
            </button>
            <Link href="/review/mistakes" className="btn">Review mistakes</Link>
            <Link href="/progress" className="btn">Progress</Link>
          </div>
        </div>
      </div>
    );
  }

  // ---------- play ----------
  const evSoFar = played.reduce((a, p) => a + (p.verdict.evLost ?? 0), 0);
  const View = item?.impl.View;
  const hudCells = sprint
    ? [
        { label: 'Points', value: String(points) },
        { label: 'Streak', value: String(streak) },
        { label: 'Time', value: `${Math.ceil(remaining / 1000)}s` },
        { label: 'Best', value: prevBest.score !== null ? String(prevBest.score) : '–', cls: 'best' },
      ]
    : source.scoring === 'pct'
      ? [
          { label: 'Decision', value: `${Math.min(played.length + 1, source.size)}/${source.size}` },
          { label: 'Average', value: played.length ? `${Math.round(played.reduce((a, p) => a + (p.verdict.pct ?? 0), 0) / played.length)}%` : '–' },
          { label: 'Best', value: prevBest.score !== null ? `${prevBest.score}%` : '–', cls: 'best' },
        ]
      : [
          { label: 'Decision', value: `${Math.min(played.length + (verdict ? 0 : 1), source.size)}/${source.size}` },
          { label: 'EV lost', value: `${evSoFar.toFixed(2)}bb` },
          { label: source.scoring === 'mixed' ? 'Points' : 'Grade so far', value: source.scoring === 'mixed' ? String(points) : played.length ? gradeRound(played.map((p) => p.verdict.evLost ?? 0)) : '–' },
          { label: 'Best', value: prevBest.grade ?? '–', cls: 'best' },
        ];
  return (
    <div className="frame" ref={frameRef} style={{ scrollMarginTop: 'calc(56px + env(safe-area-inset-top))' }}>
      <div className="hud" role="status">
        {hudCells.map((c) => (
          <div key={c.label} className={'cls' in c ? c.cls : undefined}>
            <b>{c.value}</b>
            <span>{c.label}</span>
          </div>
        ))}
      </div>
      {sprint ? (
        <div className="timer" aria-hidden="true">
          <i style={{ width: `${(100 * remaining) / ((source.seconds ?? 1) * 1000)}%` }} />
        </div>
      ) : null}
      <div className="stage">
        {countIn !== null || paused ? <div className="count-in" aria-live="assertive">{countIn ?? 'Paused'}</div> : null}
        {sprint ? (
          <div className="flash mono" aria-live="polite" style={{ textAlign: 'center' }}>
            {flash ? `${flash.ok ? '✓' : '✗'} ${flash.text}` : ' '}
          </div>
        ) : null}
        {item && View ? <View key={played.length} q={item.q} submit={submit} locked={!!verdict} verdict={verdict} answer={answer} /> : null}
      </div>
      {verdict && item ? <FeedbackPanel verdict={verdict} onNext={next} last={played.length >= source.size} item={item} answer={answer} /> : null}
    </div>
  );
}
