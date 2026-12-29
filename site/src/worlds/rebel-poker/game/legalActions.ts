import {
  BIG_BLIND,
  type GameState,
  type LegalActions,
  type PlayerAction,
  type Seat,
  type SizingPreset,
} from './types';

export function getPot(state: GameState): number {
  return state.players[0].handCommitted + state.players[1].handCommitted;
}

export function computeLegalActions(state: GameState): LegalActions {
  const empty: LegalActions = {
    canFold: false,
    canCheck: false,
    canCall: false,
    callAmount: 0,
    canBet: false,
    canRaise: false,
    minRaiseTo: 0,
    maxRaiseTo: 0,
    presets: [],
  };

  if (
    state.actor === null ||
    state.street === 'showdown' ||
    state.street === 'complete'
  ) {
    return empty;
  }

  const actor: Seat = state.actor;
  const opp: Seat = actor === 0 ? 1 : 0;
  const player = state.players[actor];
  const opponent = state.players[opp];

  if (player.folded || player.allIn || player.stack <= 0) {
    return empty;
  }

  const toCall = Math.max(0, state.currentBet - player.streetCommitted);
  const callAmount = Math.min(toCall, player.stack);
  const canFold = toCall > 0;
  const canCheck = toCall === 0;
  const canCall = toCall > 0;

  // Player can only bet/raise if they have chips beyond calling, have raise rights,
  // and the opponent still has chips to contest (or isn't all-in at/below currentBet).
  const maxRaiseTo = player.streetCommitted + player.stack;
  const opponentCanRespond = !opponent.folded && !opponent.allIn && opponent.stack > 0;
  const hasRaiseRight = state.raiseRights[actor];

  const canOpenBet = toCall === 0 && player.stack > 0 && opponentCanRespond;
  const canMakeRaise =
    toCall > 0 &&
    player.stack > toCall &&
    hasRaiseRight &&
    opponentCanRespond;

  let minRaiseTo = 0;
  if (canOpenBet) {
    minRaiseTo = Math.min(maxRaiseTo, BIG_BLIND);
  } else if (canMakeRaise) {
    const standardMin = state.currentBet + Math.max(BIG_BLIND, state.lastFullRaise);
    minRaiseTo = Math.min(maxRaiseTo, standardMin);
  }

  const presets: SizingPreset[] = [];
  if (canOpenBet || canMakeRaise) {
    const pot = getPot(state);
    const potAfterCall = pot + callAmount;
    const rawTargets: Array<{
      key: SizingPreset['key'];
      label: string;
      fraction: number;
    }> = [
      { key: 'third', label: '⅓ Pot', fraction: 1 / 3 },
      { key: 'half', label: '½ Pot', fraction: 0.5 },
      { key: 'pot', label: 'Pot', fraction: 1.0 },
    ];

    const seen = new Set<number>();
    for (const item of rawTargets) {
      const target =
        player.streetCommitted +
        callAmount +
        Math.round(item.fraction * potAfterCall);
      const clamped = Math.max(minRaiseTo, Math.min(maxRaiseTo, target));
      if (!seen.has(clamped) && clamped < maxRaiseTo) {
        seen.add(clamped);
        presets.push({
          key: item.key,
          label: item.label,
          raiseTo: clamped,
          isAllIn: false,
        });
      }
    }

    // Always include All-in preset
    presets.push({
      key: 'allin',
      label: 'All-in',
      raiseTo: maxRaiseTo,
      isAllIn: true,
    });
  }

  return {
    canFold,
    canCheck,
    canCall,
    callAmount,
    canBet: canOpenBet,
    canRaise: canMakeRaise,
    minRaiseTo,
    maxRaiseTo,
    presets,
  };
}

export function validateAction(
  state: GameState,
  action: PlayerAction
): string | null {
  const legal = computeLegalActions(state);
  if (state.actor === null) return 'No active actor';

  switch (action.type) {
    case 'fold':
      return legal.canFold ? null : 'Fold is not legal when facing no bet';
    case 'check':
      return legal.canCheck ? null : 'Check is not legal when facing a bet';
    case 'call':
      return legal.canCall ? null : 'Call is not legal when facing no bet';
    case 'bet': {
      if (!legal.canBet) return 'Bet is not legal right now';
      const amt = action.raiseTo;
      if (amt === undefined || !Number.isInteger(amt)) {
        return 'Bet requires integer raiseTo';
      }
      if (amt < legal.minRaiseTo || amt > legal.maxRaiseTo) {
        return `Bet ${amt} outside legal bounds [${legal.minRaiseTo}, ${legal.maxRaiseTo}]`;
      }
      return null;
    }
    case 'raise': {
      if (!legal.canRaise) return 'Raise is not legal right now';
      const amt = action.raiseTo;
      if (amt === undefined || !Number.isInteger(amt)) {
        return 'Raise requires integer raiseTo';
      }
      if (amt < legal.minRaiseTo || amt > legal.maxRaiseTo) {
        return `Raise ${amt} outside legal bounds [${legal.minRaiseTo}, ${legal.maxRaiseTo}]`;
      }
      return null;
    }
    default:
      return 'Unknown action type';
  }
}
