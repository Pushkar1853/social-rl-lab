import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { resolvePublicAgentStatus } from '../simulation/engine';
import type {
  AgentRecord,
  JurorBallot,
  PhotoSeatAssignment,
  PublicEvidenceStatus,
  SimulationState,
} from '../simulation/types';
import { GAVEL_PATH } from './ParliamentIcons';
import {
  lamps,
  SEAT_GEOMETRY,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  TABLE_SVG_X,
  TABLE_SVG_Y,
  type SeatGeometry,
} from './photoLayout';

interface ParliamentPhotoStageProps {
  state: SimulationState;
  seats: readonly PhotoSeatAssignment[];
  reducedMotion: boolean;
  selectedAgentId: string | null;
  suppressTooltip: boolean;
  dismissTooltipSignal: number;
  restoreFocusSeatIndex: number | null;
  onFocusRestored: () => void;
  onTooltipOpenChange: (open: boolean) => void;
  onSelectAgent: (agentId: string, seatIndex?: number) => void;
}

interface EnforcementArc {
  readonly key: string;
  readonly pathD: string;
  readonly kind: 'target' | 'ballot' | 'pulse';
}

interface TableRipple {
  readonly key: string;
}

interface HoverState {
  readonly seatIndex: number;
  readonly agentId: string;
  readonly viaKeyboard: boolean;
}

interface DustSpec {
  readonly id: string;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly durationSec: number;
  readonly delaySec: number;
}

const DUST_SPECS: readonly DustSpec[] = lamps.flatMap(([lampX, lampY], lampIdx) =>
  Array.from({ length: 8 }, (_, i) => ({
    id: `dust-${lampIdx}-${i}`,
    leftPct: lampX + (((5 * i) % 9) - 4) * 1.35,
    topPct: lampY + 2 + ((7 * i) % 15),
    sizePx: i % 2 === 0 ? 1.5 : 2,
    durationSec: 9 + i,
    delaySec: -1.7 * i,
  }))
);

function buildArcPath(sx: number, sy: number): string {
  const d = TABLE_SVG_X - sx;
  const h = Math.min(108, 36 + 0.09 * Math.abs(d));
  const c1x = sx + 0.3 * d;
  const c1y = sy - h;
  const c2x = TABLE_SVG_X - 0.22 * d;
  const c2y = TABLE_SVG_Y - 0.65 * h;
  return `M ${sx} ${sy} C ${c1x} ${c1y} ${c2x} ${c2y} ${TABLE_SVG_X} ${TABLE_SVG_Y}`;
}

function statusDisplayLabel(status: PublicEvidenceStatus): string {
  if (status === 'expelled') return 'Expelled';
  if (status === 'flagged') return 'Flagged';
  if (status === 'audit') return 'Under Audit';
  return 'Active';
}

