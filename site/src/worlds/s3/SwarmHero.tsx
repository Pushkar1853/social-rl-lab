import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { FlightIcon } from './FlightIcon';
import { FlightReadout } from './FlightReadout';
import { SwarmControls } from './SwarmControls';
import { mountFlight } from './flight/controller';
import type {
  FlightController,
  Readout,
  Settings,
  Size,
} from './flight/types';

export interface SwarmHeroHandle {
  focusCanvas: () => void;
}

interface SwarmHeroProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
  onExploreResearch: () => void;
}

const INITIAL_READOUT: Readout = {
  focalId: 1,
  neighbors: 0,
  reached: null,
  maxHop: null,
  alignment: 0,
};

export const SwarmHero = forwardRef<SwarmHeroHandle, SwarmHeroProps>(
  function SwarmHero(
    { reducedMotion, onExitToDesktop, onExploreResearch },
    ref
  ) {
    const stageRef = useRef<HTMLElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const controllerRef = useRef<FlightController | null>(null);

    const [size, setSize] = useState<Size>(128);
    const [comms, setComms] = useState<boolean>(true);
    const [follow, setFollow] = useState<boolean>(false);
    const [paused, setPaused] = useState<boolean>(reducedMotion);
    const [touchSteer, setTouchSteer] = useState<boolean>(false);
    const [contextAvailable, setContextAvailable] = useState<boolean>(true);
    const [readout, setReadout] = useState<Readout>(INITIAL_READOUT);
    const [announcement, setAnnouncement] = useState<string>('');
    const [sentWithCommsOn, setSentWithCommsOn] = useState<boolean>(false);
    const [dismissedPrompt, setDismissedPrompt] = useState<boolean>(false);

    // Sync reducedMotion preference changes
    useEffect(() => {
      if (reducedMotion) {
        setPaused(true);
      }
    }, [reducedMotion]);

    useImperativeHandle(ref, () => ({
      focusCanvas() {
        canvasRef.current?.focus({ preventScroll: true });
      },
    }));

    const handleReport = useCallback((next: Readonly<Readout>) => {
      setReadout((prev) =>
        prev.focalId === next.focalId &&
        prev.neighbors === next.neighbors &&
        prev.reached === next.reached &&
        prev.maxHop === next.maxHop &&
        prev.alignment === next.alignment
          ? prev
          : { ...next }
      );
    }, []);

    const handleAnnounce = useCallback((text: string) => {
      setAnnouncement(text);
    }, []);

    // Single mount effect with idempotent cleanup (StrictMode safe)
    const initialSettingsRef = useRef<Settings>({
      size,
      comms,
      follow,
      paused,
      reducedMotion,
    });

    useEffect(() => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;

      const testCtx = canvas.getContext('2d');
      if (!testCtx) {
        setContextAvailable(false);
        return;
      }
      setContextAvailable(true);

      const ctrl = mountFlight({
        canvas,
        stage,
        seed: 8615,
        initial: initialSettingsRef.current,
        report: handleReport,
        announce: handleAnnounce,
      });
      controllerRef.current = ctrl;

      const onEscapeSteer = () => setTouchSteer(false);
      stage.addEventListener('s3:escape-steer', onEscapeSteer);

      return () => {
        stage.removeEventListener('s3:escape-steer', onEscapeSteer);
        ctrl.destroy();
        controllerRef.current = null;
      };
    }, [handleReport, handleAnnounce]);

    // Push setting changes imperatively into controller
    useEffect(() => {
      const next: Settings = { size, comms, follow, paused, reducedMotion };
      initialSettingsRef.current = next;
      controllerRef.current?.configure(next);
    }, [size, comms, follow, paused, reducedMotion]);

    const handleToggleComms = useCallback(() => {
      setComms((prev) => {
        const next = !prev;
        if (!next) setDismissedPrompt(true);
        return next;
      });
    }, []);

    const handleEmitSignal = useCallback(() => {
      if (comms) {
        setSentWithCommsOn(true);
      }
      controllerRef.current?.emit();
    }, [comms]);

    const handleToggleFollow = useCallback(() => {
      setFollow((prev) => !prev);
    }, []);

    const handleTogglePause = useCallback(() => {
      setPaused((prev) => !prev);
    }, []);

    const handleSizeChange = useCallback((nextSize: Size) => {
      setSize(nextSize);
    }, []);

    const promptCommsOff = sentWithCommsOn && comms && !dismissedPrompt;

    return (
      <section
        ref={stageRef}
        id="s3-swarm-stage"
        className={`s3-stage${reducedMotion ? ' s3-stage--reduced' : ''}`}
        aria-label="Interactive bird flock murmuration"
      >
        {/* Scenic Northline Migration sky layers (back to front, clipped to stage) */}
        <div className="s3-scenery" aria-hidden="true">
          <div className="s3-sky-base" />
          <div className="s3-sky-glow" />
          <div className="s3-sky-shafts">
            <div className="s3-sky-shaft s3-sky-shaft--a" />
            <div className="s3-sky-shaft s3-sky-shaft--b" />
          </div>
          <div className="s3-sky-mist s3-sky-mist--upper" />
          <div className="s3-sky-mist s3-sky-mist--lower" />
          <svg
            className="s3-headlands"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
          >
            {/* Left headland at 70-73% y */}
            <path
              d="M0 662 L0 644 Q90 634 180 640 T350 648 Q420 652 472 662 Z"
              fill="var(--fog)"
              opacity="0.32"
            />
            <path
              d="M0 670 L0 654 Q110 648 215 654 T395 662 Q435 665 462 670 Z"
              fill="var(--slate)"
              opacity="0.42"
            />
            {/* Right headland at 70-73% y, leaving central third open */}
            <path
              d="M1440 662 L1440 642 Q1340 632 1235 640 T1045 650 Q995 655 964 662 Z"
              fill="var(--fog)"
              opacity="0.32"
            />
            <path
              d="M1440 670 L1440 652 Q1325 646 1210 655 T1015 664 L978 670 Z"
              fill="var(--slate)"
              opacity="0.42"
            />
            {/* Six broken 1px horizontal water reflections below the open gap */}
            <rect x="540" y="684" width="128" height="1" fill="var(--light)" opacity="0.13" />
            <rect x="698" y="689" width="92" height="1" fill="var(--light)" opacity="0.10" />
            <rect x="576" y="701" width="164" height="1" fill="var(--light)" opacity="0.09" />
            <rect x="628" y="715" width="112" height="1" fill="var(--light)" opacity="0.08" />
            <rect x="590" y="732" width="84" height="1" fill="var(--light)" opacity="0.07" />
            <rect x="668" y="748" width="136" height="1" fill="var(--light)" opacity="0.06" />
          </svg>
          <div className="s3-sky-vignette" />
          <div className="s3-sky-grain" />
        </div>

        {/* Interactive 2D Bird-Flock Canvas */}
        <canvas
          ref={canvasRef}
          className={`s3-flight-canvas${touchSteer ? ' s3-flight-canvas--touch-steer' : ''}`}
          tabIndex={0}
          role="application"
          aria-label="Interactive bird flock sky. Focal bird highlighted in warm ochre."
          aria-describedby="s3-flight-instructions"
        />

        {/* Upper frame: Back to hub, fading 1px hairline, Pause/Resume motion */}
        <header className="s3-stage-header" data-s3-header>
          <div className="s3-frame-top">
            <button
              type="button"
              className="s3-frame-btn"
              aria-label="Back to hub"
              onClick={onExitToDesktop}
            >
              <FlightIcon name="hub" />
              <span>Desktop</span>
            </button>

            <span className="s3-frame-hair" aria-hidden="true" />

            <button
              type="button"
              className="s3-frame-btn"
              aria-label={paused ? 'Resume motion' : 'Pause motion'}
              aria-pressed={paused}
              disabled={!contextAvailable}
              onClick={handleTogglePause}
            >
              <FlightIcon name={paused ? 'resume' : 'pause'} />
              <span>{paused ? 'Resume motion' : 'Pause motion'}</span>
            </button>
          </div>

          <div className="s3-title-block">
            <span className="s3-mark" aria-hidden="true">
              s³
            </span>
            <div className="s3-title-copy">
              <h1 className="s3-title">
                <span className="s3-sr-only">s³: </span>
                Simple Scaling of Swarms
                <br />
                via Cooperative Multi-Agent RL
              </h1>
              <p className="s3-subtitle">
                Guide one bird. Send a heading. Watch who hears it.
              </p>
            </div>
          </div>

          {!contextAvailable && (
            <p className="s3-context-fallback" role="status">
              2D canvas rendering is unavailable in this browser. The research
              sandboxes and paper results remain fully accessible below.
            </p>
          )}
        </header>

        {/* Lower stack: live readout + touch steer toggle + hairline control rail */}
        <div className="s3-stage-lower" data-s3-lower>
          <div className="s3-stage-lower__top">
            <FlightReadout
              readout={readout}
              size={size}
              promptCommsOff={promptCommsOff}
            />

            <div className="s3-touch-controls">
              <button
                type="button"
                className={`s3-touch-btn${touchSteer ? ' is-active' : ''}`}
                aria-pressed={touchSteer}
                disabled={!contextAvailable}
                onClick={() => setTouchSteer((v) => !v)}
              >
                {touchSteer ? 'Exit touch steer' : 'Steer by touch'}
              </button>
            </div>
          </div>

          <SwarmControls
            size={size}
            comms={comms}
            follow={follow}
            disabled={!contextAvailable}
            onToggleComms={handleToggleComms}
            onEmitSignal={handleEmitSignal}
            onToggleFollow={handleToggleFollow}
            onSizeChange={handleSizeChange}
            onExploreResearch={onExploreResearch}
          />

          <div id="s3-flight-instructions" className="s3-sr-only">
            Move pointer or use WASD and Arrow keys while the sky is focused to
            steer the focal ochre bird. Press Space to send a local heading
            signal within the dashed circle. Click any bird or press left and
            right brackets to switch focal perspective. In reduced-motion or
            paused mode, directional keys rotate the focal heading in place and
            Send signal computes a static hop tree.
            <button
              type="button"
              onClick={() => controllerRef.current?.cycle(-1)}
            >
              Previous focal bird
            </button>
            <button
              type="button"
              onClick={() => controllerRef.current?.cycle(1)}
            >
              Next focal bird
            </button>
          </div>

          <div className="s3-sr-only" aria-live="polite" aria-atomic="true">
            {announcement}
          </div>
        </div>
      </section>
    );
  }
);
