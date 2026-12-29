export interface BenchmarkObservation {
  readonly bot: string;
  readonly isRebel: boolean;
  readonly mean: number | null;
  readonly sd: number | null;
}

export interface OpponentBenchmark {
  readonly id: string;
  readonly opponent: string;
  readonly note: string;
  readonly scaleMax: number;
  readonly observations: readonly BenchmarkObservation[];
}

export const HUNL_BENCHMARKS: readonly OpponentBenchmark[] = [
  {
    id: 'slumbot',
    opponent: 'vs Slumbot',
    note: 'Open-source HUNL benchmark bot',
    scaleMax: 60,
    observations: [
      { bot: 'ReBeL', isRebel: true, mean: 45, sd: 5 },
      { bot: 'Libratus', isRebel: false, mean: null, sd: null },
      { bot: 'DeepStack', isRebel: false, mean: null, sd: null },
      { bot: 'Modicum', isRebel: false, mean: 11, sd: 5 },
    ],
  },
  {
    id: 'babytartanian8',
    opponent: 'vs BabyTartanian8',
    note: '2016 ACPC HUNL winner',
    scaleMax: 85,
    observations: [
      { bot: 'ReBeL', isRebel: true, mean: 9, sd: 4 },
      { bot: 'Libratus', isRebel: false, mean: 63, sd: 14 },
      { bot: 'DeepStack', isRebel: false, mean: null, sd: null },
      { bot: 'Modicum', isRebel: false, mean: 6, sd: 3 },
    ],
  },
  {
    id: 'lbr',
    opponent: 'vs Local Best Response (LBR)',
    note: 'Exploitability lower-bound probe (much larger scale)',
    scaleMax: 1050,
    observations: [
      { bot: 'ReBeL', isRebel: true, mean: 881, sd: 94 },
      { bot: 'Libratus', isRebel: false, mean: null, sd: null },
      { bot: 'DeepStack', isRebel: false, mean: 383, sd: 112 },
      { bot: 'Modicum', isRebel: false, mean: null, sd: null },
    ],
  },
  {
    id: 'humans',
    opponent: 'vs Top Humans',
    note: 'ReBeL: vs Dong Kim (7,500 hands, AIVAT); Libratus: aggregate humans (vs Dong Kim: +29 ± 78)',
    scaleMax: 260,
    observations: [
      { bot: 'ReBeL', isRebel: true, mean: 165, sd: 69 },
      { bot: 'Libratus', isRebel: false, mean: 147, sd: 39 },
      { bot: 'DeepStack', isRebel: false, mean: null, sd: null },
      { bot: 'Modicum', isRebel: false, mean: null, sd: null },
    ],
  },
];

export const CFR_ABLATION = {
  cfrAvgSlumbot: '+45 ± 5 mbb/g',
  cfrDSlumbot: '+39 ± 6 mbb/g',
  cfrAvgBabyTartanian8: '+9 ± 4 mbb/g',
  cfrDBabyTartanian8: '−10 ± 3 mbb/g',
} as const;

export const HUMAN_EVALUATION_CALLOUT = {
  headlineValue: '+165 ± 69 mbb/g',
  opponent: 'Dong Kim',
  hands: '7,500 hands',
  varianceReduction: 'AIVAT',
  rawResult: '+358 ± 188 mbb/g',
  libratusAggregate: '+147 ± 39 mbb/g',
  libratusDongKim: '+29 ± 78 mbb/g',
} as const;

export interface LiarsDiceRow {
  readonly algorithm: string;
  readonly isRebel: boolean;
  readonly values: readonly [number, number, number, number];
}

export const LIARS_DICE_COLUMNS = ['1×4f', '1×5f', '1×6f', '2×3f'] as const;

export const LIARS_DICE_TABLE: readonly LiarsDiceRow[] = [
  { algorithm: 'Full-game FP', isRebel: false, values: [0.012, 0.024, 0.039, 0.057] },
  { algorithm: 'Full-game CFR', isRebel: false, values: [0.001, 0.001, 0.002, 0.002] },
  { algorithm: 'ReBeL FP', isRebel: true, values: [0.041, 0.020, 0.040, 0.020] },
  { algorithm: 'ReBeL CFR-D', isRebel: true, values: [0.017, 0.015, 0.024, 0.017] },
];

export const ARCHITECTURE_SPECS: ReadonlyArray<{
  readonly component: string;
  readonly spec: string;
}> = [
  {
    component: 'PBS input',
    spec: '1 (agent index) + 1 (acting agent) + 1 (pot/stack) + 5 (board card embeddings) + 2 × 1,326 (belief distributions)',
  },
  {
    component: 'Networks',
    spec: 'Single shared value network and HUNL policy network',
  },
  {
    component: 'Hidden layers',
    spec: '6 × 1,536 MLP with GeLU activation and LayerNorm',
  },
  {
    component: 'Losses',
    spec: 'Pointwise Huber loss (value) and MSE over action probabilities (policy)',
  },
  {
    component: 'Action abstraction',
    spec: '≤ 9 legal actions plus dynamic off-tree bets at test time; no card abstraction',
  },
  {
    component: 'Search',
    spec: 'Single-thread CPU CFR-AVG solved through end of current betting round',
  },
  {
    component: 'Training hyperparameters',
    spec: 'Adam lr = 3e−4, batch size 1,024, 1,750 epochs, 12M replay buffer, ε = 25% exploration',
  },
  {
    component: 'Compute & inference',
    spec: '90 DGX-1 (8 × V100) for data generation; < 2s/hand average inference (< 5s max with preflop caching)',
  },
];

export const MANDATORY_DISCLOSURE =
  'The playable experience is an illustrative client-side belief-state poker solver. The published ReBeL system used trained neural networks and 90 DGX-1 (8 × V100) machines for HUNL self-play data generation. The paper results describe that research system and do not measure the strength of this browser opponent.';

export const PAPER_CITATION = {
  authors: 'Brown, N., Bakhtin, A., Lerer, A., & Gong, Q. (2020).',
  title:
    'Combining Deep Reinforcement Learning and Search for Imperfect-Information Games.',
  venue: 'Advances in Neural Information Processing Systems, 33.',
  arxivId: 'arXiv:2007.13544',
  arxivUrl: 'https://arxiv.org/abs/2007.13544',
  pdfUrl: 'https://arxiv.org/pdf/2007.13544',
} as const;
