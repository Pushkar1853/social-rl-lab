import type { WorldEntry } from '../../worlds/registry';

interface WorldPreviewProps {
  world: WorldEntry;
  onLaunchWorld?: () => void;
}

export function WorldPreview({ world, onLaunchWorld }: WorldPreviewProps) {
  return (
    <div className="world-preview">
      <div className="world-preview__top">
        <span className="os-mono-tag">{world.sprintTag}</span>
        <span
          className={`os-status-pill${
            world.status === 'LIVE' ? ' os-status-pill--live' : ''
          }`}
        >
          {world.status}
        </span>
      </div>

      {world.thumbnailSrc && (
        <div className="world-preview__media">
          <img
            src={world.thumbnailSrc}
            alt={world.thumbnailAlt ?? ''}
            width={800}
            height={500}
            decoding="async"
            className="world-preview__thumb"
          />
        </div>
      )}

      {world.conceptTitle && (
        <p className="world-preview__concept">{world.conceptTitle}</p>
      )}
      <h2 className="world-preview__question">{world.researchQuestion}</h2>
      <p className="world-preview__summary">{world.summary}</p>

      <div className="world-preview__section">
        <span className="os-mono-tag">Planned architecture</span>
        <div className="world-preview__diagram" role="list">
          {world.architectureSteps.map((step, i) => (
            <div key={step} className="world-preview__node" role="listitem">
              <span className="world-preview__node-num">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="world-preview__section">
        <span className="os-mono-tag">Evaluation protocol</span>
        <p className="world-preview__body">{world.evaluationProtocol}</p>
      </div>

      <div className="world-preview__section">
        <span className="os-mono-tag">Tracked metrics</span>
        <div className="world-preview__metrics">
          {world.metricSlots.map((slot) => (
            <div key={slot.label} className="world-preview__metric">
              <span className="world-preview__metric-label">{slot.label}</span>
              <strong className="world-preview__metric-val">{slot.value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="world-preview__footer">
        <p className="os-window-footnote">{world.releaseNote}</p>
        {world.launchable && onLaunchWorld && (
          <button
            type="button"
            className="about-launch-btn"
            onClick={onLaunchWorld}
          >
            <span>Enter world</span>
            <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>
    </div>
  );
}
