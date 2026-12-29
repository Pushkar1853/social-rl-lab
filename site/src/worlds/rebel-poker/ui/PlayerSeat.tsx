import {
  cardRank,
  cardSuit,
  formatCardAria,
  isRedSuit,
  RANK_CHARS,
  SUIT_SYMBOLS,
} from '../game/cards';
import { formatChips } from '../game/selectors';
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
  readonly hole: readonly Card[];
  readonly revealHole: boolean;
  readonly winningCards?: readonly Card[];
  readonly variant: 'ai' | 'visitor';
  readonly rangeEntropy?: number;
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
  hole,
  revealHole,
  winningCards,
  variant,
  rangeEntropy,
}: PlayerSeatProps) {
  const winSet = new Set(winningCards ?? []);

  return (
    <div
      className={`rp-seat rp-seat--${variant}${
        isActive ? ' rp-seat--active' : ''
      }${folded ? ' rp-seat--folded' : ''}`}
    >
      <div className="rp-seat__info">
        <div className="rp-seat__header">
          <span className="rp-seat__name">{name}</span>
          {isButton && (
            <span className="rp-dealer-btn" title="Dealer button">
              D
            </span>
          )}
          {allIn && <span className="rp-seat__tag rp-seat__tag--allin">ALL-IN</span>}
          {folded && <span className="rp-seat__tag">FOLDED</span>}
          {isThinking && (
            <span className="rp-seat__tag rp-seat__tag--thinking">
              Searching…
            </span>
          )}
        </div>
        <div className="rp-seat__metrics">
          <span className="rp-seat__stack">{formatChips(stack)} chips</span>
          {streetCommitted > 0 && (
            <span className="rp-seat__bet">
              In: {formatChips(streetCommitted)}
            </span>
          )}
          {variant === 'ai' && rangeEntropy !== undefined && (
            <span
              className="rp-seat__entropy"
              title="The translucent emerald arc behind the opponent's cards visualizes normalized belief entropy over your 1,326 possible hands. A narrower arc means tighter uncertainty."
            >
              Belief arc · {Math.round(rangeEntropy * 100)}% entropy
            </span>
          )}
        </div>
      </div>

      <div className="rp-seat__cards">
        {hole.map((card, i) => (
          <PlayingCardChip
            key={i}
            card={revealHole ? card : null}
            faceDown={!revealHole}
            highlighted={revealHole && winSet.has(card)}
            size={variant === 'visitor' ? 'lg' : 'sm'}
          />
        ))}
      </div>
    </div>
  );
}
