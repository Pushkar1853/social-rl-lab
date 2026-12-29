import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../game/deck';
import { validateAction } from '../game/legalActions';
import { applyAction, createNewHand } from '../game/reducer';
import { buildSolverRequest } from '../solver/publicState';
import { solveDecision } from '../solver/search';

describe('Information isolation & belief-state solver', () => {
  it('never leaks visitor hole cards, deck, or seed into SolverRequest', () => {
    let state = createNewHand({ handId: 1, button: 0, rng: createSeededRng(42) });
    state = applyAction(state, { type: 'call' }); // Now AI's turn (seat 1)

    const req = buildSolverRequest(state);
    const keys = Object.keys(req);
    expect(keys).not.toContain('deck');
    expect(keys).not.toContain('cursor');
    expect(keys).not.toContain('players');
    expect(req.aiHole).toEqual(state.players[1].hole);
  });

  it('returns a legal mixed-strategy decision with normalized probabilities and fold EV = 0', () => {
    let state = createNewHand({ handId: 1, button: 0, rng: createSeededRng(99) });
    state = applyAction(state, { type: 'raise', raiseTo: 300 }); // AI faces a raise

    const req = buildSolverRequest(state);
    const res = solveDecision(req, {
      maxTraversals: 160,
      rng: createSeededRng(100),
    });

    expect(validateAction(state, res.chosenAction)).toBeNull();
    const probSum = res.diagnostics.reduce((acc, d) => acc + d.probability, 0);
    expect(probSum).toBeCloseTo(1, 5);

    const foldDiag = res.diagnostics.find((d) => d.action.type === 'fold');
    expect(foldDiag?.evBb).toBe(0);
    expect(res.traversals).toBeGreaterThanOrEqual(150);
  });
});
