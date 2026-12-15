'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { RangeChart, ChartLegend } from '@/components/RangeChart';
import { ACTION_NAME, explain, loadPreflopData, type PreflopData } from '@/lib/explain/preflop';
import { PREFLOP_META } from '@/lib/poker/preflop';
import { GROUPS, GROUP_LABEL, SEAT_KEYS, SEAT_LABEL, actionShares, reachOf, seatSlug, situationById, situationsFor, type SeatKey, type Situation } from '@/lib/poker/situations';
import { ALL_CLASSES, type HandClass } from '@/lib/poker/range';
import { SEAT_IDEAS, seatGameId } from '@/content/preflop-seats';
import { fillFigures } from '@/lib/content/figures';
import { gameHref } from '@/content/curriculum';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const pct1 = (x: number) => `${(x * 100).toFixed(1)}%`;

/** "3-bet 9% · Call 0%" for a spot: the share of each non-fold action among the hands that get here. */
function spotNumbers(s: Situation) {
  const sh = actionShares(s.id, reachOf(s));
  if (s.group === 'open' && s.table === '6max') return `Open ${pct1(sh.raise ?? 0)}`;
  return s.actions.filter((a) => a !== 'fold' && (sh[a] ?? 0) >= 0.005).map((a) => `${ACTION_NAME[a]} ${pct(sh[a] ?? 0)}`).join(' · ');
}

function HandDetail({ s, hc, data }: { s: Situation; hc: HandClass; data: PreflopData | null }) {
  const w = useMemo(() => (data ? explain(data, s, hc) : null), [data, s, hc]);
  if ((reachOf(s)[hc] ?? 0) < 0.05) {
    return (
      <div className="hand-detail" aria-live="polite">
        <h2>{hc}</h2>
        <p>{hc} never reaches this spot: your earlier play here folds it or plays it another way. Tap a coloured hand.</p>
      </div>
    );
  }
  if (!w) return <div className="hand-detail"><p className="meta">Loading the numbers…</p></div>;
  const evs = w.evs;
  const best = evs ? Math.max(...s.actions.map((a) => evs[a])) : 0;
  return (
    <div className="hand-detail" aria-live="polite">
      <h2>{hc}</h2>
      <div style={{ display: 'grid', gap: 6 }}>
        {s.actions.map((a) => (
          <div key={a} className={`freq-row${a === w.best ? ' chosen' : ''}`}>
            <span>{ACTION_NAME[a]}</span>
            <span className="bar"><i style={{ width: `${Math.round((w.freqs[a] ?? 0) * 100)}%` }} /></span>
            <span className="mono" style={{ textAlign: 'right' }}>{pct(w.freqs[a] ?? 0)}</span>
            <span className="mono" style={{ textAlign: 'right' }}>{evs ? (best - evs[a] < 0.005 ? 'best' : `−${(best - evs[a]).toFixed(2)}`) : ''}</span>
          </div>
        ))}
      </div>
      <p className="meta" style={{ margin: 0 }}>{evs ? 'How often the solver takes each action, and what each one loses in bb against the best play.' : 'How often the chart takes each action with this hand.'}</p>
      <p style={{ margin: 0 }}>{w.hand}</p>
      <ul className="opt-list">
        {s.actions.map((a) => (
          <li key={a}><b>{ACTION_NAME[a]}.</b> {w.perAction[a]}</li>
        ))}
      </ul>
      {w.mixed ? <p style={{ margin: 0 }}>{w.mixed}</p> : null}
      <p style={{ margin: 0 }}>{w.family}</p>
    </div>
  );
}

