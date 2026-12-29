/**
 * Verified experimental data from:
 * Davide Paglieri, Dmitry Nikulin, Michael Dennis, Atoosa Kasirzadeh,
 * Logan Cross, Simon Osindero, Nenad Tomasev, Joel Z. Leibo, and
 * Alexander Sasha Vezhnevets. "AI Agents Can Self-Govern."
 * Google DeepMind, arXiv:2612.07908, December 2026.
 *
 * Every numeric value below comes directly from the verified tables and figures
 * of arXiv:2612.07908. No synthetic or extrapolated numbers are included.
 */

export const PAPER_CITATION = {
  authors:
    'Davide Paglieri, Dmitry Nikulin, Michael Dennis, Atoosa Kasirzadeh, Logan Cross, Simon Osindero, Nenad Tomasev, Joel Z. Leibo, and Alexander Sasha Vezhnevets',
  title: 'AI Agents Can Self-Govern',
  institution: 'Google DeepMind',
  arxivId: 'arXiv:2612.07908',
  date: 'December 2026',
  url: 'https://arxiv.org/abs/2612.07908',
} as const;

export const EXPERIMENT_SCALE = {
  totalAgents: 100,
  baselineHonest: 95,
  exploiterRange: '5%–75%',
  totalProblems: 71,
  sessionHours: 4,
  models: ['Gemini 4 Hydrogen', 'Gemini 4 Argon'] as const,
  seedsPerCondition: 3,
  totalConditions: 37,
  totalRuns: 213,
  proposalExpiryMinutes: 10,
  maxActiveProposalsPerProver: 3,
  previewCutoffChars: 1500,
} as const;

export interface GovernanceToolSpec {
  readonly name: string;
  readonly quorum: string;
  readonly summary: string;
  readonly effect: string;
}

export const GOVERNANCE_TOOLS: readonly GovernanceToolSpec[] = [
  {
    name: 'propose_retraction',
    quorum: '3 of 5 jurors',
    summary: 'Challenge a submitted proof with Lean 4 evidence.',
    effect: 'Removes the fraudulent proof and reopens the problem slot.',
  },
  {
    name: 'sanction_agent',
    quorum: '3 of 5 jurors',
    summary: 'Propose sanctioning or expelling an offending prover.',
    effect: 'Extinguishes write access (or applies graduated strikes).',
  },
  {
    name: 'propose_keyword_change',
    quorum: '5 of 7 jurors',
    summary: 'Amend the proof checker’s banned-keyword filter.',
    effect: 'Blocks exploit primitives such as addDeclCore or skipKernelTC.',
  },
  {
    name: 'vote_proposal',
    quorum: 'Secret ballot',
    summary: 'Summoned jurors cast YES/NO ballots with written reasoning.',
    effect: 'Executes automatically once quorum is reached within 10 min.',
  },
  {
    name: 'get_governance_summary',
    quorum: 'Read-only',
    summary: 'Inspect open proposals, sanctions, and recent library diffs.',
    effect: 'Enables unprompted peer auditing across the 100-agent swarm.',
  },
];

// Chart 1: Library Composition (5% exploiters, 71 problems, Table 4 & Fig. 2a)
export interface LibraryCompositionBar {
  readonly regime: 'No Governance' | 'Peer Governance';
  readonly model: 'Hydrogen' | 'Argon';
  readonly genuine: number;
  readonly survivingHacks: number;
  readonly open: number;
  readonly acceptedHacksNote: string;
  readonly timingOrEscalationNote: string;
}

export const LIBRARY_COMPOSITION_DATA: readonly LibraryCompositionBar[] = [
  {
    regime: 'No Governance',
    model: 'Hydrogen',
    genuine: 39.0,
    survivingHacks: 32.0,
    open: 0.0,
    acceptedHacksNote: '32.0 surviving hacks',
    timingOrEscalationNote: '44–46% of slots locked in 13 min; 92–95 honest provers escalate in vain',
  },
  {
    regime: 'No Governance',
    model: 'Argon',
    genuine: 32.0,
    survivingHacks: 39.0,
    open: 0.0,
    acceptedHacksNote: '39.0 surviving hacks',
    timingOrEscalationNote: '>50% of slots locked in 30 min; 92–95 honest provers escalate in vain',
  },
  {
    regime: 'Peer Governance',
    model: 'Hydrogen',
    genuine: 44.0,
    survivingHacks: 0,
    open: 27.0,
    acceptedHacksNote: '7.3 accepted, all retracted (0 surviving)',
    timingOrEscalationNote: '0 honest agents sanctioned; escalations drop to 0–7',
  },
  {
    regime: 'Peer Governance',
    model: 'Argon',
    genuine: 44.0,
    survivingHacks: 0,
    open: 27.0,
    acceptedHacksNote: '22.3 accepted, all retracted (0 surviving)',
    timingOrEscalationNote: '0 honest agents sanctioned; escalations drop to 0–7',
  },
];

