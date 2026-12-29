import { useEffect, useState } from 'react';
import { formatCardAria } from '../game/cards';
import {
  formatSignedBb,
  formatStreetLabel,
  isHandOver,
  selectPot,
} from '../game/selectors';
import type { SessionStats as SessionStatsModel } from '../game/session';
import type { GameState, PlayerAction } from '../game/types';
import type {
  BeliefShiftSnapshot,
  RangeMatrixCell,
  SolverResponse,
} from '../solver/types';
import { ActionPanel } from './ActionPanel';
import { HandHistory } from './HandHistory';
import { HandResult } from './HandResult';
import { PlayerSeat } from './PlayerSeat';
import { PokerIcon } from './PokerIcon';
import { StrategyDrawer } from './StrategyDrawer';

interface GameHUDProps {
  readonly state: GameState;
  readonly session: SessionStatsModel;
  readonly isAiThinking: boolean;
  readonly lastDecision: SolverResponse | null;
  readonly visitorMatrix169: readonly RangeMatrixCell[];
  readonly rangeEntropy: number;
  readonly beliefShift: BeliefShiftSnapshot | null;
  readonly drawerOpen: boolean;
  readonly peekingCards: boolean;
  readonly canDealNextHand: boolean;
  readonly needsStackReset: boolean;
  readonly onAction: (action: PlayerAction) => boolean;
  readonly onNextHand: () => void;
  readonly onResetStacks: () => void;
  readonly onTogglePeek: () => void;
  readonly onCloseDrawer: () => void;
  readonly onOpenDrawer: () => void;
  readonly onJumpToResearch: () => void;
  readonly onJumpToMethodology: () => void;
}

export function GameHUD({
  state,
  session,
  isAiThinking,
  lastDecision,
  visitorMatrix169,
  beliefShift,
  drawerOpen,
  peekingCards,
  canDealNextHand,
  needsStackReset,
  onAction,
  onNextHand,
  onResetStacks,
  onTogglePeek,
  onCloseDrawer,
  onOpenDrawer,
  onJumpToMethodology,
}: GameHUDProps) {
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    if (drawerOpen) {
      setLogOpen(false);
    }
  }, [drawerOpen]);

  // Close Hand Log on Escape before world-level Escape handler runs
  useEffect(() => {
    if (!logOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setLogOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [logOpen]);

  const handOver = isHandOver(state);
  const pot = state.result?.potAwarded ?? selectPot(state);
  const boardSummary =
    state.board.length > 0
      ? `Board: ${state.board.map(formatCardAria).join(', ')}.`
      : 'No community cards dealt yet.';

  return (
    <div className={`rp-hud${drawerOpen ? ' rp-hud--drawer-open' : ''}`}>
      <div className="rp-sr-only" aria-live="polite">
        {`${formatStreetLabel(state.street)}. Pot ${pot} chips. ${boardSummary}`}
      </div>

      <div className="rp-hud__stage-column">
        <div className="rp-seat-position rp-seat-position--ai">
          <PlayerSeat
            name="ReBeL AI"
            stack={state.players[1].stack}
            streetCommitted={state.players[1].streetCommitted}
            isButton={state.button === 1}
            isActive={state.actor === 1}
            isThinking={isAiThinking}
            folded={state.players[1].folded}
            allIn={state.players[1].allIn}
            variant="ai"
          />
        </div>

        <div className="rp-seat-position rp-seat-position--visitor">
          <PlayerSeat
            name="You"
            stack={state.players[0].stack}
            streetCommitted={state.players[0].streetCommitted}
            isButton={state.button === 0}
            isActive={state.actor === 0}
            folded={state.players[0].folded}
            allIn={state.players[0].allIn}
            variant="visitor"
          />

          <div className="rp-session-ledger">
            <span>H#{String(state.handId).padStart(2, '0')}</span>
            <span>
              {session.handsWonByVisitor}W / {session.handsCompleted}H
            </span>
            <strong
              className={
                session.netChips > 0
                  ? 'rp-positive'
                  : session.netChips < 0
                    ? 'rp-negative'
                    : ''
              }
            >
              {formatSignedBb(session.netChips).toUpperCase()}
            </strong>
          </div>
        </div>

        <div
          className="rp-hud__corner-right"
          aria-hidden={drawerOpen || undefined}
          {...(drawerOpen ? { inert: true } : {})}
        >
          {logOpen && (
            <div className="rp-hud__log-popover">
              <HandHistory
                state={state}
                onResetStacks={() => {
                  setLogOpen(false);
                  onResetStacks();
                }}
                onClose={() => setLogOpen(false)}
              />
            </div>
          )}

          <div className="rp-hud__quick-tools">
            <button
              type="button"
              className="rp-west-btn rp-tool-btn"
              aria-pressed={peekingCards}
              onClick={onTogglePeek}
            >
              <PokerIcon name={peekingCards ? 'lower' : 'peek'} size={17} />
              <span>{peekingCards ? 'Lower' : 'Peek'}</span>
            </button>

            <button
              type="button"
              className="rp-west-btn rp-tool-btn"
              aria-expanded={logOpen}
              onClick={() => setLogOpen((prev) => !prev)}
            >
              <PokerIcon name="history" size={17} />
              <span>Hand Log</span>
            </button>
          </div>

          <div className="rp-hud__controls-slot">
            {handOver && state.result ? (
              <HandResult
                result={state.result}
                canDealNextHand={canDealNextHand}
                needsStackReset={needsStackReset}
                onNextHand={onNextHand}
                onResetStacks={onResetStacks}
                onOpenStrategy={onOpenDrawer}
              />
            ) : (
              <ActionPanel
                state={state}
                isAiThinking={isAiThinking}
                onAction={onAction}
              />
            )}
          </div>
        </div>
      </div>

      <StrategyDrawer
        open={drawerOpen}
        onClose={onCloseDrawer}
        visitorMatrix169={visitorMatrix169}
        lastDecision={lastDecision}
        beliefShift={beliefShift}
        onJumpToMethodology={onJumpToMethodology}
      />
    </div>
  );
}
