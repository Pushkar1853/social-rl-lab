import type { Sprint3RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';

interface FieldNotesProps {
  readonly validated: ValidatedSprintSlot<Sprint3RunRecord>;
  readonly evaluationProtocol: string;
}

export function FieldNotes({ validated, evaluationProtocol }: FieldNotesProps) {
  const slot = validated.slot;
  const isInvalid = !validated.ok || !slot;
  const isCompleteWithRuns =
    !isInvalid && slot.status === 'complete' && slot.runs.length > 0;
  const slotStatusAttr = isInvalid ? 'invalid' : slot.status;

  return (
    <section
      className="at-notes-section"
      aria-label="Reserved figures"
      data-slot-status={slotStatusAttr}
    >
      <div className="at-notes-head">
        <div>
          <span className="at-mono-kicker">FIELD NOTES · EMPIRICAL PLATE REGISTER</span>
          <h2 className="at-notes-title">Reserved empirical plates</h2>
        </div>
        {!isInvalid && (
          <dl className="at-notes-meta" aria-label="Sprint slot metadata">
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

      <p className="at-notes-protocol">{evaluationProtocol}</p>

      {isInvalid ? (
        <div className="at-notes-invalid" role="status">
          <p className="at-notes-invalid__title">Run data unavailable</p>
          {validated.reason && (
            <p className="at-notes-invalid__reason">{validated.reason}</p>
          )}
        </div>
      ) : (
        <table className="at-notes">
          <caption className="at-notes__caption">
            Reserved Sprint 03 plates from sprint3-run.json — empirical values
            populate only after multi-agent training runs complete.
          </caption>
          <thead>
            <tr>
              <th scope="col">Plate</th>
              <th scope="col">Title</th>
              <th scope="col">Axis annotations</th>
              <th scope="col">Field observations</th>
              <th scope="col">State</th>
            </tr>
          </thead>
          <tbody>
            {slot.reservedFigures.map((fig, idx) => (
              <tr key={fig.id} data-figure-id={fig.id}>
                <td data-label="Plate" className="at-notes__plate">
                  03.{idx + 1}
                </td>
                <th scope="row" data-label="Title" className="at-notes__rowhead">
                  {fig.title}
                </th>
                <td data-label="Axes" className="at-notes__axes">
                  {fig.axes}
                </td>
                <td data-label="Observations" className="at-notes__desc">
                  {fig.description}
                </td>
                <td data-label="State" className="at-notes__state">
                  <span className="at-stamp">
                    {isCompleteWithRuns ? slot.status : 'Awaiting run'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
