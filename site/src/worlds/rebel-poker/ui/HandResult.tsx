import { formatSignedBb } from '../game/selectors';
import type { HandResult as HandResultModel } from '../game/types';
import { PokerIcon } from './PokerIcon';

interface HandResultProps {
  readonly result: HandResultModel;
  readonly canDealNextHand: boolean;
  readonly needsStackReset: boolean;
  readonly onNextHand: () => void;
  readonly onResetStacks: () => void;
  readonly onOpenStrategy: () => void;
}

export function HandResult({
  result,
  canDealNextHand,
  needsStackReset,
  onNextHand,
  onResetStacks,
  onOpenStrategy,
}: HandResultProps) {
  const split = result.winners.length > 1;
  const title = split
    ? 'Split pot'
    : result.winners.includes(0)
      ? 'You win'
      : 'ReBeL AI wins';

  const winner = result.winners[0];
  const winningLabel =
    result.reason === 'showdown' &&
    result.showdownHands &&
    winner !== undefined
      ? result.showdownHands[winner].label
      : result.reason === 'fold'
        ? result.winners.includes(0)
          ? 'Opponent folded'
          : 'You folded'
        : result.summary;

  const visitorDelta = result.netDelta[0];
  const deltaClass =
    visitorDelta > 0
      ? 'rp-positive'
      : visitorDelta < 0
        ? 'rp-negative'
        : 'rp-muted';

  return (
    <section
      className="rp-result-panel"
      aria-live="polite"
      data-showdown={result.reason === 'showdown'}
    >
      <div className="rp-result-panel__top">
        <span className="rp-result-panel__kicker">
          {result.reason === 'showdown' ? 'SHOWDOWN' : 'HAND COMPLETE'}
        </span>
        <span className={`rp-result-panel__delta ${deltaClass}`}>
          {formatSignedBb(visitorDelta).toUpperCase()}
        </span>
      </div>

      <div className="rp-result-panel__body">
        <h2 className="rp-result-panel__title">{title}</h2>
        <p className="rp-result-panel__subtitle">{winningLabel}</p>
      </div>

      {result.reason === 'showdown' && result.showdownHands && (
        <div className="rp-result-panel__hands">
          <span>
            <strong>You:</strong> {result.showdownHands[0].label}
          </span>
          <span>
            <strong>AI:</strong> {result.showdownHands[1].label}
          </span>
        </div>
      )}

      {needsStackReset && (
        <p className="rp-result-panel__rebuy-note">
          Rebuy restores both stacks to 10,000 chips and resets session stats.
        </p>
      )}

      <div className="rp-result-panel__actions">
        {canDealNextHand && (
          <button
            type="button"
            className="rp-btn rp-btn--primary"
            onClick={onNextHand}
          >
            <PokerIcon name="deal" size={20} />
            <span>Deal Next Hand</span>
          </button>
        )}

        {needsStackReset && (
          <button
            type="button"
            className="rp-btn rp-btn--primary"
            onClick={onResetStacks}
          >
            <PokerIcon name="rebuy" size={20} />
            <span>Rebuy</span>
          </button>
        )}

        <button
          type="button"
          className="rp-btn rp-btn--secondary"
          onClick={onOpenStrategy}
        >
          <PokerIcon name="strategy" size={20} />
          <span>Strategy</span>
        </button>
      </div>
    </section>
  );
}
