import { useRef, useState } from 'react';
import { canRevealAiCards } from '../game/selectors';
import type { GameState } from '../game/types';
import { ChipFace, ChipStack } from './ChipStack';
import { CommunityBoard } from './CommunityBoard';
import { DustCanvas } from './DustCanvas';
import { HoleCards } from './HoleCards';
import { PotCluster } from './PotCluster';
import { useChipFlights } from './useChipFlights';
import { useStageMotion } from './useStageMotion';
import { VintageCard } from './VintageCard';

interface PokerSceneProps {
  readonly state: GameState;
  readonly isAiThinking: boolean;
  readonly drawerOpen: boolean;
  readonly peekingCards: boolean;
  readonly reducedMotion: boolean;
  readonly onTogglePeek: () => void;
}

const stageUrl = `${import.meta.env.BASE_URL}scenes/rebel-poker-stage.webp`;

export function PokerScene({
  state,
  isAiThinking,
  drawerOpen,
  peekingCards,
  reducedMotion,
  onTogglePeek,
}: PokerSceneProps) {
  const worldRef = useRef<HTMLDivElement>(null);
  const [plateError, setPlateError] = useState(false);

  useStageMotion(worldRef, reducedMotion || drawerOpen);

  const flights = useChipFlights(state, reducedMotion);
  const revealAi = canRevealAiCards(state);

  return (
    <div
      className="rp-scene-stage"
      data-reduced-motion={reducedMotion}
    >
      <div className="rp-photo-frame">
        <div ref={worldRef} className="rp-photo-world">
          {!plateError ? (
            <img
              className="rp-photo-plate"
              src={stageUrl}
              alt=""
              draggable={false}
              decoding="async"
              fetchPriority="high"
              onError={() => setPlateError(true)}
            />
          ) : (
            <div className="rp-photo-plate-fallback" role="status">
              <span>Table stage image unavailable — game controls remain active.</span>
            </div>
          )}

          <div className="rp-lantern-light" aria-hidden="true" />

          <div className="rp-deck-shoe" aria-hidden="true">
            <VintageCard card={null} faceUp={false} />
          </div>

          <ChipStack seat={1} amount={state.players[1].stack} />

          <HoleCards
            seat={1}
            cards={revealAi ? state.players[1].hole : []}
            faceUp={revealAi}
            buttonSeat={state.button}
            thinking={isAiThinking}
            handId={state.handId}
            reducedMotion={reducedMotion}
            winningCards={state.result?.winningCards}
          />

          <PotCluster state={state} />

          <CommunityBoard
            cards={state.board}
            handId={state.handId}
            winningCards={state.result?.winningCards}
            reducedMotion={reducedMotion}
          />

          <ChipStack seat={0} amount={state.players[0].stack} />

          <HoleCards
            seat={0}
            cards={state.players[0].hole}
            faceUp
            buttonSeat={state.button}
            peeking={peekingCards}
            onTogglePeek={onTogglePeek}
            disabled={drawerOpen}
            handId={state.handId}
            reducedMotion={reducedMotion}
            winningCards={state.result?.winningCards}
          />

          <div className="rp-chip-flights" aria-hidden="true">
            {flights.map((flight) => (
              <span
                key={flight.id}
                className={`rp-flying-chip rp-flying-chip--${flight.seat}`}
                style={{ animationDelay: `${flight.delay}ms` }}
              >
                <ChipFace denomination={flight.denomination} />
              </span>
            ))}
          </div>

          <DustCanvas reducedMotion={reducedMotion} />
        </div>
      </div>

      <div className="rp-photo-vignette" aria-hidden="true" />
    </div>
  );
}
