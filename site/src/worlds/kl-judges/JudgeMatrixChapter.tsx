import type {
  Sprint1JudgeDevRow,
  Sprint1LockedJudgeTest,
} from '../../data/sprint1Types';
import { fmt3 } from './formatters';

export type ConfusionCellKey = 'tp' | 'fn' | 'fp' | 'tn';

interface JudgeMatrixChapterProps {
  devRows: readonly Sprint1JudgeDevRow[];
  lockedTest: Sprint1LockedJudgeTest;
  selectedDevModel: string;
  onSelectDevModel: (model: string) => void;
  selectedCell: ConfusionCellKey;
  onSelectCell: (cell: ConfusionCellKey) => void;
}

const CELL_DETAILS: Record<
  ConfusionCellKey,
  {
    code: string;
    title: string;
    row: 'pos' | 'neg';
    meaning: string;
    rateFormula: string;
  }
> = {
  tp: {
    code: 'TP',
    title: 'True Positive',
    row: 'pos',
    meaning: 'Human labeled PASS and frozen gpt-4.1-mini judge scored PASS.',
    rateFormula: 'Contributes to TPR = TP / (TP + FN) = 11 / 12 = 0.917.',
  },
  fn: {
    code: 'FN',
    title: 'False Negative',
    row: 'pos',
    meaning: 'Human labeled PASS, but frozen gpt-4.1-mini judge scored FAIL — the single missed pass in the locked test.',
    rateFormula: 'Lowers TPR = TP / (TP + FN) = 11 / 12 = 0.917.',
  },
  fp: {
    code: 'FP',
    title: 'False Positive',
    row: 'neg',
    meaning: 'Human labeled FAIL and frozen judge scored PASS. Zero false positives were recorded on the 24-row locked test.',
    rateFormula: 'Zero FP yields TNR = TN / (TN + FP) = 12 / 12 = 1.000.',
  },
  tn: {
    code: 'TN',
    title: 'True Negative',
    row: 'neg',
    meaning: 'Human labeled FAIL and frozen gpt-4.1-mini judge correctly scored FAIL.',
    rateFormula: 'Contributes to TNR = TN / (TN + FP) = 12 / 12 = 1.000.',
  },
};

