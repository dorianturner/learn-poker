// Writes scripts/solver/jobs.json: one solve per (scenario, flop), with ranges
// taken from the preflop charts. Run: npx tsx scripts/solver-jobs.ts
import fs from 'node:fs';
import { chartById, actionRange, sizeOf } from '../lib/poker/preflop';
import { rangeToString } from '../lib/poker/range';

const CPB = 20; // chips per big blind in the solver

export const FLOPS = [
  'AsKd7c', 'As7d2c', 'AhQc5d', 'AdJs3s', 'Ac8c4d', 'AsAd6c', 'Ah5c4c', 'AhTd8c', 'AcTc6c',
  'KsKd4h', 'Kd8s3h', 'KhQd6s', 'Ks9s4d', 'KhTd9d', 'Kc7c2c', 'KsTc6h',
  'Qc6d2h', 'QsJh8d', 'Qd9c5c', 'Qh8h3h',
  'Jh5c2d', 'JdTh9s', 'Jc8c4d', 'Js9s3s',
  'Td8d6c', 'Ts6h2d', 'TcTd4h',
  '9h8d7c', '9c6c3d', '9d9h5c',
  '8s7s4d', '8h5d2c', '7d6c5h', '7c4c2d', '7h7d3c',
  '6d5d4c', '6s3h2c', '5h4c2d', '5c5d9h', '4d4c2h',
];
// 24 more for BTN vs BB, filling textures between the ones above.
export const FLOPS_EXTRA = [
  'AhKh3d', 'AsQs9s', 'AcJd6h', 'Ad9c2s', 'Ah6d6c', 'AsKsQd',
  'KdQh4c', 'KcJc5d', 'Kh8h7c', 'Ks5d5c',
  'QdTd2c', 'QhQd7s', 'Qs7c3d',
  'JhTd4c', 'Jd7s2h', 'JcJh8d',
  'Tc9c2d', 'Th7d4s',
  '9s5d2c', '8d6s3h', '8c8d4s', '7s5s3d', '6h4d3c', '5s3c2h',
];
// A smaller, texture-balanced subset for the scenarios that only need flop roots.
export const FLOPS_SMALL = [
  'AsKd7c', 'As7d2c', 'AdJs3s', 'AsAd6c', 'Ah5c4c', 'AcTc6c',
  'Kd8s3h', 'KhTd9d', 'Kc7c2c', 'KsKd4h', 'Qc6d2h', 'QsJh8d',
  'Jh5c2d', 'JdTh9s', 'Td8d6c', 'TcTd4h', '9h8d7c', '9c6c3d',
  '8h5d2c', '7d6c5h', '7c4c2d', '6s3h2c', '5h4c2d', '4d4c2h',
];

const rs = (chart: string, action: string) => rangeToString(actionRange(chartById(chart), action));

const SRP_ROOT = { flop_ip: '33%, 75%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' };
const ROOT_ONLY = { cbet_defence: false, turns: 0, rivers: 0 };
// Pots and stacks follow the preflop charts' sizes: an open to X with the big blind
// calling and the small blind folding makes 2X + 0.5.
const STACK = 100;
const openTo = (seat: string) => sizeOf(chartById(`rfi-${seat.toLowerCase()}`), 'raise');
const vsBb = (seat: string, flops: string[]) => ({
  scenario: `${seat.toLowerCase()}-bb-srp`, flops,
  oop: rs(`bb-vs-${seat.toLowerCase()}`, 'call'), ip: rs(`rfi-${seat.toLowerCase()}`, 'raise'),
  pot: 2 * openTo(seat) + 0.5, stack: STACK - openTo(seat), sizes: SRP_ROOT, exports: ROOT_ONLY,
  meta: { title: `${seat} open, BB call, single-raised pot`, ip: seat, oop: 'BB', preflop: `${seat} opens to ${openTo(seat)}bb, BB calls; SB folds (0.5bb dead)` },
});
const threeBetTo = sizeOf(chartById('btn-vs-co'), '3bet');

const scenarios = [
  {
    scenario: 'btn-bb-srp', flops: [...FLOPS, ...FLOPS_EXTRA],
    oop: rs('bb-vs-btn', 'call'), ip: rs('rfi-btn', 'raise'),
    pot: 2 * openTo('BTN') + 0.5, stack: STACK - openTo('BTN'),
    sizes: { flop_ip: '33%, 75%', flop_oop_raise: '3x', turn_ip: '50%, 125%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%, 150%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: { cbet_defence: true, turns: 3, rivers: 2 },
    meta: { title: 'BTN open, BB call, single-raised pot', ip: 'BTN', oop: 'BB', preflop: `BTN opens to ${openTo('BTN')}bb, BB calls; SB folds (0.5bb dead)` },
  },
  vsBb('CO', FLOPS),
  vsBb('HJ', FLOPS),
  vsBb('UTG', FLOPS),
  {
    scenario: 'sb-bb-srp', flops: FLOPS,
    oop: rs('rfi-sb', 'raise'), ip: rs('bb-vs-sb', 'call'),
    pot: 2 * openTo('SB'), stack: STACK - openTo('SB'),
    sizes: { flop_oop: '33%, 75%', flop_ip_raise: '3x', flop_ip: '50%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '66%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: { cbet_defence: false, turns: 0, rivers: 0, oop_root: true },
    meta: { title: 'SB open, BB call, single-raised pot', ip: 'BB', oop: 'SB', preflop: `Folded to the SB, SB raises to ${openTo('SB')}bb, BB calls`, flop: 'SB acts first and may bet' },
  },
  {
    scenario: 'btn-co-3bp', flops: FLOPS,
    oop: rs('co-vs-btn-3bet', 'call'), ip: rs('btn-vs-co', '3bet'),
    pot: 2 * threeBetTo + 1.5, stack: STACK - threeBetTo,
    sizes: { flop_ip: '25%, 50%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: ROOT_ONLY,
    meta: { title: 'CO open, BTN 3-bet, CO call, 3-bet pot', ip: 'BTN', oop: 'CO', preflop: `CO opens to ${openTo('CO')}bb, BTN 3-bets to ${threeBetTo}bb, blinds fold, CO calls` },
  },
];

const jobs = scenarios.flatMap((s) =>
  s.flops.map((flop) => ({
    id: `${s.scenario}/${flop}`,
    scenario: s.scenario,
    flop,
    oop_range: s.oop,
    ip_range: s.ip,
    pot: Math.round(s.pot * CPB),
    stack: Math.round(s.stack * CPB),
    chips_per_bb: CPB,
    sizes: s.sizes,
    exports: s.exports,
    target_pct: 0.5,
    max_iter: 1000,
    max_mem_gb: 6.5,
    meta: { flop: 'OOP checks to the raiser (no flop donk bets)', ...s.meta, preflop_source: 'Leakproof 6max-100bb-norake 1.0.0, CC BY 4.0 (data/preflop/charts.json)', rake: 'none' },
  })),
);
fs.writeFileSync('scripts/solver/jobs.json', JSON.stringify(jobs, null, 1));
console.log(`${jobs.length} jobs written`);
