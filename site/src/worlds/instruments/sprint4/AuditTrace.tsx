import {
  CHALLENGE_ORDER,
  CHALLENGE_SPECS,
  getObjectiveSentence,
  type AdversaryObjective,
  type ChallengeCaseId,
} from './mazeModel';

interface AuditTraceProps {
  caseId: ChallengeCaseId;
  objective: AdversaryObjective;
  onChangeObjective: (next: AdversaryObjective) => void;
}

export function AuditTrace({
  caseId,
  objective,
  onChangeObjective,
}: AuditTraceProps) {
  const verdictSentence = getObjectiveSentence(caseId, objective);

  return (
    <section
      id="ft-objective"
      className="ft-objective"
      aria-labelledby="ft-objective-title"
    >
      <div className="ft-objective__inner">
        <div className="ft-objective__head">
          <div>
            <p className="ft-eyebrow ft-eyebrow--ice">OBJECTIVE SWITCH · ADVERSARIAL PRESSURE</p>
            <h2 id="ft-objective-title" className="ft-command-title">
              Why regret rejects impossible traps
            </h2>
          </div>

          {/* Wide brushed-metal toggle (≥220px wide) */}
          <div
            className="ft-metal-toggle"
            role="radiogroup"
            aria-label="Adversary objective"
          >
            <button
              type="button"
              role="radio"
              aria-checked={objective === 'regret'}
              className={`ft-metal-toggle__btn${
                objective === 'regret' ? ' ft-metal-toggle__btn--active' : ''
              }`}
              onClick={() => onChangeObjective('regret')}
            >
              Regret
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={objective === 'failure'}
              className={`ft-metal-toggle__btn${
                objective === 'failure' ? ' ft-metal-toggle__btn--active' : ''
              }`}
              onClick={() => onChangeObjective('failure')}
            >
              Protagonist failure
            </button>
          </div>
        </div>

        <p className="ft-objective__verdict">{verdictSentence}</p>

        {/* Schematic 3-case comparison strip (highlights accepted regions while holding routes fixed) */}
        <div className="ft-case-strip" role="region" aria-label="Objective acceptance across cases">
          {CHALLENGE_ORDER.map((id) => {
            const c = CHALLENGE_SPECS[id];
            const accepted =
              objective === 'regret' ? c.regretAccepted : c.failureAccepted;
            const isCurrent = id === caseId;
            return (
              <div
                key={id}
                className={`ft-case-row${
                  accepted ? ' ft-case-row--accepted' : ' ft-case-row--dim'
                }${isCurrent ? ' ft-case-row--current' : ''}`}
              >
                <div className="ft-case-row__name">
                  <span>{c.label}</span>
                  {isCurrent && <em className="ft-case-row__pin">ACTIVE</em>}
                </div>
                <div className="ft-case-row__pair">
                  {c.protagonistReachesGoal && c.antagonistReachesGoal
                    ? 'Both succeed → no gap'
                    : !c.protagonistReachesGoal && c.antagonistReachesGoal
                    ? 'Only antagonist succeeds → positive gap'
                    : 'Both fail → no gap'}
                </div>
                <div className="ft-case-row__status">
                  {accepted ? 'Accepted by objective' : 'Not emphasized'}
                </div>
              </div>
            );
          })}
        </div>

        <p className="ft-objective__caveat">
          PAIRED’s adversary seeks a gap between antagonist and protagonist returns.
          The policies above are scripted capabilities for schematic illustration — no
          trained agents or autonomous attack claims are made here.
        </p>
      </div>
    </section>
  );
}
