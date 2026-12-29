import { memo, type CSSProperties } from 'react';

export type ChipDenomination = 50 | 100 | 500;

interface ChipFaceProps {
  readonly denomination: ChipDenomination;
}

const CHIP_COLORS: Record<ChipDenomination, readonly [string, string, string]> = {
  50: ['#84332D', '#E7D5B1', '#4D1D19'],
  100: ['#285442', '#E7D5B1', '#173328'],
  500: ['#B88C42', '#2C2117', '#775426'],
};

export const ChipFace = memo(function ChipFace({
  denomination,
}: ChipFaceProps) {
  const [body, insert, edge] = CHIP_COLORS[denomination];

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={edge} />
      <circle cx="50" cy="50" r="46" fill={body} />

      {Array.from({ length: 8 }, (_, index) => (
        <path
          key={index}
          d="M43 4Q50 2 57 4L55 17Q50 15 45 17Z"
          transform={`rotate(${index * 45} 50 50)`}
          fill={insert}
        />
      ))}

      <circle
        cx="50"
        cy="50"
        r="32"
        fill="none"
        stroke={insert}
        strokeWidth="1.6"
      />

      <circle
        cx="50"
        cy="50"
        r="28"
        fill="none"
        stroke={insert}
        strokeWidth="0.9"
        strokeDasharray="1.5 2"
      />

      <circle
        cx="50"
        cy="50"
        r="21"
        fill={insert}
        opacity="0.94"
      />

      <text
        x="50"
        y="56"
        fontFamily="Georgia, serif"
        fontWeight="700"
        fontSize="18"
        textAnchor="middle"
        fill={denomination === 500 ? body : edge}
      >
        {denomination}
      </text>

      <path
        d="M11 30Q28 1 61 5"
        stroke="#FFF1C8"
        strokeOpacity="0.36"
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
});

export interface PileSpec {
  readonly left: string;
  readonly top: string;
  readonly count: number;
  readonly denomination: ChipDenomination;
}

export function ChipPile({
  left,
  top,
  count,
  denomination,
  seedOffset = 0,
}: PileSpec & { readonly seedOffset?: number }) {
  if (count <= 0) return null;

  const [, insert, edge] = CHIP_COLORS[denomination];
  const clamped = Math.min(12, count);

  return (
    <div
      className="rp-chip-stack"
      style={{
        left,
        top,
        transform: 'translate(-50%, -50%)',
        '--rp-chip-edge': edge,
        '--rp-chip-insert': insert,
      } as CSSProperties}
    >
      {Array.from({ length: clamped }, (_, index) => {
        const turn = ((index * 17 + seedOffset * 31) % 45) - 22;
        const isTop = index === clamped - 1;

        return (
          <div
            key={index}
            className="rp-chip-disc"
            style={{
              '--rp-layer': index,
              '--rp-chip-turn': `${turn}deg`,
            } as CSSProperties}
          >
            <span className="rp-chip-disc__side" />
            {isTop && (
              <span className="rp-chip-disc__face">
                <ChipFace denomination={denomination} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface ChipStackProps {
  readonly seat: 0 | 1;
  readonly amount: number;
}

function buildSeatPiles(amount: number): PileSpec[] {
  if (amount <= 0) return [];

  const visibleCount = Math.min(
    36,
    Math.max(1, Math.round(Math.sqrt(amount) * 0.27))
  );

  if (amount < 500) {
    return [
      { left: '48%', top: '48%', count: Math.min(12, visibleCount), denomination: 50 },
    ];
  }

  if (amount < 2500) {
    const a = Math.min(12, Math.ceil(visibleCount * 0.55));
    const b = Math.min(12, Math.max(1, visibleCount - a));
    return [
      { left: '30%', top: '56%', count: a, denomination: 100 },
      { left: '66%', top: '38%', count: b, denomination: 50 },
    ];
  }

  const pB = Math.min(12, Math.ceil(visibleCount * 0.38));
  const pA = Math.min(12, Math.ceil((visibleCount - pB) * 0.52));
  const pC = Math.min(12, Math.max(1, visibleCount - pB - pA));

  const piles: PileSpec[] = [
    { left: '48%', top: '28%', count: pB, denomination: 500 },
    { left: '20%', top: '58%', count: pA, denomination: 100 },
    { left: '76%', top: '64%', count: pC, denomination: 50 },
  ];

  if (amount > 10_000) {
    piles.push({ left: '54%', top: '86%', count: 1, denomination: 500 });
  }

  return piles;
}

export function ChipStack({ seat, amount }: ChipStackProps) {
  const piles = buildSeatPiles(amount);
  if (piles.length === 0) return null;

  return (
    <div
      className={`rp-chip-cluster rp-chip-cluster--${seat === 0 ? 'visitor' : 'ai'}`}
      aria-hidden="true"
    >
      {piles.map((pile, index) => (
        <ChipPile
          key={index}
          {...pile}
          seedOffset={seat * 7 + index}
        />
      ))}
    </div>
  );
}
