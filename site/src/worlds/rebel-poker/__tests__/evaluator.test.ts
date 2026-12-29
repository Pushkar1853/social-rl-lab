import { describe, expect, it } from 'vitest';
import { parseCard } from '../game/cards';
import { evaluateHand } from '../game/evaluator';

const cards = (list: string) => list.split(' ').map(parseCard);

describe('Exact seven-card evaluator', () => {
  it('identifies Royal Flush and Straight Flush', () => {
    const royal = evaluateHand(cards('As Ks Qs Js Ts 2d 3c'));
    expect(royal.category).toBe(8);
    expect(royal.label).toBe('Royal Flush');
    expect(royal.bestFive).toHaveLength(5);

    const sf = evaluateHand(cards('9h 8h 7h 6h 5h As Kd'));
    expect(sf.category).toBe(8);
    expect(sf.label).toContain('Straight Flush');
    expect(royal.score).toBeGreaterThan(sf.score);
  });

  it('treats A-2-3-4-5 as a 5-high straight (wheel) and ranks it below 6-high', () => {
    const wheel = evaluateHand(cards('As 2d 3c 4h 5s Kc Qd'));
    const sixHigh = evaluateHand(cards('6s 2d 3c 4h 5s Kc Qd'));
    expect(wheel.category).toBe(4);
    expect(wheel.label).toContain('Five High');
    expect(sixHigh.category).toBe(4);
    expect(sixHigh.score).toBeGreaterThan(wheel.score);
  });

  it('orders all nine hand categories strictly', () => {
    const samples = [
      evaluateHand(cards('As Kd Qc 9h 7s 4d 2c')), // High card
      evaluateHand(cards('As Ad Qc 9h 7s 4d 2c')), // One pair
      evaluateHand(cards('As Ad Kc Kh 7s 4d 2c')), // Two pair
      evaluateHand(cards('As Ad Ac 9h 7s 4d 2c')), // Trips
      evaluateHand(cards('9s 8d 7c 6h 5s 2d 2c')), // Straight
      evaluateHand(cards('As Ks 9s 5s 2s Qd Jh')), // Flush
      evaluateHand(cards('As Ad Ac Kh Ks 4d 2c')), // Full house
      evaluateHand(cards('As Ad Ac Ah Ks 4d 2c')), // Quads
      evaluateHand(cards('9s 8s 7s 6s 5s Ad Kc')), // Straight flush
    ];
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].category).toBeGreaterThan(samples[i - 1].category);
      expect(samples[i].score).toBeGreaterThan(samples[i - 1].score);
    }
  });
});
