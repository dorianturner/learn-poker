'use client';
import { GAME_RULES } from '@/content/game-rules';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { targetText, type GameMeta } from '@/content/curriculum';
import { nextStep, standing, WINDOW } from '@/lib/progress/derive';
import { CLEAN_EV, gradeRound, isCleanEv, MISTAKE_EV, type Grade } from '@/lib/scoring';
import { heuristicFor } from '@/content/heuristics';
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
  size: number;
  /** returns null when there is nothing (more) to play */
  next: (index: number, rand: () => number) => Promise<Item | null>;
  /** scoring shown on the result screen: % of good plays, a grade from EV lost, or a count of good plays */
  scoring: 'grade' | 'pct' | 'mixed';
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

function summarise(played: Played[], scoring: Source['scoring']): RoundSummary {
  const ev = played.map((p) => p.verdict.evLost).filter((x): x is number => x !== null);
  const evTotal = ev.length ? ev.reduce((a, b) => a + b, 0) : null;
  const good = played.filter(isGood).length;
  const pct = played.length ? Math.round((100 * good) / played.length) : 0;
  if (scoring === 'pct') return { score: pct, grade: null, evLost: null, points: good };
  if (scoring === 'grade') return { score: null, grade: gradeRound(ev), evLost: evTotal, points: good };
  return { score: good, grade: ev.length ? gradeRound(ev) : null, evLost: evTotal, points: good };
}

/** The rule of thumb for this kind of spot, shown after every answer, right or wrong. */
function RuleCard({ verdict }: { verdict: Verdict }) {
  const h = heuristicFor(verdict.spot, verdict.heuristic);
  if (!h && !verdict.stat) return null;
  return (
    <div className="rule-card">
      {h ? (
        <>
          <span className="rule-kicker">Rule of thumb · {h.title}</span>
          <b className="rule-line">{h.rule}</b>
          <p style={{ margin: 0 }}>{h.why}</p>
        </>
      ) : null}
      {verdict.stat ? <p className="meta" style={{ margin: 0 }}>{verdict.stat}</p> : null}
    </div>
  );
}

function FeedbackPanel({ verdict, onNext, last, item, answer }: { verdict: Verdict; onNext: () => void; last: boolean; item: Item; answer: unknown }) {
  const Custom = item.impl.Feedback;
  return (
    <div className="feedback sheet" role="region" aria-label="Feedback" aria-live="polite">
      <div className="h-row" style={{ margin: 0 }}>
        <b><SuitText text={verdict.summary} /></b>
        {verdict.evLost !== null ? <span className="mono">{verdict.evLost < 0.005 ? '0.00bb' : `−${verdict.evLost.toFixed(2)}bb`}</span> : null}
      </div>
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
      <RuleCard verdict={verdict} />
      {Custom ? <Custom q={item.q} answer={answer} verdict={verdict} /> : null}
      {verdict.footnote ? <p className="meta" style={{ margin: 0 }}>{verdict.footnote}</p> : null}
      <button type="button" className="btn primary next-btn" onClick={onNext} autoFocus>
        {last ? 'See result' : 'Next'} <kbd className="key">Space</kbd>
      </button>
    </div>
  );
}

export function GameFrame({ meta, source, mode, counts, title, extraIntro }: { meta: GameMeta; source: Source; mode: Mode; counts: boolean; title?: string; extraIntro?: React.ReactNode }) {
  const { recordRound, d, data } = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [item, setItem] = useState<Item | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [answer, setAnswer] = useState<unknown>(null);
  const [played, setPlayed] = useState<Played[]>([]);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [empty, setEmpty] = useState(false);
  const rand = useRef(rng());
  const frameRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const roundId = useRef('');
  const playedRef = useRef<Played[]>([]);
  const finished = useRef(false);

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
    const sum = summarise(ps, source.scoring);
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
    finished.current = false;
    setPlayed([]);
    setSummary(null);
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
  }, [load]);

  const submit = useCallback((a: unknown) => {
    if (!item || verdict || phase !== 'play') return;
    const v = item.impl.judge(item.q, a);
    const p: Played = { item, answer: a, verdict: v, ms: performance.now() - shownAt.current };
    playedRef.current = [...playedRef.current, p];
    setPlayed(playedRef.current);
    setAnswer(a);
    setVerdict(v);
  }, [item, phase, verdict]);

  const next = useCallback(() => {
    if (!verdict) return;
    if (playedRef.current.length >= source.size) {
      finish();
      return;
    }
    load(playedRef.current.length).then((more) => { if (!more) finish(); });
  }, [finish, load, source.size, verdict]);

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
          <p className="goal">{source.size} questions, with the reason and a rule of thumb after each.{counts ? ` Goal: ${targetText(meta)}.` : ''}</p>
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
    // the session is saved by now, so the standing includes it
    const st = counts ? standing(meta, data.decisions) : null;
    const met = !!st?.met;
    const next = met ? nextStep(d, meta.id) : null;
    const big = source.scoring === 'grade' ? summary.grade : `${good}/${played.length}`;
    const unit = source.scoring === 'grade' ? 'grade this session' : 'good plays';
    return (
      <div className="frame">
        <div className="stage">
          <div className="result-head">
            <span className="result-score">{big ?? '–'}</span>
            <span>{unit}</span>
          </div>
          {played.length === 0 ? <p className="meta">No decisions were made, so nothing was saved.</p> : null}
          {st && played.length ? (
            <div className="standing">
              <span className="meta">Your last {st.n} decision{st.n === 1 ? '' : 's'} in this game</span>
              <b className="mono">{meta.target.kind === 'grade' ? (st.grade ?? '–') : `${st.score ?? 0}%`}</b>
              <span className="meta">
                {met ? 'Target met ✓' : st.n < WINDOW ? `Target: ${targetText(meta)}. ${WINDOW - st.n} more to go.` : `Target: ${targetText(meta)}.`}
              </span>
            </div>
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
  const hudCells = [
    { label: 'Question', value: `${Math.min(played.length + (verdict ? 0 : 1), source.size)}/${source.size}` },
    source.scoring === 'grade'
      ? { label: 'Grade so far', value: played.length ? gradeRound(played.map((p) => p.verdict.evLost ?? 0)) : '–' }
      : { label: 'Good plays', value: `${played.filter(isGood).length}/${played.length}` },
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
      <div className="stage">
        {item && View ? <View key={played.length} q={item.q} submit={submit} locked={!!verdict} verdict={verdict} answer={answer} /> : null}
      </div>
      {verdict && item ? <FeedbackPanel verdict={verdict} onNext={next} last={played.length >= source.size} item={item} answer={answer} /> : null}
    </div>
  );
}
