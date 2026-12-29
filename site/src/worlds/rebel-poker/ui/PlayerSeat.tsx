import {
  cardRank,
  cardSuit,
  formatCardAria,
  isRedSuit,
  RANK_CHARS,
  SUIT_SYMBOLS,
} from '../game/cards';
import { formatBb } from '../game/selectors';
import type { Card } from '../game/types';

interface CardChipProps {
  readonly card: Card | null;
  readonly faceDown?: boolean;
  readonly highlighted?: boolean;
  readonly size?: 'sm' | 'md' | 'lg';
}

export function PlayingCardChip({
  card,
  faceDown = false,
  highlighted = false,
  size = 'md',
}: CardChipProps) {
  if (card === null || faceDown) {
    return (
      <div
        className={`rp-card rp-card--back rp-card--${size}`}
        aria-label="Face-down card"
      >
        <span className="rp-card__back-pattern" aria-hidden="true" />
      </div>
    );
  }

  const rank = cardRank(card);
  const suit = cardSuit(card);
  const red = isRedSuit(suit);
  const rankLabel = RANK_CHARS[rank] === 'T' ? '10' : RANK_CHARS[rank];

  return (
    <div
      className={`rp-card rp-card--face rp-card--${size}${
        red ? ' rp-card--red' : ' rp-card--black'
      }${highlighted ? ' rp-card--win' : ''}`}
      aria-label={formatCardAria(card)}
    >
      <span className="rp-card__rank">{rankLabel}</span>
      <span className="rp-card__suit" aria-hidden="true">
        {SUIT_SYMBOLS[suit]}
      </span>
    </div>
  );
}

interface PlayerSeatProps {
  readonly name: string;
  readonly stack: number;
  readonly streetCommitted: number;
  readonly isButton: boolean;
  readonly isActive: boolean;
  readonly isThinking?: boolean;
  readonly folded: boolean;
  readonly allIn: boolean;
  readonly variant: 'ai' | 'visitor';
}

export function PlayerSeat({
  name,
  stack,
  streetCommitted,
  isButton,
  isActive,
  isThinking = false,
  folded,
  allIn,
  variant,
}: PlayerSeatProps) {
  let statusText = '';
  if (folded) {
    statusText = 'Folded';
  } else if (allIn) {
    statusText = 'All-In';
  } else if (isThinking) {
    statusText = 'Thinking…';
  } else if (streetCommitted > 0) {
    statusText = `In play  ${formatBb(streetCommitted).toUpperCase()}`;
  }

  return (
    <div
      className={`rp-seat-plate rp-seat-plate--${variant}${
        folded ? ' is-folded' : ''
      }`}
      data-active={isActive}
      data-thinking={isThinking}
    >
      <div className="rp-seat-plate__header">
        <span className="rp-seat-plate__identity">
          {isThinking && (
            <span className="rp-seat-plate__pulse" aria-hidden="true" />
          )}
          <span className="rp-seat-plate__name">{name}</span>
        </span>

        {isButton && (
          <span
            className="rp-dealer-coin"
            title="Dealer"
            aria-label="Dealer"
          >
            D
          </span>
        )}
      </div>

      <strong className="rp-seat-plate__stack">
        {formatBb(stack).toUpperCase()}
      </strong>

      {statusText && (
        <span
          className="rp-seat-plate__status"
          aria-live={isThinking ? 'polite' : undefined}
        >
          {statusText}
        </span>
      )}
    </div>
  );
}
