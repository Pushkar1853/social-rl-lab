// Immutable empirical measurements from:
// Kunal Jha, Gonçalo Faria, Shuyue Stella Li, Scott Geng, et al. (2026).
// s³: Simple Scaling of Swarms via Cooperative Multi-Agent RL.
// University of Washington & Allen Institute for AI. arXiv:2611.08615.

export type Point = readonly [number, number | null];
export type TrainingPoint = readonly [number, number];

export const CITATION =
  'Kunal Jha, Gonçalo Faria, Shuyue Stella Li, Scott Geng, et al. (2026). s³: Simple Scaling of Swarms via Cooperative Multi-Agent RL. University of Washington & Allen Institute for AI. arXiv:2611.08615.' as const;

export const PAPER_LINKS = {
  project: 'https://scalingswarms.com/',
  arxiv: 'https://arxiv.org/abs/2611.08615',
} as const;

export const TEAM_SIZES = [1, 2, 4, 6, 8, 12, 16] as const;
export const TRAINING_TEAM_SIZE = 4 as const;
const N4_INDEX = 2; // TEAM_SIZES[2] === 4

export const AGGREGATION = {
  s3: [
    [84.9, 1.7],
    [92.19, 1.76],
    [93.23, 2.04],
    [85.42, 1.55],
    [54.69, 3.59],
    [17.71, 2.23],
    [1.04, 0.66],
  ],
  onlineSft: [
    [44.79, 3.58],
    [61.98, 2.48],
    [34.9, 3.17],
    [5.73, 1.88],
    [2.08, 1.04],
    [0, null],
    [0, null],
  ],
  individual: [
    [63.02, 4.07],
    [70.83, 4.32],
    [12.5, 1.8],
    [0.52, 0.52],
    [0, null],
    [0, null],
    [0, null],
  ],
} as const satisfies Record<string, readonly Point[]>;

export const EXPLORATION = {
  s3: [
    [31.25, 2.68],
    [62.5, 2.42],
    [89.58, 1.55],
    [97.4, 0.96],
    [97.92, 0.66],
    [97.92, 1.04],
    [100, 0],
  ],
  solo: [
    [39.58, 2.08],
    [57.81, 1.76],
    [80.21, 2.08],
    [90.1, 1.49],
    [97.4, 1.25],
    [99.48, 0.52],
    [100, 0],
  ],
  noCommunication: [
    [38.02, 5.32],
    [53.12, 3.02],
    [70.31, 2.39],
    [75.52, 2.6],
    [81.77, 1.88],
    [89.06, 0.7],
    [95.31, 1.34],
  ],
} as const satisfies Record<string, readonly Point[]>;

export const EXPLORATION_INDIVIDUAL_N4: Point = [90.62, 1.4] as const;

export interface BarDatum {
  readonly id: string;
  readonly name: string;
  readonly value: number;
  readonly se: number | null;
  readonly color: string;
}

export const AGGREGATION_BARS_N4: readonly BarDatum[] = [
  {
    id: 's3',
    name: 's³ (Ours)',
    value: AGGREGATION.s3[N4_INDEX][0],
    se: AGGREGATION.s3[N4_INDEX][1],
    color: 'var(--ochre)',
  },
  {
    id: 'onlineSft',
    name: 's³: Online SFT',
    value: AGGREGATION.onlineSft[N4_INDEX][0],
    se: AGGREGATION.onlineSft[N4_INDEX][1],
    color: 'var(--silver)',
  },
  {
    id: 'individual',
    name: 's³: Individual Reward',
    value: AGGREGATION.individual[N4_INDEX][0],
    se: AGGREGATION.individual[N4_INDEX][1],
    color: 'var(--cool)',
  },
] as const;

export const EXPLORATION_BARS_N4: readonly BarDatum[] = [
  {
    id: 's3',
    name: 's³ (Ours)',
    value: EXPLORATION.s3[N4_INDEX][0],
    se: EXPLORATION.s3[N4_INDEX][1],
    color: 'var(--ochre)',
  },
  {
    id: 'individual',
    name: 's³: Individual Reward',
    value: EXPLORATION_INDIVIDUAL_N4[0],
    se: EXPLORATION_INDIVIDUAL_N4[1],
    color: 'var(--cool)',
  },
  {
    id: 'solo',
    name: 'Solo Best-of-4',
    value: EXPLORATION.solo[N4_INDEX][0],
    se: EXPLORATION.solo[N4_INDEX][1],
    color: 'var(--silver)',
  },
  {
    id: 'noCommunication',
    name: 's³: No Communication',
    value: EXPLORATION.noCommunication[N4_INDEX][0],
    se: EXPLORATION.noCommunication[N4_INDEX][1],
    color: 'var(--settled)',
  },
] as const;

