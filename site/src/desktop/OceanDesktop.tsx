import { useMemo } from 'react';
import type { InkMode, LandscapePreset } from '../landscape/solar';
import { WORLD_REGISTRY, type WorldEntry, type WorldId } from '../worlds/registry';
import { MenuBar } from './MenuBar';
import { Dock, type DockWindowId } from './Dock';
import { SolarSlider } from './SolarSlider';
import { WorldStack } from './WorldStack';
import {
  WindowManager,
  type ManagedWindowId,
  type ManagedWindowState,
} from './WindowManager';

interface OceanDesktopProps {
  visible: boolean;
  fadingOut: boolean;
  timeOfDay: number;
  preset: LandscapePreset;
  topInk: InkMode;
  sideInk: InkMode;
  bottomInk: InkMode;
  reducedMotion: boolean;
  windows: ReadonlyArray<ManagedWindowState>;
  focusedWindowId: ManagedWindowId | null;
  onTimeChange: (hours: number) => void;
  onSelectPreset: (preset: LandscapePreset) => void;
  onToggleMotion: () => void;
  onDockActivate: (id: DockWindowId) => void;
  onFocusWindow: (id: ManagedWindowId) => void;
  onCloseWindow: (id: ManagedWindowId) => void;
  onMinimizeWindow: (id: ManagedWindowId) => void;
  onToggleMaximizeWindow: (id: ManagedWindowId) => void;
  onMoveWindow: (id: ManagedWindowId, x: number, y: number) => void;
  onActivateWorld: (world: WorldEntry, cardRect?: DOMRect) => void;
  onOpenWorldById: (id: WorldId) => void;
}

export function OceanDesktop({
  visible,
  fadingOut,
  timeOfDay,
  preset,
  topInk,
  sideInk,
  bottomInk,
  reducedMotion,
  windows,
  focusedWindowId,
  onTimeChange,
  onSelectPreset,
  onToggleMotion,
  onDockActivate,
  onFocusWindow,
  onCloseWindow,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  onMoveWindow,
  onActivateWorld,
  onOpenWorldById,
}: OceanDesktopProps) {
  const openIds = useMemo(() => {
    const set = new Set<string>();
    for (const w of windows) {
      if (w.open) set.add(w.id);
    }
    return set;
  }, [windows]);

  return (
    <div
      className={`os-desktop${!visible ? ' os-desktop--hidden' : ''}${
        fadingOut ? ' os-desktop--fading' : ''
      }`}
      aria-hidden={!visible}
    >
      <MenuBar
        ink={topInk}
        preset={preset}
        reducedMotion={reducedMotion}
        onSelectPreset={onSelectPreset}
        onToggleMotion={onToggleMotion}
        onOpenWorld={onOpenWorldById}
        onOpenAbout={() => onDockActivate('about')}
      />

      {/* Desktop workspace: Draggable windows + Right-edge Research World Stacks */}
      <div className="os-workspace">
        <WindowManager
          windows={windows}
          focusedId={focusedWindowId}
          onFocus={onFocusWindow}
          onClose={onCloseWindow}
          onMinimize={onMinimizeWindow}
          onToggleMaximize={onToggleMaximizeWindow}
          onMove={onMoveWindow}
          onLaunchWorld1={() => onActivateWorld(WORLD_REGISTRY[0])}
          onOpenWorld={onOpenWorldById}
        />

        <aside
          className="os-stacks-rail"
          aria-label="Research worlds"
          data-ink={sideInk}
        >
          {WORLD_REGISTRY.map((world, idx) => (
            <WorldStack
              key={world.id}
              world={world}
              ink={sideInk}
              reducedMotion={reducedMotion}
              staggerIndex={idx}
              onActivate={(w, rect) => onActivateWorld(w, rect)}
            />
          ))}
        </aside>
      </div>

      <Dock
        ink={bottomInk}
        openWindowIds={openIds}
        onActivate={onDockActivate}
      />

      <SolarSlider
        timeOfDay={timeOfDay}
        ink={bottomInk}
        onChange={onTimeChange}
      />
    </div>
  );
}
