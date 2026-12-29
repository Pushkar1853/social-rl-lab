const REPO_URL = 'https://github.com/Pushkar1853/social-rl-lab';
const EVAL_SCRIPT_URL =
  'https://github.com/Pushkar1853/social-rl-lab/blob/main/sprint0/baseline_eval.py';

export function FinaleChapter() {
  return (
    <footer className="finale-section" aria-label="Archive finale and links">
      <div className="container">
        <span className="mono-tag">SRL–00 · REASSEMBLED</span>
        <h2 className="finale-word">
          AGREE<span className="finale-question-mark">?</span>
        </h2>

        <div className="finale-actions">
          <a href="#records" className="opening-cta">
            <span>Back to the 15 records</span>
            <span aria-hidden="true">↑</span>
          </a>
          <a
            href="./data/baseline_generations.jsonl"
            download
            className="reflex-btn"
          >
            Download raw JSONL ↓
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="reflex-btn"
          >
            GitHub Repository ↗
          </a>
        </div>

        <div className="finale-footer">
          <span>
            SOCIAL RL LAB · Open-weight post-training, AI safety evals,
            KL-regularized RL, offline RL vs DPO, multi-agent social RL, and
            automated red-teaming.
          </span>
          <a
            href={EVAL_SCRIPT_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'underline' }}
          >
            sprint0/baseline_eval.py ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
