import type { ProgressData } from './types';
import { DAY } from './derive';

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
