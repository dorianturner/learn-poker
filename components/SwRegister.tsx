'use client';
import { useEffect } from 'react';
import { GAMES, solvedScenarios } from '@/content/curriculum';
import { loadManifest } from '@/lib/solutions';

/** Every scenario some playable game deals from (read from the curriculum, never hard-coded). */
const OFFLINE_SCENARIOS = new Set<string>(GAMES.flatMap(solvedScenarios));

export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }, []);

  // Every stage is open from the start, so cache the solver files of every playable
  // game (about 9 MB) and they all work offline. Already-cached files are skipped.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const t = setTimeout(async () => {
      const reg = await navigator.serviceWorker.ready;
      const m = await loadManifest();
      if (!m || !reg.active) return;
      const urls = m.spots.filter((r) => OFFLINE_SCENARIOS.has(r[0].split('/')[0])).map((r) => `/solutions/${r[1]}`);
      reg.active.postMessage({ type: 'CACHE_SOLUTIONS', urls });
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  return null;
}
