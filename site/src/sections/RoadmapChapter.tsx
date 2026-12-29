import { useState } from 'react';
import { EXPERIMENTAL_PROGRAMME } from '../data/sprints';

const EXPLODED_PARTS = [
  {
    partName: 'PART A · COBALT ACRYLIC HOUSING',
    mechanism: 'Constrains the outer policy envelope against drift from the reference model.',
  },
  {
    partName: 'PART B · POLISHED STEEL GUIDE RODS',
    mechanism: 'Contrasts offline RL preference updates against Direct Preference Optimization.',
  },
  {
    partName: 'PART C · HELICAL PINK SPRING',
    mechanism: 'Models counterfactual KL social influence propagating between coupled agents.',
  },
  {
    partName: 'PART D · RUBBER PRINTING PLATE',
    mechanism: 'Automated adversarial probes exposing sycophancy and specification failures.',
  },
] as const;

export function RoadmapChapter() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="roadmap"
      className="roadmap-section"
      aria-labelledby="roadmap-heading"
    >
      <div className="container">
        <div className="roadmap-head">
          <div>
            <span className="mono-tag">
              DISASSEMBLY · FOUR UPCOMING SPRINTS (NO FABRICATED RESULTS)
            </span>
            <h2 id="roadmap-heading" className="roadmap-title">
              Roadmap.
            </h2>
          </div>
          <span className="mono-tag">ALL FOUR SPRINTS: PLANNED</span>
        </div>

        <div className="roadmap-list">
          {EXPERIMENTAL_PROGRAMME.map((sprint, idx) => {
            const isOpen = openIndex === idx;
            const part = EXPLODED_PARTS[idx];
            return (
              <div key={sprint.number} className="roadmap-item">
                <button
                  type="button"
                  className="roadmap-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`roadmap-panel-${sprint.number}`}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span className="roadmap-num">{sprint.number}</span>
                  <span>
                    <span className="roadmap-name">{sprint.title}</span>
                    <span className="roadmap-part">{part.partName}</span>
                  </span>
                  <span className="roadmap-status">{sprint.status}</span>
                  <span className="roadmap-toggle-icon" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={`roadmap-panel-${sprint.number}`}
                    className="roadmap-panel"
                  >
                    <div>
                      <p className="roadmap-question">{sprint.question}</p>
                      <p className="roadmap-scope">{sprint.scope}</p>
                    </div>
                    <div className="roadmap-part-spec">
                      <span className="mono-tag">{part.partName}</span>
                      <p className="roadmap-scope" style={{ marginTop: '0.4rem' }}>
                        {part.mechanism}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
