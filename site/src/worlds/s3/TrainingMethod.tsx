import { useState } from 'react';
import { METHODS_SUMMARY } from './data/paperResults';

export function TrainingMethod() {
  const [lengthRatio, setLengthRatio] = useState(0.45);
  const lambda = 0.25;
  const illustrativeReward = 1 * (1 - lambda * Math.min(1, lengthRatio));

  return (
    <section
      id="s3-method"
      className="s3-section"
      aria-labelledby="s3-method-heading"
    >
      <div className="s3-container">
        <div className="s3-section__header">
          <div className="s3-section__eyebrow">TRAINING METHOD</div>
          <div className="s3-badge s3-badge--paper">
            Algorithmic Formulation (arXiv:2611.08615)
          </div>
        </div>

        <h2 id="s3-method-heading" className="s3-section__title">
          Shared team reward and group-normalized advantage
        </h2>

        <div className="s3-equations-grid">
          <div className="s3-eq-card">
            <div className="s3-eq-card__label">01 / SHARED TEAM REWARD</div>
            <div
              className="s3-math-display"
              aria-label="R equals S times open parenthesis 1 minus lambda times min of 1 and the sum over i of trajectory length tau_i divided by N times L close parenthesis"
            >
              <math display="block">
                <mi>R</mi>
                <mo>=</mo>
                <mi>S</mi>
                <mrow>
                  <mo>(</mo>
                  <mn>1</mn>
                  <mo>−</mo>
                  <mi>λ</mi>
                  <mi>min</mi>
                  <mrow>
                    <mo>(</mo>
                    <mn>1</mn>
                    <mo>,</mo>
                    <mfrac>
                      <mrow>
                        <munder>
                          <mo>∑</mo>
                          <mi>i</mi>
                        </munder>
                        <mrow>
                          <mo>|</mo>
                          <msub>
                            <mi>τ</mi>
                            <mi>i</mi>
                          </msub>
                          <mo>|</mo>
                        </mrow>
                      </mrow>
                      <mrow>
                        <mi>N</mi>
                        <mi>L</mi>
                      </mrow>
                    </mfrac>
                    <mo>)</mo>
                  </mrow>
                  <mo>)</mo>
                </mrow>
              </math>
            </div>
            <p className="s3-prose s3-prose--compact">
              Where <span className="s3-mono">S ∈ &#123;0, 1&#125;</span>{' '}
              denotes collective task success,{' '}
              <span className="s3-mono">|τᵢ|</span> is agent trajectory length,{' '}
              <span className="s3-mono">N</span> is team size,{' '}
              <span className="s3-mono">L</span> is the per-agent length budget,
              and <span className="s3-mono">λ = 0.25</span>. Every teammate
              receives the same scalar reward <span className="s3-mono">R</span>
              .
            </p>

            <div className="s3-slider-box">
              <div className="s3-slider-box__head">
                <span className="s3-badge s3-badge--sim">
                  Illustrative Interactive Calculator
                </span>
                <span className="s3-mono">λ = 0.25 · S = 1</span>
              </div>
              <label className="s3-slider-label" htmlFor="s3-length-ratio">
                <span>
                  Team budget used (∑|τᵢ| / NL):{' '}
                  <strong className="s3-mono">
                    {Math.round(lengthRatio * 100)}%
                  </strong>
                </span>
                <span className="s3-mono s3-cyan">
                  R = {illustrativeReward.toFixed(3)}
                </span>
              </label>
              <input
                id="s3-length-ratio"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={lengthRatio}
                onChange={(e) => setLengthRatio(Number(e.target.value))}
                className="s3-range"
              />
            </div>
          </div>

          <div className="s3-eq-card">
            <div className="s3-eq-card__label">02 / TEAM-LEVEL ADVANTAGE</div>
            <div
              className="s3-math-display"
              aria-label="A sub g equals open parenthesis R sub g minus R bar close parenthesis divided by sigma sub R plus epsilon"
            >
              <math display="block">
                <msub>
                  <mi>A</mi>
                  <mi>g</mi>
                </msub>
                <mo>=</mo>
                <mfrac>
                  <mrow>
                    <msub>
                      <mi>R</mi>
                      <mi>g</mi>
                    </msub>
                    <mo>−</mo>
                    <mover>
                      <mi>R</mi>
                      <mo>¯</mo>
                    </mover>
                  </mrow>
                  <mrow>
                    <msub>
                      <mi>σ</mi>
                      <mi>R</mi>
                    </msub>
                    <mo>+</mo>
                    <mi>ϵ</mi>
                  </mrow>
                </mfrac>
              </math>
            </div>
            <p className="s3-prose s3-prose--compact">
              Eight independent teams (<span className="s3-mono">G = 8</span>)
              attempt each problem in parallel. Each team&apos;s shared reward{' '}
              <span className="s3-mono">R_g</span> is normalized relative to the
              group mean and standard deviation—eliminating the need for a
              learned critic while crediting every agent for collective
              coordination.
            </p>
          </div>
        </div>

        <div className="s3-methods-table-wrap">
          <h3 className="s3-panel-title">REPORTED TRAINING CONFIGURATION</h3>
          <table className="s3-mini-table s3-methods-table">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Reported configuration</th>
              </tr>
            </thead>
            <tbody>
              {METHODS_SUMMARY.map((row) => (
                <tr key={row.parameter}>
                  <td>{row.parameter}</td>
                  <td className="s3-mono">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
