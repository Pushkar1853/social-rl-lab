import type { GameState, LegalActions } from '../game/types';
import type { AbstractAction } from './types';

/**
 * Build the compact legal abstract action set:
 * Fold, Check/Call, ⅓ pot, ½ pot, Pot, All-in (plus Min bet/raise if needed).
 */
export function buildAbstractActions(
  _state: GameState,
  legal: LegalActions
): readonly AbstractAction[] {
  const actions: AbstractAction[] = [];

  if (legal.canFold) {
    actions.push({
      id: 'fold',
      label: 'Fold',
      action: { type: 'fold' },
    });
  }

  if (legal.canCheck) {
    actions.push({
      id: 'check',
      label: 'Check',
      action: { type: 'check' },
    });
  } else if (legal.canCall) {
    actions.push({
      id: 'call',
      label: `Call ${legal.callAmount}`,
      action: { type: 'call' },
    });
  }

  if (legal.canBet || legal.canRaise) {
    const type = legal.canBet ? 'bet' : 'raise';
    const verb = legal.canBet ? 'Bet' : 'Raise';
    const seen = new Set<number>();

    for (const preset of legal.presets) {
      if (seen.has(preset.raiseTo)) continue;
      seen.add(preset.raiseTo);
      const label = preset.isAllIn
        ? 'All-in'
        : `${verb} ${preset.label.toLowerCase()}`;
      actions.push({
        id: `${type}_${preset.key}`,
        label,
        action: { type, raiseTo: preset.raiseTo },
      });
    }

    if (!seen.has(legal.minRaiseTo) && legal.minRaiseTo < legal.maxRaiseTo) {
      actions.splice(actions.length - 1, 0, {
        id: `${type}_min`,
        label: `${verb} min (${legal.minRaiseTo})`,
        action: { type, raiseTo: legal.minRaiseTo },
      });
    }
  }

  return actions;
}
