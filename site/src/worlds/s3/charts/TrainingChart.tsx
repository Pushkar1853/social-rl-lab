import { useState } from 'react';
import {
  TRAINING_ANNOTATIONS,
  TRAINING_DYNAMICS_200,
} from '../data/paperResults';

interface TrainingChartProps {
  reducedMotion: boolean;
}

const SERIES_META = [
  {
    id: 's3' as const,
    name: 's³ (Ours)',
    color: 'var(--ochre)',
    dashArray: undefined,
    points: TRAINING_DYNAMICS_200.s3,
  },
  {
    id: 'onlineSft' as const,
    name: 's³: Online SFT',
    color: 'var(--silver)',
    dashArray: '6 4',
    points: TRAINING_DYNAMICS_200.onlineSft,
  },
  {
    id: 'individualReward' as const,
    name: 's³: Individual Reward',
    color: 'var(--cool)',
    dashArray: '2 3',
    points: TRAINING_DYNAMICS_200.individualReward,
  },
] as const;

export function TrainingChart({ reducedMotion }: TrainingChartProps) {
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const activeIdx = pinnedIdx ?? hoverIdx;
  const visibleSeries = SERIES_META.filter((s) => !hiddenIds.has(s.id));

  const toggleSeries = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < SERIES_META.length - 1) next.add(id);
      return next;
    });
  };

  const width = 1040;
  const height = 310;
  const padLeft = 52;
  const padRight = 28;
  const padTop = 32;
  const padBottom = 44;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xScale = (step: number) => padLeft + ((step - 1) / 199) * plotW;
  const yScale = (v: number) => padTop + ((100 - v) / 100) * plotH;

  const steps = TRAINING_DYNAMICS_200.s3.map((p) => p[0]);

  return (
    <figure
      className="s3-figure s3-figure--full"
      data-s3-reveal={!reducedMotion ? 'line' : undefined}
    >
      <div className="s3-figure__head">
        <span className="s3-figure__num">FIG 03</span>
        <div>
          <h3 className="s3-figure__title">
            Training dynamics across 200 RL updates (N = 4 Information Aggregation)
          </h3>
          <p className="s3-figure__sub">
            Shared team reward climbs to 95.7% at step 165 while Individual
            Reward peaks at 17.3% (step 89) before collapsing to 7.2% as
            free-riding dominates.
          </p>
        </div>
      </div>

      <div className="s3-legend-bar" role="group" aria-label="Toggle training series">
        {SERIES_META.map((s) => {
          const isHidden = hiddenIds.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className={`s3-legend-btn${isHidden ? ' s3-legend-btn--off' : ''}`}
              aria-pressed={!isHidden}
              onClick={() => toggleSeries(s.id)}
            >
              <span
                className="s3-legend-swatch"
                style={{ background: s.color, borderColor: s.color }}
              />
              <span>{s.name}</span>
            </button>
          );
        })}
      </div>

      <div className="s3-chart-wrap">
        <svg
          className="s3-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Training dynamics over 200 steps comparing s3, Online SFT, and Individual Reward"
        >
          {/* Horizontal gridlines */}
          {[0, 25, 50, 75, 100].map((v) => {
            const y = yScale(v);
            return (
              <g key={v}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth="1"
                  strokeDasharray={v === 0 ? undefined : '2 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--cool)"
                  fontSize="11.5"
                  fontFamily="var(--font-mono)"
                >
                  {v}%
                </text>
              </g>
            );
          })}

          {/* X-axis ticks */}
          {[1, 40, 80, 120, 160, 200].map((step) => (
            <text
              key={step}
              x={xScale(step)}
              y={height - 16}
              textAnchor="middle"
              fill="var(--cool)"
              fontSize="11.5"
              fontFamily="var(--font-mono)"
            >
              {step}
            </text>
          ))}
          <text
            x={padLeft + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            fill="var(--cool)"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
          >
            TRAINING STEP (1 – 200)
          </text>

          {/* Active vertical guide */}
          {activeIdx !== null && (
            <line
              x1={xScale(steps[activeIdx])}
              y1={padTop}
              x2={xScale(steps[activeIdx])}
              y2={height - padBottom}
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.28"
            />
          )}

          {/* Measured curves */}
          {visibleSeries.map((s) => {
            const polyline = s.points
              .map(([step, val]) => `${xScale(step)},${yScale(val)}`)
              .join(' ');
            return (
              <g key={s.id}>
                <polyline
                  className="s3-series-line"
                  points={polyline}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashArray}
                />
                {activeIdx !== null && (
                  <circle
                    cx={xScale(s.points[activeIdx][0])}
                    cy={yScale(s.points[activeIdx][1])}
                    r="4.5"
                    fill={s.color}
                    stroke="var(--night)"
                    strokeWidth="1.2"
                  />
                )}
              </g>
            );
          })}

          {/* Key annotated observations */}
          {TRAINING_ANNOTATIONS.map((ann) => {
            if (hiddenIds.has(ann.series)) return null;
            const x = xScale(ann.step);
            const y = yScale(ann.value);
            const alignEnd = ann.step > 150;
            return (
              <g key={ann.label}>
                <circle cx={x} cy={y} r="4" fill="var(--ink)" />
                <text
                  x={alignEnd ? x - 10 : x + 10}
                  y={ann.series === 's3' ? y - 10 : y - 8}
                  textAnchor={alignEnd ? 'end' : 'start'}
                  fill="var(--ink)"
                  fontSize="11.5"
                  fontFamily="var(--font-mono)"
                >
                  {ann.label}
                </text>
              </g>
            );
          })}

          {/* Interactive hit strips for exact measured steps */}
          {steps.map((step, i) => {
            const x = xScale(step);
            const stripW = plotW / steps.length;
            return (
              <rect
                key={step}
                x={x - stripW / 2}
                y={padTop}
                width={stripW}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={i % 5 === 0 || i === steps.length - 1 ? 0 : -1}
                aria-label={`Inspect training step ${step}`}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                onFocus={() => setHoverIdx(i)}
                onBlur={() => setHoverIdx(null)}
                onClick={() => setPinnedIdx((prev) => (prev === i ? null : i))}
              />
            );
          })}
        </svg>

        <div className="s3-tooltip-bar" aria-live="polite">
          {activeIdx !== null ? (
            <>
              <span className="s3-mono s3-cyan">STEP {steps[activeIdx]}</span>
              {visibleSeries.map((s) => (
                <span key={s.id} className="s3-tooltip-item">
                  <i style={{ background: s.color }} />
                  <span>{s.name}:</span>
                  <strong className="s3-mono">{s.points[activeIdx][1]}%</strong>
                </span>
              ))}
              {pinnedIdx !== null && <span className="s3-muted">(pinned)</span>}
            </>
          ) : (
            <span className="s3-muted">
              Hover, focus, or tap along the curve to inspect exact measured solve rates at each training step.
            </span>
          )}
        </div>
      </div>

      <figcaption className="s3-figure__caption">
        Reported training solve rates across 200 RL updates (9-step moving
        average, arXiv:2611.08615).
      </figcaption>

      <details className="s3-data-details">
        <summary>Accessible data table (FIG 03 · key checkpoints)</summary>
        <table className="s3-mini-table">
          <thead>
            <tr>
              <th>Step</th>
              <th className="s3-num">s³ (Ours)</th>
              <th className="s3-num">s³: Online SFT</th>
              <th className="s3-num">s³: Individual Reward</th>
            </tr>
          </thead>
          <tbody>
            {[0, 10, 22, 30, 41, 50].map((idx) => (
              <tr key={idx}>
                <td className="s3-mono">{TRAINING_DYNAMICS_200.s3[idx][0]}</td>
                <td className="s3-num">{TRAINING_DYNAMICS_200.s3[idx][1]}%</td>
                <td className="s3-num">
                  {TRAINING_DYNAMICS_200.onlineSft[idx][1]}%
                </td>
                <td className="s3-num">
                  {TRAINING_DYNAMICS_200.individualReward[idx][1]}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
