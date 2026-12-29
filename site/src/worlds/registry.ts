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
    id: 'upcoming-labs',
    indexLabel: '06',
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
