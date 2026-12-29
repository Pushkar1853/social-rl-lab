import { useLayoutEffect, useRef } from 'react';
import type { Card } from '../game/types';
import { VintageCard } from './VintageCard';

interface CommunityBoardProps {
  readonly cards: readonly Card[];
  readonly handId: number;
  readonly winningCards?: readonly Card[];
  readonly reducedMotion: boolean;
}

const COS_BOARD_TILT = Math.cos((42 * Math.PI) / 180);

function getBoardTimings(index: number, newlyRevealedOffset: number) {
  const delay = newlyRevealedOffset * 105;
  if (index <= 2) {
    return { delay, travel: 310, flip: 390 };
  }
  if (index === 3) {
    return { delay, travel: 340, flip: 440 };
  }
  return { delay, travel: 380, flip: 480 };
}

export function CommunityBoard({
  cards,
  handId,
  winningCards,
  reducedMotion,
}: CommunityBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevStateRef = useRef<{ handId: number; count: number }>({
    handId,
    count: cards.length,
  });

  // Determine how many cards were already visible before this render
  const prev = prevStateRef.current;
  const startNewIndex =
    prev.handId !== handId || cards.length < prev.count ? 0 : prev.count;

  useLayoutEffect(() => {
    prevStateRef.current = { handId, count: cards.length };

    if (reducedMotion || cards.length <= startNewIndex) return;

    const boardEl = boardRef.current;
    const shoeEl = boardEl?.parentElement?.querySelector('.rp-deck-shoe');
    const shoeRect = shoeEl?.getBoundingClientRect();

    for (let i = startNewIndex; i < cards.length; i++) {
      const slotEl = slotRefs.current[i];
      if (!slotEl) continue;

      const dealEl = slotEl.querySelector<HTMLElement>('.rp-board-deal');
      if (!dealEl) continue;

      let dx = -220;
      let dy = -95;
      if (shoeRect) {
        const slotRect = slotEl.getBoundingClientRect();
        const rawDx =
          shoeRect.left +
          shoeRect.width / 2 -
          (slotRect.left + slotRect.width / 2);
        const rawDy =
          shoeRect.top +
          shoeRect.height / 2 -
          (slotRect.top + slotRect.height / 2);
        dx = rawDx;
        dy = rawDy / COS_BOARD_TILT;
      }

      const { delay, travel, flip } = getBoardTimings(i, i - startNewIndex);
      dealEl.style.setProperty('--rp-flight-x', `${dx.toFixed(1)}px`);
      dealEl.style.setProperty('--rp-flight-y', `${dy.toFixed(1)}px`);
      dealEl.style.setProperty('--rp-deal-delay', `${delay}ms`);
      dealEl.style.setProperty('--rp-deal-duration', `${travel}ms`);
      dealEl.style.setProperty(
        '--rp-flip-delay',
        `${delay + Math.round(travel * 0.55)}ms`
      );
      dealEl.style.setProperty('--rp-flip-duration', `${flip}ms`);
      dealEl.classList.add('is-dealing');
    }
  }, [cards, handId, reducedMotion, startNewIndex]);

  return (
    <div
      ref={boardRef}
      className="rp-community-board"
      aria-label={
        cards.length > 0 ? 'Community cards' : 'No community cards dealt yet'
      }
    >
      {Array.from({ length: 5 }, (_, index) => {
        const card = cards[index] ?? null;

        return (
          <div
            className="rp-board-slot"
            key={index}
            ref={(el) => {
              slotRefs.current[index] = el;
            }}
          >
            {card !== null && (
              <div
                key={`${handId}-${index}-${card}`}
                className="rp-board-deal"
              >
                <VintageCard
                  card={card}
                  faceUp
                  highlighted={winningCards?.includes(card) ?? false}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
