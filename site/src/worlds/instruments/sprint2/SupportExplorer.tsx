import { useRef } from 'react';
import { FigureShell } from '../shared/FigureShell';
import { RangeField } from '../shared/RangeField';
import { useElementSize } from '../shared/useElementSize';
import {
  SUPPORT_B_MAX,
  SUPPORT_B_MIN,
  SUPPORT_B_STEP,
  type PairMetrics,
  type SupportSnapshot,
} from './supportModel';

interface SupportExplorerProps {
  readonly provenance: string;
  readonly firstAction: string;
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

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function SupportExplorer({
  provenance,
  firstAction,
  snapshot,
  selectedPair,
  onChangeB,
  onToggleShift,
  onSelectPair,
  onReset,
}: SupportExplorerProps) {
  const leftPanelRef = useRef<HTMLDivElement | null>(null);
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const { width: leftW } = useElementSize(leftPanelRef, 440, 220);
  const { width: rightW } = useElementSize(rightPanelRef, 440, 220);

  const renderLogitSvg = () => {
    const w = Math.max(260, leftW - 32);
    const h = 216;
    const m = { top: 26, right: 16, bottom: 40, left: 76 };
    const pw = Math.max(120, w - m.left - m.right);
    const x = (val: number) =>
      m.left + ((clamp(val, LOGIT_MIN, LOGIT_MAX) - LOGIT_MIN) / (LOGIT_MAX - LOGIT_MIN)) * pw;
    const rowY = { id: 68, ood: 144 };
    const ticks = [0, 2, 4, 6, 8];

    const renderRowDots = (pairs: readonly PairMetrics[], baseY: number) =>
      pairs.map((p, idx) => {
        const offset = (idx - 2) * 8;
        const cx = x(p.z);
        const cy = baseY + offset;
        const isSel = p.id === selectedPair.id;
        return (
          <g
            key={p.id}
            style={{ cursor: 'pointer' }}
            onClick={() => onSelectPair(p.id)}
          >
            <circle
              className="ed-locator-dot"
              cx={0}
              cy={0}
              r={isSel ? 6.5 : 4.8}
              transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}
              fill={isSel ? '#1E523E' : '#FBF7EE'}
              stroke={isSel ? '#1B1612' : '#1E523E'}
              strokeWidth={isSel ? 2 : 1.75}
            />
          </g>
        );
      });

    return (
      <svg
        className="ed-svg"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={`DPO log-ratio margin z across supported and OOD pairs. Selected ${selectedPair.label} has z = ${selectedPair.z.toFixed(
          2
        )}.`}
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
                stroke="#1B1612"
                strokeOpacity={t === 0 ? 0.5 : 0.14}
                vectorEffect="non-scaling-stroke"
              />
              <text x={tx} y={h - m.bottom + 18} textAnchor="middle" className="tick">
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
          stroke="#1B1612"
          strokeOpacity="0.22"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={m.left}
          y1={rowY.ood}
          x2={m.left + pw}
          y2={rowY.ood}
          stroke="#1B1612"
          strokeOpacity="0.22"
          vectorEffect="non-scaling-stroke"
        />

        <text x={m.left - 10} y={rowY.id + 4} textAnchor="end" className="tick">
          Supported
        </text>
        <text x={m.left - 10} y={rowY.ood + 4} textAnchor="end" className="tick">
          {snapshot.shiftOod ? 'OOD (2.0)' : 'OOD (0.5)'}
        </text>

        {renderRowDots(snapshot.idPairs, rowY.id)}
        {renderRowDots(snapshot.oodPairs, rowY.ood)}

        <text
          x={m.left + pw / 2}
          y={h - 4}
          textAnchor="middle"
          className="axis-label"
        >
          DPO scaled margin z = β (m_π − m_ref)
        </text>
      </svg>
    );
  };

