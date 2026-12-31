import { useCallback, useEffect, useState } from 'react';
import type { Sprint4RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';
import {
  CHALLENGE_SPECS,
  cycleChallenge,
  type AdversaryObjective,
  type ChallengeCaseId,
} from './mazeModel';

interface TelemetryLedgerProps {
  caseId: ChallengeCaseId;
  objective: AdversaryObjective;
  validated: ValidatedSprintSlot<Sprint4RunRecord>;
  evaluationProtocol: string;
  reducedMotion: boolean;
  onSelectCase: (next: ChallengeCaseId) => void;
  onReset: () => void;
  onExitToDesktop: () => void;
}

const EVENT_STEPS = [
  'Challenge proposed',
  'Paths attempted',
  'Outcome compared',
] as const;

export function TelemetryLedger({
  caseId,
  objective,
  validated,
  evaluationProtocol,
  reducedMotion,
  onSelectCase,
  onReset,
  onExitToDesktop,
}: TelemetryLedgerProps) {
  const [eventIndex, setEventIndex] = useState<0 | 1 | 2>(reducedMotion ? 2 : 0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setEventIndex(reducedMotion ? 2 : 0);
    setPlaying(false);
  }, [caseId, reducedMotion]);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const timer = window.setInterval(() => {
      setEventIndex((prev) => {
        if (prev >= 2) {
          setPlaying(false);
          return 2;
        }
        return (prev + 1) as 0 | 1 | 2;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [playing, reducedMotion]);

  const handleStep = useCallback(() => {
    setPlaying(false);
    setEventIndex((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
  }, []);

  const handleReplay = useCallback(() => {
    if (reducedMotion) {
      setEventIndex(2);
      return;
    }
    setEventIndex(0);
    setPlaying(true);
  }, [reducedMotion]);

  const spec = CHALLENGE_SPECS[caseId];
  const accepted =
    objective === 'regret' ? spec.regretAccepted : spec.failureAccepted;
  const slot = validated.ok ? validated.slot : null;

  return (
    <section
      id="ft-replay"
      className="ft-replay"
      aria-labelledby="ft-replay-title"
    >
      <div className="ft-replay__inner">
        <div className="ft-replay__head">
          <div>
            <p className="ft-eyebrow ft-eyebrow--coral">RANGE REPLAY · EVENT LINE</p>
            <h2 id="ft-replay-title" className="ft-command-title">
              Trace one trial end to end
            </h2>
          </div>

          <div className="ft-replay__controls">
            <button
              type="button"
              className="ft-lever-btn"
              onClick={() => onSelectCase(cycleChallenge(caseId))}
            >
              <span className="ft-lever-btn__guard" aria-hidden="true" />
              <span>Change challenge ({spec.label})</span>
            </button>
            <button type="button" className="ft-ctrl-btn" onClick={handleStep}>
              Step
            </button>
            <button
              type="button"
              className="ft-ctrl-btn"
              onClick={playing ? () => setPlaying(false) : handleReplay}
            >
              {playing ? 'Pause' : 'Replay'}
            </button>
          </div>
        </div>

        {/* Single advancing line of events (no numeric gauges) */}
        <div className="ft-event-line-wrap">
          <div className="ft-event-line__stamp">Schematic · No measured results</div>
          <ol className="ft-event-line" aria-label="Trial sequence">
            {EVENT_STEPS.map((label, idx) => {
              const reached = idx <= eventIndex;
              const current = idx === eventIndex;
              return (
                <li
                  key={label}
                  className={`ft-event-node${
                    reached ? ' ft-event-node--reached' : ''
                  }${current ? ' ft-event-node--current' : ''}`}
                >
                  <span className="ft-event-node__idx">0{idx + 1}</span>
                  <span className="ft-event-node__title">{label}</span>
                  <span className="ft-event-node__detail">
                    {idx === 0 &&
                      `Case: ${spec.label} (Direct ${
                        spec.directGateClosed ? 'closed' : 'open'
                      }, Bypass ${spec.bypassGateClosed ? 'closed' : 'open'})`}
                    {idx === 1 &&
                      `Protagonist: ${spec.protagonistOutcome} · Antagonist: ${spec.antagonistOutcome}`}
                    {idx === 2 &&
                      `${spec.gapLabel} · ${
                        objective === 'regret' ? 'Regret' : 'Protagonist failure'
                      } ${accepted ? 'accepts' : 'does not emphasize'} this case`}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Automated red-teaming analogy & reserved figures */}
        <div className="ft-redteam-grid">
          <div>
            <h3 className="ft-subhead">Automated red-teaming analogy</h3>
            <p className="ft-redteam-copy">
              PAIRED’s regret criterion mirrors automated red-teaming: seek a challenge
              that exposes a failure in the target policy while a comparator can still
              succeed, avoiding trivial or impossible prompts. Maze behavior is a
              schematic mechanism only and supplies no evidence about language-model
              safety.
            </p>
            <p className="ft-redteam-protocol">{evaluationProtocol}</p>
          </div>

          {slot && (
            <div className="ft-reserved">
              <p className="ft-reserved__status">
                Sprint 4 run status: <strong>awaiting_run</strong> · 0 recorded runs
              </p>
              <ul className="ft-reserved__list">
                {slot.reservedFigures.map((fig) => (
                  <li key={fig.id} className="ft-reserved__item">
                    <span className="ft-reserved__title">{fig.title}</span>
                    <span className="ft-reserved__axes">{fig.axes}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="ft-footer">
          <span>RANGE 05 · PAIRED &amp; RED-TEAMING · MECHANISM PREVIEW</span>
          <div className="ft-footer__actions">
            <button type="button" className="ft-ctrl-btn" onClick={onReset}>
              Reset (Separating / Regret)
            </button>
            <button
              type="button"
              className="ft-ctrl-btn ft-ctrl-btn--exit"
              onClick={onExitToDesktop}
            >
              Return to Desktop
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
