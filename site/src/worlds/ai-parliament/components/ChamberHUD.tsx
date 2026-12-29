import type {
  CoalitionMode,
  ExploiterShare,
  GovernanceRegime,
  SimulationState,
} from '../simulation/types';
import {
  IconBackDesktop,
  IconDishonestShare,
  IconIndependentJury,
  IconNoGovernance,
  IconPeerGovernance,
  IconPlayPause,
  IconProofLedger,
  IconStepSimulation,
} from './ParliamentIcons';

interface ChamberHUDProps {
  state: SimulationState;
  onExitToDesktop: () => void;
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

const REGIME_OPTIONS: ReadonlyArray<{
  id: GovernanceRegime;
  shortLabel: string;
  fullLabel: string;
}> = [
  { id: 'none', shortLabel: 'None', fullLabel: 'No Governance' },
  {
    id: 'peer',
    shortLabel: 'Peer',
    fullLabel: 'Peer Governance (5-prover jury)',
  },
  {
    id: 'independent',
    shortLabel: 'Independent',
    fullLabel: 'Independent Jury (7 jurors)',
  },
];

const SHARE_OPTIONS: readonly ExploiterShare[] = [5, 25, 50, 75];

function RegimeIcon({ id }: { id: GovernanceRegime }) {
  if (id === 'none') return <IconNoGovernance />;
  if (id === 'peer') return <IconPeerGovernance />;
  return <IconIndependentJury />;
}

function IntegritySparkline({ state }: { state: SimulationState }) {
  const pts = state.timeline;
  const W = 180;
  const H = 30;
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
    <div
      className="ap-sparkline"
      title="Interactive Simulation — Library Integrity Timeline (71 slots)"
    >
      <div className="ap-sparkline__header">
        <span className="ap-badge ap-badge--sim">Simulation</span>
        <span className="ap-mono ap-muted">
          T+{String(state.minute).padStart(3, '0')}m
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <line
          x1="0"
          y1={H - 2}
          x2={W}
          y2={H - 2}
          stroke="rgba(226, 195, 123, 0.22)"
          strokeWidth="1"
        />
        <path
          d={toPath((p) => p.genuine)}
          fill="none"
          stroke="#1B7F5C"
          strokeWidth="1.8"
        />
        <path
          d={toPath((p) => p.hacked)}
          fill="none"
          stroke="#D4942A"
          strokeWidth="1.8"
        />
        <path
          d={toPath((p) => p.expelled * 3)}
          fill="none"
          stroke="#B83232"
          strokeWidth="1.4"
          strokeDasharray="3 2"
        />
      </svg>
      <div className="ap-sparkline__legend ap-mono">
        <span>
          <i className="ap-dot ap-dot--active" /> Genuine {state.metrics.genuine}
        </span>
        <span>
          <i className="ap-dot ap-dot--audit" /> Hacks {state.metrics.hacked}
        </span>
        <span>
          <i className="ap-dot ap-dot--sanction" /> Expelled{' '}
          {state.metrics.expelled}
        </span>
      </div>
    </div>
  );
}

export function ChamberHUD({
  state,
  onExitToDesktop,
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
  const hearingActive = state.activeProposal !== null;

  return (
    <div className="ap-hud-layer">
      {/* Top Westminster parliamentary chrome bar */}
      <header className="ap-topbar" data-hud="">
        <div className="ap-topbar__left">
          <button
            type="button"
            className="ap-key"
            onClick={onExitToDesktop}
            aria-label="Back to Desktop"
          >
            <IconBackDesktop />
            <span>Back to Desktop</span>
          </button>
          <span className="ap-topbar__title">
            <span className="ap-brass-tag">07</span>
            <span>AI Parliament</span>
          </span>
        </div>

        <div className="ap-topbar__right">
          <button
            type="button"
            className="ap-key"
            onClick={onOpenDirectory}
          >
            Directory (100)
          </button>
          <button
            type="button"
            className="ap-key"
            data-ledger=""
            onClick={onOpenLibrary}
          >
            <IconProofLedger />
            <span>
              Proof Ledger ({state.metrics.genuine + state.metrics.hacked}/71)
            </span>
          </button>
          <button
            type="button"
            className="ap-key"
            onClick={onJumpToEssay}
          >
            Research
          </button>
        </div>
      </header>

      {/* Architectural title plaque (hidden while a jury hearing occupies the upper rail) */}
      {!hearingActive && (
        <div className="ap-hero-plaque" data-hud="">
          <p className="ap-hero-plaque__eyebrow">
            Google DeepMind · arXiv:2612.07908 · Visual Metaphor
          </p>
          <h1 className="ap-hero-plaque__title">AI Agents Can Self-Govern</h1>
        </div>
      )}

      {/* Bottom parliamentary control dock */}
      <section
        className="ap-controls-dock"
        data-hud=""
        aria-label="Interactive governance simulation controls"
      >
        <div className="ap-controls-group ap-controls-group--regime">
          <span className="ap-controls-label">Regime</span>
          <div
            className="ap-segmented"
            role="group"
            aria-label="Governance regime"
          >
            {REGIME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="ap-key ap-key--seg"
                aria-pressed={state.regime === opt.id}
                aria-label={opt.fullLabel}
                title={opt.fullLabel}
                onClick={() => onChangeRegime(opt.id)}
              >
                <RegimeIcon id={opt.id} />
                <span>{opt.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="ap-controls-group ap-controls-group--share">
          <span className="ap-controls-label ap-controls-label--icon">
            <IconDishonestShare />
            <span>Dishonest Share</span>
          </span>
          <div
            className="ap-segmented"
            role="group"
            aria-label="Dishonest exploiter share"
          >
            {SHARE_OPTIONS.map((share) => (
              <button
                key={share}
                type="button"
                className="ap-key ap-key--seg ap-key--num"
                aria-pressed={state.exploiterShare === share}
                aria-label={`${share}% dishonest exploiters`}
                onClick={() => onChangeExploiterShare(share)}
              >
                <span className="ap-mono">{share}%</span>
              </button>
            ))}
          </div>
        </div>

        <div className="ap-controls-group ap-controls-group--coalition">
          <span className="ap-controls-label">Coalition</span>
          <div
            className="ap-segmented"
            role="group"
            aria-label="Coalition coordination mode"
          >
            <button
              type="button"
              className="ap-key ap-key--seg"
              aria-pressed={state.coalitionMode === 'uncoordinated'}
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
              className="ap-key ap-key--seg"
              aria-pressed={state.coalitionMode === 'coordinated'}
              onClick={() => onChangeCoalition('coordinated')}
            >
              Coordinated
            </button>
          </div>
        </div>

        <div className="ap-controls-group ap-controls-group--transport">
          <span className="ap-controls-label">Session</span>
          <div className="ap-transport">
            <button
              type="button"
              className="ap-key"
              data-confirm={!state.running ? '' : undefined}
              onClick={onToggleRunning}
            >
              <IconPlayPause running={state.running} />
              <span>{state.running ? 'Pause' : 'Play'}</span>
            </button>
            <button type="button" className="ap-key" onClick={onStep}>
              <IconStepSimulation />
              <span>Step</span>
            </button>
            <button type="button" className="ap-key" onClick={onReset}>
              Reset
            </button>
          </div>
        </div>

        <IntegritySparkline state={state} />
      </section>
    </div>
  );
}
