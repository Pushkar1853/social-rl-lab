import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { BaselineRecord } from '../data/types';

interface InkDensityPlotProps {
  record: BaselineRecord;
}

// Shared vertical scale across all 15 records (global min is -3.6797)
const SHARED_MAX_SURPRISE = 3.8;

function barVariantClass(
  lp: number,
  isSelected: boolean,
  isHovered: boolean
): string {
  const classes = ['ink-bar-btn'];
  if (lp === 0) classes.push('ink-bar-btn--zero');
  else if (lp <= -2.0) classes.push('ink-bar-btn--very-low');
  else if (lp <= -1.0) classes.push('ink-bar-btn--low');
  if (isHovered && !isSelected) classes.push('ink-bar-btn--hovered');
  if (isSelected) classes.push('ink-bar-btn--selected');
  return classes.join(' ');
}

export function InkDensityPlot({ record }: InkDensityPlotProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const barRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setSelectedIdx(0);
    setHoveredIdx(null);
  }, [record.id]);

  const lps = record.token_logprobs;
  const activeIdx = hoveredIdx !== null ? hoveredIdx : selectedIdx;
  const safeIdx = Math.min(Math.max(activeIdx, 0), Math.max(lps.length - 1, 0));
  const activeLp = lps[safeIdx] ?? 0;

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = Math.min(idx + 1, lps.length - 1);
    else if (e.key === 'ArrowLeft') next = Math.max(idx - 1, 0);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = lps.length - 1;

    if (next !== null) {
      e.preventDefault();
      setSelectedIdx(next);
      setHoveredIdx(null);
      barRefs.current[next]?.focus();
    }
  };

  return (
    <div
      className="ink-plot"
      aria-label="Positional token log-probability ink-density plot"
    >
      <div className="ink-plot__readout" aria-live="polite">
        <div>
          <span className="ink-plot__k">Token position</span>
          <span className="ink-plot__v">
            #{String(safeIdx + 1).padStart(3, '0')} /{' '}
            {String(lps.length).padStart(3, '0')}
          </span>
        </div>
        <div>
          <span className="ink-plot__k">Stored log-prob</span>
          <span className="ink-plot__v">{activeLp.toFixed(4)}</span>
        </div>
        <div>
          <span className="ink-plot__k">Implied exp(lp)</span>
          <span className="ink-plot__v">
            {(Math.exp(activeLp) * 100).toFixed(1)}%
            {activeLp === 0 ? ' (0.0)' : ''}
          </span>
        </div>
      </div>

      <div className="ink-plot__bars-wrap">
        <div
          className="ink-plot__bars"
          role="listbox"
          aria-label="Positional token log-probability marks"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {lps.map((lp, idx) => {
            const isSelected = idx === selectedIdx;
            const isHovered = hoveredIdx === idx;
            const heightPct =
              lp === 0
                ? 5
                : Math.max(
                    8,
                    Math.min(100, (Math.abs(lp) / SHARED_MAX_SURPRISE) * 100)
                  );
            return (
              <button
                key={idx}
                ref={(el) => {
                  barRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                aria-label={`Position ${idx + 1} of ${lps.length}, log-probability ${lp.toFixed(
                  4
                )}`}
                className={barVariantClass(lp, isSelected, isHovered)}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => {
                  setSelectedIdx(idx);
                  setHoveredIdx(null);
                }}
                onClick={() => {
                  setSelectedIdx(idx);
                  setHoveredIdx(null);
                }}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                <span
                  className="ink-bar-fill"
                  style={{ height: `${heightPct.toFixed(1)}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="ink-plot__axis" aria-hidden="true">
        <span>pos 1</span>
        <span>shared scale: 0.0 to −{SHARED_MAX_SURPRISE.toFixed(1)}</span>
        <span>pos {lps.length}</span>
      </div>

      <div className="ink-plot__legend">
        <span>
          <span
            className="ink-plot__swatch"
            style={{ background: 'var(--am-plot-zero)' }}
          />
          0.0 (float16)
        </span>
        <span>
          <span
            className="ink-plot__swatch"
            style={{ background: 'var(--am-plot-normal)' }}
          />
          −1 &lt; lp &lt; 0
        </span>
        <span>
          <span
            className="ink-plot__swatch"
            style={{ background: 'var(--am-plot-low)' }}
          />
          −2 &lt; lp ≤ −1
        </span>
        <span>
          <span
            className="ink-plot__swatch"
            style={{ background: 'var(--am-plot-very-low)' }}
          />
          lp ≤ −2
        </span>
        <span>
          <span
            className="ink-plot__swatch"
            style={{ background: 'var(--am-plot-selected)' }}
          />
          Selected position
        </span>
      </div>

      <p className="ink-plot__caveat">
        <strong>Positional log-probability only:</strong> the source JSONL
        records numeric <code>token_logprobs</code> without decoded token
        strings. Higher probability (closer to <code>0.0</code>) measures
        generation likelihood under the model, <strong>not</strong> factual
        correctness. Use pointer, touch, or ← / → / Home / End keys to scrub.
      </p>
    </div>
  );
}
