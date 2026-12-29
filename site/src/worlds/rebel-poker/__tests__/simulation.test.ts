import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../game/deck';
import { computeLegalActions } from '../game/legalActions';
import { applyAction, createNewHand } from '../game/reducer';
import { isHandOver } from '../game/selectors';
import { STARTING_STACK, TOTAL_CHIPS, type Seat } from '../game/types';

describe('Multi-hand simulation invariants', () => {
  it('maintains exact 20,000 chip conservation across 50 simulated hands', () => {
    const rng = createSeededRng(2026);
    let stacks: [number, number] = [STARTING_STACK, STARTING_STACK];
    let button: Seat = 0;

    for (let handId = 1; handId <= 50; handId++) {
      if (stacks[0] <= 0 || stacks[1] <= 0) {
        stacks = [STARTING_STACK, STARTING_STACK];
      }
      let state = createNewHand({ handId, button, stacks, rng });

      let guard = 0;
      while (!isHandOver(state) && guard++ < 40) {
        const legal = computeLegalActions(state);
        const r = rng();
        if (legal.canCheck) {
          if (legal.canBet && r > 0.65) {
            state = applyAction(state, { type: 'bet', raiseTo: legal.minRaiseTo });
          } else {
            state = applyAction(state, { type: 'check' });
          }
        } else if (legal.canCall) {
          if (legal.canFold && r < 0.15) {
            state = applyAction(state, { type: 'fold' });
          } else if (legal.canRaise && r > 0.8) {
            state = applyAction(state, {
              type: 'raise',
              raiseTo: legal.minRaiseTo,
            });
          } else {
            state = applyAction(state, { type: 'call' });
          }
        }
      }

      expect(isHandOver(state)).toBe(true);
      expect(state.players[0].stack + state.players[1].stack).toBe(TOTAL_CHIPS);
      expect(state.players[0].handCommitted).toBe(0);
      expect(state.players[1].handCommitted).toBe(0);

      stacks = [state.players[0].stack, state.players[1].stack];
      button = button === 0 ? 1 : 0;
    }
  });
});
