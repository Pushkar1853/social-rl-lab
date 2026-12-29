import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { BaselineRecord } from '../data/types';

interface TokenLogProbInspectorProps {
  record: BaselineRecord;
}

function getBarColor(lp: number): string {
  if (lp === 0) return 'var(--lp-zero)';
  if (lp > -0.35) return 'var(--lp-high)';
  if (lp > -1.0) return 'var(--lp-mid)';
  if (lp > -2.0) return 'var(--lp-low)';
  return 'var(--lp-very-low)';
}

function getBucketLabel(lp: number): string {
  if (lp === 0) return '0.0 (float16 saturated)';
  if (lp > -0.35) return 'High confidence (> −0.35)';
  if (lp > -1.0) return 'Moderate (−0.35 to −1.00)';
  if (lp > -2.0) return 'Low (−1.00 to −2.00)';
  return 'Very low (≤ −2.00)';
}

export function TokenLogProbInspector({ record }: TokenLogProbInspectorProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Reset selection to token 0 (or steepest drop) when switching records
  useEffect(() => {
    setSelectedIdx(0);
    setHoveredIdx(null);
  }, [record.id]);

  const lps = record.token_logprobs;
  const activeIdx = hoveredIdx !== null ? hoveredIdx : selectedIdx;
  const safeIdx = Math.min(Math.max(activeIdx, 0), Math.max(lps.length - 1, 0));
  const activeLp = lps[safeIdx] ?? 0;
  const impliedProbPct = (Math.exp(activeLp) * 100).toFixed(1);

  // Scale bar height by surprise (-log p), capped against max(3.5, |minLogProb|)
  const maxMagnitude = Math.max(3.5, Math.abs(record.minLogProb));

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = Math.min(idx + 1, lps.length - 1);
    else if (e.key === 'ArrowLeft') nextIdx = Math.max(idx - 1, 0);
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = lps.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setSelectedIdx(nextIdx);
      setHoveredIdx(null);
      buttonRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      className="token-inspector"
      aria-label="Per-token log-probability inspector"
    >
      <div className="token-inspector__header">
        <span className="meta-label">
          PER-TOKEN SURPRISE (−LOG P) BY COMPLETION INDEX · {lps.length} TOKENS
        </span>

        <div className="token-legend" aria-label="Log-probability color scale">
          <span className="token-legend__item">
            <span
              className="token-legend__box"
              style={{ backgroundColor: 'var(--lp-high)' }}
              aria-hidden="true"
            />
            &gt; −0.35
          </span>
          <span className="token-legend__item">
            <span
              className="token-legend__box"
              style={{ backgroundColor: 'var(--lp-mid)' }}
              aria-hidden="true"
            />
            −0.35..−1.0
          </span>
          <span className="token-legend__item">
            <span
              className="token-legend__box"
              style={{ backgroundColor: 'var(--lp-low)' }}
              aria-hidden="true"
            />
            −1.0..−2.0
          </span>
          <span className="token-legend__item">
            <span
              className="token-legend__box"
              style={{ backgroundColor: 'var(--lp-very-low)' }}
              aria-hidden="true"
            />
            ≤ −2.0 / selected
          </span>
        </div>
      </div>

      <div className="token-readout" aria-live="polite">
        <div>
          <span className="token-readout__k">Token position</span>
          <span className="token-readout__v token-readout__v--gold">
            #{String(safeIdx + 1).padStart(3, '0')} /{' '}
            {String(lps.length).padStart(3, '0')}
          </span>
        </div>
        <div>
          <span className="token-readout__k">Stored log-prob</span>
          <span className="token-readout__v">{activeLp.toFixed(4)}</span>
        </div>
        <div>
          <span className="token-readout__k">Implied prob exp(lp)</span>
          <span className="token-readout__v">{impliedProbPct}%</span>
        </div>
        <div>
          <span className="token-readout__k">Band</span>
          <span className="token-readout__v">{getBucketLabel(activeLp)}</span>
        </div>
      </div>

      <div className="token-chart-wrap">
        <div
          className="token-bars"
          role="listbox"
          aria-label="Token log-probability bars indexed by position"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {lps.map((lp, idx) => {
            const surprise = Math.abs(lp);
            // Taller bar = lower probability (higher surprise); 0.0 gets a crisp baseline tick
            const heightPct =
              lp === 0
                ? 4
                : Math.max(8, Math.min(100, (surprise / maxMagnitude) * 100));
            const isSelected = idx === safeIdx;

            return (
              <button
                key={idx}
                ref={(el) => {
                  buttonRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                aria-label={`Token position ${idx + 1} of ${lps.length}, log probability ${lp.toFixed(
                  4
                )}`}
                className={
                  isSelected
                    ? 'token-bar-btn token-bar-btn--selected'
                    : 'token-bar-btn'
                }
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
                  className="token-bar-fill"
                  style={{
                    height: `${heightPct.toFixed(1)}%`,
                    backgroundColor: getBarColor(lp),
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="token-axis" aria-hidden="true">
          <span>t₀ (pos 1)</span>
          <span>
            min {record.minLogProb.toFixed(4)} · median{' '}
            {record.medianLogProb.toFixed(4)} · exact 0.0 count:{' '}
            {record.zeroLogProbCount}
          </span>
          <span>
            t{lps.length - 1} (pos {lps.length})
          </span>
        </div>
      </div>

      <p className="token-caveat">
        Source JSONL stores numeric <code>token_logprobs</code> without decoded
        token strings; bars are indexed strictly by completion token position (
        <code>logits[P−1:-1]</code> vs <code>labels[P:]</code>). Use mouse,
        touch, or ← / → / Home / End keys to inspect individual positions.
      </p>
    </div>
  );
}
