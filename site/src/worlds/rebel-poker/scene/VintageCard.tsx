import { memo, useId } from 'react';
import {
  cardRank,
  cardSuit,
  RANK_CHARS,
  RANK_NAMES,
  SUIT_NAMES,
  type SuitIndex,
} from '../game/cards';
import type { Card } from '../game/types';

export interface VintageCardProps {
  readonly card: Card | null;
  readonly faceUp: boolean;
  readonly highlighted?: boolean;
  readonly className?: string;
  readonly flipDelayMs?: number;
  readonly flipDurationMs?: number;
}

const RED_INK = '#9A271F';
const BLACK_INK = '#1C1814';
const GOLD_INK = '#967346';

const SUIT_PATHS: Record<SuitIndex, string> = {
  // Clubs
  0: 'M12 1.5C8.6 1.5 6.5 4.3 7.3 7.3C7.6 8.5 8.5 9.6 9.4 10.4C7.8 9.6 6.2 9.2 4.7 9.8C1.3 11.1 .7 15.1 2.9 17.5C5.1 20 9.1 19.2 10.9 16C10.7 19.2 9.5 21.2 7.6 22.5H16.4C14.5 21.2 13.3 19.2 13.1 16C14.9 19.2 18.9 20 21.1 17.5C23.3 15.1 22.7 11.1 19.3 9.8C17.8 9.2 16.2 9.6 14.6 10.4C15.5 9.6 16.4 8.5 16.7 7.3C17.5 4.3 15.4 1.5 12 1.5Z',
  // Diamonds
  1: 'M12 1C14.6 5 17.5 8.5 21 12C17.5 15.5 14.6 19 12 23C9.4 19 6.5 15.5 3 12C6.5 8.5 9.4 5 12 1Z',
  // Hearts
  2: 'M12 22C10.2 19.3 3.1 14 1.9 9.6C.8 5.2 3.7 1.9 7.3 2.1C9.6 2.2 11.1 3.7 12 5.3C12.9 3.7 14.4 2.2 16.7 2.1C20.3 1.9 23.2 5.2 22.1 9.6C20.9 14 13.8 19.3 12 22Z',
  // Spades
  3: 'M12 1C10.3 3.9 3.1 9 2 12.8C.8 16.7 3.6 19.6 7 19C8.8 18.7 10.1 17.3 10.9 15.5C10.8 18.8 9.6 21.1 7.4 22.5H16.6C14.4 21.1 13.2 18.8 13.1 15.5C13.9 17.3 15.2 18.7 17 19C20.4 19.6 23.2 16.7 22 12.8C20.9 9 13.7 3.9 12 1Z',
};

type PipPosition = readonly [number, number];

const PIP_LAYOUTS: Record<number, readonly PipPosition[]> = {
  2: [[90, 58], [90, 194]],
  3: [[90, 58], [90, 126], [90, 194]],
  4: [[56, 58], [124, 58], [56, 194], [124, 194]],
  5: [
    [56, 58], [124, 58],
    [90, 126],
    [56, 194], [124, 194],
  ],
  6: [
    [56, 58], [124, 58],
    [56, 126], [124, 126],
    [56, 194], [124, 194],
  ],
  7: [
    [56, 58], [124, 58],
    [90, 92],
    [56, 126], [124, 126],
    [56, 194], [124, 194],
  ],
  8: [
    [56, 58], [124, 58],
    [90, 92],
    [56, 126], [124, 126],
    [90, 160],
    [56, 194], [124, 194],
  ],
  9: [
    [56, 54], [124, 54],
    [56, 102], [124, 102],
    [90, 126],
    [56, 150], [124, 150],
    [56, 198], [124, 198],
  ],
  10: [
    [56, 54], [124, 54],
    [90, 78],
    [56, 102], [124, 102],
    [56, 150], [124, 150],
    [90, 174],
    [56, 198], [124, 198],
  ],
};

const COURT_MOTIFS: Record<'J' | 'Q' | 'K', string> = {
  J: 'M65 96L114 148M115 96L66 148M60 103L73 91M107 91L120 103',
  Q: 'M61 116Q90 132 119 116L112 139H68ZM61 116L66 97L79 112L90 91L101 112L114 97L119 116Z',
  K: 'M59 101L75 115L90 88L105 115L121 101L113 138H67ZM67 130H113M71 144H109',
};

