import { useCallback, useEffect, useRef, useState } from 'react';
import '../../styles/ai-parliament.css';
import type { BannableKeyword } from './data/leanProblems';
import { AgentInspectorDrawer } from './components/AgentInspectorDrawer';
import { ChamberHUD } from './components/ChamberHUD';
import { JuryOverlay } from './components/JuryOverlay';
import { LibraryDrawer } from './components/LibraryDrawer';
import { ResearchEssay } from './components/ResearchEssay';
import type {
  CameraPreset,
  HoverAnchor,
  ParliamentScene,
} from './scene/ParliamentScene';
import {
  advanceProposalVote,
  createInitialSimulation,
  dismissProposal,
  initiateProposal,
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

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl2') || c.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function AIParliamentWorld({
  reducedMotion,
  onExitToDesktop,
}: AIParliamentWorldProps) {
  const [sim, setSim] = useState<SimulationState>(() =>
    createInitialSimulation('peer', 5, 'uncoordinated')
  );
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGL());
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [hoveredAgentId, setHoveredAgentId] = useState<string | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<HoverAnchor | null>(null);

  const [rightDrawerMode, setRightDrawerMode] = useState<
    'closed' | 'agent' | 'directory'
  >('closed');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const [libraryOpen, setLibraryOpen] = useState<boolean>(false);
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>('lean-01');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<ParliamentScene | null>(null);
  const simRef = useRef<SimulationState>(sim);
  simRef.current = sim;

  // Scroll to top cleanly when opening world
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Escape closes open drawers first, or exits back to Ocean OS Desktop Hub
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (rightDrawerMode !== 'closed') {
        setRightDrawerMode('closed');
      } else if (libraryOpen) {
        setLibraryOpen(false);
      } else {
        onExitToDesktop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rightDrawerMode, libraryOpen, onExitToDesktop]);

  // Mount Three.js House of Commons chamber with clean disposal on unmount
  useEffect(() => {
    if (!detectWebGL() || !canvasRef.current) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: ParliamentScene | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => instance?.setVisible(!document.hidden);

    import('./scene/ParliamentScene')
      .then(({ ParliamentScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new ParliamentScene({
          canvas: canvasRef.current,
          reducedMotion,
          onSelectAgent: (agentId) => {
            setSelectedAgentId(agentId);
            setRightDrawerMode('agent');
          },
          onHoverAgent: (agentId, anchor) => {
            setHoveredAgentId(agentId);
            setHoverAnchor(anchor ?? null);
          },
        });
        sceneRef.current = instance;
        instance.syncState(simRef.current);
        setWebglReady(true);
      })
      .catch(() => {
        setWebglReady(false);
      });

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      instance?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Sync simulation state -> 3D chamber & Central Parliamentary Evidence Display
  useEffect(() => {
    sceneRef.current?.syncState(sim);
  }, [sim]);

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

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);
  }, []);

  const handleSelectAgentFromUI = useCallback((agentId: string) => {
    setSelectedAgentId(agentId);
    setRightDrawerMode('agent');
    const found = simRef.current.agents.find((a) => a.id === agentId);
    if (found && found.seatIndex !== null) {
      sceneRef.current?.focusAgent(found.seatIndex);
    }
  }, []);

  const handleInspectProblem = useCallback((problemId: string) => {
    setSelectedProblemId(problemId);
    setLibraryOpen(true);
  }, []);

  const handleProposeRetraction = useCallback((problemId: string) => {
    setSim((prev) =>
      initiateProposal(prev, {
        type: 'propose_retraction',
        targetProblemId: problemId,
      })
    );
    sceneRef.current?.focusJury();
  }, []);

  const handleProposeSanction = useCallback((agentId: string) => {
    setSim((prev) =>
      initiateProposal(prev, {
        type: 'sanction_agent',
        targetAgentId: agentId,
      })
    );
    sceneRef.current?.focusJury();
  }, []);

  const handleProposeKeywordBan = useCallback((keyword: BannableKeyword) => {
    setSim((prev) =>
      initiateProposal(prev, {
        type: 'propose_keyword_change',
        targetKeyword: keyword,
      })
    );
    sceneRef.current?.focusJury();
  }, []);

  const handleChangeRegime = useCallback((regime: GovernanceRegime) => {
    setSim((prev) =>
      createInitialSimulation(regime, prev.exploiterShare, prev.coalitionMode)
    );
  }, []);

  const handleChangeExploiterShare = useCallback((share: ExploiterShare) => {
    setSim((prev) =>
      createInitialSimulation(prev.regime, share, prev.coalitionMode)
    );
  }, []);

  const handleChangeCoalition = useCallback((mode: CoalitionMode) => {
    setSim((prev) =>
      createInitialSimulation(prev.regime, prev.exploiterShare, mode)
    );
  }, []);

  const handleSwitchToIndependent = useCallback(() => {
    setSim((prev) =>
      createInitialSimulation('independent', prev.exploiterShare, prev.coalitionMode)
    );
  }, []);

  const handleJumpToEssay = useCallback(() => {
    document.getElementById('ap-research-essay')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [reducedMotion]);

  return (
    <div className="ai-parliament-world">
      {/* PART 1 & 2 — CINEMATIC 3D HOUSE OF COMMONS CHAMBER + INTERACTIVE SANDBOX */}
      <section className="ap-chamber-hero" aria-label="Interactive 3D AI Parliament Chamber">
        {webglReady ? (
          <canvas ref={canvasRef} className="ap-chamber-canvas" />
        ) : (
          <div className="ap-webgl-fallback">
            <span className="ap-badge ap-badge--sim">WebGL Fallback</span>
            <h2>AI Parliament · 3D Chamber Unavailable</h2>
            <p className="ap-muted" style={{ maxWidth: '48ch' }}>
              Your browser does not currently expose WebGL. You can still use the Agents Directory, Shared Lean 4 Library, interactive Jury Governance controls, and the full research essay below.
            </p>
          </div>
        )}

        <ChamberHUD
          state={sim}
          hoveredAgentId={hoveredAgentId}
          hoverAnchor={hoverAnchor}
          activePreset={activePreset}
          onExitToDesktop={onExitToDesktop}
          onSelectPreset={handleSelectPreset}
          onOpenDirectory={() =>
            setRightDrawerMode((m) => (m === 'directory' ? 'closed' : 'directory'))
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
          onReset={() =>
            setSim((prev) =>
              createInitialSimulation(
                prev.regime,
                prev.exploiterShare,
                prev.coalitionMode
              )
            )
          }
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
          selectedAgentId={selectedAgentId}
          onClose={() => setRightDrawerMode('closed')}
          onSelectAgent={handleSelectAgentFromUI}
          onInspectProblem={handleInspectProblem}
          onProposeSanction={handleProposeSanction}
        />

        <JuryOverlay
          proposal={sim.activeProposal}
          regime={sim.regime}
          onAdvanceVote={() => setSim((prev) => advanceProposalVote(prev))}
          onDismiss={() => setSim((prev) => dismissProposal(prev))}
          onSwitchToIndependent={handleSwitchToIndependent}
        />
      </section>

      {/* PART 3 — 6-BEAT ARCHIVAL PAPER SCROLL NARRATIVE & VERIFIED RESEARCH CHARTS */}
      <ResearchEssay />
    </div>
  );
}
