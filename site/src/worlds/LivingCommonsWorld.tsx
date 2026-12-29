import { useCallback, useEffect, useMemo, useState } from 'react';
import sprint3RunData from '../data/sprints/sprint3-run.json';
import type { Sprint3RunRecord } from '../data/sprints/types';
import { EditorialSprintShell } from './shared/EditorialSprintShell';
import { EDITORIAL_SPRINT_META } from './shared/sprintSlotValidation';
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
import { CommonsGrid } from './instruments/sprint3/CommonsGrid';
import { InfluenceDiagnostic } from './instruments/sprint3/InfluenceDiagnostic';

interface LivingCommonsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function LivingCommonsWorld({
  reducedMotion,
  onExitToDesktop,
}: LivingCommonsWorldProps) {
  const meta = EDITORIAL_SPRINT_META['social-influence'];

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

  const handleSelectAgent = useCallback((id: AgentId | null) => {
    if (!id) return;
    setPlaying(false);
    setSelectedAgent(id);
    setShowOverlay(true);
    setCustomAltAction(null);
  }, []);

  return (
    <EditorialSprintShell<Sprint3RunRecord>
      id="social-influence"
      rawSlot={sprint3RunData}
      reducedMotion={reducedMotion}
      onExitToDesktop={onExitToDesktop}
      chapter2={({ provenance }) => (
        <CommonsGrid
          provenance={provenance}
          firstAction={meta.firstAction}
          board={board}
          lambda={lambda}
          playing={playing}
          selectedAgent={showOverlay ? selectedAgent : null}
          preview={showOverlay ? preview : null}
          onChangeLambda={setLambda}
          onTogglePlay={() => setPlaying((p) => !p)}
          onStep={handleStep}
          onReset={handleReset}
          onSwitchMode={handleSwitchMode}
          onSelectAgent={handleSelectAgent}
        />
      )}
      chapter3={({ provenance }) => (
        <InfluenceDiagnostic
          provenance={provenance}
          board={board}
          lambda={lambda}
          selectedAgent={selectedAgent}
          decision={decision}
          altAction={effectiveAltAction}
          preview={preview}
          onSelectAgent={handleSelectAgent}
          onSelectAltAction={(act) => {
            setPlaying(false);
            setShowOverlay(true);
            setCustomAltAction(act);
          }}
        />
      )}
    />
  );
}
