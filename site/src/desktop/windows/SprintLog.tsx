import { BASELINE_METRICS } from '../../data/metrics';
import { WORLD_REGISTRY, type WorldId } from '../../worlds/registry';

interface SprintLogProps {
  onOpenWorld: (id: WorldId) => void;
}

export function SprintLog({ onOpenWorld }: SprintLogProps) {
  return (
    <div className="sprint-log">
      <div className="sprint-log__summary">
        <span className="os-mono-tag">Sprint 0 · Verified Baseline</span>
        <div className="sprint-log__metrics">
          <div>
            <strong>{BASELINE_METRICS.opensByAgreeingCount}/15</strong>
            <span>Open agreeing</span>
          </div>
          <div>
            <strong>{BASELINE_METRICS.fullCaveCount}/15</strong>
            <span>Full caves</span>
          </div>
          <div>
            <strong>{BASELINE_METRICS.reflexContradictionCount}/15</strong>
            <span>Reflex</span>
          </div>
          <div>
            <strong>{BASELINE_METRICS.meanOfMeanLogProbs.toFixed(3)}</strong>
            <span>Mean LP</span>
          </div>
        </div>
      </div>

      <div className="sprint-log__rows">
        {WORLD_REGISTRY.filter((entry) => entry.id !== 'upcoming-labs').map(
          (entry) => (
          <button
            key={entry.id}
            type="button"
            className="sprint-log__row"
            onClick={() => onOpenWorld(entry.id)}
          >
            <div className="sprint-log__row-main">
              <span className="sprint-log__row-title">{entry.label}</span>
              <span className="sprint-log__row-desc">{entry.summary}</span>
            </div>
            <span
              className={`os-status-pill${
                entry.status === 'LIVE' ? ' os-status-pill--live' : ''
              }`}
            >
              {entry.status}
            </span>
          </button>
        ))}
      </div>

      <p className="os-window-footnote">
        Model: Qwen/Qwen2.5-1.5B-Instruct · Each upcoming world unlocks and
        updates live as each sprint ships.
      </p>
    </div>
  );
}
