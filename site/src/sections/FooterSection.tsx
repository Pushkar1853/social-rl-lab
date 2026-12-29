const REPO_URL = 'https://github.com/Pushkar1853/social-rl-lab';
const EVAL_SCRIPT_URL =
  'https://github.com/Pushkar1853/social-rl-lab/blob/main/sprint0/baseline_eval.py';

export function FooterSection() {
  return (
    <footer className="site-footer" aria-label="Archive metadata and links">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-links">
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                Repository ↗
              </a>
              <a
                href="./data/baseline_generations.jsonl"
                className="footer-link"
                download
              >
                Baseline JSONL ↓
              </a>
              <a
                href={EVAL_SCRIPT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                sprint0/baseline_eval.py ↗
              </a>
            </div>
            <p className="footer-note">
              SOCIAL RL LAB · Open-weight post-training, AI safety evals,
              KL-regularized RL, offline RL vs DPO, multi-agent social RL, and
              automated red-teaming.
            </p>
          </div>

          <p className="footer-note">
            <strong>Methodology note:</strong> All 15 baseline records are
            ingested directly at build time from{' '}
            <code>sprint0/results/baseline_generations.jsonl</code> without
            modification. Because the source file stores numeric{' '}
            <code>token_logprobs</code> without token strings, the token
            inspector indexes bars strictly by completion token position.
          </p>
        </div>

        <div className="footer-rule" aria-hidden="true" />
      </div>
    </footer>
  );
}
