import type { Sprint3RunRecord } from '../../../data/sprints/types';
import type { ValidatedSprintSlot } from '../../shared/sprintSlotValidation';

interface FieldNotesProps {
  validated: ValidatedSprintSlot<Sprint3RunRecord>;
  evaluationProtocol: string;
}

export function FieldNotes({
  validated,
  evaluationProtocol,
}: FieldNotesProps) {
  const slot = validated.ok ? validated.slot : null;

  return (
    <div className="at-reserved-band">
      <div className="at-reserved-band__inner">
        <div className="at-reserved-band__head">
          <p className="at-kicker">PLANNED EXPERIMENT PROTOCOL · AWAITING RUN</p>
          <p className="at-reserved-band__protocol">{evaluationProtocol}</p>
        </div>

        {slot && (
          <div className="at-reserved-table" role="region" aria-label="Reserved Sprint 3 figures">
            <p className="at-reserved-table__status">
              Sprint 3 run status: <strong>awaiting_run</strong> · 0 recorded runs
            </p>
            <ul className="at-reserved-rows">
              {slot.reservedFigures.map((fig) => (
                <li key={fig.id} className="at-reserved-row">
                  <span className="at-reserved-row__title">{fig.title}</span>
                  <span className="at-reserved-row__axes">{fig.axes}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
