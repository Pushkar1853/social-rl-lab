import type { ActionDiagnostic } from '../solver/types';

interface ActionDistributionProps {
  readonly diagnostics: readonly ActionDiagnostic[] | null;
  readonly chosenLabel?: string;
}

export function ActionDistribution({
  diagnostics,
  chosenLabel,
}: ActionDistributionProps) {
  if (!diagnostics || diagnostics.length === 0) {
    return (
      <div className="rp-dist-empty">
        <div className="rp-dist-row rp-dist-row--head">
          <span>Action</span>
          <span>Probability</span>
          <span>EV / bb</span>
        </div>
        <p className="rp-muted rp-dist-placeholder">
          Waiting for the AI to commit a decision on this hand…
        </p>
      </div>
    );
  }

  return (
    <div className="rp-dist">
      <div className="rp-dist-row rp-dist-row--head">
        <span>Action</span>
        <span>Probability</span>
        <span>EV / bb</span>
      </div>
      {diagnostics.map((d) => {
        const pct = Math.round(d.probability * 100);
        const isChosen = chosenLabel === d.label;
        const evClass =
          d.evBb > 0.05
            ? 'rp-positive'
            : d.evBb < -0.05
              ? 'rp-negative'
              : 'rp-muted';
        return (
          <div
            key={d.id}
            className={`rp-dist-row${isChosen ? ' is-chosen' : ''}`}
          >
            <span className="rp-dist-row__label">
              {d.label}
              {isChosen && <em className="rp-chosen-dot" title="Sampled action" />}
            </span>
            <span className="rp-dist-row__bar-wrap">
              <span className="rp-dist-row__track">
                <span
                  className="rp-dist-row__fill"
                  style={{ width: `${Math.max(2, pct)}%` }}
                />
              </span>
              <span className="rp-mono">{pct}%</span>
            </span>
            <span className={`rp-mono ${evClass}`}>
              {d.evBb >= 0 ? '+' : '−'}
              {Math.abs(d.evBb).toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
