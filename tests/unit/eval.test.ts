import { describe, expect, it } from 'vitest';
import { parseCards } from '@/lib/poker/cards';
import { evaluate, categoryName, compare, outsAgainst, equityVsHand, describe as describeHand } from '@/lib/poker/eval';

const ev = (s: string) => evaluate(parseCards(s));
const cat = (s: string) => categoryName(ev(s));

describe('evaluate', () => {
  it('recognises every category', () => {
    expect(cat('As Ks Qs Js Ts 2c 3d')).toBe('Straight flush');
    expect(cat('9h 9d 9s 9c Kd 2c 3d')).toBe('Four of a kind');
    expect(cat('Jh Jd Js 4c 4d 2c 3d')).toBe('Full house');
    expect(cat('Ah Jh 8h 4h 2h Kc Qd')).toBe('Flush');
    expect(cat('8h 7d 6s 5c 4d Kc 2s')).toBe('Straight');
    expect(cat('7h 7d 7s Kc 2d 9c 3s')).toBe('Three of a kind');
    expect(cat('Ah Ad 9s 9c 3d 5c 7s')).toBe('Two pair');
    expect(cat('Kh Kd 8s 6c 2d 4c 3h')).toBe('One pair');
    expect(cat('Ah Qd 9s 6c 3d 2c 7h')).toBe('High card');
  });
  it('handles the wheel and the broadway straight', () => {
    expect(describeHand(ev('Ah 2d 3s 4c 5d Kc Kh'))).toBe('Straight, five high');
    expect(ev('Ah Kd Qs Jc Td 2c 3h')).toBeGreaterThan(ev('Kd Qs Jc Td 9d 2c 3h'));
    expect(ev('6h 2d 3s 4c 5d Kc Qh')).toBeGreaterThan(ev('Ah 2d 3s 4c 5d Kc Qh'));
  });
  it('picks the best of two trips and three pairs', () => {
    expect(describeHand(ev('Kh Kd Ks 5c 5d 5h 2c'))).toBe('Full house, kings full of fives');
    expect(describeHand(ev('Ah Ad Ks Kc 5d 5h Qc'))).toBe('Two pair, aces and kings, queen kicker');
  });
  it('prefers a full house over a flush in the same seven cards', () => {
    expect(cat('Ah Kh 9h 2h Ad As 9c')).toBe('Full house');
  });
  it('breaks ties with kickers and splits identical hands', () => {
    const board = parseCards('Ks Kd 9c 5h 2s');
    expect(compare(parseCards('Ac Qd'), parseCards('Qc Js'), board)).toBe(1);
    const board2 = parseCards('Ks Kd Ah Qh Jc');
    expect(compare(parseCards('Ac Qd'), parseCards('Qc Js'), board2)).toBe(1);
  });
  it('splits when the board plays', () => {
    const board = parseCards('As Ks Qs Js Ts');
    expect(compare(parseCards('2c 3d'), parseCards('4c 5d'), board)).toBe(0);
  });
});

describe('outs and equity', () => {
  it('counts the 15-out combo draw from the note', () => {
    const r = outsAgainst(parseCards('Jh Th'), parseCards('As Qc'), parseCards('Qh 9s 4h'));
    expect(r.outs).toHaveLength(15);
  });
  it('flush draw vs overpair has about 35% to hit by the river', () => {
    const eq = equityVsHand(parseCards('Ah 5h'), parseCards('Kc Kd'), parseCards('Qh 8h 2c'));
    expect(eq).toBeGreaterThan(0.33);
    expect(eq).toBeLessThan(0.48);
  });
});
