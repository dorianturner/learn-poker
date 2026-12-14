// Which solver scenarios ship with this build. scripts/build-solutions.ts writes
// solved-scenarios.json next to the manifest, and a unit test checks they agree.
// Games, the hand-history importer and the offline cache all ask here.
import SOLVED_LIST from './solved-scenarios.json';

/** Every scenario a game or importer can ask for. */
export type Scenario = 'btn-bb-srp' | 'co-bb-srp' | 'hj-bb-srp' | 'utg-bb-srp' | 'btn-co-3bp' | 'hu-srp';

export const SOLVED: ReadonlySet<string> = new Set(SOLVED_LIST as string[]);
export const isSolved = (s: string) => SOLVED.has(s);

/** The first solved scenario in a preference list (a stand-in when the exact one is not solved yet). */
export const firstSolved = (prefs: Scenario[]): Scenario | null => prefs.find(isSolved) ?? null;
