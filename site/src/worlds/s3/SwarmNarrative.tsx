import { NARRATIVE_BEATS } from './data/narrative';

interface SwarmNarrativeProps {
  activeBeat: number;
  reducedMotion: boolean;
  onSelectBeat: (index: number) => void;
}

export function SwarmNarrative({
  activeBeat,
  reducedMotion,
  onSelectBeat,
}: SwarmNarrativeProps) {
  return (
    <div className="s3-narrative__chapters">
      {reducedMotion && (
        <div
          className="s3-narrative__step-nav"
          role="tablist"
          aria-label="Narrative chapters"
        >
          {NARRATIVE_BEATS.map((beat) => (
            <button
              key={beat.code}
              type="button"
              role="tab"
              aria-selected={activeBeat === beat.index}
              className={`s3-chip${activeBeat === beat.index ? ' s3-chip--active' : ''}`}
              onClick={() => onSelectBeat(beat.index)}
            >
              {beat.code} · {beat.title}
            </button>
          ))}
        </div>
      )}

      {NARRATIVE_BEATS.map((beat) => {
        const isActive = activeBeat === beat.index;
        return (
          <article
            key={beat.code}
            id={`s3-beat-${beat.code}`}
            className={`s3-beat${isActive ? ' s3-beat--active' : ''}`}
            data-beat={beat.index}
          >
            <div className="s3-beat__card">
              <div className="s3-beat__meta">
                <span className="s3-beat__code">{beat.code}</span>
                <span className="s3-beat__divider" aria-hidden="true">
                  —
                </span>
                <span className="s3-beat__label">{beat.title}</span>
                <span className="s3-beat__cohort">
                  COHORT N = {beat.cohortSize}
                </span>
              </div>

              <h2 className="s3-beat__lead">{beat.lead}</h2>
              <p className="s3-beat__body">{beat.body}</p>

              {beat.callout && (
                <p className="s3-beat__callout">{beat.callout}</p>
              )}

              {beat.divergenceTable && (
                <div className="s3-beat__divergence">
                  <div className="s3-badge s3-badge--paper">
                    Actual Experimental Results (arXiv:2611.08615)
                  </div>
                  <table className="s3-mini-table">
                    <thead>
                      <tr>
                        <th>Task</th>
                        <th className="s3-num">Actual s³ result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {beat.divergenceTable.map((row) => (
                        <tr key={row.task}>
                          <td>{row.task}</td>
                          <td className="s3-num">{row.result}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