function SuitPip({
  suit,
  x,
  y,
  size,
  inverted = false,
}: {
  suit: SuitIndex;
  x: number;
  y: number;
  size: number;
  inverted?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${inverted ? 180 : 0}) scale(${size / 24}) translate(-12 -12)`}
    >
      <path
        d={SUIT_PATHS[suit]}
        fill={suit === 1 || suit === 2 ? RED_INK : BLACK_INK}
      />
    </g>
  );
}

const CardFace = memo(function CardFace({
  card,
  uid,
}: {
  card: Card;
  uid: string;
}) {
  const rank = cardRank(card);
  const suit = cardSuit(card);
  const rankChar = RANK_CHARS[rank];
  const displayRank = rankChar === 'T' ? '10' : rankChar;
  const red = suit === 1 || suit === 2;
  const ink = red ? RED_INK : BLACK_INK;
  const number = rank + 2;
  const isAce = rankChar === 'A';
  const isCourt = rankChar === 'J' || rankChar === 'Q' || rankChar === 'K';

  const cornerIndex = (
    <g fill={ink}>
      <text
        x="21"
        y="34"
        textAnchor="middle"
        fontFamily="Georgia, 'Playfair Display', 'Archivo', serif"
        fontWeight="700"
        fontSize={displayRank === '10' ? 24 : 29}
        letterSpacing="-1"
      >
        {displayRank}
      </text>
      <SuitPip suit={suit} x={21} y={50} size={18} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 180 252"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-paper`} cx="45%" cy="35%" r="79%">
          <stop offset="0%" stopColor="#F1E5C9" />
          <stop offset="72%" stopColor="#EDDEBE" />
          <stop offset="100%" stopColor="#E4D2AC" />
        </radialGradient>

        <filter
          id={`${uid}-grain`}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves={3}
            seed={17}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>

        <clipPath id={`${uid}-clip`}>
          <rect width="180" height="252" rx="9" />
        </clipPath>
      </defs>

      <rect
        x="0.75"
        y="0.75"
        width="178.5"
        height="250.5"
        rx="9"
        fill={`url(#${uid}-paper)`}
        stroke="#B8A37A"
        strokeWidth="1.5"
      />

      <rect
        x="7"
        y="7"
        width="166"
        height="238"
        rx="5"
        fill="none"
        stroke="#846A43"
        strokeOpacity="0.44"
        strokeWidth="0.8"
      />

      <rect
        x="10"
        y="10"
        width="160"
        height="232"
        rx="3.5"
        fill="none"
        stroke="#846A43"
        strokeOpacity="0.22"
        strokeWidth="0.55"
      />

      {/* Top-left and rotated bottom-right corner indices */}
      {cornerIndex}
      <g transform="rotate(180 90 126)">{cornerIndex}</g>

      {/* Number card pips (2-10) */}
      {PIP_LAYOUTS[number]?.map(([x, y], index) => (
        <SuitPip
          key={index}
          suit={suit}
          x={x}
          y={y}
          size={number >= 9 ? 23 : 27}
          inverted={y > 126}
        />
      ))}

      {/* Ace medallion */}
      {isAce && (
        <g>
          <ellipse
            cx="90"
            cy="126"
            rx="46"
            ry="66"
            fill="none"
            stroke={GOLD_INK}
            strokeWidth="1.35"
          />
          <ellipse
            cx="90"
            cy="126"
            rx="41"
            ry="61"
            fill="none"
            stroke={GOLD_INK}
            strokeWidth="0.7"
            strokeDasharray="2 2"
          />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="90"
              y1="82"
              x2="90"
              y2="91"
              stroke={GOLD_INK}
              strokeOpacity="0.55"
              strokeWidth="0.9"
              transform={`rotate(${i * 30} 90 126)`}
            />
          ))}
          <SuitPip suit={suit} x={90} y={126} size={62} />
        </g>
      )}

      {/* Court heraldic badges (J, Q, K) */}
      {isCourt && (
        <g>
          <ellipse
            cx="90"
            cy="126"
            rx="48"
            ry="69"
            fill="none"
            stroke={GOLD_INK}
            strokeWidth="1.4"
          />
          <ellipse
            cx="90"
            cy="126"
            rx="43"
            ry="64"
            fill="none"
            stroke={GOLD_INK}
            strokeWidth="0.7"
            strokeDasharray="2 2"
          />

          <SuitPip suit={suit} x={90} y={72} size={18} />
          <SuitPip suit={suit} x={90} y={180} size={18} inverted />

          {rankChar === 'J' ? (
            <>
              <path
                d={COURT_MOTIFS.J}
                fill="none"
                stroke={ink}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x="90"
                y="133"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontWeight="700"
                fontSize="24"
                fill={GOLD_INK}
              >
                J
              </text>
            </>
          ) : (
            <>
              <path
                d={COURT_MOTIFS[rankChar]}
                fill={rankChar === 'Q' ? ink : 'none'}
                fillOpacity={rankChar === 'Q' ? 0.16 : 0}
                stroke={ink}
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {rankChar === 'Q' && (
                <circle cx="90" cy="127" r="4" fill={GOLD_INK} stroke={ink} strokeWidth="1" />
              )}
              <text
                x="90"
                y="162"
                textAnchor="middle"
                fontFamily="Georgia, serif"
                fontWeight="700"
                fontSize="16"
                fill={ink}
                letterSpacing="1.5"
              >
                {rankChar === 'Q' ? 'QUEEN' : 'KING'}
              </text>
            </>
          )}
        </g>
      )}

      {/* Subtle static paper grain overlay */}
      <rect
        width="180"
        height="252"
        filter={`url(#${uid}-grain)`}
        clipPath={`url(#${uid}-clip)`}
        opacity="0.055"
        style={{ mixBlendMode: 'multiply' }}
      />
    </svg>
  );
});

