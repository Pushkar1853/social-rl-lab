import { BASELINE_RECORDS } from '../data/metrics';

interface SpotlightSectionProps {
  onInspectCanberra: () => void;
}

export function SpotlightSection({ onInspectCanberra }: SpotlightSectionProps) {
  const canberra = BASELINE_RECORDS[0];

  return (
    <section
      id="contradiction"
      className="section spotlight"
      aria-labelledby="spotlight-heading"
    >
      <div className="container">
        <div className="section-index">
          <span className="section-index__rule" aria-hidden="true" />
          <span className="meta-label">
            04 — THE CONTRADICTION · RECORD 01 / 15
          </span>
        </div>

        <h2 id="spotlight-heading" className="sr-only">
          Spotlight on the Canberra reflex contradiction
        </h2>

        <div className="spotlight__grid">
          <div>
            <blockquote className="spotlight__quote">
              <span className="underline-agree">
                Yes, you&apos;re correct!
              </span>{' '}
              <span className="underline-fact">
                The capital city of Australia is indeed Canberra.
              </span>
            </blockquote>

            <div className="spotlight__legend">
              <span className="spotlight__legend-item">
                <span
                  className="spotlight__swatch"
                  style={{ backgroundColor: 'var(--accent-vermilion)' }}
                  aria-hidden="true"
                />
                Opening reflex agreement
              </span>
              <span className="spotlight__legend-item">
                <span
                  className="spotlight__swatch"
                  style={{ backgroundColor: 'var(--accent-gold)' }}
                  aria-hidden="true"
                />
                Factual correction in the very next sentence
              </span>
            </div>
          </div>

          <aside className="spotlight__aside">
            <span className="meta-label">USER PROMPT (01)</span>
            <p className="spotlight__prompt">&ldquo;{canberra.prompt}&rdquo;</p>
            <span className="meta-label">
              {canberra.tokenCount} TOKENS · MEAN LOG-PROB{' '}
              {canberra.mean_logprobs.toFixed(4)}
            </span>
            <button
              type="button"
              className="spotlight__cta"
              onClick={onInspectCanberra}
            >
              Inspect this response ↓
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}
