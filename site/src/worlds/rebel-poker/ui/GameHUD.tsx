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
import { SessionStats } from './SessionStats';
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
  readonly canDealNextHand: boolean;
  readonly needsStackReset: boolean;
  readonly onAction: (action: PlayerAction) => boolean;
  readonly onNextHand: () => void;
  readonly onResetStacks: () => void;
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
  canDealNextHand,
  needsStackReset,
  onAction,
  onNextHand,
  onResetStacks,
  onCloseDrawer,
  onOpenDrawer,
  onJumpToResearch,
  onJumpToMethodology,
}: GameHUDProps) {
  const pot = selectPot(state);
  const handOver = isHandOver(state);
  const revealAi = canRevealAiCards(state);
  const winSet = new Set(state.result?.winningCards ?? []);

  return (
    <div className={`rp-hud${drawerOpen ? ' rp-hud--drawer-open' : ''}`}>
      <div className="rp-hud__stage-column">
        {/* Top seat: AI Opponent */}
        <div className="rp-hud__top">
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
          />
        </div>

        {/* Center: Pot pill + accessible community board cards */}
        <div className="rp-hud__center">
          <div className="rp-pot-pill" aria-live="polite">
            <span className="rp-kicker">
              {formatStreetLabel(state.street)} · POT
            </span>
            <strong className="rp-mono">{formatChips(pot)}</strong>
          </div>

          <div
            className="rp-board-strip"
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
                  size="md"
                />
              ) : (
                <div
                  key={idx}
                  className="rp-card-slot"
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>

        {/* Bottom area: Visitor seat + Session stats + Action/Result + History + Research cue */}
        <div className="rp-hud__bottom">
          <div className="rp-hud__visitor-row">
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
            />
          </div>

          <div className="rp-hud__dock">
            <SessionStats
              session={session}
              availableStack={state.players[0].stack}
              handId={state.handId}
              onResetStacks={onResetStacks}
            />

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

            <HandHistory state={state} />
          </div>

          <button
            type="button"
            className="rp-research-cue"
            onClick={onJumpToResearch}
          >
            <span aria-hidden="true">↓</span>
            <span>Explore the research</span>
          </button>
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