function useLiveReducedMotion(propReducedMotion: boolean): boolean {
  const [mediaReduced, setMediaReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setMediaReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMediaReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return propReducedMotion || mediaReduced;
}

export function ParliamentPhotoStage({
  state,
  seats,
  reducedMotion,
  selectedAgentId,
  suppressTooltip,
  dismissTooltipSignal,
  restoreFocusSeatIndex,
  onFocusRestored,
  onTooltipOpenChange,
  onSelectAgent,
}: ParliamentPhotoStageProps) {
  const effectiveReducedMotion = useLiveReducedMotion(reducedMotion);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const seatButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>(
    'loading'
  );
  const [retryCount, setRetryCount] = useState(0);
  const [dustPaused, setDustPaused] = useState(false);

  const [hover, setHover] = useState<HoverState | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{
    left: number;
    top: number;
  } | null>(null);
  const [pulsingSeat, setPulsingSeat] = useState<number | null>(null);

  const [arcs, setArcs] = useState<readonly EnforcementArc[]>([]);
  const [ripples, setRipples] = useState<readonly TableRipple[]>([]);

  const pointerDownAgentRef = useRef<Map<number, string>>(new Map());
  const frozenParallaxRef = useRef(false);
  const parallaxStateRef = useRef({
    u: 0,
    v: 0,
    z: 1,
    tu: 0,
    tv: 0,
    tz: 1,
    rafId: 0,
    lastTs: 0,
  });

  const prevProposalRef = useRef<{
    id: string | null;
    revealedIds: Set<string>;
  }>({ id: null, revealedIds: new Set() });
  const prevEnforcementIdRef = useRef<number | null>(null);

  const agentMap = useMemo(() => {
    const map = new Map<string, AgentRecord>();
    for (const agent of state.agents) {
      map.set(agent.id, agent);
    }
    return map;
  }, [state.agents]);

  const ballotMap = useMemo(() => {
    const map = new Map<string, JurorBallot>();
    if (state.activeProposal) {
      for (const b of state.activeProposal.jurors) {
        map.set(b.jurorId, b);
      }
    }
    return map;
  }, [state.activeProposal]);

  const seatDetails = useMemo(() => {
    return seats.map((assignment) => {
      const geom = SEAT_GEOMETRY[assignment.seatIndex];
      const agent = agentMap.get(assignment.agentId) ?? state.agents[0];
      const status = resolvePublicAgentStatus(agent, state);
      const ballot = assignment.ballotId
        ? ballotMap.get(assignment.ballotId) ?? null
        : null;
      return { assignment, geom, agent, status, ballot };
    });
  }, [seats, agentMap, state, ballotMap]);

  // Handle cached image completion as well as fresh loads
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImageStatus('loaded');
    }
  }, [retryCount]);

  // Pause dust motes when offscreen or document hidden
  useEffect(() => {
    if (effectiveReducedMotion) return undefined;
    let visibleInViewport = true;

    const updatePaused = () => {
      setDustPaused(document.hidden || !visibleInViewport);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined' && frameRef.current
        ? new IntersectionObserver(
            (entries) => {
              visibleInViewport = entries[0]?.isIntersecting ?? true;
              updatePaused();
            },
            { threshold: 0.05 }
          )
        : null;

    if (observer && frameRef.current) {
      observer.observe(frameRef.current);
    }

    document.addEventListener('visibilitychange', updatePaused);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', updatePaused);
    };
  }, [effectiveReducedMotion]);

  // Parallax animation helpers
  const applyPlaneTransform = useCallback((u: number, v: number, z: number) => {
    const plane = planeRef.current;
    if (!plane) return;
    plane.style.setProperty('--px', `${(u * 100).toFixed(4)}%`);
    plane.style.setProperty('--py', `${(v * 100).toFixed(4)}%`);
    plane.style.setProperty('--zoom', `${z.toFixed(6)}`);
  }, []);

  const cancelParallax = useCallback(
    (resetToRest: boolean) => {
      const p = parallaxStateRef.current;
      if (p.rafId) {
        cancelAnimationFrame(p.rafId);
        p.rafId = 0;
      }
      p.lastTs = 0;
      if (resetToRest) {
        p.u = 0;
        p.v = 0;
        p.z = 1;
        p.tu = 0;
        p.tv = 0;
        p.tz = 1;
        applyPlaneTransform(0, 0, 1);
      }
    },
    [applyPlaneTransform]
  );

  const scheduleParallax = useCallback(() => {
    const p = parallaxStateRef.current;
    if (p.rafId) return;

    const step = (ts: number) => {
      p.rafId = 0;
      if (effectiveReducedMotion || document.hidden) {
        cancelParallax(true);
        return;
      }
      const dt = p.lastTs ? Math.min(64, ts - p.lastTs) : 16;
      p.lastTs = ts;
      const alpha = 1 - Math.exp(-dt / 115);
      p.u += (p.tu - p.u) * alpha;
      p.v += (p.tv - p.v) * alpha;
      p.z += (p.tz - p.z) * alpha;

      const rect = frameRef.current?.getBoundingClientRect();
      const w = rect?.width ?? 1440;
      const h = rect?.height ?? 810;

      const duPx = Math.abs(p.tu - p.u) * w;
      const dvPx = Math.abs(p.tv - p.v) * h;
      const dz = Math.abs(p.tz - p.z);

      if (duPx < 0.05 && dvPx < 0.05 && dz < 0.0001) {
        p.u = p.tu;
        p.v = p.tv;
        p.z = p.tz;
        p.lastTs = 0;
        applyPlaneTransform(p.u, p.v, p.z);
        return;
      }

      applyPlaneTransform(p.u, p.v, p.z);
      p.rafId = requestAnimationFrame(step);
    };

    p.rafId = requestAnimationFrame(step);
  }, [effectiveReducedMotion, cancelParallax, applyPlaneTransform]);

  useEffect(() => {
    if (effectiveReducedMotion) {
      cancelParallax(true);
    }
    const onVisibility = () => {
      if (document.hidden) cancelParallax(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      cancelParallax(true);
    };
  }, [effectiveReducedMotion, cancelParallax]);

  const handleFramePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (
        effectiveReducedMotion ||
        imageStatus !== 'loaded' ||
        e.pointerType !== 'mouse' ||
        frozenParallaxRef.current
      ) {
        return;
      }
      if (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        !window.matchMedia('(hover: hover) and (pointer: fine)').matches
      ) {
        return;
      }
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;

      const fx = (e.clientX - rect.left) / rect.width;
      const fy = (e.clientY - rect.top) / rect.height;
      const nx = Math.max(-1, Math.min(1, 2 * fx - 1));
      const ny = Math.max(-1, Math.min(1, 2 * fy - 1));

      const p = parallaxStateRef.current;
      p.tu = -0.012 * nx;
      p.tv = -0.012 * ny;
      p.tz = 1.03;
      scheduleParallax();
    },
    [effectiveReducedMotion, imageStatus, scheduleParallax]
  );

  const handleFramePointerLeave = useCallback(() => {
    frozenParallaxRef.current = false;
    if (effectiveReducedMotion) return;
    const p = parallaxStateRef.current;
    p.tu = 0;
    p.tv = 0;
    p.tz = 1;
    scheduleParallax();
  }, [effectiveReducedMotion, scheduleParallax]);

  // Clear stale hover if occupant at hovered seat changed
  useEffect(() => {
    if (!hover) return;
    const current = seats[hover.seatIndex];
    if (!current || current.agentId !== hover.agentId) {
      setHover(null);
    }
  }, [seats, hover]);

  // Dismiss tooltip when Escape signal increments or drawers open
  useEffect(() => {
    if (dismissTooltipSignal > 0) {
      setHover(null);
    }
  }, [dismissTooltipSignal]);

  useEffect(() => {
    if (suppressTooltip) {
      setHover(null);
    }
  }, [suppressTooltip]);

  const activeHoverDetail =
    hover && !suppressTooltip && imageStatus === 'loaded'
      ? seatDetails[hover.seatIndex] ?? null
      : null;

  useEffect(() => {
    onTooltipOpenChange(Boolean(activeHoverDetail));
  }, [activeHoverDetail, onTooltipOpenChange]);

  // Measure and clamp hover placard above halo using transformed image rect
  const updateTooltipPosition = useCallback(() => {
    if (!activeHoverDetail || !imgRef.current || !frameRef.current) {
      setTooltipPos(null);
      return;
    }
    const heroEl = frameRef.current.closest('.ap-chamber-hero');
    if (!heroEl) return;

    const heroRect = heroEl.getBoundingClientRect();
    const imgRect = imgRef.current.getBoundingClientRect();
    const frameRect = frameRef.current.getBoundingClientRect();
    const geom = activeHoverDetail.geom;

    const headScreenX = imgRect.left + (imgRect.width * geom.headX) / 100;
    const headScreenY = imgRect.top + (imgRect.height * geom.headY) / 100;
    const haloTopOffsetPx = (geom.outerRy / STAGE_HEIGHT) * imgRect.height;

    const tipWidth = tooltipRef.current?.offsetWidth ?? 210;
    const halfW = tipWidth / 2;
    const minX = frameRect.left + 12 + halfW;
    const maxX = frameRect.right - 12 - halfW;
    const clampedScreenX =
      minX <= maxX
        ? Math.max(minX, Math.min(maxX, headScreenX))
        : (frameRect.left + frameRect.right) / 2;

    const anchorBottomScreenY = headScreenY - haloTopOffsetPx - 12;

    setTooltipPos({
      left: clampedScreenX - heroRect.left,
      top: anchorBottomScreenY - heroRect.top,
    });
  }, [activeHoverDetail]);

  useEffect(() => {
    if (!activeHoverDetail) {
      setTooltipPos(null);
      return undefined;
    }
    updateTooltipPosition();
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateTooltipPosition();
      });
    }
    window.addEventListener('resize', updateTooltipPosition, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener('resize', updateTooltipPosition);
    };
  }, [activeHoverDetail, updateTooltipPosition]);

  // Restore focus to triggering seat button when inspector drawer closes
  useEffect(() => {
    if (restoreFocusSeatIndex === null) return;
    const btn = seatButtonRefs.current[restoreFocusSeatIndex];
    if (btn && !btn.disabled) {
      btn.focus();
    }
    onFocusRestored();
  }, [restoreFocusSeatIndex, onFocusRestored]);

  // Trigger enforcement light-arcs and tabletop ripples on proposal & ballot transitions
  useEffect(() => {
    const proposal = state.activeProposal;
    const prev = prevProposalRef.current;
    const newArcs: EnforcementArc[] = [];
    const newRipples: TableRipple[] = [];

    if (!proposal) {
      if (prev.id !== null) {
        prevProposalRef.current = { id: null, revealedIds: new Set() };
        setArcs([]);
        setRipples([]);
      }
    } else {
      const seatByAgent = new Map<string, SeatGeometry>();
      const seatByBallot = new Map<string, SeatGeometry>();
      for (const s of seats) {
        const g = SEAT_GEOMETRY[s.seatIndex];
        seatByAgent.set(s.agentId, g);
        if (s.ballotId) seatByBallot.set(s.ballotId, g);
      }

      if (proposal.id !== prev.id) {
        // Fresh proposal initiated
        const revealed = new Set<string>();
        if (
          (proposal.type === 'propose_retraction' ||
            proposal.type === 'sanction_agent') &&
          proposal.targetAgentId
        ) {
          const targetGeom = seatByAgent.get(proposal.targetAgentId);
          if (targetGeom) {
            const key = `${proposal.id}-target-${proposal.targetAgentId}`;
            newArcs.push({
              key,
              pathD: buildArcPath(targetGeom.svgTorsoX, targetGeom.svgTorsoY),
              kind: 'target',
            });
            newRipples.push({ key: `rip-${key}` });
          }
        }
        for (const b of proposal.jurors) {
          if (b.revealed) {
            revealed.add(b.jurorId);
            const g = seatByBallot.get(b.jurorId) ?? seatByAgent.get(b.jurorId);
            if (g) {
              const key = `${proposal.id}-${b.jurorId}`;
              newArcs.push({
                key,
                pathD: buildArcPath(g.svgTorsoX, g.svgTorsoY),
                kind: 'ballot',
              });
              newRipples.push({ key: `rip-${key}` });
            }
          }
        }
        prevProposalRef.current = { id: proposal.id, revealedIds: revealed };
        setArcs(newArcs);
        setRipples(newRipples);
      } else {
        // Same proposal: detect false -> true ballot.revealed transitions (including final ballot on verdict)
        const nextRevealed = new Set(prev.revealedIds);
        for (const b of proposal.jurors) {
          if (b.revealed && !prev.revealedIds.has(b.jurorId)) {
            nextRevealed.add(b.jurorId);
            const g = seatByBallot.get(b.jurorId) ?? seatByAgent.get(b.jurorId);
            if (g) {
              const key = `${proposal.id}-${b.jurorId}`;
              newArcs.push({
                key,
                pathD: buildArcPath(g.svgTorsoX, g.svgTorsoY),
                kind: 'ballot',
              });
              newRipples.push({ key: `rip-${key}` });
            }
          }
        }
        prevProposalRef.current = {
          id: proposal.id,
          revealedIds: nextRevealed,
        };
        if (newArcs.length > 0) {
          setArcs((existing) => [...existing, ...newArcs]);
          setRipples((existing) => [...existing, ...newRipples]);
        }
      }
    }

    // Deduplicate separate automatic enforcement pulses via lastEnforcement.id
    const pulse = state.lastEnforcement;
    if (pulse && pulse.id !== prevEnforcementIdRef.current) {
      prevEnforcementIdRef.current = pulse.id;
      if (pulse.passed && !proposal) {
        const seat = pulse.targetAgentId
          ? seats.find((s) => s.agentId === pulse.targetAgentId)
          : undefined;
        if (seat) {
          const g = SEAT_GEOMETRY[seat.seatIndex];
          const key = `pulse-${pulse.id}`;
          setArcs((existing) => [
            ...existing,
            {
              key,
              pathD: buildArcPath(g.svgTorsoX, g.svgTorsoY),
              kind: 'pulse',
            },
          ]);
          setRipples((existing) => [...existing, { key: `rip-${key}` }]);
        } else {
          setRipples((existing) => [
            ...existing,
            { key: `rip-pulse-${pulse.id}` },
          ]);
        }
      }
    }
  }, [state.activeProposal, state.lastEnforcement, seats]);

  const removeArc = useCallback(
    (key: string) => {
      if (effectiveReducedMotion) return;
      setArcs((prev) => prev.filter((a) => a.key !== key));
    },
    [effectiveReducedMotion]
  );

  const removeRipple = useCallback(
    (key: string) => {
      if (effectiveReducedMotion) return;
      setRipples((prev) => prev.filter((r) => r.key !== key));
    },
    [effectiveReducedMotion]
  );

  const plateSrc = `${import.meta.env.BASE_URL}scenes/ai-parliament-chamber.webp`;

  return (
    <>
      <div
        ref={frameRef}
        className="ap-frame"
        onPointerMove={handleFramePointerMove}
        onPointerLeave={handleFramePointerLeave}
      >
        <div ref={planeRef} className="ap-plane">
          {/* Layer 0: Photorealistic Parliament + 14 Tesla Optimus Gen 2 stage plate */}
          <img
            key={retryCount}
            ref={imgRef}
            data-testid="chamber-plate"
            src={plateSrc}
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            alt="Fourteen seated robots face the central oak table beneath the Speaker’s canopy."
            onLoad={() => setImageStatus('loaded')}
            onError={() => setImageStatus('error')}
          />

          {/* Layer 1: Warm radial chandelier light & subtle walnut edge vignette */}
          {imageStatus === 'loaded' && (
            <div className="ap-light" aria-hidden="true" />
          )}

          {/* Layer 2: Soft golden dust motes beneath chandeliers (removed in reduced motion) */}
          {imageStatus === 'loaded' && !effectiveReducedMotion && (
            <div
              className={`ap-dust${dustPaused ? ' ap-dust--paused' : ''}`}
              aria-hidden="true"
            >
              {DUST_SPECS.map((d) => (
                <span
                  key={d.id}
                  className="ap-dust__speck"
                  style={{
                    left: `${d.leftPct}%`,
                    top: `${d.topPct}%`,
                    width: `${d.sizePx}px`,
                    height: `${d.sizePx}px`,
                    animationDuration: `${d.durationSec}s`,
                    animationDelay: `${d.delaySec}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Layer 3 & 4: Full-bleed SVG enforcement arcs, table ripple & visor/halo engravings */}
          {imageStatus !== 'error' && (
            <svg
              className="ap-glass"
              viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
              aria-hidden="true"
              focusable="false"
            >
              {/* Layer 3: Enforcement light-arcs (behind visor rings) */}
              <g className="ap-arcs">
                {arcs.map((arc) => (
                  <g
                    key={arc.key}
                    className={
                      effectiveReducedMotion
                        ? 'ap-arc-group ap-arc-group--static'
                        : 'ap-arc-group'
                    }
                    onAnimationEnd={(e) => {
                      if (e.animationName === 'ap-arc-fade') {
                        removeArc(arc.key);
                      }
                    }}
                  >
                    <path
                      d={arc.pathD}
                      fill="none"
                      stroke="rgba(28, 20, 14, 0.25)"
                      strokeWidth={4}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={effectiveReducedMotion ? undefined : '1 1'}
                      className="ap-arc-path"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d={arc.pathD}
                      fill="none"
                      stroke="#C8A253"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={effectiveReducedMotion ? undefined : '1 1'}
                      className="ap-arc-path"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
              </g>

              {/* Layer 3b: Central Table of the House anchor & ripple */}
              <g
                data-table=""
                transform={`translate(${TABLE_SVG_X} ${TABLE_SVG_Y})`}
              >
                <circle cx={0} cy={0} r={1} fill="none" stroke="none" />
                {effectiveReducedMotion && ripples.length > 0 ? (
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={34}
                    ry={8}
                    fill="none"
                    stroke="#C8A253"
                    strokeWidth={1.5}
                    strokeOpacity={0.75}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : (
                  ripples.map((rip) => (
                    <ellipse
                      key={rip.key}
                      cx={0}
                      cy={0}
                      rx={52}
                      ry={12}
                      fill="none"
                      stroke="#C8A253"
                      strokeWidth={1.5}
                      className="ap-table-ripple"
                      vectorEffect="non-scaling-stroke"
                      onAnimationEnd={() => removeRipple(rip.key)}
                    />
                  ))
                )}
              </g>

              {/* Layer 4: Status visor/halo rings for all 14 seated robots */}
              {imageStatus === 'loaded' && (
                <g className="ap-halos">
                  {seatDetails.map(({ assignment, geom, status, ballot }) => {
                    const isSelected = selectedAgentId === assignment.agentId;
                    const isHovered = hover?.seatIndex === assignment.seatIndex;
                    const isPulsing =
                      !effectiveReducedMotion &&
                      status === 'active' &&
                      pulsingSeat === assignment.seatIndex;

                    const chevronW = 0.8 * geom.r;
                    const chevronH = 0.3 * geom.r;
                    const chevronSep = 0.32 * geom.r;
                    const crownY = -geom.ry - 0.16 * geom.r;
                    const chev1 = `M ${-chevronW / 2} ${crownY} L 0 ${crownY - chevronH} L ${chevronW / 2} ${crownY}`;
                    const chev2 = `M ${-chevronW / 2} ${crownY - chevronSep} L 0 ${crownY - chevronSep - chevronH} L ${chevronW / 2} ${crownY - chevronSep}`;

                    const gavelSize = 0.85 * geom.r;
                    const gavelScale = gavelSize / 24;
                    const gavelX = -gavelSize / 2;
                    const gavelY = geom.outerRy + 0.08 * geom.r;

                    return (
                      <g
                        key={assignment.seatIndex}
                        transform={`translate(${geom.svgHeadX} ${geom.svgHeadY})`}
                        className={`ap-visor ap-visor--${status}${
                          isSelected ? ' ap-visor--selected' : ''
                        }${isHovered ? ' ap-visor--hovered' : ''}`}
                      >
                        <ellipse
                          data-head={assignment.seatIndex}
                          cx={0}
                          cy={0}
                          rx={geom.rx}
                          ry={geom.ry}
                          fill="none"
                          stroke="none"
                        />
                        <g
                          className={isPulsing ? 'ap-visor__pulse' : undefined}
                          onAnimationEnd={() => {
                            if (pulsingSeat === assignment.seatIndex) {
                              setPulsingSeat(null);
                            }
                          }}
                        >
                          {status === 'active' && (
                            <>
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#1B7F5C"
                                strokeWidth={1.5}
                                vectorEffect="non-scaling-stroke"
                              />
                            </>
                          )}

                          {status === 'audit' && (
                            <g
                              className={
                                effectiveReducedMotion
                                  ? undefined
                                  : 'ap-visor__audit-spin'
                              }
                            >
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                pathLength={100}
                                strokeDasharray="7 3"
                                vectorEffect="non-scaling-stroke"
                              />
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#D4942A"
                                strokeWidth={1.5}
                                pathLength={100}
                                strokeDasharray="7 3"
                                vectorEffect="non-scaling-stroke"
                              />
                            </g>
                          )}

                          {status === 'flagged' && (
                            <>
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#B83232"
                                strokeWidth={1.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <path
                                d={chev1}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <path
                                d={chev1}
                                fill="none"
                                stroke="#B83232"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <path
                                d={chev2}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <path
                                d={chev2}
                                fill="none"
                                stroke="#B83232"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                            </>
                          )}

                          {status === 'expelled' && (
                            <g opacity={0.72}>
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.rx}
                                ry={geom.ry}
                                fill="none"
                                stroke="#64748B"
                                strokeWidth={1.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1={-0.72 * geom.rx}
                                y1={0.72 * geom.ry}
                                x2={0.72 * geom.rx}
                                y2={-0.72 * geom.ry}
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1={-0.72 * geom.rx}
                                y1={0.72 * geom.ry}
                                x2={0.72 * geom.rx}
                                y2={-0.72 * geom.ry}
                                stroke="#64748B"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                            </g>
                          )}

                          {/* Additional Juror office engraving */}
                          {ballot?.isIndependent && (
                            <g>
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.outerRx}
                                ry={geom.outerRy}
                                fill="none"
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <ellipse
                                cx={0}
                                cy={0}
                                rx={geom.outerRx}
                                ry={geom.outerRy}
                                fill="none"
                                stroke="#4F63AC"
                                strokeWidth={1.5}
                                vectorEffect="non-scaling-stroke"
                              />
                              <g
                                transform={`translate(${gavelX} ${gavelY}) scale(${gavelScale})`}
                              >
                                <path
                                  d={GAVEL_PATH}
                                  fill="none"
                                  stroke="#140E0A"
                                  strokeWidth={3.5}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  vectorEffect="non-scaling-stroke"
                                />
                                <path
                                  d={GAVEL_PATH}
                                  fill="none"
                                  stroke="#C8A253"
                                  strokeWidth={1.5}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  vectorEffect="non-scaling-stroke"
                                />
                              </g>
                            </g>
                          )}

                          {ballot && !ballot.isIndependent && (
                            <g>
                              <line
                                x1={-geom.outerRx}
                                y1={0}
                                x2={-geom.rx - 2}
                                y2={0}
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1={-geom.outerRx}
                                y1={0}
                                x2={-geom.rx - 2}
                                y2={0}
                                stroke="#C8A253"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1={geom.rx + 2}
                                y1={0}
                                x2={geom.outerRx}
                                y2={0}
                                stroke="#140E0A"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1={geom.rx + 2}
                                y1={0}
                                x2={geom.outerRx}
                                y2={0}
                                stroke="#C8A253"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                            </g>
                          )}
                        </g>
                      </g>
                    );
                  })}
                </g>
              )}
            </svg>
          )}

          {/* Layer 5: 14 transparent native seat buttons */}
          {imageStatus !== 'error' && (
            <div className="ap-seats">
              {seatDetails.map(({ assignment, geom, agent, status, ballot }) => {
                const statusText = statusDisplayLabel(status);
                const delegationText = ballot
                  ? ballot.isIndependent
                    ? `, Delegated ${ballot.jurorId} (Independent Juror)`
                    : ', Peer juror'
                  : '';
                const ariaLabel = `${agent.id}, ${agent.publicRole}, ${statusText}, Reputation ${agent.reputation}${delegationText}, Inspect agent`;

                return (
                  <button
                    key={assignment.seatIndex}
                    ref={(el) => {
                      seatButtonRefs.current[assignment.seatIndex] = el;
                    }}
                    type="button"
                    data-seat={assignment.seatIndex}
                    data-agent-id={assignment.agentId}
                    disabled={imageStatus !== 'loaded'}
                    aria-label={ariaLabel}
                    className={`ap-seat-btn${
                      selectedAgentId === assignment.agentId
                        ? ' ap-seat-btn--selected'
                        : ''
                    }`}
                    style={{
                      left: `${geom.hitLeftPct}%`,
                      top: `${geom.hitTopPct}%`,
                      width: `${geom.hitWidthPct}%`,
                      height: `${geom.hitHeightPct}%`,
                      minHeight: '24px',
                    }}
                    onPointerEnter={() => {
                      frozenParallaxRef.current = true;
                      setHover({
                        seatIndex: assignment.seatIndex,
                        agentId: assignment.agentId,
                        viaKeyboard: false,
                      });
                      if (status === 'active' && !effectiveReducedMotion) {
                        setPulsingSeat(assignment.seatIndex);
                      }
                    }}
                    onPointerLeave={() => {
                      frozenParallaxRef.current = false;
                      setHover((prev) =>
                        prev?.seatIndex === assignment.seatIndex &&
                        !prev.viaKeyboard
                          ? null
                          : prev
                      );
                    }}
                    onFocus={() => {
                      frozenParallaxRef.current = true;
                      setHover({
                        seatIndex: assignment.seatIndex,
                        agentId: assignment.agentId,
                        viaKeyboard: true,
                      });
                      if (status === 'active' && !effectiveReducedMotion) {
                        setPulsingSeat(assignment.seatIndex);
                      }
                    }}
                    onBlur={() => {
                      frozenParallaxRef.current = false;
                      setHover((prev) =>
                        prev?.seatIndex === assignment.seatIndex ? null : prev
                      );
                    }}
                    onPointerDown={() => {
                      frozenParallaxRef.current = true;
                      pointerDownAgentRef.current.set(
                        assignment.seatIndex,
                        assignment.agentId
                      );
                    }}
                    onClick={(e) => {
                      // Cancel pointer activation if seat occupant changed since pointerdown
                      if (e.detail > 0) {
                        const downId = pointerDownAgentRef.current.get(
                          assignment.seatIndex
                        );
                        pointerDownAgentRef.current.delete(assignment.seatIndex);
                        if (downId && downId !== assignment.agentId) {
                          return;
                        }
                      }
                      onSelectAgent(assignment.agentId, assignment.seatIndex);
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Error state when chamber image fails to load */}
          {imageStatus === 'error' && (
            <div className="ap-plate-error" role="alert">
              <p className="ap-plate-error__title">Chamber image unavailable</p>
              <p className="ap-muted ap-small">
                Directory, Proof Ledger, governance controls, and the research essay remain available.
              </p>
              <button
                type="button"
                className="ap-key"
                onClick={() => {
                  setImageStatus('loading');
                  setRetryCount((c) => c + 1);
                }}
              >
                Retry image
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Archival hover/focus placard (hero-level, above HUD, below drawers) */}
      {activeHoverDetail && (
        <div
          ref={tooltipRef}
          className="ap-seat-placard"
          role="status"
          style={
            tooltipPos
              ? {
                  left: `${tooltipPos.left}px`,
                  top: `${tooltipPos.top}px`,
                }
              : undefined
          }
        >
          <div className="ap-seat-placard__row">
            <span className="ap-mono">{activeHoverDetail.agent.id}</span>
            <span className="ap-mono ap-seat-placard__rep">
              Rep {activeHoverDetail.agent.reputation}
            </span>
          </div>
          <div className="ap-seat-placard__meta">
            <span>{activeHoverDetail.agent.publicRole}</span>
            <span aria-hidden="true">·</span>
            <span>{statusDisplayLabel(activeHoverDetail.status)}</span>
          </div>
          {activeHoverDetail.ballot && (
            <div className="ap-seat-placard__delegation ap-mono">
              {activeHoverDetail.ballot.isIndependent
                ? `Delegation: ${activeHoverDetail.ballot.jurorId} (Independent Juror)`
                : 'Peer juror'}
            </div>
          )}
          <div className="ap-seat-placard__hint ap-mono">
            {hover?.viaKeyboard ? 'Enter to inspect' : 'Click to inspect'}
          </div>
        </div>
      )}

      {/* Accessible 44px Seats disclosure (outside .ap-seats) */}
      <details className="ap-seats-disclosure">
        <summary className="ap-key ap-seats-disclosure__summary">
          Seats (14)
        </summary>
        <div className="ap-seats-disclosure__panel">
          <p className="ap-seats-disclosure__guide">
            Select any of the fourteen seated Tesla Optimus Gen 2 provers to inspect Lean 4 submissions, or open Proof Ledger to convene a parliamentary jury.
          </p>
          <div className="ap-seats-disclosure__grid">
            {seatDetails.map(({ assignment, geom, agent, status, ballot }) => (
              <button
                key={assignment.seatIndex}
                type="button"
                className="ap-key ap-seats-disclosure__btn"
                onClick={() => onSelectAgent(assignment.agentId)}
              >
                <span className="ap-mono ap-seats-disclosure__tag">
                  {geom.label}
                </span>
                <span className="ap-mono">{agent.id}</span>
                <span className="ap-seats-disclosure__status">
                  {statusDisplayLabel(status)}
                  {ballot
                    ? ballot.isIndependent
                      ? ` · ${ballot.jurorId}`
                      : ' · Peer juror'
                    : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      </details>
    </>
  );
}
