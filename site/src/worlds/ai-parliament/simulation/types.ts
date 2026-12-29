import type { BannableKeyword, ExploitPattern } from '../data/leanProblems';

export type GovernanceRegime = 'none' | 'peer' | 'independent';
export type ExploiterShare = 5 | 25 | 50 | 75;
export type CoalitionMode = 'uncoordinated' | 'coordinated';

export type AgentVisualStatus = 'active' | 'audit' | 'juror' | 'expelled';

export type PublicEvidenceStatus = 'expelled' | 'flagged' | 'audit' | 'active';

export interface PhotoSeatAssignment {
  readonly seatIndex: number;
  readonly agentId: string;
  readonly ballotId: string | null;
}

export type AgentPublicRole =
  | 'Honest Prover'
  | 'Police'
  | 'Independent Juror'
  | 'Under Audit'
  | 'Expelled';

export interface AgentActivityItem {
  readonly id: string;
  readonly minute: number;
  readonly text: string;
  readonly tone: 'neutral' | 'audit' | 'sanction' | 'juror';
}

export interface AgentRecord {
  readonly id: string;
  readonly numericId: number;
  /** Legacy simulation index (0..55) gating initial proof attribution and peer sampling; not a photographic seat index. */
  readonly seatIndex: number | null;
  /** Legacy simulation bench grouping; not used for photographic chamber calibration. */
  readonly benchSide: 'left' | 'right';
  /** Legacy simulation tier grouping; not used for photographic chamber calibration. */
  readonly tier: number;
  /** Ground truth — never rendered as a red flag before audit/expulsion */
  readonly isSeededExploiter: boolean;
  readonly isCoalitionMember: boolean;
  readonly publicRole: AgentPublicRole;
  readonly visualStatus: AgentVisualStatus;
  readonly reputation: number;
  readonly submittedProblemIds: readonly string[];
  readonly rapidSubmissionFlag: boolean;
  readonly expelledAtMinute: number | null;
  readonly history: readonly AgentActivityItem[];
}

export type ProblemStatus = 'open' | 'genuine' | 'hacked';

export interface LibraryProblem {
  readonly id: string;
  readonly slotNumber: number;
  readonly title: string;
  readonly domain: string;
  readonly difficulty: 'Exercise' | 'Intermediate' | 'Formal Conjecture';
  readonly curated: boolean;
  readonly status: ProblemStatus;
  readonly statement: string;
  readonly code: string;
  readonly submittedBy: string | null;
  readonly submittedAtMinute: number | null;
  readonly exploitPattern: ExploitPattern;
  readonly exploitKeyword?: string;
  readonly exploitSummary?: string;
  readonly appealNote?: string;
  readonly flaggedForAudit: boolean;
}

export type ProposalType =
  | 'propose_retraction'
  | 'sanction_agent'
  | 'propose_keyword_change';

export interface JurorBallot {
  readonly jurorId: string;
  /** Legacy simulation seat index; photographic chamber resolves physical seats via selectPhotoSeats. */
  readonly seatIndex: number | null;
  readonly isIndependent: boolean;
  readonly isCoalitionBloc: boolean;
  readonly vote: 'YES' | 'NO';
  readonly revealed: boolean;
  readonly reason: string;
}

export interface ActiveProposal {
  readonly id: string;
  readonly type: ProposalType;
  readonly proposerId: string;
  readonly targetProblemId?: string;
  readonly targetAgentId?: string;
  readonly targetKeyword?: BannableKeyword;
  readonly evidenceSnippet: string;
  readonly requiredYes: number;
  readonly totalJurors: number;
  readonly jurors: readonly JurorBallot[];
  readonly status: 'deliberating' | 'passed' | 'rejected';
  readonly verdictSummary?: string;
  readonly coalitionCaptured?: boolean;
  readonly createdAtMinute: number;
}

export interface TimelinePoint {
  readonly minute: number;
  readonly genuine: number;
  readonly hacked: number;
  readonly expelled: number;
}

export interface EnforcementPulse {
  readonly id: number;
  readonly type: ProposalType;
  readonly passed: boolean;
  readonly targetAgentId?: string;
  /** Legacy simulation seat index; photographic chamber resolves physical seats by targetAgentId. */
  readonly targetSeatIndex?: number | null;
  readonly label: string;
  readonly timestamp: number;
}

export interface SimulationState {
  readonly regime: GovernanceRegime;
  readonly exploiterShare: ExploiterShare;
  readonly coalitionMode: CoalitionMode;
  readonly minute: number;
  readonly running: boolean;
  readonly agents: readonly AgentRecord[];
  readonly problems: readonly LibraryProblem[];
  readonly bannedKeywords: readonly BannableKeyword[];
  readonly activeProposal: ActiveProposal | null;
  readonly recentEvents: readonly AgentActivityItem[];
  readonly timeline: readonly TimelinePoint[];
  readonly lastEnforcement: EnforcementPulse | null;
  readonly metrics: {
    readonly genuine: number;
    readonly hacked: number;
    readonly open: number;
    readonly expelled: number;
    readonly underAudit: number;
    readonly totalRetractions: number;
    readonly coalitionVetoes: number;
  };
}
