import {
  CHALLENGE_ORDER,
  CHALLENGE_SPECS,
  toggleGate,
  type ChallengeCaseId,
} from './mazeModel';

interface RegretMazeProps {
  caseId: ChallengeCaseId;
  onSelectCase: (next: ChallengeCaseId) => void;
  routeProgress?: number; // 0..1 for replay animation (1 = complete routes)
}

export function RegretMaze({
  caseId,
  onSelectCase,
  routeProgress = 1,
}: RegretMazeProps) {
  const spec = CHALLENGE_SPECS[caseId];

  // SVG path lengths for partial replay reveal
  const proPath = spec.directGateClosed
    ? 'M 96 200 L 424 200'
    : 'M 96 200 L 824 200';

  const antPath = !spec.directGateClosed
    ? 'M 96 212 L 824 212'
    : !spec.bypassGateClosed
    ? 'M 96 212 L 240 212 C 296 212, 326 92, 410 92 L 590 92 C 668 92, 704 212, 760 212 L 824 212'
    : 'M 96 212 L 240 212 C 296 212, 326 92, 410 92 L 496 92';

  const proLen = 740;
  const antLen = 960;
  const p = Math.max(0, Math.min(1, routeProgress));

  return (
    <section
      id="ft-cutaway"
      className="ft-cutaway"
      aria-labelledby="ft-cutaway-title"
    >
      <div className="ft-cutaway__inner">
        <header className="ft-cutaway__head">
          <div>
            <p className="ft-eyebrow ft-eyebrow--dark">CUTAWAY · ROUTE STENCIL</p>
            <h2 id="ft-cutaway-title" className="ft-command-title ft-command-title--dark">
              {spec.label} configuration
            </h2>
            <p className="ft-cutaway__lead">{spec.summary}</p>
          </div>

          <div
            className="ft-shuttle"
            role="radiogroup"
            aria-label="Challenge configuration"
          >
            {CHALLENGE_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === caseId}
                className={`ft-shuttle__btn${
                  id === caseId ? ' ft-shuttle__btn--active' : ''
                }`}
                onClick={() => onSelectCase(id)}
              >
                {CHALLENGE_SPECS[id].label}
              </button>
            ))}
          </div>
        </header>

        {/* Dark anodized inset route stencil */}
        <figure className="ft-stencil">
          <div className="ft-stencil__bar">
            <span className="ft-stencil__stamp">Schematic · No measured results</span>
            <span className="ft-stencil__hint">
              Touch either gate to cycle valid configurations
            </span>
          </div>

          <svg
            className="ft-stencil__svg"
            viewBox="0 0 920 320"
            role="img"
            aria-label={`Route cutaway for ${spec.label} challenge. Protagonist: ${spec.protagonistOutcome}. Antagonist: ${spec.antagonistOutcome}.`}
          >
            {/* Subtle directional range grid */}
            <line
              x1="40"
              y1="206"
              x2="880"
              y2="206"
              stroke="rgba(212,221,227,0.12)"
              strokeWidth="1"
            />

            {/* Direct lane channel */}
            <rect
              x="96"
              y="182"
              width="728"
              height="48"
              rx="6"
              fill="rgba(212,221,227,0.06)"
              stroke="rgba(212,221,227,0.22)"
              strokeWidth="1.2"
            />
            <text
              x="310"
              y="248"
              fill="#D4DDE3"
              fillOpacity="0.65"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.08em"
            >
              DIRECT LANE (PROTAGONIST + ANTAGONIST)
            </text>

            {/* Longer bypass lane channel */}
            <path
              d="M 240 182 C 288 182, 318 68, 410 68 L 590 68 C 676 68, 708 182, 760 182"
              fill="none"
              stroke="rgba(212,221,227,0.18)"
              strokeWidth="40"
              strokeLinecap="round"
            />
            <path
              d="M 240 182 C 288 182, 318 68, 410 68 L 590 68 C 676 68, 708 182, 760 182"
              fill="none"
              stroke="rgba(212,221,227,0.34)"
              strokeWidth="1.2"
              strokeDasharray="5 5"
            />
            <text
              x="500"
              y="40"
              textAnchor="middle"
              fill="#D4DDE3"
              fillOpacity="0.72"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.08em"
            >
              BYPASS LANE (ANTAGONIST CAPABLE)
            </text>

            {/* START & GOAL terminals */}
            <rect
              x="44"
              y="174"
              width="58"
              height="64"
              rx="4"
              fill="#152036"
              stroke="#D4DDE3"
              strokeWidth="1.5"
            />
            <text
              x="73"
              y="211"
              textAnchor="middle"
              fill="#D4DDE3"
              fontSize="12"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              START
            </text>

            <rect
              x="818"
              y="174"
              width="58"
              height="64"
              rx="4"
              fill="#152036"
              stroke="#A6E7FF"
              strokeWidth="1.5"
            />
            <text
              x="847"
              y="211"
              textAnchor="middle"
              fill="#A6E7FF"
              fontSize="12"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              GOAL
            </text>

            {/* Reachable Protagonist path (ice dashed + hollow circle) */}
            <path
              d={proPath}
              fill="none"
              stroke="#A6E7FF"
              strokeWidth="3.5"
              strokeDasharray="10 7"
              strokeDashoffset={Math.round((1 - p) * proLen)}
              opacity={p > 0.02 ? 1 : 0}
            />
            {p >= 0.95 && (
              <circle
                cx={spec.directGateClosed ? 424 : 810}
                cy={200}
                r="7"
                fill="#090F1D"
                stroke="#A6E7FF"
                strokeWidth="2.6"
              />
            )}

            {/* Reachable Antagonist path (hot coral solid + solid triangle) */}
            <path
              d={antPath}
              fill="none"
              stroke="#FF725E"
              strokeWidth="3.8"
              strokeDasharray={antLen}
              strokeDashoffset={Math.round((1 - p) * antLen)}
              opacity={p > 0.02 ? 1 : 0}
            />
            {p >= 0.95 && (
              <polygon
                points={
                  spec.bypassGateClosed && spec.directGateClosed
                    ? '504,92 490,84 490,100'
                    : '816,212 802,204 802,220'
                }
                fill="#FF725E"
              />
            )}

            {/* Clickable DIRECT GATE */}
            <g
              className="ft-gate"
              role="button"
              tabIndex={0}
              aria-label={`Direct Gate (${spec.directGateClosed ? 'Closed' : 'Open'}). Activate to toggle configuration.`}
              onClick={() => onSelectCase(toggleGate(caseId, 'direct'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCase(toggleGate(caseId, 'direct'));
                }
              }}
            >
              <rect
                x="432"
                y="172"
                width="32"
                height="68"
                rx="3"
                fill={spec.directGateClosed ? '#FF725E' : 'rgba(166,231,255,0.12)'}
                stroke={spec.directGateClosed ? '#FF725E' : '#A6E7FF'}
                strokeWidth="2"
              />
              <text
                x="448"
                y="266"
                textAnchor="middle"
                fill={spec.directGateClosed ? '#FF725E' : '#A6E7FF'}
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                DIRECT GATE: {spec.directGateClosed ? 'CLOSED' : 'OPEN'}
              </text>
            </g>

            {/* Clickable BYPASS GATE */}
            <g
              className="ft-gate"
              role="button"
              tabIndex={0}
              aria-label={`Bypass Gate (${spec.bypassGateClosed ? 'Closed' : 'Open'}). Activate to toggle configuration.`}
              onClick={() => onSelectCase(toggleGate(caseId, 'bypass'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCase(toggleGate(caseId, 'bypass'));
                }
              }}
            >
              <rect
                x="506"
                y="58"
                width="32"
                height="64"
                rx="3"
                fill={spec.bypassGateClosed ? '#FF725E' : 'rgba(166,231,255,0.12)'}
                stroke={spec.bypassGateClosed ? '#FF725E' : '#A6E7FF'}
                strokeWidth="2"
              />
              <text
                x="522"
                y="142"
                textAnchor="middle"
                fill={spec.bypassGateClosed ? '#FF725E' : '#A6E7FF'}
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                BYPASS GATE: {spec.bypassGateClosed ? 'CLOSED' : 'OPEN'}
              </text>
            </g>
          </svg>

          <figcaption className="ft-stencil__outcomes">
            <div className="ft-outcome-line ft-outcome-line--ice">
              <span>○ Protagonist (ice, dashed · direct-only)</span>
              <strong>{spec.protagonistOutcome}</strong>
            </div>
            <div className="ft-outcome-line ft-outcome-line--coral">
              <span>▶ Antagonist (coral, solid · bypass-capable)</span>
              <strong>{spec.antagonistOutcome}</strong>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
