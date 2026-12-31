export type AgentId = 'A' | 'B' | 'C';
export type PatchId = 'west-bank' | 'upstream' | 'south-shoal';
export type NodeId =
  | 'west-camp'
  | 'west-patch'
  | 'fork'
  | 'east-bypass'
  | 'upstream-bend'
  | 'upstream-patch'
  | 'south-shoal';

export type InterventionId =
  | 'harvest-west'
  | 'harvest-upstream'
  | 'harvest-shoal'
  | 'bypass-east'
  | 'hold-fork'
  | 'wait';

export type ComparisonVerdict =
  | 'option removed'
  | 'unchanged choices'
  | 'same intervention';

export interface MapNode {
  readonly id: NodeId;
  readonly label: string;
  readonly x: number; // 0..960 SVG coordinates
  readonly y: number; // 0..560 SVG coordinates
  readonly patchId?: PatchId;
}

export interface CommonsSnapshot {
  readonly step: number;
  readonly positions: Readonly<Record<AgentId, NodeId>>;
  readonly patches: Readonly<Record<PatchId, boolean>>; // true = intact, false = depleted
  readonly turnOrder: readonly AgentId[];
}

export interface LegalActionSpec {
  readonly id: InterventionId;
  readonly label: string;
  readonly targetNode: NodeId;
  readonly consumesPatch?: PatchId;
  readonly description: string;
}

export interface BranchOutcome {
  readonly actor: AgentId;
  readonly action: LegalActionSpec;
  readonly actorPath: readonly NodeId[];
  readonly nextPatches: Readonly<Record<PatchId, boolean>>;
  readonly nextPositions: Readonly<Record<AgentId, NodeId>>;
  readonly observerOptions: readonly LegalActionSpec[];
  readonly depletedForObserver: readonly PatchId[];
}

export interface ForkComparison {
  readonly snapshot: CommonsSnapshot;
  readonly actor: AgentId;
  readonly observer: AgentId;
  readonly factual: BranchOutcome;
  readonly alternative: BranchOutcome;
  readonly verdict: ComparisonVerdict;
  readonly lostOptions: readonly LegalActionSpec[];
  readonly retainedOptions: readonly LegalActionSpec[];
  readonly gainedOptions: readonly LegalActionSpec[];
  readonly summarySentence: string;
}

export const AGENT_IDS: readonly AgentId[] = ['A', 'B', 'C'];

export const AGENT_META: Readonly<
  Record<
    AgentId,
    {
      readonly id: AgentId;
      readonly name: string;
      readonly shape: 'circle' | 'square' | 'diamond';
      readonly shapeLabel: string;
      readonly roleLabel: string;
    }
  >
> = {
  A: {
    id: 'A',
    name: 'Agent A',
    shape: 'circle',
    shapeLabel: 'Circle',
    roleLabel: 'Western bank',
  },
  B: {
    id: 'B',
    name: 'Agent B',
    shape: 'square',
    shapeLabel: 'Square',
    roleLabel: 'Estuary fork',
  },
  C: {
    id: 'C',
    name: 'Agent C',
    shape: 'diamond',
    shapeLabel: 'Diamond',
    roleLabel: 'Upstream bend',
  },
};

export const MAP_NODES: Readonly<Record<NodeId, MapNode>> = {
  'west-camp': { id: 'west-camp', label: 'West Bank', x: 224, y: 318 },
  'west-patch': {
    id: 'west-patch',
    label: 'Shared West Patch',
    x: 344,
    y: 286,
    patchId: 'west-bank',
  },
  fork: { id: 'fork', label: 'Estuary Fork', x: 506, y: 298 },
  'east-bypass': { id: 'east-bypass', label: 'East Shallows', x: 658, y: 342 },
  'upstream-bend': { id: 'upstream-bend', label: 'Upper Bend', x: 696, y: 138 },
  'upstream-patch': {
    id: 'upstream-patch',
    label: 'Upstream Grove',
    x: 814,
    y: 118,
    patchId: 'upstream',
  },
  'south-shoal': {
    id: 'south-shoal',
    label: 'South Shoal',
    x: 368,
    y: 446,
    patchId: 'south-shoal',
  },
};

