import { useState } from 'react';
import {
  canRevealAiCards,
  formatChips,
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
import { PlayerSeat, PlayingCardChip } from './PlayerSeat';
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
  rangeEntropy,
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
  onJumpToResearch,
  onJumpToMethodology,
}: GameHUDProps) {
  const [logOpen, setLogOpen] = useState(false);

  const pot = selectPot(state);
  const handOver = isHandOver(state);
  const revealAi = canRevealAiCards(state);
  const winSet = new Set(state.result?.winningCards ?? []);
  const netSign = session.netChips > 0 ? '+' : '';

  return (
    <div className={`rp-hud${drawerOpen ? ' rp-hud--drawer-open' : ''}`}>
      <div className="rp-hud__stage-column">
        {/* TOP-RIGHT CORNER: Pot + Community Card Rack (keeps center 100% open) */}
        <div className="rp-hud__top-row">
          <div className="rp-hud__top-right">
            <div className="rp-pot-pill" aria-live="polite">
              <span className="rp-kicker">
                {formatStreetLabel(state.street)} · POT
              </span>
              <strong className="rp-mono">{formatChips(pot)}</strong>
            </div>

            <div
              className="rp-board-strip rp-board-strip--corner"
              aria-label={
                state.board.length > 0
                  ? 'Community cards'
                  : 'No community cards dealt yet'
              }
            >
              {[0, 1, 2, 3, 4].map((idx) => {
                const card = state.board[idx] ?? null;
                return card !== null ? (
                  <PlayingCardChip
                    key={idx}
                    card={card}
                    highlighted={winSet.has(card)}
                    size="sm"
                  />
                ) : (
                  <div
                    key={idx}
                    className="rp-card-slot rp-card-slot--sm"
                    aria-hidden="true"
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* BOTTOM CORNERS: Left = compact seats/blinds/session, Right = crisp action prompts */}
        <div className="rp-hud__bottom-corners">
          <div className="rp-hud__corner-left">
            <PlayerSeat
              name="AI Opponent"
              stack={state.players[1].stack}
              streetCommitted={state.players[1].streetCommitted}
              isButton={state.button === 1}
              isActive={state.actor === 1}
              isThinking={isAiThinking}
              folded={state.players[1].folded}
              allIn={state.players[1].allIn}
              hole={state.players[1].hole}
              revealHole={revealAi}
              winningCards={state.result?.winningCards}
              variant="ai"
              rangeEntropy={rangeEntropy}
              compact
            />

            <PlayerSeat
              name="You"
              stack={state.players[0].stack}
              streetCommitted={state.players[0].streetCommitted}
              isButton={state.button === 0}
              isActive={state.actor === 0}
              folded={state.players[0].folded}
              allIn={state.players[0].allIn}
              hole={state.players[0].hole}
              revealHole={true}
              winningCards={state.result?.winningCards}
              variant="visitor"
              compact
            />

            <div className="rp-corner-meta">
              <span className="rp-mono">
                H#{String(state.handId).padStart(2, '0')} · {session.handsWonByVisitor}W/
                {session.handsCompleted}H ·{' '}
                <strong
                  className={
                    session.netChips > 0
                      ? 'rp-positive'
                      : session.netChips < 0
                        ? 'rp-negative'
                        : ''
                  }
                >
                  {netSign}
                  {formatChips(session.netChips)}
                </strong>
              </span>
              <button
                type="button"
                className="rp-link-btn"
                onClick={onResetStacks}
              >
                Reset
              </button>
              <button
                type="button"
                className="rp-link-btn"
                onClick={onJumpToResearch}
              >
                Research ↓
              </button>
            </div>
          </div>

          <div className="rp-hud__corner-right">
            {logOpen && (
              <div className="rp-hud__log-popover">
                <HandHistory state={state} />
              </div>
            )}

            <div className="rp-hud__quick-tools">
              <button
                type="button"
                className={`rp-mini-btn${peekingCards ? ' is-active' : ''}`}
                aria-pressed={peekingCards}
                onClick={onTogglePeek}
              >
                {peekingCards ? 'Lower Cards' : 'Look at Cards'}
              </button>
              <button
                type="button"
                className={`rp-mini-btn${logOpen ? ' is-active' : ''}`}
                aria-expanded={logOpen}
                onClick={() => setLogOpen((prev) => !prev)}
              >
                Hand Log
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
