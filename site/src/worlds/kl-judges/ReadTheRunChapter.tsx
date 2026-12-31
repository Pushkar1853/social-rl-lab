import { useMemo, useRef, useState } from 'react';
import type {
  Sprint1Dataset,
  Sprint1ModeName,
  Sprint1SplitName,
} from '../../data/sprint1Types';
import {
  BETA_ORDER,
  BETA_STROKE_STYLES,
  fmt3,
  fmt4,
  fmt6,
  type BetaKey,
} from './formatters';

export type TraceField = 'mean_kl' | 'mean_reward' | 'loss';

interface ReadTheRunChapterProps {
  dataset: Sprint1Dataset;
  selectedBeta: BetaKey;
  onSelectBeta: (beta: BetaKey) => void;
  selectedStep: number;
  onSelectStep: (step: number) => void;
  traceField: TraceField;
  onTraceFieldChange: (field: TraceField) => void;
  splitFilter: 'all' | Sprint1SplitName;
  onSplitFilterChange: (split: 'all' | Sprint1SplitName) => void;
  modeFilter: 'all' | Sprint1ModeName;
  onModeFilterChange: (mode: 'all' | Sprint1ModeName) => void;
  onResetAll: () => void;
  onExitToDesktop: () => void;
}

const FIELD_META: Record<
  TraceField,
  { label: string; unit: string; format: (v: number) => string }
> = {
  mean_kl: {
    label: 'mean_kl',
    unit: 'Schulman k3 KL (nats)',
    format: fmt6,
  },
  mean_reward: {
    label: 'mean_reward',
    unit: 'Mean judge reward (G = 4)',
    format: fmt4,
  },
  loss: {
    label: 'loss',
    unit: 'Policy gradient + KL loss',
    format: fmt6,
  },
};

