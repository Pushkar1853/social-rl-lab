import { useEffect, useState } from 'react';

const REPO_URL = 'https://github.com/Pushkar1853/social-rl-lab';

export function Masthead() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > window.innerHeight * 0.72);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={solid ? 'masthead masthead--solid' : 'masthead'}>
      <div className="container masthead__inner">
        <a
          href="#top"
          className="masthead__brand"
          aria-label="SOCIAL RL LAB — Back to top"
        >
          <span className="masthead__brand-dot" aria-hidden="true" />
          <span className="masthead__brand-text">SOCIAL RL LAB</span>
        </a>

        <nav className="masthead__nav" aria-label="Primary navigation">
          <a href="#baseline" className="masthead__link">
            BASELINE
          </a>
          <a href="#explorer" className="masthead__link">
            EXPLORER
          </a>
          <a href="#sprints" className="masthead__link">
            SPRINTS
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="masthead__link"
          >
            SOURCE ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
