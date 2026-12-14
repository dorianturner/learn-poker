// Spot-checks the shipped solver files: frequencies sum to 1, EVs are sane,
// and a known texture fact holds (dry high boards: the raiser bets more).
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import zlib from 'node:zlib';

const dir = 'public/solutions';
const has = fs.existsSync(`${dir}/manifest.json.gz`);
const read = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(`${dir}/${f}`)).toString());

describe.skipIf(!has)('solver output', () => {
  const m = has ? read('manifest.json.gz') : { spots: [], flops: [] };
  it('has strategies that sum to 1 and finite EVs', () => {
    for (const row of m.spots.slice(0, 60)) {
      const n = read(row[1]);
      n.hero.s.forEach((s: number[], i: number) => {
        expect(Math.abs(s.reduce((a, b) => a + b, 0) - 1), `${row[0]} ${n.hero.hands[i]}`).toBeLessThan(0.01);
        n.hero.ev[i].forEach((e: number) => expect(Number.isFinite(e)).toBe(true));
      });
      expect(Math.abs(n.hero.w.reduce((a: number, b: number) => a + b, 0) - 1)).toBeLessThan(0.02);
    }
  });
  it('bets more often on dry high boards than on low connected ones (BTN vs BB)', () => {
    const root = m.flops.filter((f: { scenario: string; root: unknown }) => f.scenario === 'btn-bb-srp' && f.root);
    const bet = (f: { root: { freqs: number[] } }) => 1 - f.root.freqs[0];
    const dry = root.filter((f: { flopClass: string }) => f.flopClass === 'high-dry' || f.flopClass === 'a-high-dry');
    const low = root.filter((f: { flopClass: string }) => f.flopClass === 'middle' || f.flopClass === 'low');
    if (!dry.length || !low.length) return;
    const avg = (xs: { root: { freqs: number[] } }[]) => xs.reduce((a, f) => a + bet(f), 0) / xs.length;
    expect(avg(dry)).toBeGreaterThan(avg(low));
  });
});
