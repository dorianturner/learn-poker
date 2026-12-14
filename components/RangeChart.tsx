'use client';
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { GRID, type HandClass } from '@/lib/poker/range';
import { reachOf, type Situation } from '@/lib/poker/situations';
import { ACTION_NAME } from '@/lib/explain/preflop';

const AGGRO = new Set(['raise', '3bet', '4bet', '5bet', 'allin']);

/** Splits a situation's actions into the raise (black), the passive play (grey) and fold (white). */
export function actionKinds(s: Situation) {
  const raise = s.actions.find((a) => AGGRO.has(a)) ?? null;
  const passive = s.actions.find((a) => a === 'call' || a === 'limp' || a === 'check') ?? null;
  return { raise, passive, fold: s.actions.includes('fold') };
}

/** 13×13 chart: each cell is filled left to right by raise, then call, then fold. */
export function RangeChart({ s, selected, onSelect }: { s: Situation; selected?: HandClass | null; onSelect?: (hc: HandClass) => void }) {
  const chart = chartById(s.id);
  const reach = s.reach.length ? reachOf(s) : null;
  const { raise, passive } = actionKinds(s);
  return (
    <div className="rgrid chartgrid" role="grid" aria-label={`${chart.title} chart`}>
      {GRID.map((row, i) => (
        <div key={i} role="row" style={{ display: 'contents' }}>
          {row.map((hc) => {
            const out = reach !== null && (reach[hc] ?? 0) < 0.05;
            const st = strategyFor(chart, hc);
            const r = raise ? st[raise] ?? 0 : 0;
            const c = passive ? st[passive] ?? 0 : 0;
            const R = Math.round(r * 100), C = Math.round((r + c) * 100);
            const label = out ? `${hc}: never gets here` : `${hc}: ${s.actions.map((a) => `${ACTION_NAME[a]} ${Math.round((st[a] ?? 0) * 100)}%`).join(', ')}`;
            return (
              <button
                key={hc}
                type="button"
                role="gridcell"
                aria-label={label}
                aria-selected={selected === hc}
                className={`c${out ? ' out' : ''}${r >= 0.5 ? ' dark' : ''}${selected === hc ? ' sel' : ''}`}
                style={out ? undefined : { background: `linear-gradient(to right, var(--fg) 0 ${R}%, var(--call) ${R}% ${C}%, var(--bg) ${C}% 100%)` }}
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
  const { raise, passive, fold } = actionKinds(s);
  return (
    <div className="rgrid-legend chart-legend">
      {raise ? <span><i className="sw raise" />{s.sizes[raise] ?? ACTION_NAME[raise]}</span> : null}
      {passive ? <span><i className="sw passive" />{s.sizes[passive] ?? ACTION_NAME[passive]}</span> : null}
      {fold ? <span><i className="sw fold" />Fold</span> : null}
      {s.reach.length ? <span><i className="sw out" />Never gets here</span> : null}
    </div>
  );
}
