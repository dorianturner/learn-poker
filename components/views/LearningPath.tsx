'use client';
import Link from 'next/link';
import { GAMES, STAGES, gameById, gameHref, noteById, noteHref, stageHref, targetText } from '@/content/curriculum';
import { spotLabel, spotsOfStage } from '@/content/spots';
import { gameBadge, meetsTarget, type StageStatus } from '@/lib/progress/derive';
import { weekStats } from '@/lib/progress/stats';
import { Icon } from '../Icon';
import { useProgress } from '../ProgressProvider';

const STATUS_LABEL: Record<StageStatus, string> = { passed: 'Passed', 'in-progress': 'In progress', open: 'Open', locked: 'Locked' };

export function StageBody({ n }: { n: number }) {
  const { d, data } = useProgress();
  const s = STAGES.find((x) => x.n === n)!;
  const firstUnread = s.notes.find((id) => !d.notesRead.has(id));
  const gate = d.gates.find((g) => g.gate === n);
  return (
    <div className="stage-open">
      <div>
        <h4>Read</h4>
        <ul className="list">
          {s.notes.map((id) => (
            <li key={id}>
              <Link href={noteHref(id)} className="row" style={{ paddingLeft: 0 }}>
                <Icon name="file-text" />
                <span className="label">{noteById(id)!.title}</span>
                <span className="badge">{d.notesRead.has(id) ? '✓' : id === firstUnread ? 'Up next' : ''}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4>{s.games.length ? 'Play' : 'Pages'}</h4>
        <ul className="list">
          {s.games.map((id) => {
            const g = gameById(id)!;
            return (
              <li key={id}>
                <Link href={gameHref(id)} className="row" style={{ paddingLeft: 0 }}>
                  <Icon name="file-code" />
                  <span className="label">{g.title}</span>
                  <span className="badge">{gameBadge(g, d.bests.get(id))}</span>
                </Link>
              </li>
            );
          })}
          {(s.pages ?? []).map((p) => (
            <li key={p.id}>
              <Link href={p.href} className="row" style={{ paddingLeft: 0 }}>
                <Icon name="file-text" />
                <span className="label">{p.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {gate ? (
        <div className="gate">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <b>Gate {gate.gate}{gate.passed ? (gate.overridden ? ': passed by override' : ': passed') : ''}</b>
            <span className="mono">{gate.met.length}/{gate.total}</span>
          </div>
          <p className="meta" style={{ margin: '4px 0 8px' }}>
            Reach the target in every game of this stage, playing in Learning path mode. Practice rounds never count.
          </p>
          <ul className="list">
            {s.games.map((id) => {
              const g = gameById(id)!;
              const met = gate.met.includes(id);
              const best = data.rounds.filter((r) => r.game === id && r.mode === 'path').some((r) => meetsTarget(g, r));
              return (
                <li key={id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 13 }}>
                  <span>{g.title}</span>
                  <span className="mono">{met || best ? '✓ ' : ''}{targetText(g)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function masteredOf(n: number, d: ReturnType<typeof useProgress>['d']) {
  const spots = spotsOfStage(n);
  const m = spots.filter((s) => d.spots.get(s.id)?.mastered).length;
  return { m, total: spots.length };
}

export function TodayCard() {
  const { d, ready } = useProgress();
  const due = d.due.slice(0, 5);
  return (
    <section className="box" aria-label="Today">
      <div className="box-h">
        <span>Today</span>
        <span className="mono">{ready ? `${d.due.length} due` : ''}</span>
      </div>
      <div className="box-b">
        {due.length ? (
          <ul className="list" style={{ marginBottom: 12 }}>
            {due.map((s) => (
              <li key={s.spot} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', fontSize: 13 }}>
                <span>{spotLabel(s.spot)}</span>
                <span className="mono">{s.grade}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta">Nothing due yet. Play any game and its spots join the review queue.</p>
        )}
        <Link href="/today" className="btn primary" style={{ width: '100%' }}>
          Start <kbd className="key">↵</kbd>
        </Link>
      </div>
    </section>
  );
}

function WeekCard() {
  const { data, ready } = useProgress();
  const w = weekStats(data);
  return (
    <section className="box" aria-label="This week">
      <div className="box-h">This week</div>
      <div className="stat-grid">
        <div className="stat"><b>{ready ? w.decisions : '–'}</b><span>Decisions</span></div>
        <div className="stat"><b>{w.evPerDecision !== null ? w.evPerDecision.toFixed(2) : '–'}</b><span>bb lost per decision</span></div>
        <div className="stat"><b>{ready ? w.streak : '–'}</b><span>Day streak</span></div>
        <div className="stat"><b>{ready ? w.notesRead : '–'}</b><span>Notes read</span></div>
      </div>
    </section>
  );
}

export function StageRows({ expandCurrent = true }: { expandCurrent?: boolean }) {
  const { d, ready } = useProgress();
  return (
    <div className="box">
      <ul className="list">
        {STAGES.map((s) => {
          const st = ready ? d.statuses.get(s.n)! : s.n === 1 ? 'in-progress' : 'locked';
          const { m, total } = masteredOf(s.n, d);
          const isCurrent = st === 'in-progress' || (s.n === 7 && false);
          return (
            <li key={s.n}>
              <Link href={stageHref(s.n)} className={`stage-row${st === 'locked' ? ' locked' : ''}`} style={isCurrent ? { background: 'var(--bg-muted)' } : undefined}>
                <span className="n">{s.n}</span>
                <span>
                  <b style={{ display: 'block' }}>{s.name}</b>
                  <span className="meta">{s.focus}</span>
                </span>
                <span className="bar-col" title={`${m} of ${total} spots mastered`}>
                  {total ? (
                    <>
                      <span className="bar" style={{ display: 'block' }}><i style={{ width: `${(100 * m) / total}%` }} /></span>
                      <span className="meta mono">{m}/{total} spots</span>
                    </>
                  ) : null}
                </span>
                <span className="status">
                  <span className={`tag${st === 'locked' ? ' dashed' : st === 'in-progress' ? ' inv' : ''}`}>{STATUS_LABEL[st]}</span>
                </span>
              </Link>
              {expandCurrent && isCurrent ? <StageBody n={s.n} /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function LearningPath() {
  const { d, ready } = useProgress();
  const cur = STAGES.find((s) => s.n === d.current)!;
  return (
    <div className="page">
      <h1>{ready ? `Stage ${cur.n}: ${cur.name}` : 'Learning path'}</h1>
      <p className="lede">
        Seven stages in order. Read a short note, play its game, and the platform keeps sending you back to the spots where you lose the most. Each stage unlocks when you meet a measured gate.
      </p>
      <div className="btn-row" style={{ marginBottom: 32 }}>
        <Link href="/today" className="btn primary">Start today&apos;s 10</Link>
        <Link href="/practice" className="btn">Free practice</Link>
      </div>
      <div className="lp-grid">
        <div>
          <StageRows />
        </div>
        <aside className="rail" aria-label="Today and this week">
          <TodayCard />
          <WeekCard />
          <p style={{ marginTop: 16 }}>
            <Link href="/practice" className="row" style={{ paddingLeft: 0 }}>
              <span className="label">Just want to play? Practice any game</span>
              <Icon name="arrow-up-right" />
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}

export function StageFolder({ n }: { n: number }) {
  const { d, ready } = useProgress();
  const s = STAGES.find((x) => x.n === n)!;
  const st = ready ? d.statuses.get(n)! : 'open';
  return (
    <div className="page narrow">
      {st === 'locked' ? (
        <div className="notice">
          <b>Locked.</b> {s.unlockedBy?.text} The notes stay readable, and every game can be played from Practice.
        </div>
      ) : null}
      <p className="meta">Stage {s.n} of 7 · {STATUS_LABEL[st]}</p>
      <h1>{s.name}</h1>
      <p className="lede">{s.focus}</p>
      <div className="box"><StageBody n={n} /></div>
      {GAMES.filter((g) => g.stage === n).length ? (
        <p className="meta" style={{ marginTop: 16 }}>Spots in this stage: {spotsOfStage(n).length}. Mastered: {masteredOf(n, d).m}.</p>
      ) : null}
    </div>
  );
}
