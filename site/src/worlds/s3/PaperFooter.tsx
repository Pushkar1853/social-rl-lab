import { useState } from 'react';
import { CITATION, PAPER_LINKS } from './data/paperResults';

interface PaperFooterProps {
  onExitToDesktop: () => void;
  onBackToSwarm: () => void;
}

const BIBTEX = `@article{jha2026s3,
  title   = {s3: Simple Scaling of Swarms via Cooperative Multi-Agent RL},
  author  = {Kunal Jha and Gon\\c{c}alo Faria and Shuyue Stella Li and Scott Geng and others},
  year    = {2026},
  journal = {arXiv preprint arXiv:2611.08615},
  url     = {https://arxiv.org/abs/2611.08615}
}`;

export function PaperFooter({
  onExitToDesktop,
  onBackToSwarm,
}: PaperFooterProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(BIBTEX);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <footer id="s3-citation" className="s3-footer">
      <div className="s3-container">
        <div className="s3-footer__label">CITATION</div>
        <p className="s3-footer__citation">{CITATION}</p>

        <div className="s3-footer__links">
          <a
            href={PAPER_LINKS.project}
            target="_blank"
            rel="noreferrer"
            className="s3-link"
          >
            Project Page · scalingswarms.com ↗
          </a>
          <a
            href={PAPER_LINKS.arxiv}
            target="_blank"
            rel="noreferrer"
            className="s3-link"
          >
            Paper · arXiv:2611.08615 ↗
          </a>
          <button
            type="button"
            className="s3-btn s3-btn--xs"
            onClick={handleCopyBibtex}
          >
            {copied ? 'BibTeX Copied' : 'Copy BibTeX'}
          </button>
        </div>

        <hr className="s3-rule" />

        <div className="s3-footer__nav">
          <button
            type="button"
            className="s3-btn"
            onClick={onExitToDesktop}
          >
            ← Desktop
          </button>
          <button
            type="button"
            className="s3-btn s3-btn--primary"
            onClick={onBackToSwarm}
          >
            ↑ Return to flock
          </button>
        </div>
      </div>
    </footer>
  );
}
