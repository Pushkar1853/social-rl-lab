import {
  UPCOMING_PAPER_WORLDS,
  WORLD_REGISTRY,
  type WorldId,
} from '../../worlds/registry';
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
                      w.status === 'LIVE'
                        ? ' os-status-pill--live'
                        : w.status === 'Preview'
                        ? ' os-status-pill--preview'
                        : ''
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
        <span className="os-mono-tag">Upcoming · Special Paper Worlds</span>
        <span className="os-status-pill">Upcoming</span>
      </div>

      <h2 className="world-preview__question">
        Three upcoming paper worlds in cooperative multi-agent RL,
        imperfect-information reasoning, and self-governing AI communities.
      </h2>
      <p className="world-preview__summary">
        Preview-only entries beyond Sprints 0–4. Each paper world stays marked
        Upcoming until released.
      </p>

      <div className="upcoming-papers" role="list">
        {UPCOMING_PAPER_WORLDS.map((paper) => (
          <article
            key={paper.id}
            className="upcoming-paper-card"
            role="listitem"
          >
            <div className="upcoming-paper-card__media">
              <img
                src={paper.thumbnailSrc}
                alt={paper.thumbnailAlt}
                width={800}
                height={500}
                loading="lazy"
                decoding="async"
                className="upcoming-paper-card__thumb"
              />
            </div>
            <div className="upcoming-paper-card__content">
              <div className="upcoming-paper-card__top">
                <span className="os-mono-tag">{paper.releaseLabel}</span>
                <span className="os-status-pill">{paper.status}</span>
              </div>
              <h3 className="upcoming-paper-card__title">{paper.title}</h3>
              <p className="upcoming-paper-card__teaser">{paper.teaser}</p>
              <div className="upcoming-paper-card__footer">
                <a
                  href={paper.paperUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="upcoming-paper-card__link"
                >
                  <span>Paper: {paper.paperLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
