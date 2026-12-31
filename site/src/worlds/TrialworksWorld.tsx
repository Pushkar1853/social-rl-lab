import { useCallback, useEffect, useRef, useState } from 'react';
import '../styles/sprint4-flight-test.css';
import sprint4RunData from '../data/sprints/sprint4-run.json';
import type { Sprint4RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import { useTrackProgress } from './shared/useTrackProgress';
import {
  caseFromNormalizedX,
  CHALLENGE_ORDER,
  CHALLENGE_SPECS,
  cycleChallenge,
  stepChallenge,
  type AdversaryObjective,
  type ChallengeCaseId,
} from './instruments/sprint4/mazeModel';
import { RegretMaze } from './instruments/sprint4/RegretMaze';
import { AuditTrace } from './instruments/sprint4/AuditTrace';
import { TelemetryLedger } from './instruments/sprint4/TelemetryLedger';

interface TrialworksWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function TrialworksWorld({
  reducedMotion,
  onExitToDesktop,
}: TrialworksWorldProps) {
  const { registryEntry, validated, h1Ref, reduced } =
    useInstrumentWorld<Sprint4RunRecord>(
      'paired-arena',
      sprint4RunData,
      reducedMotion,
      onExitToDesktop
    );

  const [caseId, setCaseId] = useState<ChallengeCaseId>('separating');
  const [objective, setObjective] = useState<AdversaryObjective>('regret');
  const [sweepKey, setSweepKey] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [chromeTone, setChromeTone] = useState<'dark' | 'light'>('dark');

  const trackRef = useRef<HTMLElement | null>(null);
  const frontierRef = useRef<SVGSVGElement | null>(null);
  const cutawayWrapRef = useRef<HTMLDivElement | null>(null);
  const objectiveWrapRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const progress = useTrackProgress(trackRef, reduced);

  useEffect(() => {
    const updateTone = () => {
      const cutTop =
        cutawayWrapRef.current?.getBoundingClientRect().top ?? Infinity;
      const objTop =
        objectiveWrapRef.current?.getBoundingClientRect().top ?? Infinity;
      if (objTop <= 56) {
        setChromeTone('dark');
      } else if (cutTop <= 56) {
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

  const handleSelectCase = useCallback((next: ChallengeCaseId) => {
    setCaseId(next);
    setSweepKey((k) => k + 1);
    setAnnouncement(
      `Challenge set to ${CHALLENGE_SPECS[next].label}: ${CHALLENGE_SPECS[next].gapLabel}.`
    );
  }, []);

  const handleChangeObjective = useCallback((next: AdversaryObjective) => {
    setObjective(next);
    setAnnouncement(
      `Objective switched to ${
        next === 'regret' ? 'Regret' : 'Protagonist failure'
      }. Challenge configuration held fixed.`
    );
  }, []);

  const handleReset = useCallback(() => {
    setCaseId('separating');
    setObjective('regret');
    setSweepKey((k) => k + 1);
    setAnnouncement('Reset to Separating challenge and Regret objective.');
  }, []);

  const selectFromPointer = useCallback(
    (clientX: number) => {
      const svg = frontierRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const t = clamp01((clientX - rect.left) / Math.max(1, rect.width));
      const next = caseFromNormalizedX(t);
      if (next !== caseId) {
        handleSelectCase(next);
      }
    },
    [caseId, handleSelectCase]
  );

  const handleFrontierPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      selectFromPointer(e.clientX);
    },
    [selectFromPointer]
  );

  const handleFrontierPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingRef.current) return;
      selectFromPointer(e.clientX);
    },
    [selectFromPointer]
  );

  const handleFrontierPointerUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  const handleFrontierKeyDown = useCallback(
    (e: React.KeyboardEvent<SVGSVGElement>) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        handleSelectCase(stepChallenge(caseId, 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleSelectCase(stepChallenge(caseId, -1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        handleSelectCase('open');
      } else if (e.key === 'End') {
        e.preventDefault();
        handleSelectCase('blocked');
      }
    },
    [caseId, handleSelectCase]
  );

  // 195svh scroll phases:
  // 0..0.40: horizon levels; title separates along flight line
  // 0.40..0.75: two etched tracks split around reticle
  // 0.75..1.00: reticle becomes circular inspection window onto cutaway below
  const pLevel = reduced ? 0 : clamp01(progress / 0.4);
  const pSplit = reduced ? 0 : clamp01((progress - 0.4) / 0.35);
  const pIris = reduced ? 0 : clamp01((progress - 0.75) / 0.25);

  const spec = CHALLENGE_SPECS[caseId];
  const horizonAngle = reduced ? -11 : -11 * (1 - pLevel);

  return (
    <main
      className="ft-world"
      data-sprint="4"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="ft-skip" href="#ft-cutaway">
        Skip to route cutaway stencil
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Subordinate fixed anodized top strip (≤56px desktop, ≤48px phone) */}
      <header className={`ft-chrome ft-chrome--${chromeTone}`}>
        <div className="ft-chrome__left">
          <span className="ft-chrome__beacon" aria-hidden="true" />
          <span className="ft-chrome__id">05 · PAIRED &amp; RED-TEAMING</span>
        </div>

        <nav className="ft-chrome__nav" aria-label="Research worlds">
          {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
            const item = EDITORIAL_SPRINT_META[sprintId];
            const isCurrent = sprintId === 'paired-arena';
            return (
              <a
                key={sprintId}
                href={`?world=${sprintId}#world/${sprintId}`}
                className={`ft-chrome__link${
                  isCurrent ? ' ft-chrome__link--current' : ''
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
          className="ft-chrome__exit"
          onClick={onExitToDesktop}
        >
          Desktop
        </button>
      </header>

      {/* BAND 1 — "SOLVABLE TRAPS" (195svh midnight flight-test track) */}
      <section
        ref={trackRef}
        className={`ft-track${reduced ? ' ft-track--reduced' : ''}`}
        aria-labelledby="ft-title"
      >
        <div className="ft-stage">
          {/* Directional brushed grain + single diagonal horizon that levels with scroll */}
          <div className="ft-stage__grain" aria-hidden="true" />
          <div
            className="ft-horizon"
            style={{
              transform: `rotate(${horizonAngle.toFixed(2)}deg)`,
            }}
            aria-hidden="true"
          >
            <span className="ft-horizon__stencil">
              SCHEMATIC FRONTIER · AWAITING RUN
            </span>
          </div>

          {/* Preview status + Guarded "Change challenge" lever upper right */}
          <div className="ft-hero-top">
            <span className="ft-preview-pill">Mechanism preview · Awaiting run</span>

            <button
              type="button"
              className="ft-lever-btn"
              onClick={() => handleSelectCase(cycleChallenge(caseId))}
            >
              <span className="ft-lever-btn__guard" aria-hidden="true" />
              <span>Change challenge · {spec.label}</span>
            </button>
          </div>

          {/* Interactive 85vw diagonal trajectory + movable reticle */}
          <div className="ft-frontier-wrap">
            <svg
              ref={frontierRef}
              className="ft-frontier-svg"
              viewBox="0 0 900 420"
              role="slider"
              tabIndex={0}
              aria-label="Schematic difficulty and potential regret frontier"
              aria-valuemin={0}
              aria-valuemax={2}
              aria-valuenow={CHALLENGE_ORDER.indexOf(caseId)}
              aria-valuetext={`${spec.label} — ${spec.gapLabel}. ${spec.summary}`}
              onPointerDown={handleFrontierPointerDown}
              onPointerMove={handleFrontierPointerMove}
              onPointerUp={handleFrontierPointerUp}
              onPointerCancel={handleFrontierPointerUp}
              onKeyDown={handleFrontierKeyDown}
            >
              {/* Axes (unscaled, directional) */}
              <line
                x1="74"
                y1="364"
                x2="846"
                y2="364"
                stroke="rgba(212,221,227,0.34)"
                strokeWidth="1.2"
              />
              <line
                x1="74"
                y1="44"
                x2="74"
                y2="364"
                stroke="rgba(212,221,227,0.34)"
                strokeWidth="1.2"
              />
              <text
                x="846"
                y="390"
                textAnchor="end"
                fill="#D4DDE3"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
                letterSpacing="0.08em"
              >
                DESIGNED DIFFICULTY →
              </text>
              <text
                x="28"
                y="204"
                transform="rotate(-90 28 204)"
                textAnchor="middle"
                fill="#D4DDE3"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
                letterSpacing="0.08em"
              >
                POTENTIAL REGRET ↑
              </text>

              {/* Diagonal flight-test trajectory sweeping lower-left to upper-right */}
              <line
                x1="88"
                y1="350"
                x2="824"
                y2="76"
                stroke="rgba(166,231,255,0.22)"
                strokeWidth="1.4"
                strokeDasharray="6 6"
              />

              {/* Unscaled dashed arch through the three authored cases */}
              <path
                d="M 140 342 Q 460 12 790 338"
                fill="none"
                stroke="#D4DDE3"
                strokeWidth="2"
                strokeDasharray="8 6"
                opacity="0.72"
              />

              {/* Two etched tracks splitting around reticle at 40-75% scroll */}
              <path
                d={`M 140 342 Q 460 ${Math.round(12 - pSplit * 28)} 790 338`}
                fill="none"
                stroke="#FF725E"
                strokeWidth="2.4"
                opacity={0.22 + pSplit * 0.72}
              />
              <path
                d={`M 140 342 Q 460 ${Math.round(12 + pSplit * 52)} 790 338`}
                fill="none"
                stroke="#A6E7FF"
                strokeWidth="2.2"
                strokeDasharray="5 5"
                opacity={0.22 + pSplit * 0.72}
              />

              {/* Three clickable authored stops */}
              {CHALLENGE_ORDER.map((id) => {
                const c = CHALLENGE_SPECS[id];
                const active = id === caseId;
                return (
                  <g
                    key={id}
                    className="ft-stop-node"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectCase(id);
                    }}
                  >
                    <circle
                      cx={c.reticleX}
                      cy={c.reticleY}
                      r={active ? 10 : 7}
                      fill={active ? '#FF725E' : '#090F1D'}
                      stroke={active ? '#FF725E' : '#D4DDE3'}
                      strokeWidth="2"
                    />
                    <text
                      x={c.reticleX}
                      y={c.reticleY + 34}
                      textAnchor="middle"
                      fill={active ? '#FF725E' : '#D4DDE3'}
                      fontSize="13"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={active ? '600' : '400'}
                    >
                      {c.label.toUpperCase()}
                    </text>
                  </g>
                );
              })}

              {/* Bright movable reticle (locks in 140ms; expands into circular inspection window at 75-100%) */}
              <g
                className="ft-reticle"
                style={{
                  transform: `translate(${spec.reticleX}px, ${spec.reticleY}px) scale(${(
                    1 +
                    pIris * 2.4
                  ).toFixed(3)})`,
                  transition: reduced
                    ? 'none'
                    : 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <circle
                  cx="0"
                  cy="0"
                  r="28"
                  fill={pIris > 0.35 ? 'rgba(212,221,227,0.16)' : 'none'}
                  stroke="#A6E7FF"
                  strokeWidth="2"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="42"
                  fill="none"
                  stroke="#FF725E"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                />
                <line x1="-54" y1="0" x2="-18" y2="0" stroke="#A6E7FF" strokeWidth="1.4" />
                <line x1="18" y1="0" x2="54" y2="0" stroke="#A6E7FF" strokeWidth="1.4" />
                <line x1="0" y1="-54" x2="0" y2="-18" stroke="#A6E7FF" strokeWidth="1.4" />
                <line x1="0" y1="18" x2="0" y2="54" stroke="#A6E7FF" strokeWidth="1.4" />
              </g>
            </svg>

            {/* Brief light sweep confirming reticle lock */}
            {!reduced && <div key={sweepKey} className="ft-lock-sweep" aria-hidden="true" />}
          </div>

          {/* Monumental title low-left under the arc (separates along flight line on scroll) */}
          <div
            className="ft-hero-title-wrap"
            style={{
              transform: reduced
                ? 'none'
                : `translate3d(${-pLevel * 32}px, ${pLevel * 18}px, 0)`,
              opacity: 1 - pIris * 0.85,
            }}
          >
            <h1 id="ft-title" ref={h1Ref} tabIndex={-1} className="ft-h1">
              Solvable Traps
            </h1>
            <p className="ft-hero-sub">
              Drag the reticle or pull the lever — <strong>{spec.label}</strong> ({spec.gapLabel})
            </p>
          </div>

          {/* Persistent 3-stop shuttle */}
          <div
            className="ft-hero-shuttle"
            role="radiogroup"
            aria-label="Frontier stop shuttle"
          >
            {CHALLENGE_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === caseId}
                className={`ft-shuttle__btn ft-shuttle__btn--dark${
                  id === caseId ? ' ft-shuttle__btn--active' : ''
                }`}
                onClick={() => handleSelectCase(id)}
              >
                {CHALLENGE_SPECS[id].label}
              </button>
            ))}
          </div>

          {/* Edge margin stencil */}
          <aside className="ft-margin-stencil" aria-label="Range case stencil">
            <span>CASE · {spec.label.toUpperCase()}</span>
          </aside>
        </div>
      </section>

      {/* BAND 2 — CUTAWAY (110svh+ brushed aluminum light reversal #1) */}
      <div ref={cutawayWrapRef}>
        <RegretMaze caseId={caseId} onSelectCase={handleSelectCase} />
      </div>

      {/* BAND 3 — OBJECTIVE SWITCH (85svh+ cobalt band) */}
      <div ref={objectiveWrapRef}>
        <AuditTrace
          caseId={caseId}
          objective={objective}
          onChangeObjective={handleChangeObjective}
        />
      </div>

      {/* BAND 4 — RANGE REPLAY (105svh+ midnight dark reversal #2) */}
      <TelemetryLedger
        caseId={caseId}
        objective={objective}
        validated={validated}
        evaluationProtocol={registryEntry.evaluationProtocol}
        reducedMotion={reduced}
        onSelectCase={handleSelectCase}
        onReset={handleReset}
        onExitToDesktop={onExitToDesktop}
      />
    </main>
  );
}
