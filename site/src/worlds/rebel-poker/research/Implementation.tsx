import { useState } from 'react';
import {
  ARCHITECTURE_SPECS,
  MANDATORY_DISCLOSURE,
  PAPER_CITATION,
} from './paperFacts';

interface ImplementationProps {
  readonly onPlayAnotherHand: () => void;
  readonly onExitToDesktop: () => void;
}

const PSEUDOCODE = `Initialize value and policy networks (6 × 1,536 MLP, GeLU + LayerNorm)
Repeat during self-play:
    Construct a public belief state (PBS)
    Build a depth-limited subgame (≤ 9 legal actions)
    Estimate leaf values using the value network
    Solve the subgame with CFR-AVG
    Store value (Huber) and policy (MSE) training targets in 12M replay buffer
    Sample actions (ε = 25% exploration) and update public beliefs
    Train networks from replay data (Adam lr = 3e-4, batch 1,024, 1,750 epochs)
At decision time:
    Update public beliefs
    Incorporate observed off-tree actions dynamically
    Solve the current subgame on a single CPU thread (< 2s/hand avg, < 5s max)
    Sample from the resulting strategy`;

export function Implementation({
  onPlayAnotherHand,
  onExitToDesktop,
}: ImplementationProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section id="rp-beat-05" className="rp-beat rp-beat--final">
      <div className="rp-beat__inner">
        <span className="rp-kicker">BEAT 05 · IMPLEMENTATION, ARCHITECTURE &amp; PAPER</span>
        <h2 className="rp-beat__headline">
          From self-play to equilibrium search.
        </h2>

        <div className="rp-arch-toggle-row">
          <p className="rp-beat__lead">
            Verified HUNL architecture and training specification from the
            NeurIPS 2020 paper alongside the conceptual algorithm.
          </p>
          <button
            type="button"
            className="rp-btn rp-btn--secondary"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? 'Collapse spec table' : 'Expand spec table'}
          </button>
        </div>

        <div className="rp-impl-grid">
          {expanded && (
            <div className="rp-table-scroll">
              <table className="rp-data-table rp-spec-table">
                <thead>
                  <tr>
                    <th scope="col">Component</th>
                    <th scope="col">Verified research specification</th>
                  </tr>
                </thead>
                <tbody>
                  {ARCHITECTURE_SPECS.map((row) => (
                    <tr key={row.component}>
                      <th scope="row">{row.component}</th>
                      <td>{row.spec}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rp-code-card">
            <span className="rp-kicker">CONCEPTUAL REBEL ALGORITHM</span>
            <pre className="rp-pseudocode">
              <code>{PSEUDOCODE}</code>
            </pre>
          </div>
        </div>

        <div className="rp-disclosure" role="note">
          <span className="rp-kicker">BROWSER IMPLEMENTATION NOTE</span>
          <p>{MANDATORY_DISCLOSURE}</p>
        </div>

        <footer className="rp-citation-footer">
          <div className="rp-citation">
            <span className="rp-kicker">PRIMARY CITATION</span>
            <p>
              <strong>{PAPER_CITATION.authors}</strong>{' '}
              <em>{PAPER_CITATION.title}</em> {PAPER_CITATION.venue}{' '}
              <a
                href={PAPER_CITATION.arxivUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {PAPER_CITATION.arxivId}
              </a>{' '}
              ·{' '}
              <a
                href={PAPER_CITATION.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Paper PDF
              </a>
            </p>
          </div>

          <div className="rp-footer-actions">
            <button
              type="button"
              className="rp-btn rp-btn--primary"
              onClick={onPlayAnotherHand}
            >
              Play another hand ↑
            </button>
            <button
              type="button"
              className="rp-btn rp-btn--secondary"
              onClick={onExitToDesktop}
            >
              ← Desktop
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
