import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../game/deck';
import { computeLegalActions } from '../game/legalActions';
import { applyAction, createNewHand } from '../game/reducer';

describe('Heads-up betting rules', () => {
  it('posts blinds, lets button act first preflop, and preserves BB option on limp', () => {
    let state = createNewHand({ handId: 1, button: 0, rng: createSeededRng(7) });
    expect(state.actor).toBe(0); // Button / SB acts first preflop
    expect(state.players[0].streetCommitted).toBe(50);
    expect(state.players[1].streetCommitted).toBe(100);

    // Button limps (calls 50)
    state = applyAction(state, { type: 'call' });
    expect(state.street).toBe('preflop');
    expect(state.actor).toBe(1); // BB keeps option
    const bbLegal = computeLegalActions(state);
    expect(bbLegal.canCheck).toBe(true);
    expect(bbLegal.canRaise || bbLegal.canBet).toBe(true);

    // BB checks -> flop dealt, BB acts first postflop
    state = applyAction(state, { type: 'check' });
    expect(state.street).toBe('flop');
    expect(state.board).toHaveLength(3);
    expect(state.actor).toBe(1);
  });

  it('does not reopen closed raise rights on a short all-in', () => {
    // Give seat 1 a short stack of 240 total (so after 100 BB, 140 left)
    let state = createNewHand({
      handId: 1,
      button: 0,
      stacks: [19_760, 240],
      rng: createSeededRng(11),
    });

    // Seat 0 raises to 200 (full raise of +100 -> lastFullRaise = 100)
    state = applyAction(state, { type: 'raise', raiseTo: 200 });
    expect(state.actor).toBe(1);

    // Seat 1 shoves all-in to 240 (only +40, less than lastFullRaise=100)
    state = applyAction(state, { type: 'raise', raiseTo: 240 });
    expect(state.actor).toBe(0);
    const legal0 = computeLegalActions(state);
    expect(legal0.canCall).toBe(true);
    expect(legal0.canFold).toBe(true);
    expect(legal0.canRaise).toBe(false);
  });
});