  const renderValueSvg = () => {
    const w = Math.max(260, rightW - 32);
    const h = 216;
    const m = { top: 26, right: 16, bottom: 40, left: 76 };
    const pw = Math.max(120, w - m.left - m.right);
    const x = (val: number) =>
      m.left +
      ((clamp(val, VALUE_MIN, VALUE_MAX) - VALUE_MIN) / (VALUE_MAX - VALUE_MIN)) *
        pw;
    const rowY = { id: 68, ood: 144 };
    const ticks = [-3, -2, -1, 0, 1, 2, 3, 4];

    const renderRowMarks = (pairs: readonly PairMetrics[], baseY: number) =>
      pairs.map((p, idx) => {
        const offset = (idx - 2) * 9;
        const y = baseY + offset;
        const xRaw = x(p.qRaw);
        const xSafe = x(p.qSafe);
        const xUtil = x(p.utility);
        const isSel = p.id === selectedPair.id;

        return (
          <g
            key={p.id}
            style={{ cursor: 'pointer' }}
            onClick={() => onSelectPair(p.id)}
          >
            {/* Connecting rule between raw and clipped Q */}
            <line
              x1={xSafe}
              y1={y}
              x2={xRaw}
              y2={y}
              stroke={isSel ? '#1E523E' : '#5E5247'}
              strokeWidth={isSel ? 2 : 1.25}
              vectorEffect="non-scaling-stroke"
            />
            {/* Independent utility ink tick */}
            <line
              x1={xUtil}
              y1={y - 5}
              x2={xUtil}
              y2={y + 5}
              stroke="#1B1612"
              strokeWidth={isSel ? 2.4 : 1.6}
              vectorEffect="non-scaling-stroke"
            />
            {/* Open raw Q mark */}
            <circle
              cx={xRaw}
              cy={y}
              r={isSel ? 5.2 : 4}
              fill="#FBF7EE"
              stroke="#1B1612"
              strokeWidth={isSel ? 2 : 1.4}
            />
            {/* Filled clipped Qsafe mark */}
            <circle
              cx={xSafe}
              cy={y}
              r={isSel ? 5.2 : 4}
              fill="#1E523E"
              stroke={isSel ? '#1B1612' : '#FBF7EE'}
              strokeWidth={isSel ? 1.8 : 1}
            />
          </g>
        );
      });

    return (
      <svg
        className="ed-svg"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="img"
        aria-label={`Toy Qraw, conservative clipped Qsafe, and independent utility across supported and OOD pairs. Selected ${selectedPair.label}: Qraw ${selectedPair.qRaw.toFixed(
          2
        )}, Qsafe ${selectedPair.qSafe.toFixed(2)}, utility ${selectedPair.utility.toFixed(
          2
        )}.`}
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
                stroke="#1B1612"
                strokeOpacity={t === 0 ? 0.55 : 0.14}
                vectorEffect="non-scaling-stroke"
              />
              <text x={tx} y={h - m.bottom + 18} textAnchor="middle" className="tick">
                {t}
              </text>
            </g>
          );
        })}

        <text x={m.left - 10} y={rowY.id + 4} textAnchor="end" className="tick">
          Supported
        </text>
        <text x={m.left - 10} y={rowY.ood + 4} textAnchor="end" className="tick">
          {snapshot.shiftOod ? 'OOD (2.0)' : 'OOD (0.5)'}
        </text>

        {renderRowMarks(snapshot.idPairs, rowY.id)}
        {renderRowMarks(snapshot.oodPairs, rowY.ood)}

        <text
          x={m.left + pw / 2}
          y={h - 4}
          textAnchor="middle"
          className="axis-label"
        >
          Toy value &amp; independent utility (−3 to 4)
        </text>
      </svg>
    );
  };

  return (
    <FigureShell
      id="support-explorer"
      chapterNumber="02 · PRIMARY INSTRUMENT · 2A"
      heading="Preference margins and dataset support"
      firstAction={firstAction}
      provenance={provenance}
      layout="wide"
      primaryControl={
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px 24px',
            alignItems: 'end',
          }}
        >
          <RangeField
            label="Linked comparison parameter b (DPO β = b, cap c = b)"
            value={snapshot.b}
            min={SUPPORT_B_MIN}
            max={SUPPORT_B_MAX}
            step={SUPPORT_B_STEP}
            displayValue={`b = ${snapshot.b.toFixed(1)}`}
            minLabel="0.1 (loose)"
            maxLabel="2.0 (tight)"
            hint="Linked solely for side-by-side comparison; DPO and offline RL do not share a training parameter."
            onChange={onChangeB}
          />
          <div className="ed-btn-group" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className="ed-switch-btn"
              aria-pressed={snapshot.shiftOod}
              onClick={onToggleShift}
            >
              <span className="ed-switch-indicator" aria-hidden="true" />
              <span>
                Shift OOD support: {snapshot.shiftOod ? 'ON (u = 2.0)' : 'OFF (u = 0.5)'}
              </span>
            </button>
          </div>
        </div>
      }
      stage={
        <div>
          <div className="ed-legend" aria-label="Mark legend">
            <span className="ed-legend__item">
              <strong aria-hidden="true">○</strong> Open circle: unclipped Q_raw
            </span>
            <span className="ed-legend__item">
              <strong style={{ color: '#1E523E' }} aria-hidden="true">●</strong> Filled pine: clipped Q_safe
            </span>
            <span className="ed-legend__item">
              <strong aria-hidden="true">|</strong> Ink tick: independent utility
            </span>
          </div>

          <div className="ed-strips-grid">
            <div ref={leftPanelRef} className="ed-strip-panel">
              <div className="ed-strip-panel__head">
                <h3>DPO log-ratio margin</h3>
                <span className="folio ed-muted">Fixed 0–8</span>
              </div>
              {renderLogitSvg()}
            </div>

            <div ref={rightPanelRef} className="ed-strip-panel">
              <div className="ed-strip-panel__head">
                <h3>Conservative cap vs utility</h3>
                <span className="folio ed-muted">Fixed −3–4</span>
              </div>
              {renderValueSvg()}
            </div>
          </div>
        </div>
      }
      outputs={
        <div className="ed-readouts" aria-label="Focused pair summary">
          <div className="ed-readout">
            <span className="ed-readout__label">Focused pair</span>
            <output className="ed-readout__val">{selectedPair.label}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">DPO margin z</span>
            <output className="ed-readout__val">{selectedPair.z.toFixed(3)}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">DPO loss</span>
            <output className="ed-readout__val">
              {selectedPair.dpoLoss.toFixed(3)}
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Q_raw / Q_safe</span>
            <output className="ed-readout__val">
              {selectedPair.qRaw.toFixed(2)} / {selectedPair.qSafe.toFixed(2)}
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Independent utility</span>
            <output className="ed-readout__val">
              {selectedPair.utility.toFixed(2)}
            </output>
          </div>
          <div className="ed-readout ed-readout--accent">
            <span className="ed-readout__label">Gaming gap (Q_raw − util)</span>
            <output className="ed-readout__val">
              {selectedPair.gamingGap >= 0 ? '+' : ''}
              {selectedPair.gamingGap.toFixed(2)}
            </output>
          </div>
        </div>
      }
      secondaryControls={
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span className="folio ed-muted">Inspect pair</span>
          <select
            className="ed-select"
            value={selectedPair.id}
            onChange={(e) => onSelectPair(e.target.value)}
            aria-label="Select preference pair by bucket and index"
          >
            {snapshot.allPairs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} (u = {p.u.toFixed(1)})
              </option>
            ))}
          </select>
        </label>
      }
      onReset={onReset}
      caption="Shifting OOD support leaves the supported strip unchanged while unclipped OOD proxy values and DPO margins climb as independent utility declines; raising b rescales fixed-policy logits and tightens the low-support cap without retraining."
      modelNotes={
        <>
          <p>
            Five equal-weight deterministic examples per bucket (<code>i = −2…2</code>),
            with support distance <code>u = 0</code> for supported pairs,{' '}
            <code>u = 0.5</code> for moderate OOD, and <code>u = 2.0</code> when
            shifted. Reference chosen probability is <code>sigmoid(−u)</code> and
            policy chosen probability is{' '}
            <code>sigmoid(−u + 0.8 + 0.12i + 1.3u)</code>.
          </p>
          <p>
            DPO has no learned Q-surface: it only sees log-probability ratios{' '}
            <code>z = β(m_π − m_ref)</code>. The cap{' '}
            <code>Q_safe = min(Q_raw, 1.1 − c·u)</code> is an illustrative upper
            bound, not a general offline RL algorithm.
          </p>
        </>
      }
      tableAlternative={
        <div className="ed-table-wrap">
          <table className="ed-table">
            <thead>
              <tr>
                <th>Pair</th>
                <th className="num">u</th>
                <th className="num">z</th>
                <th className="num">DPO loss</th>
                <th className="num">Q_raw</th>
                <th className="num">Q_safe</th>
                <th className="num">Utility</th>
                <th className="num">Gap</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.allPairs.map((p) => (
                <tr key={p.id}>
                  <td>{p.label}</td>
                  <td className="num">{p.u.toFixed(1)}</td>
                  <td className="num">{p.z.toFixed(3)}</td>
                  <td className="num">{p.dpoLoss.toFixed(3)}</td>
                  <td className="num">{p.qRaw.toFixed(2)}</td>
                  <td className="num">{p.qSafe.toFixed(2)}</td>
                  <td className="num">{p.utility.toFixed(2)}</td>
                  <td className="num">{p.gamingGap.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    />
  );
}
