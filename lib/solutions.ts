// Loads solver output on demand: a gzipped manifest, then one gzipped file per node.
// Files are immutable (content-hashed) and cached by the service worker.

export interface ScenarioMeta {
  id: string; title: string; ip: string; oop: string; preflop: string; pot_bb: number; stack_bb: number;
  sizes: Record<string, string>; ranges: { oop: string; ip: string }; solver: string; rake: string; flop?: string;
}
export type SpotRow = [key: string, file: string, flopClass: string, turnClass: string | null, heroEq: number, freqs: number[]];
export interface FlopInfo {
  scenario: string; flop: string; flopClass: string; exploitability: number;
  root: { heroEq: number; villEq: number; heroNut: number; villNut: number; freqs: number[]; heroCombos: number; villCombos: number } | null;
  turnSort: { avg: number; cards: [string, number][] } | null;
}
export interface Manifest { v: number; generated: string; scenarios: Record<string, ScenarioMeta>; flops: FlopInfo[]; spots: SpotRow[] }

export interface NodeAction { t: string; label: string; pct: number | null; to?: number }
export interface SolvedNode {
  scenario: string; flop: string; line: string; player: 'ip' | 'oop'; board: string[]; pot: number; bets: [number, number];
  actions: NodeAction[];
  hero: { hands: string[]; w: number[]; eq: number[]; s: number[][]; ev: number[][] };
  villain: { hands: string[]; w: number[]; eq: number[] };
  agg: { heroEq: number; villEq: number; heroNut: number; villNut: number; freqs: number[] };
  exploitability: number;
}

async function gunzipJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  // Some servers decompress transparently; detect by the gzip magic bytes.
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(ds).text()) as T;
  }
  return JSON.parse(new TextDecoder().decode(buf)) as T;
}

let manifestP: Promise<Manifest | null> | null = null;
export function loadManifest(): Promise<Manifest | null> {
  manifestP ??= gunzipJson<Manifest>('/solutions/manifest.json.gz').catch(() => {
    manifestP = null;
    return null;
  });
  return manifestP;
}

const nodeCache = new Map<string, Promise<SolvedNode>>();
export function loadNode(file: string): Promise<SolvedNode> {
  if (!nodeCache.has(file)) {
    const p = gunzipJson<SolvedNode>(`/solutions/${file}`);
    p.catch(() => nodeCache.delete(file));
    nodeCache.set(file, p);
  }
  return nodeCache.get(file)!;
}

export const spotScenario = (row: SpotRow) => row[0].split('/')[0];
export const spotFlop = (row: SpotRow) => row[0].split('/')[1];
export const spotLine = (row: SpotRow) => row[0].split('/')[2];

export function metaLine(m: ScenarioMeta | undefined, n: SolvedNode): string {
  if (!m) return '';
  return `Solved: ${m.title}, ${m.stack_bb}bb effective, ${m.pot_bb}bb pot on the flop. Sizes: flop ${m.sizes.flop_ip}${m.sizes.flop_oop_raise ? `, raise ${m.sizes.flop_oop_raise}` : ''}; turn ${m.sizes.turn_ip}; river ${m.sizes.river_ip}. Preflop ranges: approximate equilibrium charts. No rake. Exploitability ${n.exploitability}% of the pot.`;
}

/** What game engines need from solver data. The default reads the shipped files; tests pass a fake. */
export interface SolutionsPort {
  manifest(): Promise<Manifest | null>;
  node(file: string): Promise<SolvedNode>;
}
export const solutions: SolutionsPort = { manifest: loadManifest, node: loadNode };

/** The manifest row for a stable spot key (scenario/flop/line). Files are content-hashed and change on a rebuild; keys do not. */
export const rowByKey = (m: Manifest, key: string) => m.spots.find((r) => r[0] === key);
