import { BRIDGE_DIVERGENCE_ROWS, BRIDGE_POINTS } from './data/narrative';
import { PAPER_LINKS } from './data/paperResults';

export function SwarmNarrative() {
  return (
    <section
      id="s3-bridge"
      className="s3-section s3-bridge"
      aria-labelledby="s3-bridge-heading"
    >
      <div className="s3-container">
        <div className="s3-section__header">
          <div className="s3-section__eyebrow">FROM FLOCK TO LANGUAGE SWARMS</div>
          <div className="s3-badge s3-badge--paper">
            Mechanism Distinction · arXiv:2611.08615
          </div>
        </div>

        <h2 id="s3-bridge-heading" className="s3-section__title">
          A heading fits in one call. What if each agent holds a different piece
          of the answer?
        </h2>

        <p className="s3-prose">
          The sky above demonstrates how a single local heading can travel
          farther than any one participant can see, and how a turn can spread
          without everyone receiving the message. The{' '}
          <a
            href={PAPER_LINKS.arxiv}
            target="_blank"
            rel="noreferrer"
            className="s3-link"
          >
            s³ paper (arXiv:2611.08615)
          </a>{' '}
          studies a harder regime: language agents trained with cooperative
          rewards and asynchronous message tools, where each teammate begins
          with private information and must coordinate without a prescribed
          protocol.
        </p>

        <hr className="s3-rule" />

        <div className="s3-bridge-grid">
          {BRIDGE_POINTS.map((item) => (
            <article key={item.code} className="s3-bridge-card">
              <div className="s3-bridge-card__meta">
                <span className="s3-mono">{item.code}</span>
                <span>{item.label}</span>
              </div>
              <h3 className="s3-bridge-card__title">{item.title}</h3>
              <p className="s3-prose s3-prose--compact">{item.body}</p>
            </article>
          ))}
        </div>

        <div className="s3-bridge-divergence">
          <span className="s3-badge s3-badge--paper">
            Reported Zero-Shot Divergence (Trained at N = 4)
          </span>
          <table className="s3-mini-table">
            <thead>
              <tr>
                <th>Task</th>
                <th className="s3-num">Reported s³ solve rate</th>
              </tr>
            </thead>
            <tbody>
              {BRIDGE_DIVERGENCE_ROWS.map((row) => (
                <tr key={row.task}>
                  <td>{row.task}</td>
                  <td className="s3-num">{row.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
