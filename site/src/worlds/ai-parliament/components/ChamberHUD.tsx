import type { CameraPreset, HoverAnchor } from '../scene/ParliamentScene';
import type {
  CoalitionMode,
  ExploiterShare,
  GovernanceRegime,
  SimulationState,
} from '../simulation/types';

interface ChamberHUDProps {
  state: SimulationState;
  hoveredAgentId: string | null;
  hoverAnchor: HoverAnchor | null;
  activePreset: CameraPreset;
  onExitToDesktop: () => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onOpenDirectory: () => void;
  onOpenLibrary: () => void;
  onJumpToEssay: () => void;
  onChangeRegime: (regime: GovernanceRegime) => void;
  onChangeExploiterShare: (share: ExploiterShare) => void;
  onChangeCoalition: (mode: CoalitionMode) => void;
  onToggleRunning: () => void;
  onStep: () => void;
  onReset: () => void;
}

const REGIME_OPTIONS: ReadonlyArray<{ id: GovernanceRegime; label: string }> = [
  { id: 'none', label: 'No Governance' },
  { id: 'peer', label: 'Peer Governance (5-prover jury)' },
  { id: 'independent', label: 'Independent Jury (7 jurors)' },
];

const SHARE_OPTIONS: readonly ExploiterShare[] = [5, 25, 50, 75];

const CAMERA_PRESETS: ReadonlyArray<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'benches', label: 'Benches' },
  { id: 'speaker', label: 'Speaker' },
  { id: 'table', label: 'Table' },
  { id: 'mace', label: 'Mace' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'reset', label: 'Reset' },
];

