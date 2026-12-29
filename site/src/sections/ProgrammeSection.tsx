import { EXPERIMENTAL_PROGRAMME } from '../data/sprints';

export function ProgrammeSection() {
  return (
    <section
      id="sprints"
      className="section"
      aria-labelledby="programme-heading"
    >
      <div className="container">
        <div className="section-index">
          <span className="section-index__rule" aria-hidden="true" />
          <span className="meta-label">06 — EXPERIMENTAL PROGRAMME</span>
        </div>

        <h2 id="programme-heading" className="section-heading">
          Four upcoming sprints.
        </h2>

        <div className="programme-list">
          {EXPERIMENTAL_PROGRAMME.map((sprint) => (
            <article key={sprint.number} className="programme-row">
              <div className="programme-row__sprint">
                <span className="programme-row__num">{sprint.number}</span>
                <span>{sprint.title}</span>
              </div>

              <div className="programme-row__body">
                <h3 className="programme-row__question">{sprint.question}</h3>
                <p className="programme-row__detail">{sprint.scope}</p>
              </div>

              <span className="programme-row__status">{sprint.status}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
