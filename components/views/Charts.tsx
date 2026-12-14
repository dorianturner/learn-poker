'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { RangeChart, ChartLegend } from '@/components/RangeChart';
import { ACTION_NAME, explain, loadPreflopData, type PreflopData } from '@/lib/explain/preflop';
import { GROUP_LABEL, SEAT_KEYS, SEAT_LABEL, actionShares, reachOf, situationById, situationsFor, type Group, type SeatKey, type Situation } from '@/lib/poker/situations';
import { ALL_CLASSES, type HandClass } from '@/lib/poker/range';
import { SEAT_IDEAS, seatGameId } from '@/content/preflop-seats';
import { gameHref } from '@/content/curriculum';

const GROUPS: Group[] = ['open', 'vs-open', 'vs-3bet', 'vs-4bet'];
const seatParam = (k: SeatKey) => k.toLowerCase();
const seatFrom = (p: string | null): SeatKey => SEAT_KEYS.find((k) => seatParam(k) === p) ?? 'BTN';
const pct = (x: number) => `${Math.round(x * 100)}%`;

function HandDetail({ s, hc, data }: { s: Situation; hc: HandClass; data: PreflopData | null }) {
  const w = useMemo(() => (data ? explain(data, s, hc) : null), [data, s, hc]);
  const out = s.reach.length > 0 && (reachOf(s)[hc] ?? 0) < 0.05;
  if (out) {
    return (
      <div className="hand-detail" aria-live="polite">
        <h2>{hc}</h2>
        <p>{hc} never reaches this spot: it {s.group === 'vs-3bet' ? 'is not in your opening range' : 'is not in your 3-betting range'} here. Tap a hand that is shaded.</p>
      </div>
    );
  }
  if (!w) return <div className="hand-detail"><p className="meta">Loading the numbers…</p></div>;
  const best = Math.max(...s.actions.map((a) => w.evs[a]));
  return (
    <div className="hand-detail" aria-live="polite">
      <h2>{hc}</h2>
      <div style={{ display: 'grid', gap: 6 }}>
        {s.actions.map((a) => (
          <div key={a} className={`freq-row${a === w.best ? ' chosen' : ''}`}>
            <span>{ACTION_NAME[a]}</span>
            <span className="bar"><i style={{ width: `${Math.round((w.freqs[a] ?? 0) * 100)}%` }} /></span>
            <span className="mono" style={{ textAlign: 'right' }}>{pct(w.freqs[a] ?? 0)}</span>
            <span className="mono" style={{ textAlign: 'right' }}>{best - w.evs[a] < 0.005 ? 'best' : `−${(best - w.evs[a]).toFixed(2)}`}</span>
          </div>
        ))}
      </div>
      <p className="meta" style={{ margin: 0 }}>How often the solver takes each action, and what each one loses in bb against the best play.</p>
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

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const seat = seatFrom(params.get('seat'));
  const sits = situationsFor(seat);
  const s = situationById(params.get('spot') ?? '') ?? sits[0];
  const sitOk = s.seat === seat ? s : sits[0];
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

  const shares = actionShares(sitOk.id, sitOk.reach.length ? reachOf(sitOk) : Object.fromEntries(ALL_CLASSES.map((h) => [h, 1])));
  const ideas = SEAT_IDEAS[seat];
  const gid = seatGameId(seat);

  return (
    <div className="page">
      <h1>Preflop charts</h1>
      <p className="meta">Pick your seat, then the situation. Tap any hand to see why.</p>

      <div className="chip-group">6-max</div>
      <div className="chip-row" role="tablist" aria-label="Seat">
        {SEAT_KEYS.filter((k) => !k.startsWith('HU')).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === seat} className={`chip${k === seat ? ' on' : ''}`} onClick={() => go({ seat: seatParam(k), spot: null, hand: null })}>{SEAT_LABEL[k]}</button>
        ))}
      </div>
      <div className="chip-group">Heads-up</div>
      <div className="chip-row" role="tablist" aria-label="Heads-up seat">
        {SEAT_KEYS.filter((k) => k.startsWith('HU')).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === seat} className={`chip${k === seat ? ' on' : ''}`} onClick={() => go({ seat: seatParam(k), spot: null, hand: null })}>{SEAT_LABEL[k]}</button>
        ))}
      </div>

      <h2 style={{ marginTop: 'var(--s4)' }}>{SEAT_LABEL[seat]}{seat.startsWith('HU') ? '' : ` (${ideas.name})`}</h2>
      <ul className="seat-ideas">
        {ideas.points.map((p, i) => <li key={i}>{p}</li>)}
      </ul>

      {GROUPS.map((g) => {
        const list = sits.filter((x) => x.group === g);
        if (!list.length) return null;
        return (
          <div key={g}>
            <div className="chip-group">{GROUP_LABEL[g]}</div>
            <div className="chip-row">
              {list.map((x) => (
                <button key={x.id} type="button" className={`chip${x.id === sitOk.id ? ' on' : ''}`} aria-pressed={x.id === sitOk.id} onClick={() => go({ spot: x.id, hand: null })}>{x.label}</button>
              ))}
            </div>
          </div>
        );
      })}

      <p className="q" style={{ marginTop: 'var(--s3)' }}><b>{sitOk.line}</b></p>
      <p className="meta">
        {sitOk.reach.length ? 'Of the hands that get here: ' : ''}
        {sitOk.actions.filter((a) => (shares[a] ?? 0) >= 0.005).map((a) => `${ACTION_NAME[a]} ${pct(shares[a])}`).join(' · ')}
        {` · Pot ${sitOk.pot}bb`}
      </p>
      <RangeChart s={sitOk} selected={hand} onSelect={(h) => go({ spot: sitOk.id, hand: h })} />
      <ChartLegend s={sitOk} />
      {hand ? <HandDetail s={sitOk} hc={hand} data={data} /> : null}
      <div className="btn-row" style={{ marginTop: 'var(--s4)' }}>
        <Link className="btn primary" href={`${gameHref(gid)}?spot=${encodeURIComponent(`${gid}:${sitOk.group}`)}`}>Train {SEAT_LABEL[seat]}: {GROUP_LABEL[sitOk.group].toLowerCase()}</Link>
        <Link className="btn" href={gameHref(gid)}>Train every {SEAT_LABEL[seat]} spot</Link>
      </div>
    </div>
  );
}

export function Charts() {
  return (
    <Suspense fallback={<div className="page"><h1>Preflop charts</h1></div>}>
      <Inner />
    </Suspense>
  );
}
