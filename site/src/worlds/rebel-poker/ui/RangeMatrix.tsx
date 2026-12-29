import { useState } from 'react';
import type { RangeMatrixCell } from '../solver/types';

const AXES = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const;

interface RangeMatrixProps {
  readonly cells: readonly RangeMatrixCell[];
  readonly compact?: boolean;
  readonly ariaLabel?: string;
}

export function RangeMatrix({
  cells,
  compact = false,
  ariaLabel = '13 by 13 starting-hand belief range heatmap',
}: RangeMatrixProps) {
  const [hovered, setHovered] = useState<RangeMatrixCell | null>(null);

  return (
    <div className={`rp-matrix${compact ? ' rp-matrix--compact' : ''}`}>
      <div className="rp-matrix__axis-top" aria-hidden="true">
        <span />
        {AXES.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>

      <div className="rp-matrix__body">
        <div className="rp-matrix__axis-left" aria-hidden="true">
          {AXES.map((r) => (
            <span key={r}>{r}</span>
          ))}
        </div>

        <div
          className="rp-matrix__grid"
          role="grid"
          aria-label={ariaLabel}
          onMouseLeave={() => setHovered(null)}
        >
          {cells.map((cell) => {
            const alpha =
              cell.combosRemaining === 0
                ? 0.03
                : 0.08 + cell.intensity * 0.84;
            const bg =
              cell.combosRemaining === 0
                ? 'rgba(148, 163, 184, 0.06)'
                : `rgba(16, 185, 129, ${alpha.toFixed(3)})`;
            const isDiag = cell.row === cell.col;

            return (
              <button
                key={cell.label}
                type="button"
                className={`rp-matrix__cell${isDiag ? ' is-pair' : ''}${
                  hovered?.label === cell.label ? ' is-focused' : ''
                }`}
                style={{ backgroundColor: bg }}
                onMouseEnter={() => setHovered(cell)}
                onFocus={() => setHovered(cell)}
                title={`${cell.label}: ${(cell.posterior * 100).toFixed(2)}% posterior (${cell.density.toFixed(2)}× prior, ${cell.combosRemaining} combos)`}
                aria-label={`${cell.label}, posterior ${(cell.posterior * 100).toFixed(2)} percent`}
              >
                {!compact && cell.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rp-matrix__tooltip" aria-live="polite">
        {hovered ? (
          <>
            <strong>{hovered.label}</strong>
            <span>{(hovered.posterior * 100).toFixed(2)}% prob</span>
            <span>{hovered.density.toFixed(2)}× prior</span>
            <span>{hovered.combosRemaining} combos</span>
          </>
        ) : (
          <span className="rp-muted">
            Hover or focus a cell · Diagonal: pairs · Upper: suited · Lower: offsuit
          </span>
        )}
      </div>
    </div>
  );
}
