'use client';
import { useEffect, useRef } from 'react';

export interface ActionDef {
  label: string;
  key: string; // shown in kbd; matched case-insensitively
  alt?: string[]; // extra keys (e.g. R for raise)
  onPress: () => void;
  primary?: boolean;
  selected?: boolean;
  disabled?: boolean;
}

/** Registers keyboard shortcuts while enabled. Ignores typing in inputs except Enter. */
export function useKeys(map: Record<string, () => void>, enabled = true) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
      const k = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (typing && k !== 'Enter' && k !== 'Escape') return;
      if (typing && t.getAttribute('type') === 'search') return;
      const fn = ref.current[k];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}

/** stack: one full-width row per action, for long sentence-like options. */
export function ActionBar({ actions, enabled = true, fixed = true, stack = false }: { actions: ActionDef[]; enabled?: boolean; fixed?: boolean; stack?: boolean }) {
  const map: Record<string, () => void> = {};
  for (const a of actions) {
    if (a.disabled) continue;
    // single characters match case-insensitively; named keys (Enter, Space, Escape) as written
    const norm = (k: string) => (k.length === 1 ? k.toUpperCase() : k);
    map[norm(a.key)] = a.onPress;
    for (const k of a.alt ?? []) map[norm(k)] = a.onPress;
  }
  useKeys(map, enabled);
  return (
    <div className={`actions${fixed ? ' fixed' : ''}${stack ? ' stack' : ''}`} role="group" aria-label="Actions">
      {actions.map((a) => (
        <button
          key={a.label}
          type="button"
          className={`btn${a.primary ? ' primary' : ''}${a.selected ? ' sel' : ''}`}
          onClick={a.onPress}
          disabled={!enabled || a.disabled}
          style={{ touchAction: 'manipulation' }}
        >
          {a.label} <kbd className="key">{a.key}</kbd>
        </button>
      ))}
    </div>
  );
}
