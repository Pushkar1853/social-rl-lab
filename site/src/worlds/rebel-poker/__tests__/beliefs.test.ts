import { describe, expect, it } from 'vitest';
import {
  aggregateRangeTo169,
  computeBeliefStateFromHistory,
  createUniformRange,
  eliminateBlocked,
} from '../solver/beliefs';
import { COMBOS, NUM_CLASSES, NUM_COMBOS } from '../solver/combinations';

describe('Public belief states & 13x13 range aggregation', () => {
  it('enumerates all 1,326 unique two-card combinations', () => {
    expect(COMBOS).toHaveLength(NUM_COMBOS);
    const uniform = createUniformRange([]);
    let sum = 0;
    for (let i = 0; i < NUM_COMBOS; i++) sum += uniform[i];
    expect(sum).toBeCloseTo(1, 6);
  });

  it('eliminates board blockers and aggregates cleanly to 169 classes', () => {
    const board = [12, 25, 38]; // Three Aces on board -> leaves only 1 Ace (51) so 0 AA combos!
    const range = eliminateBlocked(createUniformRange([]), board);
    const cells = aggregateRangeTo169(range, board);
    expect(cells).toHaveLength(NUM_CLASSES);
    const aaCell = cells.find((c) => c.label === 'AA')!;
    expect(aaCell.combosRemaining).toBe(0);
    expect(aaCell.posterior).toBe(0);

    const totalPost = cells.reduce((acc, c) => acc + c.posterior, 0);
    expect(totalPost).toBeCloseTo(1, 6);
  });

  it('produces a valid Belief Shift on flop reveal', () => {
    const { beliefs, beliefShift } = computeBeliefStateFromHistory(
      [
        {
          seat: 0,
          street: 'preflop',
          action: 'raise',
          amount: 250,
          raiseTo: 300,
          potAfter: 400,
          isAllIn: false,
        },
        {
          seat: 1,
          street: 'preflop',
          action: 'call',
          amount: 200,
          potAfter: 600,
          isAllIn: false,
        },
      ],
      [12, 24, 35],
      [0, 1],
      0,
      'flop'
    );
    expect(beliefs.rangeEntropy).toBeGreaterThan(0);
    expect(beliefs.rangeEntropy).toBeLessThanOrEqual(1);
    expect(beliefShift).not.toBeNull();
    expect(beliefShift?.fromStreet).toBe('preflop');
    expect(beliefShift?.toStreet).toBe('flop');
  });
});
