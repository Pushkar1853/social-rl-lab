import { computeLegalActions } from '../game/legalActions';
import { AI_SEAT, type Card, type GameState } from '../game/types';
import { buildAbstractActions } from './abstraction';
import type { PublicAction, SolverRequest } from './types';

/**
 * Extract only publicly observed actions from GameState.history.
 */
export function extractPublicHistory(state: GameState): readonly PublicAction[] {
  const out: PublicAction[] = [];
  for (const ev of state.history) {
    if (ev.kind === 'action') {
      out.push({
        seat: ev.seat,
        street: ev.street,
        action: ev.action,
        amount: ev.amount,
        raiseTo: ev.raiseTo,
        potAfter: ev.potAfter,
        isAllIn: ev.isAllIn,
      });
    }
  }
  return out;
}

/**
 * Allowlisted serializer for the Web Worker.
 * Visitor hole cards, remaining deck, burn cards, future board cards,
 * and shuffle seeds are NEVER copied or referenced.
 */
export function buildSolverRequest(state: GameState): SolverRequest {
  const aiHole = state.players[AI_SEAT].hole;
  if (aiHole.length !== 2) {
    throw new Error('AI hole cards not dealt');
  }
  const legal = computeLegalActions(state);
  const abstractActions = buildAbstractActions(state, legal);

  return {
    handId: state.handId,
    revision: state.revision,
    aiHole: [aiHole[0] as Card, aiHole[1] as Card],
    board: [...state.board],
    street: state.street,
    button: state.button,
    stacks: [state.players[0].stack, state.players[1].stack],
    committed: [state.players[0].handCommitted, state.players[1].handCommitted],
    streetCommitted: [
      state.players[0].streetCommitted,
      state.players[1].streetCommitted,
    ],
    currentBet: state.currentBet,
    lastFullRaise: state.lastFullRaise,
    publicHistory: extractPublicHistory(state),
    legalActions: abstractActions,
  };
}