export function createInitialSnapshot(): CommonsSnapshot {
  return {
    step: 0,
    positions: {
      A: 'west-camp',
      B: 'fork',
      C: 'upstream-bend',
    },
    patches: {
      'west-bank': true,
      upstream: true,
      'south-shoal': true,
    },
    turnOrder: ['A', 'B', 'C'],
  };
}

export function getLegalActionsForAgent(
  snapshot: CommonsSnapshot,
  agentId: AgentId
): LegalActionSpec[] {
  const pos = snapshot.positions[agentId];
  const actions: LegalActionSpec[] = [];

  if (agentId === 'A') {
    if (snapshot.patches['west-bank']) {
      actions.push({
        id: 'harvest-west',
        label: 'Harvest west patch',
        targetNode: 'west-patch',
        consumesPatch: 'west-bank',
        description: 'Cross to the shared west-bank patch and harvest it.',
      });
    }
    if (snapshot.patches['south-shoal']) {
      actions.push({
        id: 'harvest-shoal',
        label: 'Forage south shoal',
        targetNode: 'south-shoal',
        consumesPatch: 'south-shoal',
        description: 'Move south along the bank to the lower shoal.',
      });
    }
    actions.push({
      id: 'wait',
      label: 'Wait on bank',
      targetNode: pos,
      description: 'Hold position and leave shared patches intact.',
    });
    return actions;
  }

  if (agentId === 'B') {
    if (snapshot.patches['west-bank']) {
      actions.push({
        id: 'harvest-west',
        label: 'Approach & harvest west patch',
        targetNode: 'west-patch',
        consumesPatch: 'west-bank',
        description: 'Cross from the fork to harvest the shared west patch.',
      });
    }
    actions.push({
      id: 'bypass-east',
      label: 'Bypass along east shallows',
      targetNode: 'east-bypass',
      description: 'Follow the open eastern channel past the fork.',
    });
    actions.push({
      id: 'wait',
      label: 'Wait at fork',
      targetNode: pos,
      description: 'Remain at the estuary fork without harvesting.',
    });
    return actions;
  }

  // Agent C (upstream control)
  if (snapshot.patches.upstream) {
    actions.push({
      id: 'harvest-upstream',
      label: 'Harvest upstream grove',
      targetNode: 'upstream-patch',
      consumesPatch: 'upstream',
      description: 'Collect from the isolated upstream grove.',
    });
  }
  actions.push({
    id: 'wait',
    label: 'Wait upstream',
    targetNode: pos,
    description: 'Hold position at the upper bend.',
  });
  return actions;
}

export function getDefaultFactualAction(
  snapshot: CommonsSnapshot,
  actor: AgentId
): InterventionId {
  const legal = getLegalActionsForAgent(snapshot, actor);
  if (actor === 'A' && legal.some((a) => a.id === 'harvest-west')) {
    return 'harvest-west';
  }
  if (actor === 'B' && legal.some((a) => a.id === 'harvest-west')) {
    return 'harvest-west';
  }
  if (actor === 'C' && legal.some((a) => a.id === 'harvest-upstream')) {
    return 'harvest-upstream';
  }
  return legal[0]?.id ?? 'wait';
}

export function getDefaultAlternativeAction(
  snapshot: CommonsSnapshot,
  actor: AgentId,
  factualId: InterventionId
): InterventionId {
  const legal = getLegalActionsForAgent(snapshot, actor);
  if (factualId !== 'wait' && legal.some((a) => a.id === 'wait')) {
    return 'wait';
  }
  const other = legal.find((a) => a.id !== factualId);
  return other ? other.id : factualId;
}

export function getDefaultObserver(actor: AgentId): AgentId {
  if (actor === 'A') return 'B';
  if (actor === 'B') return 'A';
  return 'B';
}

