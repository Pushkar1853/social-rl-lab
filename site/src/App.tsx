import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { OceanCanvas } from './landscape/OceanCanvas';
import {
  evaluateSolarState,
  presetDefaultTime,
  resolveAdaptiveInk,
  type InkMode,
  type LandscapePreset,
} from './landscape/solar';
import { OceanDesktop } from './desktop/OceanDesktop';
import type { DockWindowId } from './desktop/Dock';
import type {
  ManagedWindowId,
  ManagedWindowState,
} from './desktop/WindowManager';
import {
  getWorldById,
  type WorldEntry,
  type WorldId,
} from './worlds/registry';
import { WorldPortal, type PortalPhase } from './worlds/WorldPortal';

const AgreementMachineWorld = lazy(() =>
  import('./worlds/AgreementMachineWorld').then((m) => ({
    default: m.AgreementMachineWorld,
  }))
);

const KlJudgesWorld = lazy(() =>
  import('./worlds/KlJudgesWorld').then((m) => ({
    default: m.KlJudgesWorld,
  }))
);

type LaunchableWorldId = 'agreement-machine' | 'kl-judges';

const MOTION_PREF_KEY = 'social-rl-lab:reduced-motion';

function readInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(MOTION_PREF_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // Ignore storage errors
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createInitialWindows(): ManagedWindowState[] {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const aboutWidth = Math.min(520, Math.max(320, vw - 48));
  // Centered near 42vw / 48vh on desktop
  const aboutX = Math.max(20, Math.round(vw * 0.42 - aboutWidth / 2));
  const aboutY = Math.max(52, Math.round(vh * 0.48 - 185));

  return [
    {
      id: 'about',
      open: true,
      minimized: false,
      zIndex: 10,
      geometry: { x: aboutX, y: aboutY, width: aboutWidth, maximized: false },
    },
  ];
}

function hasRecordHash(): boolean {
  return (
    typeof window !== 'undefined' &&
    /^#record=([a-z0-9-]+)$/i.test(window.location.hash)
  );
}

function resolveInitialWorld(): LaunchableWorldId | null {
  if (typeof window === 'undefined') return null;
  if (hasRecordHash()) return 'agreement-machine';
  const hash = window.location.hash;
  if (hash === '#world/agreement-machine') return 'agreement-machine';
  if (hash === '#world/kl-judges') return 'kl-judges';
  const params = new URLSearchParams(window.location.search);
  const w = params.get('world');
  if (w === 'agreement-machine') return 'agreement-machine';
  if (w === 'kl-judges') return 'kl-judges';
  return null;
}

export function App() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    readInitialReducedMotion
  );
  const [preset, setPreset] = useState<LandscapePreset>('clear');
  const [timeOfDay, setTimeOfDay] = useState<number>(13.0);

  const [activeWorld, setActiveWorld] = useState<LaunchableWorldId | null>(
    resolveInitialWorld
  );
  const [portalPhase, setPortalPhase] = useState<PortalPhase>('idle');
  const [portalWorldId, setPortalWorldId] =
    useState<LaunchableWorldId>('agreement-machine');
  const [portalRect, setPortalRect] = useState<DOMRect | null>(null);

  const [windows, setWindows] = useState<ManagedWindowState[]>(
    createInitialWindows
  );
  const [focusedWindowId, setFocusedWindowId] =
    useState<ManagedWindowId | null>('about');
  const nextZRef = useRef(12);
  const lastFocusedElRef = useRef<HTMLElement | null>(null);

  const solar = useMemo(
    () => evaluateSolarState(timeOfDay, preset),
    [timeOfDay, preset]
  );

  // Hysteretic adaptive ink per chrome region
  const [inks, setInks] = useState<{
    top: InkMode;
    side: InkMode;
    bottom: InkMode;
  }>({ top: 'dark', side: 'dark', bottom: 'dark' });

  useEffect(() => {
    setInks((prev) => ({
      top: resolveAdaptiveInk(solar.topLuminance, prev.top),
      side: resolveAdaptiveInk(solar.sideLuminance, prev.side),
      bottom: resolveAdaptiveInk(solar.bottomLuminance, prev.bottom),
    }));
  }, [solar.topLuminance, solar.sideLuminance, solar.bottomLuminance]);

  // Lock document scrolling while on the OS Desktop Hub, enable full scroll inside live worlds
  useEffect(() => {
    const inWorld = activeWorld !== null;
    const inAgreement = activeWorld === 'agreement-machine';
    const inKlJudges = activeWorld === 'kl-judges';
    document.documentElement.classList.toggle('os-desktop-mode', !inWorld);
    document.body.classList.toggle('os-desktop-mode', !inWorld);
    document.documentElement.classList.toggle(
      'agreement-world-mode',
      inAgreement
    );
    document.body.classList.toggle('agreement-world-mode', inAgreement);
    document.documentElement.classList.toggle('kl-judges-world-mode', inKlJudges);
    document.body.classList.toggle('kl-judges-world-mode', inKlJudges);
    return () => {
      document.documentElement.classList.remove(
        'os-desktop-mode',
        'agreement-world-mode',
        'kl-judges-world-mode'
      );
      document.body.classList.remove(
        'os-desktop-mode',
        'agreement-world-mode',
        'kl-judges-world-mode'
      );
    };
  }, [activeWorld]);

  // Browser back/forward navigation between Desktop Hub and live worlds
  useEffect(() => {
    const onPopState = () => {
      setActiveWorld(resolveInitialWorld());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleToggleMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(MOTION_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback((nextPreset: LandscapePreset) => {
    setPreset(nextPreset);
    setTimeOfDay(presetDefaultTime(nextPreset));
  }, []);

  const openOrFocusWindow = useCallback((id: ManagedWindowId) => {
    const z = ++nextZRef.current;
    setFocusedWindowId(id);
    setWindows((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (existing) {
        return prev.map((w) =>
          w.id === id
            ? { ...w, open: true, minimized: false, zIndex: z }
            : w
        );
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const railReserve = 256;
      const width =
        id === 'upcoming-labs'
          ? Math.min(
              680,
              vw >= 768 ? Math.max(320, vw - railReserve - 24) : vw - 40
            )
          : id === 'launcher'
          ? Math.min(620, vw - 40)
          : id === 'about'
          ? Math.min(520, vw - 40)
          : Math.min(560, vw - 40);
      const offset = (prev.filter((w) => w.open).length % 4) * 26;
      const rawX = Math.max(24, Math.round(vw * 0.42 - width / 2 + offset));
      const x =
        id === 'upcoming-labs' && vw >= 768
          ? Math.max(24, Math.min(rawX, vw - railReserve - width))
          : rawX;
      const y =
        id === 'upcoming-labs'
          ? Math.max(44, Math.round(vh * 0.055))
          : Math.max(46, Math.round(vh * 0.08 + offset));
      return [
        ...prev,
        {
          id,
          open: true,
          minimized: false,
          zIndex: z,
          geometry: { x, y, width, maximized: false },
        },
      ];
    });
  }, []);

  const handleDockActivate = useCallback(
    (id: DockWindowId) => {
      openOrFocusWindow(id);
    },
    [openOrFocusWindow]
  );

  const handleFocusWindow = useCallback((id: ManagedWindowId) => {
    const z = ++nextZRef.current;
    setFocusedWindowId(id);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: z } : w))
    );
  }, []);

  const handleCloseWindow = useCallback((id: ManagedWindowId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, open: false } : w))
    );
    setFocusedWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const handleMinimizeWindow = useCallback((id: ManagedWindowId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
    );
    setFocusedWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const handleToggleMaximizeWindow = useCallback((id: ManagedWindowId) => {
    const z = ++nextZRef.current;
    setFocusedWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? {
              ...w,
              zIndex: z,
              geometry: { ...w.geometry, maximized: !w.geometry.maximized },
            }
          : w
      )
    );
  }, []);

  const handleMoveWindow = useCallback(
    (id: ManagedWindowId, x: number, y: number) => {
      setWindows((prev) =>
        prev.map((w) =>
          w.id === id ? { ...w, geometry: { ...w.geometry, x, y } } : w
        )
      );
    },
    []
  );

  // Enter a live world via cinematic portal, or open preview window for upcoming worlds
  const enterWorld = useCallback(
    (worldId: LaunchableWorldId, origin?: DOMRect) => {
      if (portalPhase !== 'idle' || activeWorld === worldId) return;
      lastFocusedElRef.current = document.activeElement as HTMLElement | null;
      setPortalWorldId(worldId);
      setPortalRect(origin ?? null);
      setPortalPhase('entering');

      const durationMs = reducedMotion ? 240 : 750;
      window.setTimeout(() => {
        setActiveWorld(worldId);
        if (worldId === 'agreement-machine') {
          if (!hasRecordHash()) {
            window.history.pushState(
              { world: 'agreement-machine' },
              '',
              '#world/agreement-machine'
            );
          }
        } else {
          window.history.pushState(
            { world: 'kl-judges' },
            '',
            '?world=kl-judges'
          );
        }
        window.setTimeout(() => {
          setPortalPhase('idle');
        }, 120);
      }, durationMs);
    },
    [portalPhase, activeWorld, reducedMotion]
  );

  const exitWorldToDesktop = useCallback(() => {
    if (portalPhase !== 'idle' || activeWorld === null) return;
    setPortalWorldId(activeWorld);
    setPortalPhase('exiting');

    const durationMs = reducedMotion ? 220 : 520;
    window.setTimeout(() => {
      setActiveWorld(null);
      window.scrollTo(0, 0);
      if (window.location.hash || window.location.search) {
        window.history.pushState(null, '', window.location.pathname);
      }
      setPortalPhase('idle');
      window.setTimeout(() => {
        lastFocusedElRef.current?.focus();
      }, 60);
    }, durationMs);
  }, [portalPhase, activeWorld, reducedMotion]);

  const handleActivateWorld = useCallback(
    (world: WorldEntry, rect?: DOMRect) => {
      if (world.id === 'agreement-machine' || world.id === 'kl-judges') {
        enterWorld(world.id, rect);
      } else if (world.id === 'upcoming-labs') {
        openOrFocusWindow('upcoming-labs');
      } else {
        openOrFocusWindow(`preview:${world.id}`);
      }
    },
    [enterWorld, openOrFocusWindow]
  );

  const handleOpenWorldById = useCallback(
    (id: WorldId) => {
      handleActivateWorld(getWorldById(id));
    },
    [handleActivateWorld]
  );

  const isDesktopVisible = activeWorld === null;

  return (
    <>
      {/* Persistent luminous GLSL Ocean & Sky backdrop — pauses RAF automatically when inside World 1 */}
      <OceanCanvas
        solar={solar}
        paused={!isDesktopVisible}
        reducedMotion={reducedMotion}
        zooming={portalPhase === 'entering'}
      />

      {/* OS Desktop Hub */}
      <OceanDesktop
        visible={isDesktopVisible}
        fadingOut={portalPhase === 'entering'}
        timeOfDay={timeOfDay}
        preset={preset}
        topInk={inks.top}
        sideInk={inks.side}
        bottomInk={inks.bottom}
        reducedMotion={reducedMotion}
        windows={windows}
        focusedWindowId={focusedWindowId}
        onTimeChange={setTimeOfDay}
        onSelectPreset={handleSelectPreset}
        onToggleMotion={handleToggleMotion}
        onDockActivate={handleDockActivate}
        onFocusWindow={handleFocusWindow}
        onCloseWindow={handleCloseWindow}
        onMinimizeWindow={handleMinimizeWindow}
        onToggleMaximizeWindow={handleToggleMaximizeWindow}
        onMoveWindow={handleMoveWindow}
        onActivateWorld={handleActivateWorld}
        onOpenWorldById={handleOpenWorldById}
      />

      {/* Cinematic card-to-fullscreen World Portal */}
      <WorldPortal
        phase={portalPhase}
        worldId={portalWorldId}
        originRect={portalRect}
        reducedMotion={reducedMotion}
      />

      {/* World 1: The Agreement Machine (lazy-loaded & cleanly unmounted on exit) */}
      {activeWorld === 'agreement-machine' && (
        <Suspense
          fallback={
            <div className="world-loading-screen">
              <span>Opening World 01 · The Agreement Machine…</span>
            </div>
          }
        >
          <AgreementMachineWorld
            reducedMotion={reducedMotion}
            onExitToDesktop={exitWorldToDesktop}
          />
        </Suspense>
      )}

      {/* World 2: KL & Judges (lazy-loaded & cleanly unmounted on exit) */}
      {activeWorld === 'kl-judges' && (
        <Suspense
          fallback={
            <div className="world-loading-screen">
              <span>Opening World 02 · KL &amp; Judges…</span>
            </div>
          }
        >
          <KlJudgesWorld
            reducedMotion={reducedMotion}
            onExitToDesktop={exitWorldToDesktop}
          />
        </Suspense>
      )}
    </>
  );
}
