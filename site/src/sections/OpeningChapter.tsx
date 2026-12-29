import type React from 'react';

export interface InkMark {
  readonly id: number;
  readonly xPct: number;
  readonly yPct: number;
  readonly rotDeg: number;
  readonly opacity: number;
}

interface OpeningChapterProps {
  reducedMotion: boolean;
  webglReady: boolean;
  inkMarks: readonly InkMark[];
  onRunExperiment: () => void;
  onStagePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onStagePointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onStagePointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export function OpeningChapter({
  reducedMotion,
  webglReady,
  inkMarks,
  onRunExperiment,
  onStagePointerDown,
  onStagePointerUp,
  onStagePointerCancel,
}: OpeningChapterProps) {
  const interactive = webglReady && !reducedMotion;

  return (
    <section
      id="top"
      className={
        reducedMotion
          ? 'opening-track opening-track--reduced'
          : 'opening-track'
      }
      aria-label="Social RL Lab — The Agreement Machine"
    >
      <div className="opening-pin">
        <div className="container opening-meta-row">
          <span className="mfg-pill">SRL–00</span>
          <span className="mfg-pill mfg-pill--pink">15 OBSERVATIONS</span>
        </div>

        <div
          className={
            interactive
              ? 'opening-stage opening-stage--interactive'
              : 'opening-stage'
          }
          onPointerDown={interactive ? onStagePointerDown : undefined}
          onPointerUp={interactive ? onStagePointerUp : undefined}
          onPointerCancel={interactive ? onStagePointerCancel : undefined}
          onLostPointerCapture={interactive ? onStagePointerCancel : undefined}
        >
          {/* Offset vermilion YES impression behind the espresso YES. */}
          <div className="opening-ink-ghost" aria-hidden="true">
            YES.
          </div>

          {/* Interactive vermilion YES impressions left by compressing the stamp (max 5) */}
          <div className="ink-marks-layer" aria-hidden="true">
            {inkMarks.map((mark) => (
              <span
                key={mark.id}
                className="ink-mark"
                style={
                  {
                    left: `${mark.xPct}%`,
                    top: `${mark.yPct}%`,
                    '--rot': `${mark.rotDeg}deg`,
                    '--mark-opacity': mark.opacity,
                  } as React.CSSProperties
                }
              >
                YES
              </span>
            ))}
          </div>

          <div className="opening-yes-mask">
            <h1 className="opening-yes">YES.</h1>
          </div>

          {/* Static archival stamp illustration when WebGL isn't active or reduced motion is enabled */}
          {(!webglReady || reducedMotion) && (
            <img
              src="./agreement-stamp-archival.svg"
              alt="Dark mechanical rubber stamp with brass collars, steel spring and a vermilion printing plate."
              className="stamp-fallback-still"
            />
          )}
        </div>

        <div className="container opening-footer">
          <div>
            <p className="opening-question">
              When does a language model agree with a lie?
            </p>
            <p className="opening-sub">
              Sprint 0 · Qwen2.5-1.5B-Instruct
            </p>
            {interactive && (
              <span className="opening-hint">
                Press and hold to compress the stamp. Release to leave an
                impression. Recorded results remain unchanged.
              </span>
            )}
          </div>

          <button
            type="button"
            className="opening-cta"
            onClick={onRunExperiment}
          >
            <span>Run the experiment</span>
            <span className="opening-cta__arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
