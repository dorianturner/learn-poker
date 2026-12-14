// Writes scripts/solver/jobs.json: one solve per (scenario, flop), with ranges
// taken from the preflop charts. Run: npx tsx scripts/solver-jobs.ts
import fs from 'node:fs';
import { chartById, actionRange } from '../lib/poker/preflop';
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
// A smaller, texture-balanced subset for the scenarios that only need flop roots.
export const FLOPS_SMALL = [
  'AsKd7c', 'As7d2c', 'AdJs3s', 'AsAd6c', 'Ah5c4c', 'AcTc6c',
  'Kd8s3h', 'KhTd9d', 'Kc7c2c', 'KsKd4h', 'Qc6d2h', 'QsJh8d',
  'Jh5c2d', 'JdTh9s', 'Td8d6c', 'TcTd4h', '9h8d7c', '9c6c3d',
  '8h5d2c', '7d6c5h', '7c4c2d', '6s3h2c', '5h4c2d', '4d4c2h',
];

const rs = (chart: string, action: string) => rangeToString(actionRange(chartById(chart), action));

const scenarios = [
  {
    scenario: 'btn-bb-srp', flops: FLOPS,
    oop: rs('bb-vs-btn', 'call'), ip: rs('rfi-btn', 'raise'),
    pot: 5.5, stack: 97.5,
    sizes: { flop_ip: '33%, 75%', flop_oop_raise: '3x', turn_ip: '50%, 125%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%, 150%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: { cbet_defence: true, turns: 3, rivers: 2 },
    meta: { title: 'BTN open, BB call, single-raised pot', ip: 'BTN', oop: 'BB', preflop: 'BTN 2.5bb, BB calls; SB folds (0.5bb dead)' },
  },
  {
    scenario: 'co-bb-srp', flops: FLOPS_SMALL,
    oop: rs('bb-vs-co', 'call'), ip: rs('rfi-co', 'raise'),
    pot: 5.5, stack: 97.5,
    sizes: { flop_ip: '33%, 75%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: { cbet_defence: false, turns: 0, rivers: 0 },
    meta: { title: 'CO open, BB call, single-raised pot', ip: 'CO', oop: 'BB', preflop: 'CO 2.5bb, BB calls; SB folds (0.5bb dead)' },
  },
  {
    scenario: 'btn-co-3bp', flops: FLOPS_SMALL,
    oop: rs('co-vs-3bet', 'call'), ip: rs('btn-vs-co', '3bet'),
    pot: 16.5, stack: 92.5,
    sizes: { flop_ip: '25%, 50%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' },
    exports: { cbet_defence: false, turns: 0, rivers: 0 },
    meta: { title: 'CO open, BTN 3-bet, CO call, 3-bet pot', ip: 'BTN', oop: 'CO', preflop: 'CO 2.5bb, BTN 3-bets to 7.5bb, blinds fold, CO calls' },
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
    meta: { ...s.meta, preflop_source: 'Approximate equilibrium charts (data/preflop/charts.json)', rake: 'none', flop: 'OOP checks to the raiser (no flop donk bets)' },
  })),
);
fs.writeFileSync('scripts/solver/jobs.json', JSON.stringify(jobs, null, 1));
console.log(`${jobs.length} jobs written`);
