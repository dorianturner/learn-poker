'use client';
// Views for the postflop games. Dealing, judging and saving live in lib/games/postflop.ts.
import { CFG, postflopEngine, splitHand, type PostflopCfg, type PostflopQ } from '@/lib/games/postflop';
import type { ScenarioMeta, SolvedNode } from '@/lib/solutions';
import { FLOP_CLASS_LABEL, TURN_CLASS_LABEL } from '@/lib/poker/texture';
import { ActionBar } from '../ActionBar';
import { Table } from '../Table';
import type { GameImpl } from '../types';

export type { PostflopQ } from '@/lib/games/postflop';
export { splitHand } from '@/lib/games/postflop';

export function PostflopView({ q, submit, locked, cfg }: { q: PostflopQ; submit: (a: unknown) => void; locked: boolean; cfg: { story: (n: SolvedNode, sc?: ScenarioMeta) => string; speech: (n: SolvedNode) => string } }) {
  const n = q.node;
  const heroBet = n.player === 'ip' ? n.bets[1] : n.bets[0];
  const villBet = n.player === 'ip' ? n.bets[0] : n.bets[1];
  const keys = ['1', '2', '3', '4'];
  return (
    <>
      {q.villainNote ? <div className="villain-card"><b>Villain:</b> {q.villainNote}</div> : null}
      <Table
        hero={q.names.hero}
        villain={q.names.vill}
        heroCards={splitHand(n.hero.hands[q.heroIdx])}
        board={n.board}
        pot={n.pot}
        heroStack={q.names.stack - heroBet}
        villStack={q.names.stack - villBet}
        speech={cfg.speech(n)}
        headsUp={q.key.startsWith('hu-')}
      />
      <p className="meta" style={{ textAlign: 'center', margin: 0 }}>{cfg.story(n, q.scenario)}</p>
      <ActionBar
        enabled={!locked}
        actions={q.offered.map((i, k) => {
          const a = n.actions[i];
          const alt = a.t === 'fold' ? ['F'] : a.t === 'raise' || a.t === 'allin' ? ['R'] : a.t === 'check' ? ['X'] : a.t === 'call' ? ['C'] : [];
          const label = a.t === 'bet' ? `${a.label} · ${a.to}bb` : a.label;
          return { label, key: keys[k], alt, onPress: () => submit(i) };
        })}
      />
    </>
  );
}

function makeGame(cfg: PostflopCfg, keys: { key: string; label: string }[]): GameImpl<PostflopQ> {
  return {
    ...postflopEngine(cfg),
    keys,
    View(props) {
      return <PostflopView {...props} cfg={cfg} />;
    },
  };
}

// Key caps for the intro screen; the buttons themselves show the solve's sizes.
const BET_KEYS = [{ key: '1', label: 'Check' }, { key: '2', label: 'Small bet' }, { key: '3', label: 'Big bet' }];
const DEFEND_KEYS = [{ key: '1 / F', label: 'Fold' }, { key: '2', label: 'Call' }, { key: '3 / R', label: 'Raise' }];

export const btnVsBbFlop = makeGame(CFG.btnVsBbFlop, BET_KEYS);
export const huCbet = makeGame(CFG.huCbet, BET_KEYS);
export const huDefend = makeGame(CFG.huDefend, DEFEND_KEYS);
export const threeBetPotFlop = makeGame(CFG.threeBetPotFlop, BET_KEYS);
export const bbVsCbet = makeGame(CFG.bbVsCbet, DEFEND_KEYS);
export const barrelOrGiveUp = makeGame(CFG.barrelOrGiveUp, BET_KEYS);
export const riverBluff = makeGame(CFG.riverBluff, BET_KEYS);
export const bluffCatcher = makeGame(CFG.bluffCatcher, [{ key: '1 / F', label: 'Fold' }, { key: '2 / C', label: 'Call' }]);

export const POSTFLOP_LABELS = { FLOP_CLASS_LABEL, TURN_CLASS_LABEL };
