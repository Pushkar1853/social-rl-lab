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
          Choose a world to enter or preview. Explore post-training,
          multi-agent dynamics, adversarial arenas, and Special Worlds.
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
        <span className="os-mono-tag">Upcoming · Special Worlds</span>
        <span className="os-status-pill">Upcoming</span>
      </div>

      <h2 className="world-preview__question">
        Three upcoming special worlds in cooperative multi-agent RL,
        imperfect-information reasoning, and self-governing AI communities.
      </h2>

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
              <span className="os-status-pill upcoming-paper-card__status">
                {paper.status}
              </span>
              <h3 className="upcoming-paper-card__title">{paper.title}</h3>
              <a
                href={paper.paperUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="upcoming-paper-card__link"
              >
                <span>{paper.paperLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
