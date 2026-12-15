// Preflop "why" built from numbers: the solved strategy and EVs, equity against
// the villain's range, the price, fold equity from the villain's reply chart,
// blockers, and where the hand sits in its chart. No sentence is free text alone.
import { chartById, strategyFor } from '@/lib/poker/preflop';
import { RANKS } from '@/lib/poker/cards';
import { ALL_CLASSES, classCombos, type HandClass, type Range } from '@/lib/poker/range';
import { actionShares, foldThrough, lineRange, reachOf, replyReach, seatName, type Situation } from '@/lib/poker/situations';

export interface PreflopData {
  /** chart id -> action -> EV in bb per class (ALL_CLASSES order), from the start of the hand. Heads-up only. */
  ev: Record<string, Record<string, number[]>>;
  eq: number[];
  pairs: number[];
}

let cached: Promise<PreflopData> | null = null;
/** Equity tables (about 300 KB) and the heads-up EVs: loaded only by the pages that explain hands. */
export function loadPreflopData(): Promise<PreflopData> {
  cached ??= Promise.all([import('@/data/preflop/hu-ev.json'), import('@/data/preflop/equity.json')]).then(([b, e]) => ({
    ev: b.default.ev as PreflopData['ev'],
    eq: e.default.eq as number[],
    pairs: e.default.pairs as number[],
  }));
  return cached;
}

const IDX = new Map(ALL_CLASSES.map((h, i) => [h, i]));
const N = ALL_CLASSES.length;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const bb = (x: number) => `${Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2)}bb`;

export const ACTION_WORD: Record<string, string> = { fold: 'fold', call: 'call', raise: 'raise', limp: 'limp', check: 'check', '3bet': '3-bet', '4bet': '4-bet', '5bet': 'go all-in', allin: 'go all-in' };
/** third person: "3-bets", "goes all-in" */
/** an action as the object of "less than": "going all-in", "call" */
const actionNoun = (a: string) => (a === 'allin' || a === '5bet' ? 'going all-in' : ACTION_WORD[a]);
export const actionVerb = (a: string) => (a === 'allin' || a === '5bet' ? 'goes all-in' : `${ACTION_WORD[a]}s`);
export const ACTION_NAME: Record<string, string> = { fold: 'Fold', call: 'Call', raise: 'Raise', limp: 'Limp', check: 'Check', '3bet': '3-bet', '4bet': '4-bet', '5bet': 'All-in', allin: 'All-in' };
const AGGRO = new Set(['raise', '3bet', '4bet', '5bet', 'allin']);

export function evOf(d: PreflopData, chart: string, hc: HandClass, action: string): number {
  return d.ev[chart]?.[action]?.[IDX.get(hc)!] ?? 0;
}
export const hasEv = (d: PreflopData, chart: string) => !!d.ev[chart];

/** All-in equity of a class against a weighted range, with card removal. */
export function equityVs(d: PreflopData, hc: HandClass, r: Range): number {
  const i = IDX.get(hc)!;
  let w = 0, e = 0;
  for (let j = 0; j < N; j++) {
    const f = r[ALL_CLASSES[j]] ?? 0;
    if (!f) continue;
    const k = f * d.pairs[i * N + j];
    w += k;
    e += k * d.eq[i * N + j];
  }
  return w ? e / w : 0.5;
}

/** Share of a range's combos that this class removes (averaged over its combos). */
function blocked(d: PreflopData, hc: HandClass, r: Range): number {
  const i = IDX.get(hc)!;
  let all = 0, live = 0;
  for (let j = 0; j < N; j++) {
    const f = r[ALL_CLASSES[j]] ?? 0;
    if (!f) continue;
    all += f * classCombos(ALL_CLASSES[j]);
    live += (f * d.pairs[i * N + j]) / classCombos(hc);
  }
  return all ? 1 - live / all : 0;
}
function avgBlocked(d: PreflopData, r: Range): number {
  let s = 0;
  for (const h of ALL_CLASSES) s += blocked(d, h, r) * classCombos(h);
  return s / 1326;
}

const RANK_WORD: Record<string, [string, string]> = {
  A: ['ace', 'aces'], K: ['king', 'kings'], Q: ['queen', 'queens'], J: ['jack', 'jacks'], T: ['ten', 'tens'], '9': ['nine', 'nines'],
  '8': ['eight', 'eights'], '7': ['seven', 'sevens'], '6': ['six', 'sixes'], '5': ['five', 'fives'], '4': ['four', 'fours'], '3': ['three', 'threes'], '2': ['deuce', 'deuces'],
};
const RANKS_DESC = [...RANKS].reverse();
const rv = (c: string) => RANKS.indexOf(c); // A = 12

