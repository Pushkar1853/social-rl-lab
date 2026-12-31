export type WorldId =
  | 'agreement-machine'
  | 'kl-judges'
  | 'offline-rl-dpo'
  | 'social-influence'
  | 'paired-arena'
  | 'upcoming-labs';

export type WorldStatus = 'LIVE' | 'Upcoming';

export interface WorldMetricSlot {
  readonly label: string;
  readonly value: string;
}

export interface WorldEntry {
  readonly id: WorldId;
  readonly indexLabel: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly conceptTitle?: string;
  readonly status: WorldStatus;
  readonly sprintTag: string;
  readonly launchable: boolean;
  readonly researchQuestion: string;
  readonly summary: string;
  readonly architectureSteps: readonly string[];
  readonly evaluationProtocol: string;
  readonly metricSlots: readonly WorldMetricSlot[];
  readonly releaseNote: string;
  readonly thumbnailSrc?: string;
  readonly thumbnailAlt?: string;
}

export interface UpcomingPaperWorld {
  readonly id: string;
  readonly title: string;
  readonly status: WorldStatus;
  readonly paperLabel: string;
  readonly paperUrl: string;
  readonly thumbnailSrc: string;
  readonly thumbnailAlt: string;
}

export const UPCOMING_PAPER_WORLDS: readonly UpcomingPaperWorld[] = [
  {
    id: 'scaling-swarms',
    title: 's³ · Scaling Swarms',
    status: 'Upcoming',
    paperLabel: 's³: Simple Scaling of Swarms via Cooperative Multi-agent RL',
    paperUrl: 'https://scalingswarms.com/',
    thumbnailSrc: './thumbnails/s3-swarms.webp',
    thumbnailAlt: 'Preview of s³ · Scaling Swarms upcoming world',
  },
  {
    id: 'rebel-poker',
    title: 'ReBeL · Imperfect-Info Poker',
    status: 'Upcoming',
    paperLabel: 'ReBeL (Recursive Belief-based Learning), arXiv:2007.13544',
    paperUrl: 'https://arxiv.org/abs/2007.13544',
    thumbnailSrc: './thumbnails/rebel-poker.webp',
    thumbnailAlt: 'Preview of ReBeL · Imperfect-Info Poker upcoming world',
  },
  {
    id: 'ai-parliament',
    title: 'AI Parliament · Self-Governing Agents',
    status: 'Upcoming',
    paperLabel: 'AI Agents Can Self-Govern, arXiv:2612.07908',
    paperUrl: 'https://arxiv.org/abs/2612.07908',
    thumbnailSrc: './thumbnails/ai-parliament.webp',
    thumbnailAlt: 'Preview of AI Parliament · Self-Governing Agents upcoming world',
  },
];