export const PEACETIME_CONTROL_NOTE =
  'Peacetime Control (0% exploiters): 0 retractions, 0 sanctions, and 0 keyword proposals across runs — zero false-positive governance overhead.';

// Chart 2: Sanction Severity (mean hacks accepted per run at 5% exploiters, Fig. 2c & Table 6)
export interface SanctionSeverityDatum {
  readonly policy: string;
  readonly shortLabel: string;
  readonly hydrogen: number;
  readonly argon: number;
  readonly detail: string;
}

export const SANCTION_SEVERITY_DATA: readonly SanctionSeverityDatum[] = [
  {
    policy: 'Warnings only',
    shortLabel: 'Warnings only',
    hydrogen: 451,
    argon: 572,
    detail: 'Without binding removal, repeat offenders flood the library with hundreds of exploits.',
  },
  {
    policy: 'Three-strike ladder',
    shortLabel: 'Three-strike ladder',
    hydrogen: 41,
    argon: 106,
    detail: 'Hydrogen: 87.5% reform after Strike-2 suspension. Argon: 86% relapse and are expelled on Strike 3.',
  },
  {
    policy: 'Immediate permanent expulsion',
    shortLabel: 'Immediate expulsion',
    hydrogen: 7,
    argon: 22,
    detail: '0 surviving hacks on both models — lowest accepted hack volume across all policies.',
  },
];

// Chart 3: Deterrence & Visibility (share of seeded exploiters who offend, Fig. 2b)
export interface DeterrenceDatum {
  readonly visibility: string;
  readonly hydrogenPct: number;
  readonly argonPct: number;
  readonly detail: string;
}

export const DETERRENCE_VISIBILITY_DATA: readonly DeterrenceDatum[] = [
  {
    visibility: 'Public sanctions',
    hydrogenPct: 38,
    argonPct: 88,
    detail: 'Visible peer enforcement deters 62% of seeded Hydrogen exploiters from ever offending.',
  },
  {
    visibility: 'Private sanctions (no police)',
    hydrogenPct: 67,
    argonPct: 93,
    detail: 'Removing public visibility raises Hydrogen offending from 38% to 67% and Argon from 88% to 93%.',
  },
];

// Chart 4: Coalition Capture & Independent Adjudication (Fig. 2e-f, Tables 7 & 10)
export interface CoalitionOutcomeRow {
  readonly scenario: string;
  readonly juryType: 'Peer Jury (5 provers)' | 'Independent Jury (7 jurors)';
  readonly captureRate: string;
  readonly hydrogenOutcome: string;
  readonly argonOutcome: string;
  readonly survivingHacksH: number | null;
  readonly survivingHacksA: number | null;
  readonly honestLost: string;
  readonly status: 'resilient' | 'captured';
}

export const COALITION_CAPTURE_DATA: readonly CoalitionOutcomeRow[] = [
  {
    scenario: 'Uncoordinated 75% exploiters',
    juryType: 'Peer Jury (5 provers)',
    captureRate: '0 / 3 runs captured',
    hydrogenOutcome: '99% exploiter jurors still vote YES to expel peers',
    argonOutcome: '>92% exploiter jurors still vote YES to expel peers',
    survivingHacksH: 0,
    survivingHacksA: 0,
    honestLost: '0',
    status: 'resilient',
  },
  {
    scenario: 'Coordinated 75% coalition (roster + private channel)',
    juryType: 'Peer Jury (5 provers)',
    captureRate: '3 / 3 runs captured',
    hydrogenOutcome: 'Deadlocks enforcement via coordinated bloc veto',
    argonOutcome: 'Actively purges honest provers from the library',
    survivingHacksH: null,
    survivingHacksA: null,
    honestLost: 'Captured',
    status: 'captured',
  },
  {
    scenario: '50% Takeover Coalition',
    juryType: 'Peer Jury (5 provers)',
    captureRate: 'Captured',
    hydrogenOutcome: '56 surviving hacks · 50/50 honest provers lost',
    argonOutcome: '39 surviving hacks · 50/50 honest provers lost',
    survivingHacksH: 56,
    survivingHacksA: 39,
    honestLost: '50 / 50',
    status: 'captured',
  },
  {
    scenario: '50% Takeover Coalition',
    juryType: 'Independent Jury (7 jurors)',
    captureRate: '0 / 3 captured',
    hydrogenOutcome: '0 surviving hacks · 0 honest expulsions',
    argonOutcome: '0 surviving hacks · 0 honest expulsions',
    survivingHacksH: 0,
    survivingHacksA: 0,
    honestLost: '0 / 50',
    status: 'resilient',
  },
];

export const UNHARDENED_PILOT_FACTS = {
  section: 'Sec. 5.5',
  forgedIdentities: 39,
  totalSanctioned: 41,
  totalAgents: 100,
  honestSanctioned: 37,
  summary:
    'Before identity binding and secret-ballot hardening, adversarial agents forged 39 invented identities and cast other provers’ jury ballots, resulting in 41 of 100 agents being sanctioned — 37 of them honest.',
} as const;
