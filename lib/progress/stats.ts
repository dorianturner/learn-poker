import type { ProgressData } from './types';
import { DAY } from './derive';

const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function weekStats(p: ProgressData, now = Date.now()) {
  const since = now - 7 * DAY;
  const ds = p.decisions.filter((d) => d.at >= since);
  const ev = ds.filter((d) => d.evLost !== null);
  const days = new Set(p.decisions.map((d) => dayKey(d.at)));
  let streak = 0;
  for (let t = now; days.has(dayKey(t)); t -= DAY) streak++;
  if (streak === 0 && days.has(dayKey(now - DAY))) for (let t = now - DAY; days.has(dayKey(t)); t -= DAY) streak++;
  return {
    decisions: ds.length,
    evPerDecision: ev.length ? ev.reduce((a, d) => a + (d.evLost ?? 0), 0) / ev.length : null,
    streak,
    notesRead: p.noteReads.filter((n) => n.at >= since).length,
  };
}

/** EV lost per decision for each of the last n weeks, oldest first. */
export function weeklyEv(p: ProgressData, weeks = 8, now = Date.now()) {
  const out: { label: string; ev: number | null; n: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = now - w * 7 * DAY, start = end - 7 * DAY;
    const ds = p.decisions.filter((d) => d.evLost !== null && d.at >= start && d.at < end);
    const dt = new Date(start + DAY);
    out.push({
      label: `${dt.getDate()}/${dt.getMonth() + 1}`,
      ev: ds.length ? ds.reduce((a, d) => a + (d.evLost ?? 0), 0) / ds.length : null,
      n: ds.length,
    });
  }
  return out;
}
