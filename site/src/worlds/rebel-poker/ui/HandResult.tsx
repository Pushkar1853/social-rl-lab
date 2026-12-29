import { formatSignedBb } from '../game/selectors';
import type { HandResult as HandResultModel } from '../game/types';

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
  const visitorDelta = result.netDelta[0];
  const deltaClass =
    visitorDelta > 0
      ? 'rp-positive'
      : visitorDelta < 0
        ? 'rp-negative'
        : 'rp-muted';

  return (
    <section className="rp-result-panel" aria-live="polite">
      <div className="rp-result-panel__top">
        <div>
          <span className="rp-result-panel__kicker">
            {result.reason === 'showdown' ? 'SHOWDOWN' : 'HAND COMPLETE'}
          </span>
          <h2 className="rp-result-panel__summary">{result.summary}</h2>
        </div>
        <span className={`rp-result-panel__delta ${deltaClass}`}>
          {formatSignedBb(visitorDelta)}
        </span>
      </div>

      {result.showdownHands && (
        <div className="rp-result-panel__hands">
          <span>
            <strong>You:</strong> {result.showdownHands[0].label}
          </span>
          <span>
            <strong>AI:</strong> {result.showdownHands[1].label}
          </span>
        </div>
      )}

      <div className="rp-result-panel__actions">
        {canDealNextHand && (
          <button
            type="button"
            className="rp-btn rp-btn--primary"
            onClick={onNextHand}
          >
            Next Hand
          </button>
        )}
        {needsStackReset && (
          <button
            type="button"
            className="rp-btn rp-btn--primary"
            onClick={onResetStacks}
          >
            Reset Stacks (10,000)
          </button>
        )}
        <button
          type="button"
          className="rp-btn rp-btn--secondary"
          onClick={onOpenStrategy}
        >
          Inspect Strategy
        </button>
      </div>
    </section>
  );
}
