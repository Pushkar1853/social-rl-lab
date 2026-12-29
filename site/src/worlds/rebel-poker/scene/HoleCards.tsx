import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import type { Card } from '../game/types';
import { VintageCard } from './VintageCard';

interface HoleCardsProps {
  readonly seat: 0 | 1;
  readonly cards: readonly Card[];
  readonly faceUp: boolean;
  readonly buttonSeat?: 0 | 1;
  readonly thinking?: boolean;
  readonly peeking?: boolean;
  readonly disabled?: boolean;
  readonly onTogglePeek?: () => void;
  readonly handId: number;
  readonly reducedMotion: boolean;
  readonly winningCards?: readonly Card[];
}

function getHoleDealTiming(seat: 0 | 1, cardIndex: 0 | 1, buttonSeat: 0 | 1) {
  // First dealt to non-button (big blind / out-of-position) or alternating from button
  const firstRecipient: 0 | 1 = buttonSeat === 0 ? 1 : 0;
  const order =
    seat === firstRecipient ? cardIndex * 2 : cardIndex * 2 + 1;
  const delays = [0, 105, 210, 315];
  const durations = [360, 410, 360, 410];
  return {
    delay: delays[order] ?? 0,
    duration: durations[order] ?? 380,
  };
}

export function HoleCards({
  seat,
  cards,
  faceUp,
  buttonSeat = 0,
  thinking = false,
  peeking = false,
  disabled = false,
  onTogglePeek,
  handId,
  reducedMotion,
  winningCards,
}: HoleCardsProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const flightRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastHandIdRef = useRef<number>(-1);

  // Deal-in flight from deck shoe whenever handId changes
  useLayoutEffect(() => {
    if (lastHandIdRef.current === handId) return;
    lastHandIdRef.current = handId;

    if (reducedMotion || typeof window === 'undefined') return;

    const container = containerRef.current;
    const shoeEl = container?.parentElement?.querySelector('.rp-deck-shoe');
    const shoeRect = shoeEl?.getBoundingClientRect();
    const animations: Animation[] = [];

    const tiltDeg = seat === 0 ? 23 : 54;
    const cosTilt = Math.cos((tiltDeg * Math.PI) / 180);

    ([0, 1] as const).forEach((idx) => {
      const flightEl = flightRefs.current[idx];
      if (!flightEl || typeof flightEl.animate !== 'function') return;

      let dx = seat === 0 ? -180 : -140;
      let dy = seat === 0 ? -240 : 90;

      if (shoeRect) {
        const rect = flightEl.getBoundingClientRect();
        if (rect.width > 0) {
          dx =
            shoeRect.left +
            shoeRect.width / 2 -
            (rect.left + rect.width / 2);
          dy =
            (shoeRect.top +
              shoeRect.height / 2 -
              (rect.top + rect.height / 2)) /
            cosTilt;
        }
      }

      const { delay, duration } = getHoleDealTiming(seat, idx, buttonSeat);
      const anim = flightEl.animate(
        [
          {
            opacity: 0,
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 60px) scale(0.55) rotateZ(-14deg)`,
          },
          {
            opacity: 1,
            offset: 0.14,
            transform: `translate3d(${(dx * 0.8).toFixed(1)}px, ${(dy * 0.8).toFixed(1)}px, 46px) scale(0.72) rotateZ(-9deg)`,
          },
          {
            opacity: 1,
            transform: 'translate3d(0, 0, 0) scale(1) rotateZ(0deg)',
          },
        ],
        {
          duration,
          delay,
          easing: 'cubic-bezier(0.22, 0.78, 0.24, 1)',
          fill: 'backwards',
        }
      );
      animations.push(anim);
    });

    return () => {
      animations.forEach((a) => a.cancel());
    };
  }, [handId, seat, buttonSeat, reducedMotion]);

  const handleCardPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || disabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    event.currentTarget.style.setProperty(
      '--rp-card-rx',
      `${Math.max(-4, Math.min(4, -y * 8)).toFixed(2)}deg`
    );
    event.currentTarget.style.setProperty(
      '--rp-card-ry',
      `${Math.max(-4, Math.min(4, x * 8)).toFixed(2)}deg`
    );
  };

  const handleCardPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--rp-card-rx', '0deg');
    event.currentTarget.style.setProperty('--rp-card-ry', '0deg');
  };

  if (seat === 1) {
    return (
      <div
        ref={(el) => {
          containerRef.current = el;
        }}
        className="rp-hole rp-hole--ai"
        data-thinking={thinking}
        data-revealed={faceUp}
      >
        {[0, 1].map((idx) => {
          const card = faceUp ? (cards[idx] ?? null) : null;
          const highlighted =
            faceUp && card !== null && (winningCards?.includes(card) ?? false);

          return (
            <div className="rp-hole__card" key={idx}>
              <div
                className="rp-hole__flight"
                ref={(el) => {
                  flightRefs.current[idx] = el;
                }}
              >
                <div className="rp-hole__surface">
                  <VintageCard
                    card={card}
                    faceUp={faceUp}
                    highlighted={highlighted}
                    flipDurationMs={560}
                    flipDelayMs={faceUp ? idx * 125 : 0}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <button
      ref={(el) => {
        containerRef.current = el;
      }}
      type="button"
      className="rp-hole rp-hole--visitor"
      aria-label={peeking ? 'Lower your cards' : 'Inspect your cards'}
      aria-pressed={peeking}
      disabled={disabled}
      data-peeking={peeking}
      onClick={onTogglePeek}
    >
      {[0, 1].map((idx) => {
        const card = cards[idx] ?? null;
        const highlighted =
          card !== null && (winningCards?.includes(card) ?? false);

        return (
          <div
            className="rp-hole__card"
            key={idx}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <div
              className="rp-hole__flight"
              ref={(el) => {
                flightRefs.current[idx] = el;
              }}
            >
              <div className="rp-hole__surface">
                <VintageCard
                  card={card}
                  faceUp={faceUp && card !== null}
                  highlighted={highlighted}
                />
              </div>
            </div>
          </div>
        );
      })}
    </button>
  );
}
