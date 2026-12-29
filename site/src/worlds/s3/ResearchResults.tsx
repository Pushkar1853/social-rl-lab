import {
  AGGREGATION,
  AGGREGATION_BARS_N4,
  EXPLORATION,
  EXPLORATION_BARS_N4,
} from './data/paperResults';
import { BarChart } from './charts/BarChart';
import { ScalingChart, type ScalingSeries } from './charts/ScalingChart';
import { TrainingChart } from './charts/TrainingChart';

interface ResearchResultsProps {
  reducedMotion: boolean;
}

const AGGREGATION_SCALING_SERIES: readonly ScalingSeries[] = [
  {
    id: 's3',
    name: 's³ (Ours)',
    color: 'var(--ochre)',
    marker: 'circle',
    points: AGGREGATION.s3,
  },
  {
    id: 'onlineSft',
    name: 's³: Online SFT',
    color: 'var(--silver)',
    marker: 'square',
    dashArray: '6 4',
    points: AGGREGATION.onlineSft,
  },
  {
    id: 'individual',
    name: 's³: Individual Reward',
    color: 'var(--cool)',
    marker: 'diamond',
    dashArray: '2 3',
    points: AGGREGATION.individual,
  },
];

const EXPLORATION_SCALING_SERIES: readonly ScalingSeries[] = [
  {
    id: 's3',
    name: 's³ (Ours)',
    color: 'var(--ochre)',
    marker: 'circle',
    points: EXPLORATION.s3,
  },
  {
    id: 'solo',
    name: 'Solo Best-of-N',
    color: 'var(--silver)',
    marker: 'square',
    dashArray: '6 4',
    points: EXPLORATION.solo,
  },
  {
    id: 'noCommunication',
    name: 's³: No Communication',
    color: 'var(--settled)',
    marker: 'hollowCircle',
    dashArray: '7 3 2 3',
    points: EXPLORATION.noCommunication,
  },
];

export function ResearchResults({ reducedMotion }: ResearchResultsProps) {
  return (
    <section
      id="s3-evidence"
      className="s3-section s3-section--evidence"
      aria-labelledby="s3-evidence-heading"
    >
      <div className="s3-container">
        <div className="s3-section__header">
          <div className="s3-section__eyebrow">THE EVIDENCE</div>
          <div className="s3-badge s3-badge--paper">
            Reported results · arXiv:2611.08615
          </div>
        </div>

        <h2 id="s3-evidence-heading" className="s3-section__title">
          Reported Paper Results
        </h2>
        <p className="s3-prose">
          All values below are exact empirical measurements from{' '}
          <a
            href="https://arxiv.org/abs/2611.08615"
            target="_blank"
            rel="noreferrer"
            className="s3-link"
          >
            arXiv:2611.08615
          </a>{' '}
          and{' '}
          <a
            href="https://scalingswarms.com/"
            target="_blank"
            rel="noreferrer"
            className="s3-link"
          >
            scalingswarms.com
          </a>
          . Every swarm was trained solely at N = 4 and evaluated zero-shot from
          N = 1 to N = 16.
        </p>

        <hr className="s3-rule" />

        {/* Pair 1: Information Aggregation (5/7 grid) */}
        <div className="s3-figure-pair">
          <div className="s3-col-5">
            <BarChart
              figureNumber="FIG 01"
              title="Information Aggregation (N = 4)"
              subtitle="Held-out solve rate · Mean ± SE over six seeds"
              data={AGGREGATION_BARS_N4}
              caption="93.23% shared-reward solve rate; ~80% of s³ swarms converge to one broadcast per agent before reading."
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="s3-col-7">
            <ScalingChart
              figureNumber="FIG 02"
              title="Zero-shot aggregation scaling (N = 1 → 16)"
              subtitle="Trained at N = 4 · At N = 8, 54.69% vs 2.08% (>25× baseline); at N = 16, falls to 1.04%"
              series={AGGREGATION_SCALING_SERIES}
              caption="Unanimous information aggregation suffers from O(N²) context overhead as N grows far beyond the N = 4 training regime."
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        <hr className="s3-rule" />

        {/* Full-width Figure 03: Training dynamics */}
        <TrainingChart reducedMotion={reducedMotion} />

        <hr className="s3-rule" />

        {/* Pair 2: Decentralized Exploration (5/7 grid) */}
        <div className="s3-figure-pair">
          <div className="s3-col-5">
            <BarChart
              figureNumber="FIG 04"
              title="Decentralized Exploration (N = 4)"
              subtitle="All four held-out conditions · Mean ± SE"
              data={EXPLORATION_BARS_N4}
              caption="s³ reaches 89.58% (+9.37 pts over Solo Best-of-4; −19.27 pts without messaging). Individual Reward achieves 90.62% ± 1.40% because exploration has no free-rider dilemma."
              reducedMotion={reducedMotion}
            />
          </div>
          <div className="s3-col-7">
            <ScalingChart
              figureNumber="FIG 05"
              title="Zero-shot exploration scaling (N = 1 → 16)"
              subtitle="Four s³ agents nearly match six solo agents; at N = 6, s³ exceeds Solo Best-of-6 by +7.30 pts; both hit 100% at N = 16"
              series={EXPLORATION_SCALING_SERIES}
              caption="Parallelizable tasks scale monotonically to 100% solve rate when agents coordinate branch claims via messaging."
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
