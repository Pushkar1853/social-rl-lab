import { useCallback, useEffect, useState } from 'react';
import { usePokerGame } from './game/usePokerGame';
import { ResearchNarrative } from './research/ResearchNarrative';
import { PokerScene } from './scene/PokerScene';
import { useSolver } from './solver/useSolver';
import { GameHUD } from './ui/GameHUD';
import { ReturnBar } from './ui/ReturnBar';
import './rebel-poker.css';
import './scene/photostage.css';
import './ui/western-controls.css';

interface RebelPokerWorldProps {
  readonly reducedMotion: boolean;
  readonly onExitToDesktop: () => void;
}

export function RebelPokerWorld({
  reducedMotion,
  onExitToDesktop,
}: RebelPokerWorldProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  // Escape closes Strategy drawer first, then lowers peeked cards, then exits
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return;

      if (drawerOpen) {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }

      if (peekingCards) {
        event.preventDefault();
        setPeekingCards(false);
        return;
      }

      onExitToDesktop();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen, peekingCards, onExitToDesktop]);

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

  const handleTogglePeek = useCallback(() => {
    setPeekingCards((previous) => !previous);
  }, []);

  const handleOpenDrawer = useCallback(() => {
    setPeekingCards(false);
    setDrawerOpen(true);
  }, []);

  const handleToggleDrawer = useCallback(() => {
    setPeekingCards(false);
    setDrawerOpen((previous) => !previous);
  }, []);

  const handleNextHand = useCallback(() => {
    setPeekingCards(false);
    dealNextHand();
  }, [dealNextHand]);

  const handleResetStacks = useCallback(() => {
    setPeekingCards(false);
    resetStacks();
  }, [resetStacks]);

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
        onExitToDesktop={onExitToDesktop}
        onToggleDrawer={handleToggleDrawer}
        onJumpToResearch={() => scrollToElement('rp-research')}
      />

      <main>
        <section
          className="rp-game-viewport"
          data-reduced-motion={reducedMotion}
          aria-label="Playable ReBeL Poker table"
        >
          <PokerScene
            state={state}
            isAiThinking={isThinking}
            drawerOpen={drawerOpen}
            peekingCards={peekingCards}
            reducedMotion={reducedMotion}
            onTogglePeek={handleTogglePeek}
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
            onNextHand={handleNextHand}
            onResetStacks={handleResetStacks}
            onTogglePeek={handleTogglePeek}
            onCloseDrawer={() => setDrawerOpen(false)}
            onOpenDrawer={handleOpenDrawer}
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
