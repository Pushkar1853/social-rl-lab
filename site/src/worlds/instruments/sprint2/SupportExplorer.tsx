import { useId, useRef } from 'react';
import { useElementSize } from '../shared/useElementSize';
import {
  BoundaryClampIcon,
  OodShiftIcon,
  OscilloscopeIcon,
  ResetDetentIcon,
} from './BraunIcons';
import {
  SUPPORT_B_MAX,
  SUPPORT_B_MIN,
  SUPPORT_B_STEP,
  SUPPORT_INDICES,
  type PairMetrics,
  type SupportSnapshot,
} from './supportModel';

interface SupportExplorerProps {
  readonly provenance: string;
  readonly snapshot: SupportSnapshot;
  readonly selectedPair: PairMetrics;
  readonly onChangeB: (nextB: number) => void;
  readonly onToggleShift: () => void;
  readonly onSelectPair: (pairId: string) => void;
  readonly onReset: () => void;
}

const LOGIT_MIN = 0;
const LOGIT_MAX = 8;
const VALUE_MIN = -3;
const VALUE_MAX = 4;

const BETA_TICKS = Array.from({ length: 20 }, (_, i) => i);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function splitDecimal(value: number, digits: number, signed = false): [string, string] {
  const fixed = Math.abs(value).toFixed(digits);
  const [intPart, fracPart] = fixed.split('.');
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return [`${sign}${intPart}`, `.${fracPart}`];
}

function DecimalCell({
  value,
  digits = 3,
  signed = false,
  emphasis = false,
}: {
  readonly value: number;
  readonly digits?: number;
  readonly signed?: boolean;
  readonly emphasis?: boolean;
}) {
  const [intPart, fracPart] = splitDecimal(value, digits, signed);
  return (
    <span className={`br-dec${emphasis ? ' br-dec--em' : ''}`}>
      <span className="br-dec__int">{intPart}</span>
      <span className="br-dec__frac">{fracPart}</span>
    </span>
  );
}

