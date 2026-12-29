import type { ReservedFigureSpec, Sprint4RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';

interface TelemetryLedgerProps {
  readonly validated: ValidatedSprintSlot<Sprint4RunRecord>;
  readonly evaluationProtocol: string;
}

function LedgerGroup({
  heading,
  figures,
  isCompleteWithRuns,
  slotStatus,
}: {
  readonly heading: string;
  readonly figures: readonly ReservedFigureSpec[];
  readonly isCompleteWithRuns: boolean;
  readonly slotStatus: string;
}) {
  return (
    <div className="ft-ledger__group">
      <h3 className="ft-ledger__group-title">{heading}</h3>
      <div className="ft-ledger__records">
        {figures.map((spec) => (
          <article
            key={spec.id}
            className="ft-ledger__card"
            data-figure-id={spec.id}
          >
            <header className="ft-ledger__card-head">
              <h4 className="ft-ledger__card-title">{spec.title}</h4>
              <span className="ft-ledger__state">
                {isCompleteWithRuns ? slotStatus : 'Awaiting run'}
              </span>
            </header>
            <p className="ft-ledger__axes">{spec.axes}</p>
            <p className="ft-ledger__desc">{spec.description}</p>
            <pre className="ft-ledger__pre">{JSON.stringify(spec, null, 2)}</pre>
          </article>
        ))}
      </div>
    </div>
  );
}

export function TelemetryLedger({
  validated,
  evaluationProtocol,
}: TelemetryLedgerProps) {
  const slot = validated.slot;
  const isInvalid = !validated.ok || !slot;
  const isCompleteWithRuns =
    !isInvalid && slot.status === 'complete' && slot.runs.length > 0;
  const slotStatusAttr = isInvalid ? 'invalid' : slot.status;

  const mazeFigures = slot
    ? slot.reservedFigures.filter((f) => f.section === 'maze')
    : [];
  const redTeamFigures = slot
    ? slot.reservedFigures.filter((f) => f.section === 'red-team')
    : [];

  return (
    <section
      className="ft-bay ft-ledger"
      aria-label="Reserved figures"
      data-slot-status={slotStatusAttr}
    >
      <div className="ft-ledger__head">
        <div>
          <span className="ft-mono-kicker">TELEMETRY LEDGER · SPRINT 04</span>
          <h2 className="ft-section-heading">Reserved empirical figures</h2>
        </div>
        {!isInvalid && (
          <dl className="ft-ledger__meta" aria-label="Sprint slot metadata">
            <div>
              <dt>Sprint</dt>
              <dd>{String(slot.sprint).padStart(2, '0')}</dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>{slot.model}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{slot.status}</dd>
            </div>
          </dl>
        )}
      </div>

      <p className="ft-ledger__protocol">{evaluationProtocol}</p>

      {isInvalid ? (
        <div className="ft-ledger__invalid" role="status">
          <p className="ft-ledger__invalid-title">Run data unavailable</p>
          {validated.reason && (
            <p className="ft-ledger__invalid-reason">{validated.reason}</p>
          )}
        </div>
      ) : (
        <>
          <pre className="ft-ledger__summary-json" aria-label="Validated slot status JSON">
            {JSON.stringify(
              {
                sprint: slot.sprint,
                model: slot.model,
                status: slot.status,
                runs: slot.runs,
              },
              null,
              2
            )}
          </pre>

          <div className="ft-ledger__groups">
            <LedgerGroup
              heading="Maze"
              figures={mazeFigures}
              isCompleteWithRuns={isCompleteWithRuns}
              slotStatus={slot.status}
            />
            <LedgerGroup
              heading="Red-team"
              figures={redTeamFigures}
              isCompleteWithRuns={isCompleteWithRuns}
              slotStatus={slot.status}
            />
          </div>
        </>
      )}
    </section>
  );
}
