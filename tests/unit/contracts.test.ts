// Contracts between the curriculum, the game registry, the solver data, progress
// derivation and the Mistake bank. Each test pins one fix from the architecture review.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { ALL_GAMES, GAMES, GATE_STAGES, STAGES, gameById, isPlayable } from '@/content/curriculum';
import { SOLVED } from '@/content/solved';
import { SPOTS } from '@/content/spots';
import { computeGates, derive, nextStep, openMistakes, stageStatuses } from '@/lib/progress/derive';
import { emptyProgress, type Decision, type Round } from '@/lib/progress/types';
import { CLEAN_EV, MISTAKE_EV } from '@/lib/scoring';
import { hasLoader } from '@/components/game/registry';
import { CFG, postflopEngine, type PostflopQ } from '@/lib/games/postflop';
import type { Manifest, SolutionsPort, SolvedNode } from '@/lib/solutions';

const dir = 'public/solutions';
const hasData = fs.existsSync(`${dir}/manifest.json.gz`);
const readGz = <T,>(f: string): T => JSON.parse(zlib.gunzipSync(fs.readFileSync(`${dir}/${f}`)).toString()) as T;

const t0 = new Date(2026, 11, 1, 12).getTime();
let n = 0;
const dec = (over: Partial<Decision>): Decision => ({
  id: `d${n++}`, roundId: 'r', game: 'btn-vs-bb-flop', spot: 'btn-vs-bb-flop:high-dry', hand: 'AsKd on Kh7c2d', action: 'Check', evLost: 0, correct: null, ms: 1000, mode: 'path', at: t0, ...over,
});
const round = (game: string, over: Partial<Round> = {}): Round => ({ id: `r${n++}`, game, mode: 'path', score: null, grade: 'A', evLost: 0, n: 10, at: t0, ...over });

describe('curriculum and solver data agree', () => {
  it.skipIf(!hasData)('solved-scenarios.json lists exactly the manifest scenarios (re-run npm run solutions)', () => {
    const m = readGz<Manifest>('manifest.json.gz');
    expect([...SOLVED].sort()).toEqual(Object.keys(m.scenarios).sort());
  });
  it('every solver game names the scenarios it deals from', () => {
    for (const g of ALL_GAMES) if ('needsSolutions' in g && g.needsSolutions) expect('scenarios' in g && g.scenarios.length, g.id).toBeTruthy();
  });
  it('hides a game until one of its scenarios is solved, with its spots', () => {
    for (const g of ALL_GAMES) {
      const shown = !!gameById(g.id);
      expect(shown, g.id).toBe(isPlayable(g));
      if (!shown) {
        expect(SPOTS.some((s) => s.game === g.id), g.id).toBe(false);
        expect(STAGES.some((s) => s.games.includes(g.id)), g.id).toBe(false);
      }
    }
    if (!SOLVED.has('hu-srp')) expect(gameById('hu-cbet')).toBeUndefined();
  });
  it('every playable game has a module', () => {
    for (const g of GAMES) if (g.id !== 'whats-the-play') expect(hasLoader(g.id), g.id).toBe(true);
    expect(hasLoader('no-such-game')).toBe(false);
  });
});

describe('gates come from the curriculum', () => {
  it('has a gate for every stage with games, Exploits and Heads-up included', () => {
    expect(GATE_STAGES).toEqual(STAGES.filter((s) => s.games.length).map((s) => s.n));
    expect(GATE_STAGES).toContain(6);
    expect(GATE_STAGES).toContain(8);
  });
  it('passes the Exploits and Heads-up stages when their games hit target', () => {
    const rounds = [...STAGES.find((s) => s.n === 6)!.games, ...STAGES.find((s) => s.n === 8)!.games].map((g) => round(g));
    const gates = computeGates(rounds, []);
    expect(gates.find((g) => g.gate === 6)!.passed).toBe(true);
    expect(gates.find((g) => g.gate === 8)!.passed).toBe(true);
    expect(stageStatuses(gates).get(8)).toBe('passed');
  });
});

describe('next step', () => {
  it('keeps a heads-up player in the Heads-up stage', () => {
    const d = derive({ ...emptyProgress(), rounds: [round('hu-preflop')] });
    expect(d.current).toBe(1);
    const next = nextStep(d, 'hu-preflop');
    // the stage's note first, then its other games; never a Foundations step
    expect(next.id === 'heads-up-basics' || STAGES.find((s) => s.n === 8)!.games.includes(next.id) || next.id === 'whats-the-play').toBe(true);
    expect(next.id).not.toBe('hu-preflop');
  });
});

describe('views only see spots of playable games', () => {
  it('drops spots of removed games from derived state', () => {
    const d = derive({ ...emptyProgress(), decisions: [dec({ game: 'co-vs-bb-flop', spot: 'co-vs-bb-flop:paired', evLost: 1 }), dec({})] });
    expect([...d.spots.keys()]).toEqual(['btn-vs-bb-flop:high-dry']);
  });
});

