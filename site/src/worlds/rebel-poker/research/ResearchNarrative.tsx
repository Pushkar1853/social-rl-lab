import type { CompletedHandRecord, RecordedDecision } from '../game/session';
import type { RangeMatrixCell } from '../solver/types';
import { Challenge } from './Challenge';
import { Evaluation } from './Evaluation';
import { Implementation } from './Implementation';
import { PublicBeliefState } from './PublicBeliefState';
import { StrategyReasoning } from './StrategyReasoning';

interface ResearchNarrativeProps {
  readonly lastCompletedHand: CompletedHandRecord | null;
  readonly currentHandDecisions: readonly RecordedDecision[];
  readonly liveVisitorMatrix: readonly RangeMatrixCell[];
  readonly liveAiMatrix: readonly RangeMatrixCell[];
  readonly onReturnToTable: () => void;
  readonly onExitToDesktop: () => void;
}

export function ResearchNarrative({
  lastCompletedHand,
  currentHandDecisions,
  liveVisitorMatrix,
  liveAiMatrix,
  onReturnToTable,
  onExitToDesktop,
}: ResearchNarrativeProps) {
  return (
    <div id="rp-research" className="rp-research">
      {/* Thin emerald thread connecting the table's belief arc to the editorial narrative */}
      <div className="rp-emerald-bridge" aria-hidden="true">
        <span className="rp-emerald-bridge__line" />
      </div>

      <Challenge />

      <PublicBeliefState
        lastCompletedHand={lastCompletedHand}
        liveVisitorMatrix={liveVisitorMatrix}
        liveAiMatrix={liveAiMatrix}
      />

      <StrategyReasoning
        lastCompletedHand={lastCompletedHand}
        currentHandDecisions={currentHandDecisions}
        onReturnToTable={onReturnToTable}
      />

      <Evaluation />

      <Implementation
        onPlayAnotherHand={onReturnToTable}
        onExitToDesktop={onExitToDesktop}
      />
    </div>
  );
}
