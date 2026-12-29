import type { StampChapterMode } from '../scene/AgreementStampScene';

interface TopBarProps {
  activeChapter: StampChapterMode;
}

function topbarClass(mode: StampChapterMode): string {
  switch (mode) {
    case 'reflex':
      return 'topbar topbar--pink';
    case 'baseline':
      return 'topbar topbar--paper';
    case 'archive':
      return 'topbar topbar--blue';
    case 'roadmap':
      return 'topbar topbar--mint';
    default:
      return 'topbar';
  }
}

export function TopBar({ activeChapter }: TopBarProps) {
  return (
    <header className={topbarClass(activeChapter)}>
      <div className="container topbar__inner">
        <a
          href="#top"
          className="topbar__brand"
          aria-label="SOCIAL RL LAB — Back to top"
        >
          <span className="topbar__mark" aria-hidden="true" />
          <span>SOCIAL RL LAB</span>
        </a>

        <nav className="topbar__nav" aria-label="Primary navigation">
          <a href="#experiment" className="topbar__link">
            Experiment
          </a>
          <a href="#records" className="topbar__link">
            Records
          </a>
          <a href="#roadmap" className="topbar__link">
            Roadmap
          </a>
        </nav>
      </div>
    </header>
  );
}
