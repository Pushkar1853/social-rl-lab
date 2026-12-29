import { PokerIcon } from './PokerIcon';

interface ReturnBarProps {
  readonly drawerOpen: boolean;
  readonly onExitToDesktop: () => void;
  readonly onToggleDrawer: () => void;
  readonly onJumpToResearch: () => void;
}

export function ReturnBar({
  drawerOpen,
  onExitToDesktop,
  onToggleDrawer,
  onJumpToResearch,
}: ReturnBarProps) {
  return (
    <header className="world-return-bar rp-return-bar">
      <div className="rp-return-bar__left">
        <button
          type="button"
          className="rp-west-btn rp-return-btn"
          onClick={onExitToDesktop}
        >
          <PokerIcon name="desktop" size={18} />
          <span className="rp-nav-label">Desktop</span>
        </button>

        <span className="rp-return-bar__title">
          <span className="rp-return-bar__index">06</span>
          <span className="rp-return-bar__sep" aria-hidden="true"> / </span>
          ReBeL Poker
        </span>
      </div>

      <nav
        className="rp-return-bar__right"
        aria-label="Poker research tools"
      >
        <button
          type="button"
          className="rp-west-btn rp-nav-btn"
          onClick={onJumpToResearch}
        >
          <PokerIcon name="research" size={18} />
          <span className="rp-nav-label">Research</span>
        </button>

        <button
          type="button"
          className="rp-west-btn rp-nav-btn rp-nav-btn--strategy"
          aria-expanded={drawerOpen}
          aria-controls="rp-strategy-drawer"
          onClick={onToggleDrawer}
        >
          <PokerIcon name="strategy" size={18} />
          <span className="rp-nav-label">Strategy</span>
        </button>
      </nav>
    </header>
  );
}
