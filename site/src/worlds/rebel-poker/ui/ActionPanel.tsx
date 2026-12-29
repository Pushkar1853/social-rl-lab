import { useEffect, useState } from 'react';
import {
  formatChips,
  formatStreetLabel,
  isVisitorTurn,
  selectLegalActions,
  selectPot,
} from '../game/selectors';
import type { GameState, PlayerAction } from '../game/types';
import { BetSizer } from './BetSizer';

interface ActionPanelProps {
  readonly state: GameState;
  readonly isAiThinking: boolean;
  readonly onAction: (action: PlayerAction) => boolean;
}

export function ActionPanel({
  state,
  isAiThinking,
  onAction,
}: ActionPanelProps) {
  const legal = selectLegalActions(state);
  const yourTurn = isVisitorTurn(state);
  const pot = selectPot(state);
  const canWager = legal.canBet || legal.canRaise;

  const [wagerTarget, setWagerTarget] = useState<number>(legal.minRaiseTo);
  const [submittedRevision, setSubmittedRevision] = useState<number>(-1);

  // Sync default wager target whenever legal bounds change
  useEffect(() => {
    if (canWager) {
      const halfPreset = legal.presets.find((p) => p.key === 'half');
      const initial = halfPreset
        ? halfPreset.raiseTo
        : Math.min(legal.maxRaiseTo, legal.minRaiseTo);
      setWagerTarget(initial);
    }
  }, [
    state.handId,
    state.revision,
    canWager,
    legal.minRaiseTo,
    legal.maxRaiseTo,
    legal.presets,
  ]);

  const controlsDisabled =
    !yourTurn || isAiThinking || submittedRevision === state.revision;

  const submit = (action: PlayerAction) => {
    if (controlsDisabled) return;
    setSubmittedRevision(state.revision);
    onAction(action);
  };

  const wagerVerb = legal.canBet ? 'Bet' : 'Raise to';
  const clampedWager = Math.max(
    legal.minRaiseTo,
    Math.min(legal.maxRaiseTo, wagerTarget)
  );
  const isAllInWager = clampedWager === legal.maxRaiseTo && legal.maxRaiseTo > 0;

  return (
    <section
      className="rp-action-panel"
      aria-label="Poker decision controls"
    >
      <div className="rp-action-panel__meta">
        <span className="rp-action-panel__turn">
          {yourTurn
            ? 'YOUR TURN'
            : isAiThinking
              ? 'OPPONENT SEARCHING BELIEF STATE…'
              : `HAND ${String(state.handId).padStart(2, '0')} · ${formatStreetLabel(state.street)}`}
        </span>
        <span className="rp-action-panel__pot">Pot {formatChips(pot)}</span>
      </div>

      <div className="rp-action-panel__buttons">
        {legal.canFold && (
          <button
            type="button"
            className="rp-btn rp-btn--danger"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'fold' })}
          >
            Fold
          </button>
        )}

        {legal.canCheck && (
          <button
            type="button"
            className="rp-btn rp-btn--secondary"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'check' })}
          >
            Check
          </button>
        )}

        {legal.canCall && (
          <button
            type="button"
            className="rp-btn rp-btn--secondary"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'call' })}
          >
            Call {formatChips(legal.callAmount)}
          </button>
        )}

        {canWager && (
          <button
            type="button"
            className="rp-btn rp-btn--primary"
            disabled={controlsDisabled}
            onClick={() =>
              submit({
                type: legal.canBet ? 'bet' : 'raise',
                raiseTo: clampedWager,
              })
            }
          >
            {isAllInWager
              ? `All-in (${formatChips(clampedWager)})`
              : `${wagerVerb} ${formatChips(clampedWager)}`}
          </button>
        )}
      </div>

      {canWager && yourTurn && (
        <BetSizer
          verb={wagerVerb}
          value={clampedWager}
          min={legal.minRaiseTo}
          max={legal.maxRaiseTo}
          presets={legal.presets}
          disabled={controlsDisabled}
          onChange={setWagerTarget}
        />
      )}
    </section>
  );
}