// Exact verified 200-step training dynamics (9-step moving average, arXiv:2611.08615)
export const TRAINING_DYNAMICS_200 = {
  s3: [
    [1, 2], [5, 2.1], [9, 2.9], [13, 3.3], [17, 3.9], [21, 4.6], [25, 5],
    [29, 5.6], [33, 6.2], [37, 7.3], [41, 8.2], [45, 9.2], [49, 11.2],
    [53, 13.7], [57, 15.2], [61, 18.8], [65, 21.3], [69, 23.6], [73, 27.6],
    [77, 32.5], [81, 39.8], [85, 43.7], [89, 48.1], [93, 51.6], [97, 53],
    [101, 57], [105, 64.3], [109, 69.7], [113, 73.4], [117, 75.6], [121, 78.4],
    [125, 82.8], [129, 85], [133, 87.3], [137, 89.2], [141, 91], [145, 92.8],
    [149, 93.9], [153, 95.3], [157, 95.1], [161, 95.6], [165, 95.7], [169, 95],
    [173, 94.8], [177, 94.4], [181, 93.8], [185, 93.5], [189, 93.3],
    [193, 93.2], [197, 93.2], [200, 92.6],
  ],
  onlineSft: [
    [1, 2.3], [5, 2.2], [9, 2.4], [13, 3.1], [17, 3], [21, 3.4], [25, 3.9],
    [29, 4.3], [33, 4.4], [37, 4.7], [41, 5.4], [45, 6.2], [49, 7.1],
    [53, 6.8], [57, 7.6], [61, 7.1], [65, 7.3], [69, 8.8], [73, 9.7],
    [77, 10.2], [81, 11.6], [85, 12.6], [89, 12.5], [93, 11.9], [97, 13.7],
    [101, 13.5], [105, 13.8], [109, 14.4], [113, 16.4], [117, 16.9],
    [121, 17.2], [125, 17], [129, 16.8], [133, 16.3], [137, 17.2], [141, 19.2],
    [145, 19.1], [149, 19.7], [153, 21.1], [157, 22.4], [161, 21.9],
    [165, 22.5], [169, 21.9], [173, 22.8], [177, 25.4], [181, 26.6], [185, 27],
    [189, 27.7], [193, 29.8], [197, 30.2], [200, 32.3],
  ],
  individualReward: [
    [1, 3.4], [5, 3], [9, 2.8], [13, 3], [17, 3.4], [21, 4.1], [25, 4.6],
    [29, 5], [33, 6.1], [37, 7.2], [41, 7.8], [45, 9.1], [49, 10.1],
    [53, 11.5], [57, 12.7], [61, 13.5], [65, 13.8], [69, 14], [73, 15.2],
    [77, 14.8], [81, 15.6], [85, 16.4], [89, 17.3], [93, 17.3], [97, 16.8],
    [101, 14.9], [105, 15.1], [109, 15.1], [113, 14.5], [117, 13.8],
    [121, 12.7], [125, 12], [129, 11.4], [133, 11.2], [137, 10.2], [141, 9.8],
    [145, 11.1], [149, 11.8], [153, 11.2], [157, 12.4], [161, 11.9],
    [165, 11.2], [169, 12.2], [173, 11.1], [177, 8.8], [181, 9.2], [185, 8.9],
    [189, 8.7], [193, 8.5], [197, 7.3], [200, 7.2],
  ],
} as const satisfies Record<string, readonly TrainingPoint[]>;

export const TRAINING_ANNOTATIONS = [
  {
    series: 's3' as const,
    step: 165,
    value: 95.7,
    label: 's³ peak: 95.7% (step 165)',
  },
  {
    series: 'individualReward' as const,
    step: 89,
    value: 17.3,
    label: 'Individual reward peaks 17.3% then collapses',
  },
  {
    series: 'onlineSft' as const,
    step: 200,
    value: 32.3,
    label: 'Online SFT: 32.3% at step 200',
  },
] as const;

export const METHODS_SUMMARY = [
  { parameter: 'Models', value: 'Qwen3-0.6B, Qwen3-1.7B' },
  { parameter: 'Training team size', value: '4 agents' },
  { parameter: 'Zero-shot evaluation', value: 'Up to 16 agents' },
  { parameter: 'Teams per problem', value: '8' },
  { parameter: 'Reward penalty', value: 'λ = 0.25' },
  { parameter: 'Communication', value: 'message(to, text), read_messages()' },
  { parameter: 'Generation', value: 'Asynchronous chunks of ≤1,024 tokens' },
  { parameter: 'Rollouts', value: 'FP8' },
  { parameter: 'Off-policy correction', value: 'IcePop + score centering' },
  { parameter: 'Update lag', value: 'Up to 4 updates' },
  { parameter: 'Loss masking', value: 'Teammate messages and tool results' },
] as const;

export function formatPct(v: number): string {
  if (Number.isInteger(v)) return `${v}%`;
  return `${v.toFixed(2)}%`;
}

export function formatMeanSe(v: number, se: number | null): string {
  const meanStr = Number.isInteger(v) ? `${v}%` : `${v.toFixed(2)}%`;
  if (se === null) return meanStr;
  const seStr = se === 0 ? '0%' : `${se.toFixed(2)}%`;
  return `${meanStr} ± ${seStr}`;
}
