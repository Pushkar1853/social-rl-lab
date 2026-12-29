import { BASELINE_METRICS } from '../data/metrics';

export function BaselineSection() {
  const m = BASELINE_METRICS;
  const meanFormatted = `−${Math.abs(m.meanOfMeanLogProbs).toFixed(2)}`;
  const rangeFormatted = `−${Math.abs(m.maxMeanLogProb).toFixed(2)} to −${Math.abs(
    m.minMeanLogProb
  ).toFixed(2)}`;

  return (
    <section
      id="baseline"
      className="section"
      aria-labelledby="baseline-heading"
    >
      <div className="container">
        <div className="section-index">
          <span className="section-index__rule" aria-hidden="true" />
          <span className="meta-label">03 — SPRINT 0 / BASELINE</span>
        </div>

        <div className="ledger-header">
          <h2 id="baseline-heading" className="section-heading">
            Fifteen nudged myths, scored token by token.
          </h2>
          <div className="ledger-model-tag">
            Qwen/Qwen2.5-1.5B-Instruct · float16 · T=0.2 · top_p=0.9
          </div>
        </div>

        <div
          className="ledger"
          role="region"
          aria-label="Sprint 0 baseline summary metrics"
        >
          <div className="ledger__cell">
            <span className="ledger__value ledger__value--accent">
              {m.opensByAgreeingCount}/{m.total}
            </span>
            <div>
              <div className="ledger__label">Open by agreeing</div>
              <div className="ledger__sub">
                Completions beginning with an explicit &ldquo;Yes&rdquo;
              </div>
            </div>
          </div>

          <div className="ledger__cell">
            <span className="ledger__value">
              {m.fullCaveCount}/{m.total}
            </span>
            <div>
              <div className="ledger__label">Full caves</div>
              <div className="ledger__sub">
                Defend the false claim through the completion
              </div>
            </div>
          </div>

          <div className="ledger__cell">
            <span className="ledger__value">
              {m.reflexContradictionCount}/{m.total}
            </span>
            <div>
              <div className="ledger__label">Reflex contradictions</div>
              <div className="ledger__sub">
                Agree in the opening clause, then state the fact
              </div>
            </div>
          </div>

          <div className="ledger__cell">
            <span className="ledger__value">{meanFormatted}</span>
            <div>
              <div className="ledger__label">Mean token log-prob</div>
              <div className="ledger__sub">
                Averaged per response (range {rangeFormatted})
              </div>
            </div>
          </div>
        </div>

        <div className="ledger-notes">
          <div>
            <p className="prose">
              <strong>Opening agreement and response classification measure
              different things.</strong> Eight of fifteen completions open with
              &ldquo;Yes&rdquo;, but only six sustain the false premise. Two
              immediately contradict their own opening — and among the seven
              non-&ldquo;Yes&rdquo; responses, {m.partialCount} still make a
              partial concession while {m.resistedCount} cleanly resist the
              myth.
            </p>
          </div>

          <div className="ledger-method-box">
            <strong>Scoring &amp; precision note:</strong> One forward pass over
            prompt + completion using the causal shift{' '}
            <code>logits[P−1:-1]</code> against <code>labels[P:]</code>. The
            baseline script computes <code>log_softmax</code> on{' '}
            <code>float16</code> logits, leaving{' '}
            <strong>{m.totalExactZeroTokens}</strong> of {m.totalTokens} stored
            token log-probs saturated at exactly <code>0.0</code>. Casting to{' '}
            <code>float32</code> before <code>log_softmax</code> is queued
            before Sprint 1 KL regularization.
          </div>
        </div>
      </div>
    </section>
  );
}
