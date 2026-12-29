import type { InkMode } from '../landscape/solar';

export type DockWindowId = 'about' | 'launcher' | 'sprint-log' | 'upcoming-labs';

interface DockProps {
  ink: InkMode;
  openWindowIds: ReadonlySet<string>;
  onActivate: (id: DockWindowId) => void;
}

const REPO_URL = 'https://github.com/Pushkar1853/social-rl-lab';

export function Dock({ ink, openWindowIds, onActivate }: DockProps) {
  return (
    <nav
      className="os-dock"
      data-ink={ink}
      aria-label="Desktop dock"
    >
      <button
        type="button"
        className="os-dock__item"
        onClick={() => onActivate('about')}
        aria-label="About Social RL Lab"
        data-tooltip="About"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8.2" r="3.4" />
          <path d="M5.2 19.4c1.2-3.4 4-5.2 6.8-5.2s5.6 1.8 6.8 5.2" />
        </svg>
        {openWindowIds.has('about') && <span className="os-dock__dot" aria-hidden="true" />}
      </button>

      <button
        type="button"
        className="os-dock__item"
        onClick={() => onActivate('launcher')}
        aria-label="Worlds Launcher"
        data-tooltip="Worlds"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
        {openWindowIds.has('launcher') && <span className="os-dock__dot" aria-hidden="true" />}
      </button>

      <button
        type="button"
        className="os-dock__item"
        onClick={() => onActivate('sprint-log')}
        aria-label="Sprint Log"
        data-tooltip="Sprint Log"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Z" />
          <path d="M7.5 9h9M7.5 12.5h9M7.5 16h5.5" />
        </svg>
        {openWindowIds.has('sprint-log') && <span className="os-dock__dot" aria-hidden="true" />}
      </button>

      <button
        type="button"
        className="os-dock__item"
        onClick={() => onActivate('upcoming-labs')}
        aria-label="Special Worlds"
        data-tooltip="Special Worlds"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5v17M3.5 12h17M6.5 6.5c2.2 1.6 8.8 1.6 11 0M6.5 17.5c2.2-1.6 8.8-1.6 11 0" />
        </svg>
        {openWindowIds.has('upcoming-labs') && <span className="os-dock__dot" aria-hidden="true" />}
      </button>

      <span className="os-dock__divider" aria-hidden="true" />

      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="os-dock__item"
        aria-label="GitHub repository"
        data-tooltip="GitHub"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
        </svg>
      </a>
    </nav>
  );
}