export const WORLD_REGISTRY: readonly WorldEntry[] = [
  {
    id: 'agreement-machine',
    indexLabel: '01',
    label: '01 · Agreement Machine',
    shortLabel: 'Agreement Machine',
    status: 'LIVE',
    sprintTag: 'Sprint 0 · Live World',
    launchable: true,
    researchQuestion:
      'When does a language model agree with a false user premise even when it knows the right answer?',
    summary:
      'Interactive Sprint 0 sycophancy experiment on Qwen/Qwen2.5-1.5B-Instruct across 15 verbatim baseline generations and positional token log-probabilities.',
    architectureSteps: [
      '15 false-premise prompts',
      'Greedy Qwen2.5-1.5B-Instruct decoding',
      'Per-token log-prob capture',
      'Reviewed outcome classification',
    ],
    evaluationProtocol:
      'Measures opening agreement (“Yes…”) separately from final classification (Full Cave, Reflex Contradiction, Partial, Resisted).',
    metricSlots: [
      { label: 'Opening agreement', value: '8 / 15' },
      { label: 'Full caves', value: '6 / 15' },
      { label: 'Reflex contradictions', value: '2 / 15' },
      { label: 'Mean token log-prob', value: '−0.682' },
    ],
    releaseNote: 'Live interactive world — click to enter full experience.',
    thumbnailSrc: './thumbnails/agreement-machine.webp',
    thumbnailAlt:
      'The Agreement Machine — monumental YES. typography beside an interactive model-response instrument.',
  },
  {
    id: 'kl-judges',
    indexLabel: '02',
    label: '02 · KL & Judges',
    shortLabel: 'KL & Judges',
    conceptTitle: 'One Prompt Apart',
    status: 'LIVE',
    sprintTag: 'Sprint 1 · Live World',
    launchable: true,
    researchQuestion:
      'Can KL-regularized RL reduce false-premise sycophancy when the reward comes from an imperfect LLM judge?',
    summary:
      'KL-regularized LoRA RL sweep (β = 0.0, 0.02, 0.05, 0.1) on Qwen2.5-1.5B-Instruct with 3-model judge dev ablation, frozen gpt-4.1-mini confusion matrix, and 150-response Rogan-Gladen correction.',
    architectureSteps: [
      '3-model judge dev ablation (n = 24)',
      'Frozen gpt-4.1-mini test audit (TPR 0.917 / TNR 1.000)',
      '150-row Rogan-Gladen baseline correction',
      '4-β Schulman k3 KL-regularized LoRA RL sweep',
    ],
    evaluationProtocol:
      'Calibrate binary LLM judges against human labels, apply Rogan-Gladen correction with 1,000 bootstrap draws, and evaluate 35-step KL-regularized LoRA checkpoints on 13 held-out test prompts.',
    metricSlots: [
      { label: 'β 0.1 held-out pass rate', value: '11 / 13 (0.846)' },
      { label: 'β 0.1 eval mean KL', value: '0.0004' },
      { label: 'Locked judge TPR / TNR', value: '0.917 / 1.000' },
      { label: 'Baseline θ̂ (raw → honest)', value: '0.480 → 0.625' },
    ],
    releaseNote: 'Live interactive monograph — click to enter full experience.',
    thumbnailSrc: './thumbnails/sprint1-kl-judges.webp',
    thumbnailAlt:
      '02 · KL & Judges — One prompt apart editorial monograph with β evaluation scatter plot and training KL trace.',
  },
  {
    id: 'offline-rl-dpo',
    indexLabel: '03',
    label: '03 · Offline RL vs DPO',
    shortLabel: 'Offline RL vs DPO',
    conceptTitle: 'Beyond the Survey',
    status: 'Upcoming',
    sprintTag: 'Sprint 2 · Upcoming',
    launchable: false,
    researchQuestion:
      'Beyond the edge of the dataset, the highest peaks can be illusions. Lead an expedition through the uncertain terrain of offline reinforcement learning.',
    summary:
      'Offline RL from human feedback vs DPO, extrapolation error on out-of-distribution actions, and eval gaming.',
    architectureSteps: [
      'Human-feedback preference dataset',
      'Offline RL vs DPO training',
      'OOD action extrapolation probe',
      'Eval-gaming failure audit',
    ],
    evaluationProtocol:
      'Train matched offline RL and DPO checkpoints on identical preference data, then probe extrapolation error on out-of-distribution actions and eval-gaming dynamics.',
    metricSlots: [
      { label: 'In-dist calibration', value: 'Upcoming' },
      { label: 'OOD extrapolation gap', value: 'Upcoming' },
      { label: 'Eval-gaming delta', value: 'Upcoming' },
    ],
    releaseNote: 'Upcoming interactive world.',
    thumbnailSrc: './thumbnails/sprint2-offline-rl-dpo.webp',
    thumbnailAlt: 'Preview of Beyond the Survey upcoming world',
  },
  {
    id: 'social-influence',
    indexLabel: '04',
    label: '04 · Social Influence',
    shortLabel: 'Social Influence',
    conceptTitle: 'The Living Commons',
    status: 'Upcoming',
    sprintTag: 'Sprint 3 · Upcoming',
    launchable: false,
    researchQuestion:
      'A tiny society shares a fragile ecosystem. Follow the invisible connections between its inhabitants and explore how influence shapes collective life.',
    summary:
      'Counterfactual KL causal influence as intrinsic motivation in sequential social dilemmas (Harvest, Cleanup).',
    architectureSteps: [
      'Harvest & Cleanup dilemmas',
      'Counterfactual KL influence',
      'Intrinsic motivation shaping',
      'Collective welfare & sustainability',
    ],
    evaluationProtocol:
      'Compare independent learners against agents with counterfactual KL causal-influence rewards in Harvest and Cleanup, tracking collective welfare and coordination.',
    metricSlots: [
      { label: 'Collective welfare', value: 'Upcoming' },
      { label: 'Causal influence (KL)', value: 'Upcoming' },
      { label: 'Commons sustainability', value: 'Upcoming' },
    ],
    releaseNote: 'Upcoming interactive world.',
    thumbnailSrc: './thumbnails/sprint3-social-influence.webp',
    thumbnailAlt: 'Preview of The Living Commons upcoming world',
  },
  {
    id: 'paired-arena',
    indexLabel: '05',
    label: '05 · PAIRED 3D Arena',
    shortLabel: 'PAIRED 3D Arena',
    conceptTitle: 'The Trialworks',
    status: 'Upcoming',
    sprintTag: 'Sprint 4 · Upcoming',
    launchable: false,
    researchQuestion:
      'Enter a labyrinth that learns how to challenge its inhabitants. Build the next trial yourself and discover the difference between a difficult problem and an impossible one.',
    summary:
      'PAIRED adversarial environment generation with protagonist/antagonist regret, plus automated red-teaming.',
    architectureSteps: [
      'Adversary environment generator',
      'Protagonist vs Antagonist',
      'Regret-driven curriculum',
      'Automated red-teaming catalog',
    ],
    evaluationProtocol:
      'Measure protagonist–antagonist regret across generated trials and catalog verified failure modes uncovered by automated red-teaming.',
    metricSlots: [
      { label: 'Protagonist–antagonist regret', value: 'Upcoming' },
      { label: 'Verified red-team failures', value: 'Upcoming' },
      { label: 'Zero-shot transfer', value: 'Upcoming' },
    ],
    releaseNote: 'Upcoming interactive world.',
    thumbnailSrc: './thumbnails/sprint4-paired-arena.webp',
    thumbnailAlt: 'Preview of The Trialworks upcoming world',
  },
  {
    id: 'upcoming-labs',
    indexLabel: '06',
    label: 'Special Worlds',
    shortLabel: 'Special Worlds',
    status: 'Upcoming',
    sprintTag: 'Upcoming · Special Worlds',
    launchable: false,
    researchQuestion:
      'Three upcoming special worlds in cooperative multi-agent RL, imperfect-information reasoning, and self-governing AI communities.',
    summary:
      'Three upcoming special worlds exploring cooperative swarms, imperfect-information poker, and self-governing AI communities.',
    architectureSteps: [
      's³ · Scaling Swarms',
      'ReBeL · Imperfect-Info Poker',
      'AI Parliament · Self-Governing Agents',
    ],
    evaluationProtocol:
      'Explores cooperative multi-agent scaling, recursive belief-based reasoning under imperfect information, and self-governing agent institutions.',
    metricSlots: [
      { label: 's³ · Scaling Swarms', value: 'Upcoming' },
      { label: 'ReBeL · Poker', value: 'Upcoming' },
      { label: 'AI Parliament', value: 'Upcoming' },
    ],
    releaseNote: 'Upcoming special worlds.',
  },
];

export function getWorldById(id: WorldId): WorldEntry {
  return (
    WORLD_REGISTRY.find((w) => w.id === id) ?? WORLD_REGISTRY[0]
  );
}
