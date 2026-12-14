'use client';
import { useEffect, useRef, useState } from 'react';
import { GRID } from '@/lib/poker/range';

/**
 * 13×13 hand grid. Display mode fills each cell in proportion to a frequency;
 * paint mode toggles cells by click or drag (one finger on touch screens).
 * A long press shows the hand code.
 */
export function RangeGrid({
  freq, painted, onPaint, wrong, label,
}: {
  freq?: (hc: string) => number;
  painted?: Set<string>;
  onPaint?: (hc: string, on: boolean) => void;
  wrong?: Set<string>;
  label: string;
}) {
  const paintVal = useRef<boolean | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const up = () => {
      paintVal.current = null;
      if (pressTimer.current) clearTimeout(pressTimer.current);
      setPeek(null);
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const cellAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    return el?.closest<HTMLElement>('[data-hc]')?.dataset.hc ?? null;
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div
        ref={ref}
        className="rgrid"
        role="grid"
        aria-label={label}
        onPointerDown={(e) => {
          const hc = cellAt(e.clientX, e.clientY);
          if (!hc) return;
          pressTimer.current = setTimeout(() => setPeek(hc), 450);
          if (!onPaint) return;
          e.preventDefault();
          (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
          paintVal.current = !painted?.has(hc);
          onPaint(hc, paintVal.current);
        }}
        onPointerMove={(e) => {
          if (paintVal.current === null || !onPaint) return;
          const hc = cellAt(e.clientX, e.clientY);
          if (hc && painted?.has(hc) !== paintVal.current) {
            if (pressTimer.current) clearTimeout(pressTimer.current);
            onPaint(hc, paintVal.current);
          }
        }}
      >
        {GRID.map((row, i) =>
          row.map((hc, j) => {
            const f = freq ? freq(hc) : 0;
            const on = painted?.has(hc);
            return (
              <div
                key={hc}
                data-hc={hc}
                role="gridcell"
                aria-label={`${hc}${freq ? ` ${Math.round(f * 100)}%` : on ? ' painted' : ''}`}
                aria-selected={on}
                className={`c${on ? ' on' : ''}${wrong?.has(hc) ? ' wrong' : ''}`}
                style={{ gridRow: i + 1, gridColumn: j + 1 }}
                title={hc}
              >
                {freq && !on ? <i style={{ height: `${Math.round(f * 100)}%` }} /> : null}
                <span>{hc}</span>
              </div>
            );
          }),
        )}
      </div>
      <div className="meta mono" aria-live="polite" style={{ minHeight: 20 }}>{peek ? `${peek}${freq ? ` · ${Math.round(freq(peek) * 100)}%` : ''}` : ' '}</div>
    </div>
  );
}
