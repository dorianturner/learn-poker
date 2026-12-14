// Parses PokerStars and GGPoker No-Limit Hold'em cash hand histories (.txt exports).
// Only used after a session ends: the platform never reads a live table.

export type Street = 'preflop' | 'flop' | 'turn' | 'river';
export interface HHAction {
  street: Street;
  player: string;
  kind: 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'post';
  amount: number; // chips added this action (bb)
  to: number; // total committed this street after the action (bb)
  allIn: boolean;
}
export interface HHHand {
  id: string;
  site: 'PokerStars' | 'GGPoker';
  date: string;
  bb: number; // big blind in currency
  hero: string;
  heroCards: string[];
  heroSeat: string; // UTG HJ CO BTN SB BB
  players: { name: string; seat: number; stack: number; position: string }[];
  board: string[];
  actions: HHAction[];
  heroNetBb: number;
  raw: string;
}

const money = (s: string) => parseFloat(s.replace(/[^0-9.]/g, ''));

export function splitHands(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/\n\s*\n(?=(?:PokerStars|Poker) Hand #)/)
    .map((s) => s.trim())
    .filter((s) => /^(PokerStars|Poker) Hand #/.test(s));
}

/** Positions clockwise from the button for n players (6-max). */
export function positionsFor(n: number): string[] {
  const all = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'];
  if (n >= 6) return all;
  if (n === 2) return ['BTN', 'BB']; // heads-up: button is the small blind; treated as BTN
  // drop early seats first: UTG, then HJ
  const drop = ['UTG', 'HJ', 'CO'].slice(0, 6 - n);
  return all.filter((p) => !drop.includes(p));
}

export function parseHand(raw: string): HHHand | null {
  const lines = raw.split('\n').map((l) => l.trim());
  const head = lines[0];
  const site = head.startsWith('PokerStars') ? 'PokerStars' : 'GGPoker';
  if (!/Hold'em No Limit/i.test(head)) return null;
  const id = head.match(/Hand #([A-Za-z0-9]+)/)?.[1] ?? '';
  const blinds = head.match(/\(([^)]+)\)/)?.[1] ?? '';
  const bbStr = blinds.split('/')[1];
  if (!bbStr) return null;
  const bb = money(bbStr);
  const date = head.match(/(\d{4}\/\d{2}\/\d{2})/)?.[1]?.replace(/\//g, '-') ?? '';
  const btnSeat = parseInt(lines.find((l) => /Seat #\d+ is the button/.test(l))?.match(/Seat #(\d+)/)?.[1] ?? '0', 10);
  const players: HHHand['players'] = [];
  for (const l of lines) {
    const m = l.match(/^Seat (\d+): (.+?) \(([^)]*?)(?: in chips)?\)(?: is sitting out)?$/);
    if (m && !l.includes('folded') && !l.includes('showed') && !l.includes('collected') && !l.includes('mucked')) {
      players.push({ name: m[2], seat: +m[1], stack: money(m[3]) / bb, position: '' });
    }
    if (l.startsWith('*** HOLE CARDS')) break;
  }
  if (players.length < 2) return null;
  players.sort((a, b) => a.seat - b.seat);
  const bi = Math.max(0, players.findIndex((p) => p.seat >= btnSeat && p.seat === btnSeat));
  const pos = positionsFor(players.length);
  for (let k = 0; k < players.length; k++) players[(bi + k) % players.length].position = pos[k];

  const dealt = lines.find((l) => l.startsWith('Dealt to ') && /\[.+\]/.test(l));
  if (!dealt) return null;
  const dm = dealt.match(/^Dealt to (.+?) \[(.+?)\]/)!;
  const hero = dm[1];
  const heroCards = dm[2].split(' ');
  const heroP = players.find((p) => p.name === hero);
  if (!heroP) return null;

  const actions: HHAction[] = [];
  let street: Street = 'preflop';
  const committed = new Map<string, number>();
  let board: string[] = [];
  const total = new Map<string, number>();
  let collected = 0;
  const add = (p: string, x: number) => total.set(p, (total.get(p) ?? 0) + x);
  for (const l of lines) {
    const sm = l.match(/^\*\*\* (FLOP|TURN|RIVER) \*\*\* (.*)$/);
    if (sm) {
      street = sm[1].toLowerCase() as Street;
      committed.clear();
      board = (sm[2].match(/\[([^\]]+)\]/g) ?? []).flatMap((x) => x.slice(1, -1).split(' '));
      continue;
    }
    if (l.startsWith('*** SUMMARY')) break;
    const am = l.match(/^(.+?): (posts small blind|posts big blind|posts the ante|posts small & big blinds|folds|checks|calls|bets|raises) ?(.*)$/);
    if (am) {
      const [, p, verb, rest] = am;
      const nums = (rest.match(/[$€£]?[\d,]*\.?\d+/g) ?? []).map(money);
      const allIn = /all-in/.test(rest);
      const prev = committed.get(p) ?? 0;
      let kind: HHAction['kind'], amount = 0, to = prev;
      if (verb.startsWith('posts')) {
        kind = 'post';
        amount = (nums[0] ?? 0) / bb;
        to = prev + amount;
      } else if (verb === 'folds') kind = 'fold';
      else if (verb === 'checks') kind = 'check';
      else if (verb === 'calls') {
        kind = 'call';
        amount = (nums[0] ?? 0) / bb;
        to = prev + amount;
      } else if (verb === 'bets') {
        kind = 'bet';
        amount = (nums[0] ?? 0) / bb;
        to = prev + amount;
      } else {
        kind = 'raise';
        to = (nums[1] ?? nums[0] ?? 0) / bb;
        amount = to - prev;
      }
      committed.set(p, to);
      add(p, amount);
      actions.push({ street, player: p, kind, amount, to, allIn });
      continue;
    }
    const ret = l.match(/^Uncalled bet \(([^)]+)\) returned to (.+)$/);
    if (ret && ret[2] === hero) add(hero, -money(ret[1]) / bb);
    else if (ret) add(ret[2], -money(ret[1]) / bb);
    const col = l.match(/^(.+?) collected ([$€£]?[\d,.]+) from/);
    if (col && col[1] === hero) collected += money(col[2]) / bb;
  }
  // GGPoker and Stars both list winnings in the summary too; use them if the body had none
  if (collected === 0) {
    for (const l of lines.slice(lines.findIndex((x) => x.startsWith('*** SUMMARY')))) {
      const w = l.match(/^Seat \d+: (.+?) (?:\(.+?\) )*(?:showed \[.+?\] and )?(?:won|collected) \(([^)]+)\)/);
      if (w && w[1] === hero) collected += money(w[2]) / bb;
    }
  }
  const heroNetBb = Math.round((collected - (total.get(hero) ?? 0)) * 100) / 100;
  return { id, site, date, bb, hero, heroCards, heroSeat: heroP.position, players, board, actions, heroNetBb, raw };
}

export function parseFile(text: string): { hands: HHHand[]; skipped: number } {
  const chunks = splitHands(text);
  const hands: HHHand[] = [];
  let skipped = 0;
  for (const c of chunks) {
    try {
      const h = parseHand(c);
      if (h) hands.push(h);
      else skipped++;
    } catch {
      skipped++;
    }
  }
  return { hands, skipped };
}
