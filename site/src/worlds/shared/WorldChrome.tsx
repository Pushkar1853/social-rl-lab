import { useEffect } from 'react';
import type { SprintRunSlot } from '../../data/sprints/types';

export function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl2') || c.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

interface WorldReturnBarProps {
  worldTag: string;
  sprintNumber: number;
  theme: 'observatory' | 'survey' | 'commons' | 'trialworks';
  onExitToDesktop: () => void;
}

export function WorldReturnBar({
  worldTag,
  sprintNumber,
  theme,
  onExitToDesktop,
}: WorldReturnBarProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitToDesktop]);

  return (
    <div className={`world-return-bar world-return-bar--${theme}`}>
      <button
        type="button"
        className="world-return-btn"
        onClick={onExitToDesktop}
      >
        <span aria-hidden="true">←</span>
        <span>Desktop</span>
      </button>
      <div className="world-return-bar__right">
        <span className="world-sandbox-pill">
          INTERACTIVE SIMULATION · SPRINT {sprintNumber} PREVIEW
        </span>
        <span className="world-return-bar__tag">{worldTag} · Esc</span>
      </div>
    </div>
  );
}

interface EvidenceSlotPanelProps<TRun> {
  slot: SprintRunSlot<TRun>;
  theme: 'observatory' | 'survey' | 'commons' | 'trialworks';
  sectionFilter?: string;
  sectionHeading?: string;
}

export function EvidenceSlotPanel<TRun extends object>({
  slot,
  theme,
  sectionFilter,
  sectionHeading,
}: EvidenceSlotPanelProps<TRun>) {
  const isAwaiting = slot.status !== 'complete' || slot.runs.length === 0;
  const figures = sectionFilter
    ? slot.reservedFigures.filter((f) => f.section === sectionFilter)
    : slot.reservedFigures;

  return (
    <div className={`evidence-slot evidence-slot--${theme}`}>
      <div className="evidence-slot__header">
        <div>
          <span className="evidence-slot__eyebrow">
            {sectionHeading ?? `Sprint ${slot.sprint} Experimental Archive`}
          </span>
          <h3 className="evidence-slot__title">
            {isAwaiting
              ? `Illustrative Sandbox — Awaiting Sprint ${slot.sprint} Run`
              : `Measured Results — Sprint ${slot.sprint}`}
          </h3>
        </div>
        <span
          className={`evidence-slot__badge${
            isAwaiting ? ' evidence-slot__badge--awaiting' : ' evidence-slot__badge--measured'
          }`}
        >
          {isAwaiting
            ? `Illustrative Sandbox — Awaiting Sprint ${slot.sprint} Run`
            : 'MEASURED RESULTS'}
        </span>
      </div>

      <p className="evidence-slot__meta">
        <span>Target: {slot.model}</span>
        <span>·</span>
        <span>
          Data slot: <code>site/src/data/sprints/sprint{slot.sprint}-run.json</code>
        </span>
        <span>·</span>
        <span>
          Status: <strong>{slot.status}</strong> ({slot.runs.length} runs)
        </span>
      </p>

      {isAwaiting ? (
        <div className="evidence-slot__grid">
          {figures.map((fig, idx) => (
            <div key={fig.id} className="evidence-frame">
              <div className="evidence-frame__top">
                <span className="evidence-frame__num">
                  FIG {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="evidence-frame__status">
                  Awaiting Sprint {slot.sprint} run
                </span>
              </div>
              <h4 className="evidence-frame__title">{fig.title}</h4>
              <div className="evidence-frame__canvas" aria-hidden="true">
                <div className="evidence-frame__gridlines" />
                <div className="evidence-frame__empty-label">
                  <span>EMPTY PLOT FRAME</span>
                  <small>No fabricated curves · Populates automatically from sprint{slot.sprint}-run.json</small>
                </div>
              </div>
              <p className="evidence-frame__axes">{fig.axes}</p>
              <p className="evidence-frame__desc">{fig.description}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="evidence-slot__table-wrap">
          <table className="evidence-slot__table">
            <thead>
              <tr>
                {Object.keys(slot.runs[0]).map((key) => (
                  <th key={key}>{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slot.runs.map((row, idx) => (
                <tr key={idx}>
                  {Object.values(row).map((val, cIdx) => (
                    <td key={cIdx}>{String(val)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
