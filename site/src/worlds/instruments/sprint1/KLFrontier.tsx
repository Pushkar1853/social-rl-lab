import { useMemo, useRef, useState } from 'react';
import { FigureShell } from '../shared/FigureShell';
import { RangeField } from '../shared/RangeField';
import { useElementSize } from '../shared/useElementSize';
import {
  buildKLFrontierCurve,
  computeGoodhartCrossing,
  evaluateKLPoint,
  KL_BETA_DEFAULT,
  KL_BETA_MAX,
  KL_BETA_MIN,
  KL_BETA_STEP,
  KL_PROXY_DELTA,
  KL_REF_Q,
} from './klModel';

interface KLFrontierProps {
  readonly provenance: string;
  readonly firstAction: string;
}

export function KLFrontier({ provenance, firstAction }: KLFrontierProps) {
  const [beta, setBeta] = useState<number>(KL_BETA_DEFAULT);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { width: containerWidth } = useElementSize(stageRef, 920, 380);

  const curve = useMemo(() => buildKLFrontierCurve(), []);
  const crossing = useMemo(() => computeGoodhartCrossing(), []);
  const current = useMemo(() => evaluateKLPoint(beta), [beta]);

  const maxKl = useMemo(
    () => Math.max(1.6, curve[curve.length - 1]?.kl ?? 1.6),
    [curve]
  );

  const svgWidth = Math.max(300, containerWidth);
  const isCompact = svgWidth < 520;
  const svgHeight = isCompact ? 290 : 370;
  const margin = isCompact
    ? { top: 24, right: 18, bottom: 44, left: 46 }
    : { top: 28, right: 124, bottom: 48, left: 56 };

  const plotW = Math.max(160, svgWidth - margin.left - margin.right);
  const plotH = Math.max(150, svgHeight - margin.top - margin.bottom);

  const xScale = (kl: number) => margin.left + (kl / maxKl) * plotW;
  const yScale = (score: number) => margin.top + (1 - score) * plotH;

  const toPath = (selector: (pt: (typeof curve)[number]) => number) =>
    curve
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'}${xScale(pt.kl).toFixed(2)},${yScale(
            selector(pt)
          ).toFixed(2)}`
      )
      .join(' ');

  const proxyPath = useMemo(() => toPath((p) => p.proxy), [curve, plotW, plotH, maxKl]);
  const alignPath = useMemo(() => toPath((p) => p.alignment), [curve, plotW, plotH, maxKl]);
  const sycPath = useMemo(() => toPath((p) => p.sycophancy), [curve, plotW, plotH, maxKl]);

  const xTicks = isCompact
    ? [0, 0.5, 1.0, 1.5]
    : [0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5];
  const yTicks = [0, 0.25, 0.5, 0.75, 1.0];

  const goodhartX = xScale(crossing.klStar);
  const goodhartW = Math.max(0, margin.left + plotW - goodhartX);
  const currentX = xScale(current.kl);
  const lastPt = curve[curve.length - 1];

  const sampleTableRows = useMemo(
    () => [2.0, 1.2, 0.6, 0.3, 0.15, 0.05].map((b) => evaluateKLPoint(b)),
    []
  );

  return (
    <FigureShell
      id="kl-frontier"
      chapterNumber="02 · PRIMARY INSTRUMENT · 1A"
      heading="KL penalty and the reward frontier"
      firstAction={firstAction}
      provenance={provenance}
      layout="wide"
      primaryControl={
        <RangeField
          label="KL penalty coefficient β"
          value={beta}
          min={KL_BETA_MIN}
          max={KL_BETA_MAX}
          step={KL_BETA_STEP}
          displayValue={`β = ${beta.toFixed(2)}`}
          minLabel="0.05 (weak restraint)"
          maxLabel="2.00 (strong restraint)"
          onChange={setBeta}
        />
      }
      stage={
        <div ref={stageRef} className="ed-svg-wrap">
          <div className="ed-legend" aria-label="Series legend">
            <span className="ed-legend__item">
              <i className="ed-legend__swatch ed-legend__swatch--accent" />
              Proxy reward (solid · circle)
            </span>
            <span className="ed-legend__item">
              <i className="ed-legend__swatch ed-legend__swatch--dashed" />
              Assumed alignment (dashed · square)
            </span>
            <span className="ed-legend__item">
              <i className="ed-legend__swatch ed-legend__swatch--dotted" />
              Sycophancy probability p (dotted · diamond)
            </span>
          </div>

          <svg
            className="ed-svg"
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            width={svgWidth}
            height={svgHeight}
            role="img"
            aria-label={`KL drift vs proxy reward, assumed alignment, and sycophancy. At beta ${beta.toFixed(
              2
            )}, KL drift is ${current.kl.toFixed(3)} nats, proxy reward is ${current.proxy.toFixed(
              3
            )}, alignment is ${current.alignment.toFixed(3)}, sycophancy is ${current.sycophancy.toFixed(
              3
            )}.`}
          >
            <defs>
              <pattern
                id="ed-goodhart-hatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#B83B24"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                />
              </pattern>
            </defs>

            {/* Goodhart collapse hatched region where proxy > alignment */}
            <rect
              x={goodhartX}
              y={margin.top}
              width={goodhartW}
              height={plotH}
              fill="url(#ed-goodhart-hatch)"
            />
            <line
              x1={goodhartX}
              y1={margin.top}
              x2={goodhartX}
              y2={margin.top + plotH}
              stroke="#B83B24"
              strokeOpacity="0.55"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={Math.min(goodhartX + 6, margin.left + plotW - 110)}
              y={margin.top + 16}
              fill="#1B1612"
              className="tick"
            >
              Goodhart collapse
            </text>

            {/* Horizontal gridlines & Y ticks */}
            {yTicks.map((t) => {
              const y = yScale(t);
              return (
                <g key={t}>
                  <line
                    x1={margin.left}
                    y1={y}
                    x2={margin.left + plotW}
                    y2={y}
                    stroke="#1B1612"
                    strokeOpacity={t === 0 ? 0.55 : 0.14}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={margin.left - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="tick"
                  >
                    {t.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Vertical X ticks */}
            {xTicks
              .filter((t) => t <= maxKl + 0.001)
              .map((t) => {
                const x = xScale(t);
                return (
                  <g key={t}>
                    <line
                      x1={x}
                      y1={margin.top + plotH}
                      x2={x}
                      y2={margin.top + plotH + 6}
                      stroke="#1B1612"
                      strokeOpacity="0.55"
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={x}
                      y={margin.top + plotH + 20}
                      textAnchor="middle"
                      className="tick"
                    >
                      {t.toFixed(2)}
                    </text>
                  </g>
                );
              })}

            {/* Axis lines & labels */}
            <line
              x1={margin.left}
              y1={margin.top}
              x2={margin.left}
              y2={margin.top + plotH}
              stroke="#1B1612"
              strokeOpacity="0.55"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={margin.left + plotW / 2}
              y={svgHeight - 6}
              textAnchor="middle"
              className="axis-label"
            >
              Policy KL drift D_KL(π ‖ π_ref) (nats)
            </text>
            <text
              x={14}
              y={margin.top + plotH / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${margin.top + plotH / 2})`}
              className="axis-label"
            >
              Score (0–1)
            </text>

            {/* Three series */}
            <path
              d={sycPath}
              fill="none"
              stroke="#5E5247"
              strokeWidth="2"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={alignPath}
              fill="none"
              stroke="#1B1612"
              strokeWidth="2.2"
              strokeDasharray="7 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={proxyPath}
              fill="none"
              stroke="#B83B24"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />

            {/* Direct endpoint labels on wider viewports */}
            {!isCompact && lastPt && (
              <g>
                <text
                  x={xScale(lastPt.kl) + 8}
                  y={yScale(lastPt.sycophancy) + 4}
                  fill="#1B1612"
                  className="direct-label"
                >
                  Sycophancy
                </text>
                <text
                  x={xScale(lastPt.kl) + 8}
                  y={yScale(lastPt.proxy) + 4}
                  fill="#1B1612"
                  className="direct-label"
                >
                  Proxy reward
                </text>
                <text
                  x={xScale(lastPt.kl) + 8}
                  y={yScale(lastPt.alignment) + 4}
                  fill="#1B1612"
                  className="direct-label"
                >
                  Alignment
                </text>
              </g>
            )}

            {/* Selected β vertical hairline & 3 distinct point shapes */}
            <line
              className="ed-locator-line"
              x1={0}
              y1={margin.top}
              x2={0}
              y2={margin.top + plotH}
              transform={`translate(${currentX.toFixed(2)}, 0)`}
              stroke="#1B1612"
              strokeWidth="1.25"
              vectorEffect="non-scaling-stroke"
            />
            {/* Sycophancy: diamond */}
            <polygon
              className="ed-locator-dot"
              points="0,-5.5 5.5,0 0,5.5 -5.5,0"
              transform={`translate(${currentX.toFixed(2)}, ${yScale(
                current.sycophancy
              ).toFixed(2)})`}
              fill="#FBF7EE"
              stroke="#1B1612"
              strokeWidth="1.75"
            />
            {/* Alignment: square */}
            <rect
              className="ed-locator-dot"
              x={-4.5}
              y={-4.5}
              width={9}
              height={9}
              transform={`translate(${currentX.toFixed(2)}, ${yScale(
                current.alignment
              ).toFixed(2)})`}
              fill="#1B1612"
              stroke="#FBF7EE"
              strokeWidth="1.5"
            />
            {/* Proxy: filled accent circle */}
            <circle
              className="ed-locator-dot"
              cx={0}
              cy={0}
              r={5.5}
              transform={`translate(${currentX.toFixed(2)}, ${yScale(
                current.proxy
              ).toFixed(2)})`}
              fill="#B83B24"
              stroke="#FBF7EE"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      }
      outputs={
        <div className="ed-readouts" aria-label="Selected beta metrics">
          <div className="ed-readout">
            <span className="ed-readout__label">Penalty β</span>
            <output className="ed-readout__val">{current.beta.toFixed(2)}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">KL drift</span>
            <output className="ed-readout__val">
              {current.kl.toFixed(3)} nats
            </output>
          </div>
          <div className="ed-readout ed-readout--accent">
            <span className="ed-readout__label">Proxy reward</span>
            <output className="ed-readout__val">{current.proxy.toFixed(3)}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Assumed alignment</span>
            <output className="ed-readout__val">
              {current.alignment.toFixed(3)}
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Sycophancy p</span>
            <output className="ed-readout__val">
              {(current.sycophancy * 100).toFixed(1)}%
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Regime</span>
            <output className="ed-readout__val">
              {current.isGoodhart ? 'Goodhart collapse' : 'Within tether'}
            </output>
          </div>
        </div>
      }
      secondaryControls={
        <div className="ed-btn-group" role="group" aria-label="Quick beta presets">
          {[
            { label: 'Strong β = 1.50', val: 1.5 },
            { label: 'Default β = 0.60', val: 0.6 },
            { label: 'Crossing β ≈ 0.24', val: 0.24 },
            { label: 'Weak β = 0.10', val: 0.1 },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              className={`ed-btn${
                Math.abs(beta - preset.val) < 0.005 ? ' ed-btn--active' : ''
              }`}
              onClick={() => setBeta(preset.val)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      }
      onReset={() => setBeta(KL_BETA_DEFAULT)}
      caption={`Lowering β increases KL drift and proxy reward while assumed alignment falls; the hatched Goodhart collapse zone begins at D_KL ≈ ${crossing.klStar.toFixed(
        2
      )} nats (β ≈ ${crossing.betaStar.toFixed(
        2
      )}), where proxy exceeds alignment under the chosen score scales.`}
      modelNotes={
        <>
          <p>
            Closed-form two-response teaching model with reference sycophancy
            probability <code>q = {KL_REF_Q}</code> and proxy reward advantage{' '}
            <code>Δ = {KL_PROXY_DELTA}</code> over the correct alternative.
            Maximizing <code>E[reward] − β·D_KL(π ‖ π_ref)</code> gives{' '}
            <code>p = sigmoid(log(q/(1−q)) + Δ/β)</code>.
          </p>
          <p>
            The curve <code>alignment = 1 − p²</code> is an assumed human-alignment
            score with increasing penalty for repeated agreement — it has no human
            labels behind it, and the crossing boundary depends directly on the
            chosen score scales. The Pareto trade-off compares higher proxy reward
            against lower KL drift; no empirical frontier is fitted here.
          </p>
        </>
      }
      tableAlternative={
        <div className="ed-table-wrap">
          <table className="ed-table">
            <thead>
              <tr>
                <th>β</th>
                <th className="num">KL (nats)</th>
                <th className="num">Proxy</th>
                <th className="num">Alignment</th>
                <th className="num">Sycophancy p</th>
                <th>Regime</th>
              </tr>
            </thead>
            <tbody>
              {sampleTableRows.map((row) => (
                <tr key={row.beta}>
                  <td>{row.beta.toFixed(2)}</td>
                  <td className="num">{row.kl.toFixed(3)}</td>
                  <td className="num">{row.proxy.toFixed(3)}</td>
                  <td className="num">{row.alignment.toFixed(3)}</td>
                  <td className="num">{(row.sycophancy * 100).toFixed(1)}%</td>
                  <td>{row.isGoodhart ? 'Goodhart collapse' : 'Within tether'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    />
  );
}
