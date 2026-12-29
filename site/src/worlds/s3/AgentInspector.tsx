import { useEffect, useState, type MutableRefObject } from 'react';
import type { SwarmSceneController } from '../../scene/s3/SwarmScene';
import type {
  AgentSnapshot,
  SelectionSnapshot,
} from './simulation/swarmTypes';

interface AgentInspectorProps {
  sceneRef: MutableRefObject<SwarmSceneController | null>;
  selectedIds: readonly number[];
  primaryAgentId: number | null;
  agentCount: number;
  cohortSize: number;
  webglReady: boolean;
  stageVisible: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onInspectPrimary: (id: number) => void;
}

function formatSigned(val: number): string {
  const sign = val >= 0 ? '+' : '−';
  return `${sign}${Math.abs(val).toFixed(2)}`;
}

export function AgentInspector({
  sceneRef,
  selectedIds,
  primaryAgentId,
  agentCount,
  cohortSize,
  webglReady,
  stageVisible,
  onClose,
  onPrev,
  onNext,
  onInspectPrimary,
}: AgentInspectorProps) {
  const [agentSnap, setAgentSnap] = useState<AgentSnapshot | null>(null);
  const [selectionSnap, setSelectionSnap] = useState<SelectionSnapshot | null>(
    null
  );

  const hasSelection = selectedIds.length > 0 && primaryAgentId !== null;
  const isMulti = selectedIds.length > 1;

  // Poll live telemetry at ~6 Hz inside the inspector only (never rerenders research charts)
  useEffect(() => {
    if (!hasSelection || !stageVisible) {
      return;
    }

    const poll = () => {
      if (document.hidden) return;
      const ctrl = sceneRef.current;
      if (ctrl && webglReady) {
        if (selectedIds.length > 1) {
          setSelectionSnap(ctrl.getSelectionSnapshot());
          setAgentSnap(null);
        } else if (primaryAgentId !== null) {
          setAgentSnap(ctrl.getAgentSnapshot(primaryAgentId));
          setSelectionSnap(null);
        }
      } else if (primaryAgentId !== null) {
        // Explicit fallback state when WebGL2 is unavailable
        setAgentSnap({
          id: primaryAgentId,
          privateValue: ((primaryAgentId * 17 + 23) % 89) + 10,
          knowledgeCount: Math.min(
            cohortSize,
            1 + (primaryAgentId % Math.max(1, cohortSize))
          ),
          cohortSize,
          inboxUnread: 0,
          lastTool: 'explore()',
          speed: 0,
          localNeighbors: 0,
          activeLinks: 0,
          isCohort: primaryAgentId < cohortSize,
          communicationEnabled: false,
        });
        setSelectionSnap(null);
      }
    };

    poll();
    const timer = window.setInterval(poll, 160);
    return () => window.clearInterval(timer);
  }, [
    hasSelection,
    stageVisible,
    webglReady,
    selectedIds,
    primaryAgentId,
    cohortSize,
    sceneRef,
  ]);

  if (!hasSelection || !stageVisible) return null;

  // Multi-agent swarm selection telemetry
  if (isMulti && selectionSnap) {
    const formattedCount = String(selectionSnap.count).padStart(3, '0');
    const cohesionPct =
      selectionSnap.cohesion !== null
        ? Math.round(selectionSnap.cohesion * 100)
        : null;

    return (
      <aside
        className="s3-inspector s3-inspector--multi"
        role="region"
        aria-label={`Live telemetry for ${selectionSnap.count} selected agents`}
      >
        <div className="s3-inspector__header">
          <div>
            <div className="s3-inspector__eyebrow">
              SELECTION / {formattedCount}
            </div>
            <div className="s3-inspector__sub">
              LIVE SWARM TELEMETRY · Illustrative simulation
            </div>
          </div>
          <button
            type="button"
            className="s3-inspector__close"
            onClick={onClose}
            aria-label="Clear selection and close inspector"
          >
            ×
          </button>
        </div>

        <dl className="s3-inspector__grid">
          <div className="s3-inspector__row">
            <dt>Selected agents</dt>
            <dd className="s3-mono s3-cyan">{selectionSnap.count}</dd>
          </div>
          <div className="s3-inspector__row">
            <dt>Active cohort members</dt>
            <dd className="s3-mono">{selectionSnap.activeCohortMembers}</dd>
          </div>

          <div className="s3-inspector__section-label">Mean velocity</div>
          <div className="s3-inspector__row">
            <dt>X</dt>
            <dd className="s3-mono">
              {formatSigned(selectionSnap.meanVelocity[0])} u/s
            </dd>
          </div>
          <div className="s3-inspector__row">
            <dt>Y</dt>
            <dd className="s3-mono">
              {formatSigned(selectionSnap.meanVelocity[1])} u/s
            </dd>
          </div>
          <div className="s3-inspector__row">
            <dt>Z</dt>
            <dd className="s3-mono">
              {formatSigned(selectionSnap.meanVelocity[2])} u/s
            </dd>
          </div>

          <div className="s3-inspector__row">
            <dt>Mean speed</dt>
            <dd className="s3-mono">
              {selectionSnap.meanSpeed.toFixed(2)} u/s
            </dd>
          </div>

          <div
            className="s3-inspector__row s3-inspector__row--stack"
            title="Illustrative spatial compactness C = 1 / (1 + (r_rms / 12)²)"
          >
            <div className="s3-inspector__row-head">
              <dt>Cluster cohesion</dt>
              <dd className="s3-mono">
                {cohesionPct !== null ? `${cohesionPct}%` : '—'}
              </dd>
            </div>
            {cohesionPct !== null && (
              <div className="s3-cohesion-bar" aria-hidden="true">
                <div
                  className="s3-cohesion-bar__fill"
                  style={{ width: `${cohesionPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="s3-inspector__row">
            <dt>Active internal links</dt>
            <dd className="s3-mono">
              {selectionSnap.communicationEnabled
                ? selectionSnap.activeLinks
                : 0}
            </dd>
          </div>
          <div className="s3-inspector__row">
            <dt>Communication</dt>
            <dd
              className={`s3-mono ${
                selectionSnap.communicationEnabled ? 's3-ok' : 's3-warn'
              }`}
            >
              {selectionSnap.communicationEnabled ? 'ON' : 'OFF'}
            </dd>
          </div>
        </dl>

        <div className="s3-inspector__nav">
          <button
            type="button"
            className="s3-control"
            onClick={() => {
              if (selectionSnap.primaryId !== null) {
                onInspectPrimary(selectionSnap.primaryId);
              }
            }}
          >
            Inspect primary
          </button>
          <button type="button" className="s3-control" onClick={onClose}>
            Clear selection
          </button>
        </div>
      </aside>
    );
  }

  // Single-agent inspection
  if (!agentSnap) return null;
  const formattedId = String(agentSnap.id + 1).padStart(3, '0');

  return (
    <aside
      className="s3-inspector"
      role="region"
      aria-label={`Live inspector for Agent ${formattedId}`}
    >
      <div className="s3-inspector__header">
        <div>
          <div className="s3-inspector__eyebrow">
            AGENT / {formattedId}
            {agentSnap.isCohort ? ' · COHORT' : ''}
          </div>
          <div className="s3-inspector__sub">
            {webglReady
              ? `Illustrative live simulation (${agentCount} agents)`
              : 'Illustrative static fallback (live physics unavailable)'}
          </div>
        </div>
        <button
          type="button"
          className="s3-inspector__close"
          onClick={onClose}
          aria-label="Close agent inspector"
        >
          ×
        </button>
      </div>

      <dl className="s3-inspector__grid">
        <div className="s3-inspector__row">
          <dt>Private value</dt>
          <dd className="s3-mono">{agentSnap.privateValue}</dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Knowledge</dt>
          <dd className="s3-mono">
            {agentSnap.knowledgeCount} / {agentSnap.cohortSize}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Inbox</dt>
          <dd className="s3-mono">
            {webglReady ? `${agentSnap.inboxUnread} unread` : '—'}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Last tool</dt>
          <dd className="s3-mono s3-cyan">
            {webglReady ? agentSnap.lastTool : '—'}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Speed</dt>
          <dd className="s3-mono">
            {webglReady ? `${agentSnap.speed.toFixed(2)} u/s` : '—'}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Local neighbors</dt>
          <dd className="s3-mono">
            {webglReady ? agentSnap.localNeighbors : '—'}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Active links</dt>
          <dd className="s3-mono">
            {webglReady ? agentSnap.activeLinks : '—'}
          </dd>
        </div>
      </dl>

      <div className="s3-inspector__nav">
        <button type="button" className="s3-control" onClick={onPrev}>
          Previous
        </button>
        <button type="button" className="s3-control" onClick={onNext}>
          Next
        </button>
      </div>
    </aside>
  );
}
