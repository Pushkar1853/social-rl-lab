export interface NarrativeBeat {
  readonly index: number;
  readonly code: string;
  readonly title: string;
  readonly lead: string;
  readonly body: string;
  readonly callout?: string;
  readonly cohortSize: number;
  readonly startProgress: number;
  readonly endProgress: number;
  readonly divergenceTable?: readonly {
    readonly task: string;
    readonly result: string;
  }[];
}

export const NARRATIVE_BEATS: readonly NarrativeBeat[] = [
  {
    index: 0,
    code: '01',
    title: 'Alone',
    lead: "Each agent knows something the others don't.",
    body: 'Inside the chamber, 288 simulated agents drift autonomously while four highlighted agents hold distinct private observations. Without communication, every agent can only reason over its own fragment.',
    cohortSize: 4,
    startProgress: 0,
    endProgress: 0.2,
  },
  {
    index: 1,
    code: '02',
    title: 'Discovery',
    lead: 'A message turns private knowledge into shared information.',
    body: 'Each agent has access to just two asynchronous communication tools: message(to, text) and read_messages(). Early direct exchanges begin linking isolated observations across the cohort.',
    cohortSize: 4,
    startProgress: 0.2,
    endProgress: 0.4,
  },
  {
    index: 2,
    code: '03',
    title: 'A language emerges',
    lead: 'No communication protocol was prescribed. A common strategy emerged.',
    body: 'Through reinforcement learning alone, agents abandon slow pairwise chatter and discover a clean broadcast-first convention—sharing their private value once before reading their inbox.',
    callout:
      'Paper finding (arXiv:2611.08615): approximately 80% of s³ swarms converge to one broadcast per agent before reading.',
    cohortSize: 4,
    startProgress: 0.4,
    endProgress: 0.6,
  },
  {
    index: 3,
    code: '04',
    title: 'Shared success',
    lead: 'Every agent must solve the problem. Every agent shares the reward.',
    body: 'With a single shared team reward, withholding information hurts everyone equally. Local coordination strengthens until all four agents independently reconstruct the exact same complete sorted list.',
    cohortSize: 4,
    startProgress: 0.6,
    endProgress: 0.8,
  },
  {
    index: 4,
    code: '05',
    title: 'Scale',
    lead: 'More agents can mean more intelligence. Or more coordination overhead.',
    body: 'Trained solely at N = 4, s³ swarms are evaluated zero-shot from N = 1 up to N = 16. Whether scaling succeeds or collapses depends on the underlying structure of the task.',
    cohortSize: 16,
    startProgress: 0.8,
    endProgress: 1.0,
    divergenceTable: [
      { task: 'Information Aggregation (N = 16)', result: '1.04% ± 0.66%' },
      { task: 'Decentralized Exploration (N = 16)', result: '100% ± 0%' },
    ],
  },
] as const;

export function getBeatIndexForProgress(progress: number): number {
  const clamped = Math.max(0, Math.min(0.9999, progress));
  return Math.min(4, Math.floor(clamped * 5));
}
