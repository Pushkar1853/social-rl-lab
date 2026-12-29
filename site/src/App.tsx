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

const TetherObservatoryWorld = lazy(() =>
  import('./worlds/TetherObservatoryWorld').then((m) => ({
    default: m.TetherObservatoryWorld,
  }))
);

const BeyondTheSurveyWorld = lazy(() =>
  import('./worlds/BeyondTheSurveyWorld').then((m) => ({
    default: m.BeyondTheSurveyWorld,
  }))
);

const LivingCommonsWorld = lazy(() =>
  import('./worlds/LivingCommonsWorld').then((m) => ({
    default: m.LivingCommonsWorld,
  }))
);

const TrialworksWorld = lazy(() =>
  import('./worlds/TrialworksWorld').then((m) => ({
    default: m.TrialworksWorld,
  }))
);

const MOTION_PREF_KEY = 'social-rl-lab:reduced-motion';

type LaunchableWorldId =
  | 'agreement-machine'
  | 'kl-judges'
  | 'offline-rl-dpo'
  | 'social-influence'
  | 'paired-arena';

const LAUNCHABLE_WORLD_IDS = new Set<string>([
  'agreement-machine',
  'kl-judges',
  'offline-rl-dpo',
  'social-influence',
  'paired-arena',
]);

function isLaunchableWorldId(id: string | null): id is LaunchableWorldId {
  return id !== null && LAUNCHABLE_WORLD_IDS.has(id);
}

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

function readWorldFromLocation(): LaunchableWorldId | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const queryWorld = params.get('world');
  if (isLaunchableWorldId(queryWorld)) {
    return queryWorld;
  }

  const hashMatch = window.location.hash.match(/^#world\/([a-z0-9-]+)$/i);
  if (hashMatch && isLaunchableWorldId(hashMatch[1])) {
    return hashMatch[1];
  }

  if (hasRecordHash()) {
    return 'agreement-machine';
  }

  return null;
}

export function App() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    readInitialReducedMotion
  );
  const [preset, setPreset] = useState<LandscapePreset>('clear');
  const [timeOfDay, setTimeOfDay] = useState<number>(13.0);

  const [activeWorld, setActiveWorld] = useState<LaunchableWorldId | null>(
    readWorldFromLocation
  );
  const [portalPhase, setPortalPhase] = useState<PortalPhase>('idle');
  const [portalWorldId, setPortalWorldId] =
    useState<WorldId>('agreement-machine');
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

  // Lock document scrolling while on the OS Desktop Hub, enable full scroll inside any world
  useEffect(() => {
    const inWorld = activeWorld !== null;
    document.documentElement.classList.toggle('os-desktop-mode', !inWorld);
    document.body.classList.toggle('os-desktop-mode', !inWorld);
    return () => {
      document.documentElement.classList.remove('os-desktop-mode');
      document.body.classList.remove('os-desktop-mode');
    };
  }, [activeWorld]);

  // Browser back/forward and hash navigation between Desktop Hub and Worlds
  useEffect(() => {
    const syncFromUrl = () => {
      setActiveWorld(readWorldFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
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

  // Enter any launchable world via cinematic WorldPortal
  const enterWorld = useCallback(
    (worldId: LaunchableWorldId, origin?: DOMRect) => {
      if (portalPhase !== 'idle' || activeWorld === worldId) return;
      lastFocusedElRef.current = document.activeElement as HTMLElement | null;
      setPortalWorldId(worldId);
      setPortalRect(origin ?? null);
      setPortalPhase('entering');

      const durationMs = reducedMotion ? 220 : 650;
      window.setTimeout(() => {
        setActiveWorld(worldId);
        if (!(worldId === 'agreement-machine' && hasRecordHash())) {
          const nextUrl = `${window.location.pathname}?world=${worldId}#world/${worldId}`;
          window.history.pushState({ world: worldId }, '', nextUrl);
        }
        window.setTimeout(() => {
          setPortalPhase('idle');
        }, 100);
      }, durationMs);
    },
    [portalPhase, activeWorld, reducedMotion]
  );

  const exitWorldToDesktop = useCallback(() => {
    if (portalPhase !== 'idle' || activeWorld === null) return;
    setPortalWorldId(activeWorld);
    setPortalPhase('exiting');

    const durationMs = reducedMotion ? 200 : 480;
    window.setTimeout(() => {
      setActiveWorld(null);
      window.scrollTo(0, 0);
      if (window.location.search || window.location.hash) {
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
      if (world.launchable && isLaunchableWorldId(world.id)) {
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
  const activeEntry = activeWorld ? getWorldById(activeWorld) : null;

  return (
    <>
      {/* Persistent luminous GLSL Ocean & Sky backdrop — pauses RAF automatically when inside any world */}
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

      {/* Lazy-loaded Research Worlds (clean WebGL disposal on unmount) */}
      {activeWorld && (
        <Suspense
          fallback={
            <div className="world-loading-screen">
              <span>
                Opening {activeEntry?.label ?? activeWorld}…
              </span>
            </div>
          }
        >
          {activeWorld === 'agreement-machine' && (
            <AgreementMachineWorld
              reducedMotion={reducedMotion}
              onExitToDesktop={exitWorldToDesktop}
            />
          )}
          {activeWorld === 'kl-judges' && (
            <TetherObservatoryWorld
              reducedMotion={reducedMotion}
              onExitToDesktop={exitWorldToDesktop}
            />
          )}
          {activeWorld === 'offline-rl-dpo' && (
            <BeyondTheSurveyWorld
              reducedMotion={reducedMotion}
              onExitToDesktop={exitWorldToDesktop}
            />
          )}
          {activeWorld === 'social-influence' && (
            <LivingCommonsWorld
              reducedMotion={reducedMotion}
              onExitToDesktop={exitWorldToDesktop}
            />
          )}
          {activeWorld === 'paired-arena' && (
            <TrialworksWorld
              reducedMotion={reducedMotion}
              onExitToDesktop={exitWorldToDesktop}
            />
          )}
        </Suspense>
      )}
    </>
  );
}
