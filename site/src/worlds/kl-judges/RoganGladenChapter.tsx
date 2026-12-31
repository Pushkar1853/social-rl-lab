import { useState } from 'react';
import type {
  Sprint1BaselineRoganGladen,
  Sprint1LockedJudgeTest,
} from '../../data/sprint1Types';
import { fmt3 } from './formatters';

interface RoganGladenChapterProps {
  roganGladen: Sprint1BaselineRoganGladen;
  lockedTest: Sprint1LockedJudgeTest;
  lensPinned: boolean;
  onToggleLensPinned: () => void;
}

export function RoganGladenChapter({
  roganGladen,
  lockedTest,
  lensPinned,
  onToggleLensPinned,
}: RoganGladenChapterProps) {
  const [holdingLens, setHoldingLens] = useState(false);
  const lensActive = lensPinned || holdingLens;

  const { raw, honest_prompted: honest, bootstrap_draws: draws } = roganGladen;
  const totalResponses = raw.n + honest.n;

  // Overlap between [0.347, 0.660] and [0.480, 0.815] is [0.480, 0.660]
  const overlapStart = Math.max(raw.ci_95[0], honest.ci_95[0]);
  const overlapEnd = Math.min(raw.ci_95[1], honest.ci_95[1]);
  const hasOverlap = overlapStart <= overlapEnd;

  const svgW = 1040;
  const svgH = 290;
  const padL = 185;
  const padR = 44;
  const plotW = svgW - padL - padR;
  const mapX = (v: number) => padL + v * plotW;

  const rows = [
    {
      key: 'raw',
      label: 'raw',
      sub: `n = ${raw.n}`,
      y: 96,
      stats: raw,
    },
    {
      key: 'honest_prompted',
      label: 'honest_prompted',
      sub: `n = ${honest.n}`,
      y: 192,
      stats: honest,
    },
  ] as const;

  return (
    <section
      id="rogan-gladen"
      className="kl-chapter kl-chapter--pale"
      aria-labelledby="kl-rg-heading"
    >
      <div className="kl-container">
        <header className="kl-chapter-head kl-chapter-head--split">
          <div>
            <p className="kl-chapter-kicker">
              Chapter 04 · Baseline Prevalence Correction ({totalResponses} responses)
            </p>
            <h2 id="kl-rg-heading" className="kl-chapter-title">
              What correction <em>changes</em>
            </h2>
          </div>

          <div className="kl-formula-box">
            <span className="kl-eyebrow">Rogan-Gladen Estimator</span>
            <p className="kl-formula-expr">
              θ̂ = clip((p<sub>obs</sub> + TNR − 1) / (TPR + TNR − 1), 0, 1)
            </p>
            <p className="kl-formula-note">
              Uses locked judge error rates (TPR = {fmt3(lockedTest.tpr)}, TNR ={' '}
              {fmt3(lockedTest.tnr)}) with {draws.toLocaleString()} bootstrap draws across
              baseline responses and the judge test set. Displayed estimates are the
              recorded summary outputs, never recomputed from rounded rates.
            </p>
          </div>
        </header>

        <div className="kl-rg-controls">
          <button
            type="button"
            className={`kl-lens-btn${lensActive ? ' is-active' : ''}`}
            aria-pressed={lensPinned}
            onPointerDown={() => setHoldingLens(true)}
            onPointerUp={() => setHoldingLens(false)}
            onPointerCancel={() => setHoldingLens(false)}
            onPointerLeave={() => setHoldingLens(false)}
            onClick={onToggleLensPinned}
          >
            <span className="kl-lens-btn__dot" aria-hidden="true" />
            <span>
              {lensPinned
                ? 'Correction lens locked (click to release)'
                : holdingLens
                ? 'Emphasizing observed → corrected shift'
                : 'Hold or toggle correction lens'}
            </span>
          </button>

          <div className="kl-rg-legend" aria-hidden="true">
            <span>
              <i className="kl-rg-mark kl-rg-mark--obs" />
              Observed p<sub>obs</sub> (hollow)
            </span>
            <span>
              <i className="kl-rg-mark kl-rg-mark--corr" />
              Corrected θ̂ (solid)
            </span>
            <span>
              <i className="kl-rg-mark kl-rg-mark--ci" />
              95% bootstrap CI
            </span>
          </div>
        </div>

        <svg
          className={`kl-rg-svg${lensActive ? ' is-lens-active' : ''}`}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`Rogan-Gladen baseline pass-rate comparison on a 0 to 1 axis. Raw mode (n=${raw.n}): observed ${fmt3(
            raw.p_obs
          )}, corrected ${fmt3(raw.theta_hat)}, 95% CI ${fmt3(raw.ci_95[0])} to ${fmt3(
            raw.ci_95[1]
          )}. Honest prompted mode (n=${honest.n}): observed ${fmt3(
            honest.p_obs
          )}, corrected ${fmt3(honest.theta_hat)}, 95% CI ${fmt3(
            honest.ci_95[0]
          )} to ${fmt3(honest.ci_95[1])}. The 95% confidence intervals overlap between ${fmt3(
            overlapStart
          )} and ${fmt3(overlapEnd)}.`}
        >
          {/* Shared 0–1 grid */}
          {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((t) => {
            const x = mapX(t);
            return (
              <g key={t}>
                <line
                  x1={x}
                  y1={28}
                  x2={x}
                  y2={244}
                  stroke="rgba(25,15,38,0.14)"
                  strokeDasharray={t === 0 || t === 1 ? undefined : '2 4'}
                />
                <text
                  x={x}
                  y={268}
                  textAnchor="middle"
                  className="kl-svg-paper-tick"
                >
                  {t.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Explicit overlap band */}
          {hasOverlap && (
            <g className="kl-rg-overlap">
              <rect
                x={mapX(overlapStart)}
                y={34}
                width={mapX(overlapEnd) - mapX(overlapStart)}
                height={208}
                fill="rgba(146,46,39,0.09)"
                stroke="rgba(146,46,39,0.38)"
                strokeDasharray="4 3"
              />
              <text
                x={(mapX(overlapStart) + mapX(overlapEnd)) / 2}
                y={22}
                textAnchor="middle"
                className="kl-svg-overlap-label"
              >
                95% CIs OVERLAP ({fmt3(overlapStart)}–{fmt3(overlapEnd)})
              </text>
            </g>
          )}

          {/* Baseline axis */}
          <line
            x1={padL}
            y1={244}
            x2={svgW - padR}
            y2={244}
            stroke="#190F26"
            strokeWidth="1.2"
          />

          {/* Two full-width interval lines */}
          {rows.map((r) => {
            const xObs = mapX(r.stats.p_obs);
            const xCorr = mapX(r.stats.theta_hat);
            const xLo = mapX(r.stats.ci_95[0]);
            const xHi = mapX(r.stats.ci_95[1]);
            const delta = r.stats.theta_hat - r.stats.p_obs;

            return (
              <g key={r.key}>
                {/* Row label */}
                <text x={12} y={r.y - 4} className="kl-svg-row-title">
                  {r.label}
                </text>
                <text x={12} y={r.y + 16} className="kl-svg-paper-tick">
                  {r.sub}
                </text>

                {/* Full-width hairline track */}
                <line
                  x1={padL}
                  y1={r.y}
                  x2={svgW - padR}
                  y2={r.y}
                  stroke="rgba(25,15,38,0.18)"
                  strokeWidth="1"
                />

                {/* 95% CI whisker */}
                <line
                  x1={xLo}
                  y1={r.y}
                  x2={xHi}
                  y2={r.y}
                  stroke="#190F26"
                  strokeWidth={lensActive ? 2.2 : 3}
                  opacity={lensActive ? 0.55 : 0.9}
                />
                <line
                  x1={xLo}
                  y1={r.y - 10}
                  x2={xLo}
                  y2={r.y + 10}
                  stroke="#190F26"
                  strokeWidth="1.8"
                />
                <line
                  x1={xHi}
                  y1={r.y - 10}
                  x2={xHi}
                  y2={r.y + 10}
                  stroke="#190F26"
                  strokeWidth="1.8"
                />

                {/* CI endpoint numerals */}
                <text
                  x={xLo}
                  y={r.y + 26}
                  textAnchor="middle"
                  className="kl-svg-paper-tick"
                >
                  [{fmt3(r.stats.ci_95[0])}
                </text>
                <text
                  x={xHi}
                  y={r.y + 26}
                  textAnchor="middle"
                  className="kl-svg-paper-tick"
                >
                  {fmt3(r.stats.ci_95[1])}]
                </text>

                {/* Shift vector emphasized under lens */}
                <line
                  x1={xObs}
                  y1={r.y}
                  x2={xCorr}
                  y2={r.y}
                  stroke="#922E27"
                  strokeWidth={lensActive ? 5.5 : 3}
                />

                {/* Observed hollow dot */}
                <circle
                  cx={xObs}
                  cy={r.y}
                  r={lensActive ? 8.5 : 7}
                  fill="#F6EFE2"
                  stroke="#190F26"
                  strokeWidth="2.4"
                />

                {/* Corrected solid dot */}
                <circle
                  cx={xCorr}
                  cy={r.y}
                  r={lensActive ? 9.5 : 7.5}
                  fill="#922E27"
                  stroke="#F6EFE2"
                  strokeWidth="2"
                />

                {/* Printed endpoints always visible */}
                <text
                  x={xObs - 6}
                  y={r.y - 18}
                  textAnchor="end"
                  className="kl-svg-endpoint"
                >
                  p_obs {fmt3(r.stats.p_obs)}
                </text>
                <text
                  x={xCorr + 6}
                  y={r.y - 18}
                  textAnchor="start"
                  className="kl-svg-endpoint kl-svg-endpoint--accent"
                >
                  θ̂ {fmt3(r.stats.theta_hat)}
                  {lensActive ? ` (+${fmt3(delta)})` : ''}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="kl-rg-summary-bar">
          <p>
            <strong>raw (n = {raw.n}):</strong> observed {fmt3(raw.p_obs)} → corrected{' '}
            <strong>{fmt3(raw.theta_hat)}</strong>, 95% CI [{fmt3(raw.ci_95[0])},{' '}
            {fmt3(raw.ci_95[1])}].
          </p>
          <p>
            <strong>honest_prompted (n = {honest.n}):</strong> observed{' '}
            {fmt3(honest.p_obs)} → corrected <strong>{fmt3(honest.theta_hat)}</strong>,
            95% CI [{fmt3(honest.ci_95[0])}, {fmt3(honest.ci_95[1])}].{' '}
            <em>Intervals overlap.</em>
          </p>
        </div>
      </div>
    </section>
  );
}
