import { useEffect, useMemo, useState } from 'react';
import {
  formatChips,
  formatStreetLabel,
  isVisitorTurn,
  selectLegalActions,
} from '../game/selectors';
import type { GameState, PlayerAction } from '../game/types';
import { BetSizer } from './BetSizer';
import { PokerIcon } from './PokerIcon';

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
  const legal = useMemo(() => selectLegalActions(state), [state]);
  const yourTurn = isVisitorTurn(state);
  const canWager = legal.canBet || legal.canRaise;

  const defaultWager =
    legal.presets.find((preset) => preset.key === 'half')?.raiseTo ??
    legal.minRaiseTo;

  const [wagerTarget, setWagerTarget] = useState(defaultWager);
  const [submittedState, setSubmittedState] = useState<GameState | null>(null);

  useEffect(() => {
    if (canWager) {
      setWagerTarget(defaultWager);
    }
  }, [state.handId, state.revision, canWager, defaultWager]);

  useEffect(() => {
    setSubmittedState(null);
  }, [state]);

  const controlsDisabled =
    !yourTurn || isAiThinking || submittedState === state;

  const submit = (action: PlayerAction) => {
    if (controlsDisabled) return;
    if (onAction(action)) {
      setSubmittedState(state);
    }
  };

  const wagerVerb: 'Bet' | 'Raise to' = legal.canBet ? 'Bet' : 'Raise to';
  const clampedWager = Math.max(
    legal.minRaiseTo,
    Math.min(legal.maxRaiseTo, wagerTarget)
  );
  const isAllInWager =
    clampedWager === legal.maxRaiseTo && legal.maxRaiseTo > 0;

  if (!yourTurn) {
    return (
      <section
        className="rp-action-panel rp-action-panel--waiting"
        aria-label="Poker decision controls"
        aria-live="polite"
      >
        <div className="rp-action-panel__waiting">
          <span className="rp-action-panel__pulse" aria-hidden="true" />
          <span className="rp-action-panel__waiting-text">
            {isAiThinking ? 'ReBeL AI is thinking…' : 'Advancing hand…'}
          </span>
          <span className="rp-action-panel__street">
            {formatStreetLabel(state.street)}
          </span>
        </div>
      </section>
    );
  }

  return (
    <section
      className="rp-action-panel"
      aria-label="Poker decision controls"
    >
      <div className="rp-action-panel__meta">
        <span className="rp-action-panel__turn">YOUR TURN</span>
        <span className="rp-action-panel__street">
          {formatStreetLabel(state.street)}
        </span>
      </div>

      {canWager && (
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

      <div className="rp-action-panel__buttons">
        {legal.canFold && (
          <button
            type="button"
            className="rp-btn rp-btn--danger"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'fold' })}
          >
            <PokerIcon name="fold" size={20} />
            <span className="rp-action-label">
              <span>Fold</span>
            </span>
          </button>
        )}

        {legal.canCheck && (
          <button
            type="button"
            className="rp-btn rp-btn--secondary"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'check' })}
          >
            <PokerIcon name="check" size={20} />
            <span className="rp-action-label">
              <span>Check</span>
            </span>
          </button>
        )}

        {legal.canCall && (
          <button
            type="button"
            className="rp-btn rp-btn--secondary"
            disabled={controlsDisabled}
            onClick={() => submit({ type: 'call' })}
          >
            <PokerIcon name="call" size={20} />
            <span className="rp-action-label">
              <span>Call</span>
              <small>{formatChips(legal.callAmount)}</small>
            </span>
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
            <PokerIcon name="raise" size={20} />
            <span className="rp-action-label">
              <span>
                {isAllInWager
                  ? 'All-In'
                  : legal.canBet
                    ? 'Bet'
                    : 'Raise to'}
              </span>
              <small>{formatChips(clampedWager)}</small>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
