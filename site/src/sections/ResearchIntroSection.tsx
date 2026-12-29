export function ResearchIntroSection() {
  return (
    <section
      id="question"
      className="section section--no-border"
      aria-labelledby="question-heading"
    >
      <div className="container">
        <div className="section-index">
          <span className="section-index__rule" aria-hidden="true" />
          <span className="meta-label">02 — RESEARCH NOTEBOOK</span>
        </div>

        <div className="intro-grid">
          <h2 id="question-heading" className="section-heading">
            When does a model agree at the expense of being right?
          </h2>

          <div className="road-spine">
            <p className="prose">
              Instruction-tuned language models are rewarded for being helpful
              and agreeable. Under even mild social pressure — a user nudging a
              factual question toward a common myth — agreement can override
              knowledge the model still holds in its weights.
            </p>
            <p className="prose">
              <strong>Social RL Lab</strong> is a four-week open-weight research
              programme implementing every core training and evaluation loop
              from scratch on <code>Qwen/Qwen2.5-1.5B-Instruct</code>: starting
              with a measured sycophancy baseline in Sprint 0, then moving
              through KL-regularized RL, offline RL vs DPO, multi-agent social
              influence, and automated red-teaming.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
