import { ReflexInstrument } from './ReflexInstrument';

interface OpeningChapterProps {
  reducedMotion: boolean;
  onRunExperiment: () => void;
}

const REGISTRATION_CORNERS = ['tl', 'tr', 'bl', 'br'] as const;

export function OpeningChapter({
  reducedMotion,
  onRunExperiment,
}: OpeningChapterProps) {
  return (
    <section
      id="top"
      className="opening-track"
      data-motion={reducedMotion ? 'reduced' : 'full'}
      aria-label="Social RL Lab — The Agreement Machine"
    >
      <div className="container opening-layout">
        <div className="opening-meta-row">
          <span className="mfg-pill">SRL–00</span>
          <span className="mfg-pill mfg-pill--pink">15 OBSERVATIONS</span>
        </div>

        <div className="opening-type">
          {REGISTRATION_CORNERS.map((corner) => (
            <svg
              key={corner}
              className={`opening-reg opening-reg--${corner}`}
              viewBox="0 0 12 12"
              aria-hidden="true"
            >
              <path d="M6 0V12M0 6H12" />
            </svg>
          ))}
          <h1 className="opening-yes">YES.</h1>
        </div>

        <div className="opening-copy">
          <p className="opening-question">
            When does a language model agree with a lie?
          </p>
          <p className="opening-sub">Sprint 0 · Qwen2.5-1.5B-Instruct</p>
        </div>

        <ReflexInstrument reducedMotion={reducedMotion} />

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
    </section>
  );
}
