import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import '../styles/sprint3-atlas.css';
import sprint3RunData from '../data/sprints/sprint3-run.json';
import type { Sprint3RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import { useTrackProgress } from './shared/useTrackProgress';
import {
  AGENT_IDS,
  AGENT_META,
  commitFactualSnapshot,
  createInitialSnapshot,
  evaluateFork,
  getDefaultAlternativeAction,
  getDefaultFactualAction,
  getDefaultObserver,
  getLegalActionsForAgent,
  MAP_NODES,
  type AgentId,
  type CommonsSnapshot,
  type InterventionId,
} from './instruments/sprint3/commonsModel';
import {
  CommonsGrid,
  type CompareLayerMode,
} from './instruments/sprint3/CommonsGrid';
import { InfluenceDiagnostic } from './instruments/sprint3/InfluenceDiagnostic';
import { FieldNotes } from './instruments/sprint3/FieldNotes';

interface LivingCommonsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function LivingCommonsWorld({
  reducedMotion,
  onExitToDesktop,
}: LivingCommonsWorldProps) {
  const uid = useId();
  const { registryEntry, validated, h1Ref, reduced } =
    useInstrumentWorld<Sprint3RunRecord>(
      'social-influence',
      sprint3RunData,
      reducedMotion,
      onExitToDesktop
    );

  const [snapshot, setSnapshot] = useState<CommonsSnapshot>(createInitialSnapshot);
  const [history, setHistory] = useState<CommonsSnapshot[]>([]);
  const [actor, setActor] = useState<AgentId>('A');
  const [observer, setObserver] = useState<AgentId>('B');
  const [factualId, setFactualId] = useState<InterventionId>('harvest-west');
  const [altId, setAltId] = useState<InterventionId>('wait');
  const [layerMode, setLayerMode] = useState<CompareLayerMode>('both');
  const [splitPercent, setSplitPercent] = useState<number>(52);
  const [replayStage, setReplayStage] = useState<0 | 1 | 2>(0);
  const [announcement, setAnnouncement] = useState('');
  const [chromeTone, setChromeTone] = useState<'dark' | 'light'>('dark');

  const trackRef = useRef<HTMLElement | null>(null);
  const tracingWrapRef = useRef<HTMLDivElement | null>(null);
  const nightRef = useRef<HTMLElement | null>(null);

  const progress = useTrackProgress(trackRef, reduced);

  useEffect(() => {
    const updateTone = () => {
      const tracingTop =
        tracingWrapRef.current?.getBoundingClientRect().top ?? Infinity;
      const nightTop = nightRef.current?.getBoundingClientRect().top ?? Infinity;
      if (nightTop <= 56) {
        setChromeTone('dark');
      } else if (tracingTop <= 56) {
        setChromeTone('light');
      } else {
        setChromeTone('dark');
      }
    };
    updateTone();
    window.addEventListener('scroll', updateTone, { passive: true });
    window.addEventListener('resize', updateTone, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateTone);
      window.removeEventListener('resize', updateTone);
    };
  }, []);

  const legalActions = useMemo(
    () => getLegalActionsForAgent(snapshot, actor),
    [snapshot, actor]
  );

  const comparison = useMemo(
    () => evaluateFork(snapshot, actor, observer, factualId, altId),
    [snapshot, actor, observer, factualId, altId]
  );

  const handleSelectActor = useCallback(
    (nextActor: AgentId) => {
      const nextObs =
        nextActor === observer ? getDefaultObserver(nextActor) : observer;
      const nextFac = getDefaultFactualAction(snapshot, nextActor);
      const nextAlt = getDefaultAlternativeAction(snapshot, nextActor, nextFac);
      setActor(nextActor);
      setObserver(nextObs);
      setFactualId(nextFac);
      setAltId(nextAlt);
      setReplayStage(0);
      setAnnouncement(
        `Actor set to ${AGENT_META[nextActor].name}, observer ${AGENT_META[nextObs].name}.`
      );
    },
    [observer, snapshot]
  );

  const handleSelectObserver = useCallback((nextObs: AgentId) => {
    setObserver(nextObs);
    setReplayStage(0);
    setAnnouncement(
      `Observer switched to ${AGENT_META[nextObs].name} with pre-action snapshot preserved.`
    );
  }, []);

  const handleAdvance = useCallback(() => {
    const nextSnap = commitFactualSnapshot(comparison);
    setHistory((prev) => [...prev, snapshot]);
    setSnapshot(nextSnap);
    const nextFac = getDefaultFactualAction(nextSnap, actor);
    const nextAlt = getDefaultAlternativeAction(nextSnap, actor, nextFac);
    setFactualId(nextFac);
    setAltId(nextAlt);
    setReplayStage(0);
    setAnnouncement(
      `Committed factual move (${actor}: ${comparison.factual.action.label}) to step ${nextSnap.step}.`
    );
  }, [actor, comparison, snapshot]);

  const handleBack = useCallback(() => {
    if (history.length === 0) return;
    const prior = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setSnapshot(prior);
    const nextFac = getDefaultFactualAction(prior, actor);
    const nextAlt = getDefaultAlternativeAction(prior, actor, nextFac);
    setFactualId(nextFac);
    setAltId(nextAlt);
    setReplayStage(0);
    setAnnouncement(`Restored prior snapshot at step ${prior.step}.`);
  }, [actor, history]);

  const handleReset = useCallback(() => {
    const init = createInitialSnapshot();
    setSnapshot(init);
    setHistory([]);
    setActor('A');
    setObserver('B');
    setFactualId('harvest-west');
    setAltId('wait');
    setLayerMode('both');
    setSplitPercent(52);
    setReplayStage(0);
    setAnnouncement('Reset to opening snapshot with Agent A and observer B.');
  }, []);

  const handleCompassStep = useCallback(() => {
    setReplayStage((prev) => {
      const next = ((prev + 1) % 3) as 0 | 1 | 2;
      const labels = [
        'Stage 1: Pre-action snapshot held fixed',
        `Stage 2: ${actor} factual (${comparison.factual.action.label}) vs alternative (${comparison.alternative.action.label})`,
        `Stage 3: Observer ${observer} verdict — ${comparison.verdict}`,
      ];
      setAnnouncement(labels[next]);
      return next;
    });
  }, [actor, comparison, observer]);

  // 240svh scroll phases:
  // 0..0.33: foreground reeds shift 24px against 8px terrain drift; fork enlarges
  // 0.33..0.66: title turns into small place name; reachable trails draw
  // 0.66..1.00: pale silt tracing sheet unrolls along the river; fixed registration cross aligns
  const pDescend = reduced ? 0 : clamp01(progress / 0.33);
  const pTrails = reduced ? 0 : clamp01((progress - 0.33) / 0.33);
  const pSheet = reduced ? 0 : clamp01((progress - 0.66) / 0.34);

  // Subtle recenter offset when user clicks A/B/C without displacing focus
  const actorNode = MAP_NODES[snapshot.positions[actor]];
  const panX = reduced ? 0 : (480 - actorNode.x) * 0.04;
  const panY = reduced ? 0 : (280 - actorNode.y) * 0.04;

  const compassAngles = [0, 120, 240] as const;

  return (
    <main
      className="at-world"
      data-sprint="3"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="at-skip" href="#at-tracing">
        Skip to counterfactual tracing sheet
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Subordinate fixed atlas strip (≤56px desktop, ≤48px phone) */}
      <header className={`at-chrome at-chrome--${chromeTone}`}>
        <div className="at-chrome__left">
          <span className="at-chrome__plate">04 · SOCIAL INFLUENCE</span>
        </div>

        <nav className="at-chrome__nav" aria-label="Research worlds">
          {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
            const item = EDITORIAL_SPRINT_META[sprintId];
            const isCurrent = sprintId === 'social-influence';
            return (
              <a
                key={sprintId}
                href={`?world=${sprintId}#world/${sprintId}`}
                className={`at-chrome__link${
                  isCurrent ? ' at-chrome__link--current' : ''
                }`}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Sprint ${item.padded}: ${item.navTopic}`}
              >
                {item.padded}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="at-chrome__exit"
          onClick={onExitToDesktop}
        >
          Desktop
        </button>
      </header>

      {/* BAND 1 — "SHARED GROUND" (240svh deep estuary dark landscape) */}
      <section
        ref={trackRef}
        className={`at-track${reduced ? ' at-track--reduced' : ''}`}
        aria-labelledby="at-title"
      >
        <div className="at-stage">
          {/* Preview status stamp */}
          <div
            className="at-preview-stamp"
            style={{ opacity: 1 - pSheet * 0.35 }}
          >
            Mechanism preview · Awaiting run
          </div>

          {/* Full-bleed branching estuary SVG terrain */}
          <svg
            className="at-estuary-svg"
            viewBox="0 0 960 580"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Estuary field atlas with Agents A on western bank, B at estuary fork, and C upstream."
          >
            <defs>
              <radialGradient id={`pool-${uid}`} cx="38%" cy="56%" r="55%">
                <stop offset="0%" stopColor="#051D1F" />
                <stop offset="100%" stopColor="#092F32" />
              </radialGradient>
              <pattern
                id={`dark-stipple-${uid}`}
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.2" fill="#FFCC67" opacity="0.72" />
                <circle cx="6" cy="5.5" r="0.9" fill="#F2E8C9" opacity="0.45" />
              </pattern>
              <path
                id={`shore-curve-${uid}`}
                d="M 52 448 C 195 398, 365 408, 535 454 C 668 490, 790 472, 912 436"
              />
            </defs>

            <rect width="960" height="580" fill={`url(#pool-${uid})`} />

            {/* Terrain + isolines group (8px drift + subtle fork zoom + gentle actor recenter) */}
            <g
              style={{
                transformOrigin: '506px 298px',
                transform: reduced
                  ? 'none'
                  : `translate(${(panX - pDescend * 8).toFixed(1)}px, ${(
                      panY +
                      pDescend * 8
                    ).toFixed(1)}px) scale(${(1 + pDescend * 0.12).toFixed(3)})`,
                transition: reduced ? 'none' : 'transform 260ms ease-out',
              }}
            >
              {/* Irregular relief isolines */}
              <g fill="none" stroke="#317865" strokeOpacity="0.42" strokeWidth="1.2">
                <path d="M -40 88 C 130 40, 290 128, 495 82 C 675 40, 815 112, 1000 68" />
                <path d="M -40 156 C 145 108, 315 196, 515 148 C 695 104, 835 174, 1000 138" />
                <path d="M -40 226 C 165 180, 345 256, 535 212 C 715 170, 850 232, 1000 202" />
                <path d="M -40 398 C 155 352, 345 438, 555 390 C 735 348, 860 416, 1000 374" />
                <path d="M -40 472 C 170 426, 360 510, 575 462 C 755 422, 875 486, 1000 448" />
              </g>

              {/* Branching mineral jade estuary crossing corner to corner */}
              <path
                d="M -30 278 C 145 252, 275 244, 438 268 C 562 286, 650 192, 745 122 C 815 72, 895 62, 990 54 L 990 144 C 885 152, 810 168, 738 224 C 668 278, 610 330, 725 374 C 805 404, 895 414, 990 416 L 990 492 C 865 488, 755 468, 646 426 C 530 380, 468 348, 338 350 C 215 352, 100 368, -30 394 Z"
                fill="#317865"
                fillOpacity="0.46"
                stroke="#F2E8C9"
                strokeOpacity="0.28"
                strokeWidth="1.3"
              />

              {/* Stippled shared resource patches */}
              <circle
                cx={MAP_NODES['west-patch'].x}
                cy={MAP_NODES['west-patch'].y}
                r="38"
                fill={`url(#dark-stipple-${uid})`}
                stroke="#FFCC67"
                strokeWidth="1.8"
              />
              <circle
                cx={MAP_NODES['upstream-patch'].x}
                cy={MAP_NODES['upstream-patch'].y}
                r="28"
                fill={`url(#dark-stipple-${uid})`}
                stroke="#FFCC67"
                strokeOpacity="0.7"
                strokeWidth="1.4"
              />
              <circle
                cx={MAP_NODES['south-shoal'].x}
                cy={MAP_NODES['south-shoal'].y}
                r="26"
                fill={`url(#dark-stipple-${uid})`}
                stroke="#FFCC67"
                strokeOpacity="0.7"
                strokeWidth="1.4"
              />

              {/* Reachable trails drawing in during 33-66% scroll */}
              <g
                fill="none"
                stroke="#FFCC67"
                strokeWidth="2.6"
                strokeDasharray="240"
                strokeDashoffset={reduced ? 0 : Math.round((1 - pTrails) * 240)}
                opacity={reduced ? 0.85 : 0.2 + pTrails * 0.8}
              >
                <path d="M 224 318 Q 284 276 344 286" />
                <path d="M 506 298 Q 425 270 344 286" />
                <path d="M 506 298 Q 582 302 658 342" />
                <path d="M 696 138 Q 755 110 814 118" />
              </g>

              {/* Fixed registration cross on shared West Bank patch */}
              <g stroke="#F2E8C9" strokeWidth="1.4" opacity={0.45 + pSheet * 0.55}>
                <line x1="344" y1="242" x2="344" y2="330" />
                <line x1="300" y1="286" x2="388" y2="286" />
              </g>

              {/* Interactive Agent anchors: A (circle), B (square), C (diamond) */}
              {AGENT_IDS.map((id) => {
                const node = MAP_NODES[snapshot.positions[id]];
                const meta = AGENT_META[id];
                const isSelected = id === actor;
                return (
                  <g
                    key={id}
                    className="at-agent-node"
                    role="button"
                    tabIndex={0}
                    aria-label={`Choose ${meta.name} (${meta.shapeLabel}, ${meta.roleLabel}) to move first`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectActor(id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectActor(id);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="31"
                        fill="none"
                        stroke="#FFCC67"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                      />
                    )}
                    {meta.shape === 'circle' && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="22"
                        fill={isSelected ? '#FFCC67' : '#792941'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    {meta.shape === 'square' && (
                      <rect
                        x={node.x - 20}
                        y={node.y - 20}
                        width="40"
                        height="40"
                        rx="3"
                        fill={isSelected ? '#FFCC67' : '#792941'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    {meta.shape === 'diamond' && (
                      <polygon
                        points={`${node.x},${node.y - 24} ${node.x + 24},${node.y} ${node.x},${node.y + 24} ${node.x - 24},${node.y}`}
                        fill={isSelected ? '#FFCC67' : '#792941'}
                        stroke="#F2E8C9"
                        strokeWidth="2.5"
                      />
                    )}
                    <text
                      x={node.x}
                      y={node.y + 6}
                      textAnchor="middle"
                      fill={isSelected ? '#092F32' : '#F2E8C9'}
                      fontSize="16"
                      fontWeight="700"
                      fontFamily="Manrope, sans-serif"
                    >
                      {id}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 40}
                      textAnchor="middle"
                      fill="#F2E8C9"
                      fontSize="12"
                      fontFamily="Cormorant Garamond, Georgia, serif"
                      fontStyle="italic"
                    >
                      {meta.roleLabel}
                    </text>
                  </g>
                );
              })}

              {/* Curved shoreline label "Ground" echoing the bank above the dark pool */}
              <text
                fill="#F2E8C9"
                fillOpacity={reduced ? 0.25 : Math.max(0.08, 0.32 - pTrails * 0.24)}
                fontSize="26"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontStyle="italic"
                letterSpacing="0.14em"
              >
                <textPath href={`#shore-curve-${uid}`} startOffset="8%">
                  WEST BANK · ESTUARY FORK · UPPER BEND · SHARED COMMONS
                </textPath>
              </text>
            </g>

            {/* Foreground reeds (24px parallax against 8px terrain drift) */}
            <g
              stroke="#051B1D"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.72"
              style={{
                transform: reduced
                  ? 'none'
                  : `translate(${(pDescend * 24).toFixed(1)}px, ${(
                      -pDescend * 12
                    ).toFixed(1)}px)`,
              }}
            >
              <path d="M 38 590 Q 52 510 34 452" />
              <path d="M 56 590 Q 74 522 68 468" />
              <path d="M 82 590 Q 92 530 108 486" />
              <path d="M 880 590 Q 866 516 894 460" />
              <path d="M 908 590 Q 896 528 924 478" />
            </g>
          </svg>

          {/* Monumental exhibition poster title ("Ground" italic following shore, contracts to small place name on scroll) */}
          <div
            className="at-hero-title-wrap"
            style={{
              transform: reduced
                ? 'none'
                : `translate3d(${-pTrails * 14}px, ${-pTrails * 28}vh, 0) scale(${(
                    1 -
                    pTrails * 0.62
                  ).toFixed(3)})`,
              transformOrigin: 'left top',
              opacity: 1 - pSheet * 0.25,
            }}
          >
            <h1 id="at-title" ref={h1Ref} tabIndex={-1} className="at-h1">
              <span className="at-h1__upright">Shared</span>{' '}
              <em className="at-h1__italic">Ground</em>
            </h1>
          </div>

          {/* Direct first-screen action bar ("Choose who moves first") */}
          <div
            className="at-hero-action"
            style={{
              opacity: 1 - pSheet * 0.85,
              transform: reduced
                ? 'none'
                : `translate3d(0, ${(-pSheet * 24).toFixed(1)}px, 0)`,
            }}
          >
            <span className="at-hero-action__verb">Choose who moves first</span>
            <div className="at-hero-action__btns" role="group" aria-label="First mover">
              {AGENT_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`at-hero-agent-btn${
                    actor === id ? ' at-hero-agent-btn--active' : ''
                  }`}
                  aria-pressed={actor === id}
                  onClick={() => handleSelectActor(id)}
                >
                  {id} · {AGENT_META[id].roleLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Edge margin anchor */}
          <aside className="at-margin-note" aria-label="Atlas margin note">
            <span>ACTOR {actor} · OBSERVER {observer}</span>
          </aside>

          {/* Pale silt tracing sheet lip unrolling along the lower river edge in final third (66-100%)
              Keeps the estuary terrain visible above while seamlessly joining Band 2's pale silt surface. */}
          <div
            className="at-unroll-sheet"
            style={{
              transform: reduced
                ? 'translateY(100%)'
                : `translateY(${((1 - pSheet) * 100).toFixed(1)}%)`,
              opacity: reduced ? 0 : Math.min(1, pSheet * 1.4),
            }}
            aria-hidden="true"
          >
            <div className="at-unroll-sheet__edge">
              <span>+ TRACING SHEET · WEST BANK PATCH ALIGNED</span>
              <span>WHAT IF A WAITS? ↓</span>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2 — "WHAT IF A WAITS?" (120svh+ pale silt light reversal #1) */}
      <div ref={tracingWrapRef}>
        <CommonsGrid
          comparison={comparison}
          actor={actor}
          observer={observer}
          legalActions={legalActions}
          layerMode={layerMode}
          splitPercent={splitPercent}
          canGoBack={history.length > 0}
          onSelectActor={handleSelectActor}
          onSelectObserver={handleSelectObserver}
          onSelectFactual={setFactualId}
          onSelectAlternative={setAltId}
          onChangeLayerMode={setLayerMode}
          onChangeSplit={setSplitPercent}
          onAdvance={handleAdvance}
          onBack={handleBack}
          onReset={handleReset}
        />

        {/* BAND 3 — FIELD NOTE (pale margin flowing into deep water) */}
        <InfluenceDiagnostic comparison={comparison} />
        <FieldNotes
          validated={validated}
          evaluationProtocol={registryEntry.evaluationProtocol}
        />
      </div>

      {/* BAND 4 — NIGHT SURVEY (100svh+ deep estuary dark reversal #2) */}
      <section
        ref={nightRef}
        id="at-night-survey"
        className="at-night"
        aria-labelledby="at-night-title"
      >
        <div className="at-night__inner">
          <div className="at-night__head">
            <div>
              <p className="at-kicker at-kicker--light">NIGHT SURVEY · SAVED FORK REPLAY</p>
              <h2 id="at-night-title" className="at-chapter-title at-chapter-title--light">
                Step the fork by hand
              </h2>
              <p className="at-night__lead">
                Press the compass rose to replay your saved fork one decision at a time.
                Replay reads the fixed snapshot without consuming resources twice.
              </p>
            </div>
            <span className="at-schematic-stamp at-schematic-stamp--light">
              Schematic · No measured results
            </span>
          </div>

          <div className="at-night__stage">
            {/* Large interactive compass rose (≥180px diameter) */}
            <button
              type="button"
              className="at-compass"
              onClick={handleCompassStep}
              aria-label={`Advance fork replay. Currently on stage ${replayStage + 1} of 3.`}
            >
              <svg viewBox="0 0 220 220" className="at-compass__svg" aria-hidden="true">
                <circle
                  cx="110"
                  cy="110"
                  r="98"
                  fill="none"
                  stroke="#F2E8C9"
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="76"
                  fill="none"
                  stroke="#FFCC67"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <g
                  style={{
                    transformOrigin: '110px 110px',
                    transform: `rotate(${compassAngles[replayStage]}deg)`,
                    transition: reduced
                      ? 'none'
                      : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <polygon points="110,18 122,110 110,96 98,110" fill="#FFCC67" />
                  <polygon points="110,202 122,110 110,124 98,110" fill="#317865" />
                  <circle cx="110" cy="110" r="10" fill="#092F32" stroke="#F2E8C9" strokeWidth="2" />
                </g>
                <text x="110" y="14" textAnchor="middle" fill="#F2E8C9" fontSize="11">I</text>
                <text x="206" y="166" textAnchor="middle" fill="#F2E8C9" fontSize="11">II</text>
                <text x="14" y="166" textAnchor="middle" fill="#F2E8C9" fontSize="11">III</text>
              </svg>
              <span className="at-compass__label">
                Press to replay ({replayStage + 1} / 3)
              </span>
            </button>

            {/* Step readout + fold-out cartographic legend */}
            <div className="at-night__readout">
              <ol className="at-replay-steps">
                <li className={replayStage === 0 ? 'at-replay-step--active' : ''}>
                  <strong>1. Fixed pre-action snapshot</strong> — Step{' '}
                  {comparison.snapshot.step}. West patch{' '}
                  {comparison.snapshot.patches['west-bank'] ? 'intact' : 'depleted'},
                  Upstream{' '}
                  {comparison.snapshot.patches.upstream ? 'intact' : 'depleted'}.
                </li>
                <li className={replayStage === 1 ? 'at-replay-step--active' : ''}>
                  <strong>2. Actor {actor} fork</strong> — Factual:{' '}
                  <em>{comparison.factual.action.label}</em> vs Alternative:{' '}
                  <em>{comparison.alternative.action.label}</em>.
                </li>
                <li className={replayStage === 2 ? 'at-replay-step--active' : ''}>
                  <strong>3. Observer {observer} response</strong> —{' '}
                  <span className="at-night__verdict">{comparison.verdict}</span>.{' '}
                  {comparison.summarySentence}
                </li>
              </ol>

              <details className="at-legend-drawer" open>
                <summary>Fold-out cartographic legend</summary>
                <dl className="at-legend-list">
                  <div>
                    <dt>Actor</dt>
                    <dd>
                      {AGENT_META[actor].name} ({AGENT_META[actor].shapeLabel},{' '}
                      {AGENT_META[actor].roleLabel})
                    </dd>
                  </div>
                  <div>
                    <dt>Observer</dt>
                    <dd>
                      {AGENT_META[observer].name} ({AGENT_META[observer].shapeLabel},{' '}
                      {AGENT_META[observer].roleLabel})
                    </dd>
                  </div>
                  <div>
                    <dt>Intervention</dt>
                    <dd>
                      {comparison.factual.action.label} vs{' '}
                      {comparison.alternative.action.label}
                    </dd>
                  </div>
                  <div>
                    <dt>Lost / retained</dt>
                    <dd>
                      {comparison.lostOptions.length > 0
                        ? `Removed: ${comparison.lostOptions
                            .map((o) => o.label)
                            .join(', ')}`
                        : `Retained (${comparison.retainedOptions.length} legal options)`}
                    </dd>
                  </div>
                </dl>
              </details>
            </div>
          </div>

          <footer className="at-shore-footer">
            <span>PLATE 04 · SOCIAL INFLUENCE · MECHANISM PREVIEW</span>
            <div className="at-shore-footer__actions">
              <button
                type="button"
                className="at-shore-btn"
                onClick={handleReset}
              >
                Reset to opening A
              </button>
              <button
                type="button"
                className="at-shore-btn at-shore-btn--exit"
                onClick={onExitToDesktop}
              >
                Return to Desktop
              </button>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}
