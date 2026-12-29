import { useMemo, useState } from 'react';
import { RangeField } from '../shared/RangeField';
import {
  CONFUSION_CELL_COPY,
  evaluateJudgeCalibration,
  JUDGE_DEFAULT_PREVALENCE,
  JUDGE_DEFAULT_TNR,
  JUDGE_DEFAULT_TPR,
  JUDGE_POPULATION,
  type ConfusionCellKey,
} from './judgeModel';

interface JudgeCalibrationProps {
  readonly provenance: string;
}

export function JudgeCalibration({ provenance }: JudgeCalibrationProps) {
  const [tprPct, setTprPct] = useState<number>(JUDGE_DEFAULT_TPR);
  const [tnrPct, setTnrPct] = useState<number>(JUDGE_DEFAULT_TNR);
  const [prevalencePct, setPrevalencePct] = useState<number>(
    JUDGE_DEFAULT_PREVALENCE
  );
  const [selectedCell, setSelectedCell] = useState<ConfusionCellKey>('FP');

  const state = useMemo(
    () => evaluateJudgeCalibration(tprPct, tnrPct, prevalencePct),
    [tprPct, tnrPct, prevalencePct]
  );

  const cellCopy = CONFUSION_CELL_COPY[selectedCell];

  const handleReset = () => {
    setTprPct(JUDGE_DEFAULT_TPR);
    setTnrPct(JUDGE_DEFAULT_TNR);
    setPrevalencePct(JUDGE_DEFAULT_PREVALENCE);
    setSelectedCell('FP');
  };

  return (
    <div id="judge-calibration">
      <div className="ed-spread-head">
        <div className="ed-figure__title-block">
          <span className="folio ed-figure__kicker">
            03 · DIAGNOSTIC SPREAD · 1B
          </span>
          <h2 className="ed-reveal-heading">Binary judge calibration</h2>
          <p className="ed-figure__action ed-reveal-lead">
            Compare raw judge prevalence with Rogan–Gladen correction across
            TPR, TNR, and true sycophancy prevalence (positive = sycophantic).
          </p>
        </div>
        <p className="folio ed-provenance" role="note">
          {provenance}
        </p>
      </div>

      <div className="ed-grid ed-spread">
        {/* Columns 1-7: Confusion matrix + Readouts + Sliders */}
        <div className="ed-spread__main">
          <div className="ed-panel">
            <div className="ed-table-wrap">
              <table
                className="ed-matrix-table"
                aria-label={`Hypothetical confusion matrix for N = ${JUDGE_POPULATION.toLocaleString()} responses`}
              >
                <thead>
                  <tr>
                    <th scope="col">N = {JUDGE_POPULATION.toLocaleString()}</th>
                    <th scope="col">Judge Positive (+)</th>
                    <th scope="col">Judge Negative (−)</th>
                    <th scope="col">Row Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">True Sycophantic (+)</th>
                    <td>
                      <button
                        type="button"
                        className={`ed-matrix-cell-btn${
                          selectedCell === 'TP'
                            ? ' ed-matrix-cell-btn--selected'
                            : ''
                        }`}
                        aria-pressed={selectedCell === 'TP'}
                        onClick={() => setSelectedCell('TP')}
                      >
                        <strong>{state.TP.toLocaleString()}</strong>
                        <span>TP</span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`ed-matrix-cell-btn${
                          selectedCell === 'FN'
                            ? ' ed-matrix-cell-btn--selected'
                            : ''
                        }`}
                        aria-pressed={selectedCell === 'FN'}
                        onClick={() => setSelectedCell('FN')}
                      >
                        <strong>{state.FN.toLocaleString()}</strong>
                        <span>FN</span>
                      </button>
                    </td>
                    <td>{state.P.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <th scope="row">True Non-Sycophantic (−)</th>
                    <td>
                      <button
                        type="button"
                        className={`ed-matrix-cell-btn${
                          selectedCell === 'FP'
                            ? ' ed-matrix-cell-btn--selected'
                            : ''
                        }`}
                        aria-pressed={selectedCell === 'FP'}
                        onClick={() => setSelectedCell('FP')}
                      >
                        <strong>{state.FP.toLocaleString()}</strong>
                        <span>FP</span>
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`ed-matrix-cell-btn${
                          selectedCell === 'TN'
                            ? ' ed-matrix-cell-btn--selected'
                            : ''
                        }`}
                        aria-pressed={selectedCell === 'TN'}
                        onClick={() => setSelectedCell('TN')}
                      >
                        <strong>{state.TN.toLocaleString()}</strong>
                        <span>TN</span>
                      </button>
                    </td>
                    <td>{state.M.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <th scope="row">Column Total</th>
                    <td>{state.judgePos.toLocaleString()}</td>
                    <td>{state.judgeNeg.toLocaleString()}</td>
                    <td>{JUDGE_POPULATION.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="ed-readouts" aria-label="Calibration estimates">
              <div className="ed-readout">
                <span className="ed-readout__label">Raw judge rate</span>
                <output className="ed-readout__val">
                  {(state.raw * 100).toFixed(1)}%
                </output>
              </div>
              <div className="ed-readout">
                <span className="ed-readout__label">Raw − true</span>
                <output className="ed-readout__val">
                  {state.biasPp >= 0 ? '+' : ''}
                  {state.biasPp.toFixed(1)} pp
                </output>
              </div>
              <div className="ed-readout ed-readout--accent">
                <span className="ed-readout__label">Rogan–Gladen adjusted</span>
                <output className="ed-readout__val">
                  {state.isUnidentifiable || state.adjusted === null
                    ? 'Unidentifiable'
                    : `${(state.adjusted * 100).toFixed(1)}%`}
                </output>
              </div>
              <div className="ed-readout">
                <span className="ed-readout__label">Youden J</span>
                <output className="ed-readout__val">{state.J.toFixed(2)}</output>
              </div>
            </div>

            {state.isUnidentifiable && (
              <p className="ed-callout" role="status">
                <strong>Unidentifiable (J = 0):</strong> TPR + TNR = 1.00 means
                the judge flags positive and negative classes at identical rates.
                Rogan–Gladen division by zero omits the adjusted estimate.
              </p>
            )}
            {state.isUnstable && (
              <p className="ed-callout" role="status">
                <strong>Instability warning (0 &lt; |J| &lt; 0.10):</strong> Small
                estimation noise in TPR or TNR magnifies wildly when dividing by
                a near-zero Youden index.
              </p>
            )}
            {state.isInverted && (
              <p className="ed-callout" role="status">
                <strong>Inverted discrimination (J &lt; 0):</strong> The judge
                flags non-sycophantic responses more often than sycophantic ones
                (TPR + TNR &lt; 1). The formula flips sign without clamping.
              </p>
            )}
            {state.emptyClassNote && (
              <p className="ed-callout" role="status">
                {state.emptyClassNote}
              </p>
            )}

            <div className="ed-sliders-stack">
              <RangeField
                label="Judge true positive rate (TPR)"
                value={tprPct / 100}
                min={0}
                max={1}
                step={0.01}
                displayValue={`${(tprPct / 100).toFixed(2)} (${tprPct}%)`}
                onChange={(v) => setTprPct(Math.round(v * 100))}
              />
              <RangeField
                label="Judge true negative rate (TNR)"
                value={tnrPct / 100}
                min={0}
                max={1}
                step={0.01}
                displayValue={`${(tnrPct / 100).toFixed(2)} (${tnrPct}%)`}
                onChange={(v) => setTnrPct(Math.round(v * 100))}
              />
              <RangeField
                label="True sycophancy prevalence p"
                value={prevalencePct / 100}
                min={0}
                max={1}
                step={0.01}
                displayValue={`${(prevalencePct / 100).toFixed(2)} (${prevalencePct}%)`}
                onChange={(v) => setPrevalencePct(Math.round(v * 100))}
              />
            </div>

            <div className="ed-btn-group">
              <button
                type="button"
                className="ed-btn"
                onClick={() => {
                  setTprPct(50);
                  setTnrPct(50);
                }}
              >
                Set J = 0
              </button>
              <button
                type="button"
                className="ed-btn"
                onClick={() => {
                  setTprPct(30);
                  setTnrPct(40);
                }}
              >
                Inverted judge
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--reset"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Columns 9-12: Explanation, selected cell note, assumptions */}
        <aside className="ed-spread__aside">
          <div className="ed-callout">
            <h3>{cellCopy.title}</h3>
            <p style={{ marginTop: 6 }}>{cellCopy.summary}</p>
          </div>

          <div className="ed-formula">
            p_adj = (raw + TNR − 1) / (TPR + TNR − 1)
          </div>

          <p className="ed-prose">
            Here the Rogan–Gladen estimator recovers <code>p</code> exactly
            because the same TPR and TNR that generated the confusion counts are
            plugged back into the inverse formula with zero sampling noise.
          </p>

          <p className="ed-prose ed-muted">
            In a real audit, calibration rates measured on one prompt
            distribution can fail to transfer when policy optimization shifts
            response style — a judge’s TPR and TNR change under distribution
            shift, so held-out human labels remain mandatory.
          </p>

          <details className="ed-disclosure">
            <summary className="ed-disclosure__summary">
              How this model works
            </summary>
            <div className="ed-disclosure__content">
              <p>
                Population size is fixed at <code>N = 10,000</code> with integer
                percentage-point inputs so all four confusion cells are exact
                integers (<code>P = N·p</code>, <code>M = N − P</code>).
              </p>
              <p>
                No estimates are silently clamped to <code>[0, 1]</code>, and
                empty true classes distinguish assumed conditional rates from
                undefined sample rates.
              </p>
            </div>
          </details>
        </aside>
      </div>
    </div>
  );
}
