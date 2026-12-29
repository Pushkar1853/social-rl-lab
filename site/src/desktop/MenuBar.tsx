import { useEffect, useRef, useState } from 'react';
import type { InkMode, LandscapePreset } from '../landscape/solar';
import { WORLD_REGISTRY, type WorldId } from '../worlds/registry';

interface MenuBarProps {
  ink: InkMode;
  preset: LandscapePreset;
  reducedMotion: boolean;
  onSelectPreset: (preset: LandscapePreset) => void;
  onToggleMotion: () => void;
  onOpenWorld: (id: WorldId, rect?: DOMRect) => void;
  onOpenAbout: () => void;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function MenuBar({
  ink,
  preset,
  reducedMotion,
  onSelectPreset,
  onToggleMotion,
  onOpenWorld,
  onOpenAbout,
}: MenuBarProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [openMenu, setOpenMenu] = useState<'worlds' | 'view' | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onDocDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const greeting = getGreeting(now.getHours());
  const dateStr = now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <header
      ref={barRef}
      className="os-menubar"
      data-ink={ink}
      role="banner"
    >
      <div className="os-menubar__left">
        <button
          type="button"
          className="os-menubar__brand"
          onClick={onOpenAbout}
        >
          Social RL Lab
        </button>

        {/* Worlds dropdown */}
        <div className="os-menu-wrap">
          <button
            type="button"
            className={`os-menubar__item${openMenu === 'worlds' ? ' os-menubar__item--open' : ''}`}
            aria-expanded={openMenu === 'worlds'}
            aria-haspopup="menu"
            onClick={() =>
              setOpenMenu((prev) => (prev === 'worlds' ? null : 'worlds'))
            }
          >
            Worlds
          </button>
          {openMenu === 'worlds' && (
            <div className="os-dropdown" role="menu">
              {WORLD_REGISTRY.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="menuitem"
                  className="os-dropdown__item"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenWorld(w.id);
                  }}
                >
                  <span>{w.label}</span>
                  <span
                    className={`os-dropdown__tag${
                      w.status === 'LIVE'
                        ? ' os-dropdown__tag--live'
                        : w.status === 'Preview'
                        ? ' os-dropdown__tag--preview'
                        : ''
                    }`}
                  >
                    {w.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* View -> Landscape dropdown */}
        <div className="os-menu-wrap os-menubar__desktop-only">
          <button
            type="button"
            className={`os-menubar__item${openMenu === 'view' ? ' os-menubar__item--open' : ''}`}
            aria-expanded={openMenu === 'view'}
            aria-haspopup="menu"
            onClick={() =>
              setOpenMenu((prev) => (prev === 'view' ? null : 'view'))
            }
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="os-dropdown" role="menu">
              <div className="os-dropdown__section">Landscape · Ocean Waves</div>
              {(
                [
                  { id: 'clear', label: 'Clear (13:00)' },
                  { id: 'golden', label: 'Golden (18:30)' },
                  { id: 'mist', label: 'Mist (06:24)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={preset === item.id}
                  className="os-dropdown__item"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectPreset(item.id);
                  }}
                >
                  <span>{item.label}</span>
                  {preset === item.id && <span aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="os-menubar__sep os-menubar__desktop-only" aria-hidden="true">
          |
        </span>
        <span className="os-menubar__greeting os-menubar__desktop-only">
          {greeting}
        </span>
      </div>

      <div className="os-menubar__right">
        <button
          type="button"
          className="os-menubar__motion"
          onClick={onToggleMotion}
          aria-pressed={reducedMotion}
          title={
            reducedMotion
              ? 'Motion paused (click to enable)'
              : 'Live motion active (click to reduce motion)'
          }
        >
          {reducedMotion ? 'Motion: Off' : 'Motion: Live'}
        </button>
        <span className="os-menubar__date os-menubar__desktop-only">
          {dateStr}
        </span>
        <time className="os-menubar__clock">{timeStr}</time>
      </div>
    </header>
  );
}
