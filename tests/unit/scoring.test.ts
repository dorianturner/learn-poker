import { describe, expect, it } from 'vitest';
import { evLoss, gradeFromEv, gradeRound, pointsFor, sprintPoints } from '@/lib/scoring';

describe('scoring', () => {
  it('grades rounds by total EV lost', () => {
    expect(gradeFromEv(0)).toBe('A');
    expect(gradeFromEv(0.29)).toBe('A');
    expect(gradeFromEv(0.3)).toBe('B');
    expect(gradeFromEv(0.69)).toBe('B');
    expect(gradeFromEv(0.7)).toBe('C');
    expect(gradeFromEv(1.19)).toBe('C');
    expect(gradeFromEv(1.2)).toBe('D');
  });
  it('scales short rounds to 10 decisions', () => {
    expect(gradeRound([0.05, 0.05, 0.05])).toBe('B'); // 0.15 over 3 = 0.5 per 10
    expect(gradeRound(Array(10).fill(0.02))).toBe('A');
  });
  it('gives sprint points with a bonus every 5 in a row', () => {
    expect(sprintPoints([true, true, true, true, true])).toBe(6);
    expect(sprintPoints(Array(10).fill(true))).toBe(12);
    expect(sprintPoints([true, true, true, true, false, true])).toBe(5);
    expect(pointsFor(true, 4)).toEqual({ points: 2, streak: 5 });
    expect(pointsFor(false, 7)).toEqual({ points: 0, streak: 0 });
  });
  it('measures EV loss against the best action', () => {
    expect(evLoss([1, 2.5, 2], 0)).toBeCloseTo(1.5);
    expect(evLoss([1, 2.5, 2], 1)).toBe(0);
  });
});
