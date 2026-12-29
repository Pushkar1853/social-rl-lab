import { computeLegalActions, getPot } from './legalActions';
import {
  AI_SEAT,
  BIG_BLIND,
  STARTING_STACK,
  VISITOR_SEAT,
  type GameState,
  type HandEvent,
  type LegalActions,
  type Street,
} from './types';

export function selectPot(state: GameState): number {
  return getPot(state);
}

export function selectLegalActions(state: GameState): LegalActions {
  return computeLegalActions(state);
}

export function isHandOver(state: GameState): boolean {
  return state.street === 'showdown' || state.street === 'complete';
}

export function isVisitorTurn(state: GameState): boolean {
  return state.actor === VISITOR_SEAT && !isHandOver(state);
}

export function isAiTurn(state: GameState): boolean {
  return state.actor === AI_SEAT && !isHandOver(state);
}

/**
 * Only expose opponent hole cards at a legitimate showdown (never on fold or mid-hand).
 */
export function canRevealAiCards(state: GameState): boolean {
  return state.street === 'showdown' && state.result?.reason === 'showdown';
}

export function formatChips(chips: number): string {
  return chips.toLocaleString('en-US');
}

export function formatBb(chips: number): string {
  const bb = chips / BIG_BLIND;
  return `${bb.toFixed(2)} bb`;
}

export function formatSignedBb(chips: number): string {
  const bb = chips / BIG_BLIND;
  const sign = bb > 0 ? '+' : bb < 0 ? '−' : '+';
  return `${sign}${Math.abs(bb).toFixed(2)} bb`;
}

export function formatStreetLabel(street: Street): string {
  switch (street) {
    case 'preflop':
      return 'PREFLOP';
    case 'flop':
      return 'FLOP';
    case 'turn':
      return 'TURN';
    case 'river':
      return 'RIVER';
    case 'showdown':
      return 'SHOWDOWN';
    case 'complete':
      return 'COMPLETE';
  }
}

export function selectActionEvents(
  state: GameState
): ReadonlyArray<Extract<HandEvent, { kind: 'action' }>> {
  return state.history.filter(
    (e): e is Extract<HandEvent, { kind: 'action' }> => e.kind === 'action'
  );
}

export function selectSessionProfitChips(settledVisitorStack: number): number {
  return settledVisitorStack - STARTING_STACK;
}
