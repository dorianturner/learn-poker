'use client';
import { GAME_RULES } from '@/content/game-rules';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { targetText, type GameMeta } from '@/content/curriculum';
import { meetsTarget, nextStep } from '@/lib/progress/derive';
import { CLEAN_EV, gradeRound, isCleanEv, MISTAKE_EV, pointsFor, type Grade } from '@/lib/scoring';
import type { Decision, Mode, Round } from '@/lib/progress/types';
import { uuid } from '@/lib/store/db';
import { rng } from '@/lib/poker/cards';
import { useProgress } from '../ProgressProvider';
import { useKeys } from './ActionBar';
import { SuitText } from './Cards';
import type { GameImpl, Verdict } from './types';

export interface Item {
  game: string;
  impl: GameImpl<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  q: unknown;
  /** a Mistake bank replay: the id of the saved mistake this question replays */
  replayOf?: string;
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

/** A play is good if it was right, or lost under CLEAN_EV against the solver (the same line the feedback uses). */
const isGood = (p: Played) => p.verdict.ok ?? (p.verdict.evLost !== null && isCleanEv(p.verdict.evLost));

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
        <b><SuitText text={verdict.summary} /></b>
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
      {verdict.why ? <p className="why" style={{ margin: 0 }}><SuitText text={verdict.why} /></p> : null}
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
      // a replay never saves a new mistake: it is linked to the one it replays, which a clean replay resolves
      ...(p.item.replayOf
        ? { replayOf: p.item.replayOf }
        : (p.verdict.evLost ?? 0) >= MISTAKE_EV || p.verdict.ok === false
          ? { detail: { q: p.item.impl.serialize ? p.item.impl.serialize(p.item.q) : p.item.q, answer: p.answer } }
          : {}),
    }));
    await recordRound(round, decisions);
  }, [meta.id, mode, recordRound, source.scoring]);

  const start = useCallback(async () => {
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
  }, [load, source.seconds]);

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
          <p className="goal">{counts ? `Goal: ${targetText(meta)}${sprint ? ` in ${source.seconds}s` : ''}` : sprint ? `${source.seconds} seconds` : `${source.size} hands`}</p>
          {item === null && empty ? <p className="notice">Nothing to play here yet. {meta.needsSolutions ? 'This game needs solved spots for this filter.' : ''}</p> : null}
          <button type="button" className="btn primary big" onClick={start}>
            Start <kbd className="key">Enter</kbd>
          </button>
        </div>
      </div>
    );
  }

  // ---------- result ----------
  if (phase === 'result' && summary) {
    const mistakes = played
      .filter((p) => (p.verdict.ok === false) || (p.verdict.evLost ?? 0) >= CLEAN_EV || (p.verdict.pct !== undefined && p.verdict.pct < 90))
      .sort((a, b) => (b.verdict.evLost ?? 0) - (a.verdict.evLost ?? 0));
    const good = played.filter(isGood).length;
    const met = counts && played.length > 0 && meetsTarget(meta, { score: summary.score, grade: summary.grade } as Round);
    const next = met ? nextStep(d, meta.id) : null;
    const big = source.scoring === 'grade' ? summary.grade : source.scoring === 'pct' ? `${summary.score}%` : source.scoring === 'mixed' ? `${good}/${played.length}` : summary.score;
    const unit = source.scoring === 'points' ? 'points' : source.scoring === 'mixed' ? 'good plays' : source.scoring === 'pct' ? 'accuracy' : 'grade';
    return (
      <div className="frame">
        <div className="stage">
          <div className="result-head">
            <span className="result-score">{big ?? '–'}</span>
            <span>{unit}</span>
          </div>
          {played.length === 0 ? <p className="meta">No decisions were made, so nothing was saved.</p> : null}
          {counts && played.length ? (
            <p className="goal">{met ? 'Target met ✓' : `Target: ${targetText(meta)}. Try again.`}</p>
          ) : null}
          <div className="result-actions">
            {next && next.id !== meta.id ? (
              <>
                <Link href={next.href} className="btn primary big">Next: {next.title}</Link>
                <button type="button" className="btn big" onClick={start}>Play again</button>
              </>
            ) : (
              <button type="button" className="btn primary big" onClick={start}>
                Play again <kbd className="key">Enter</kbd>
              </button>
            )}
          </div>
          {mistakes.length ? (
            <details className="mistakes">
              <summary>Your {Math.min(5, mistakes.length)} biggest mistake{mistakes.length === 1 ? '' : 's'}</summary>
              <table className="t">
                <tbody>
                  {mistakes.slice(0, 5).map((p, i) => (
                    <tr key={i}>
                      <td><SuitText text={p.verdict.hand} /></td>
                      <td><SuitText text={p.verdict.summary} /></td>
                      <td className="num mono">{p.verdict.evLost !== null ? `−${p.verdict.evLost.toFixed(2)}bb` : p.verdict.pct !== undefined ? `${Math.round(p.verdict.pct)}%` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : played.length ? (
            <p>No mistakes. Clean round.</p>
          ) : null}
        </div>
      </div>
    );
  }

  // ---------- play ----------
    const View = item?.impl.View;
  const hudCells = sprint
    ? [
        { label: 'Time', value: `${Math.ceil(remaining / 1000)}s` },
        { label: 'Points', value: String(points) },
      ]
    : [
        { label: 'Hand', value: `${Math.min(played.length + (verdict ? 0 : 1), source.size)}/${source.size}` },
        source.scoring === 'pct'
          ? { label: 'Average', value: played.length ? `${Math.round(played.reduce((a, p) => a + (p.verdict.pct ?? 0), 0) / played.length)}%` : '–' }
          : source.scoring === 'mixed'
            ? { label: 'Good plays', value: String(played.filter(isGood).length) }
            : { label: 'Grade so far', value: played.length ? gradeRound(played.map((p) => p.verdict.evLost ?? 0)) : '–' },
      ];
  return (
    <div className="frame" ref={frameRef} style={{ scrollMarginTop: 'calc(56px + env(safe-area-inset-top))' }}>
      <div className="hud" role="status">
        {hudCells.map((c) => (
          <div key={c.label}>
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
            {flash ? <SuitText text={`${flash.ok ? '✓' : '✗'} ${flash.text}`} /> : ' '}
          </div>
        ) : null}
        {item && View ? <View key={played.length} q={item.q} submit={submit} locked={!!verdict} verdict={verdict} answer={answer} /> : null}
      </div>
      {verdict && item ? <FeedbackPanel verdict={verdict} onNext={next} last={played.length >= source.size} item={item} answer={answer} /> : null}
    </div>
  );
}
