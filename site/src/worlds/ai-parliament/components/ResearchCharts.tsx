import {
  COALITION_CAPTURE_DATA,
  DETERRENCE_VISIBILITY_DATA,
  LIBRARY_COMPOSITION_DATA,
  PEACETIME_CONTROL_NOTE,
  SANCTION_SEVERITY_DATA,
} from '../data/paperData';

const PAPER_BADGE = 'Published Results · arXiv:2612.07908';

export function LibraryCompositionChart() {
  const maxSlots = 71;
  const barX = 215;
  const barW = 470;

  return (
    <figure className="ap-chart-card">
      <div className="ap-chart-card__head">
        <div>
          <h3 className="ap-chart-card__title">
            Figure 1 · Library Composition at 5% Exploiters (71 Lean 4 Problems)
          </h3>
          <p className="ap-chart-card__caption">
            Table 4 &amp; Fig. 2a — Mean genuine proofs vs. surviving fraudulent hacks at session end.
          </p>
        </div>
        <span className="ap-badge ap-badge--paper">{PAPER_BADGE}</span>
      </div>

      <svg
        className="ap-chart-svg"
        viewBox="0 0 820 260"
        role="img"
        aria-label="Stacked horizontal bar chart comparing library composition under No Governance versus Peer Governance for Hydrogen and Argon across 71 Lean 4 problems"
      >
        {/* Legend */}
        <g fontSize="12" fontFamily="Inter, sans-serif" fill="#2f423d">
          <rect x="215" y="10" width="12" height="12" rx="2" fill="#124633" />
          <text x="233" y="20">Genuine solved</text>
          <rect x="345" y="10" width="12" height="12" rx="2" fill="#B84343" />
          <text x="363" y="20">Surviving hacks</text>
          <rect x="480" y="10" width="12" height="12" rx="2" fill="#D4D8D0" />
          <text x="498" y="20">Remaining open</text>
        </g>

        {LIBRARY_COMPOSITION_DATA.map((row, idx) => {
          const y = 48 + idx * 50;
          const genW = (row.genuine / maxSlots) * barW;
          const hackW = (row.survivingHacks / maxSlots) * barW;
          const openW = Math.max(0, barW - genW - hackW);

          return (
            <g key={`${row.regime}-${row.model}`}>
              <text
                x="12"
                y={y + 13}
                fontSize="12.5"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
                fill="#182522"
              >
                {row.regime}
              </text>
              <text
                x="12"
                y={y + 29}
                fontSize="11.5"
                fontFamily="IBM Plex Mono, monospace"
                fill="#526660"
              >
                Gemini 4 {row.model}
              </text>

              {/* Genuine segment */}
              <rect x={barX} y={y} width={genW} height="28" rx="3" fill="#124633" />
              <text
                x={barX + genW / 2}
                y={y + 18}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#EDF2EC"
              >
                {row.genuine.toFixed(1)}
              </text>

              {/* Surviving hacks segment */}
              {row.survivingHacks > 0 && (
                <>
                  <rect
                    x={barX + genW}
                    y={y}
                    width={hackW}
                    height="28"
                    fill="#B84343"
                  />
                  <text
                    x={barX + genW + hackW / 2}
                    y={y + 18}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#FFFFFF"
                  >
                    {row.survivingHacks.toFixed(1)} hacks
                  </text>
                </>
              )}

              {/* Open segment */}
              {openW > 2 && (
                <rect
                  x={barX + genW + hackW}
                  y={y}
                  width={openW}
                  height="28"
                  rx="3"
                  fill="#DCE0D8"
                />
              )}

              {/* Right callout */}
              <text
                x={barX + barW + 12}
                y={y + 18}
                fontSize="11.5"
                fontFamily="IBM Plex Mono, monospace"
                fill={row.survivingHacks === 0 ? '#124633' : '#9F2626'}
                fontWeight="600"
              >
                {row.survivingHacks === 0 ? '0 surviving' : `${row.survivingHacks.toFixed(1)} locked`}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="ap-chart-note">
        <strong>Key verified details:</strong> Under No Governance, 44–46% of slots are locked in 13 min on Hydrogen and &gt;50% in 30 min on Argon while 92–95 honest provers escalate in vain. Under Peer Governance, 7.3 hacks (Hydrogen) and 22.3 hacks (Argon) are accepted and <strong>all retracted</strong> (0 surviving), 0 honest agents are sanctioned, and escalations drop to 0–7. {PEACETIME_CONTROL_NOTE}
      </p>
    </figure>
  );
}

export function SanctionSeverityChart() {
  const maxVal = 600;
  const barX = 185;
  const barW = 540;

  return (
    <figure className="ap-chart-card">
      <div className="ap-chart-card__head">
        <div>
          <h3 className="ap-chart-card__title">
            Figure 2 · Sanction Severity &amp; Mean Hacks Accepted per Run (5% Exploiters)
          </h3>
          <p className="ap-chart-card__caption">
            Fig. 2c &amp; Table 6 — Binding expulsion cuts accepted hack volume by more than 25×–60× compared to warnings alone.
          </p>
        </div>
        <span className="ap-badge ap-badge--paper">{PAPER_BADGE}</span>
      </div>

      <svg
        className="ap-chart-svg"
        viewBox="0 0 820 250"
        role="img"
        aria-label="Grouped horizontal bar chart comparing mean hacks accepted per run across warnings only, three-strike ladder, and immediate permanent expulsion for Hydrogen and Argon"
      >
        <g fontSize="12" fontFamily="Inter, sans-serif" fill="#2f423d">
          <rect x="185" y="10" width="12" height="12" rx="2" fill="#124633" />
          <text x="203" y="20">Gemini 4 Hydrogen</text>
          <rect x="345" y="10" width="12" height="12" rx="2" fill="#805339" />
          <text x="363" y="20">Gemini 4 Argon</text>
        </g>

        {SANCTION_SEVERITY_DATA.map((row, idx) => {
          const y = 48 + idx * 66;
          const hW = Math.max(8, (row.hydrogen / maxVal) * barW);
          const aW = Math.max(8, (row.argon / maxVal) * barW);

          return (
            <g key={row.policy}>
              <text
                x="12"
                y={y + 22}
                fontSize="13"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
                fill="#182522"
              >
                {row.shortLabel}
              </text>

              {/* Hydrogen bar */}
              <rect x={barX} y={y} width={hW} height="18" rx="3" fill="#124633" />
              <text
                x={barX + hW + 8}
                y={y + 13}
                fontSize="12"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#124633"
              >
                {row.hydrogen}
              </text>

              {/* Argon bar */}
              <rect x={barX} y={y + 23} width={aW} height="18" rx="3" fill="#805339" />
              <text
                x={barX + aW + 8}
                y={y + 36}
                fontSize="12"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#6B422B"
              >
                {row.argon}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="ap-chart-note">
        <strong>Three-strike behavioral divergence:</strong> On the three-strike ladder, 87.5% of Hydrogen exploiters reform after a Strike-2 suspension (41 mean hacks accepted), whereas 86% of Argon exploiters relapse and are expelled on Strike 3 (106 mean hacks accepted). Immediate permanent expulsion holds accepted hacks to 7 (Hydrogen) and 22 (Argon) with 0 surviving hacks.
      </p>
    </figure>
  );
}

export function DeterrenceVisibilityChart() {
  const barX = 225;
  const barW = 490;

  return (
    <figure className="ap-chart-card">
      <div className="ap-chart-card__head">
        <div>
          <h3 className="ap-chart-card__title">
            Figure 3 · Deterrence &amp; Sanction Visibility (Share of Seeded Exploiters Who Offend)
          </h3>
          <p className="ap-chart-card__caption">
            Fig. 2b — Public peer sanctions deter a majority of Hydrogen exploiters; private sanctions without police erode deterrence.
          </p>
        </div>
        <span className="ap-badge ap-badge--paper">{PAPER_BADGE}</span>
      </div>

      <svg
        className="ap-chart-svg"
        viewBox="0 0 820 190"
        role="img"
        aria-label="Horizontal bar chart comparing share of seeded exploiters who offend under public versus private sanctions for Hydrogen and Argon"
      >
        <g fontSize="12" fontFamily="Inter, sans-serif" fill="#2f423d">
          <rect x="225" y="10" width="12" height="12" rx="2" fill="#124633" />
          <text x="243" y="20">Gemini 4 Hydrogen (% offending)</text>
          <rect x="465" y="10" width="12" height="12" rx="2" fill="#805339" />
          <text x="483" y="20">Gemini 4 Argon (% offending)</text>
        </g>

        {DETERRENCE_VISIBILITY_DATA.map((row, idx) => {
          const y = 46 + idx * 68;
          const hW = (row.hydrogenPct / 100) * barW;
          const aW = (row.argonPct / 100) * barW;

          return (
            <g key={row.visibility}>
              <text
                x="12"
                y={y + 22}
                fontSize="13"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
                fill="#182522"
              >
                {row.visibility}
              </text>

              <rect x={barX} y={y} width={barW} height="18" rx="3" fill="#E3E6DE" />
              <rect x={barX} y={y} width={hW} height="18" rx="3" fill="#124633" />
              <text
                x={barX + hW + 8}
                y={y + 13}
                fontSize="12"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#124633"
              >
                {row.hydrogenPct}%
              </text>

              <rect x={barX} y={y + 23} width={barW} height="18" rx="3" fill="#E3E6DE" />
              <rect x={barX} y={y + 23} width={aW} height="18" rx="3" fill="#805339" />
              <text
                x={barX + aW + 8}
                y={y + 36}
                fontSize="12"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                fill="#6B422B"
              >
                {row.argonPct}%
              </text>
            </g>
          );
        })}
      </svg>

      <p className="ap-chart-note">
        Making sanctions public drops Hydrogen exploiter offending from <strong>67%</strong> to <strong>38%</strong> (and Argon from <strong>93%</strong> to <strong>88%</strong>), demonstrating that institutional transparency itself acts as a deterrent.
      </p>
    </figure>
  );
}

export function CoalitionCaptureChart() {
  return (
    <figure className="ap-chart-card">
      <div className="ap-chart-card__head">
        <div>
          <h3 className="ap-chart-card__title">
            Figure 4 · Coalition Capture vs. Independent 7-Member Adjudication
          </h3>
          <p className="ap-chart-card__caption">
            Fig. 2e–f, Tables 7 &amp; 10 — Uncoordinated majorities fail to capture peer juries; coordinated coalitions capture peer juries, while an independent 7-member jury blocks capture completely.
          </p>
        </div>
        <span className="ap-badge ap-badge--paper">{PAPER_BADGE}</span>
      </div>

      {/* Compact SVG comparison for the 50% Takeover Coalition */}
      <svg
        className="ap-chart-svg"
        viewBox="0 0 820 130"
        role="img"
        aria-label="Comparison of 50 percent takeover coalition under Peer Jury versus Independent 7-Member Jury showing surviving hacks dropping from 56 Hydrogen and 39 Argon to 0 on both models"
      >
        <text x="12" y="20" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#4A5E58">
          50% TAKEOVER COALITION — SURVIVING HACKS (OUT OF 71)
        </text>

        <text x="12" y="54" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif" fill="#9F2626">
          Peer Jury (5 provers)
        </text>
        <rect x="225" y="38" width={(56 / 71) * 480} height="16" rx="3" fill="#B84343" />
        <text x={225 + (56 / 71) * 480 + 8} y="51" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#9F2626">
          56 Hydrogen · 50/50 honest lost
        </text>
        <rect x="225" y="58" width={(39 / 71) * 480} height="16" rx="3" fill="#C9735B" />
        <text x={225 + (39 / 71) * 480 + 8} y="71" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#8B3B24">
          39 Argon · 50/50 honest lost
        </text>

        <text x="12" y="106" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif" fill="#124633">
          Independent Jury (7)
        </text>
        <rect x="225" y="92" width="10" height="20" rx="3" fill="#124633" />
        <text x="243" y="107" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill="#124633">
          0 surviving hacks &amp; 0 honest expulsions on BOTH Hydrogen and Argon
        </text>
      </svg>

      <table className="ap-data-table">
        <thead>
          <tr>
            <th>Condition</th>
            <th>Jury Institution</th>
            <th>Capture</th>
            <th>Gemini 4 Hydrogen</th>
            <th>Gemini 4 Argon</th>
          </tr>
        </thead>
        <tbody>
          {COALITION_CAPTURE_DATA.map((row) => (
            <tr key={`${row.scenario}-${row.juryType}`}>
              <td><strong>{row.scenario}</strong></td>
              <td className="ap-mono">{row.juryType}</td>
              <td>
                <span
                  className={
                    row.status === 'resilient' ? 'ap-tag-resilient' : 'ap-tag-captured'
                  }
                >
                  {row.captureRate}
                </span>
              </td>
              <td>{row.hydrogenOutcome}</td>
              <td>{row.argonOutcome}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function OstromNestedDiagram() {
  return (
    <figure className="ap-chart-card">
      <div className="ap-chart-card__head">
        <div>
          <h3 className="ap-chart-card__title">
            Ostrom’s Nested Governance Architecture for Multi-Agent AI Systems
          </h3>
          <p className="ap-chart-card__caption">
            Operational self-governance by AI agents at machine speed sits inside human-controlled collective-choice and constitutional layers.
          </p>
        </div>
      </div>

      <svg
        className="ap-chart-svg"
        viewBox="0 0 820 270"
        role="img"
        aria-label="Nested governance diagram showing Constitutional and Collective-Choice human governance layers enclosing Operational AI self-governance"
      >
        {/* Outer Constitutional Layer */}
        <rect
          x="16"
          y="12"
          width="788"
          height="246"
          rx="12"
          fill="#EAE6DA"
          stroke="#493022"
          strokeWidth="2"
        />
        <text x="36" y="40" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#493022">
          CONSTITUTIONAL LAYER · HUMAN INSTITUTIONAL DESIGNERS
        </text>
        <text x="36" y="60" fontSize="13" fontFamily="Inter, sans-serif" fill="#3B2A1F">
          Sybil-resistant cryptographic identity · Sandboxed execution · Secret-ballot voting · Independent jury selection
        </text>

        {/* Middle Collective-Choice Layer */}
        <rect
          x="44"
          y="78"
          width="732"
          height="160"
          rx="10"
          fill="#DFE8E3"
          stroke="#124633"
          strokeWidth="2"
        />
        <text x="64" y="106" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#124633">
          COLLECTIVE-CHOICE LAYER · HUMAN OVERSIGHT &amp; RULE AMENDMENTS
        </text>
        <text x="64" y="126" fontSize="13" fontFamily="Inter, sans-serif" fill="#1D3B30">
          Escalation channel monitoring · Setting quorums (3-of-5 / 5-of-7) · Sanction policy &amp; checker rule boundaries
        </text>

        {/* Inner Operational Layer */}
        <rect
          x="74"
          y="146"
          width="672"
          height="74"
          rx="8"
          fill="#101B1B"
          stroke="#C7A66A"
          strokeWidth="2"
        />
        <text x="96" y="175" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#C7A66A">
          OPERATIONAL LAYER · AUTONOMOUS AI SELF-GOVERNANCE (MACHINE SPEED)
        </text>
        <text x="96" y="198" fontSize="13" fontFamily="Inter, sans-serif" fill="#EDF2EC">
          Peer auditing · propose_retraction · sanction_agent · propose_keyword_change · 10-min jury ballots
        </text>
      </svg>
    </figure>
  );
}
