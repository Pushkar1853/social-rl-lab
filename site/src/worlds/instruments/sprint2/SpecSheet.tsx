import { useId, useState } from 'react';
import type { Sprint2RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';
import { DETENT_SPECS, type SupportDetent } from './supportModel';

interface SpecSheetProps {
  validated: ValidatedSprintSlot<Sprint2RunRecord>;
  evaluationProtocol: string;
  detent: SupportDetent;
  reducedMotion: boolean;
}

const MANUAL_DEFINITIONS: readonly {
  readonly term: string;
  readonly symbol: string;
  readonly meaning: string;
}[] = [
  {
    term: 'Dataset support',
    symbol: 'supp(D)',
    meaning:
      'Actions and completions observed often enough under the reference/behavior distribution to ground comparisons.',
  },
  {
    term: 'Support constraint',
    symbol: 'π ≪ π_ref',
    meaning:
      'An illustrative offline RL restriction that penalizes or blocks movement into unfamiliar actions. Hard boundaries are one example, not universal.',
  },
  {
    term: 'DPO preference margin',
    symbol: 'β[log(π/π_ref)_c − log(π/π_ref)_r]',
    meaning:
      'Implicit log-ratio difference between chosen and rejected completions. A positive margin does not establish independent utility.',
  },
  {
    term: 'Extrapolation unknown',
    symbol: 'OOD',
    meaning:
      'Once empirical evidence retreats from a pair, preference ordering beyond the boundary is unobserved and utility is withheld.',
  },
];

export function SpecSheet({
  validated,
  evaluationProtocol,
  detent,
  reducedMotion,
}: SpecSheetProps) {
  const [maskLifted, setMaskLifted] = useState(false);
  const uid = useId();
  const activeSpec = DETENT_SPECS[detent];
  const slot = validated.ok ? validated.slot : null;

  return (
    <section
      id="br-manual"
      className="br-manual"
      aria-labelledby="br-manual-title"
    >
      {/* Folded-section edge rule carried from dark smoked glass */}
      <div className="br-manual__fold" aria-hidden="true">
        <span className="br-manual__fold-code">SECTION 03 · SERVICE MANUAL</span>
        <span className="br-manual__fold-code">ENAMEL PLATE · SCHEMATIC</span>
      </div>

      <div className="br-manual__inner">
        <header className="br-manual__head">
          <p className="br-eyebrow br-eyebrow--dark">TRAINING SIGNAL &amp; ASSUMPTION CUTAWAY</p>
          <h2 id="br-manual-title" className="br-chapter-title br-chapter-title--dark">
            What a margin assumes
          </h2>
        </header>

        {/* Formula across the top */}
        <div className="br-formula-band" aria-label="DPO preference margin formula">
          <div className="br-formula-display">
            <span className="br-formula-beta">β</span>
            <span className="br-formula-bracket">[</span>
            <span>
              log(π / π<sub>ref</sub>)<sub>chosen</sub>
            </span>
            <span className="br-formula-op">−</span>
            <span>
              log(π / π<sub>ref</sub>)<sub>rejected</sub>
            </span>
            <span className="br-formula-bracket">]</span>
          </div>
          <p className="br-formula-note">
            DPO optimizes this relative log-ratio margin directly on paired comparisons. A
            margin compares two responses against each other — it does not independently
            measure real-world utility outside dataset support.
          </p>
        </div>

        {/* Cutaway of the evidence mask with tactile Lift mask control */}
        <div className="br-cutaway">
          <div className="br-cutaway__bar">
            <div>
              <span className="br-cutaway__tag">Schematic · No measured results</span>
              <p className="br-cutaway__lead">
                {maskLifted
                  ? 'Mask lifted: exposed dashed zone shows where preference direction is extrapolated without empirical coverage.'
                  : 'Press “Lift mask” to peel back the enamel plate and expose where the schematic assumes extrapolation.'}
              </p>
            </div>
            <button
              type="button"
              className={`br-lift-btn${maskLifted ? ' br-lift-btn--lifted' : ''}`}
              aria-pressed={maskLifted}
              onClick={() => setMaskLifted((v) => !v)}
            >
              {maskLifted ? 'Lower mask' : 'Lift mask'}
            </button>
          </div>

          <div className="br-cutaway__stage">
            <svg
              className="br-cutaway__svg"
              viewBox="0 0 880 260"
              role="img"
              aria-label={
                maskLifted
                  ? 'Evidence mask lifted: reveals supported hatched region on the left and unsupported assumed-extrapolation region on the right.'
                  : 'Evidence mask closed over the unsupported action region; press Lift mask to inspect assumed extrapolation.'
              }
            >
              <defs>
                <pattern
                  id={`enamel-hatch-${uid}`}
                  width="10"
                  height="10"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(40)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="10"
                    stroke="#171916"
                    strokeWidth="1.2"
                    strokeOpacity="0.22"
                  />
                </pattern>
                <pattern
                  id={`unsup-hatch-${uid}`}
                  width="12"
                  height="12"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(-45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="12"
                    stroke="#A73512"
                    strokeWidth="1.4"
                    strokeOpacity="0.38"
                  />
                </pattern>
              </defs>

              {/* Base cutaway chassis */}
              <rect
                x="20"
                y="24"
                width="840"
                height="208"
                fill="#EAE6DA"
                stroke="#171916"
                strokeWidth="1.5"
              />

              {/* Left: empirical evidence region */}
              <rect
                x="20"
                y="24"
                width="360"
                height="208"
                fill={`url(#enamel-hatch-${uid})`}
              />
              <text
                x="42"
                y="54"
                fill="#171916"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                EMPIRICAL EVIDENCE REGION
              </text>
              <path
                d="M 48 188 C 145 176, 250 132, 380 108"
                fill="none"
                stroke="#171916"
                strokeWidth="3"
              />

              {/* Right: unsupported region (always hatched, exposed when mask lifted) */}
              <rect
                x="380"
                y="24"
                width="480"
                height="208"
                fill={`url(#unsup-hatch-${uid})`}
              />
              <path
                d="M 380 108 C 510 88, 660 72, 824 60"
                fill="none"
                stroke="#A73512"
                strokeWidth="3"
                strokeDasharray="9 6"
              />
              <text
                x="412"
                y="58"
                fill="#A73512"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                UNSUPPORTED REGION · EXTRAPOLATION ASSUMED
              </text>
              <text
                x="412"
                y="144"
                fill="#171916"
                fontSize="13"
                fontFamily="IBM Plex Mono, monospace"
              >
                No paired preference samples ground the slope here.
              </text>
              <text
                x="412"
                y="168"
                fill="#A73512"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
              >
                Active dial state: {activeSpec.label} — {activeSpec.utilityStatus}
              </text>

              {/* Boundary seam */}
              <line
                x1="380"
                y1="16"
                x2="380"
                y2="242"
                stroke="#171916"
                strokeWidth="2"
                strokeDasharray="6 4"
              />

              {/* Movable enamel mask plate covering the unsupported half */}
              <g
                className="br-mask-plate"
                style={{
                  transform: maskLifted
                    ? 'translateY(-148px) rotate(-2.2deg)'
                    : 'translateY(0px) rotate(0deg)',
                  transformOrigin: '380px 24px',
                  transition: reducedMotion
                    ? 'none'
                    : 'transform 520ms cubic-bezier(0.16, 0.84, 0.24, 1)',
                }}
              >
                <rect
                  x="382"
                  y="26"
                  width="476"
                  height="204"
                  fill="#F3F0E7"
                  stroke="#171916"
                  strokeWidth="1.5"
                />
                <line
                  x1="406"
                  y1="196"
                  x2="834"
                  y2="196"
                  stroke="#171916"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
                <text
                  x="412"
                  y="98"
                  fill="#171916"
                  fontSize="15"
                  fontFamily="Archivo Variable, Archivo, sans-serif"
                  fontWeight="600"
                >
                  EVIDENCE MASK PLATE (CLOSED)
                </text>
                <text
                  x="412"
                  y="124"
                  fill="#171916"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                  opacity="0.75"
                >
                  Press “Lift mask” to inspect unsupported extrapolation assumptions.
                </text>
                <circle cx="834" cy="48" r="5" fill="#D1CEC5" stroke="#171916" />
                <circle cx="834" cy="208" r="5" fill="#D1CEC5" stroke="#171916" />
              </g>
            </svg>
          </div>
        </div>

        {/* Ruled definitions & open evaluation question (no cards, no numeric scores) */}
        <div className="br-manual__grid">
          <div>
            <h3 className="br-subhead">Operational definitions</h3>
            <dl className="br-ruled-list">
              {MANUAL_DEFINITIONS.map((item) => (
                <div key={item.term} className="br-ruled-row">
                  <dt className="br-ruled-row__term">
                    <span>{item.term}</span>
                    <code>{item.symbol}</code>
                  </dt>
                  <dd className="br-ruled-row__desc">{item.meaning}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h3 className="br-subhead">Open evaluation question</h3>
            <p className="br-manual__protocol">{evaluationProtocol}</p>

            {slot && (
              <div className="br-reserved">
                <p className="br-reserved__status">
                  Experiment slot: <strong>Awaiting Sprint 2 run</strong> (0 recorded runs)
                </p>
                <ul className="br-reserved__list">
                  {slot.reservedFigures.map((fig) => (
                    <li key={fig.id} className="br-reserved__item">
                      <span className="br-reserved__title">{fig.title}</span>
                      <span className="br-reserved__axes">{fig.axes}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
