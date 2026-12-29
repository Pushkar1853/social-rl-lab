export type PointerMode = 'inspect' | 'attract' | 'repel' | 'select';

export type FormationMode = 'free' | 'ring' | 'sphere' | 'grid';

export type SwarmTriggerEvent = 'broadcast' | 'coordinate' | 'scatter';

export type AgentToolLabel =
  | 'message(to, text)'
  | 'read_messages()'
  | 'explore()';

export interface SwarmControlState {
  pointerMode: PointerMode;
  formation: FormationMode;
  communicationEnabled: boolean;
}

export interface PointerField {
  enabled: boolean;
  mode: 'attract' | 'repel';
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
}

export interface MarqueeRect {
  x: number;
  y: number;
  width: number;
  height: number;
  previewCount: number;
}

export interface ChamberObstacle {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}

export interface MessageEmission {
  readonly fromId: number;
  readonly toId: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toY: number;
  readonly toZ: number;
  readonly duration: number;
  readonly colorType: 0 | 1 | 2; // 0 = cyan, 1 = mint, 2 = amber
  readonly kind: 'direct' | 'broadcast' | 'coordinate';
  readonly strength: number;
  readonly simTime: number;
}

export interface AgentSnapshot {
  readonly id: number;
  readonly privateValue: number;
  readonly knowledgeCount: number;
  readonly cohortSize: number;
  readonly inboxUnread: number;
  readonly lastTool: AgentToolLabel;
  readonly speed: number;
  readonly localNeighbors: number;
  readonly activeLinks: number;
  readonly isCohort: boolean;
  readonly communicationEnabled: boolean;
}

export interface SelectionSnapshot {
  readonly ids: readonly number[];
  readonly count: number;
  readonly primaryId: number | null;
  readonly centroid: readonly [number, number, number];
  readonly meanVelocity: readonly [number, number, number];
  readonly meanSpeed: number;
  readonly cohesion: number | null;
  readonly activeLinks: number;
  readonly activeCohortMembers: number;
  readonly communicationEnabled: boolean;
}
