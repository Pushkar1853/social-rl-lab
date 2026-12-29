import type { TableMode } from '../scene/table';

interface ReturnBarProps {
  readonly drawerOpen: boolean;
  readonly tableMode: TableMode;
  readonly onTableModeChange: (mode: TableMode) => void;
  readonly onExitToDesktop: () => void;
  readonly onToggleDrawer: () => void;
  readonly onJumpToResearch: () => void;
}

export function ReturnBar({
  drawerOpen,
  tableMode,
  onTableModeChange,
  onExitToDesktop,
  onToggleDrawer,
  onJumpToResearch,
}: ReturnBarProps) {
  return (
    <header className="world-return-bar rp-return-bar">
      <div className="rp-return-bar__left">
        <button
          type="button"
          className="world-return-btn rp-return-btn"
          onClick={onExitToDesktop}
        >
          <span aria-hidden="true">←</span>
          <span>Desktop</span>
        </button>
        <span className="rp-return-bar__title">06 / ReBeL Poker</span>
      </div>

      <div className="rp-return-bar__right">
        <div
          className="rp-mode-toggle"
          role="group"
          aria-label="Table environment"
        >
          <button
            type="button"
            className={`rp-mode-toggle__btn${
              tableMode === 'saloon' ? ' is-active' : ''
            }`}
            aria-pressed={tableMode === 'saloon'}
            onClick={() => onTableModeChange('saloon')}
          >
            Saloon
          </button>
          <button
            type="button"
            className={`rp-mode-toggle__btn${
              tableMode === 'camp' ? ' is-active' : ''
            }`}
            aria-pressed={tableMode === 'camp'}
            onClick={() => onTableModeChange('camp')}
          >
            Camp Table
          </button>
        </div>

        <button
          type="button"
          className="rp-nav-btn"
          onClick={onJumpToResearch}
        >
          Research
        </button>
        <button
          type="button"
          className={`rp-nav-btn rp-nav-btn--strategy${
            drawerOpen ? ' is-active' : ''
          }`}
          aria-expanded={drawerOpen}
          aria-controls="rp-strategy-drawer"
          onClick={onToggleDrawer}
        >
          <span>Strategy</span>
          <span className="rp-nav-btn__icon" aria-hidden="true">
            ▤
          </span>
        </button>
      </div>
    </header>
  );
}
