import { WORLD_REGISTRY, type WorldId } from '../../worlds/registry';
import { getStackArtwork } from '../artwork/StackArtwork';

interface FutureLabsProps {
  mode: 'upcoming' | 'launcher';
  onOpenWorld: (id: WorldId) => void;
}

export function FutureLabs({ mode, onOpenWorld }: FutureLabsProps) {
  if (mode === 'launcher') {
    return (
      <div className="launcher-view">
        <p className="world-preview__summary">
          Select a research world to enter or inspect its planned protocol. Each
          upcoming world unlocks and updates live as each sprint ships.
        </p>
        <div className="launcher-grid">
          {WORLD_REGISTRY.map((w) => {
            const art = getStackArtwork(w.id);
            return (
              <button
                key={w.id}
                type="button"
                className="launcher-card"
                onClick={() => onOpenWorld(w.id)}
              >
                <div className="launcher-card__thumb">{art.front}</div>
                <div className="launcher-card__meta">
                  <span className="launcher-card__title">{w.label}</span>
                  <span
                    className={`os-status-pill${
                      w.status === 'LIVE' ? ' os-status-pill--live' : ''
                    }`}
                  >
                    {w.status}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="world-preview">
      <div className="world-preview__top">
        <span className="os-mono-tag">Upcoming · Beyond Sprint 4</span>
        <span className="os-status-pill">Upcoming</span>
      </div>

      <h2 className="world-preview__question">
        Multi-agent AI governance &amp; institutional policy simulations.
      </h2>
      <p className="world-preview__summary">
        Exploratory governance simulations queued after the core four-sprint
        safety programme. Each world unlocks and updates live as each sprint
        ships.
      </p>

      <div className="upcoming-tracks">
        <div className="upcoming-track">
          <span className="os-mono-tag">Track A · Governance Simulation</span>
          <h3>Parliamentary &amp; Policy Sim</h3>
          <p>
            Multi-stakeholder agent negotiations testing coalition stability,
            verification treaties, and collective compliance under incentive
            misalignment.
          </p>
          <span className="os-mono-tag">Metrics: Planned</span>
        </div>

        <div className="upcoming-track">
          <span className="os-mono-tag">Track B · Institutional Auditing</span>
          <h3>Verification &amp; Compliance Arena</h3>
          <p>
            Auditing cooperative protocols and oversight mechanisms when
            open-weight agents balance private objectives against public rules.
          </p>
          <span className="os-mono-tag">Metrics: Planned</span>
        </div>
      </div>
    </div>
  );
}
