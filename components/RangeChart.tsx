'use client';
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { GRID, type HandClass } from '@/lib/poker/range';
import { reachOf, usedActions, type Situation } from '@/lib/poker/situations';
import { ACTION_NAME } from '@/lib/explain/preflop';

const RAISES = new Set(['raise', '3bet', '4bet']);

/** Splits a situation's actions into all-in (dark red), raise (red), the passive play (green) and fold (blue). */
export function actionKinds(s: Situation) {
  const used = usedActions(s);
  const allin = used.find((a) => a === 'allin' || a === '5bet') ?? null;
  const raise = used.find((a) => RAISES.has(a)) ?? null;
  const passive = used.find((a) => a === 'call' || a === 'limp' || a === 'check') ?? null;
  return { allin, raise, passive, fold: used.includes('fold') };
}

/** 13×13 chart: each cell is filled left to right by all-in, raise, call, then fold. */
export function RangeChart({ s, selected, onSelect }: { s: Situation; selected?: HandClass | null; onSelect?: (hc: HandClass) => void }) {
  const chart = chartById(s.id);
  const reach = s.reach.length ? reachOf(s) : null;
  const { allin, raise, passive } = actionKinds(s);
  return (
    <div className="rgrid chartgrid" role="grid" aria-label={`${chart.title} chart`}>
      {GRID.map((row, i) => (
        <div key={i} role="row" style={{ display: 'contents' }}>
          {row.map((hc) => {
            const out = reach !== null && (reach[hc] ?? 0) < 0.05;
            const st = strategyFor(chart, hc);
            const j = allin ? st[allin] ?? 0 : 0;
            const r = raise ? st[raise] ?? 0 : 0;
            const c = passive ? st[passive] ?? 0 : 0;
            const J = Math.round(j * 100), R = Math.round((j + r) * 100), C = Math.round((j + r + c) * 100);
            const label = out ? `${hc}: never gets here` : `${hc}: ${s.actions.map((a) => `${ACTION_NAME[a]} ${Math.round((st[a] ?? 0) * 100)}%`).join(', ')}`;
            return (
              <button
                key={hc}
                type="button"
                role="gridcell"
                aria-label={label}
                aria-selected={selected === hc}
                className={`c${out ? ' out' : ''}${j + r + c >= 0.5 ? ' dark' : ''}${selected === hc ? ' sel' : ''}`}
                style={out ? undefined : { background: `linear-gradient(to right, var(--c-allin) 0 ${J}%, var(--c-raise) ${J}% ${R}%, var(--c-call) ${R}% ${C}%, var(--c-fold) ${C}% 100%)` }}
                onClick={() => onSelect?.(hc)}
              >
                <span>{hc}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function ChartLegend({ s }: { s: Situation }) {
  const { allin, raise, passive, fold } = actionKinds(s);
  return (
    <div className="rgrid-legend chart-legend">
      {allin ? <span><i className="sw allin" />{s.sizes[allin] ?? ACTION_NAME[allin]}</span> : null}
      {raise ? <span><i className="sw raise" />{s.sizes[raise] ?? ACTION_NAME[raise]}</span> : null}
      {passive ? <span><i className="sw passive" />{s.sizes[passive] ?? ACTION_NAME[passive]}</span> : null}
      {fold ? <span><i className="sw fold" />Fold</span> : null}
      {Object.values(reachOf(s)).some((w) => w < 0.05) || Object.keys(reachOf(s)).length < 169 ? <span><i className="sw out" />Never gets here</span> : null}
    </div>
  );
}