/** What kind of hand this is, and what it is good at. */
export function describeHand(hc: HandClass): string {
  const a = hc[0], b = hc[1];
  if (hc.length === 2) {
    const r = rv(a);
    if (r >= 10) return `${hc} is a premium pair: it is ahead of almost every range and wants to build a big pot.`;
    if (r >= 8) return `${hc} is a strong pair: usually best before the flop, but often facing an overcard after it.`;
    if (r >= 4) return `${hc} is a middle pair: it wins small pots unimproved and big ones when it flops a set.`;
    return `${hc} is a small pair: it rarely wins without a set (about 1 flop in 8.5), so it needs a good price or deep stacks behind.`;
  }
  const suited = hc[2] === 's';
  const gap = rv(a) - rv(b) - 1;
  if (a === 'A') {
    if (rv(b) >= 10) return `${hc} is a big ace: it dominates weaker aces and kings${suited ? ', and makes the nut flush' : ''}.`;
    if (rv(b) >= 8) return `${hc} is a good ace: strong against wide ranges, but dominated by AK and AQ against tight ones.`;
    if (suited && rv(b) <= 3) return `${hc} is a suited wheel ace: it can make the nut flush and a five-high straight, and its ace blocks AA and AK.`;
    if (suited) return `${hc} is a suited ace with a weak kicker: the ace blocks strong hands and the flush draw is the nuts, but top pair is often outkicked.`;
    return `${hc} is an offsuit ace with a weak kicker: it makes top pair with a bad kicker, so it plays best when few players are left.`;
  }
  if (rv(b) >= 8) return `${hc} is ${suited ? 'a suited' : 'an offsuit'} broadway hand: two high cards that make strong top pairs${suited ? ' and straights and flushes' : ', but it is often dominated by bigger broadways'}.`;
  if (suited && gap === 0) return `${hc} is a suited connector: it rarely makes top pair, but makes straights and flushes that win big pots, so it likes position and a cheap price.`;
  if (suited && gap === 1) return `${hc} is a suited one-gapper: like a connector, it wins mostly with straights and flushes.`;
  if (suited) return `${hc} is a suited ${RANK_WORD[a][0]} with a low kicker: the flush draw gives it equity, but its pairs are weak.`;
  if (gap <= 1 && rv(a) >= 4) return `${hc} is an offsuit connector: without the flush it has little to fall back on, so it needs a cheap spot.`;
  return `${hc} is a weak offsuit hand: it makes second-best pairs and loses big pots, so it is the first kind of hand to fold.`;
}

/** The hand's row of the chart: where the action changes. */
export function familyLine(s: Situation, hc: HandClass): string {
  const chart = chartById(s.id);
  const reach = reachOf(s);
  let name: string;
  let members: HandClass[];
  if (hc.length === 2) {
    name = 'Pairs';
    members = RANKS_DESC.map((r) => r + r);
  } else {
    const a = hc[0], k = hc[2];
    name = `${k === 's' ? 'Suited' : 'Offsuit'} ${RANK_WORD[a][1]}`;
    members = RANKS_DESC.filter((r) => rv(r) < rv(a)).map((r) => a + r + k);
  }
  const tag = (h: HandClass) => {
    if ((reach[h] ?? 0) < 0.05) return 'out';
    const st = strategyFor(chart, h);
    const top = Object.entries(st).sort((x, y) => y[1] - x[1])[0];
    return top[1] >= 0.6 ? top[0] : 'mix';
  };
  const runs: { tag: string; from: HandClass; to: HandClass }[] = [];
  for (const h of members) {
    const t = tag(h);
    const last = runs[runs.length - 1];
    if (last && last.tag === t) last.to = h;
    else runs.push({ tag: t, from: h, to: h });
  }
  const word = (t: string) => (t === 'out' ? 'never get here' : t === 'mix' ? 'mix' : ACTION_WORD[t]);
  const one = (r: { from: string; to: string }) => (r.from === r.to ? r.from : `${r.from}–${r.to}`);
  return `${name} here: ${runs.map((r) => `${one(r)} ${word(r.tag)}`).join(' · ')}.`;
}

export interface PreflopWhy {
  /** chart frequencies, fold included */
  freqs: Record<string, number>;
  /** EV of each action in bb from the start of the hand (heads-up only; null for the 6-max charts) */
  evs: Record<string, number> | null;
  /** the best play: highest EV, or the chart's most frequent action */
  best: string;
  /** whole-range plan at this spot */
  range: string;
  hand: string;
  /** one line per action: what it costs and gets */
  perAction: Record<string, string>;
  family: string;
  /** set when the chart mixes two actions */
  mixed: string | null;
}

