'use client';
import { useEffect } from 'react';
import { loadManifest } from '@/lib/solutions';
import { useProgress } from './ProgressProvider';

/** Which stage needs a solver file, from its scenario and line. */
function stageOfSpot(key: string): number {
  const [scen, , line] = key.split('/');
  if (scen === 'btn-co-3bp') return 5;
  if (scen === 'hu-srp') return 8;
  if (scen !== 'btn-bb-srp') return 3; // other single-raised pots: flop roots only
  if (line === 'x' || /^x-b\d$/.test(line)) return 3;
  return 4; // turn and river nodes (also used by Exploits, stage 6)
}

export function SwRegister() {
  const { d, ready } = useProgress();
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }, []);

  // Cache the solver files of the current stage and the next one so their games work offline.
  const unlocked = ready ? [3, 4, 5].filter((n) => n <= Math.max(3, d.current + 1)).join(',') : '';
  useEffect(() => {
    if (!unlocked || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const stages = new Set(unlocked.split(',').map(Number));
    const t = setTimeout(async () => {
      const reg = await navigator.serviceWorker.ready;
      const m = await loadManifest();
      if (!m || !reg.active) return;
      const urls = m.spots.filter((r) => stages.has(stageOfSpot(r[0]))).map((r) => `/solutions/${r[1]}`);
      reg.active.postMessage({ type: 'CACHE_SOLUTIONS', urls });
    }, 4000);
    return () => clearTimeout(t);
  }, [unlocked]);
  return null;
}
