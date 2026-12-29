import type { ReactNode } from 'react';

interface FigureShellProps {
  readonly id?: string;
  readonly chapterNumber?: string;
  readonly heading: string;
  readonly firstAction?: string;
  readonly provenance: string;
  readonly layout?: 'wide' | 'square';
  readonly primaryControl?: ReactNode;
  readonly stage: ReactNode;
  readonly outputs?: ReactNode;
  readonly secondaryControls?: ReactNode;
  readonly onReset?: () => void;
  readonly resetLabel?: string;
  readonly caption: string;
  readonly modelNotes?: ReactNode;
  readonly tableAlternative?: ReactNode;
}

export function FigureShell({
  id,
  chapterNumber,
  heading,
  firstAction,
  provenance,
  layout = 'wide',
  primaryControl,
  stage,
  outputs,
  secondaryControls,
  onReset,
  resetLabel = 'Reset',
  caption,
  modelNotes,
  tableAlternative,
}: FigureShellProps) {
  return (
    <figure
      id={id}
      className={`ed-figure ed-figure--${layout}`}
    >
      <div className="ed-figure__header">
        <div className="ed-figure__title-block">
          {chapterNumber && (
            <span className="folio ed-figure__kicker">{chapterNumber}</span>
          )}
          <h2 className="ed-figure__heading ed-reveal-heading">{heading}</h2>
          {firstAction && (
            <p className="ed-figure__action ed-reveal-lead">{firstAction}</p>
          )}
        </div>
        <p className="folio ed-provenance" role="note">
          {provenance}
        </p>
      </div>

      <div className="ed-figure__body">
        {primaryControl && (
          <div className="ed-figure__primary">{primaryControl}</div>
        )}

        <div className="ed-figure__stage">{stage}</div>

        {outputs && <div className="ed-figure__outputs">{outputs}</div>}

        {(secondaryControls || onReset) && (
          <div className="ed-figure__secondary">
            <div className="ed-figure__secondary-inner">{secondaryControls}</div>
            {onReset && (
              <button
                type="button"
                className="ed-btn ed-btn--reset"
                onClick={onReset}
              >
                {resetLabel}
              </button>
            )}
          </div>
        )}
      </div>

      <figcaption className="ed-figure__caption">{caption}</figcaption>

      {(modelNotes || tableAlternative) && (
        <div className="ed-figure__disclosures">
          {modelNotes && (
            <details className="ed-disclosure">
              <summary className="ed-disclosure__summary">
                How this model works
              </summary>
              <div className="ed-disclosure__content">{modelNotes}</div>
            </details>
          )}
          {tableAlternative && (
            <details className="ed-disclosure">
              <summary className="ed-disclosure__summary">
                Inspect underlying table
              </summary>
              <div className="ed-disclosure__content">{tableAlternative}</div>
            </details>
          )}
        </div>
      )}
    </figure>
  );
}
