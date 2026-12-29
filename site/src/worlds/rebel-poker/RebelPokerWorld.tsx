import { useCallback, useEffect, useState } from 'react';
import { usePokerGame } from './game/usePokerGame';
import { ResearchNarrative } from './research/ResearchNarrative';
import { PokerScene } from './scene/PokerScene';
import type { TableMode } from './scene/table';
import { useSolver } from './solver/useSolver';
import { GameHUD } from './ui/GameHUD';
import { ReturnBar } from './ui/ReturnBar';
import './rebel-poker.css';

interface RebelPokerWorldProps {
  readonly reducedMotion: boolean;
  readonly onExitToDesktop: () => void;
}

export function RebelPokerWorld({
  reducedMotion,
  onExitToDesktop,
}: RebelPokerWorldProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tableMode, setTableMode] = useState<TableMode>('saloon');
  const [peekingCards, setPeekingCards] = useState(false);

  const {
    state,
    session,
    currentHandDecisions,
    submitVisitorAction,
    applyAiDecision,
    recordStreetRanges,
    dealNextHand,
    resetStacks,
    canDealNextHand,
    needsStackReset,
  } = usePokerGame();

  const {
    isThinking,
    lastDecision,
    visitorMatrix169,
    aiPublicMatrix169,
    rangeEntropy,
    beliefShift,
  } = useSolver({
    state,
    applyAiDecision,
    recordStreetRanges,
  });

  // Reset scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Escape closes Strategy drawer first; returns to Desktop when drawer is closed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawerOpen) {
          setDrawerOpen(false);
        } else {
          onExitToDesktop();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, onExitToDesktop]);

  const scrollToElement = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion]
  );

  const handleReturnToTable = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  const handleJumpToMethodology = useCallback(() => {
    setDrawerOpen(false);
    scrollToElement('rp-beat-05');
  }, [scrollToElement]);

  return (
    <div className="rebel-world">
      <ReturnBar
        drawerOpen={drawerOpen}
        tableMode={tableMode}
        onTableModeChange={setTableMode}
        onExitToDesktop={onExitToDesktop}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        onJumpToResearch={() => scrollToElement('rp-research')}
      />

      <main>
        <section
          className="rp-game-viewport"
          aria-label="Playable ReBeL Poker table"
        >
          <PokerScene
            state={state}
            rangeEntropy={rangeEntropy}
            isAiThinking={isThinking}
            drawerOpen={drawerOpen}
            tableMode={tableMode}
            peekingCards={peekingCards}
            reducedMotion={reducedMotion}
          />

          <GameHUD
            state={state}
            session={session}
            isAiThinking={isThinking}
            lastDecision={lastDecision}
            visitorMatrix169={visitorMatrix169}
            rangeEntropy={rangeEntropy}
            beliefShift={beliefShift}
            drawerOpen={drawerOpen}
            peekingCards={peekingCards}
            canDealNextHand={canDealNextHand}
            needsStackReset={needsStackReset}
            onAction={submitVisitorAction}
            onNextHand={dealNextHand}
            onResetStacks={resetStacks}
            onTogglePeek={() => setPeekingCards((prev) => !prev)}
            onCloseDrawer={() => setDrawerOpen(false)}
            onOpenDrawer={() => setDrawerOpen(true)}
            onJumpToResearch={() => scrollToElement('rp-research')}
            onJumpToMethodology={handleJumpToMethodology}
          />
        </section>

        <ResearchNarrative
          lastCompletedHand={session.lastCompletedHand}
          currentHandDecisions={currentHandDecisions}
          liveVisitorMatrix={visitorMatrix169}
          liveAiMatrix={aiPublicMatrix169}
          onReturnToTable={handleReturnToTable}
          onExitToDesktop={onExitToDesktop}
        />
      </main>
    </div>
  );
}
