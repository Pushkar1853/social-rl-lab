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

const S3SwarmsWorld = lazy(() =>
  import('./worlds/S3SwarmsWorld').then((m) => ({
    default: m.S3SwarmsWorld,
  }))
);

type LiveWorldId = 'agreement-machine' | 's3-swarms';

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

function resolveWorldFromLocation(): LiveWorldId | null {
  if (typeof window === 'undefined') return null;

  const url = new URL(window.location.href);

  if (hasRecordHash()) return 'agreement-machine';

  const hashWorld = /^#world[=/]([a-z0-9-]+)$/i.exec(url.hash)?.[1];
  const id = hashWorld ?? url.searchParams.get('world');

  return id === 's3-swarms' || id === 'agreement-machine' ? id : null;
}

function isWorldRouteHash(hash: string): boolean {
  return hash === '' || /^#(?:world[=/]|record=)/i.test(hash);
}

export function App() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    readInitialReducedMotion
  );
  const [preset, setPreset] = useState<LandscapePreset>('clear');
  const [timeOfDay, setTimeOfDay] = useState<number>(13.0);

  const [activeWorld, setActiveWorld] = useState<LiveWorldId | null>(
    resolveWorldFromLocation
  );
  const [portalWorld, setPortalWorld] = useState<LiveWorldId>(
    () => resolveWorldFromLocation() ?? 'agreement-machine'
  );
  const [portalPhase, setPortalPhase] = useState<PortalPhase>('idle');
  const [portalRect, setPortalRect] = useState<DOMRect | null>(null);

  const [windows, setWindows] = useState<ManagedWindowState[]>(
    createInitialWindows
  );
  const [focusedWindowId, setFocusedWindowId] =
    useState<ManagedWindowId | null>('about');
  const nextZRef = useRef(12);
  const lastFocusedElRef = useRef<HTMLElement | null>(null);
  const transitionTimersRef = useRef<number[]>([]);

  const clearTransitionTimers = useCallback(() => {
    for (const id of transitionTimersRef.current) {
      window.clearTimeout(id);
    }
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTransitionTimers();
    };
  }, [clearTransitionTimers]);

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

  // Lock document scrolling while on the OS Desktop Hub, enable full scroll inside Worlds
  useEffect(() => {
    const inWorld = activeWorld !== null;
    document.documentElement.classList.toggle('os-desktop-mode', !inWorld);
    document.body.classList.toggle('os-desktop-mode', !inWorld);
    return () => {
      document.documentElement.classList.remove('os-desktop-mode');
      document.body.classList.remove('os-desktop-mode');
    };
  }, [activeWorld]);

  // Browser back/forward & route-level hash navigation
  useEffect(() => {
    const syncFromLocation = (event?: Event) => {
      if (
        event?.type === 'hashchange' &&
        !isWorldRouteHash(window.location.hash)
      ) {
        return;
      }
      clearTransitionTimers();
      setPortalPhase('idle');
      const next = resolveWorldFromLocation();
      setActiveWorld(next);
      if (next) {
        setPortalWorld(next);
      }
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [clearTransitionTimers]);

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

  const enterWorld = useCallback(
    (id: LiveWorldId, origin?: DOMRect) => {
      if (portalPhase !== 'idle' || activeWorld === id) return;
      clearTransitionTimers();
      lastFocusedElRef.current = document.activeElement as HTMLElement | null;
      setPortalWorld(id);
      setPortalRect(origin ?? null);
      setPortalPhase('entering');

      const durationMs = reducedMotion ? 240 : 750;
      const enterTimer = window.setTimeout(() => {
        setActiveWorld(id);
        const canonicalHash =
          id === 's3-swarms'
            ? '#world=s3-swarms'
            : '#world/agreement-machine';
        if (!(id === 'agreement-machine' && hasRecordHash())) {
          const url = new URL(window.location.href);
          url.searchParams.delete('world');
          url.hash = canonicalHash;
          window.history.pushState(
            { world: id },
            '',
            url.pathname + url.search + url.hash
          );
        }
        const releaseTimer = window.setTimeout(() => {
          setPortalPhase('idle');
        }, 120);
        transitionTimersRef.current.push(releaseTimer);
      }, durationMs);
      transitionTimersRef.current.push(enterTimer);
    },
    [portalPhase, activeWorld, reducedMotion, clearTransitionTimers]
  );

  const exitWorldToDesktop = useCallback(() => {
    if (portalPhase !== 'idle' || activeWorld === null) return;
    clearTransitionTimers();
    setPortalWorld(activeWorld);
    setPortalPhase('exiting');

    const durationMs = reducedMotion ? 220 : 520;
    const exitTimer = window.setTimeout(() => {
      setActiveWorld(null);
      window.scrollTo(0, 0);

      const url = new URL(window.location.href);
      url.searchParams.delete('world');
      if (/^#(?:world[=/]|record=)/i.test(url.hash)) {
        url.hash = '';
      }
      window.history.pushState(
        null,
        '',
        url.pathname + url.search + url.hash
      );

      setPortalPhase('idle');
      const focusTimer = window.setTimeout(() => {
        lastFocusedElRef.current?.focus();
      }, 60);
      transitionTimersRef.current.push(focusTimer);
    }, durationMs);
    transitionTimersRef.current.push(exitTimer);
  }, [portalPhase, activeWorld, reducedMotion, clearTransitionTimers]);

  const handleActivateWorld = useCallback(
    (world: WorldEntry, rect?: DOMRect) => {
      if (
        world.launchable &&
        (world.id === 'agreement-machine' || world.id === 's3-swarms')
      ) {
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
      {/* Persistent luminous GLSL Ocean & Sky backdrop — pauses RAF automatically when inside a World */}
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
        originRect={portalRect}
        reducedMotion={reducedMotion}
        worldId={portalWorld}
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

      {/* World 6: s³ Swarms (lazy-loaded & cleanly unmounted on exit) */}
      {activeWorld === 's3-swarms' && (
        <Suspense
          fallback={
            <div
              className="world-loading-screen"
              style={{ background: '#02060B', color: '#EDF5FA' }}
            >
              <span>Opening World 06 · s³ Swarms…</span>
            </div>
          }
        >
          <S3SwarmsWorld
            reducedMotion={reducedMotion}
            onExitToDesktop={exitWorldToDesktop}
          />
        </Suspense>
      )}
    </>
  );
}
