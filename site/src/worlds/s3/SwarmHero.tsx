import type {
  FormationMode,
  PointerMode,
  SwarmTriggerEvent,
} from './simulation/swarmTypes';
import { SwarmControls } from './SwarmControls';

interface SwarmHeroProps {
  agentCount: number;
  cohortSize: number;
  selectedCount: number;
  webglReady: boolean;
  heroCollapsed: boolean;
  selectedAgentId: number | null;
  formation: FormationMode;
  pointerMode: PointerMode;
  communicationEnabled: boolean;
  onFormationChange: (mode: FormationMode) => void;
  onPointerModeChange: (mode: PointerMode) => void;
  onCommunicationChange: (enabled: boolean) => void;
  onTrigger: (event: SwarmTriggerEvent) => void;
  onSelectAgent: (id: number) => void;
  onSelectCohort: () => void;
  onExploreClick: () => void;
}

const FALLBACK_NODES = [
  { id: 0, x: 580, y: 210, cohort: true },
  { id: 1, x: 740, y: 310, cohort: true },
  { id: 2, x: 640, y: 460, cohort: true },
  { id: 3, x: 830, y: 230, cohort: true },
  { id: 4, x: 510, y: 340, cohort: false },
  { id: 5, x: 700, y: 150, cohort: false },
  { id: 6, x: 880, y: 380, cohort: false },
  { id: 7, x: 560, y: 520, cohort: false },
  { id: 8, x: 780, y: 510, cohort: false },
  { id: 9, x: 920, y: 270, cohort: false },
  { id: 10, x: 470, y: 240, cohort: false },
  { id: 11, x: 660, y: 330, cohort: false },
];

export function SwarmHero({
  agentCount,
  cohortSize,
  selectedCount,
  webglReady,
  heroCollapsed,
  selectedAgentId,
  formation,
  pointerMode,
  communicationEnabled,
  onFormationChange,
  onPointerModeChange,
  onCommunicationChange,
  onTrigger,
  onSelectAgent,
  onSelectCohort,
  onExploreClick,
}: SwarmHeroProps) {
  return (
    <div className={`s3-hero${heroCollapsed ? ' s3-hero--collapsed' : ''}`}>
      {!webglReady && (
        <svg
          className="s3-hero__fallback-svg"
          viewBox="0 0 1000 640"
          role="img"
          aria-label="Illustrative static fallback projection of autonomous swarm agents"
        >
          <polygon
            points="220,40 780,40 940,180 940,460 780,600 220,600 60,460 60,180"
            fill="none"
            stroke="#1d3648"
            strokeWidth="1.5"
          />
          <g stroke="#39DEFF" strokeWidth="1.2" opacity="0.55">
            <line x1="580" y1="210" x2="740" y2="310" />
            <line x1="740" y1="310" x2="640" y2="460" />
            <line x1="740" y1="310" x2="830" y2="230" />
            <line x1="580" y1="210" x2="830" y2="230" />
          </g>
          {FALLBACK_NODES.map((node) => {
            const isSel = selectedAgentId === node.id;
            const displayId = String(node.id + 1).padStart(3, '0');
            return (
              <g
                key={node.id}
                className="s3-hero__fallback-node"
                role="button"
                tabIndex={0}
                aria-label={`Select illustrative fallback agent ${displayId}`}
                onClick={() => onSelectAgent(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAgent(node.id);
                  }
                }}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSel ? 13 : node.cohort ? 8 : 5}
                  fill={node.cohort ? '#39DEFF' : '#218BFF'}
                  opacity={isSel ? 1 : node.cohort ? 0.9 : 0.55}
                />
                {isSel && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="18"
                    fill="none"
                    stroke="#EDF5FA"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                )}
              </g>
            );
          })}
        </svg>
      )}

      <div className="s3-hero__scrim" aria-hidden="true" />

      <div className="s3-hero__content">
        <div
          className={`s3-hero__identity${
            heroCollapsed ? ' s3-hero__identity--hidden' : ''
          }`}
          aria-hidden={heroCollapsed}
        >
          <div className="s3-badge s3-badge--sim">
            Illustrative Interactive Simulation
          </div>

          <h1 className="s3-hero__mark">s³</h1>
          <p className="s3-hero__title">Simple Scaling of Swarms</p>
          <p className="s3-hero__subtitle">via Cooperative Multi-Agent RL</p>
          <p className="s3-hero__question">
            How do independent agents learn to think together?
          </p>
        </div>

        <SwarmControls
          agentCount={agentCount}
          cohortSize={cohortSize}
          selectedCount={selectedCount}
          webglReady={webglReady}
          formation={formation}
          pointerMode={pointerMode}
          communicationEnabled={communicationEnabled}
          onFormationChange={onFormationChange}
          onPointerModeChange={onPointerModeChange}
          onCommunicationChange={onCommunicationChange}
          onTrigger={onTrigger}
          onSelectCohort={onSelectCohort}
          onInspectNext={() =>
            onSelectAgent(
              selectedAgentId === null ? 0 : (selectedAgentId + 1) % agentCount
            )
          }
        />
      </div>

      <div className="s3-hero__footer">
        <button
          type="button"
          className="s3-hero__scroll-cue"
          onClick={onExploreClick}
        >
          <span aria-hidden="true">↓</span>
          <span>Explore the research</span>
        </button>
        <div className="s3-hero__telemetry s3-mono">
          {pointerMode === 'select' ? (
            <>
              <span className="s3-cyan">MARQUEE SELECT ACTIVE</span>
              <button
                type="button"
                className="s3-control s3-control--xs"
                onClick={() => onPointerModeChange('inspect')}
              >
                Exit Selection
              </button>
            </>
          ) : (
            <>
              <span>SHIFT+DRAG TO MULTI-SELECT</span>
              <span aria-hidden="true">/</span>
              <span>CLICK ANY DRONE TO INSPECT</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
