// Scoring rules shared by every game (spec: Games / Shared rules).
export type Grade = 'A' | 'B' | 'C' | 'D';

/** Round grade from total EV lost over 10 decisions. */
export function gradeFromEv(totalEvLostBb: number): Grade {
  if (totalEvLostBb < 0.3) return 'A';
  if (totalEvLostBb < 0.7) return 'B';
  if (totalEvLostBb < 1.2) return 'C';
  return 'D';
}

/** Grade for a round of n decisions, scaled to the 10-decision thresholds. */
export function gradeRound(evLosses: number[]): Grade {
  if (!evLosses.length) return 'D';
  const total = evLosses.reduce((a, b) => a + b, 0);
  return gradeFromEv((total / evLosses.length) * 10);
}

export const GRADE_ORDER: Grade[] = ['A', 'B', 'C', 'D'];
export const gradeAtLeast = (g: Grade, min: Grade) => GRADE_ORDER.indexOf(g) <= GRADE_ORDER.indexOf(min);

/** Sprint points: 1 per right answer, +1 bonus each time the streak reaches a multiple of 5. */
export function sprintPoints(answers: boolean[]): number {
  let pts = 0, streak = 0;
  for (const ok of answers) {
    if (ok) {
      streak++;
      pts += 1 + (streak % 5 === 0 ? 1 : 0);
    } else streak = 0;
  }
  return pts;
}

/** Points earned by one answer given the streak before it. */
export function pointsFor(ok: boolean, streakBefore: number): { points: number; streak: number } {
  if (!ok) return { points: 0, streak: 0 };
  const streak = streakBefore + 1;
  return { points: 1 + (streak % 5 === 0 ? 1 : 0), streak };
}

/** EV lost by an action: best action EV minus chosen action EV, never negative. */
export function evLoss(evs: number[], chosen: number): number {
  const best = Math.max(...evs);
  return Math.max(0, best - evs[chosen]);
}

/**
 * The one line between a good play and a miss: under 0.05bb lost is good. The
 * feedback heading, the HUD's good-play count, the result screen's mistakes and
 * spaced repetition all use it.
 */
export const CLEAN_EV = 0.05;
export const isCleanEv = (evLost: number) => evLost < CLEAN_EV;
/** Decisions losing this much or more go to the Mistake bank. */
export const MISTAKE_EV = 0.3;
