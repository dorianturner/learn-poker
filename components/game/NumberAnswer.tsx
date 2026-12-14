'use client';
import { useEffect, useRef, useState } from 'react';
import { ActionBar } from './ActionBar';

export function NumberAnswer({ submit, locked, label }: { submit: (n: number) => void; locked: boolean; label: string }) {
  const [v, setV] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  const go = () => {
    if (v.trim() === '' || locked) return;
    submit(parseInt(v, 10));
  };
  return (
    <>
      <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <span className="meta">{label}</span>
        <input
          ref={ref}
          className="input mono"
          style={{ width: 120, textAlign: 'center', fontSize: 24, minHeight: 56 }}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={v}
          onChange={(e) => setV(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              go();
            }
          }}
          aria-label={label}
        />
      </label>
      <ActionBar actions={[{ label: 'Submit', key: 'Enter', onPress: go, primary: true, disabled: v === '' }]} enabled={!locked} />
    </>
  );
}
