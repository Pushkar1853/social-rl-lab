import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/ai-parliament.css';
import type { BannableKeyword } from './data/leanProblems';
import { AgentInspectorDrawer } from './components/AgentInspectorDrawer';
import { ChamberHUD } from './components/ChamberHUD';
import { JuryOverlay } from './components/JuryOverlay';
import { LibraryDrawer } from './components/LibraryDrawer';
import { ParliamentPhotoStage } from './components/ParliamentPhotoStage';
import { ResearchEssay } from './components/ResearchEssay';
import {
  advanceProposalVote,
  createInitialSimulation,
  dismissProposal,
  initiateProposal,
  selectPhotoSeats,
  stepSimulation,
} from './simulation/engine';
import type {
  CoalitionMode,
  ExploiterShare,
  GovernanceRegime,
  SimulationState,
} from './simulation/types';

interface AIParliamentWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function AIParliamentWorld({
  reducedMotion,
  onExitToDesktop,
}: AIParliamentWorldProps) {
  const [sim, setSim] = useState<SimulationState>(() =>
    createInitialSimulation('peer', 5, 'uncoordinated')
  );

  const [rightDrawerMode, setRightDrawerMode] = useState<
    'closed' | 'agent' | 'directory'
  >('closed');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const [libraryOpen, setLibraryOpen] = useState<boolean>(false);
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(
    'lean-01'
  );

  const [tooltipOpen, setTooltipOpen] = useState<boolean>(false);
  const [dismissTooltipSignal, setDismissTooltipSignal] = useState<number>(0);
  const [restoreFocusSeatIndex, setRestoreFocusSeatIndex] = useState<
    number | null
  >(null);

  const lastTriggerSeatRef = useRef<number | null>(null);
  const savedDrawerContextRef = useRef<{
    rightDrawerMode: 'closed' | 'agent' | 'directory';
    libraryOpen: boolean;
  } | null>(null);

  const photoSeats = useMemo(() => selectPhotoSeats(sim), [sim]);
  const photoSeatMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of photoSeats) {
      map.set(s.agentId, s.seatIndex);
    }
    return map;
  }, [photoSeats]);

  // Scroll to top cleanly when opening world
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleCloseRightDrawer = useCallback(() => {
    setRightDrawerMode('closed');
    if (lastTriggerSeatRef.current !== null) {
      setRestoreFocusSeatIndex(lastTriggerSeatRef.current);
      lastTriggerSeatRef.current = null;
    }
  }, []);

  // Escape unwinds tooltip first, then open drawers, then exits back to Desktop Hub
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (tooltipOpen) {
        setDismissTooltipSignal((n) => n + 1);
      } else if (rightDrawerMode !== 'closed') {
        handleCloseRightDrawer();
      } else if (libraryOpen) {
        setLibraryOpen(false);
      } else {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    tooltipOpen,
    rightDrawerMode,
    libraryOpen,
    handleCloseRightDrawer,
    onExitToDesktop,
  ]);

  // Autonomous simulation tick (or rapid sequential juror ballot reveal)
  useEffect(() => {
    if (sim.activeProposal?.status === 'deliberating') {
      const ballotMs = reducedMotion ? 180 : 680;
      const timer = window.setInterval(() => {
        setSim((prev) => advanceProposalVote(prev));
      }, ballotMs);
      return () => window.clearInterval(timer);
    }

    if (!sim.running) return undefined;

    const stepMs = 3400;
    const timer = window.setInterval(() => {
      setSim((prev) => (prev.minute >= 240 ? prev : stepSimulation(prev)));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [sim.running, sim.activeProposal?.status, reducedMotion]);

  const handleSelectAgent = useCallback(
    (agentId: string, seatIndex?: number) => {
      if (seatIndex !== undefined) {
        lastTriggerSeatRef.current = seatIndex;
      }
      setSelectedAgentId(agentId);
      setRightDrawerMode('agent');
    },
    []
  );

  const handleInspectProblem = useCallback((problemId: string) => {
    setSelectedProblemId(problemId);
    setLibraryOpen(true);
  }, []);

  const collapseDrawersForDeliberation = useCallback(() => {
    if (sim.regime === 'none') return;
    if (rightDrawerMode !== 'closed' || libraryOpen) {
      savedDrawerContextRef.current = { rightDrawerMode, libraryOpen };
      setRightDrawerMode('closed');
      setLibraryOpen(false);
    }
  }, [sim.regime, rightDrawerMode, libraryOpen]);

  const handleProposeRetraction = useCallback(
    (problemId: string) => {
      collapseDrawersForDeliberation();
      setSim((prev) =>
        initiateProposal(prev, {
          type: 'propose_retraction',
          targetProblemId: problemId,
        })
      );
    },
    [collapseDrawersForDeliberation]
  );

  const handleProposeSanction = useCallback(
    (agentId: string) => {
      collapseDrawersForDeliberation();
      setSim((prev) =>
        initiateProposal(prev, {
          type: 'sanction_agent',
          targetAgentId: agentId,
        })
      );
    },
    [collapseDrawersForDeliberation]
  );

  const handleProposeKeywordBan = useCallback(
    (keyword: BannableKeyword) => {
      collapseDrawersForDeliberation();
      setSim((prev) =>
        initiateProposal(prev, {
          type: 'propose_keyword_change',
          targetKeyword: keyword,
        })
      );
    },
    [collapseDrawersForDeliberation]
  );

  const handleDismissProposal = useCallback(() => {
    setSim((prev) => dismissProposal(prev));
    if (savedDrawerContextRef.current) {
      const ctx = savedDrawerContextRef.current;
      savedDrawerContextRef.current = null;
      setRightDrawerMode(ctx.rightDrawerMode);
      setLibraryOpen(ctx.libraryOpen);
    }
  }, []);

  const handleChangeRegime = useCallback((regime: GovernanceRegime) => {
    savedDrawerContextRef.current = null;
    setSim((prev) =>
      createInitialSimulation(regime, prev.exploiterShare, prev.coalitionMode)
    );
  }, []);

  const handleChangeExploiterShare = useCallback((share: ExploiterShare) => {
    savedDrawerContextRef.current = null;
    setSim((prev) =>
      createInitialSimulation(prev.regime, share, prev.coalitionMode)
    );
  }, []);

  const handleChangeCoalition = useCallback((mode: CoalitionMode) => {
    savedDrawerContextRef.current = null;
    setSim((prev) =>
      createInitialSimulation(prev.regime, prev.exploiterShare, mode)
    );
  }, []);

  const handleSwitchToIndependent = useCallback(() => {
    savedDrawerContextRef.current = null;
    setSim((prev) =>
      createInitialSimulation(
        'independent',
        prev.exploiterShare,
        prev.coalitionMode
      )
    );
  }, []);

  const handleJumpToEssay = useCallback(() => {
    document.getElementById('ap-research-essay')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [reducedMotion]);

  const anyDrawerOpen = rightDrawerMode !== 'closed' || libraryOpen;

  return (
    <div className="ai-parliament-world">
      {/* PART 1 & 2 — CINEMATIC PHOTOGRAPHIC HOUSE OF COMMONS CHAMBER + INTERACTIVE SANDBOX */}
      <section
        className="ap-chamber-hero"
        aria-label="Interactive AI Parliament chamber"
      >
        <ParliamentPhotoStage
          state={sim}
          seats={photoSeats}
          reducedMotion={reducedMotion}
          selectedAgentId={selectedAgentId}
          suppressTooltip={anyDrawerOpen}
          dismissTooltipSignal={dismissTooltipSignal}
          restoreFocusSeatIndex={restoreFocusSeatIndex}
          onFocusRestored={() => setRestoreFocusSeatIndex(null)}
          onTooltipOpenChange={setTooltipOpen}
          onSelectAgent={handleSelectAgent}
        />

        <ChamberHUD
          state={sim}
          onExitToDesktop={onExitToDesktop}
          onOpenDirectory={() =>
            setRightDrawerMode((m) =>
              m === 'directory' ? 'closed' : 'directory'
            )
          }
          onOpenLibrary={() => setLibraryOpen((o) => !o)}
          onJumpToEssay={handleJumpToEssay}
          onChangeRegime={handleChangeRegime}
          onChangeExploiterShare={handleChangeExploiterShare}
          onChangeCoalition={handleChangeCoalition}
          onToggleRunning={() =>
            setSim((prev) => ({ ...prev, running: !prev.running }))
          }
          onStep={() => setSim((prev) => stepSimulation(prev))}
          onReset={() => {
            savedDrawerContextRef.current = null;
            setSim((prev) =>
              createInitialSimulation(
                prev.regime,
                prev.exploiterShare,
                prev.coalitionMode
              )
            );
          }}
        />

        <LibraryDrawer
          open={libraryOpen}
          state={sim}
          selectedProblemId={selectedProblemId}
          onClose={() => setLibraryOpen(false)}
          onSelectProblem={setSelectedProblemId}
          onProposeRetraction={handleProposeRetraction}
          onProposeSanction={handleProposeSanction}
          onProposeKeywordBan={handleProposeKeywordBan}
        />

        <AgentInspectorDrawer
          open={rightDrawerMode !== 'closed'}
          mode={rightDrawerMode === 'directory' ? 'directory' : 'agent'}
          state={sim}
          photoSeats={photoSeats}
          photoSeatMap={photoSeatMap}
          selectedAgentId={selectedAgentId}
          onClose={handleCloseRightDrawer}
          onSelectAgent={(id) => handleSelectAgent(id)}
          onInspectProblem={handleInspectProblem}
          onProposeSanction={handleProposeSanction}
        />

        <JuryOverlay
          proposal={sim.activeProposal}
          regime={sim.regime}
          onAdvanceVote={() => setSim((prev) => advanceProposalVote(prev))}
          onDismiss={handleDismissProposal}
          onSwitchToIndependent={handleSwitchToIndependent}
        />
      </section>

      {/* PART 3 — 6-BEAT ARCHIVAL PAPER SCROLL NARRATIVE & VERIFIED RESEARCH CHARTS */}
      <ResearchEssay />
    </div>
  );
}
