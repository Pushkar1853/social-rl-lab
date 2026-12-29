import type { Sprint2RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';

interface SpecSheetProps {
  readonly validated: ValidatedSprintSlot<Sprint2RunRecord>;
  readonly evaluationProtocol: string;
}

export function SpecSheet({ validated, evaluationProtocol }: SpecSheetProps) {
  const slot = validated.slot;
  const isInvalid = !validated.ok || !slot;
  const isCompleteWithRuns =
    !isInvalid && slot.status === 'complete' && slot.runs.length > 0;
  const slotStatusAttr = isInvalid ? 'invalid' : slot.status;

  return (
    <section
      className="br-sheet"
      aria-label="Reserved figures"
      data-slot-status={slotStatusAttr}
    >
      <div className="br-sheet__head">
        <div>
          <span className="br-mono-label">ENGINEERING SPECIFICATION SHEET · 02</span>
          <h2 className="br-sheet__title">Reserved empirical figures</h2>
        </div>
        {!isInvalid && (
          <dl className="br-sheet__meta" aria-label="Sprint slot metadata">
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

      <p className="br-sheet__protocol">{evaluationProtocol}</p>

      {isInvalid ? (
        <div className="br-sheet__invalid" role="status">
          <p className="br-sheet__invalid-title">Run data unavailable</p>
          {validated.reason && (
            <p className="br-sheet__invalid-reason">{validated.reason}</p>
          )}
        </div>
      ) : (
        <div className="br-spec-wrap">
          <table className="br-spec">
            <caption className="sr-only">
              Sprint 02 reserved empirical figures from sprint2-run.json
            </caption>
            <colgroup>
              <col style={{ width: '8%' }} />
              <col style={{ width: '28%' }} />
              <col style={{ width: '24%' }} />
              <col style={{ width: '27%' }} />
              <col style={{ width: '13%' }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Title</th>
                <th scope="col">Axes</th>
                <th scope="col">Description</th>
                <th scope="col">State</th>
              </tr>
            </thead>
            <tbody>
              {slot.reservedFigures.map((fig, idx) => (
                <tr key={fig.id} data-figure-id={fig.id}>
                  <td data-label="No." className="br-spec__num">
                    02.{idx + 1}
                  </td>
                  <th scope="row" data-label="Title" className="br-spec__title">
                    {fig.title}
                  </th>
                  <td data-label="Axes" className="br-spec__axes">
                    {fig.axes}
                  </td>
                  <td data-label="Description" className="br-spec__desc">
                    {fig.description}
                  </td>
                  <td data-label="State" className="br-spec__state">
                    {isCompleteWithRuns ? slot.status : 'Awaiting run'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
