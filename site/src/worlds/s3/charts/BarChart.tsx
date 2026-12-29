import { useState } from 'react';
import { formatMeanSe, type BarDatum } from '../data/paperResults';

interface BarChartProps {
  figureNumber: string;
  title: string;
  subtitle: string;
  data: readonly BarDatum[];
  caption: string;
  reducedMotion: boolean;
}

export function BarChart({
  figureNumber,
  title,
  subtitle,
  data,
  caption,
  reducedMotion,
}: BarChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const focusedId = pinnedId ?? activeId;
  const focused = data.find((d) => d.id === focusedId) ?? null;

  const width = 496;
  const rowHeight = 52;
  const padTop = 20;
  const padBottom = 34;
  const padLeft = 176;
  const padRight = 68;
  const plotW = width - padLeft - padRight;
  const height = padTop + data.length * rowHeight + padBottom;

  const xScale = (val: number) => padLeft + (val / 100) * plotW;

  return (
    <figure className="s3-figure" data-s3-reveal={!reducedMotion ? 'bar' : undefined}>
      <div className="s3-figure__head">
        <span className="s3-figure__num">{figureNumber}</span>
        <div>
          <h3 className="s3-figure__title">{title}</h3>
          <p className="s3-figure__sub">{subtitle}</p>
        </div>
      </div>

      <div className="s3-chart-wrap">
        <svg
          className="s3-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}: ${subtitle}`}
        >
          {/* Vertical gridlines 0..100% */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const x = xScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={padTop - 4}
                  x2={x}
                  y2={height - padBottom}
                  stroke="var(--line)"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '2 3'}
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fill="var(--cool)"
                  fontSize="11.5"
                  fontFamily="var(--font-mono)"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const yCenter = padTop + idx * rowHeight + rowHeight / 2;
            const barH = 20;
            const barW = Math.max(2, (d.value / 100) * plotW);
            const isDimmed = focusedId !== null && focusedId !== d.id;

            const seLow = d.se !== null ? Math.max(0, d.value - d.se) : null;
            const seHigh = d.se !== null ? Math.min(100, d.value + d.se) : null;

            return (
              <g
                key={d.id}
                className="s3-chart-row"
                role="button"
                tabIndex={0}
                aria-label={`${d.name}: ${formatMeanSe(d.value, d.se)}`}
                opacity={isDimmed ? 0.42 : 1}
                onMouseEnter={() => setActiveId(d.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(d.id)}
                onBlur={() => setActiveId(null)}
                onClick={() =>
                  setPinnedId((prev) => (prev === d.id ? null : d.id))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPinnedId((prev) => (prev === d.id ? null : d.id));
                  }
                }}
              >
                <text
                  x={padLeft - 10}
                  y={yCenter + 4}
                  textAnchor="end"
                  fill="var(--ink)"
                  fontSize="12"
                  fontFamily="var(--font-mono)"
                >
                  {d.name}
                </text>

                <rect
                  className="s3-bar-rect"
                  x={padLeft}
                  y={yCenter - barH / 2}
                  width={barW}
                  height={barH}
                  rx="2"
                  fill={d.id === 'noCommunication' ? 'transparent' : d.color}
                  stroke={d.color}
                  strokeWidth={d.id === 'noCommunication' ? 1.5 : 1}
                  strokeDasharray={
                    d.id === 'onlineSft' || d.id === 'solo'
                      ? '6 3'
                      : d.id === 'individual'
                      ? '2 2'
                      : undefined
                  }
                  opacity={d.id === 's3' ? 0.92 : 0.85}
                />

                {/* Mean ± SE whiskers */}
                {seLow !== null && seHigh !== null && (
                  <g stroke="var(--ink)" strokeWidth="1">
                    <line
                      x1={xScale(seLow)}
                      y1={yCenter}
                      x2={xScale(seHigh)}
                      y2={yCenter}
                    />
                    <line
                      x1={xScale(seLow)}
                      y1={yCenter - 4}
                      x2={xScale(seLow)}
                      y2={yCenter + 4}
                    />
                    <line
                      x1={xScale(seHigh)}
                      y1={yCenter - 4}
                      x2={xScale(seHigh)}
                      y2={yCenter + 4}
                    />
                  </g>
                )}

                <text
                  x={xScale(d.value) + (d.se ? Math.max(10, (d.se / 100) * plotW + 8) : 8)}
                  y={yCenter + 4}
                  fill="var(--ink)"
                  fontSize="12"
                  fontFamily="var(--font-mono)"
                >
                  {d.value.toFixed(2)}%
                </text>
              </g>
            );
          })}
        </svg>

        <div className="s3-tooltip-bar" aria-live="polite">
          {focused ? (
            <>
              <span className="s3-mono">{focused.name}</span>
              <strong className="s3-mono">
                {formatMeanSe(focused.value, focused.se)}
              </strong>
              {pinnedId && <span className="s3-muted">(pinned)</span>}
            </>
          ) : (
            <span className="s3-muted">
              Hover, focus, or tap a bar to inspect exact mean ± SE.
            </span>
          )}
        </div>
      </div>

      <figcaption className="s3-figure__caption">{caption}</figcaption>

      <details className="s3-data-details">
        <summary>Accessible data table ({figureNumber})</summary>
        <table className="s3-mini-table">
          <thead>
            <tr>
              <th>Method</th>
              <th className="s3-num">Solve rate (Mean ± SE)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td className="s3-num">{formatMeanSe(d.value, d.se)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
