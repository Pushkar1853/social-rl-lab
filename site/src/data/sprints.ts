import type { SprintItem } from './types';

export const EXPERIMENTAL_PROGRAMME: readonly SprintItem[] = [
  {
    number: '01',
    title: 'KL-regularized RL',
    question: 'How does policy divergence affect learned behaviour?',
    scope:
      'KL-penalized reinforcement learning fine-tuning on Qwen2.5-1.5B-Instruct, automated evaluator harness, and LLM-judge failure analysis.',
    status: 'PLANNED',
  },
  {
    number: '02',
    title: 'Offline RL vs DPO',
    question: 'How do training objectives change preference learning?',
    scope:
      'Direct comparison of offline RL from preference feedback against Direct Preference Optimization, with probes for evaluation gaming.',
    status: 'PLANNED',
  },
  {
    number: '03',
    title: 'Multi-agent social influence',
    question: 'How does agreement spread between agents?',
    scope:
      'Counterfactual KL social influence objectives in sequential social dilemmas to measure emergent coordination and conformity.',
    status: 'PLANNED',
  },
  {
    number: '04',
    title: 'Automated red-teaming',
    question: 'Which failure modes can automated adversaries expose?',
    scope:
      'Adversarial environment generation and an automated red-teaming pipeline targeting sycophancy and specification failures.',
    status: 'PLANNED',
  },
] as const;
