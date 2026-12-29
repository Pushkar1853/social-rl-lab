export type AgreementChapter =
  | 'opening'
  | 'reflex'
  | 'baseline'
  | 'archive'
  | 'roadmap'
  | 'finale';

interface TopBarProps {
  activeChapter: AgreementChapter;
}

export function TopBar({ activeChapter }: TopBarProps) {
  const isExperiment =
    activeChapter === 'reflex' || activeChapter === 'baseline';

  return (
    <header className="topbar" data-chapter={activeChapter}>
      <div className="container topbar__inner">
        <a
          href="#top"
          className="topbar__brand"
          aria-label="SOCIAL RL LAB — Back to top"
          aria-current={activeChapter === 'opening' ? 'location' : undefined}
        >
          <span className="topbar__mark" aria-hidden="true" />
          <span>SOCIAL RL LAB</span>
        </a>

        <nav className="topbar__nav" aria-label="Primary navigation">
          <a
            href="#experiment"
            className="topbar__link"
            aria-current={isExperiment ? 'location' : undefined}
          >
            Experiment
          </a>
          <a
            href="#records"
            className="topbar__link"
            aria-current={activeChapter === 'archive' ? 'location' : undefined}
          >
            Records
          </a>
          <a
            href="#roadmap"
            className="topbar__link"
            aria-current={activeChapter === 'roadmap' ? 'location' : undefined}
          >
            Roadmap
          </a>
        </nav>
      </div>
    </header>
  );
}
