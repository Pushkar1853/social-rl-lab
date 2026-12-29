import type {
  FormationMode,
  PointerMode,
  SwarmTriggerEvent,
} from './simulation/swarmTypes';

interface SwarmControlsProps {
  agentCount: number;
  cohortSize: number;
  selectedCount: number;
  webglReady: boolean;
  formation: FormationMode;
  pointerMode: PointerMode;
  communicationEnabled: boolean;
  onFormationChange: (mode: FormationMode) => void;
  onPointerModeChange: (mode: PointerMode) => void;
  onCommunicationChange: (enabled: boolean) => void;
  onTrigger: (event: SwarmTriggerEvent) => void;
  onSelectCohort: () => void;
  onInspectNext: () => void;
}

const FORMATIONS: ReadonlyArray<{ id: FormationMode; label: string }> = [
  { id: 'free', label: 'Free' },
  { id: 'ring', label: 'Ring' },
  { id: 'sphere', label: 'Sphere' },
  { id: 'grid', label: 'Grid' },
];

const POINTER_MODES: ReadonlyArray<{
  id: PointerMode;
  label: string;
  hint: string;
}> = [
  { id: 'inspect', label: 'Inspect', hint: 'Click agent · Shift+drag marquee' },
  { id: 'attract', label: 'Attract', hint: 'Cursor gravity well' },
  { id: 'repel', label: 'Repel', hint: 'Cursor repulsion field' },
  { id: 'select', label: 'Select', hint: 'Drag box to multi-select' },
];

export function SwarmControls({
  agentCount,
  cohortSize,
  selectedCount,
  webglReady,
  formation,
  pointerMode,
  communicationEnabled,
  onFormationChange,
  onPointerModeChange,
  onCommunicationChange,
  onTrigger,
  onSelectCohort,
  onInspectNext,
}: SwarmControlsProps) {
  const formationScope =
    selectedCount > 0 ? `${selectedCount} selected` : `N=${cohortSize} cohort`;

  return (
    <div
      className="s3-control-deck"
      role="region"
      aria-label="Battle Room swarm controls"
    >
      <div className="s3-control-deck__head">
        <span className="s3-control-deck__title">SWARM CONTROL</span>
        <span className="s3-control-deck__scope s3-mono">
          {formation !== 'free' ? `TARGET: ${formationScope}` : 'SIMULATION'}
        </span>
      </div>

      <div className="s3-control-deck__rows">
        <div className="s3-control-row">
          <span className="s3-control-row__label">FORMATION</span>
          <div
            className="s3-control-group"
            role="group"
            aria-label="Swarm formation"
          >
            {FORMATIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="s3-control"
                aria-pressed={formation === f.id}
                disabled={!webglReady}
                onClick={() => onFormationChange(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="s3-control-row">
          <span className="s3-control-row__label">TRIGGER</span>
          <div
            className="s3-control-group"
            role="group"
            aria-label="Swarm trigger events"
          >
            <button
              type="button"
              className="s3-control s3-control--primary"
              disabled={!webglReady || !communicationEnabled}
              title={
                communicationEnabled
                  ? 'Emit a coordinated optical broadcast wave'
                  : 'Enable Battle Room communication to broadcast'
              }
              onClick={() => onTrigger('broadcast')}
            >
              Broadcast
            </button>
            <button
              type="button"
              className="s3-control"
              disabled={!webglReady}
              title={
                communicationEnabled
                  ? 'Synchronize cohort alignment and peer messages'
                  : 'Synchronize local movement only (communication off)'
              }
              onClick={() => onTrigger('coordinate')}
            >
              {communicationEnabled ? 'Coordinate' : 'Align (Local)'}
            </button>
            <button
              type="button"
              className="s3-control"
              disabled={!webglReady}
              onClick={() => onTrigger('scatter')}
            >
              Scatter
            </button>
          </div>
        </div>

        <div className="s3-control-row">
          <span className="s3-control-row__label">POINTER</span>
          <div
            className="s3-control-group"
            role="group"
            aria-label="Canvas pointer mode"
          >
            {POINTER_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className="s3-control"
                aria-pressed={pointerMode === m.id}
                disabled={!webglReady}
                title={m.hint}
                onClick={() => onPointerModeChange(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="s3-control-row s3-control-row--split">
          <span className="s3-control-row__label">COMMS</span>
          <div className="s3-control-group">
            <button
              type="button"
              role="switch"
              aria-checked={communicationEnabled}
              aria-label="Battle Room communication"
              className="s3-control s3-control--switch"
              disabled={!webglReady}
              onClick={() => onCommunicationChange(!communicationEnabled)}
            >
              <span
                className={`s3-status-dot${
                  communicationEnabled ? ' s3-status-dot--on' : ''
                }`}
                aria-hidden="true"
              />
              <span>{communicationEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              className="s3-control"
              disabled={!webglReady}
              onClick={onSelectCohort}
              title="Select all agents in the active cohort"
            >
              Select Cohort
            </button>
            <button
              type="button"
              className="s3-control"
              onClick={onInspectNext}
            >
              {selectedCount === 0 ? 'Inspect' : 'Next'}
            </button>
          </div>
        </div>
      </div>

      <div className="s3-control-deck__foot s3-mono">
        <span>{agentCount} AGENTS</span>
        <span aria-hidden="true">·</span>
        <span>N = {cohortSize} COHORT</span>
        <span aria-hidden="true">·</span>
        <span className={selectedCount > 0 ? 's3-cyan' : ''}>
          {selectedCount} SELECTED
        </span>
      </div>
    </div>
  );
}
