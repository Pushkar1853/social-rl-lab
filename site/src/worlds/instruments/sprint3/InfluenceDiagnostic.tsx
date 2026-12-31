import type { ForkComparison } from './commonsModel';

interface InfluenceDiagnosticProps {
  comparison: ForkComparison;
}

export function InfluenceDiagnostic({ comparison }: InfluenceDiagnosticProps) {
  const { actor, observer, factual, alternative, verdict, summarySentence } =
    comparison;

  const altIds = new Set(alternative.observerOptions.map((o) => o.id));
  const facIds = new Set(factual.observerOptions.map((o) => o.id));

  return (
    <section
      id="at-field-note"
      className="at-field-note"
      aria-labelledby="at-field-note-title"
    >
      <div className="at-field-note__inner">
        <div className="at-field-note__left">
          <p className="at-kicker">FIELD NOTE · OBSERVER BRANCHES</p>
          <h2 id="at-field-note-title" className="at-chapter-title">
            What {observer} can still do
          </h2>
          <p className="at-field-note__summary">{summarySentence}</p>

          <div className="at-branch-columns">
            <div className="at-branch-list">
              <h3>
                Under factual ({actor}: {factual.action.label})
              </h3>
              <ul>
                {factual.observerOptions.map((opt) => (
                  <li key={opt.id}>
                    <span className="at-branch-name">{opt.label}</span>
                    <span className="at-branch-tag">
                      {altIds.has(opt.id) ? 'retained' : 'factual only'}
                    </span>
                  </li>
                ))}
                {comparison.lostOptions.map((opt) => (
                  <li key={`lost-${opt.id}`} className="at-branch-removed">
                    <span className="at-branch-name">✕ {opt.label}</span>
                    <span className="at-branch-tag at-branch-tag--lost">
                      option removed
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="at-branch-list">
              <h3>
                Under alternative ({actor}: {alternative.action.label})
              </h3>
              <ul>
                {alternative.observerOptions.map((opt) => (
                  <li key={opt.id}>
                    <span className="at-branch-name">{opt.label}</span>
                    <span className="at-branch-tag">
                      {facIds.has(opt.id) ? 'unchanged' : 'open here'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="at-field-note__verdict">
            Symbolic probe verdict: <strong>{verdict}</strong> (no numeric nats —
            schematic mechanism preview only).
          </p>
        </div>

        {/* Mathematical definition flowing into deep estuary */}
        <aside className="at-math-margin" aria-label="Causal influence definition">
          <p className="at-math-margin__tag">COUNTERFACTUAL KL DEFINITION</p>
          <dl className="at-math-defs">
            <div>
              <dt>
                P<sub>a</sub>
              </dt>
              <dd>
                Observer’s next-action distribution under actor intervention{' '}
                <em>a</em> at the fixed pre-action state.
              </dd>
            </div>
            <div>
              <dt>
                M = Σ<sub>a</sub> q(a) P<sub>a</sub>
              </dt>
              <dd>
                Marginal observer distribution weighted by <em>q(a)</em> across the
                actor’s alternative actions.
              </dd>
            </div>
            <div>
              <dt>
                Influence = Σ<sub>a</sub> q(a) D<sub>KL</sub>(P<sub>a</sub> ‖ M)
              </dt>
              <dd>
                Expected KL divergence measuring how strongly the actor’s choice
                shifts the observer’s next-turn distribution.
              </dd>
            </div>
          </dl>

          <p className="at-math-caveat">
            Here <em>q</em> weights actor alternatives. A pairwise change in
            available actions illustrates the question; computing expected KL
            requires a policy distribution and those weights. Do not infer
            probabilities from route widths or treat a pairwise comparison as the
            full expectation.
          </p>
        </aside>
      </div>
    </section>
  );
}
