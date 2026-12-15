// Writes scripts/solver/hu-jobs.json: heads-up single-raised pot (button raises,
// big blind calls; sizes from the heads-up solve), one solve per flop, ranges from the heads-up preflop
// solve (data/preflop/hu-charts.json). Kept apart from solver-jobs.ts so the two
// job lists can be solved separately.
// Run: npx tsx scripts/solver-jobs-hu.ts
//      ./scripts/solver/target/release/batch-solver scripts/solver/hu-jobs.json
import fs from 'node:fs';
import { chartById, actionRange, sizeOf } from '../lib/poker/preflop';
import { rangeToString } from '../lib/poker/range';

const CPB = 20;
const rs = (chart: string, action: string) => rangeToString(actionRange(chartById(chart), action));

// The same 40 texture-spread flops the 6-max scenarios use.
const FLOPS = [
  'AsKd7c', 'As7d2c', 'AhQc5d', 'AdJs3s', 'Ac8c4d', 'AsAd6c', 'Ah5c4c', 'AhTd8c', 'AcTc6c',
  'KsKd4h', 'Kd8s3h', 'KhQd6s', 'Ks9s4d', 'KhTd9d', 'Kc7c2c', 'KsTc6h',
  'Qc6d2h', 'QsJh8d', 'Qd9c5c', 'Qh8h3h',
  'Jh5c2d', 'JdTh9s', 'Jc8c4d', 'Js9s3s',
  'Td8d6c', 'Ts6h2d', 'TcTd4h',
  '9h8d7c', '9c6c3d', '9d9h5c',
  '8s7s4d', '8h5d2c', '7d6c5h', '7c4c2d', '7h7d3c',
  '6d5d4c', '6s3h2c', '5h4c2d', '5c5d9h', '4d4c2h',
];

// Pot and stacks follow the heads-up solve's open size: raise to X, the big blind calls.
const OPEN = sizeOf(chartById('hu-sb-open'), 'raise');

const jobs = FLOPS.map((flop) => ({
  id: `hu-srp/${flop}`,
  scenario: 'hu-srp',
  flop,
  oop_range: rs('hu-bb-vs-open', 'call'),
  ip_range: rs('hu-sb-open', 'raise'),
  pot: Math.round(2 * OPEN * CPB),
  stack: Math.round((100 - OPEN) * CPB),
  chips_per_bb: CPB,
  sizes: { flop_ip: '33%, 75%', flop_oop_raise: '3x', turn_ip: '66%', turn_oop: '50%', turn_oop_raise: '3x', river_ip: '75%', river_oop: '75%', river_oop_raise: '2.5x' },
  exports: { cbet_defence: true, turns: 0, rivers: 0 },
  target_pct: 0.5,
  max_iter: 1000,
  max_mem_gb: 6.5,
  meta: {
    flop: 'BB checks to the button (no flop donk bets)',
    title: 'Heads-up: button raise, BB call, single-raised pot',
    ip: 'BTN', oop: 'BB',
    preflop: `Heads-up, the button (small blind) raises to ${OPEN}bb, the big blind calls`,
    preflop_source: 'Solved heads-up preflop charts (data/preflop/hu-charts.json)',
    rake: 'none',
  },
}));
fs.writeFileSync('scripts/solver/hu-jobs.json', JSON.stringify(jobs, null, 1));
console.log(`${jobs.length} jobs written`);
