import { DesktopWindow, type WindowGeometry } from './DesktopWindow';
import { AboutWindow } from './windows/AboutWindow';
import { SprintLog } from './windows/SprintLog';
import { WorldPreview } from './windows/WorldPreview';
import { FutureLabs } from './windows/FutureLabs';
import { getWorldById, type WorldId } from '../worlds/registry';

export type ManagedWindowId =
  | 'about'
  | 'launcher'
  | 'sprint-log'
  | 'upcoming-labs'
  | `preview:${WorldId}`;

export interface ManagedWindowState {
  readonly id: ManagedWindowId;
  readonly open: boolean;
  readonly minimized: boolean;
  readonly zIndex: number;
  readonly geometry: WindowGeometry;
}

interface WindowManagerProps {
  windows: ReadonlyArray<ManagedWindowState>;
  focusedId: ManagedWindowId | null;
  onFocus: (id: ManagedWindowId) => void;
  onClose: (id: ManagedWindowId) => void;
  onMinimize: (id: ManagedWindowId) => void;
  onToggleMaximize: (id: ManagedWindowId) => void;
  onMove: (id: ManagedWindowId, x: number, y: number) => void;
  onLaunchWorld1: () => void;
  onOpenWorld: (id: WorldId) => void;
}

function getWindowMeta(id: ManagedWindowId): { title: string; subtitle?: string } {
  if (id === 'about') {
    return { title: 'About', subtitle: 'Social RL Lab' };
  }
  if (id === 'launcher') {
    return { title: 'Worlds Launcher', subtitle: '6 Research Worlds' };
  }
  if (id === 'sprint-log') {
    return { title: 'Sprint Log', subtitle: 'Sprint 0–4' };
  }
  if (id === 'upcoming-labs') {
    return { title: 'Special Worlds', subtitle: 'Upcoming' };
  }
  const worldId = id.replace('preview:', '') as WorldId;
  const entry = getWorldById(worldId);
  return { title: entry.label, subtitle: entry.status };
}

export function WindowManager({
  windows,
  focusedId,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onLaunchWorld1,
  onOpenWorld,
}: WindowManagerProps) {
  return (
    <div className="os-windows-layer">
      {windows
        .filter((w) => w.open && !w.minimized)
        .map((win) => {
          const meta = getWindowMeta(win.id);
          return (
            <DesktopWindow
              key={win.id}
              id={win.id}
              title={meta.title}
              subtitle={meta.subtitle}
              zIndex={win.zIndex}
              geometry={win.geometry}
              focused={focusedId === win.id}
              onFocus={() => onFocus(win.id)}
              onClose={() => onClose(win.id)}
              onMinimize={() => onMinimize(win.id)}
              onToggleMaximize={() => onToggleMaximize(win.id)}
              onMove={(x, y) => onMove(win.id, x, y)}
            >
              {win.id === 'about' && (
                <AboutWindow onLaunchAgreementMachine={onLaunchWorld1} />
              )}
              {win.id === 'sprint-log' && (
                <SprintLog onOpenWorld={onOpenWorld} />
              )}
              {win.id === 'launcher' && (
                <FutureLabs mode="launcher" onOpenWorld={onOpenWorld} />
              )}
              {win.id === 'upcoming-labs' && (
                <FutureLabs mode="upcoming" onOpenWorld={onOpenWorld} />
              )}
              {win.id.startsWith('preview:') && (
                <WorldPreview
                  world={getWorldById(win.id.replace('preview:', '') as WorldId)}
                  onLaunchWorld={
                    win.id === 'preview:agreement-machine'
                      ? onLaunchWorld1
                      : win.id === 'preview:kl-judges'
                      ? () => onOpenWorld('kl-judges')
                      : undefined
                  }
                />
              )}
            </DesktopWindow>
          );
        })}
    </div>
  );
}