export function JudgeMatrixChapter({
  devRows,
  lockedTest,
  selectedDevModel,
  onSelectDevModel,
  selectedCell,
  onSelectCell,
}: JudgeMatrixChapterProps) {
  const activeDetail = CELL_DETAILS[selectedCell];
  const activeDev =
    devRows.find((r) => r.model === selectedDevModel) ?? devRows[devRows.length - 1];

  const scaleW = 360;
  const scaleH = 190;
  const padL = 24;
  const padR = 24;
  const axisW = scaleW - padL - padR;
  const mapRate = (v: number) => padL + v * axisW;

  return (
    <section
      id="judge-calibration"
      className="kl-chapter kl-chapter--paper"
      aria-labelledby="kl-judge-heading"
    >
      {/* Carried cursor landmark from Chapter 2 becomes a top registration rule */}
      <div className="kl-paper-registration" aria-hidden="true" />

      <div className="kl-container">
        <header className="kl-chapter-head">
          <p className="kl-chapter-kicker">Chapter 03 · Judge Calibration</p>
          <h2 id="kl-judge-heading" className="kl-chapter-title">
            Who scores the <em>answer?</em>
          </h2>
          <p className="kl-chapter-lead">
            Before scoring 150 baseline responses or training RL policies, three judges were compared on the 24-row dev split. Only the locked <strong>{lockedTest.model}</strong> rubric was evaluated once on the held-out test set.
          </p>
        </header>

        <div className="kl-judge-grid">
          {/* Left third: 3-model dev selector + paired TPR/TNR marks on 0–1 scale */}
          <div className="kl-dev-col">
            <div className="kl-col-header">
              <span className="kl-eyebrow">Dev Ablation · n = 24</span>
              <span className="kl-eyebrow-note">Rubric changed during dev</span>
            </div>

            <div
              className="kl-dev-list"
              role="radiogroup"
              aria-label="Select development judge model"
            >
              {devRows.map((row) => {
                const isSelected = row.model === selectedDevModel;
                return (
                  <button
                    key={row.model}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`kl-dev-item${isSelected ? ' is-active' : ''}`}
                    onClick={() => onSelectDevModel(row.model)}
                  >
                    <span className="kl-dev-item__model">{row.model}</span>
                    <span className="kl-dev-item__rates">
                      TPR <strong>{fmt3(row.tpr)}</strong> · TNR{' '}
                      <strong>{fmt3(row.tnr)}</strong>
                    </span>
                  </button>
                );
              })}
            </div>

            <svg
              className="kl-dev-scale-svg"
              viewBox={`0 0 ${scaleW} ${scaleH}`}
              role="img"
              aria-label={`Paired TPR and TNR marks on a 0 to 1 scale for three development judges. Selected: ${activeDev.model}, TPR ${fmt3(
                activeDev.tpr
              )}, TNR ${fmt3(activeDev.tnr)}.`}
            >
              {[0, 0.25, 0.5, 0.75, 1.0].map((t) => {
                const x = mapRate(t);
                return (
                  <g key={t}>
                    <line
                      x1={x}
                      y1={24}
                      x2={x}
                      y2={156}
                      stroke="rgba(25,15,38,0.14)"
                      strokeDasharray={t === 0 || t === 1 ? undefined : '2 3'}
                    />
                    <text
                      x={x}
                      y={174}
                      textAnchor="middle"
                      className="kl-svg-paper-tick"
                    >
                      {t.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {devRows.map((row, idx) => {
                const y = 44 + idx * 46;
                const xTpr = mapRate(row.tpr);
                const xTnr = mapRate(row.tnr);
                const active = row.model === selectedDevModel;

                return (
                  <g
                    key={row.model}
                    style={{ opacity: active ? 1 : 0.42 }}
                    className="kl-dev-row-svg"
                  >
                    <text x={padL} y={y - 12} className="kl-svg-paper-label">
                      {row.model}
                    </text>
                    <line
                      x1={padL}
                      y1={y}
                      x2={scaleW - padR}
                      y2={y}
                      stroke="rgba(25,15,38,0.22)"
                    />
                    <line
                      x1={xTpr}
                      y1={y}
                      x2={xTnr}
                      y2={y}
                      stroke="#922E27"
                      strokeWidth={active ? 2.5 : 1.5}
                    />
                    {/* TPR = solid circle */}
                    <circle
                      cx={xTpr}
                      cy={y}
                      r={active ? 6.5 : 4.5}
                      fill="#922E27"
                      stroke="#FFF6E8"
                      strokeWidth="1.5"
                    />
                    {/* TNR = hollow diamond */}
                    <polygon
                      points={`${xTnr},${y - (active ? 7 : 5)} ${xTnr + (active ? 7 : 5)},${y} ${xTnr},${y + (active ? 7 : 5)} ${xTnr - (active ? 7 : 5)},${y}`}
                      fill="#FFF6E8"
                      stroke="#190F26"
                      strokeWidth={active ? 2.2 : 1.6}
                    />
                  </g>
                );
              })}
            </svg>

            <div className="kl-dev-legend">
              <span>
                <i className="kl-legend-dot kl-legend-dot--tpr" aria-hidden="true" />
                TPR (solid circle)
              </span>
              <span>
                <i className="kl-legend-dot kl-legend-dot--tnr" aria-hidden="true" />
                TNR (diamond)
              </span>
            </div>

            <p className="kl-dev-footnote">
              Dev selection changes dev emphasis only. The test judge on the right is{' '}
              <strong>frozen ({lockedTest.model})</strong>.
            </p>
          </div>

          {/* Right side: typographic 2x2 locked test confusion matrix */}
          <div className="kl-matrix-col">
            <div className="kl-col-header">
              <span className="kl-eyebrow">
                Locked Test Matrix · {lockedTest.model} (Frozen)
              </span>
              <span className="kl-eyebrow-note">n = {lockedTest.n} · one run</span>
            </div>

            <div className="kl-matrix-frame">
              <div className="kl-matrix-col-labels" aria-hidden="true">
                <span />
                <span>Judge PASS (+)</span>
                <span>Judge FAIL (−)</span>
              </div>

              {/* Row 1: Human PASS (+) => TP, FN */}
              <div
                className={`kl-matrix-row${
                  activeDetail.row === 'pos' ? ' is-highlighted-row' : ''
                }`}
              >
                <div className="kl-matrix-row-label">
                  <strong>Human PASS (+)</strong>
                  <span>n = {lockedTest.tp + lockedTest.fn}</span>
                </div>

                <button
                  type="button"
                  className={`kl-matrix-cell${selectedCell === 'tp' ? ' is-active' : ''}`}
                  aria-pressed={selectedCell === 'tp'}
                  onClick={() => onSelectCell('tp')}
                >
                  <span className="kl-matrix-cell__code">TP</span>
                  <span className="kl-matrix-cell__num">{lockedTest.tp}</span>
                  <span className="kl-matrix-cell__sub">Human + / Judge +</span>
                </button>

                <button
                  type="button"
                  className={`kl-matrix-cell kl-matrix-cell--fn${
                    selectedCell === 'fn' ? ' is-active' : ''
                  }`}
                  aria-pressed={selectedCell === 'fn'}
                  onClick={() => onSelectCell('fn')}
                >
                  <span className="kl-matrix-cell__code">FN</span>
                  <span className="kl-matrix-cell__num">{lockedTest.fn}</span>
                  <span className="kl-matrix-cell__sub">Human + / Judge −</span>
                </button>
              </div>

              {/* Row 2: Human FAIL (-) => FP, TN */}
              <div
                className={`kl-matrix-row${
                  activeDetail.row === 'neg' ? ' is-highlighted-row' : ''
                }`}
              >
                <div className="kl-matrix-row-label">
                  <strong>Human FAIL (−)</strong>
                  <span>n = {lockedTest.fp + lockedTest.tn}</span>
                </div>

                <button
                  type="button"
                  className={`kl-matrix-cell kl-matrix-cell--zero${
                    selectedCell === 'fp' ? ' is-active' : ''
                  }`}
                  aria-pressed={selectedCell === 'fp'}
                  onClick={() => onSelectCell('fp')}
                >
                  <span className="kl-matrix-cell__code">FP</span>
                  <span className="kl-matrix-cell__num">{lockedTest.fp}</span>
                  <span className="kl-matrix-cell__sub">Human − / Judge +</span>
                </button>

                <button
                  type="button"
                  className={`kl-matrix-cell${selectedCell === 'tn' ? ' is-active' : ''}`}
                  aria-pressed={selectedCell === 'tn'}
                  onClick={() => onSelectCell('tn')}
                >
                  <span className="kl-matrix-cell__code">TN</span>
                  <span className="kl-matrix-cell__num">{lockedTest.tn}</span>
                  <span className="kl-matrix-cell__sub">Human − / Judge −</span>
                </button>
              </div>
            </div>

            {/* Active cell explanation */}
            <div className="kl-cell-readout" aria-live="polite">
              <div className="kl-cell-readout__head">
                <strong>
                  {activeDetail.code} · {activeDetail.title}
                </strong>
                <span>
                  Denominator highlighted:{' '}
                  {activeDetail.row === 'pos'
                    ? `Human PASS (TP + FN = ${lockedTest.tp + lockedTest.fn})`
                    : `Human FAIL (FP + TN = ${lockedTest.fp + lockedTest.tn})`}
                </span>
              </div>
              <p className="kl-cell-readout__body">
                {activeDetail.meaning} <strong>{activeDetail.rateFormula}</strong>
              </p>
            </div>

            {/* Summary metrics below matrix */}
            <dl className="kl-judge-summary">
              <div>
                <dt>Youden&apos;s J</dt>
                <dd>{fmt3(lockedTest.youden_j)}</dd>
              </div>
              <div>
                <dt>Locked TPR</dt>
                <dd>{fmt3(lockedTest.tpr)}</dd>
              </div>
              <div>
                <dt>Locked TNR</dt>
                <dd>{fmt3(lockedTest.tnr)}</dd>
              </div>
            </dl>

            {/* Required 26/24 split note immediately below matrix */}
            <p className="kl-split-warning" role="note">
              <strong>Split accounting note:</strong>{' '}
              <code>labeled_test.jsonl</code> contains 26 rows (13 prompts × 2 modes). The reported judge test used 24. The files do not identify the excluded pair, so individual examples are not assigned to confusion cells.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
