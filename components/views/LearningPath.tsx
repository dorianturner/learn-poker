'use client';
import Link from 'next/link';
import { GAMES, STAGES, gameById, gateGames, gameHref, noteById, noteHref, stageHref, targetText } from '@/content/curriculum';
import { spotsOfStage } from '@/content/spots';
import { gameBadge, nextStep, standing, type StageStatus } from '@/lib/progress/derive';
import { Icon } from '../Icon';
import { useProgress } from '../ProgressProvider';

const STATUS_LABEL: Record<StageStatus, string> = { passed: 'Passed', 'in-progress': 'In progress', open: 'Open' };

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
        {[...new Set((s.pages ?? []).map((p) => p.group).filter((g): g is string => !!g))].map((g) => (
          <div key={g}>
            <h4 style={{ marginTop: 'var(--s3)' }}>{g}</h4>
            <ul className="list">
              {(s.pages ?? []).filter((p) => p.group === g).map((p) => (
                <li key={p.id}>
                  <Link href={p.href} className="row" style={{ paddingLeft: 0 }}>
                    <Icon name="file-text" />
                    <span className="label">{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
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
          {(s.pages ?? []).filter((p) => !p.group).map((p) => (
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
          <p className="meta" style={{ margin: '4px 0 8px' }}>Hit every target to pass this stage.</p>
          <ul className="list">
            {gateGames(s).map((id) => {
              const g = gameById(id)!;
              const met = gate.met.includes(id);
              const st = standing(g, data.decisions);
              const now = st.n ? (g.target.kind === 'grade' ? st.grade : `${st.score}%`) : null;
              return (
                <li key={id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0', fontSize: 13 }}>
                  <span>{g.title}</span>
                  <span className="mono">{met ? '✓ ' : now ? `${now} · ` : ''}{targetText(g)}</span>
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

export function StageRows({ expandCurrent = true }: { expandCurrent?: boolean }) {
  const { d, ready } = useProgress();
  return (
    <div className="box">
      <ul className="list">
        {STAGES.map((s) => {
          const st = ready ? d.statuses.get(s.n)! : s.n === 1 ? 'in-progress' : 'open';
          const { m, total } = masteredOf(s.n, d);
          const isCurrent = st === 'in-progress';
          return (
            <li key={s.n}>
              <Link href={stageHref(s.n)} className="stage-row" style={isCurrent ? { background: 'var(--bg-muted)' } : undefined}>
                <span className="n">{s.n}</span>
                <span>
                  <b style={{ display: 'block' }}>{s.name}</b>
                  <span className="meta desk-only">{s.focus}</span>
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
                  <span className={`tag${st === 'in-progress' ? ' inv' : ''}`}>{STATUS_LABEL[st]}</span>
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
  const next = nextStep(d);
  return (
    <div className="page">
      <h1>{ready ? `Stage ${cur.n}: ${cur.name}` : 'Learning path'}</h1>
      <div className="next-step">
        <Link href={ready ? next.href : '/'} className="btn primary big">
          <span className="meta-inv">{next.kind === 'note' ? 'Read next' : next.kind === 'game' ? 'Play next' : 'Stage done · play hands'}</span>
          <span>{ready ? next.title : ' '}</span>
        </Link>
        <Link href="/play" className="btn big">What&apos;s the play?</Link>
      </div>
      <StageRows />
    </div>
  );
}

export function StageFolder({ n }: { n: number }) {
  const { d, ready } = useProgress();
  const s = STAGES.find((x) => x.n === n)!;
  const st = ready ? d.statuses.get(n)! : 'open';
  return (
    <div className="page narrow">
      <p className="meta">{s.n <= 6 ? `Stage ${s.n} of 6 · ` : ''}{STATUS_LABEL[st]}</p>
      <h1>{s.name}</h1>
      <p className="lede">{s.focus}</p>
      <div className="box"><StageBody n={n} /></div>
      {GAMES.filter((g) => g.stage === n).length ? (
        <p className="meta" style={{ marginTop: 16 }}>Spots in this stage: {spotsOfStage(n).length}. Mastered: {masteredOf(n, d).m}.</p>
      ) : null}
    </div>
  );
}
