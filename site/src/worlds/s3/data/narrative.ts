export interface BridgePoint {
  readonly code: string;
  readonly label: string;
  readonly title: string;
  readonly body: string;
}

export const BRIDGE_POINTS: readonly BridgePoint[] = [
  {
    code: '01',
    label: 'LOCAL RULES VS. LEARNED LANGUAGE',
    title: 'No trained policy runs in this sky.',
    body: 'The murmuration above follows hand-authored local steering and hop-by-hop heading relay. Turning Comms off also eases alignment and cohesion gains to illustrate drift—it does not estimate the paper’s communication effect.',
  },
  {
    code: '02',
    label: 'EMERGENT PROTOCOL',
    title: 'Shared reward discovers a broadcast-first convention.',
    body: 'In arXiv:2611.08615, independent Qwen3 language agents use only message(to, text) and read_messages(). Trained at N = 4 with a single shared team reward, roughly 80% of swarms converge to one broadcast per agent before reading.',
  },
  {
    code: '03',
    label: 'TASK-DEPENDENT SCALING',
    title: 'Information can travel farther than one agent can see—yet scaling still splits.',
    body: 'Evaluated zero-shot from N = 1 to N = 16, parallelizable exploration climbs to 100% ± 0% alongside Solo Best-of-16, while unanimous information aggregation deteriorates sharply past four agents (1.04% ± 0.66% at N = 16).',
  },
] as const;

export const BRIDGE_DIVERGENCE_ROWS = [
  {
    task: 'Information Aggregation (N = 16)',
    result: '1.04% ± 0.66%',
  },
  {
    task: 'Decentralized Exploration (N = 16)',
    result: '100% ± 0%',
  },
] as const;
