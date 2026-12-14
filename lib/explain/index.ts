// "Why" lines built from computed spot features plus the solver output.
// Never free text alone: every clause below is driven by a measured number.
import { parseCards, rankOf, suitOf } from '@/lib/poker/cards';
import { evaluate, describe, categoryOf } from '@/lib/poker/eval';
import type { SolvedNode } from '@/lib/solutions';
import { FLOP_CLASS_LABEL, flopClass } from '@/lib/poker/texture';

export interface Features {
  heroRangeEq: number; villRangeEq: number; heroNut: number; villNut: number;
  rangeFreqs: number[];
  handEq: number; handCat: string; handDesc: string;
  blockCalls: number; blockFolds: number; // share of villain strong / weak weight blocked by hero's cards
  textureLabel: string;
  drawy: boolean;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function features(n: SolvedNode, heroIdx: number): Features {
  const hand = parseCards(n.hero.hands[heroIdx]);
  const board = n.board.map((c) => parseCards(c)[0]);
  const v = evaluate([...hand, ...board]);
  // blockers: villain weight in combos that share a card with hero
  let strong = 0, strongBlocked = 0, weak = 0, weakBlocked = 0;
  n.villain.hands.forEach((h, i) => {
    const vc = parseCards(h);
    const blocked = vc.some((c) => hand.includes(c));
    const w = n.villain.w[i];
    if (n.villain.eq[i] >= 0.6) {
      strong += w;
      if (blocked) strongBlocked += w;
    } else if (n.villain.eq[i] <= 0.3) {
      weak += w;
      if (blocked) weakBlocked += w;
    }
  });
  const flop = board.slice(0, 3);
  const suits = new Map<number, number>();
  for (const c of [...hand, ...board]) suits.set(suitOf(c), (suits.get(suitOf(c)) ?? 0) + 1);
  const flushDraw = board.length < 5 && [...suits.values()].some((x) => x === 4);
  const ranks = new Set([...hand, ...board].map(rankOf));
  let straightDraw = false;
  for (let lo = 0; lo <= 8 && board.length < 5; lo++) {
    let have = 0;
    for (let r = lo; r < lo + 5; r++) if (ranks.has(r)) have++;
    if (have === 4) straightDraw = true;
  }
  return {
    heroRangeEq: n.agg.heroEq, villRangeEq: n.agg.villEq, heroNut: n.agg.heroNut, villNut: n.agg.villNut, rangeFreqs: n.agg.freqs,
    handEq: n.hero.eq[heroIdx], handCat: describe(v), handDesc: describe(v),
    blockCalls: strong ? strongBlocked / strong : 0, blockFolds: weak ? weakBlocked / weak : 0,
    textureLabel: FLOP_CLASS_LABEL[flopClass(flop)], drawy: flushDraw || straightDraw,
  };
  void categoryOf;
}

/** Two sentences: the range picture, then this hand. */
export function why(n: SolvedNode, heroIdx: number, chosen: number, heroName: string, villName: string): string {
  const f = features(n, heroIdx);
  const s = n.hero.s[heroIdx];
  const ev = n.hero.ev[heroIdx];
  const best = ev.indexOf(Math.max(...ev));
  const label = (i: number) => n.actions[i].label.toLowerCase();
  const street = n.board.length === 3 ? 'flop' : n.board.length === 4 ? 'turn' : 'river';
  const nutRatio = f.villNut > 0.001 ? f.heroNut / f.villNut : 9;
  const adv =
    f.heroRangeEq > f.villRangeEq + 0.03
      ? `your range has ${pct(f.heroRangeEq)} equity to the ${villName}'s ${pct(f.villRangeEq)}`
      : f.heroRangeEq < f.villRangeEq - 0.03
        ? `the ${villName}'s range has the edge, ${pct(f.villRangeEq)} equity to your ${pct(f.heroRangeEq)}`
        : `the ranges run close (${pct(f.heroRangeEq)} to ${pct(f.villRangeEq)})`;
  const nuts =
    nutRatio > 1.5 ? `and you hold ${nutRatio >= 9 ? 'nearly all' : `${nutRatio.toFixed(1)}×`} the strong hands` : nutRatio < 0.67 ? `but the ${villName} holds more of the strong hands (${pct(f.villNut)} of range vs ${pct(f.heroNut)})` : 'with strong hands split fairly evenly';
  const sumOf = (t: string[]) => n.actions.reduce((a, act, i) => a + (t.includes(act.t) ? f.rangeFreqs[i] : 0), 0);
  const betFreq = sumOf(['bet', 'raise', 'allin']);
  const sizes = n.actions.map((act, i) => (act.t === 'bet' ? `${pct(f.rangeFreqs[i])} at ${act.pct}%` : null)).filter(Boolean);
  const plan = n.actions.some((a) => a.t === 'fold')
    ? `so the whole range folds ${pct(sumOf(['fold']))}, calls ${pct(sumOf(['call']))} and raises ${pct(betFreq)}`
    : `so the whole range bets ${pct(betFreq)} of the time${sizes.length > 1 ? ` (${sizes.join(', ')})` : ''}`;
  const s1 = `On this ${street} (${f.textureLabel} flop) ${adv}, ${nuts}, ${plan}.`;

  let reason: string;
  const isRiver = n.board.length === 5;
  const facing = n.actions.some((a) => a.t === 'fold');
  if (facing) {
    reason =
      f.handEq >= 0.6 ? `it is ahead of most of the betting range (${pct(f.handEq)} equity)`
      : f.handEq >= 0.3 ? `it has ${pct(f.handEq)} equity against the betting range${isRiver ? '' : f.drawy ? ' plus a draw' : ''}, close to the price`
      : `it has only ${pct(f.handEq)} equity against the betting range${f.drawy ? ', even with its draw' : ''}`;
    if (isRiver && f.blockCalls > 0.15) reason += `, and it blocks ${pct(f.blockCalls)} of the value hands`;
  } else {
    reason =
      f.handEq >= 0.7 ? `it is strong (${pct(f.handEq)} equity) and wants calls from worse`
      : f.handEq >= 0.45 ? `it has ${pct(f.handEq)} equity: good, but not strong enough to want a big pot`
      : f.drawy ? `it has a draw with ${pct(f.handEq)} equity, so betting wins folds now and can still improve`
      : isRiver && f.handEq < 0.25 ? `it cannot win at showdown (${pct(f.handEq)}), so it is a bluff or a give-up${f.blockCalls > 0.12 ? `, and it blocks ${pct(f.blockCalls)} of the calls` : ''}${f.blockFolds > 0.15 ? `, though it blocks ${pct(f.blockFolds)} of the folds` : ''}`
      : `it has ${pct(f.handEq)} equity and little to gain from betting`;
  }
  const mix = s.filter((x) => x > 0.15).length > 1;
  const evGap = ev[best] - ev[chosen];
  const s2 = `${heroName} (${f.handDesc.toLowerCase()}): ${reason}; the solver ${mix ? `mixes, mostly ${label(s.indexOf(Math.max(...s)))} (${pct(Math.max(...s))})` : `plays ${label(s.indexOf(Math.max(...s)))}`}${chosen !== best && evGap >= 0.005 ? `, and ${label(chosen)} gives up ${evGap.toFixed(2)}bb` : ''}.`;
  return `${s1} ${s2}`;
}
