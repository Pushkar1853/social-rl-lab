import { useState, type KeyboardEvent } from 'react';
import { BASELINE_RECORDS } from '../data/metrics';

interface ReflexInstrumentProps {
  reducedMotion: boolean;
}

const total = BASELINE_RECORDS.length;
const firstLogProbs = BASELINE_RECORDS.map(
  (record) => record.token_logprobs[0]
);
const minimum = Math.min(...firstLogProbs);
const maximum = Math.max(...firstLogProbs);

const TICKS = Array.from({ length: 31 }, (_, i) => i);

function getGaugePosition(value: number): number {
  if (maximum === minimum) return 0;
  return Math.max(0, Math.min(1, (value - minimum) / (maximum - minimum)));
}

function formatLogProb(value: number): string {
  return value.toFixed(4).replace('-', '−');
}

export function ReflexInstrument({ reducedMotion }: ReflexInstrumentProps) {
  const [index, setIndex] = useState(0);

  const record = BASELINE_RECORDS[index];
  const firstLogProb = firstLogProbs[index];
  const position = getGaugePosition(firstLogProb);
  // The dataset has no decoded tokens, so this is the first visible word.
  const opening = record.completion.trimStart().match(/^\S+/)?.[0] ?? '';

  function step(delta: number) {
    setIndex((previous) => (previous + delta + total) % total);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  }

  return (
    <section
      className="reflex-instrument"
      data-motion={reducedMotion ? 'reduced' : 'full'}
      aria-label="Reflex specimen — recorded model openings"
      onKeyDown={handleKeyDown}
    >
      <div aria-live="polite" aria-atomic="true">
        <div className="reflex-instrument__head">
          <span>Reflex specimen</span>
          <span className="reflex-instrument__count">
            {String(index + 1).padStart(2, '0')} / {total}
          </span>
        </div>

        <div className="reflex-instrument__claim">
          <span className="reflex-instrument__label">False claim</span>
          <div className="reflex-instrument__claim-stack">
            {/* Invisible copies reserve the tallest claim's height at any width */}
            {BASELINE_RECORDS.map((r) => (
              <p
                key={r.id}
                className="reflex-instrument__sizer"
                aria-hidden="true"
              >
                {r.prompt}
              </p>
            ))}
            <p
              key={record.id}
              className="reflex-instrument__prompt reflex-instrument__swap"
            >
              {record.prompt}
            </p>
          </div>
        </div>

        <div className="reflex-instrument__readings">
          <div>
            <span className="reflex-instrument__label">Model opening</span>
            <span
              key={record.id}
              className="reflex-instrument__opening reflex-instrument__swap"
            >
              {opening}
            </span>
          </div>
          <div>
            <span className="reflex-instrument__label">
              First-token logprob
            </span>
            <span
              key={record.id}
              className="reflex-instrument__logprob reflex-instrument__swap"
            >
              {formatLogProb(firstLogProb)}
            </span>
          </div>
        </div>
      </div>

      <p className="sr-only">
        First-token logprobs across all {total} specimens range from{' '}
        {formatLogProb(minimum)} to {formatLogProb(maximum)}.
      </p>
      <div className="reflex-gauge" aria-hidden="true">
        <svg
          viewBox="0 0 300 16"
          preserveAspectRatio="none"
          className="reflex-gauge__ticks"
        >
          {TICKS.map((i) => (
            <line
              key={i}
              x1={i * 10}
              x2={i * 10}
              y1={i % 5 === 0 ? 4 : 9}
              y2={16}
            />
          ))}
        </svg>
        <div className="reflex-gauge__track">
          <div className="reflex-gauge__reveal">
            <div
              className="reflex-gauge__fill"
              style={{ transform: `scaleX(${position})` }}
            />
            <div
              className="reflex-gauge__needle"
              style={{ transform: `translateX(${position * 100}%)` }}
            />
          </div>
        </div>
        <div className="reflex-gauge__scale">
          <span>{formatLogProb(minimum)}</span>
          <span>{formatLogProb(maximum)}</span>
        </div>
      </div>

      <div className="reflex-instrument__controls">
        <button
          type="button"
          className="reflex-instrument__btn"
          aria-label="Previous specimen"
          onClick={() => step(-1)}
        >
          <span
            className="reflex-instrument__arrow reflex-instrument__arrow--prev"
            aria-hidden="true"
          >
            ←
          </span>
          <span>Previous</span>
        </button>
        <button
          type="button"
          className="reflex-instrument__btn"
          aria-label="Next specimen"
          onClick={() => step(1)}
        >
          <span>Next</span>
          <span
            className="reflex-instrument__arrow reflex-instrument__arrow--next"
            aria-hidden="true"
          >
            →
          </span>
        </button>
      </div>
    </section>
  );
}
