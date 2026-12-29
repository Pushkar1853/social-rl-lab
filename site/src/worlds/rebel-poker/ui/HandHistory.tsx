import { formatChips, selectActionEvents } from '../game/selectors';
import type { GameState } from '../game/types';
import { PokerIcon } from './PokerIcon';

interface HandHistoryProps {
  readonly state: GameState;
  readonly onResetStacks?: () => void;
  readonly onClose?: () => void;
}

export function HandHistory({
  state,
  onResetStacks,
  onClose,
}: HandHistoryProps) {
  const actions = selectActionEvents(state);

  return (
    <aside
      className="rp-history-card is-open"
      aria-label="Betting history"
    >
      <div className="rp-history-card__header">
        <span className="rp-history-card__title">
          HAND #{String(state.handId).padStart(2, '0')} LOG ({actions.length})
        </span>
        {onClose && (
          <button
            type="button"
            className="rp-history-card__close"
            aria-label="Close hand log"
            onClick={onClose}
          >
            <PokerIcon name="close" size={14} />
          </button>
        )}
      </div>

      <div className="rp-history-card__list">
        {actions.length === 0 ? (
          <p className="rp-history-card__empty">
            Blinds posted. Waiting for action.
          </p>
        ) : (
          <ul>
            {actions.map((ev, idx) => (
              <li key={idx}>
                <span className="rp-history-street">
                  {ev.street.slice(0, 4)}
                </span>
                <span className="rp-history-actor">
                  {ev.seat === 0 ? 'You' : 'AI'}
                </span>
                <span className="rp-history-act">
                  {ev.action}
                  {ev.raiseTo !== undefined
                    ? ` to ${formatChips(ev.raiseTo)}`
                    : ev.amount > 0
                      ? ` ${formatChips(ev.amount)}`
                      : ''}
                  {ev.isAllIn ? ' (all-in)' : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {onResetStacks && (
        <div className="rp-history-card__footer">
          <button
            type="button"
            className="rp-history-card__reset"
            onClick={onResetStacks}
          >
            <PokerIcon name="rebuy" size={14} />
            <span>Reset stacks &amp; session</span>
          </button>
        </div>
      )}
    </aside>
  );
}