export function explain(d: PreflopData, s: Situation, hc: HandClass): PreflopWhy {
  const chart = chartById(s.id);
  const freqs = strategyFor(chart, hc);
  const evs = hasEv(d, s.id) ? Object.fromEntries(s.actions.map((a) => [a, evOf(d, s.id, hc, a)])) : null;
  const best = evs
    ? s.actions.reduce((b, a) => (evs[a] > evs[b] ? a : b), s.actions[0])
    : s.actions.reduce((b, a) => ((freqs[a] ?? 0) > (freqs[b] ?? 0) ? a : b), s.actions[0]);
  const shares = actionShares(s.id, reachOf(s));
  const vill = s.villain ? seatName(s.villain) : '';
  const villR = s.villainRange.length ? lineRange(s.villainRange) : null;
  const src = s.table === 'hu' ? 'the solver' : 'the chart';

  // whole range
  const plan = s.actions.filter((a) => (shares[a] ?? 0) >= 0.005).map((a) => `${actionVerb(a)} ${pct(shares[a])}`);
  const who = s.table === 'hu' ? `the ${s.hero}` : s.hero === 'UTG' ? 'UTG' : `the ${seatName(s.hero)}`;
  let range: string;
  if (s.group === 'open') {
    const ft = foldThrough(s);
    range = s.table === 'hu'
      ? `Heads-up the button plays almost every hand: it ${plan.join(', ')}. The big blind folds ${pct(ft)} to a raise.`
      : `First in, ${who} ${plan.join(' and ')} of hands. ${s.behind.length} player${s.behind.length === 1 ? '' : 's'} left to act${s.hero === 'BTN' ? ', and only the blinds, who are out of position after the flop' : ''}; everyone folds about ${pct(ft)} of the time, which wins the 1.5bb blinds at once.`;
  } else {
    const of = s.group === 'vs-open' && s.table === '6max' ? `${who[0].toUpperCase()}${who.slice(1)}` : `Of the hands that get here, ${who}`;
    const posNote = s.heroIP === null || s.group === 'vs-allin' ? '' : s.heroIP ? ' You will be in position after the flop.' : ' You will be out of position after the flop, which makes every call worth less.';
    const flatNote = s.table === '6max' && s.group === 'vs-open' && s.hero !== 'BB' && (shares.call ?? 0) < 0.005
      ? ' With players still to act behind you, a flat call invites a squeeze and plays a capped range, so this seat 3-bets or folds.'
      : s.hero === 'BB' && s.group === 'vs-open' ? ' You already have 1bb in and close the action, so the price is good.' : '';
    range = `${of} ${plan.join(', ')}.${flatNote}${posNote}`;
  }

  // per action
  const perAction: Record<string, string> = {};
  const vsVill = villR ? equityVs(d, hc, villR) : null;
  for (const a of s.actions) {
    let tail: string;
    if (evs) {
      const diff = evs[a] - evs[best];
      const gain = evs[a] - (evs.fold ?? evs[a]);
      tail = a === best ? (a === 'fold' || Math.abs(gain) < 0.005 ? 'Best play.' : `Best play: ${bb(gain)} more than folding.`) : `Earns ${bb(-diff)} less than ${actionNoun(best)}.`;
    } else {
      const f = freqs[a] ?? 0;
      tail = f >= 0.995 ? 'The chart always does this.' : f <= 0.005 ? 'The chart never does this.' : `The chart does this ${pct(f)} of the time.`;
    }
    let line = '';
    if (a === 'fold') {
      const sunk = evs ? -(evs.fold ?? 0) : s.invested;
      line = sunk < 0.01 ? 'Folding costs nothing: you have not put anything in.' : `Folding loses the ${bb(sunk)} already in and nothing more.`;
    } else if (a === 'call' || a === 'limp' || a === 'check') {
      if (a === 'check') line = `Checking sees a free flop with ${pct(vsVill ?? 0.5)} equity against the limping range.`;
      else if (a === 'limp' && s.table === '6max') {
        line = s.hero === 'SB'
          ? `Limping (completing to 1bb) lets the big blind check and see a flop with any two cards, or raise you while you are out of position. Some published charts do limp a part of the small blind range; these charts raise or fold instead, which wins the pot at once ${pct(foldThrough(s))} of the time.`
          : `Limping (calling 1bb first in) wins nothing at once, invites the players behind to raise or call cheaply, and gives up the initiative. Raise the hands worth playing and fold the rest.`;
      } else if (a === 'limp') {
        const iso = actionShares('hu-bb-vs-limp', lineRange([{ chart: 'hu-sb-open', action: 'limp' }]));
        line = `Limping puts in ${bb(s.toCall)} more; the big blind checks ${pct(iso.check ?? 0)} and raises ${pct(iso.raise ?? 0)} of the time against limps, so weak hands still see cheap flops.`;
      } else {
        const need = s.toCall / s.potIfCall;
        const allIn = s.group === 'vs-allin' || s.potIfCall >= 199;
        line = `Calling ${s.toCall}bb to make ${/^(8|11|18|8\d)(\.|$)/.test(String(s.potIfCall)) ? 'an' : 'a'} ${s.potIfCall}bb pot needs ${pct(need)} equity; ${hc} has ${pct(vsVill ?? 0.5)} against the ${vill}'s range${allIn ? ', and with no more betting that is all that counts' : s.heroIP ? ', and in position it keeps more of it' : ', but out of position it realises less of that'}.`;
      }
    } else if (AGGRO.has(a)) {
      const reply = s.replies[a];
      const jam = a === 'allin' || a === '5bet';
      if (jam && !reply) {
        const win = s.pot;
        line = `Going all-in risks ${bb(100 - s.invested)} more to win the ${bb(win)} in the pot. The hands you beat fold and the hands that call have you beaten or flipping${villR ? `: ${hc} has ${pct(vsVill ?? 0.5)} against the ${vill}'s whole range, and less against the part that calls` : ''}. A smaller raise gets the same folds for far less.`;
      } else if (s.group === 'open' && s.table === '6max') {
        const bbDef = lineRange([{ chart: `bb-vs-${s.hero.toLowerCase()}`, action: 'call' }]);
        line = `Raising wins the blinds ${pct(foldThrough(s))} of the time; when the big blind calls, ${hc} has ${pct(equityVs(d, hc, bbDef))} against its calling range.`;
      } else if (reply) {
        const rr = replyReach(reply);
        const resp = actionShares(reply.chart, rr);
        const rc = chartById(reply.chart);
        const cont: Range = Object.fromEntries(ALL_CLASSES.map((h) => [h, (rr[h] ?? 0) * (1 - strategyFor(rc, h).fold)]));
        const reraise = Object.keys(resp).filter((k) => AGGRO.has(k) && (resp[k] ?? 0) > 0.005);
        const parts = [`folds ${pct(resp.fold ?? 0)}`, `calls ${pct(resp.call ?? resp.check ?? 0)}`, ...reraise.map((k) => `${actionVerb(k)} ${pct(resp[k])}`)];
        line = `${s.sizes[a] ?? ACTION_NAME[a]}: the ${vill} ${parts.join(', ')}; against the hands that ${jam ? 'call' : 'continue'} ${hc} has ${pct(equityVs(d, hc, cont))}.`;
        const bl = blocked(d, hc, cont), base = avgBlocked(d, cont);
        if (bl - base >= 0.04) line += ` Its cards remove ${pct(bl)} of those hands (a typical hand removes ${pct(base)}), so the ${vill} folds more often.`;
      } else if (villR) {
        line = `${s.sizes[a] ?? ACTION_NAME[a]}: ${hc} has ${pct(vsVill ?? 0.5)} against the ${vill}'s range here, and the ${vill} may still fold its bluffs.`;
      }
    }
    perAction[a] = `${line} ${tail}`.trim();
  }

  // mixes
  const strong = s.actions.filter((a) => (freqs[a] ?? 0) >= 0.15);
  let mixed: string | null = null;
  if (strong.length > 1) {
    const list = strong.map((a) => `${a === 'allin' || a === '5bet' ? 'all-in' : ACTION_WORD[a]} ${pct(freqs[a])}`).join(' and ');
    if (evs) {
      const gap = Math.max(...strong.map((a) => evs[a])) - Math.min(...strong.map((a) => evs[a]));
      mixed = `The solver mixes ${list}: ${gap < 0.05 ? `they earn within ${bb(gap)} of each other, so either is fine` : `${actionNoun(best)[0].toUpperCase()}${actionNoun(best).slice(1)} earns ${bb(gap)} more here, but the mix keeps the range balanced`}.`;
    } else {
      mixed = `The chart mixes ${list}: the plays earn about the same, so either counts as right. At the table, split by suit: take the smaller share with one suit (say, spades) and the larger with the rest.`;
    }
  }
  void src;
  return { freqs, evs, best, range, hand: describeHand(hc), perAction, family: familyLine(s, hc), mixed };
}