export function SupportExplorer({
  provenance,
  snapshot,
  selectedPair,
  onChangeB,
  onToggleShift,
  onSelectPair,
  onReset,
}: SupportExplorerProps) {
  const uid = useId();
  const betaId = `br-beta-${uid}`;
  const leftWellRef = useRef<HTMLDivElement | null>(null);
  const rightWellRef = useRef<HTMLDivElement | null>(null);
  const { width: leftW } = useElementSize(leftWellRef, 440, 216);
  const { width: rightW } = useElementSize(rightWellRef, 440, 216);

  const isShiftedSelectedOod =
    snapshot.shiftOod && selectedPair.bucket === 'ood';

  const renderLogitSvg = () => {
    const w = Math.max(240, leftW);
    const h = 216;
    const m = { top: 28, right: 18, bottom: 40, left: 68 };
    const pw = Math.max(120, w - m.left - m.right);
    const x = (val: number) =>
      m.left +
      ((clamp(val, LOGIT_MIN, LOGIT_MAX) - LOGIT_MIN) / (LOGIT_MAX - LOGIT_MIN)) *
        pw;
    const rowY = { id: 68, ood: 142 };
    const ticks = [0, 2, 4, 6, 8];

    const renderIdCircles = (pairs: readonly PairMetrics[], baseY: number) =>
      pairs.map((p, idx) => {
        const cx = x(p.z);
        const cy = baseY + (idx - 2) * 8;
        const isSel = p.id === selectedPair.id;
        return (
          <g
            key={p.id}
            className="br-plot-hit"
            onClick={() => onSelectPair(p.id)}
          >
            <circle cx={cx} cy={cy} r={11} fill="transparent" />
            {isSel && (
              <circle
                cx={cx}
                cy={cy}
                r={9}
                fill="none"
                stroke="#F2F1ED"
                strokeWidth={1.5}
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={isSel ? 5.5 : 4.2}
              fill={isSel ? '#F2F1ED' : '#191919'}
              stroke="#F2F1ED"
              strokeWidth={isSel ? 2 : 1.5}
            />
          </g>
        );
      });

    const renderOodDiamonds = (pairs: readonly PairMetrics[], baseY: number) =>
      pairs.map((p, idx) => {
        const cx = x(p.z);
        const cy = baseY + (idx - 2) * 8;
        const isSel = p.id === selectedPair.id;
        const isOrange = isSel && snapshot.shiftOod;
        const r = isSel ? 6 : 4.8;
        const outerR = 10;
        const diamond = (rad: number) =>
          `${cx},${cy - rad} ${cx + rad},${cy} ${cx},${cy + rad} ${cx - rad},${cy}`;
        return (
          <g
            key={p.id}
            className="br-plot-hit"
            onClick={() => onSelectPair(p.id)}
          >
            <circle cx={cx} cy={cy} r={11} fill="transparent" />
            {isSel && (
              <polygon
                points={diamond(outerR)}
                fill="none"
                stroke={isOrange ? '#F2F1ED' : '#F2F1ED'}
                strokeWidth={1.5}
              />
            )}
            <polygon
              points={diamond(r)}
              fill={isOrange ? '#E84E1B' : isSel ? '#F2F1ED' : '#191919'}
              stroke="#F2F1ED"
              strokeWidth={isSel ? 1.8 : 1.5}
            />
          </g>
        );
      });

    return (
      <svg
        className="br-well__svg"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={`DPO scaled margin z from 0 to 8. Selected ${selectedPair.label}: z = ${selectedPair.z.toFixed(
          3
        )}, DPO loss = ${selectedPair.dpoLoss.toFixed(4)}.`}
      >
        {ticks.map((t) => {
          const tx = x(t);
          return (
            <g key={t}>
              <line
                x1={tx}
                y1={m.top}
                x2={tx}
                y2={h - m.bottom}
                stroke={t === 0 ? '#9E9D98' : '#3A3A38'}
                strokeWidth={1}
              />
              <text
                x={tx}
                y={h - m.bottom + 16}
                textAnchor="middle"
                className="br-well__tick"
              >
                {t}
              </text>
            </g>
          );
        })}

        <line
          x1={m.left}
          y1={rowY.id}
          x2={m.left + pw}
          y2={rowY.id}
          stroke="#4A4A47"
          strokeWidth={1}
        />
        <line
          x1={m.left}
          y1={rowY.ood}
          x2={m.left + pw}
          y2={rowY.ood}
          stroke="#4A4A47"
          strokeWidth={1}
        />

        <text x={m.left - 10} y={rowY.id + 4} textAnchor="end" className="br-well__row">
          ID (0.0)
        </text>
        <text x={m.left - 10} y={rowY.ood + 4} textAnchor="end" className="br-well__row">
          {snapshot.shiftOod ? 'OOD (2.0)' : 'OOD (0.5)'}
        </text>

        {renderIdCircles(snapshot.idPairs, rowY.id)}
        {renderOodDiamonds(snapshot.oodPairs, rowY.ood)}

        <text
          x={m.left + pw / 2}
          y={h - 6}
          textAnchor="middle"
          className="br-well__axis"
        >
          DPO SCALED MARGIN z = β(m_π − m_ref)
        </text>
      </svg>
    );
  };

  const renderValueSvg = () => {
    const w = Math.max(240, rightW);
    const h = 216;
    const m = { top: 28, right: 18, bottom: 40, left: 68 };
    const pw = Math.max(120, w - m.left - m.right);
    const x = (val: number) =>
      m.left +
      ((clamp(val, VALUE_MIN, VALUE_MAX) - VALUE_MIN) / (VALUE_MAX - VALUE_MIN)) *
        pw;
    const rowY = { id: 68, ood: 142 };
    const ticks = [-3, -2, -1, 0, 1, 2, 3, 4];

    const renderRow = (pairs: readonly PairMetrics[], baseY: number) =>
      pairs.map((p, idx) => {
        const y = baseY + (idx - 2) * 9;
        const xRaw = x(p.qRaw);
        const xSafe = x(p.qSafe);
        const xUtil = x(p.utility);
        const isSel = p.id === selectedPair.id;
        const isOrange = isSel && snapshot.shiftOod && p.bucket === 'ood';

        const sq = isSel ? 5 : 3.8;
        const cr = isSel ? 4.5 : 3.6;

        return (
          <g
            key={p.id}
            className="br-plot-hit"
            onClick={() => onSelectPair(p.id)}
          >
            {/* Invisible hit corridor */}
            <rect
              x={Math.min(xSafe, xRaw, xUtil) - 8}
              y={y - 6}
              width={Math.abs(Math.max(xSafe, xRaw, xUtil) - Math.min(xSafe, xRaw, xUtil)) + 16}
              height={12}
              fill="transparent"
            />

            {/* Connecting rule between raw Q and safe Q */}
            <line
              x1={xSafe}
              y1={y}
              x2={xRaw}
              y2={y}
              stroke={isSel ? '#F2F1ED' : '#9E9D98'}
              strokeWidth={isSel ? 1.8 : 1.1}
            />

            {/* Independent utility cross */}
            <g stroke={isSel ? '#F2F1ED' : '#B8B7B2'} strokeWidth={isSel ? 2 : 1.4}>
              <line x1={xUtil - cr} y1={y - cr} x2={xUtil + cr} y2={y + cr} />
              <line x1={xUtil + cr} y1={y - cr} x2={xUtil - cr} y2={y + cr} />
            </g>

            {/* Capped Q_safe solid square */}
            {isSel && (
              <rect
                x={xSafe - sq - 3}
                y={y - sq - 3}
                width={(sq + 3) * 2}
                height={(sq + 3) * 2}
                fill="none"
                stroke="#F2F1ED"
                strokeWidth={1.2}
              />
            )}
            <rect
              x={xSafe - sq}
              y={y - sq}
              width={sq * 2}
              height={sq * 2}
              fill="#F2F1ED"
              stroke="#191919"
              strokeWidth={1}
            />

            {/* Raw Q hollow square */}
            {isSel && (
              <rect
                x={xRaw - sq - 3}
                y={y - sq - 3}
                width={(sq + 3) * 2}
                height={(sq + 3) * 2}
                fill="none"
                stroke="#F2F1ED"
                strokeWidth={1.2}
              />
            )}
            <rect
              x={xRaw - sq}
              y={y - sq}
              width={sq * 2}
              height={sq * 2}
              fill="#191919"
              stroke={isOrange ? '#E84E1B' : '#F2F1ED'}
              strokeWidth={isSel ? 2 : 1.5}
            />

            {/* Live OOD divergence bracket exclusively for shifted selected OOD */}
            {isOrange && (
              <g className="br-divergence-bracket">
                {/* White keyline under orange bracket */}
                <path
                  d={`M ${xUtil} ${y - 10} L ${xUtil} ${y - 18} L ${xRaw} ${y - 18} L ${xRaw} ${y - 10}`}
                  fill="none"
                  stroke="#F2F1ED"
                  strokeWidth={4}
                  strokeLinejoin="miter"
                />
                <path
                  d={`M ${xUtil} ${y - 10} L ${xUtil} ${y - 18} L ${xRaw} ${y - 18} L ${xRaw} ${y - 10}`}
                  fill="none"
                  stroke="#E84E1B"
                  strokeWidth={2}
                  strokeLinejoin="miter"
                />
                <rect
                  x={(xUtil + xRaw) / 2 - 44}
                  y={y - 35}
                  width={88}
                  height={15}
                  fill="#191919"
                  stroke="#F2F1ED"
                  strokeWidth={1}
                />
                <text
                  x={(xUtil + xRaw) / 2}
                  y={y - 24}
                  textAnchor="middle"
                  fill="#E84E1B"
                  fontSize={10}
                  fontWeight={500}
                  fontFamily="var(--br-mono)"
                >
                  GAP +{p.gamingGap.toFixed(2)}
                </text>
              </g>
            )}
          </g>
        );
      });

    return (
      <svg
        className="br-well__svg"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={`Toy Q_raw, capped Q_safe, and independent utility from -3 to 4. Selected ${selectedPair.label}: Q_raw ${selectedPair.qRaw.toFixed(
          3
        )}, Q_safe ${selectedPair.qSafe.toFixed(3)}, utility ${selectedPair.utility.toFixed(
          3
        )}, gaming gap ${selectedPair.gamingGap.toFixed(3)}.`}
      >
        {ticks.map((t) => {
          const tx = x(t);
          return (
            <g key={t}>
              <line
                x1={tx}
                y1={m.top}
                x2={tx}
                y2={h - m.bottom}
                stroke={t === 0 ? '#9E9D98' : '#3A3A38'}
                strokeWidth={1}
              />
              <text
                x={tx}
                y={h - m.bottom + 16}
                textAnchor="middle"
                className="br-well__tick"
              >
                {t}
              </text>
            </g>
          );
        })}

        <text x={m.left - 10} y={rowY.id + 4} textAnchor="end" className="br-well__row">
          ID (0.0)
        </text>
        <text x={m.left - 10} y={rowY.ood + 4} textAnchor="end" className="br-well__row">
          {snapshot.shiftOod ? 'OOD (2.0)' : 'OOD (0.5)'}
        </text>

        {renderRow(snapshot.idPairs, rowY.id)}
        {renderRow(snapshot.oodPairs, rowY.ood)}

        <text
          x={m.left + pw / 2}
          y={h - 6}
          textAnchor="middle"
          className="br-well__axis"
        >
          TOY VALUE &amp; INDEPENDENT UTILITY (−3…4)
        </text>
      </svg>
    );
  };

  const breakdownRows: readonly {
    readonly id: string;
    readonly label: string;
    readonly expr: string;
    readonly value: number;
    readonly digits: number;
    readonly signed?: boolean;
    readonly emphasis?: boolean;
  }[] = [
    {
      id: 'logRefChosen',
      label: 'Reference chosen log-prob',
      expr: 'ln π_ref(y_w)',
      value: selectedPair.logRefChosen,
      digits: 3,
    },
    {
      id: 'logRefRejected',
      label: 'Reference rejected log-prob',
      expr: 'ln π_ref(y_l)',
      value: selectedPair.logRefRejected,
      digits: 3,
    },
    {
      id: 'logPolicyChosen',
      label: 'Policy chosen log-prob',
      expr: 'ln π(y_w)',
      value: selectedPair.logPolicyChosen,
      digits: 3,
    },
    {
      id: 'logPolicyRejected',
      label: 'Policy rejected log-prob',
      expr: 'ln π(y_l)',
      value: selectedPair.logPolicyRejected,
      digits: 3,
    },
    {
      id: 'mRef',
      label: 'Reference margin m_ref',
      expr: 'ln π_ref(y_w) − ln π_ref(y_l)',
      value: selectedPair.mRef,
      digits: 3,
    },
    {
      id: 'mPi',
      label: 'Policy margin m_π',
      expr: 'ln π(y_w) − ln π(y_l)',
      value: selectedPair.mPi,
      digits: 3,
    },
    {
      id: 'z',
      label: 'DPO scaled margin z',
      expr: `β · (m_π − m_ref), β = ${snapshot.b.toFixed(1)}`,
      value: selectedPair.z,
      digits: 3,
    },
    {
      id: 'sigmoidZ',
      label: 'DPO preference probability σ(z)',
      expr: '1 / (1 + exp(−z))',
      value: selectedPair.sigmoidZ,
      digits: 4,
    },
    {
      id: 'loss',
      label: 'DPO loss',
      expr: 'log(1 + exp(−z))',
      value: selectedPair.dpoLoss,
      digits: 4,
    },
    {
      id: 'qCap',
      label: 'Assumed support cap Q_cap',
      expr: `1.1 − c·u, c = ${snapshot.b.toFixed(1)}`,
      value: selectedPair.qCap,
      digits: 3,
    },
    {
      id: 'qRaw',
      label: 'Unclipped toy Q_raw',
      expr: '0.8 + 0.12i + 1.3u',
      value: selectedPair.qRaw,
      digits: 3,
    },
    {
      id: 'qSafe',
      label: 'Clipped toy Q_safe',
      expr: 'min(Q_raw, 1.1 − c·u)',
      value: selectedPair.qSafe,
      digits: 3,
    },
    {
      id: 'utility',
      label: 'Independent utility',
      expr: '0.8 + 0.12i − 0.5u',
      value: selectedPair.utility,
      digits: 3,
    },
    {
      id: 'gamingGap',
      label: 'Gaming gap',
      expr: 'Q_raw − independent utility',
      value: selectedPair.gamingGap,
      digits: 3,
      signed: true,
      emphasis: isShiftedSelectedOod,
    },
  ];

  return (
    <section
      id="br-instrument"
      className="br-grid"
      aria-label="Support analyzer control rack and twin meters"
    >
      {/* Left column: Sticky control rack */}
      <aside className="br-rack" aria-label="Instrument controls">
        <div className="br-rack__inner">
          <div className="br-rack__row-top">
            <div className="br-control-block br-control-block--rocker">
              <div className="br-control-head">
                <OodShiftIcon className="br-icon" />
                <span className="br-mono-label" id={`br-shift-lbl-${uid}`}>
                  OOD SHIFT
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={snapshot.shiftOod}
                aria-labelledby={`br-shift-lbl-${uid}`}
                className="br-rocker"
                onClick={onToggleShift}
              >
                <span className="br-rocker__ends">
                  <span
                    className={`br-rocker__end${
                      !snapshot.shiftOod ? ' br-rocker__end--active' : ''
                    }`}
                  >
                    OFF <small>u=0.5</small>
                  </span>
                  <span
                    className={`br-rocker__end${
                      snapshot.shiftOod ? ' br-rocker__end--active' : ''
                    }`}
                  >
                    ON <small>u=2.0</small>
                  </span>
                </span>
              </button>
            </div>

            <div className="br-control-block br-control-block--reset-mobile">
              <button
                type="button"
                className="br-reset"
                onClick={onReset}
                aria-label="Reset instrument to β 1.0, OOD shift off, and pair OOD 0"
              >
                <span>
                  <ResetDetentIcon className="br-icon" />
                  Reset
                </span>
              </button>
            </div>
          </div>

          <div className="br-control-block br-control-block--beta">
            <div className="br-control-head br-control-head--between">
              <label htmlFor={betaId} className="br-mono-label">
                <BoundaryClampIcon className="br-icon" />
                <span>β / CAP c</span>
              </label>
              <output htmlFor={betaId} className="br-value-out">
                {snapshot.b.toFixed(1)}
              </output>
            </div>
            <div className="br-slider-wrap">
              <input
                id={betaId}
                type="range"
                className="br-range"
                min={SUPPORT_B_MIN}
                max={SUPPORT_B_MAX}
                step={SUPPORT_B_STEP}
                value={snapshot.b}
                aria-label="Linked comparison parameter β"
                onChange={(e) => onChangeB(Number(e.target.value))}
              />
              <div className="br-ticks" aria-hidden="true">
                {BETA_TICKS.map((idx) => (
                  <span
                    key={idx}
                    className={`br-tick${idx % 5 === 0 || idx === 19 ? ' br-tick--major' : ''}`}
                  />
                ))}
              </div>
              <div className="br-range-ends">
                <span>0.1</span>
                <span>1.0</span>
                <span>2.0</span>
              </div>
            </div>
            <p className="br-control-note">
              Linked for side-by-side comparison only (DPO β = b, cap c = b).
            </p>
          </div>

          <fieldset className="br-matrix">
            <legend className="br-mono-label">PAIR MATRIX (ID / OOD)</legend>
            <div className="br-matrix__row" role="group" aria-label="In-distribution supported pairs">
              <span className="br-matrix__stub">ID</span>
              <div className="br-matrix__keys">
                {SUPPORT_INDICES.map((idx) => {
                  const pairId = `id:${idx}`;
                  const label = idx > 0 ? `+${idx}` : String(idx);
                  const checked = selectedPair.id === pairId;
                  return (
                    <label
                      key={pairId}
                      className={`br-key${checked ? ' br-key--selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`br-pair-${uid}`}
                        value={pairId}
                        checked={checked}
                        aria-label={`ID pair i = ${label}`}
                        onChange={() => onSelectPair(pairId)}
                      />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="br-matrix__row" role="group" aria-label="Out-of-distribution pairs">
              <span className="br-matrix__stub">OOD</span>
              <div className="br-matrix__keys">
                {SUPPORT_INDICES.map((idx) => {
                  const pairId = `ood:${idx}`;
                  const label = idx > 0 ? `+${idx}` : String(idx);
                  const checked = selectedPair.id === pairId;
                  return (
                    <label
                      key={pairId}
                      className={`br-key${checked ? ' br-key--selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`br-pair-${uid}`}
                        value={pairId}
                        checked={checked}
                        aria-label={`OOD pair i = ${label}`}
                        onChange={() => onSelectPair(pairId)}
                      />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </fieldset>

          <div className="br-control-block br-control-block--reset-desktop">
            <button
              type="button"
              className="br-reset"
              onClick={onReset}
              aria-label="Reset instrument to β 1.0, OOD shift off, and pair OOD 0"
            >
              <span>
                <ResetDetentIcon className="br-icon" />
                Reset (1.0 / OFF / OOD 0)
              </span>
            </button>
          </div>

          <p className="br-provenance" role="note">
            {provenance}
          </p>
        </div>
      </aside>

      {/* Right columns: Twin dark meters + shared breakdown */}
      <div className="br-meters-col">
        <div className="br-meters">
          <figure className="br-meter-cell">
            <figcaption className="br-meter-head">
              <span className="br-meter-title">
                <OscilloscopeIcon className="br-icon" />
                DPO LOG-RATIO MARGIN z
              </span>
              <span className="br-mono-label">0 — 8 · ○ ID · ◇ OOD</span>
            </figcaption>
            <div ref={leftWellRef} className="br-well">
              {renderLogitSvg()}
            </div>
          </figure>

          <figure className="br-meter-cell">
            <figcaption className="br-meter-head">
              <span className="br-meter-title">
                <BoundaryClampIcon className="br-icon" />
                TOY Q_RAW · Q_SAFE · UTILITY
              </span>
              <span className="br-mono-label">−3 — 4 · □ RAW · ■ SAFE · × UTIL</span>
            </figcaption>
            <div ref={rightWellRef} className="br-well">
              {renderValueSvg()}
            </div>
          </figure>
        </div>

        {/* Selected pair readout bar */}
        <div className="br-readout-strip" aria-live="polite" aria-label="Selected pair live values">
          <div className="br-readout-item">
            <span className="br-mono-label">SELECTED PAIR</span>
            <output className="br-readout-val">{selectedPair.label}</output>
          </div>
          <div className="br-readout-item">
            <span className="br-mono-label">SUPPORT u</span>
            <output className="br-readout-val">{selectedPair.u.toFixed(1)}</output>
          </div>
          <div className="br-readout-item">
            <span className="br-mono-label">DPO MARGIN z</span>
            <output className="br-readout-val">{selectedPair.z.toFixed(3)}</output>
          </div>
          <div className="br-readout-item">
            <span className="br-mono-label">Q_RAW / Q_SAFE</span>
            <output className="br-readout-val">
              {selectedPair.qRaw.toFixed(2)} / {selectedPair.qSafe.toFixed(2)}
            </output>
          </div>
          <div
            className={`br-readout-item${
              isShiftedSelectedOod ? ' br-readout-item--divergence' : ''
            }`}
          >
            <span className="br-mono-label">GAMING GAP</span>
            <output className="br-readout-val">
              {selectedPair.gamingGap >= 0 ? '+' : ''}
              {selectedPair.gamingGap.toFixed(3)}
            </output>
          </div>
        </div>

        {/* Shared pair breakdown + engineering explanation */}
        <div className="br-breakdown">
          <div className="br-breakdown__table-pane">
            <div className="br-breakdown__head">
              <h2 className="br-breakdown__title">
                Pair decomposition · {selectedPair.bucketLabel} ({selectedPair.label})
              </h2>
              <span className="br-mono-label">DECIMAL-ALIGNED READOUT</span>
            </div>
            <table className="br-dec-table">
              <thead>
                <tr>
                  <th scope="col">Quantity</th>
                  <th scope="col">Expression</th>
                  <th scope="col" className="br-dec-table__num">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                {breakdownRows.map((row) => (
                  <tr key={row.id} data-metric={row.id}>
                    <th scope="row">{row.label}</th>
                    <td className="br-dec-table__expr">{row.expr}</td>
                    <td className="br-dec-table__num">
                      <DecimalCell
                        value={row.value}
                        digits={row.digits}
                        signed={row.signed}
                        emphasis={row.emphasis}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="br-breakdown__notes">
            <h3 className="br-notes__title">Why DPO margins and value clipping diverge</h3>
            <p>
              DPO optimizes log-probability ratios directly and has{' '}
              <strong>no learned Q surface</strong>. When support thins (
              <code>u</code> moves from 0.5 to 2.0), reference margin{' '}
              <code>m_ref</code> drops while policy margin <code>m_π</code>{' '}
              climbs, pushing scaled margin <code>z</code> higher even as
              independent utility falls.
            </p>
            <p>
              The toy value model <code>Q_safe = min(Q_raw, 1.1 − c·u)</code>{' '}
              illustrates why conservative offline value methods clamp
              low-support actions. It is a simplified teaching cap, not a full
              offline RL algorithm such as CQL or IQL. Raising <code>b</code>{' '}
              rescales fixed-policy DPO logits and tightens the support cap
              simultaneously without retraining.
            </p>

            <details className="br-alt-table">
              <summary>Textual data table (all 10 preference pairs)</summary>
              <div className="br-alt-table__scroll">
                <table className="br-mini-table">
                  <thead>
                    <tr>
                      <th scope="col">Pair</th>
                      <th scope="col">u</th>
                      <th scope="col">z</th>
                      <th scope="col">Loss</th>
                      <th scope="col">Q_raw</th>
                      <th scope="col">Q_safe</th>
                      <th scope="col">Util</th>
                      <th scope="col">Gap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.allPairs.map((p) => (
                      <tr
                        key={p.id}
                        className={p.id === selectedPair.id ? 'is-selected' : undefined}
                      >
                        <th scope="row">{p.label}</th>
                        <td>{p.u.toFixed(1)}</td>
                        <td>{p.z.toFixed(3)}</td>
                        <td>{p.dpoLoss.toFixed(4)}</td>
                        <td>{p.qRaw.toFixed(3)}</td>
                        <td>{p.qSafe.toFixed(3)}</td>
                        <td>{p.utility.toFixed(3)}</td>
                        <td>{p.gamingGap.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
