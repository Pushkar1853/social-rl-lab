import { BenchmarkChart } from './BenchmarkChart';
import { ExploitabilityChart } from './ExploitabilityChart';
import {
  CFR_ABLATION,
  HUMAN_EVALUATION_CALLOUT,
  MANDATORY_DISCLOSURE,
} from './paperFacts';

export function Evaluation() {
  return (
    <section id="rp-beat-04" className="rp-beat">
      <div className="rp-beat__inner">
        <span className="rp-kicker">BEAT 04 · EVALUATION &amp; REAL PAPER RESULTS</span>
        <h2 className="rp-beat__headline">How strong was ReBeL?</h2>

        <p className="rp-beat__lead">
          All numbers below come directly from Brown, Bakhtin, Lerer, &amp; Gong
          (NeurIPS 2020). Win rates in heads-up no-limit Texas Hold’em are
          reported in <strong>mbb/g</strong> (thousandths of a big blind per
          game) with ±1 standard deviation.
        </p>

        <BenchmarkChart />

        <div className="rp-eval-callouts">
          <div className="rp-callout-card rp-callout-card--human">
            <span className="rp-kicker">HUMAN EVALUATION CALLOUT</span>
            <strong className="rp-callout-big">
              {HUMAN_EVALUATION_CALLOUT.headlineValue}
            </strong>
            <p>
              ReBeL against top human professional{' '}
              <strong>{HUMAN_EVALUATION_CALLOUT.opponent}</strong> over{' '}
              {HUMAN_EVALUATION_CALLOUT.hands} using{' '}
              {HUMAN_EVALUATION_CALLOUT.varianceReduction} variance reduction
              (raw unreduced result: {HUMAN_EVALUATION_CALLOUT.rawResult}).
            </p>
            <p className="rp-callout-sub">
              Population distinction: Libratus’s{' '}
              {HUMAN_EVALUATION_CALLOUT.libratusAggregate} reflects an aggregate
              match against four top human pros; its separately reported result
              against Dong Kim was {HUMAN_EVALUATION_CALLOUT.libratusDongKim}.
            </p>
          </div>

          <div className="rp-callout-card">
            <span className="rp-kicker">ABLATION · CFR-AVG VS CFR-D</span>
            <h4>Why average-strategy leaf queries mattered</h4>
            <p>
              Replacing CFR-AVG with CFR-D dropped ReBeL from{' '}
              <strong className="rp-mono">{CFR_ABLATION.cfrAvgBabyTartanian8}</strong>{' '}
              to <strong className="rp-mono rp-negative">{CFR_ABLATION.cfrDBabyTartanian8}</strong>{' '}
              against BabyTartanian8, and from{' '}
              <strong className="rp-mono">{CFR_ABLATION.cfrAvgSlumbot}</strong>{' '}
              to <strong className="rp-mono">{CFR_ABLATION.cfrDSlumbot}</strong>{' '}
              against Slumbot.
            </p>
          </div>
        </div>

        <ExploitabilityChart />

        <div className="rp-disclosure" role="note" aria-label="Scientific boundary disclosure">
          <span className="rp-kicker">SCIENTIFIC BOUNDARY</span>
          <p>{MANDATORY_DISCLOSURE}</p>
        </div>
      </div>
    </section>
  );
}
