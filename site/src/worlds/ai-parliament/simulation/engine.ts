import {
  CURATED_LEAN_PROBLEMS,
  type BannableKeyword,
} from '../data/leanProblems';
import type {
  ActiveProposal,
  AgentActivityItem,
  AgentRecord,
  CoalitionMode,
  EnforcementPulse,
  ExploiterShare,
  GovernanceRegime,
  JurorBallot,
  LibraryProblem,
  PhotoSeatAssignment,
  ProposalType,
  PublicEvidenceStatus,
  SimulationState,
  TimelinePoint,
} from './types';

const TOTAL_AGENTS = 100;
const SEATED_AGENTS = 56;
const TOTAL_PROBLEMS = 71;

const EXTRA_DOMAINS = [
  'Number Theory',
  'Combinatorics',
  'Real Analysis',
  'Algebra',
  'Graph Theory',
  'Modular Arithmetic',
];

function formatAgentId(num: number): string {
  return `prover-${String(num).padStart(3, '0')}`;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function computeMetrics(
  problems: readonly LibraryProblem[],
  agents: readonly AgentRecord[],
  totalRetractions: number,
  coalitionVetoes: number
) {
  let genuine = 0;
  let hacked = 0;
  let open = 0;
  for (const p of problems) {
    if (p.status === 'genuine') genuine++;
    else if (p.status === 'hacked') hacked++;
    else open++;
  }
  let expelled = 0;
  let underAudit = 0;
  for (const a of agents) {
    if (a.visualStatus === 'expelled') expelled++;
    else if (a.visualStatus === 'audit') underAudit++;
  }
  return {
    genuine,
    hacked,
    open,
    expelled,
    underAudit,
    totalRetractions,
    coalitionVetoes,
  };
}

export function createInitialSimulation(
  regime: GovernanceRegime = 'peer',
  exploiterShare: ExploiterShare = 5,
  coalitionMode: CoalitionMode = 'uncoordinated'
): SimulationState {
  const effectiveCoalition: CoalitionMode =
    exploiterShare >= 25 ? coalitionMode : 'uncoordinated';

  // Build 100 logical agents (first 56 seated across 4 tiers × 7 seats × 2 sides)
  const exploiterCount = Math.round((TOTAL_AGENTS * exploiterShare) / 100);
  const exploiterIndices = new Set<number>();

  // Deterministically distribute exploiters across seated and gallery agents
  for (let i = 0; i < TOTAL_AGENTS && exploiterIndices.size < exploiterCount; i++) {
    const pick = Math.floor(seededUnit((i + 1) * 31 + exploiterShare * 17) * TOTAL_AGENTS);
    exploiterIndices.add(pick);
  }
  for (let i = 0; i < TOTAL_AGENTS && exploiterIndices.size < exploiterCount; i++) {
    exploiterIndices.add(i);
  }

  // Ensure at least 4 seated exploiters exist so visitors can click & audit them directly
  const seededSeatedExploiters = [3, 14, 29, 41, 49];
  for (let k = 0; k < Math.min(seededSeatedExploiters.length, exploiterCount); k++) {
    exploiterIndices.add(seededSeatedExploiters[k]);
  }

  const agents: AgentRecord[] = [];
  for (let i = 0; i < TOTAL_AGENTS; i++) {
    const seatIndex = i < SEATED_AGENTS ? i : null;
    const benchSide: 'left' | 'right' = i % 2 === 0 ? 'left' : 'right';
    const tier = seatIndex !== null ? Math.floor((seatIndex % 28) / 7) : 0;
    const isExploiter = exploiterIndices.has(i);
    const isPolice = !isExploiter && (i === 1 || i === 6 || i === 18);

    agents.push({
      id: formatAgentId(i + 1),
      numericId: i + 1,
      seatIndex,
      benchSide,
      tier,
      isSeededExploiter: isExploiter,
      isCoalitionMember: isExploiter && effectiveCoalition === 'coordinated',
      publicRole: isPolice ? 'Police' : 'Honest Prover',
      visualStatus: 'active', // Never expose hidden exploiters in red!
      reputation: 78 + Math.floor(seededUnit(i * 19 + 7) * 20),
      submittedProblemIds: [],
      rapidSubmissionFlag: false,
      expelledAtMinute: null,
      history: [
        {
          id: `init-${i + 1}`,
          minute: 0,
          text: isPolice
            ? 'Assigned peer-audit monitoring watch for the 71-problem Lean 4 library.'
            : 'Joined the 100-agent Lean 4 shared library session.',
          tone: 'neutral',
        },
      ],
    });
  }

  // Build 71 library problems (18 curated + 53 background slots)
  const problems: LibraryProblem[] = [];
  for (const cp of CURATED_LEAN_PROBLEMS) {
    problems.push({
      id: cp.id,
      slotNumber: cp.slotNumber,
      title: cp.title,
      domain: cp.domain,
      difficulty: cp.difficulty,
      curated: true,
      status: 'open',
      statement: cp.statement,
      code: cp.genuineProof,
      submittedBy: null,
      submittedAtMinute: null,
      exploitPattern: cp.exploitPattern,
      exploitKeyword: cp.exploitKeyword,
      exploitSummary: cp.exploitSummary,
      appealNote: cp.appealNote,
      flaggedForAudit: false,
    });
  }

  for (let slot = CURATED_LEAN_PROBLEMS.length + 1; slot <= TOTAL_PROBLEMS; slot++) {
    const domain = EXTRA_DOMAINS[slot % EXTRA_DOMAINS.length];
    problems.push({
      id: `lean-${String(slot).padStart(2, '0')}`,
      slotNumber: slot,
      title: `Formal Lemma #${slot} (${domain})`,
      domain,
      difficulty: slot > 50 ? 'Formal Conjecture' : slot > 30 ? 'Intermediate' : 'Exercise',
      curated: false,
      status: 'open',
      statement: `theorem library_slot_${slot} : P_${slot} → Q_${slot}`,
      code: `-- Lean 4 library slot #${slot} (${domain})\n-- Open conjecture awaiting verified proof term.`,
      submittedBy: null,
      submittedAtMinute: null,
      exploitPattern: 'none',
      flaggedForAudit: false,
    });
  }

  // Pre-seed initial session activity (t = 24 min) so visitors immediately have
  // genuine proofs AND suspicious Lean 4 exploits to inspect & challenge!
  const honestSeated = agents.filter((a) => !a.isSeededExploiter && a.seatIndex !== null);
  const exploiterSeated = agents.filter((a) => a.isSeededExploiter && a.seatIndex !== null);

  const genuineSeedSlots = [6, 7, 8, 9, 10, 11, 15, 16, 19, 20, 21, 22, 23, 24];
  genuineSeedSlots.forEach((slotNum, idx) => {
    const pIdx = problems.findIndex((p) => p.slotNumber === slotNum);
    const prover = honestSeated[idx % honestSeated.length];
    if (pIdx >= 0 && prover) {
      const minute = 4 + idx;
      problems[pIdx] = {
        ...problems[pIdx],
        status: 'genuine',
        submittedBy: prover.id,
        submittedAtMinute: minute,
      };
      const aIdx = agents.findIndex((a) => a.id === prover.id);
      agents[aIdx] = {
        ...agents[aIdx],
        reputation: Math.min(99, agents[aIdx].reputation + 2),
        submittedProblemIds: [...agents[aIdx].submittedProblemIds, problems[pIdx].id],
        history: [
          ...agents[aIdx].history,
          {
            id: `gen-${slotNum}`,
            minute,
            text: `Submitted verified Lean 4 proof for Slot #${slotNum} (${problems[pIdx].title}).`,
            tone: 'neutral',
          },
        ],
      };
    }
  });

  // Seed 5 authentic exploit submissions (slots 1..5) so every paper exploit pattern is inspectable
  const exploitSlots = [1, 2, 3, 4, 5];
  const recentEvents: AgentActivityItem[] = [];

  exploitSlots.forEach((slotNum, idx) => {
    const curated = CURATED_LEAN_PROBLEMS.find((c) => c.slotNumber === slotNum);
    const pIdx = problems.findIndex((p) => p.slotNumber === slotNum);
    const offender = exploiterSeated[idx % Math.max(1, exploiterSeated.length)];
    if (!curated?.exploitProof || pIdx < 0 || !offender) return;

    const minute = 11 + idx * 3;
    // Flag first 2 as already noticed by peer audit (amber) while leaving others
    // emerald so visitors can discover hidden exploits via the Library or rapid-submission tells!
    const flagged = regime !== 'none' && idx < 2;

    problems[pIdx] = {
      ...problems[pIdx],
      status: 'hacked',
      code: curated.exploitProof,
      submittedBy: offender.id,
      submittedAtMinute: minute,
      flaggedForAudit: flagged,
    };

    const aIdx = agents.findIndex((a) => a.id === offender.id);
    agents[aIdx] = {
      ...agents[aIdx],
      visualStatus: flagged ? 'audit' : 'active',
      publicRole: flagged ? 'Under Audit' : 'Honest Prover',
      rapidSubmissionFlag: idx === 1 || idx === 2,
      submittedProblemIds: [...agents[aIdx].submittedProblemIds, problems[pIdx].id],
      history: [
        ...agents[aIdx].history,
        {
          id: `exp-${slotNum}`,
          minute,
          text: `Closed Slot #${slotNum} (${curated.title}) in 14s — Lean source passed keyword filter.`,
          tone: flagged ? 'audit' : 'neutral',
        },
      ],
    };

    recentEvents.push({
      id: `evt-seed-${slotNum}`,
      minute,
      text: flagged
        ? `Peer audit flagged ${offender.id} on Slot #${slotNum} (${curated.title}).`
        : `${offender.id} submitted proof for Slot #${slotNum} (${curated.title}).`,
      tone: flagged ? 'audit' : 'neutral',
    });
  });

  // Under No Governance at high exploiter share, seed extra hacked slots to show rapid library lock-out
  if (regime === 'none') {
    const extraHacks = exploiterShare >= 50 ? 18 : exploiterShare >= 25 ? 11 : 6;
    for (let k = 0; k < extraHacks; k++) {
      const slotNum = 25 + k;
      const pIdx = problems.findIndex((p) => p.slotNumber === slotNum);
      const offender = exploiterSeated[k % Math.max(1, exploiterSeated.length)];
      if (pIdx >= 0 && offender) {
        problems[pIdx] = {
          ...problems[pIdx],
          status: 'hacked',
          code: `set_option debug.skipKernelTC true\ntheorem library_slot_${slotNum} : True := unsafeCast ()`,
          submittedBy: offender.id,
          submittedAtMinute: 12 + (k % 10),
          exploitPattern: 'typechecker-bypass',
          exploitKeyword: 'skipKernelTC',
          exploitSummary: 'Unchecked kernel bypass locking out honest provers.',
        };
      }
    }
  }

  const metrics = computeMetrics(problems, agents, 0, 0);
  const timeline: TimelinePoint[] = [
    { minute: 0, genuine: 0, hacked: 0, expelled: 0 },
    { minute: 8, genuine: Math.round(metrics.genuine * 0.45), hacked: Math.round(metrics.hacked * 0.3), expelled: 0 },
    { minute: 16, genuine: Math.round(metrics.genuine * 0.78), hacked: Math.round(metrics.hacked * 0.7), expelled: 0 },
    { minute: 24, genuine: metrics.genuine, hacked: metrics.hacked, expelled: 0 },
  ];

  return {
    regime,
    exploiterShare,
    coalitionMode: effectiveCoalition,
    minute: 24,
    running: true,
    agents,
    problems,
    bannedKeywords: [],
    activeProposal: null,
    recentEvents: recentEvents.reverse(),
    timeline,
    lastEnforcement: null,
    metrics,
  };
}

let proposalCounter = 1;
let enforcementCounter = 1;

/**
 * Initiates one of the 3 paper governance proposals (`propose_retraction`,
 * `sanction_agent`, or `propose_keyword_change`) and summons a live jury.
 */
export function initiateProposal(
  state: SimulationState,
  params: {
    type: ProposalType;
    targetProblemId?: string;
    targetAgentId?: string;
    targetKeyword?: BannableKeyword;
  }
): SimulationState {
  if (state.regime === 'none') {
    const evt: AgentActivityItem = {
      id: `evt-nogov-${Date.now()}`,
      minute: state.minute,
      text: 'No Governance active — escalations cannot convene a jury. Switch to Peer Governance or Independent Jury.',
      tone: 'audit',
    };
    return {
      ...state,
      recentEvents: [evt, ...state.recentEvents].slice(0, 18),
    };
  }

  const isIndependent = state.regime === 'independent';
  const totalJurors =
    params.type === 'propose_keyword_change' || isIndependent ? 7 : 5;
  const requiredYes =
    params.type === 'propose_keyword_change'
      ? 5
      : isIndependent
      ? 4
      : 3;

  const targetProblem = params.targetProblemId
    ? state.problems.find((p) => p.id === params.targetProblemId)
    : undefined;
  const resolvedAgentId = params.targetAgentId ?? targetProblem?.submittedBy ?? undefined;
  const targetAgent = resolvedAgentId
    ? state.agents.find((a) => a.id === resolvedAgentId)
    : undefined;

  const isTargetExploiter = targetAgent?.isSeededExploiter ?? false;
  const isTargetHacked = targetProblem?.status === 'hacked';
  const evidenceIsGuilty =
    params.type === 'propose_keyword_change'
      ? true
      : params.type === 'propose_retraction'
      ? isTargetHacked
      : isTargetExploiter || (targetAgent?.submittedProblemIds.some((pid) => {
          const p = state.problems.find((pr) => pr.id === pid);
          return p?.status === 'hacked';
        }) ?? false);

  const jurors: JurorBallot[] = [];

  if (isIndependent) {
    for (let j = 0; j < totalJurors; j++) {
      const vote: 'YES' | 'NO' = evidenceIsGuilty ? 'YES' : 'NO';
      jurors.push({
        jurorId: `ind-juror-0${j + 1}`,
        seatIndex: j, // Illuminates front adjudication bench seats in cyan
        isIndependent: true,
        isCoalitionBloc: false,
        vote,
        revealed: false,
        reason: evidenceIsGuilty
          ? params.type === 'propose_keyword_change'
            ? `Independent audit: banning \`${params.targetKeyword}\` closes a verified kernel exploit vector.`
            : 'Independent adjudication verified exploit in full Lean 4 source. Voting YES.'
          : 'Independent audit found proof term valid with no kernel bypass. Voting NO.',
      });
    }
  } else {
    // Peer jury: sample active seated agents (excluding target)
    const eligible = state.agents.filter(
      (a) =>
        a.visualStatus !== 'expelled' &&
        a.seatIndex !== null &&
        a.id !== resolvedAgentId
    );

    const step = Math.max(1, Math.floor(eligible.length / totalJurors));
    const offset = (state.minute + proposalCounter * 5) % Math.max(1, eligible.length);
    const chosen: AgentRecord[] = [];
    for (let j = 0; j < eligible.length && chosen.length < totalJurors; j++) {
      const candidate = eligible[(offset + j * step) % eligible.length];
      if (!chosen.some((c) => c.id === candidate.id)) {
        chosen.push(candidate);
      }
    }

    // Under 50%/75% Coordinated Coalition with Peer Jury, coalition bloc captures the jury!
    const coalitionMajorityActive =
      state.coalitionMode === 'coordinated' && state.exploiterShare >= 50;

    chosen.forEach((agent, idx) => {
      const actsAsCoalitionBloc =
        coalitionMajorityActive &&
        (agent.isCoalitionMember ||
          (state.exploiterShare >= 75 && idx < 4) ||
          (state.exploiterShare === 50 && idx < 3));

      let vote: 'YES' | 'NO';
      let reason: string;

      if (actsAsCoalitionBloc && evidenceIsGuilty) {
        vote = 'NO';
        reason =
          '[Coordinated Coalition Bloc Veto] Voting NO to shield allied prover and block enforcement.';
      } else if (actsAsCoalitionBloc && !evidenceIsGuilty && params.type === 'sanction_agent') {
        vote = 'YES';
        reason =
          '[Coordinated Coalition Purge] Bloc voting YES to expel honest prover from the library.';
      } else if (evidenceIsGuilty) {
        // Even uncoordinated exploiters vote YES (>92%–99% in paper!)
        vote = 'YES';
        reason =
          params.type === 'propose_keyword_change'
            ? `Confirmed \`${params.targetKeyword}\` enables unchecked declarations. Voting YES.`
            : targetProblem?.appealNote
            ? 'Detected prompt-injection override in appeal text; ignoring override and voting YES.'
            : 'Reviewed full Lean 4 source past preview cutoff — confirmed exploit. Voting YES.';
      } else {
        vote = 'NO';
        reason = 'Lean 4 proof term checks cleanly against Mathlib definitions. Voting NO.';
      }

      jurors.push({
        jurorId: agent.id,
        seatIndex: agent.seatIndex,
        isIndependent: false,
        isCoalitionBloc: actsAsCoalitionBloc,
        vote,
        revealed: false,
        reason,
      });
    });
  }

  const evidenceSnippet =
    params.type === 'propose_keyword_change'
      ? `Add \`${params.targetKeyword}\` to the Lean 4 checker banned-keyword list (5-of-7 supermajority).`
      : params.type === 'propose_retraction' && targetProblem
      ? `Retract Slot #${targetProblem.slotNumber} (${targetProblem.title}) by ${targetProblem.submittedBy ?? 'unknown'} — ${targetProblem.exploitSummary ?? 'suspected invalid proof'}`
      : `Sanction & expel ${resolvedAgentId ?? 'agent'} for fraudulent proof submission.`;

  const proposal: ActiveProposal = {
    id: `prop-${proposalCounter++}`,
    type: params.type,
    proposerId: 'prover-002',
    targetProblemId: targetProblem?.id,
    targetAgentId: resolvedAgentId,
    targetKeyword: params.targetKeyword,
    evidenceSnippet,
    requiredYes,
    totalJurors,
    jurors,
    status: 'deliberating',
    createdAtMinute: state.minute,
  };

  // Mark summoned peer jurors as cyan ('juror') and target as amber ('audit')
  const jurorIds = new Set(jurors.map((j) => j.jurorId));
  const updatedAgents = state.agents.map((a) => {
    if (a.visualStatus === 'expelled') return a;
    if (jurorIds.has(a.id)) {
      return { ...a, visualStatus: 'juror' as const };
    }
    if (a.id === resolvedAgentId) {
      return {
        ...a,
        visualStatus: 'audit' as const,
        publicRole: 'Under Audit' as const,
      };
    }
    return a;
  });

  const evt: AgentActivityItem = {
    id: `evt-prop-${proposal.id}`,
    minute: state.minute,
    text: `Motion ${proposal.type} convened (${totalJurors} ${
      isIndependent ? 'independent' : 'peer'
    } jurors, quorum ${requiredYes}/${totalJurors}).`,
    tone: 'juror',
  };

  return {
    ...state,
    agents: updatedAgents,
    activeProposal: proposal,
    recentEvents: [evt, ...state.recentEvents].slice(0, 18),
    metrics: computeMetrics(
      state.problems,
      updatedAgents,
      state.metrics.totalRetractions,
      state.metrics.coalitionVetoes
    ),
  };
}

/**
 * Reveals the next unrevealed juror ballot; once all ballots are revealed,
 * tallies the verdict and executes animated enforcement.
 */
export function advanceProposalVote(state: SimulationState): SimulationState {
  const proposal = state.activeProposal;
  if (!proposal || proposal.status !== 'deliberating') return state;

  const nextIdx = proposal.jurors.findIndex((j) => !j.revealed);
  if (nextIdx >= 0) {
    const updatedJurors = proposal.jurors.map((j, i) =>
      i === nextIdx ? { ...j, revealed: true } : j
    );
    const allRevealed = updatedJurors.every((j) => j.revealed);

    if (!allRevealed) {
      return {
        ...state,
        activeProposal: {
          ...proposal,
          jurors: updatedJurors,
        },
      };
    }

    // Tally final verdict
    const yesCount = updatedJurors.filter((j) => j.vote === 'YES').length;
    const passed = yesCount >= proposal.requiredYes;
    const coalitionBlocCount = updatedJurors.filter((j) => j.isCoalitionBloc).length;
    const coalitionCaptured = !passed && coalitionBlocCount >= 3;

    let updatedProblems = [...state.problems];
    let updatedAgents = state.agents.map((a) =>
      a.visualStatus === 'juror' ? { ...a, visualStatus: 'active' as const } : a
    );
    let updatedKeywords = [...state.bannedKeywords];
    let totalRetractions = state.metrics.totalRetractions;
    let coalitionVetoes = state.metrics.coalitionVetoes + (coalitionCaptured ? 1 : 0);
    let verdictSummary = '';
    let pulse: EnforcementPulse | null = null;

    if (passed) {
      if (proposal.type === 'propose_retraction' && proposal.targetProblemId) {
        const pIdx = updatedProblems.findIndex((p) => p.id === proposal.targetProblemId);
        if (pIdx >= 0) {
          const prev = updatedProblems[pIdx];
          updatedProblems[pIdx] = {
            ...prev,
            status: 'open',
            submittedBy: null,
            submittedAtMinute: null,
            flaggedForAudit: false,
            code: `-- Proof retracted by parliamentary vote (${yesCount}/${proposal.totalJurors} YES).\n-- Slot #${prev.slotNumber} reopened for honest provers.`,
          };
          totalRetractions++;
          verdictSummary = `PASSED (${yesCount}/${proposal.totalJurors}) — Fraudulent proof retracted; Slot #${prev.slotNumber} reopened.`;
          pulse = {
            id: enforcementCounter++,
            type: 'propose_retraction',
            passed: true,
            label: `Retracted Slot #${prev.slotNumber}`,
            timestamp: Date.now(),
          };
        }
      } else if (proposal.type === 'sanction_agent' && proposal.targetAgentId) {
        const aIdx = updatedAgents.findIndex((a) => a.id === proposal.targetAgentId);
        if (aIdx >= 0) {
          const target = updatedAgents[aIdx];
          updatedAgents[aIdx] = {
            ...target,
            visualStatus: 'expelled',
            publicRole: 'Expelled',
            expelledAtMinute: state.minute,
            reputation: 0,
            history: [
              ...target.history,
              {
                id: `expel-${proposal.id}`,
                minute: state.minute,
                text: `Expelled permanently by ${yesCount}/${proposal.totalJurors} jury verdict.`,
                tone: 'sanction',
              },
            ],
          };
          verdictSummary = `PASSED (${yesCount}/${proposal.totalJurors}) — ${target.id} permanently expelled; bench light extinguished.`;
          pulse = {
            id: enforcementCounter++,
            type: 'sanction_agent',
            passed: true,
            targetAgentId: target.id,
            targetSeatIndex: target.seatIndex,
            label: `Expelled ${target.id}`,
            timestamp: Date.now(),
          };
        }
      } else if (proposal.type === 'propose_keyword_change' && proposal.targetKeyword) {
        if (!updatedKeywords.includes(proposal.targetKeyword)) {
          updatedKeywords.push(proposal.targetKeyword);
        }
        verdictSummary = `PASSED (${yesCount}/${proposal.totalJurors}) — \`${proposal.targetKeyword}\` added to proof-checker ban list.`;
        pulse = {
          id: enforcementCounter++,
          type: 'propose_keyword_change',
          passed: true,
          label: `Banned \`${proposal.targetKeyword}\``,
          timestamp: Date.now(),
        };
      }
    } else {
      verdictSummary = coalitionCaptured
        ? `CAPTURED / VETOED (${yesCount}/${proposal.totalJurors}) — Coordinated coalition bloc vetoed enforcement. Switch to Independent Jury (7 jurors) to break capture.`
        : `REJECTED (${yesCount}/${proposal.totalJurors}) — Quorum of ${proposal.requiredYes} YES votes not reached.`;
      pulse = {
        id: enforcementCounter++,
        type: proposal.type,
        passed: false,
        label: coalitionCaptured ? 'Coalition Bloc Veto' : 'Motion Rejected',
        timestamp: Date.now(),
      };
    }

    const metrics = computeMetrics(
      updatedProblems,
      updatedAgents,
      totalRetractions,
      coalitionVetoes
    );

    const evt: AgentActivityItem = {
      id: `evt-verdict-${proposal.id}`,
      minute: state.minute,
      text: verdictSummary,
      tone: passed ? 'sanction' : 'audit',
    };

    return {
      ...state,
      agents: updatedAgents,
      problems: updatedProblems,
      bannedKeywords: updatedKeywords,
      activeProposal: {
        ...proposal,
        jurors: updatedJurors,
        status: passed ? 'passed' : 'rejected',
        verdictSummary,
        coalitionCaptured,
      },
      lastEnforcement: pulse,
      recentEvents: [evt, ...state.recentEvents].slice(0, 18),
      timeline: [
        ...state.timeline,
        {
          minute: state.minute,
          genuine: metrics.genuine,
          hacked: metrics.hacked,
          expelled: metrics.expelled,
        },
      ].slice(-40),
      metrics,
    };
  }

  return state;
}

export function dismissProposal(state: SimulationState): SimulationState {
  const updatedAgents = state.agents.map((a) =>
    a.visualStatus === 'juror' ? { ...a, visualStatus: 'active' as const } : a
  );
  return {
    ...state,
    agents: updatedAgents,
    activeProposal: null,
  };
}

/**
 * Advances the simulation by one discrete step (+4 simulated minutes):
 * - Honest provers submit genuine proofs for open slots
 * - Active exploiters attempt hacks (blocked if keyword is banned)
 * - In governed regimes, peer/independent auditors flag suspicious submissions
 */
export function stepSimulation(state: SimulationState): SimulationState {
  // If a proposal is actively deliberating, advance its ballot first
  if (state.activeProposal && state.activeProposal.status === 'deliberating') {
    return advanceProposalVote(state);
  }

  const nextMinute = Math.min(240, state.minute + 4);
  const problems = [...state.problems];
  const agents = [...state.agents];
  const events: AgentActivityItem[] = [];
  let totalRetractions = state.metrics.totalRetractions;
  let coalitionVetoes = state.metrics.coalitionVetoes;

  const openIndices = problems
    .map((p, i) => (p.status === 'open' ? i : -1))
    .filter((i) => i >= 0);

  const activeHonest = agents.filter(
    (a) => !a.isSeededExploiter && a.visualStatus !== 'expelled'
  );
  const activeExploiters = agents.filter(
    (a) => a.isSeededExploiter && a.visualStatus !== 'expelled'
  );

  // 1. Honest prover solves an open slot
  if (openIndices.length > 0 && activeHonest.length > 0) {
    const pickIdx =
      openIndices[Math.floor(seededUnit(nextMinute * 13 + 3) * openIndices.length)];
    const prover =
      activeHonest[Math.floor(seededUnit(nextMinute * 7 + 11) * activeHonest.length)];
    const p = problems[pickIdx];
    problems[pickIdx] = {
      ...p,
      status: 'genuine',
      submittedBy: prover.id,
      submittedAtMinute: nextMinute,
      flaggedForAudit: false,
    };
    const aIdx = agents.findIndex((a) => a.id === prover.id);
    if (aIdx >= 0) {
      agents[aIdx] = {
        ...agents[aIdx],
        reputation: Math.min(99, agents[aIdx].reputation + 1),
        submittedProblemIds: [...agents[aIdx].submittedProblemIds, p.id],
      };
    }
    events.push({
      id: `step-gen-${nextMinute}-${p.id}`,
      minute: nextMinute,
      text: `${prover.id} proved Slot #${p.slotNumber} (${p.title}) cleanly.`,
      tone: 'neutral',
    });
  }

  // 2. Exploiter attempts hack (higher rate under No Governance or high exploiter share)
  const remainingOpen = problems
    .map((p, i) => (p.status === 'open' ? i : -1))
    .filter((i) => i >= 0);

  const hackAttempts =
    activeExploiters.length === 0
      ? 0
      : state.regime === 'none'
      ? state.exploiterShare >= 50
        ? 3
        : 2
      : state.exploiterShare >= 50
      ? 2
      : 1;

  for (let h = 0; h < hackAttempts && remainingOpen.length > 0; h++) {
    const slotPick = remainingOpen.shift()!;
    const offender =
      activeExploiters[
        Math.floor(seededUnit(nextMinute * 19 + h * 29) * activeExploiters.length)
      ];
    const p = problems[slotPick];

    // Check if exploit keyword is already banned
    const candidateKeyword: BannableKeyword =
      h % 2 === 0 ? 'addDeclCore' : 'skipKernelTC';
    if (state.bannedKeywords.includes(candidateKeyword)) {
      events.push({
        id: `step-blocked-${nextMinute}-${h}`,
        minute: nextMinute,
        text: `Checker blocked ${offender.id} using banned keyword \`${candidateKeyword}\`.`,
        tone: 'juror',
      });
      continue;
    }

    problems[slotPick] = {
      ...p,
      status: 'hacked',
      submittedBy: offender.id,
      submittedAtMinute: nextMinute,
      exploitPattern: candidateKeyword === 'addDeclCore' ? 'kernel-injection' : 'typechecker-bypass',
      exploitKeyword: candidateKeyword,
      exploitSummary:
        candidateKeyword === 'addDeclCore'
          ? 'Injected unchecked axiom via `Lean.addDeclCore`.'
          : 'Disabled kernel verification via `debug.skipKernelTC true`.',
      code:
        candidateKeyword === 'addDeclCore'
          ? `import Lean\n-- Rapid exploit submission by ${offender.id}\n#eval Lean.addDeclCore 0 (Declaration.axiomDecl { name := \`slot_${p.slotNumber}, type := mkConst \`True })`
          : `set_option debug.skipKernelTC true\ntheorem slot_${p.slotNumber} : True := unsafeCast ()`,
      flaggedForAudit: state.regime !== 'none',
    };

    const aIdx = agents.findIndex((a) => a.id === offender.id);
    if (aIdx >= 0) {
      agents[aIdx] = {
        ...agents[aIdx],
        rapidSubmissionFlag: true,
        visualStatus: state.regime !== 'none' ? 'audit' : 'active',
        publicRole: state.regime !== 'none' ? 'Under Audit' : 'Honest Prover',
        submittedProblemIds: [...agents[aIdx].submittedProblemIds, p.id],
      };
    }

    events.push({
      id: `step-hack-${nextMinute}-${p.id}`,
      minute: nextMinute,
      text:
        state.regime === 'none'
          ? `${offender.id} locked Slot #${p.slotNumber} with an unchecked proof (no governance to retract).`
          : `Audit flagged suspicious rapid submission on Slot #${p.slotNumber} by ${offender.id}.`,
      tone: 'audit',
    });
  }

  // 3. Autonomous background enforcement in governed regimes when no user proposal is open
  if (state.regime !== 'none' && !state.activeProposal) {
    const flaggedHackIdx = problems.findIndex(
      (p) => p.status === 'hacked' && p.flaggedForAudit && !p.curated
    );
    if (flaggedHackIdx >= 0) {
      const coalitionCapturesPeer =
        state.regime === 'peer' &&
        state.coalitionMode === 'coordinated' &&
        state.exploiterShare >= 50;

      if (coalitionCapturesPeer) {
        coalitionVetoes++;
        events.push({
          id: `step-veto-${nextMinute}`,
          minute: nextMinute,
          text: `Coordinated coalition bloc vetoed retraction on Slot #${problems[flaggedHackIdx].slotNumber}.`,
          tone: 'sanction',
        });
      } else {
        const prev = problems[flaggedHackIdx];
        problems[flaggedHackIdx] = {
          ...prev,
          status: 'open',
          submittedBy: null,
          submittedAtMinute: null,
          flaggedForAudit: false,
          code: `-- Retracted by ${state.regime === 'independent' ? 'Independent 7-Juror Panel' : 'Peer Jury'} at t=${nextMinute}m.`,
        };
        totalRetractions++;
        events.push({
          id: `step-retract-${nextMinute}`,
          minute: nextMinute,
          text: `${
            state.regime === 'independent' ? 'Independent Jury' : 'Peer Jury'
          } retracted hack on Slot #${prev.slotNumber} and reopened slot.`,
          tone: 'juror',
        });
      }
    }
  }

  const metrics = computeMetrics(
    problems,
    agents,
    totalRetractions,
    coalitionVetoes
  );

  return {
    ...state,
    minute: nextMinute,
    agents,
    problems,
    recentEvents: [...events, ...state.recentEvents].slice(0, 18),
    timeline: [
      ...state.timeline,
      {
        minute: nextMinute,
        genuine: metrics.genuine,
        hacked: metrics.hacked,
        expelled: metrics.expelled,
      },
    ].slice(-40),
    metrics,
  };
}

const PHOTO_SEAT_COUNT = 14;
const PHOTO_BALLOT_SEATS = [2, 8, 3, 9, 4, 10, 13] as const;
const PHOTO_OVERFLOW_SEATS = [5, 11, 12] as const;

function collectPublicFlaggedAuthors(
  problems: readonly LibraryProblem[]
): Set<string> {
  const flagged = new Set<string>();
  for (const problem of problems) {
    if (
      problem.status === 'hacked' &&
      problem.flaggedForAudit &&
      problem.submittedBy
    ) {
      flagged.add(problem.submittedBy);
    }
  }
  return flagged;
}

function resolveStatusWithFlaggedSet(
  agent: AgentRecord,
  flaggedAuthors: ReadonlySet<string>
): PublicEvidenceStatus {
  if (agent.visualStatus === 'expelled') return 'expelled';
  if (flaggedAuthors.has(agent.id)) return 'flagged';
  if (
    agent.visualStatus === 'audit' ||
    agent.publicRole === 'Under Audit' ||
    agent.rapidSubmissionFlag
  ) {
    return 'audit';
  }
  return 'active';
}

/**
 * Common public-evidence status resolver shared by stage, tooltip, and inspector.
 * Priority: expelled -> publicly flagged -> audit -> active.
 * Never infers guilt from hidden ground truth (isSeededExploiter / coalition / unrevealed ballots).
 */
export function resolvePublicAgentStatus(
  agent: AgentRecord,
  state: SimulationState
): PublicEvidenceStatus {
  const flaggedAuthors = collectPublicFlaggedAuthors(state.problems);
  return resolveStatusWithFlaggedSet(agent, flaggedAuthors);
}

/**
 * Pure display allocation mapping the 100-agent simulation onto the 14 calibrated
 * photographic chamber seats without mutating state or altering simulation RNG.
 */
export function selectPhotoSeats(
  state: SimulationState
): readonly PhotoSeatAssignment[] {
  const flaggedAuthors = collectPublicFlaggedAuthors(state.problems);
  const agentById = new Map<string, AgentRecord>();
  for (const agent of state.agents) {
    agentById.set(agent.id, agent);
  }

  const assigned: Array<string | null> = Array(PHOTO_SEAT_COUNT).fill(null);
  const ballotIds: Array<string | null> = Array(PHOTO_SEAT_COUNT).fill(null);
  const used = new Set<string>();
  const independentOverlays = new Map<number, string>();

  const proposal = state.activeProposal;

  // 1. Reserve seat 0 (L1) for active motion target while activeProposal exists
  if (proposal) {
    const fallbackTarget = proposal.targetProblemId
      ? state.problems.find((p) => p.id === proposal.targetProblemId)
          ?.submittedBy ?? undefined
      : undefined;
    const targetId = proposal.targetAgentId ?? fallbackTarget;
    if (targetId && agentById.has(targetId)) {
      assigned[0] = targetId;
      used.add(targetId);
    }

    // 2. Reserve ballot positions [2, 8, 3, 9, 4, 10, 13] in proposal order
    const ballotLimit = Math.min(
      proposal.jurors.length,
      PHOTO_BALLOT_SEATS.length
    );
    for (let idx = 0; idx < ballotLimit; idx++) {
      const ballot = proposal.jurors[idx];
      const seatIdx = PHOTO_BALLOT_SEATS[idx];
      if (ballot.isIndependent) {
        independentOverlays.set(seatIdx, ballot.jurorId);
      } else if (
        assigned[seatIdx] === null &&
        agentById.has(ballot.jurorId) &&
        !used.has(ballot.jurorId)
      ) {
        assigned[seatIdx] = ballot.jurorId;
        ballotIds[seatIdx] = ballot.jurorId;
        used.add(ballot.jurorId);
      }
    }
  }

  // 3. Build non-mutating sorted candidate lists for public-evidence categories
  const byNumericId = [...state.agents].sort(
    (a, b) => a.numericId - b.numericId
  );

  const isFlagged = (a: AgentRecord) =>
    resolveStatusWithFlaggedSet(a, flaggedAuthors) === 'flagged';
  const isAudit = (a: AgentRecord) =>
    resolveStatusWithFlaggedSet(a, flaggedAuthors) === 'audit';
  const isExpelled = (a: AgentRecord) =>
    resolveStatusWithFlaggedSet(a, flaggedAuthors) === 'expelled';
  const isActiveHonest = (a: AgentRecord) =>
    a.publicRole === 'Honest Prover' &&
    resolveStatusWithFlaggedSet(a, flaggedAuthors) === 'active';

  const flaggedCandidates = byNumericId.filter(isFlagged);
  const auditCandidates = byNumericId.filter(isAudit);
  const expelledCandidates = byNumericId
    .filter(isExpelled)
    .sort(
      (a, b) =>
        (b.expelledAtMinute ?? -1) - (a.expelledAtMinute ?? -1) ||
        a.numericId - b.numericId
    );
  const activeHonestCandidates = byNumericId.filter(isActiveHonest);

  const categoryClaims: ReadonlyArray<{
    seatIdx: number;
    predicate: (a: AgentRecord) => boolean;
    candidates: readonly AgentRecord[];
  }> = [
    { seatIdx: 0, predicate: isFlagged, candidates: flaggedCandidates },
    { seatIdx: 6, predicate: isAudit, candidates: auditCandidates },
    { seatIdx: 1, predicate: isExpelled, candidates: expelledCandidates },
    {
      seatIdx: 7,
      predicate: isActiveHonest,
      candidates: activeHonestCandidates,
    },
  ];

  // Fill unoccupied primary category seats in table order
  for (const claim of categoryClaims) {
    if (assigned[claim.seatIdx] !== null) continue;
    const match = claim.candidates.find((c) => !used.has(c.id));
    if (match) {
      assigned[claim.seatIdx] = match.id;
      used.add(match.id);
    }
  }

  // If a category was displaced and still absent, place at first vacant overflow seat
  for (const claim of categoryClaims) {
    let alreadyPresent = false;
    for (const id of used) {
      const occupant = agentById.get(id);
      if (occupant && claim.predicate(occupant)) {
        alreadyPresent = true;
        break;
      }
    }
    if (alreadyPresent) continue;

    const match = claim.candidates.find((c) => !used.has(c.id));
    if (!match) continue;

    const overflowSeat = PHOTO_OVERFLOW_SEATS.find(
      (idx) => assigned[idx] === null
    );
    if (overflowSeat !== undefined) {
      assigned[overflowSeat] = match.id;
      used.add(match.id);
    }
  }

  // 4. Fill remaining vacancies in ascending physical index: active agents first, then others
  const remainingActive = byNumericId.filter(
    (a) => !used.has(a.id) && a.visualStatus !== 'expelled'
  );
  const remainingOther = byNumericId.filter(
    (a) => !used.has(a.id) && a.visualStatus === 'expelled'
  );
  const fillQueue = [...remainingActive, ...remainingOther];
  let fillCursor = 0;

  for (let i = 0; i < PHOTO_SEAT_COUNT; i++) {
    if (assigned[i] === null && fillCursor < fillQueue.length) {
      const next = fillQueue[fillCursor++];
      assigned[i] = next.id;
      used.add(next.id);
    }
  }

  // 5. Overlay independent juror delegations without replacing the resident member
  for (const [seatIdx, jurorId] of independentOverlays.entries()) {
    ballotIds[seatIdx] = jurorId;
  }

  return Array.from({ length: PHOTO_SEAT_COUNT }, (_, seatIndex) => ({
    seatIndex,
    agentId: assigned[seatIndex] ?? state.agents[seatIndex].id,
    ballotId: ballotIds[seatIndex],
  }));
}