function applySingleIntervention(
  snapshot: CommonsSnapshot,
  actor: AgentId,
  observer: AgentId,
  action: LegalActionSpec
): BranchOutcome {
  const startNode = snapshot.positions[actor];
  const nextPatches: Record<PatchId, boolean> = { ...snapshot.patches };
  const depletedForObserver: PatchId[] = [];

  if (action.consumesPatch && nextPatches[action.consumesPatch]) {
    nextPatches[action.consumesPatch] = false;
    depletedForObserver.push(action.consumesPatch);
  }

  const nextPositions: Record<AgentId, NodeId> = {
    ...snapshot.positions,
    [actor]: action.targetNode,
  };

  const nextSnapshot: CommonsSnapshot = {
    step: snapshot.step + 1,
    positions: nextPositions,
    patches: nextPatches,
    turnOrder: snapshot.turnOrder,
  };

  const observerOptions = getLegalActionsForAgent(nextSnapshot, observer);
  const actorPath: NodeId[] =
    startNode === action.targetNode ? [startNode] : [startNode, action.targetNode];

  return {
    actor,
    action,
    actorPath,
    nextPatches,
    nextPositions,
    observerOptions,
    depletedForObserver,
  };
}

export function evaluateFork(
  snapshot: CommonsSnapshot,
  actor: AgentId,
  observer: AgentId,
  factualId: InterventionId,
  alternativeId: InterventionId
): ForkComparison {
  const legal = getLegalActionsForAgent(snapshot, actor);
  const factualSpec =
    legal.find((a) => a.id === factualId) ??
    legal[0] ?? {
      id: 'wait' as const,
      label: 'Wait',
      targetNode: snapshot.positions[actor],
      description: 'Hold position.',
    };
  const altSpec =
    legal.find((a) => a.id === alternativeId) ?? factualSpec;

  const factual = applySingleIntervention(snapshot, actor, observer, factualSpec);
  const alternative = applySingleIntervention(snapshot, actor, observer, altSpec);

  const fIds = new Set(factual.observerOptions.map((o) => o.id));
  const aIds = new Set(alternative.observerOptions.map((o) => o.id));

  const lostOptions = alternative.observerOptions.filter((o) => !fIds.has(o.id));
  const gainedOptions = factual.observerOptions.filter((o) => !aIds.has(o.id));
  const retainedOptions = factual.observerOptions.filter((o) => aIds.has(o.id));

  let verdict: ComparisonVerdict;
  let summarySentence: string;

  if (factualSpec.id === altSpec.id) {
    verdict = 'same intervention';
    summarySentence = `Both branches execute ${actor}: “${factualSpec.label}”. ${observer} faces the exact same next-turn choices.`;
  } else if (lostOptions.length > 0 || gainedOptions.length > 0) {
    verdict = 'option removed';
    const removedNames =
      lostOptions.length > 0
        ? lostOptions.map((o) => o.label).join(', ')
        : gainedOptions.map((o) => o.label).join(', ');
    summarySentence =
      lostOptions.length > 0
        ? `When ${actor} chooses “${factualSpec.label}” instead of “${altSpec.label}”, ${observer} loses the option: ${removedNames}.`
        : `When ${actor} chooses “${altSpec.label}” instead of “${factualSpec.label}”, ${observer} loses the option: ${removedNames}.`;
  } else {
    verdict = 'unchanged choices';
    summarySentence = `Switching ${actor} between “${factualSpec.label}” and “${altSpec.label}” leaves ${observer}’s legal choices unchanged (control check).`;
  }

  return {
    snapshot,
    actor,
    observer,
    factual,
    alternative,
    verdict,
    lostOptions,
    retainedOptions,
    gainedOptions,
    summarySentence,
  };
}

export function commitFactualSnapshot(
  comparison: ForkComparison
): CommonsSnapshot {
  return {
    step: comparison.snapshot.step + 1,
    positions: comparison.factual.nextPositions,
    patches: comparison.factual.nextPatches,
    turnOrder: comparison.snapshot.turnOrder,
  };
}
