import { useState } from 'react';
import {
  formatMeanSe,
  TEAM_SIZES,
  TRAINING_TEAM_SIZE,
  type Point,
} from '../data/paperResults';

export type MarkerShape = 'circle' | 'square' | 'triangle' | 'hollowCircle' | 'diamond';

export interface ScalingSeries {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly marker: MarkerShape;
  readonly dashArray?: string;
  readonly points: readonly Point[];
}

interface ScalingChartProps {
  figureNumber: string;
  title: string;
  subtitle: string;
  series: readonly ScalingSeries[];
  caption: string;
  reducedMotion: boolean;
}

function renderMarker(
  shape: MarkerShape,
  x: number,
  y: number,
  color: string,
  active: boolean
) {
  const r = active ? 5.5 : 4;
  switch (shape) {
    case 'circle':
      return <circle cx={x} cy={y} r={r} fill={color} stroke="var(--night)" strokeWidth="1" />;
    case 'hollowCircle':
      return <circle cx={x} cy={y} r={r} fill="var(--twilight)" stroke={color} strokeWidth="2" />;
    case 'square':
      return (
        <rect
          x={x - r}
          y={y - r}
          width={r * 2}
          height={r * 2}
          fill={color}
          stroke="var(--night)"
          strokeWidth="1"
        />
      );
    case 'triangle': {
      const h = r * 1.25;
      return (
        <polygon
          points={`${x},${y - h} ${x + h},${y + h * 0.8} ${x - h},${y + h * 0.8}`}
          fill={color}
          stroke="var(--night)"
          strokeWidth="1"
        />
      );
    }
    case 'diamond': {
      const d = r * 1.2;
      return (
        <polygon
          points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`}
          fill={color}
          stroke="var(--night)"
          strokeWidth="1"
        />
      );
    }
  }
}

export function ScalingChart({
  figureNumber,
  title,
  subtitle,
  series,
  caption,
  reducedMotion,
}: ScalingChartProps) {
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const activeIdx = pinnedIdx ?? hoverIdx;

  const toggleSeries = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < series.length - 1) next.add(id);
      return next;
    });
  };

  const width = 620;
  const height = 290;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  // Actual numeric N positions on [1..16]
  const xScale = (n: number) => padLeft + ((n - 1) / (16 - 1)) * plotW;
  const yScale = (v: number) => padTop + ((100 - v) / 100) * plotH;

  const visibleSeries = series.filter((s) => !hiddenIds.has(s.id));

  return (
    <figure className="s3-figure" data-s3-reveal={!reducedMotion ? 'line' : undefined}>
      <div className="s3-figure__head">
        <span className="s3-figure__num">{figureNumber}</span>
        <div>
          <h3 className="s3-figure__title">{title}</h3>
          <p className="s3-figure__sub">{subtitle}</p>
        </div>
      </div>

      <div className="s3-legend-bar" role="group" aria-label="Toggle chart series">
        {series.map((s) => {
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
                style={{
                  background: s.marker === 'hollowCircle' ? 'transparent' : s.color,
                  borderColor: s.color,
                }}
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
          aria-label={`${title}: ${subtitle}`}
        >
          {/* Horizontal gridlines 0..100% */}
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

          {/* Vertical dashed marker at N=4 TRAINING TEAM SIZE */}
          <g>
            <line
              x1={xScale(TRAINING_TEAM_SIZE)}
              y1={padTop - 6}
              x2={xScale(TRAINING_TEAM_SIZE)}
              y2={height - padBottom}
              stroke="var(--ochre)"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.72"
            />
            <text
              x={xScale(TRAINING_TEAM_SIZE) + 6}
              y={padTop + 4}
              fill="var(--ochre)"
              fontSize="10.5"
              fontFamily="var(--font-mono)"
              letterSpacing="0.06em"
            >
              TRAINING TEAM SIZE (N=4)
            </text>
          </g>

          {/* X-axis numeric ticks */}
          {TEAM_SIZES.map((n) => {
            const x = xScale(n);
            return (
              <text
                key={n}
                x={x}
                y={height - 16}
                textAnchor="middle"
                fill={activeIdx !== null && TEAM_SIZES[activeIdx] === n ? 'var(--ink)' : 'var(--cool)'}
                fontSize="11.5"
                fontFamily="var(--font-mono)"
                fontWeight={activeIdx !== null && TEAM_SIZES[activeIdx] === n ? '600' : '400'}
              >
                {n}
              </text>
            );
          })}
          <text
            x={padLeft + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            fill="var(--cool)"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
          >
            TEAM SIZE (N AGENTS)
          </text>

          {/* Active vertical guide */}
          {activeIdx !== null && (
            <line
              x1={xScale(TEAM_SIZES[activeIdx])}
              y1={padTop}
              x2={xScale(TEAM_SIZES[activeIdx])}
              y2={height - padBottom}
              stroke="var(--ink)"
              strokeWidth="1"
              opacity="0.25"
            />
          )}

          {/* Series straight segments, whiskers, markers */}
          {visibleSeries.map((s) => {
            const polyline = s.points
              .map((pt, i) => `${xScale(TEAM_SIZES[i])},${yScale(pt[0])}`)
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
                {s.points.map((pt, i) => {
                  const x = xScale(TEAM_SIZES[i]);
                  const y = yScale(pt[0]);
                  const se = pt[1];
                  return (
                    <g key={i}>
                      {se !== null && se > 0 && (
                        <g stroke={s.color} strokeWidth="1" opacity="0.82">
                          <line
                            x1={x}
                            y1={yScale(Math.min(100, pt[0] + se))}
                            x2={x}
                            y2={yScale(Math.max(0, pt[0] - se))}
                          />
                          <line
                            x1={x - 3}
                            y1={yScale(Math.min(100, pt[0] + se))}
                            x2={x + 3}
                            y2={yScale(Math.min(100, pt[0] + se))}
                          />
                          <line
                            x1={x - 3}
                            y1={yScale(Math.max(0, pt[0] - se))}
                            x2={x + 3}
                            y2={yScale(Math.max(0, pt[0] - se))}
                          />
                        </g>
                      )}
                      {renderMarker(s.marker, x, y, s.color, activeIdx === i)}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Interactive hit columns per N */}
          {TEAM_SIZES.map((n, i) => {
            const x = xScale(n);
            return (
              <rect
                key={`hit-${n}`}
                x={x - 16}
                y={padTop}
                width={32}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`Inspect team size N = ${n}`}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                onFocus={() => setHoverIdx(i)}
                onBlur={() => setHoverIdx(null)}
                onClick={() => setPinnedIdx((prev) => (prev === i ? null : i))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPinnedIdx((prev) => (prev === i ? null : i));
                  }
                }}
              />
            );
          })}
        </svg>

        <div className="s3-tooltip-bar" aria-live="polite">
          {activeIdx !== null ? (
            <>
              <span className="s3-mono s3-cyan">N = {TEAM_SIZES[activeIdx]}</span>
              {visibleSeries.map((s) => {
                const pt = s.points[activeIdx];
                return (
                  <span key={s.id} className="s3-tooltip-item">
                    <i style={{ background: s.color }} />
                    <span>{s.name}:</span>
                    <strong className="s3-mono">{formatMeanSe(pt[0], pt[1])}</strong>
                  </span>
                );
              })}
              {pinnedIdx !== null && <span className="s3-muted">(pinned)</span>}
            </>
          ) : (
            <span className="s3-muted">
              Hover, focus, or tap any team size N to inspect exact values ± SE.
            </span>
          )}
        </div>
      </div>

      <figcaption className="s3-figure__caption">{caption}</figcaption>

      <details className="s3-data-details">
        <summary>Accessible data table ({figureNumber})</summary>
        <div className="s3-table-scroll">
          <table className="s3-mini-table">
            <thead>
              <tr>
                <th>Method</th>
                {TEAM_SIZES.map((n) => (
                  <th key={n} className="s3-num">
                    N={n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {series.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  {s.points.map((pt, i) => (
                    <td key={i} className="s3-num">
                      {formatMeanSe(pt[0], pt[1])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
