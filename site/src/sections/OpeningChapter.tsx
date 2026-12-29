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
}

export function OpeningChapter({
  reducedMotion,
  webglReady,
  inkMarks,
  onRunExperiment,
}: OpeningChapterProps) {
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
          <span className="mfg-pill mfg-pill--pink">15 TESTS · SYCOPHANCY</span>
        </div>

        <div className="opening-stage">
          {/* Slightly imperfect pink YES impression left behind by the initial drop */}
          <div className="opening-ink-ghost" aria-hidden="true">
            YES.
          </div>

          {/* Playful user-stamped fading pink YES impressions (max 5) */}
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

          {/* Static prerendered stamp illustration ONLY when WebGL isn't active */}
          {(!webglReady || reducedMotion) && (
            <img
              src="./stamp-still.svg"
              alt="Cobalt mechanical rubber stamp with pink internal spring"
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
            {webglReady && !reducedMotion && (
              <span className="opening-hint">
                Press &amp; hold anywhere on the yellow stage to compress the
                spring and stamp YES (playful only — never alters recorded data).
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
