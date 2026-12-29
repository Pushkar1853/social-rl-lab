import * as THREE from 'three';
import type { GameState } from '../game/types';
import { createSaloonAtmosphere } from './atmosphere';
import { createBeliefArc } from './beliefArc';
import { createPokerCamera, updatePokerCamera } from './camera';
import { createTableCards } from './cards';
import { createTableChips } from './chips';
import { disposeObject3D } from './dispose';
import { createSaloonLighting } from './lighting';
import { createFrontierOpponent } from './opponent';
import { createSaloonRoom } from './room';
import { createPokerTable } from './table';

export interface PokerSceneInstance {
  readonly syncGame: (
    state: GameState,
    entropy: number,
    isAiThinking: boolean,
    drawerOpen: boolean
  ) => void;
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
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0a09);
  scene.fog = new THREE.FogExp2(0x0c0a09, 0.14);

  const camera = createPokerCamera(width, height);

  const lighting = createSaloonLighting(isMobile);
  const room = createSaloonRoom();
  const table = createPokerTable();
  const cards = createTableCards();
  const chips = createTableChips();
  const opponent = createFrontierOpponent(reducedMotion);
  const atmosphere = createSaloonAtmosphere(reducedMotion);
  const beliefArc = createBeliefArc();

  scene.add(lighting.group);
  scene.add(room);
  scene.add(table);
  scene.add(cards.group);
  scene.add(chips.group);
  scene.add(opponent.group);
  scene.add(atmosphere.group);
  scene.add(beliefArc.group);

  let rafId = 0;
  let paused = false;
  let disposed = false;
  let lastBoardLen = 0;
  const clock = new THREE.Clock();

  const renderFrame = () => {
    if (disposed || paused) return;
    rafId = window.requestAnimationFrame(renderFrame);
    const elapsed = clock.getElapsedTime();
    opponent.update(elapsed);
    atmosphere.update(elapsed);
    beliefArc.update(elapsed);
    renderer.render(scene, camera);
  };

  renderFrame();

  return {
    syncGame: (state, entropy, isAiThinking, drawerOpen) => {
      if (disposed) return;
      cards.syncState(state, reducedMotion);
      chips.syncState(state);
      opponent.setThinking(isAiThinking);
      beliefArc.setEntropy(entropy);
      beliefArc.setHighlighted(drawerOpen);
      if (state.board.length > lastBoardLen) {
        beliefArc.pulse();
      }
      lastBoardLen = state.board.length;
      if (paused) {
        renderer.render(scene, camera);
      }
    },
    resize: (drawerOpen: boolean) => {
      if (disposed) return;
      const w = canvas.parentElement?.clientWidth || window.innerWidth;
      const h = canvas.parentElement?.clientHeight || window.innerHeight;
      const mob = w < 768;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.35 : 1.75));
      renderer.setSize(w, h, false);
      updatePokerCamera(camera, w, h, drawerOpen);
      renderer.render(scene, camera);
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
      cards.dispose();
      chips.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    },
  };
}
