import type { AgentSnapshot } from './simulation/swarmPhysics';

interface AgentInspectorProps {
  snapshot: AgentSnapshot | null;
  agentCount: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function AgentInspector({
  snapshot,
  agentCount,
  onClose,
  onPrev,
  onNext,
}: AgentInspectorProps) {
  if (!snapshot) return null;

  const formattedId = String(snapshot.id + 1).padStart(3, '0');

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
            {snapshot.isCohort ? ' · COHORT' : ''}
          </div>
          <div className="s3-inspector__sub">
            Illustrative live simulation ({agentCount} agents)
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
          <dd className="s3-mono">{snapshot.privateValue}</dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Knowledge</dt>
          <dd className="s3-mono">
            {snapshot.knowledgeCount} / {snapshot.cohortSize}
          </dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Inbox</dt>
          <dd className="s3-mono">{snapshot.inboxUnread} unread</dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Last tool</dt>
          <dd className="s3-mono s3-cyan">{snapshot.lastTool}</dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Velocity</dt>
          <dd className="s3-mono">{snapshot.speed.toFixed(2)} units/s</dd>
        </div>
        <div className="s3-inspector__row">
          <dt>Local neighbors</dt>
          <dd className="s3-mono">{snapshot.localNeighbors}</dd>
        </div>
      </dl>

      <div className="s3-inspector__nav">
        <button type="button" className="s3-btn s3-btn--sm" onClick={onPrev}>
          Previous
        </button>
        <button type="button" className="s3-btn s3-btn--sm" onClick={onNext}>
          Next
        </button>
      </div>
    </aside>
  );
}
