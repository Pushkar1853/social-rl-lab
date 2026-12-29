import { useState } from 'react';

interface PbsNode {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
}

const PBS_NODES: readonly PbsNode[] = [
  {
    id: 'public',
    title: 'Public Game State',
    detail:
      'Everything observable by both players: community board cards, pot size, stacks, dealer position, and the public betting sequence.',
  },
  {
    id: 'ranges',
    title: 'Player 1 & Player 2 Ranges (2 × 1,326)',
    detail:
      'Common-knowledge probability distributions over all 1,326 unordered two-card combinations for each player, updated via Bayes’ rule after every public action and card reveal.',
  },
  {
    id: 'pbs',
    title: 'Public Belief State (PBS)',
    detail:
      'Combines the public game state with both belief distributions. Treating the PBS as the search state converts an imperfect-information game into a continuous-state perfect-information game.',
  },
  {
    id: 'cfr',
    title: 'Depth-Limited CFR-AVG Search',
    detail:
      'Solves a subgame through the end of the current betting round on a single CPU thread, using counterfactual regret minimization with average-strategy leaf queries.',
  },
  {
    id: 'nets',
    title: 'Value & Policy Networks',
    detail:
      'In the published ReBeL system, a 6 × 1,536 MLP value network estimates counterfactual leaf values at subgame cutoffs while a policy network guides self-play.',
  },
  {
    id: 'selfplay',
    title: 'Self-Play Loop',
    detail:
      'Samples actions from the solved subgame (with ε = 25% exploration), updates public beliefs, stores value/policy targets in a 12M replay buffer, and trains both networks.',
  },
];

export function PBSFlowDiagram() {
  const [activeId, setActiveId] = useState<string>('pbs');
  const active = PBS_NODES.find((n) => n.id === activeId) ?? PBS_NODES[2];

  const boxClass = (id: string) =>
    `rp-pbs-node${activeId === id ? ' is-active' : ''}`;

  return (
    <div className="rp-pbs-diagram">
      <svg
        viewBox="0 0 680 390"
        className="rp-pbs-svg"
        role="img"
        aria-label="ReBeL Public Belief State self-play and search loop diagram"
      >
        <defs>
          <marker
            id="rp-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
        </defs>

        {/* Connectors */}
        <g stroke="#475569" strokeWidth="1.5" fill="none" markerEnd="url(#rp-arrow)">
          <path d="M 340 66 L 340 84" />
          <path d="M 190 144 L 270 166" />
          <path d="M 490 144 L 410 166" />
          <path d="M 340 218 L 340 238" />
          <path d="M 270 288 L 200 310" />
          <path d="M 410 288 L 480 310" />
          <path
            d="M 595 335 C 650 335, 650 115, 595 115"
            strokeDasharray="4 4"
            stroke="#10B981"
          />
        </g>

        {/* Public Game State */}
        <g className={boxClass('public')} onClick={() => setActiveId('public')}>
          <rect x="130" y="12" width="420" height="52" rx="8" />
          <text x="340" y="34" textAnchor="middle" className="rp-pbs-title">
            PUBLIC GAME STATE
          </text>
          <text x="340" y="52" textAnchor="middle" className="rp-pbs-sub">
            Board · Pot · Stacks · Position · Betting history
          </text>
        </g>

        {/* Player 1 & Player 2 Ranges */}
        <g className={boxClass('ranges')} onClick={() => setActiveId('ranges')}>
          <rect x="70" y="88" width="230" height="54" rx="8" />
          <text x="185" y="111" textAnchor="middle" className="rp-pbs-title">
            PLAYER 1 RANGE
          </text>
          <text x="185" y="129" textAnchor="middle" className="rp-pbs-sub">
            1,326 combinations
          </text>

          <rect x="380" y="88" width="230" height="54" rx="8" />
          <text x="495" y="111" textAnchor="middle" className="rp-pbs-title">
            PLAYER 2 RANGE
          </text>
          <text x="495" y="129" textAnchor="middle" className="rp-pbs-sub">
            1,326 combinations
          </text>
        </g>

        {/* Public Belief State */}
        <g className={boxClass('pbs')} onClick={() => setActiveId('pbs')}>
          <rect x="180" y="168" width="320" height="48" rx="8" />
          <text x="340" y="197" textAnchor="middle" className="rp-pbs-title">
            PUBLIC BELIEF STATE (PBS)
          </text>
        </g>

        {/* Depth-limited CFR-AVG Search */}
        <g className={boxClass('cfr')} onClick={() => setActiveId('cfr')}>
          <rect x="160" y="240" width="360" height="48" rx="8" />
          <text x="340" y="269" textAnchor="middle" className="rp-pbs-title">
            DEPTH-LIMITED CFR-AVG SEARCH
          </text>
        </g>

        {/* Value & Policy Networks */}
        <g className={boxClass('nets')} onClick={() => setActiveId('nets')}>
          <rect x="85" y="312" width="215" height="48" rx="8" />
          <text x="192" y="341" textAnchor="middle" className="rp-pbs-title">
            VALUE NETWORK
          </text>
        </g>

        <g className={boxClass('selfplay')} onClick={() => setActiveId('selfplay')}>
          <rect x="380" y="312" width="215" height="48" rx="8" />
          <text x="487" y="341" textAnchor="middle" className="rp-pbs-title">
            POLICY NET &amp; SELF-PLAY ↺
          </text>
        </g>
      </svg>

      <div className="rp-pbs-inspector" aria-live="polite">
        <span className="rp-kicker">SELECTED COMPONENT · CLICK ANY NODE</span>
        <h4>{active.title}</h4>
        <p>{active.detail}</p>
      </div>
    </div>
  );
}