describe('Mistake bank', () => {
  const isMistake = (x: Decision) => (x.evLost ?? 0) >= MISTAKE_EV || x.correct === false;
  it('keeps one entry per spot and hand, and a clean replay resolves it', () => {
    const a = dec({ evLost: 0.8, detail: { q: 1 }, at: t0 });
    const b = dec({ evLost: 0.6, detail: { q: 1 }, at: t0 + 1000 }); // same spot and hand again
    expect(openMistakes([a, b], isMistake).map((x) => x.id)).toEqual([b.id]);
    const wrongReplay = dec({ evLost: 0.9, replayOf: b.id, at: t0 + 2000 });
    expect(openMistakes([a, b, wrongReplay], isMistake).map((x) => x.id)).toEqual([b.id]);
    const cleanReplay = dec({ evLost: CLEAN_EV / 2, replayOf: b.id, at: t0 + 3000 });
    expect(openMistakes([a, b, wrongReplay, cleanReplay], isMistake)).toEqual([]);
  });
  it('a later clean play of the same spot and hand resolves older saves', () => {
    const a = dec({ evLost: 0.8, detail: { q: 1 }, at: t0 });
    const clean = dec({ evLost: 0, at: t0 + 5000 });
    expect(openMistakes([a, clean], isMistake)).toEqual([]);
  });
});

describe.skipIf(!hasData)('postflop engine through a solutions port', () => {
  const m = hasData ? readGz<Manifest>('manifest.json.gz') : (null as unknown as Manifest);
  const files = new Map<string, string>();
  const port: SolutionsPort & { rebuild: () => void } = {
    manifest: async () => m,
    node: async (f) => {
      if (!fs.existsSync(`${dir}/${f}`)) throw new Error(`missing ${f}`);
      return readGz<SolvedNode>(f);
    },
    rebuild() {
      // a solver data rebuild renames every file (new content hashes) and may reorder hands
      for (const r of m.spots) {
        const nf = `renamed-${r[1]}`;
        files.set(nf, r[1]);
        r[1] = nf;
      }
      port.node = async (f) => {
        const node = readGz<SolvedNode>(files.get(f) ?? f);
        const order = node.hero.hands.map((_, i) => i).reverse();
        const re = <T,>(xs: T[]) => order.map((i) => xs[i]);
        return { ...node, hero: { hands: re(node.hero.hands), w: re(node.hero.w), eq: re(node.hero.eq), s: re(node.hero.s), ev: re(node.hero.ev) } };
      };
    },
  };
  let q: PostflopQ;
  const engine = postflopEngine(CFG.btnVsBbFlop, port);
  beforeAll(async () => {
    let seed = 7;
    q = (await engine.make({ rand: () => ((seed = (seed * 16807) % 2147483647) / 2147483647), mode: 'practice', index: 0 }))!;
  });
  it('deals only from solved scenarios', async () => {
    expect(q).toBeTruthy();
    expect(SOLVED.has(q.key.split('/')[0])).toBe(true);
    const spots = await engine.available!();
    expect(spots.length).toBeGreaterThan(0);
  });
  it('saves stable ids and replays the same hand after the data is rebuilt', async () => {
    const saved = engine.serialize!(q) as { key: string; hand: string };
    expect(saved).toEqual({ v: 2, key: q.key, hand: q.node.hero.hands[q.heroIdx], spot: q.spot });
    port.rebuild();
    const back = (await engine.restore!(saved))!;
    expect(back).toBeTruthy();
    expect(back.node.hero.hands[back.heroIdx]).toBe(saved.hand);
    expect(back.heroIdx).not.toBe(q.heroIdx); // the index moved, the hand did not
  });
  it('refuses an old save whose file no longer exists instead of replaying a wrong hand', async () => {
    const legacy = { file: 'gone.json.gz', key: q.key, spot: q.spot, heroIdx: q.heroIdx, offered: q.offered };
    expect(await engine.restore!(legacy)).toBeNull();
  });
});

describe.skipIf(!hasData)('hand-history import uses solved stand-ins', () => {
  beforeAll(() => {
    vi.stubGlobal('fetch', async (url: string) => {
      const f = url.replace(/^\/solutions\//, '');
      if (!fs.existsSync(`${dir}/${f}`)) return new Response(null, { status: 404 });
      return new Response(fs.readFileSync(`${dir}/${f}`));
    });
  });
  const UTG = `PokerStars Hand #250000000777:  Hold'em No Limit ($0.10/$0.25 USD) - 2026/12/12 20:15:03 CET [2026/12/12 14:15:03 ET]
Table 'Alpha II' 6-max Seat #1 is the button
Seat 1: villainA ($25.00 in chips)
Seat 2: villainB ($25.00 in chips)
Seat 3: villainC ($25.00 in chips)
Seat 4: Hero ($25.00 in chips)
Seat 5: villainD ($25.00 in chips)
Seat 6: villainE ($25.00 in chips)
villainB: posts small blind $0.10
villainC: posts big blind $0.25
*** HOLE CARDS ***
Dealt to Hero [Ah Kh]
Hero: raises $0.38 to $0.63
villainD: folds
villainE: folds
villainA: folds
villainB: folds
villainC: calls $0.38
*** FLOP *** [Kd 8s 3h]
villainC: checks
Hero: bets $0.45
villainC: folds
Uncalled bet ($0.45) returned to Hero
Hero collected $1.36 from pot
*** SUMMARY ***
Total pot $1.36 | Rake $0
Board [Kd 8s 3h]
Seat 4: Hero collected ($1.36)
`;
  it('scores an UTG open, BB call, c-bet against the nearest solved opener', async () => {
    const { parseFile } = await import('@/lib/hh/parse');
    const { scoreHand } = await import('@/lib/hh/score');
    const { hands } = parseFile(UTG);
    expect(hands[0].heroSeat).toBe('UTG');
    const r = await scoreHand(hands[0]);
    const flop = r.decisions.find((x) => x.street === 'flop');
    expect(flop, JSON.stringify(r.unmatched)).toBeTruthy();
    expect(flop!.game).toBe('btn-vs-bb-flop');
    if (!SOLVED.has('utg-bb-srp')) expect(flop!.note).toMatch(/standing in for utg-bb-srp/);
  });
});