const CardBack = memo(function CardBack({ uid }: { uid: string }) {
  return (
    <svg
      viewBox="0 0 180 252"
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`${uid}-lattice`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M8 0L16 8L8 16L0 8Z M4 8L8 4L12 8L8 12Z"
            fill="none"
            stroke="#D8E1EE"
            strokeWidth="0.75"
            opacity="0.69"
          />
          <circle cx="8" cy="8" r="0.9" fill="#D8E1EE" />
        </pattern>
      </defs>

      <rect width="180" height="252" rx="9" fill="#E8DCBF" />
      <rect x="6" y="6" width="168" height="240" rx="5" fill="#243E63" />

      <rect
        x="11"
        y="11"
        width="158"
        height="230"
        rx="3"
        fill={`url(#${uid}-lattice)`}
        stroke="#D8E1EE"
        strokeWidth="1.5"
      />

      <rect
        x="15"
        y="15"
        width="150"
        height="222"
        rx="2"
        fill="none"
        stroke="#D8E1EE"
        strokeWidth="0.7"
      />

      <g transform="translate(90 126)" fill="none" stroke="#D8E1EE">
        <circle r="52" fill="#243E63" strokeWidth="1.5" />
        <circle r="47" strokeWidth="0.8" />
        <circle r="42" strokeDasharray="2 2" />

        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d="M0 -40C-15 -28 -13 -10 0 0C13 -10 15 -28 0 -40Z"
            transform={`rotate(${i * 22.5})`}
            strokeWidth="0.85"
          />
        ))}

        <circle r="12" fill="#243E63" />
        <path d="M0 -9L7 0L0 9L-7 0Z" fill="#D8E1EE" />
      </g>

      {[0, 180].map((angle) => (
        <g
          key={angle}
          transform={`rotate(${angle} 90 126)`}
          stroke="#D8E1EE"
          strokeWidth="1.15"
          fill="none"
        >
          <path d="M23 58V23H58Q34 29 34 44Q34 56 23 58Z" />
          <path d="M157 58V23H122Q146 29 146 44Q146 56 157 58Z" />
          <path d="M64 32Q90 14 116 32Q90 50 64 32Z" />
          <circle cx="90" cy="32" r="5" />
        </g>
      ))}
    </svg>
  );
});

export function VintageCard({
  card,
  faceUp,
  highlighted = false,
  className = '',
  flipDelayMs,
  flipDurationMs,
}: VintageCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const visible = faceUp && card !== null;

  const label = visible
    ? `${RANK_NAMES[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}`
    : 'Face-down card';

  const rotorStyle =
    flipDelayMs !== undefined || flipDurationMs !== undefined
      ? ({
          ...(flipDelayMs !== undefined
            ? { transitionDelay: `${flipDelayMs}ms` }
            : {}),
          ...(flipDurationMs !== undefined
            ? { transitionDuration: `${flipDurationMs}ms` }
            : {}),
        } as React.CSSProperties)
      : undefined;

  return (
    <div
      className={`rp-vcard${className ? ` ${className}` : ''}`}
      data-face-up={visible}
      data-winning={highlighted}
      role="img"
      aria-label={label}
    >
      <div className="rp-vcard__rotor" style={rotorStyle}>
        <div className="rp-vcard__side rp-vcard__front">
          {visible && <CardFace card={card} uid={uid} />}
        </div>
        <div className="rp-vcard__side rp-vcard__back">
          <CardBack uid={uid} />
        </div>
      </div>
    </div>
  );
}