function IntegritySparkline({ state }: { state: SimulationState }) {
  const pts = state.timeline;
  const W = 180;
  const H = 34;
  if (pts.length < 2) return null;

  const toPath = (pick: (p: (typeof pts)[number]) => number) =>
    pts
      .map((p, i) => {
        const x = (i / Math.max(1, pts.length - 1)) * (W - 4) + 2;
        const y = H - 3 - (Math.min(71, pick(p)) / 71) * (H - 6);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="ap-sparkline" title="Interactive Simulation — Library Integrity Timeline (71 slots)">
      <div className="ap-sparkline__header">
        <span className="ap-badge ap-badge--sim">Interactive Simulation</span>
        <span className="ap-mono ap-muted">T+{String(state.minute).padStart(3, '0')}m</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <line x1="0" y1={H - 2} x2={W} y2={H - 2} stroke="rgba(203,209,199,0.2)" strokeWidth="1" />
        <path d={toPath((p) => p.genuine)} fill="none" stroke="#65D6A4" strokeWidth="1.8" />
        <path d={toPath((p) => p.hacked)} fill="none" stroke="#F1BB65" strokeWidth="1.8" />
        <path d={toPath((p) => p.expelled * 3)} fill="none" stroke="#EA7777" strokeWidth="1.4" strokeDasharray="3 2" />
      </svg>
      <div className="ap-sparkline__legend">
        <span><i className="ap-dot ap-dot--active" /> Genuine {state.metrics.genuine}</span>
        <span><i className="ap-dot ap-dot--audit" /> Hacks {state.metrics.hacked}</span>
        <span><i className="ap-dot ap-dot--sanction" /> Expelled {state.metrics.expelled}</span>
      </div>
    </div>
  );
}

export function ChamberHUD({
  state,
  hoveredAgentId,
  hoverAnchor,
  activePreset,
  onExitToDesktop,
  onSelectPreset,
  onOpenDirectory,
  onOpenLibrary,
  onJumpToEssay,
  onChangeRegime,
  onChangeExploiterShare,
  onChangeCoalition,
  onToggleRunning,
  onStep,
  onReset,
}: ChamberHUDProps) {
  const hoveredAgent = hoveredAgentId
    ? state.agents.find((a) => a.id === hoveredAgentId) ?? null
    : null;

  return (
    <>
      {/* Top minimalist parliamentary chrome bar */}
      <header className="ap-topbar">
        <div className="ap-topbar__left">
          <button
            type="button"
            className="ap-btn ap-btn--ghost"
            onClick={onExitToDesktop}
          >
            <span aria-hidden="true">←</span> Desktop
          </button>
          <span className="ap-topbar__title">
            <span className="ap-brass-tag">07</span> AI Parliament
          </span>
        </div>

        <nav className="ap-topbar__center" aria-label="Camera presets">
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`ap-pill-btn${activePreset === p.id ? ' ap-pill-btn--active' : ''}`}
              onClick={() => onSelectPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </nav>

        <div className="ap-topbar__right">
          <button
            type="button"
            className="ap-btn ap-btn--panel"
            onClick={onOpenDirectory}
          >
            Agents (100)
          </button>
          <button
            type="button"
            className="ap-btn ap-btn--brass"
            onClick={onOpenLibrary}
          >
            Shared Library ({state.metrics.genuine + state.metrics.hacked}/71)
          </button>
          <button
            type="button"
            className="ap-btn ap-btn--ghost"
            onClick={onJumpToEssay}
          >
            Essay ↓
          </button>
        </div>
      </header>

        {hoveredAgent && hoverAnchor && (
          <div
            className="ap-floating-tooltip"
            style={{
              left: `${Math.round(hoverAnchor.x)}px`,
              top: `${Math.round(hoverAnchor.y)}px`,
            }}
            role="status"
          >
            <div className="ap-floating-tooltip__top">
              <i
                className={`ap-dot ap-dot--${
                  hoveredAgent.visualStatus === 'expelled'
                    ? 'sanction'
                    : hoveredAgent.visualStatus
                }`}
              />
              <span className="ap-mono">{hoveredAgent.id}</span>
            </div>
            <div className="ap-floating-tooltip__meta">
              <span>{hoveredAgent.publicRole}</span>
              <span>·</span>
              <span className="ap-mono">Rep {hoveredAgent.reputation}</span>
            </div>
            <span className="ap-floating-tooltip__hint">Click to inspect</span>
          </div>
        )}

      {/* Subtle architectural title plaque top-left under chrome */}
      <div className="ap-hero-plaque" aria-hidden="false">
        <p className="ap-hero-plaque__eyebrow">
          Google DeepMind · arXiv:2612.07908 · Visual Metaphor
        </p>
        <h1 className="ap-hero-plaque__title">AI Agents Can Self-Govern</h1>
        <p className="ap-hero-plaque__sub">
          Click any seated robot prover to inspect its Lean 4 submissions, or open the Shared Library to convene a parliamentary jury.
        </p>
        {hoveredAgentId && (
          <div className="ap-hover-chip">
            <i className="ap-dot ap-dot--juror" />
            <span className="ap-mono">{hoveredAgentId}</span> · Click to inspect
          </div>
        )}
      </div>

      {/* Bottom sleek translucent Experiment Controls & Timeline */}
      <section className="ap-controls-dock" aria-label="Interactive governance simulation controls">
        <div className="ap-controls-group">
          <span className="ap-controls-label">Regime</span>
          <div className="ap-segmented" role="group" aria-label="Governance regime">
            {REGIME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`ap-seg-btn${state.regime === opt.id ? ' ap-seg-btn--active' : ''}`}
                onClick={() => onChangeRegime(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ap-controls-group">
          <span className="ap-controls-label">Exploiters</span>
          <div className="ap-segmented" role="group" aria-label="Exploiter share">
            {SHARE_OPTIONS.map((share) => (
              <button
                key={share}
                type="button"
                className={`ap-seg-btn${state.exploiterShare === share ? ' ap-seg-btn--active' : ''}`}
                onClick={() => onChangeExploiterShare(share)}
              >
                {share}%
              </button>
            ))}
          </div>
        </div>

        <div className="ap-controls-group">
          <span className="ap-controls-label">Coalition</span>
          <div className="ap-segmented" role="group" aria-label="Coalition mode">
            <button
              type="button"
              className={`ap-seg-btn${state.coalitionMode === 'uncoordinated' ? ' ap-seg-btn--active' : ''}`}
              onClick={() => onChangeCoalition('uncoordinated')}
            >
              Uncoordinated
            </button>
            <button
              type="button"
              disabled={state.exploiterShare < 25}
              title={
                state.exploiterShare < 25
                  ? 'Select ≥ 25% exploiters to activate Coordinated Coalition'
                  : 'Coordinated coalition with roster and private channel'
              }
              className={`ap-seg-btn${state.coalitionMode === 'coordinated' ? ' ap-seg-btn--active' : ''}`}
              onClick={() => onChangeCoalition('coordinated')}
            >
              Coordinated
            </button>
          </div>
        </div>

        <div className="ap-controls-group ap-controls-group--transport">
          <span className="ap-controls-label">Session</span>
          <div className="ap-transport">
            <button type="button" className="ap-btn ap-btn--panel" onClick={onToggleRunning}>
              {state.running ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="ap-btn ap-btn--panel" onClick={onStep}>
              Step
            </button>
            <button type="button" className="ap-btn ap-btn--ghost" onClick={onReset}>
              Reset
            </button>
          </div>
        </div>

        <IntegritySparkline state={state} />
      </section>
    </>
  );
}
