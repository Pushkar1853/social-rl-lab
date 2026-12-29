import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { canRevealAiCards, isVisitorTurn } from '../game/selectors';
import type { GameState } from '../game/types';
import { createSaloonAtmosphere } from './atmosphere';
import { createBeliefArc } from './beliefArc';
import { createPokerCameraController } from './camera';
import { createTableCards } from './cards';
import { createTableChips } from './chips';
import { disposeObject3D } from './dispose';
import { createSaloonLighting } from './lighting';
import { createFrontierOpponent } from './opponent';
import { createSaloonRoom } from './room';
import { createPokerTable, type TableMode } from './table';
import { createTextureLibrary } from './textures';

export interface PokerSceneInstance {
  readonly syncGame: (
    state: GameState,
    entropy: number,
    isAiThinking: boolean,
    drawerOpen: boolean
  ) => void;
  readonly setTableMode: (mode: TableMode) => void;
  readonly setPeeking: (peeking: boolean) => void;
  readonly resize: (drawerOpen: boolean) => void;
  readonly setPaused: (paused: boolean) => void;
  readonly dispose: () => void;
}

export function createPokerScene(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean
): PokerSceneInstance {
  const parent = canvas.parentElement;
  const width = parent?.clientWidth || window.innerWidth;
  const height = parent?.clientHeight || window.innerHeight;
  const isMobile = width < 768;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75)
  );
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x160f0b);
  scene.fog = new THREE.FogExp2(0x1f150e, 0.092);
  scene.environmentIntensity = 0.42;

  canvas.dataset.tableMode = 'saloon';
  canvas.dataset.ibl = 'loading';
  canvas.dataset.texturesLoaded = '0';

  const cameraController = createPokerCameraController(
    width,
    height,
    reducedMotion
  );

  // Shared PBR texture library
  const textures = createTextureLibrary(renderer, (loaded) => {
    if (!disposed) {
      canvas.dataset.texturesLoaded = String(loaded);
    }
  });

  // Asynchronous HDRI image-based lighting via RGBELoader + PMREMGenerator
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let environmentRT: THREE.WebGLRenderTarget | null = null;
  let disposed = false;

  const hdrUrl = `${import.meta.env.BASE_URL}textures/rebel-poker/wooden_lounge_1k.hdr`;
  new RGBELoader().load(
    hdrUrl,
    (hdr) => {
      if (disposed) {
        hdr.dispose();
        return;
      }
      try {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        const nextRT = pmrem.fromEquirectangular(hdr);
        environmentRT?.dispose();
        environmentRT = nextRT;
        scene.environment = nextRT.texture;
        canvas.dataset.ibl = 'ready';
      } catch {
        canvas.dataset.ibl = 'fallback';
      } finally {
        hdr.dispose();
      }
    },
    undefined,
    () => {
      if (!disposed) {
        canvas.dataset.ibl = 'fallback';
      }
    }
  );

  const lighting = createSaloonLighting(isMobile);
  const room = createSaloonRoom(textures);
  const table = createPokerTable(textures);
  const cards = createTableCards(
    isMobile,
    renderer.capabilities.getMaxAnisotropy()
  );
  const chips = createTableChips();
  const opponent = createFrontierOpponent(reducedMotion, textures);
  const atmosphere = createSaloonAtmosphere(reducedMotion, isMobile);
  const beliefArc = createBeliefArc();

  scene.add(lighting.group);
  scene.add(room.group);
  scene.add(table.group);
  scene.add(cards.group);
  scene.add(chips.group);
  scene.add(opponent.group);
  scene.add(atmosphere.group);
  scene.add(beliefArc.group);

  // Subtle pointer parallax + card hover peek
  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    cameraController.setPointer(nx, ny);
    cards.setHoverNdc(nx, ny, cameraController.camera);
  };
  const onPointerLeave = () => {
    cameraController.setPointer(0, 0);
    cards.setHoverNdc(null, null, cameraController.camera);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });

  let rafId = 0;
  let paused = false;
  let elapsed = 0;
  let lastBoardLen = 0;
  let currentMode: TableMode = 'saloon';
  let modeSwapTimer: number | null = null;
  let firstFrameRendered = false;
  const clock = new THREE.Clock();

  const renderFrame = () => {
    if (disposed || paused) return;
    rafId = window.requestAnimationFrame(renderFrame);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    cameraController.update(dt, elapsed);
    opponent.update(elapsed);
    atmosphere.update(elapsed);
    cards.update(dt);
    chips.update(dt);
    beliefArc.update(elapsed);

    renderer.render(scene, cameraController.camera);
    if (!firstFrameRendered) {
      firstFrameRendered = true;
      canvas.dataset.scene = 'ready';
    }
  };

  renderFrame();

  return {
    syncGame: (state, entropy, isAiThinking, drawerOpen) => {
      if (disposed) return;
      const revealAi = canRevealAiCards(state);
      const visitorTurn = isVisitorTurn(state);

      cards.syncState(state, reducedMotion);
      chips.syncState(state, reducedMotion);
      opponent.setThinking(isAiThinking);
      opponent.setShowdown(revealAi);
      opponent.setHoldingCards(
        !revealAi && !state.players[1].folded && state.players[1].hole.length > 0
      );
      cameraController.setLeanIn(revealAi ? 0.75 : visitorTurn ? 0.25 : 0);

      beliefArc.setEntropy(entropy);
      beliefArc.setHighlighted(drawerOpen);
      if (state.board.length > lastBoardLen) {
        beliefArc.pulse();
      }
      lastBoardLen = state.board.length;

      if (paused) {
        renderer.render(scene, cameraController.camera);
      }
    },
    setTableMode: (mode: TableMode) => {
      if (disposed || mode === currentMode) return;
      currentMode = mode;
      canvas.dataset.tableMode = mode;
      if (modeSwapTimer !== null) {
        window.clearTimeout(modeSwapTimer);
        modeSwapTimer = null;
      }

      lighting.setMode(mode, scene, renderer, reducedMotion);
      if (reducedMotion) {
        table.setMode(mode);
        room.setMode(mode);
        atmosphere.setMode(mode);
        if (paused) renderer.render(scene, cameraController.camera);
      } else {
        modeSwapTimer = window.setTimeout(() => {
          if (disposed) return;
          table.setMode(mode);
          room.setMode(mode);
          atmosphere.setMode(mode);
          modeSwapTimer = null;
        }, 140);
      }
    },
    setPeeking: (peeking: boolean) => {
      if (disposed) return;
      cards.setPeeking(peeking);
    },
    resize: (drawerOpen: boolean) => {
      if (disposed) return;
      const w = canvas.parentElement?.clientWidth || window.innerWidth;
      const h = canvas.parentElement?.clientHeight || window.innerHeight;
      const mob = w < 768;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, mob ? 1.35 : 1.75)
      );
      renderer.setSize(w, h, false);
      cameraController.resize(w, h, drawerOpen);
      renderer.render(scene, cameraController.camera);
    },
    setPaused: (nextPaused: boolean) => {
      if (disposed || paused === nextPaused) return;
      paused = nextPaused;
      if (paused) {
        window.cancelAnimationFrame(rafId);
      } else {
        clock.start();
        renderFrame();
      }
    },
    dispose: () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (modeSwapTimer !== null) {
        window.clearTimeout(modeSwapTimer);
      }
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      lighting.dispose();
      disposeObject3D(scene, {
        isExternalTexture: (tex) =>
          textures.isOwned(tex) || cards.isOwnedTexture(tex),
      });
      cards.dispose();
      chips.dispose();
      textures.dispose();
      environmentRT?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
