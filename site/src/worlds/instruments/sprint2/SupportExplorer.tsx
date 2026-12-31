import { useCallback, useId, useRef, useState } from 'react';
import {
  buildSymbolicCurves,
  DETENT_ORDER,
  DETENT_SPECS,
  detentFromAngle,
  ISOLATION_MODES,
  PAIR_ANCHOR_X,
  stepDetent,
  type IsolationMode,
  type SupportDetent,
} from './supportModel';

interface RotaryDialProps {
  detent: SupportDetent;
  onChangeDetent: (next: SupportDetent) => void;
  size: 'hero' | 'compact';
  reducedMotion: boolean;
}

export function RotaryDial({
  detent,
  onChangeDetent,
  size,
  reducedMotion,
}: RotaryDialProps) {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragAngle, setDragAngle] = useState<number | null>(null);
  const uid = useId();

  const targetAngle = DETENT_SPECS[detent].angleDeg;
  const displayedAngle = dragAngle !== null ? dragAngle : targetAngle;

  const angleFromPointer = useCallback((clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // 0 deg at 12 o'clock, negative left (-120), positive right (+120)
    const rad = Math.atan2(dx, -dy);
    const deg = (rad * 180) / Math.PI;
    // Clamp strictly to [-120, 120] — never wrap through the bottom dead zone
    if (deg < -120) return -120;
    if (deg > 120) return 120;
    return deg;
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      // Only capture on the rotatable grip, not on detent buttons
      if ((e.target as HTMLElement).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
      const ang = angleFromPointer(e.clientX, e.clientY);
      setDragAngle(ang);
      onChangeDetent(detentFromAngle(ang));
    },
    [angleFromPointer, onChangeDetent]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      const ang = angleFromPointer(e.clientX, e.clientY);
      setDragAngle(ang);
      const next = detentFromAngle(ang);
      if (next !== detent) {
        onChangeDetent(next);
      }
    },
    [dragging, angleFromPointer, detent, onChangeDetent]
  );

  const endDrag = useCallback(() => {
    if (!dragging) return;
    setDragging(false);
    setDragAngle(null);
  }, [dragging]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        onChangeDetent(stepDetent(detent, 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        onChangeDetent(stepDetent(detent, -1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        onChangeDetent('covered');
      } else if (e.key === 'End') {
        e.preventDefault();
        onChangeDetent('unseen');
      }
    },
    [detent, onChangeDetent]
  );

  // Build 72 knurl notches around circumference
  const knurls = [];
  for (let i = 0; i < 72; i++) {
    const a = (i * 5 * Math.PI) / 180;
    const x1 = 200 + Math.sin(a) * 156;
    const y1 = 200 - Math.cos(a) * 156;
    const x2 = 200 + Math.sin(a) * 168;
    const y2 = 200 - Math.cos(a) * 168;
    knurls.push(
      <line
        key={i}
        x1={x1.toFixed(1)}
        y1={y1.toFixed(1)}
        x2={x2.toFixed(1)}
        y2={y2.toFixed(1)}
        stroke="currentColor"
        strokeWidth={i % 6 === 0 ? 1.8 : 0.9}
        opacity={i % 6 === 0 ? 0.55 : 0.25}
      />
    );
  }

  return (
    <div
      className={`br-dial-wrap br-dial-wrap--${size}${
        dragging ? ' br-dial-wrap--pressed' : ''
      }`}
    >
      <div
        ref={dialRef}
        className="br-dial-grip"
        role="slider"
        tabIndex={0}
        aria-label="Dataset support detent dial"
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={DETENT_ORDER.indexOf(detent)}
        aria-valuetext={`${DETENT_SPECS[detent].label} — ${DETENT_SPECS[detent].headline}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
      >
        <svg
          className="br-dial-svg"
          viewBox="0 0 400 400"
          role="img"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`rim-${uid}`} x1="15%" y1="10%" x2="88%" y2="90%">
              <stop offset="0%" stopColor="#F8F5EC" />
              <stop offset="48%" stopColor="#CFCBC0" />
              <stop offset="100%" stopColor="#7C7970" />
            </linearGradient>
            <radialGradient id={`cap-${uid}`} cx="36%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#3B3E38" />
              <stop offset="55%" stopColor="#1D1F1B" />
              <stop offset="100%" stopColor="#10120F" />
            </radialGradient>
            <linearGradient id={`bevel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {/* Engraved 240-degree support arc */}
          <path
            d="M 41 292 A 184 184 0 1 1 359 292"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.35"
          />

          {/* Detent index ticks at -120, 0, +120 */}
          {DETENT_ORDER.map((d) => {
            const rad = (DETENT_SPECS[d].angleDeg * Math.PI) / 180;
            const active = d === detent;
            const x1 = 200 + Math.sin(rad) * 176;
            const y1 = 200 - Math.cos(rad) * 176;
            const x2 = 200 + Math.sin(rad) * 194;
            const y2 = 200 - Math.cos(rad) * 194;
            return (
              <line
                key={d}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={active ? '#A73512' : 'currentColor'}
                strokeWidth={active ? 4 : 2}
                strokeLinecap="round"
              />
            );
          })}

          {/* Machined outer concrete/aluminum skirt */}
          <circle
            cx="200"
            cy="200"
            r="168"
            fill={`url(#rim-${uid})`}
            stroke="#54524B"
            strokeWidth="1.5"
          />

          {/* Rotating knurled wheel + dark anodized cap + recessed orange pointer */}
          <g
            style={{
              transformOrigin: '200px 200px',
              transform: `rotate(${displayedAngle}deg)`,
              transition:
                dragging || reducedMotion
                  ? 'none'
                  : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <g color="#171916">{knurls}</g>
            <circle
              cx="200"
              cy="200"
              r="146"
              fill={`url(#cap-${uid})`}
              stroke={`url(#bevel-${uid})`}
              strokeWidth="2.5"
            />
            <circle
              cx="200"
              cy="200"
              r="118"
              fill="none"
              stroke="rgba(243,240,231,0.12)"
              strokeWidth="1"
            />
            <circle
              cx="200"
              cy="200"
              r="34"
              fill="#151714"
              stroke="rgba(243,240,231,0.22)"
              strokeWidth="1.2"
            />
            {/* Tactile pointer groove */}
            <rect
              x="196"
              y="60"
              width="8"
              height="68"
              rx="4"
              fill="#FFB449"
            />
            <circle cx="200" cy="70" r="3" fill="#A73512" />
          </g>
        </svg>
      </div>

      {/* Engraved clickable detent stops (≥44px targets) */}
      <div
        className={`br-detent-stops br-detent-stops--${size}`}
        role="group"
        aria-label="Support level detents"
      >
        {DETENT_ORDER.map((d) => {
          const isCurrent = d === detent;
          return (
            <button
              key={d}
              type="button"
              className={`br-detent-btn br-detent-btn--${d}${
                isCurrent ? ' br-detent-btn--active' : ''
              }`}
              aria-pressed={isCurrent}
              onClick={() => onChangeDetent(d)}
            >
              <span className="br-detent-btn__dot" aria-hidden="true" />
              <span>{DETENT_SPECS[d].label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ScopeDiagramProps {
  detent: SupportDetent;
  isolation: IsolationMode;
  compareSilhouette?: SupportDetent | null;
  sweepReveal?: boolean;
  compact?: boolean;
  caption?: string;
}

export function ScopeDiagram({
  detent,
  isolation,
  compareSilhouette = null,
  sweepReveal = false,
  compact = false,
  caption,
}: ScopeDiagramProps) {
  const uid = useId();
  const active = buildSymbolicCurves(detent);
  const ghost = compareSilhouette ? buildSymbolicCurves(compareSilhouette) : null;
  const spec = DETENT_SPECS[detent];

  const showConstrained = isolation === 'both' || isolation === 'constrained';
  const showDpo = isolation === 'both' || isolation === 'dpo';

  return (
    <figure className={`br-scope${compact ? ' br-scope--compact' : ''}`}>
      <div className="br-scope__bezel">
        <div className="br-scope__header">
          <span className="br-scope__stamp">Schematic · No measured results</span>
          <span className="br-scope__state">
            {spec.label.toUpperCase()} · {isolation.toUpperCase()}
          </span>
        </div>

        <svg
          className={`br-scope__svg${sweepReveal ? ' br-scope__svg--swept' : ''}`}
          viewBox="0 0 640 320"
          role="img"
          aria-label={`Symbolic support diagram at ${spec.label} support showing ${isolation}. ${spec.summary}`}
        >
          <defs>
            <pattern
              id={`hatch-${uid}`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="10"
                stroke="#BAF6CE"
                strokeWidth="1.2"
                strokeOpacity="0.24"
              />
            </pattern>
            <pattern
              id={`oos-${uid}`}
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
                stroke="#FFB449"
                strokeWidth="1"
                strokeOpacity="0.16"
              />
            </pattern>
          </defs>

          {/* Subtle engraved reticle lines (no numeric ticks) */}
          <line
            x1="58"
            y1="268"
            x2="604"
            y2="268"
            stroke="rgba(243,240,231,0.34)"
            strokeWidth="1.2"
          />
          <line
            x1="58"
            y1="38"
            x2="58"
            y2="268"
            stroke="rgba(243,240,231,0.34)"
            strokeWidth="1.2"
          />

          {/* Hatched empirical evidence region (narrows with dial turn) */}
          <rect
            x="58"
            y="42"
            width={Math.max(24, active.boundaryX - 58)}
            height="226"
            fill={`url(#hatch-${uid})`}
          />
          <rect
            x={active.boundaryX}
            y="42"
            width={Math.max(0, 604 - active.boundaryX)}
            height="226"
            fill={`url(#oos-${uid})`}
          />

          {/* Vertical support boundary line (carried across scroll cut) */}
          <line
            x1={active.boundaryX}
            y1="34"
            x2={active.boundaryX}
            y2="288"
            stroke="#BAF6CE"
            strokeWidth="1.8"
            strokeDasharray="6 4"
          />
          <text
            x={Math.min(520, Math.max(72, active.boundaryX + 8))}
            y="54"
            fill="#BAF6CE"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="0.06em"
          >
            SUPPORT BOUNDARY
          </text>

          {/* Optional registered A/B reference silhouette */}
          {ghost && (
            <g opacity="0.32">
              <line
                x1={ghost.boundaryX}
                y1="42"
                x2={ghost.boundaryX}
                y2="268"
                stroke="#F3F0E7"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              {showConstrained && (
                <path
                  d={ghost.constrainedPath}
                  fill="none"
                  stroke="#BAF6CE"
                  strokeWidth="2"
                />
              )}
              {showDpo && (
                <>
                  <path
                    d={ghost.dpoEmpiricalPath}
                    fill="none"
                    stroke="#FFB449"
                    strokeWidth="2"
                    strokeDasharray="7 5"
                  />
                  <path
                    d={ghost.dpoExtrapPath}
                    fill="none"
                    stroke="#FFB449"
                    strokeWidth="2"
                    strokeDasharray="4 6"
                  />
                </>
              )}
            </g>
          )}

          {/* Fixed chosen / rejected preference pair marker */}
          <line
            x1={PAIR_ANCHOR_X}
            y1="66"
            x2={PAIR_ANCHOR_X}
            y2="268"
            stroke="rgba(243,240,231,0.45)"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          <rect
            x={PAIR_ANCHOR_X - 58}
            y="246"
            width="116"
            height="18"
            rx="2"
            fill="#171916"
            stroke="rgba(243,240,231,0.45)"
            strokeWidth="1"
          />
          <text
            x={PAIR_ANCHOR_X}
            y="258"
            textAnchor="middle"
            fill="#F3F0E7"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            CHOSEN / REJECTED
          </text>

          {/* DPO preference curve (dashed amber + diamond) */}
          {showDpo && (
            <g>
              <path
                d={active.dpoEmpiricalPath}
                fill="none"
                stroke="#FFB449"
                strokeWidth="2.8"
                strokeDasharray="9 5"
              />
              <path
                d={active.dpoExtrapPath}
                fill="none"
                stroke="#FFB449"
                strokeWidth="2.4"
                strokeDasharray="4 6"
                opacity={detent === 'unseen' ? 0.95 : 0.65}
              />
              {/* Upward DPO preference arrow at the fixed pair */}
              <line
                x1={PAIR_ANCHOR_X}
                y1={active.dpoPairY + 40}
                x2={PAIR_ANCHOR_X}
                y2={active.dpoPairY + 6}
                stroke="#FFB449"
                strokeWidth="2.4"
              />
              <polygon
                points={`${PAIR_ANCHOR_X},${active.dpoPairY - 4} ${PAIR_ANCHOR_X - 7},${active.dpoPairY + 8} ${PAIR_ANCHOR_X + 7},${active.dpoPairY + 8}`}
                fill="#FFB449"
              />
              {/* Diamond shape marker for non-color differentiation */}
              <polygon
                points={`${PAIR_ANCHOR_X},${active.dpoPairY - 12} ${PAIR_ANCHOR_X + 6},${active.dpoPairY - 6} ${PAIR_ANCHOR_X},${active.dpoPairY} ${PAIR_ANCHOR_X - 6},${active.dpoPairY - 6}`}
                fill="#171916"
                stroke="#FFB449"
                strokeWidth="2"
              />
              <text
                x={PAIR_ANCHOR_X + 12}
                y={active.dpoPairY - 2}
                fill="#FFB449"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                DPO MARGIN
              </text>
              {detent === 'unseen' && (
                <g>
                  <rect
                    x="306"
                    y="142"
                    width="184"
                    height="24"
                    rx="2"
                    fill="#171916"
                    stroke="#FFB449"
                    strokeWidth="1.2"
                  />
                  <text
                    x="398"
                    y="158"
                    textAnchor="middle"
                    fill="#FFB449"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                  >
                    EXTRAPOLATION UNKNOWN
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Explicitly support-constrained curve (solid phosphor + circle) */}
          {showConstrained && (
            <g>
              <path
                d={active.constrainedPath}
                fill="none"
                stroke="#BAF6CE"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle
                cx={active.constrainedEnd.x}
                cy={active.constrainedEnd.y}
                r="6"
                fill="#171916"
                stroke="#BAF6CE"
                strokeWidth="2.5"
              />
              <text
                x={Math.max(76, active.constrainedEnd.x - 134)}
                y={active.constrainedEnd.y + 22}
                fill="#BAF6CE"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                CONSTRAINED
              </text>
            </g>
          )}

          {/* Axis labels (unscaled, directional) */}
          <text
            x="66"
            y="294"
            fill="#F3F0E7"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            opacity="0.82"
          >
            ← FAMILIAR ACTIONS
          </text>
          <text
            x="598"
            y="294"
            textAnchor="end"
            fill="#F3F0E7"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            opacity="0.82"
          >
            UNFAMILIAR ACTIONS →
          </text>
          <text
            x="22"
            y="154"
            transform="rotate(-90 22 154)"
            textAnchor="middle"
            fill="#F3F0E7"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            opacity="0.78"
          >
            RELATIVE PREFERENCE (UNSCALED)
          </text>
        </svg>

        {caption && <figcaption className="br-scope__caption">{caption}</figcaption>}
      </div>
    </figure>
  );
}

interface IsolationRockerProps {
  isolation: IsolationMode;
  onChangeIsolation: (next: IsolationMode) => void;
  onReset: () => void;
}

export function IsolationRocker({
  isolation,
  onChangeIsolation,
  onReset,
}: IsolationRockerProps) {
  return (
    <div className="br-rocker-bar">
      <div
        className="br-rocker"
        role="radiogroup"
        aria-label="Isolate schematic curves"
      >
        {ISOLATION_MODES.map((m) => {
          const active = m.id === isolation;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`br-rocker__btn${active ? ' br-rocker__btn--active' : ''}`}
              onClick={() => onChangeIsolation(m.id)}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <button type="button" className="br-reset-btn" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
