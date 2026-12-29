import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import '../styles/sprint3-atlas.css';
import sprint3RunData from '../data/sprints/sprint3-run.json';
import type { Sprint3RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import {
  computeAgentDecision,
  computeCounterfactualPreview,
  createInitialBoard,
  getDefaultAlternativeAction,
  LAMBDA_DEFAULT,
  stepBoard,
  type AgentId,
  type CommonsAction,
  type CommonsBoard,
  type CommonsMode,
} from './instruments/sprint3/commonsModel';
import { ReturnIndexIcon } from './instruments/sprint3/AtlasIcons';
import { CommonsGrid } from './instruments/sprint3/CommonsGrid';
import { InfluenceDiagnostic } from './instruments/sprint3/InfluenceDiagnostic';
import { FieldNotes } from './instruments/sprint3/FieldNotes';

interface LivingCommonsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV'] as const;

export function LivingCommonsWorld({
  reducedMotion,
  onExitToDesktop,
}: LivingCommonsWorldProps) {
  const uid = useId();
  const contourId = `at-contours-${uid}`;
  const { meta, registryEntry, validated, provenance, h1Ref, reduced, fontsReady } =
    useInstrumentWorld<Sprint3RunRecord>(
      'social-influence',
      sprint3RunData,
      reducedMotion,
      onExitToDesktop
    );

  const [board, setBoard] = useState<CommonsBoard>(() =>
    createInitialBoard('harvest')
  );
  const [lambda, setLambda] = useState<number>(LAMBDA_DEFAULT);
  const [playing, setPlaying] = useState<boolean>(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentId>('A');
  const [showOverlay, setShowOverlay] = useState<boolean>(false);
  const [customAltAction, setCustomAltAction] = useState<CommonsAction | null>(
    null
  );

  // Playback at 4 discrete ticks/sec; pause on hidden tab and unmount
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setBoard((prev) => stepBoard(prev, lambda).nextBoard);
    }, 250);

    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [playing, lambda]);

  const decision = useMemo(
    () => computeAgentDecision(board, selectedAgent, lambda),
    [board, selectedAgent, lambda]
  );

  const effectiveAltAction = useMemo(() => {
    if (customAltAction && decision.legalActions.includes(customAltAction)) {
      return customAltAction;
    }
    return getDefaultAlternativeAction(decision);
  }, [customAltAction, decision]);

  const preview = useMemo(
    () =>
      computeCounterfactualPreview(
        board,
        lambda,
        selectedAgent,
        effectiveAltAction
      ),
    [board, lambda, selectedAgent, effectiveAltAction]
  );

  const handleStep = useCallback(() => {
    setPlaying(false);
    setBoard((prev) => stepBoard(prev, lambda).nextBoard);
  }, [lambda]);

  const handleReset = useCallback(() => {
    setPlaying(false);
    setBoard(createInitialBoard('harvest'));
    setLambda(LAMBDA_DEFAULT);
    setSelectedAgent('A');
    setShowOverlay(false);
    setCustomAltAction(null);
  }, []);

  const handleSwitchMode = useCallback((mode: CommonsMode) => {
    setPlaying(false);
    setBoard(createInitialBoard(mode));
    setShowOverlay(false);
    setCustomAltAction(null);
  }, []);

  const handleSelectAgent = useCallback((id: AgentId) => {
    setPlaying(false);
    setSelectedAgent(id);
    setShowOverlay(true);
    setCustomAltAction(null);
  }, []);

  const handleSelectAltAction = useCallback((act: CommonsAction) => {
    setPlaying(false);
    setShowOverlay(true);
    setCustomAltAction(act);
  }, []);

  const handleToggleOverlay = useCallback(() => {
    setShowOverlay((prev) => {
      const next = !prev;
      if (next) setPlaying(false);
      return next;
    });
  }, []);

  return (
    <main
      className="at-world"
      data-sprint="3"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="at-skip" href="#at-instrument">
        Skip to commons survey basin
      </a>

      {/* Topographic contour watermark behind the spread */}
      <svg
        className="at-contours-bg"
        xmlns="http://www.w3.org/2000/svg"
        width="100%"
        height="100%"
        opacity="0.09"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern
            id={contourId}
            width="360"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            <g stroke="#516B62" fill="none" strokeWidth="0.85">
              <path d="M0 80C90 80 65 12 160 12S270 80 360 80M0 100C95 100 80 32 160 32S265 100 360 100M0 120C105 120 96 52 160 52S255 120 360 120" />
              <path d="M36 182C36 112 194 101 225 161S36 252 36 182ZM59 180C59 130 180 126 201 164S59 230 59 180Z" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${contourId})`} />
      </svg>

      <div className="at-layout">
        {/* Full-height 88px Japanese exhibition colophon rail */}
        <aside className="at-rail" aria-label="Exhibition plate index">
          <div className="at-rail__sticky">
            <nav className="at-rail__nav" aria-label="Sprints">
              {EDITORIAL_SPRINT_ORDER.map((sprintId, idx) => {
                const item = EDITORIAL_SPRINT_META[sprintId];
                const isCurrent = sprintId === 'social-influence';
                return (
                  <a
                    key={sprintId}
                    href={`?world=${sprintId}#world/${sprintId}`}
                    className={`at-rail__link${
                      isCurrent ? ' at-rail__link--current' : ''
                    }`}
                    aria-current={isCurrent ? 'page' : undefined}
                    aria-label={`Sprint ${item.padded}: ${item.navTopic}`}
                  >
                    {ROMAN_NUMERALS[idx]}
                  </a>
                );
              })}
            </nav>

            <div className="at-rail__colophon" aria-hidden="true">
              <span>PLATE 03 · SHARED GROUND</span>
            </div>

            <button
              type="button"
              className="at-rail__exit"
              onClick={onExitToDesktop}
              aria-label="Return to Desktop specimen index"
            >
              <ReturnIndexIcon size={22} className="at-icon" />
              <span className="at-rail__exit-label">Index</span>
            </button>
          </div>
        </aside>

        {/* Main 1352px spread */}
        <div className="at-spread-col">
          {/* 152px Deep forest-slate header plate */}
          <header className="at-header-plate">
            <span className="at-header-plate__colophon">
              PLATE 03 · SHARED GROUND
            </span>
            <h1 id="at-title" ref={h1Ref} tabIndex={-1} className="at-h1">
              Shared Ground
            </h1>
            <div className="at-header-plate__question">
              <p className="at-header-plate__q">{meta.specimenQuestion}</p>
              <p className="at-header-plate__thesis">{meta.thesis}</p>
            </div>
          </header>

          {/* 7fr 5fr aligned map plate & specimen sheet */}
          <div className="at-spread">
            <CommonsGrid
              provenance={provenance}
              firstAction={meta.firstAction}
              board={board}
              lambda={lambda}
              playing={playing}
              selectedAgent={selectedAgent}
              showOverlay={showOverlay}
              preview={preview}
              fontsReady={fontsReady}
              onChangeLambda={setLambda}
              onTogglePlay={() => setPlaying((p) => !p)}
              onStep={handleStep}
              onReset={handleReset}
              onSwitchMode={handleSwitchMode}
              onSelectAgent={handleSelectAgent}
            />

            <InfluenceDiagnostic
              provenance={provenance}
              board={board}
              lambda={lambda}
              selectedAgent={selectedAgent}
              showOverlay={showOverlay}
              decision={decision}
              altAction={effectiveAltAction}
              preview={preview}
              onSelectAgent={handleSelectAgent}
              onSelectAltAction={handleSelectAltAction}
              onToggleOverlay={handleToggleOverlay}
            />
          </div>

          {/* Full-width field notes reserved figures */}
          <div className="at-notes-wrap">
            <FieldNotes
              validated={validated}
              evaluationProtocol={registryEntry.evaluationProtocol}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
