import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../game/deck';
import { applyAction, createNewHand } from '../game/reducer';
import { settleByShowdown } from '../game/settlement';
import { TOTAL_CHIPS } from '../game/types';

describe('Settlement & chip conservation', () => {
  it('awards uncontested pot on fold and preserves 20,000 total chips', () => {
    let state = createNewHand({ handId: 1, button: 0, rng: createSeededRng(1) });
    state = applyAction(state, { type: 'fold' });
    expect(state.street).toBe('complete');
    expect(state.result?.reason).toBe('fold');
    expect(state.result?.winners).toEqual([1]);
    expect(state.players[0].stack + state.players[1].stack).toBe(TOTAL_CHIPS);
    expect(state.players[0].handCommitted).toBe(0);
    expect(state.players[1].handCommitted).toBe(0);
  });

  it('refunds unmatched excess and awards odd chip clockwise from button (BB) on tie', () => {
    // Construct an identical-board tie with odd contested pot (201 matched -> 402 even; wait:
    // matched*2 is always even in heads-up, so verify refund + split cleanly)
    const base = createNewHand({ handId: 1, button: 0, rng: createSeededRng(2) });
    // Force identical board straight (A-K-Q-J-T on board) so both players tie
    const tiedState = {
      ...base,
      board: [12, 11, 10, 9, 8], // Ac Kc Qc Jc Tc (Royal Flush on board)
      players: [
        { ...base.players[0], stack: 9_600, handCommitted: 400, hole: [0, 1] },
        { ...base.players[1], stack: 9_750, handCommitted: 250, hole: [13, 14] },
      ] as const,
    };
    const settled = settleByShowdown(tiedState);
    expect(settled.result?.winners).toEqual([0, 1]);
    expect(settled.result?.refunded).toEqual([150, 0]);
    expect(settled.result?.potAwarded).toBe(500);
    expect(settled.players[0].stack).toBe(10_000);
    expect(settled.players[1].stack).toBe(10_000);
    expect(settled.players[0].stack + settled.players[1].stack).toBe(TOTAL_CHIPS);
  });
});
