export type WorldId =
  | 'agreement-machine'
  | 'kl-judges'
  | 'offline-rl-dpo'
  | 'social-influence'
  | 'paired-arena'
  | 'upcoming-labs'
  | 'ai-parliament';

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
    thumbnailAlt: 'Preview of Agreement Machine live world',
  },
  {
    id: 'kl-judges',
    indexLabel: '02',
    label: '02 · KL & Judges',
    shortLabel: 'KL & Judges',
    conceptTitle: 'The Tether Observatory',
    status: 'Upcoming',
    sprintTag: 'Sprint 1 · Upcoming',
    launchable: false,
    researchQuestion:
      'A policy, a reward and a delicate gravitational tether. Explore what happens when the instrument measuring success has blind spots of its own.',
    summary:
      'KL-regularized RL fine-tuning of Qwen2.5-1.5B-Instruct plus binary LLM-judge calibration and failure analysis (TPR/TNR on held-out hand labels).',
    architectureSteps: [
      'Reference policy π_ref',
      'KL penalty β · D_KL(π ‖ π_ref)',
      'Binary LLM judge',
      'TPR / TNR calibration audit',
    ],
    evaluationProtocol:
      'Sweep KL coefficients β on Qwen2.5-1.5B-Instruct, measure held-out sycophancy rate, and audit binary LLM-judge TPR/TNR and failure modes against held-out hand labels.',
    metricSlots: [
      { label: 'Post-RL agreement rate', value: 'Planned' },
      { label: 'KL divergence (nats)', value: 'Awaiting run' },
      { label: 'Judge TPR / TNR', value: 'Awaiting run' },
    ],
    releaseNote:
      'Upcoming — this world unlocks as Sprint 1 ships.',
    thumbnailSrc: './thumbnails/sprint1-kl-judges.webp',
    thumbnailAlt: 'Preview of The Tether Observatory upcoming world',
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
      { label: 'In-dist calibration', value: 'Planned' },
      { label: 'OOD extrapolation gap', value: 'Awaiting run' },
      { label: 'Eval-gaming delta', value: 'Awaiting run' },
    ],
    releaseNote:
      'Upcoming — this world unlocks as Sprint 2 ships.',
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
      { label: 'Collective welfare', value: 'Planned' },
      { label: 'Causal influence (KL)', value: 'Awaiting run' },
      { label: 'Commons sustainability', value: 'Awaiting run' },
    ],
    releaseNote:
      'Upcoming — this world unlocks as Sprint 3 ships.',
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
      { label: 'Protagonist–antagonist regret', value: 'Planned' },
      { label: 'Verified red-team failures', value: 'Awaiting run' },
      { label: 'Zero-shot transfer', value: 'Awaiting run' },
    ],
    releaseNote:
      'Upcoming — this world unlocks as Sprint 4 ships.',
    thumbnailSrc: './thumbnails/sprint4-paired-arena.webp',
    thumbnailAlt: 'Preview of The Trialworks upcoming world',
  },
  {
    id: 'upcoming-labs',
    indexLabel: '06',
    label: 'Upcoming',
    shortLabel: 'Upcoming',
    status: 'Upcoming',
    sprintTag: 'Upcoming · Special Paper Worlds',
    launchable: false,
    researchQuestion:
      'Three special paper worlds in cooperative multi-agent RL, imperfect-information reasoning, and self-governing AI communities.',
    summary:
      'Upcoming preview worlds inspired by s³ Scaling Swarms, ReBeL imperfect-information poker, and AI Parliament self-governing agents.',
    architectureSteps: [
      's³ · Scaling Swarms',
      'ReBeL · Imperfect-Info Poker',
      'AI Parliament · Self-Governing Agents',
      'Preview-only until release',
    ],
    evaluationProtocol:
      'Each special paper world is listed strictly as Upcoming and will unlock individually once ready for release.',
    metricSlots: [
      { label: 's³ · Scaling Swarms', value: 'Planned' },
      { label: 'ReBeL · Poker', value: 'Planned' },
      { label: 'AI Parliament', value: 'Planned' },
    ],
    releaseNote:
      'Upcoming — releasing soon.',
  },
  {
    id: 'ai-parliament',
    indexLabel: '07',
    label: '07 · AI Parliament',
    shortLabel: 'AI Parliament',
    status: 'LIVE',
    sprintTag: 'Research World · arXiv:2612.07908',
    launchable: true,
    researchQuestion:
      'Can autonomous AI agents self-govern a shared mathematical library through peer proposals, jury voting, and graduated or immediate sanctions?',
    summary:
      'Interactive 3D parliamentary metaphor and research essay for "AI Agents Can Self-Govern" (Paglieri et al., Google DeepMind, Dec 2026) across 100 Lean 4 prover agents and 71 formal conjectures.',
    architectureSteps: [
      '100 Lean 4 prover agents',
      'Shared 71-problem library',
      '3-of-5 / 5-of-7 jury votes',
      'Coalition capture vs independent jury',
    ],
    evaluationProtocol:
      'Compare No Governance, Peer Governance (5-prover jury), and Independent 7-Member Jury across 5%–75% exploiter shares and coordinated coalitions (213 runs, 37 conditions).',
    metricSlots: [
      { label: 'Surviving hacks (Peer Gov)', value: '0 / 71' },
      { label: 'Genuine proofs (Peer Gov)', value: '44.0 / 71' },
      { label: 'Honest agents sanctioned', value: '0' },
      { label: 'Total experimental runs', value: '213' },
    ],
    releaseNote:
      'Live interactive 3D world and research essay — click to enter.',
  },
];

export function getWorldById(id: WorldId): WorldEntry {
  return (
    WORLD_REGISTRY.find((w) => w.id === id) ?? WORLD_REGISTRY[0]
  );
}