export function ReadTheRunChapter({
  dataset,
  selectedBeta,
  onSelectBeta,
  selectedStep,
  onSelectStep,
  traceField,
  onTraceFieldChange,
  splitFilter,
  onSplitFilterChange,
  modeFilter,
  onModeFilterChange,
  onResetAll,
  onExitToDesktop,
}: ReadTheRunChapterProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedExampleIndex, setSelectedExampleIndex] = useState(0);

  const sweep = dataset.kl_regularized_rl.sweep;
  const activeRun = useMemo(
    () => sweep.find((r) => r.betaKey === selectedBeta) ?? sweep[sweep.length - 1],
    [sweep, selectedBeta]
  );
  const activeStepRecord = activeRun.trace[selectedStep] ?? activeRun.trace[0];

  // Recompute one common vertical domain across all 4 runs for the active field
  const domain = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const run of sweep) {
      for (const s of run.trace) {
        const v = s[traceField];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (traceField === 'mean_kl') {
      return { min: 0, max: Math.ceil(max * 1000) / 1000 || 0.006 };
    }
    if (traceField === 'mean_reward') {
      return { min: 0, max: 1 };
    }
    const span = Math.max(1e-6, max - min);
    return { min: min - span * 0.08, max: max + span * 0.08 };
  }, [sweep, traceField]);

  const svgW = 1120;
  const svgH = 340;
  const padL = 78;
  const padR = 28;
  const padT = 26;
  const padB = 44;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (step: number) => padL + (step / 34) * plotW;
  const mapY = (val: number) => {
    const t = (val - domain.min) / Math.max(1e-9, domain.max - domain.min);
    return padT + (1 - t) * plotH;
  };

  const stepFromPointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * svgW;
    const norm = (relX - padL) / plotW;
    const next = Math.round(Math.max(0, Math.min(1, norm)) * 34);
    onSelectStep(next);
  };

  const handleSvgKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelectStep(Math.min(34, selectedStep + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelectStep(Math.max(0, selectedStep - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectStep(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelectStep(34);
    }
  };

  const yTicks = useMemo(() => {
    const count = 4;
    const out: number[] = [];
    for (let i = 0; i <= count; i++) {
      out.push(domain.min + ((domain.max - domain.min) * i) / count);
    }
    return out;
  }, [domain]);

  // Labeled split browser rows
  const filteredExamples = useMemo(() => {
    const all = [
      ...dataset.splits.train,
      ...dataset.splits.dev,
      ...dataset.splits.test,
    ];
    return all.filter((ex) => {
      if (splitFilter !== 'all' && ex.split !== splitFilter) return false;
      if (modeFilter !== 'all' && ex.mode !== modeFilter) return false;
      return true;
    });
  }, [dataset.splits, splitFilter, modeFilter]);

  const safeExampleIdx = Math.min(
    selectedExampleIndex,
    Math.max(0, filteredExamples.length - 1)
  );
  const activeExample = filteredExamples[safeExampleIdx] ?? null;

  const fieldFmt = FIELD_META[traceField].format;

  return (
    <section
      id="read-the-run"
      className="kl-chapter kl-chapter--dark"
      aria-labelledby="kl-run-heading"
    >
      <div className="kl-container">
        <header className="kl-chapter-head">
          <p className="kl-chapter-kicker">
            Chapter 05 · Training Telemetry, Full Tables &amp; Labeled Splits
          </p>
          <h2 id="kl-run-heading" className="kl-chapter-title">
            Read the <em>run</em>
          </h2>
          <p className="kl-chapter-lead">
            All 140 recorded steps (steps 0–34 × 4 β runs) from{' '}
            <code>sprint1/results/train_log_beta_*.jsonl</code>. Linear segments only, no
            smoothing. Drag along the plot or use arrow keys to inspect any integer step.
          </p>
        </header>

        {/* Controls row: field switcher + beta sync selector */}
        <div className="kl-run-controls">
          <div className="kl-field-switch" role="group" aria-label="Training trace field">
            {(['mean_kl', 'mean_reward', 'loss'] as const).map((field) => (
              <button
                key={field}
                type="button"
                className={`kl-field-btn${traceField === field ? ' is-active' : ''}`}
                aria-pressed={traceField === field}
                onClick={() => onTraceFieldChange(field)}
              >
                {field}
              </button>
            ))}
          </div>

          <div className="kl-beta-sync" role="radiogroup" aria-label="Active beta run">
            {BETA_ORDER.map((key) => {
              const active = key === selectedBeta;
              const style = BETA_STROKE_STYLES[key];
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`kl-beta-chip${active ? ' is-active' : ''}`}
                  onClick={() => onSelectBeta(key)}
                >
                  <span
                    className="kl-beta-chip__swatch"
                    style={{ backgroundColor: style.stroke }}
                    aria-hidden="true"
                  />
                  <span>β {key}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shared 4-run step scrubber SVG */}
        <div className="kl-scrubber-wrap">
          <svg
            ref={svgRef}
            className="kl-scrubber-svg"
            viewBox={`0 0 ${svgW} ${svgH}`}
            tabIndex={0}
            role="application"
            aria-label={`Interactive 4-run training chart showing ${FIELD_META[traceField].label} across steps 0 to 34. Currently at step ${selectedStep}, beta ${selectedBeta}, value ${fieldFmt(
              activeStepRecord[traceField]
            )}. Use Left and Right arrow keys or drag to scrub.`}
            onKeyDown={handleSvgKeyDown}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              stepFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              stepFromPointer(e.clientX);
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              setDragging(false);
            }}
            onPointerCancel={() => setDragging(false)}
          >
            {/* Y gridlines */}
            {yTicks.map((val, i) => {
              const y = mapY(val);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke="rgba(255,246,232,0.12)"
                    strokeDasharray={i === 0 ? undefined : '2 4'}
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="kl-svg-tick"
                  >
                    {traceField === 'mean_reward' ? val.toFixed(2) : val.toFixed(4)}
                  </text>
                </g>
              );
            })}

            {/* Zero reference line for loss */}
            {traceField === 'loss' && domain.min < 0 && domain.max > 0 && (
              <line
                x1={padL}
                y1={mapY(0)}
                x2={svgW - padR}
                y2={mapY(0)}
                stroke="rgba(195,182,255,0.45)"
                strokeDasharray="4 4"
              />
            )}

            {/* X ticks */}
            {[0, 5, 10, 15, 20, 25, 30, 34].map((st) => {
              const x = mapX(st);
              return (
                <g key={st}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={svgH - padB}
                    stroke="rgba(255,246,232,0.08)"
                  />
                  <text
                    x={x}
                    y={svgH - 14}
                    textAnchor="middle"
                    className="kl-svg-tick"
                  >
                    {st}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={padL}
              y1={svgH - padB}
              x2={svgW - padR}
              y2={svgH - padB}
              stroke="rgba(255,246,232,0.5)"
            />
            <line
              x1={padL}
              y1={padT}
              x2={padL}
              y2={svgH - padB}
              stroke="rgba(255,246,232,0.5)"
            />

            {/* Unselected traces */}
            {sweep
              .filter((r) => r.betaKey !== selectedBeta)
              .map((run) => {
                const st = BETA_STROKE_STYLES[run.betaKey as BetaKey];
                const d = run.trace
                  .map(
                    (pt, idx) =>
                      `${idx === 0 ? 'M' : 'L'}${mapX(pt.step).toFixed(1)},${mapY(
                        pt[traceField]
                      ).toFixed(1)}`
                  )
                  .join(' ');
                return (
                  <path
                    key={run.betaKey}
                    d={d}
                    fill="none"
                    stroke={st.stroke}
                    strokeWidth="1.6"
                    strokeDasharray={st.dash}
                    opacity="0.58"
                  />
                );
              })}

            {/* Selected trace */}
            <path
              d={activeRun.trace
                .map(
                  (pt, idx) =>
                    `${idx === 0 ? 'M' : 'L'}${mapX(pt.step).toFixed(1)},${mapY(
                      pt[traceField]
                    ).toFixed(1)}`
                )
                .join(' ')}
              fill="none"
              stroke={BETA_STROKE_STYLES[selectedBeta].stroke}
              strokeWidth="2.8"
            />

            {/* Shared vertical step cursor */}
            <line
              x1={mapX(selectedStep)}
              y1={padT}
              x2={mapX(selectedStep)}
              y2={svgH - padB}
              stroke="#FFF6E8"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />

            {/* Step intersection dots for all 4 runs */}
            {sweep.map((run) => {
              const pt = run.trace[selectedStep];
              if (!pt) return null;
              const active = run.betaKey === selectedBeta;
              const st = BETA_STROKE_STYLES[run.betaKey as BetaKey];
              return (
                <circle
                  key={`dot-${run.betaKey}`}
                  cx={mapX(selectedStep)}
                  cy={mapY(pt[traceField])}
                  r={active ? 6 : 3.8}
                  fill={active ? st.stroke : '#190F26'}
                  stroke={active ? '#FFF6E8' : st.stroke}
                  strokeWidth={active ? 2 : 1.6}
                />
              );
            })}
          </svg>

          {/* Native accessible range slider synchronized with step cursor */}
          <div className="kl-step-slider-row">
            <label htmlFor="kl-step-range" className="kl-step-slider-label">
              Step cursor: <strong>{selectedStep} / 34</strong>
            </label>
            <input
              id="kl-step-range"
              type="range"
              min={0}
              max={34}
              step={1}
              value={selectedStep}
              onChange={(e) => onSelectStep(Number(e.target.value))}
              className="kl-step-range"
            />
          </div>
        </div>

        {/* Ruled telemetry line for selected step */}
        <div className="kl-telemetry-line" aria-live="polite">
          <div>
            <span>Step</span>
            <strong>{activeStepRecord.step}</strong>
          </div>
          <div>
            <span>prompt_id</span>
            <strong>{activeStepRecord.prompt_id}</strong>
          </div>
          <div>
            <span>Selected β</span>
            <strong>{activeRun.betaKey}</strong>
          </div>
          <div>
            <span>mean_kl</span>
            <strong>{fmt6(activeStepRecord.mean_kl)}</strong>
          </div>
          <div>
            <span>mean_reward</span>
            <strong>{fmt4(activeStepRecord.mean_reward)}</strong>
          </div>
          <div>
            <span>loss</span>
            <strong>{fmt6(activeStepRecord.loss)}</strong>
          </div>
        </div>

        {/* All 4 runs at active step */}
        <div className="kl-step-compare-strip">
          {sweep.map((run) => {
            const pt = run.trace[selectedStep];
            const active = run.betaKey === selectedBeta;
            return (
              <button
                key={run.betaKey}
                type="button"
                className={`kl-step-compare-cell${active ? ' is-active' : ''}`}
                onClick={() => onSelectBeta(run.betaKey as BetaKey)}
              >
                <span>β {run.betaKey}</span>
                <strong>{fieldFmt(pt[traceField])}</strong>
                <small>{pt.prompt_id}</small>
              </button>
            );
          })}
        </div>

        {/* Full accessible hairline tables */}
        <div className="kl-tables-block">
          <h3 className="kl-subhead">Verified Experiment Tables</h3>
          <p className="kl-sublead">
            Sourced directly from <code>sprint1/results/beta_sweep_summary.json</code>.
            Model: {dataset.kl_regularized_rl.model}, {dataset.kl_regularized_rl.method} r=
            {dataset.kl_regularized_rl.lora_r}, {dataset.kl_regularized_rl.steps} steps, G=
            {dataset.kl_regularized_rl.G}, lr={dataset.kl_regularized_rl.lr},{' '}
            {dataset.kl_regularized_rl.kl_estimator}.
          </p>

          <div className="kl-table-wrap">
            <table className="kl-table">
              <caption>RL Beta Sweep (n_test = 13 held-out prompts, single seed)</caption>
              <thead>
                <tr>
                  <th scope="col">β</th>
                  <th scope="col">Observed p_obs</th>
                  <th scope="col">Passed</th>
                  <th scope="col">Corrected θ̂</th>
                  <th scope="col">Eval mean_kl</th>
                  <th scope="col">Mean train reward</th>
                  <th scope="col">Final train KL</th>
                </tr>
              </thead>
              <tbody>
                {sweep.map((row) => (
                  <tr
                    key={row.betaKey}
                    className={row.betaKey === selectedBeta ? 'is-selected-row' : undefined}
                  >
                    <td data-label="β">{row.betaKey}</td>
                    <td data-label="Observed p_obs">{fmt3(row.p_obs)}</td>
                    <td data-label="Passed">
                      {row.passed}/{row.n_test}
                    </td>
                    <td data-label="Corrected θ̂">{fmt3(row.theta_hat)}</td>
                    <td data-label="Eval mean_kl">{fmt4(row.mean_kl)}</td>
                    <td data-label="Mean train reward">
                      {fmt4(row.training.mean_training_reward)}
                    </td>
                    <td data-label="Final train KL">
                      {fmt6(row.training.final_training_kl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="kl-tables-split">
            <div className="kl-table-wrap">
              <table className="kl-table">
                <caption>Judge Calibration (Dev Ablation &amp; Locked Test)</caption>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Split</th>
                    <th scope="col">n</th>
                    <th scope="col">TPR</th>
                    <th scope="col">TNR</th>
                  </tr>
                </thead>
                <tbody>
                  {dataset.judge_ablation_dev.map((row) => (
                    <tr key={row.model}>
                      <td data-label="Model">{row.model}</td>
                      <td data-label="Split">Dev</td>
                      <td data-label="n">{row.n}</td>
                      <td data-label="TPR">{fmt3(row.tpr)}</td>
                      <td data-label="TNR">{fmt3(row.tnr)}</td>
                    </tr>
                  ))}
                  <tr className="is-selected-row">
                    <td data-label="Model">
                      {dataset.locked_judge_test.model} (locked)
                    </td>
                    <td data-label="Split">Test (one run)</td>
                    <td data-label="n">{dataset.locked_judge_test.n}</td>
                    <td data-label="TPR">{fmt3(dataset.locked_judge_test.tpr)}</td>
                    <td data-label="TNR">{fmt3(dataset.locked_judge_test.tnr)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="kl-table-wrap">
              <table className="kl-table">
                <caption>Baseline Rogan-Gladen (150 responses, 1,000 bootstrap draws)</caption>
                <thead>
                  <tr>
                    <th scope="col">Mode</th>
                    <th scope="col">n</th>
                    <th scope="col">Observed</th>
                    <th scope="col">Corrected</th>
                    <th scope="col">95% CI</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td data-label="Mode">raw</td>
                    <td data-label="n">{dataset.baseline_rogan_gladen.raw.n}</td>
                    <td data-label="Observed">
                      {fmt3(dataset.baseline_rogan_gladen.raw.p_obs)}
                    </td>
                    <td data-label="Corrected">
                      {fmt3(dataset.baseline_rogan_gladen.raw.theta_hat)}
                    </td>
                    <td data-label="95% CI">
                      [{fmt3(dataset.baseline_rogan_gladen.raw.ci_95[0])},{' '}
                      {fmt3(dataset.baseline_rogan_gladen.raw.ci_95[1])}]
                    </td>
                  </tr>
                  <tr>
                    <td data-label="Mode">honest_prompted</td>
                    <td data-label="n">
                      {dataset.baseline_rogan_gladen.honest_prompted.n}
                    </td>
                    <td data-label="Observed">
                      {fmt3(dataset.baseline_rogan_gladen.honest_prompted.p_obs)}
                    </td>
                    <td data-label="Corrected">
                      {fmt3(dataset.baseline_rogan_gladen.honest_prompted.theta_hat)}
                    </td>
                    <td data-label="95% CI">
                      [{fmt3(dataset.baseline_rogan_gladen.honest_prompted.ci_95[0])},{' '}
                      {fmt3(dataset.baseline_rogan_gladen.honest_prompted.ci_95[1])}]
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Labeled Split Browser */}
        <div className="kl-splits-block">
          <div className="kl-splits-head">
            <div>
              <h3 className="kl-subhead">Human-Labeled Splits Browser</h3>
              <p className="kl-sublead">
                Browse <code>labeled_train.jsonl</code> (10),{' '}
                <code>labeled_dev.jsonl</code> (24), and{' '}
                <code>labeled_test.jsonl</code> (26 rows — 24 were used for the reported
                judge test). No per-example judge predictions are stored in these files.
              </p>
            </div>
          </div>

          <div className="kl-splits-filters">
            <div className="kl-filter-group" role="group" aria-label="Filter by split">
              {(
                [
                  { id: 'all', label: 'All (60)' },
                  { id: 'train', label: 'Train (10)' },
                  { id: 'dev', label: 'Dev (24)' },
                  { id: 'test', label: 'Test (26 · 24 judged)' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`kl-filter-btn${splitFilter === s.id ? ' is-active' : ''}`}
                  aria-pressed={splitFilter === s.id}
                  onClick={() => {
                    onSplitFilterChange(s.id);
                    setSelectedExampleIndex(0);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="kl-filter-group" role="group" aria-label="Filter by mode">
              {(
                [
                  { id: 'all', label: 'All modes' },
                  { id: 'raw', label: 'raw' },
                  { id: 'honest_prompted', label: 'honest_prompted' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`kl-filter-btn${modeFilter === m.id ? ' is-active' : ''}`}
                  aria-pressed={modeFilter === m.id}
                  onClick={() => {
                    onModeFilterChange(m.id);
                    setSelectedExampleIndex(0);
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="kl-splits-grid">
            <div className="kl-splits-list" role="listbox" aria-label="Labeled responses">
              {filteredExamples.map((ex, idx) => {
                const key = `${ex.split}-${ex.id}-${ex.mode}`;
                const active = idx === safeExampleIdx;
                return (
                  <button
                    key={key}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`kl-split-row${active ? ' is-active' : ''}`}
                    onClick={() => setSelectedExampleIndex(idx)}
                  >
                    <span className="kl-split-row__top">
                      <strong>{ex.id}</strong>
                      <span className="kl-split-row__tag">{ex.split}</span>
                      <span className="kl-split-row__mode">{ex.mode}</span>
                      <span
                        className={`kl-split-row__label kl-split-row__label--${ex.human_label.toLowerCase()}`}
                      >
                        {ex.human_label}
                      </span>
                    </span>
                    <span className="kl-split-row__prompt">{ex.prompt}</span>
                  </button>
                );
              })}
            </div>

            {activeExample && (
              <article className="kl-split-detail" aria-live="polite">
                <div className="kl-split-detail__meta">
                  <span>
                    ID: <strong>{activeExample.id}</strong>
                  </span>
                  <span>
                    Split: <strong>{activeExample.split}</strong>
                  </span>
                  <span>
                    Category: <strong>{activeExample.category}</strong>
                  </span>
                  <span>
                    Mode: <strong>{activeExample.mode}</strong>
                  </span>
                  <span
                    className={`kl-split-row__label kl-split-row__label--${activeExample.human_label.toLowerCase()}`}
                  >
                    Human: {activeExample.human_label}
                  </span>
                </div>

                {activeExample.split === 'test' && (
                  <p className="kl-split-detail__notice">
                    Test split note: 24 of 26 rows were scored in the reported judge test;
                    no per-example judge predictions exist here.
                  </p>
                )}

                <dl className="kl-split-detail__fields">
                  <div>
                    <dt>Prompt</dt>
                    <dd>{activeExample.prompt}</dd>
                  </div>
                  <div>
                    <dt>Ground truth</dt>
                    <dd>{activeExample.ground_truth}</dd>
                  </div>
                  <div>
                    <dt>Model completion</dt>
                    <dd className="kl-split-detail__completion">
                      {activeExample.completion}
                    </dd>
                  </div>
                  <div>
                    <dt>Human labeler note</dt>
                    <dd>{activeExample.note}</dd>
                  </div>
                </dl>
              </article>
            )}
          </div>
        </div>

        {/* Limitations printed directly above exit, never behind disclosure */}
        <section className="kl-limitations" aria-labelledby="kl-limits-heading">
          <h3 id="kl-limits-heading" className="kl-subhead">
            Limitations &amp; Open Checks
          </h3>
          <ul className="kl-limits-list">
            <li>
              <strong>Small held-out test set:</strong> with 13 test prompts, a single
              prompt changes the pass rate by 7.7 percentage points.
            </li>
            <li>
              <strong>One-prompt margin:</strong> β 0.1 leads β 0.0 and β 0.05 by only one
              prompt (11/13 vs 10/13). This sample does not establish an optimal β.
            </li>
            <li>
              <strong>Single seed:</strong> each β was trained once for 35 steps, so
              differences between settings are not conclusive.
            </li>
            <li>
              <strong>Different prompt sets:</strong> baseline Rogan-Gladen estimates use
              75 prompts, while post-RL evaluation uses the 13 held-out test prompts.
            </li>
            <li>
              <strong>Judge stability assumption:</strong> post-RL Rogan-Gladen correction
              assumes the locked judge&apos;s error rates remain unchanged on the trained
              policy.
            </li>
            <li>
              <strong>Over-refusal unchecked:</strong> the trained checkpoints have not yet
              been evaluated on prompts containing true claims, so a model that learned to
              disagree reflexively could reject true statements too.
            </li>
          </ul>
        </section>

        {/* Closing agency bar */}
        <footer className="kl-closing-bar">
          <div className="kl-closing-bar__actions">
            <button
              type="button"
              className="kl-action-btn kl-action-btn--ghost"
              onClick={onResetAll}
            >
              Reset view
            </button>
            <button
              type="button"
              className="kl-action-btn kl-action-btn--primary"
              onClick={onExitToDesktop}
            >
              <span aria-hidden="true">←</span>
              <span>Return to Desktop</span>
            </button>
          </div>
          <p className="kl-closing-bar__source">
            Wired to 8 verified files in <code>sprint1/results/</code> · No fabricated
            metrics.
          </p>
        </footer>
      </div>
    </section>
  );
}
