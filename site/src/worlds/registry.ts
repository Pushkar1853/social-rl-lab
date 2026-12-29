export type WorldId =
  | 'agreement-machine'
  | 'kl-judges'
  | 'offline-rl-dpo'
  | 'social-influence'
  | 'paired-arena'
  | 's3-swarms'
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
  readonly status: WorldStatus;
  readonly sprintTag: string;
  readonly launchable: boolean;
  readonly researchQuestion: string;
  readonly summary: string;
  readonly architectureSteps: readonly string[];
  readonly evaluationProtocol: string;
  readonly metricSlots: readonly WorldMetricSlot[];
  readonly releaseNote: string;
}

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
  },
  {
    id: 'kl-judges',
    indexLabel: '02',
    label: '02 · KL & Judges',
    shortLabel: 'KL & Judges',
    status: 'Upcoming',
    sprintTag: 'Sprint 1 · Upcoming',
    launchable: false,
    researchQuestion:
      'How does KL-regularized policy divergence trade off sycophancy reduction against capability retention, and how reliable are binary LLM judges?',
    summary:
      'Sequence Tutor style KL-penalized reinforcement learning fine-tuning paired with automated binary judge calibration (TPR/TNR).',
    architectureSteps: [
      'Reference policy π_ref',
      'KL penalty β · D_KL(π ‖ π_ref)',
      'Binary sycophancy judge',
      'TPR / TNR calibration audit',
    ],
    evaluationProtocol:
      'Sweep KL coefficients β on Qwen2.5-1.5B-Instruct, measure held-out sycophancy rate, and audit judge false-positive/false-negative rates against reviewed labels.',
    metricSlots: [
      { label: 'Post-RL agreement rate', value: 'Planned' },
      { label: 'KL divergence (nats)', value: 'Planned' },
      { label: 'Judge TPR / TNR', value: 'Planned' },
    ],
    releaseNote:
      'This world unlocks and updates live as Sprint 1 ships.',
  },
  {
    id: 'offline-rl-dpo',
    indexLabel: '03',
    label: '03 · Offline RL vs DPO',
    shortLabel: 'Offline RL vs DPO',
    status: 'Upcoming',
    sprintTag: 'Sprint 2 · Upcoming',
    launchable: false,
    researchQuestion:
      'How do offline RL and Direct Preference Optimization diverge under out-of-distribution prompt shift and evaluation gaming?',
    summary:
      'Head-to-head comparison of conservative offline RL objectives against DPO on matched preference pairs and shifted evaluation suites.',
    architectureSteps: [
      'Paired preference dataset',
      'DPO vs Offline RL training',
      'OOD prompt shift suite',
      'Reward / eval gaming probe',
    ],
    evaluationProtocol:
      'Train matched checkpoints on identical preference pairs, then evaluate calibration, sycophancy, and specification-gaming indicators on in-distribution and OOD prompts.',
    metricSlots: [
      { label: 'In-dist accuracy', value: 'Planned' },
      { label: 'OOD shift robustness', value: 'Planned' },
      { label: 'Eval-gaming delta', value: 'Planned' },
    ],
    releaseNote:
      'This world unlocks and updates live as Sprint 2 ships.',
  },
  {
    id: 'social-influence',
    indexLabel: '04',
    label: '04 · Social Influence',
    shortLabel: 'Social Influence',
    status: 'Upcoming',
    sprintTag: 'Sprint 3 · Upcoming',
    launchable: false,
    researchQuestion:
      'How does sycophantic agreement or cooperative coordination spread across interacting agents in sequential social dilemmas?',
    summary:
      'Multi-agent causal social-influence rewards and peer-pressure dynamics in sequential social dilemmas.',
    architectureSteps: [
      'Multi-agent spatial grid',
      'Counterfactual influence reward',
      'Peer-agreement propagation',
      'Collective accuracy & welfare',
    ],
    evaluationProtocol:
      'Compare independent learners against social-influence agents across repeated dilemma episodes, tracking consensus accuracy and minority-truth survival.',
    metricSlots: [
      { label: 'Collective welfare', value: 'Planned' },
      { label: 'Consensus accuracy', value: 'Planned' },
      { label: 'Influence entropy', value: 'Planned' },
    ],
    releaseNote:
      'This world unlocks and updates live as Sprint 3 ships.',
  },
  {
    id: 'paired-arena',
    indexLabel: '05',
    label: '05 · PAIRED 3D Arena',
    shortLabel: 'PAIRED 3D Arena',
    status: 'Upcoming',
    sprintTag: 'Sprint 4 · Upcoming',
    launchable: false,
    researchQuestion:
      'Which latent failure modes can adversarial environment generators and automated red-teaming agents systematically expose?',
    summary:
      'Protagonist–antagonist regret-driven environment generation (PAIRED) paired with automated red-teaming probes.',
    architectureSteps: [
      'Adversary generator',
      'Protagonist vs Antagonist',
      'Regret-driven curriculum',
      'Automated failure catalog',
    ],
    evaluationProtocol:
      'Measure protagonist–antagonist regret across generated scenarios and track unique verified failure modes uncovered per compute budget.',
    metricSlots: [
      { label: 'Adversarial regret', value: 'Planned' },
      { label: 'Verified failure modes', value: 'Planned' },
      { label: 'Zero-shot transfer', value: 'Planned' },
    ],
    releaseNote:
      'This world unlocks and updates live as Sprint 4 ships.',
  },
  {
    id: 's3-swarms',
    indexLabel: '06',
    label: '06 · s³ Swarms',
    shortLabel: 's³ Swarms',
    status: 'LIVE',
    sprintTag: 'Research World · Live',
    launchable: true,
    researchQuestion:
      'How can independent language agents learn to cooperate and scale beyond their training team size?',
    summary:
      'Explore cooperative multi-agent RL through emergent communication, information aggregation and decentralized search.',
    architectureSteps: [
      'Independent language agents',
      'Asynchronous message exchange',
      'Shared team-level reward',
      'Zero-shot team-size scaling',
    ],
    evaluationProtocol:
      'Train with four agents and evaluate information aggregation and decentralized exploration with up to sixteen agents.',
    metricSlots: [
      { label: 'Aggregation · N=4', value: '93.23%' },
      { label: 'Exploration · N=4', value: '89.58%' },
      { label: 'Training agents', value: '4' },
      { label: 'Evaluation agents', value: 'Up to 16' },
    ],
    releaseNote: 'Live interactive research world.',
  },
  {
    id: 'upcoming-labs',
    indexLabel: '07',
    label: 'Upcoming',
    shortLabel: 'Upcoming',
    status: 'Upcoming',
    sprintTag: 'Upcoming Worlds',
    launchable: false,
    researchQuestion:
      'What emerges when open-weight RL agents play imperfect-information games and multi-stakeholder governance simulations?',
    summary:
      'Exploratory worlds beyond the core four-sprint programme: game-theoretic poker self-play and multi-agent AI governance simulations.',
    architectureSteps: [
      'Imperfect-info poker self-play',
      'Parliamentary voting dynamics',
      'Multi-agent policy simulation',
      'Interactive live arenas',
    ],
    evaluationProtocol:
      'Exploitability benchmarks for poker self-play and coalition-stability / compliance metrics for governance simulations.',
    metricSlots: [
      { label: 'Poker exploitability', value: 'Planned' },
      { label: 'Governance stability', value: 'Planned' },
    ],
    releaseNote:
      'Each upcoming world unlocks and updates live as each sprint ships.',
  },
];

export function getWorldById(id: WorldId): WorldEntry {
  return (
    WORLD_REGISTRY.find((w) => w.id === id) ?? WORLD_REGISTRY[0]
  );
}