function SeatInner({ seat }: { seat: SeatKey }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const sits = situationsFor(seat);
  const picked = situationById(params.get('spot') ?? '');
  const s = picked && picked.seat === seat ? picked : sits[0];
  const hc = params.get('hand');
  const hand = hc && ALL_CLASSES.includes(hc) ? hc : null;
  const [data, setData] = useState<PreflopData | null>(null);
  useEffect(() => {
    loadPreflopData().then(setData);
  }, []);
  const go = (q: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(q)) (v === null ? next.delete(k) : next.set(k, v));
    router.replace(`${path}?${next.toString()}`, { scroll: false });
  };
  const hu = seat.startsWith('HU');
  const ideas = SEAT_IDEAS[seat];
  const gid = seatGameId(seat);

  return (
    <div className="page">
      <h1>{hu ? `${ideas.name[0].toUpperCase()}${ideas.name.slice(1)}` : `${SEAT_LABEL[seat]} (${ideas.name})`}</h1>
      <p className="meta">{hu ? 'Heads-up, 100bb.' : '6-max, 100bb.'} Every decision this seat faces. Tap a spot to see its chart, then a hand to see why.</p>
      <div className="chip-row" aria-label="Seat">
        {SEAT_KEYS.filter((k) => k.startsWith('HU') === hu).map((k) => (
          <Link key={k} href={`/charts/${seatSlug(k)}`} className={`chip${k === seat ? ' on' : ''}`} aria-current={k === seat ? 'page' : undefined}>{SEAT_LABEL[k]}</Link>
        ))}
      </div>

      <ul className="seat-ideas">
        {ideas.points.map((p, i) => <li key={i}>{fillFigures(p)}</li>)}
      </ul>

      <div className="spot-table" role="list">
        {GROUPS.map((g) => {
          const list = sits.filter((x) => x.group === g);
          if (!list.length) return null;
          return (
            <div key={g} role="listitem">
              <div className="chip-group">{GROUP_LABEL[g]}</div>
              {list.map((x) => (
                <button key={x.id} type="button" className={`spot-row${x.id === s.id ? ' on' : ''}`} aria-pressed={x.id === s.id} onClick={() => { go({ spot: x.id, hand: null }); document.getElementById('spot-chart')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                  <span>{x.label}</span>
                  <span className="mono">{spotNumbers(x)}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <p id="spot-chart" className="q" style={{ marginTop: 'var(--s4)', scrollMarginTop: 64 }}><b>{s.line}</b></p>
      <p className="meta">Pot {s.pot}bb{s.toCall ? ` · ${s.toCall}bb to call` : ''}{s.group !== 'open' && s.group !== 'vs-open' ? ' · shaded hands get here' : ''}</p>
      <RangeChart s={s} selected={hand} onSelect={(h) => go({ spot: s.id, hand: h })} />
      <ChartLegend s={s} />
      {hand ? <HandDetail s={s} hc={hand} data={data} /> : <p className="meta">Tap a hand for its frequencies and a reason for each option.</p>}

      <h2 style={{ marginTop: 'var(--s6)' }}>Practice</h2>
      <div className="btn-row" style={{ marginTop: 'var(--s2)' }}>
        <Link className="btn primary" href={`${gameHref(gid)}?spot=${encodeURIComponent(`${gid}:${s.group}`)}`}>{SEAT_LABEL[seat]}: {GROUP_LABEL[s.group].toLowerCase()}</Link>
        <Link className="btn" href={gameHref(gid)}>Every {SEAT_LABEL[seat]} spot</Link>
        {hu ? <Link className="btn" href={gameHref('hu-preflop')}>Heads-up: both seats</Link> : <Link className="btn" href={gameHref('preflop-any')}>Any seat, any spot</Link>}
      </div>
      {hu ? (
        <p className="meta" style={{ marginTop: 'var(--s6)' }}>Heads-up charts: solved by this platform (scripts/preflop/solve-hu.ts), graded by EV.</p>
      ) : (
        <p className="meta" style={{ marginTop: 'var(--s6)' }}>
          {PREFLOP_META.format} Ranges: <a href={PREFLOP_META.attribution.url}>Leakproof</a> {PREFLOP_META.attribution.game} {PREFLOP_META.attribution.version}, <a href={PREFLOP_META.attribution.licenseUrl}>{PREFLOP_META.attribution.license}</a>; converted to this app’s chart format, frequencies unchanged.
        </p>
      )}
    </div>
  );
}

export function SeatCharts({ seat }: { seat: SeatKey }) {
  return (
    <Suspense fallback={<div className="page"><h1>{SEAT_LABEL[seat]}</h1></div>}>
      <SeatInner seat={seat} />
    </Suspense>
  );
}

export function ChartsIndex() {
  return (
    <div className="page">
      <h1>Preflop charts</h1>
      <p className="meta">Pick a seat. Each page has every decision for that seat, as a colour chart, with a reason for each hand.</p>
      <h2 style={{ marginTop: 'var(--s4)' }}>6-max</h2>
      <ul className="list">
        {SEAT_KEYS.filter((k) => !k.startsWith('HU')).map((k) => (
          <li key={k}><Link className="row" style={{ paddingLeft: 0 }} href={`/charts/${seatSlug(k)}`}><span className="label">{SEAT_LABEL[k]} ({SEAT_IDEAS[k].name})</span><span className="badge">{spotNumbers(situationsFor(k)[0])}</span></Link></li>
        ))}
      </ul>
      <h2 style={{ marginTop: 'var(--s4)' }}>Heads-up</h2>
      <ul className="list">
        {SEAT_KEYS.filter((k) => k.startsWith('HU')).map((k) => (
          <li key={k}><Link className="row" style={{ paddingLeft: 0 }} href={`/charts/${seatSlug(k)}`}><span className="label">{SEAT_IDEAS[k].name}</span></Link></li>
        ))}
      </ul>
      <div className="btn-row" style={{ marginTop: 'var(--s4)' }}>
        <Link className="btn primary" href={gameHref('preflop-any')}>Practice: any seat, any spot</Link>
      </div>
    </div>
  );
}
