import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const BLOOM_LAYER = 1;

export interface ChamberPostProcessing {
  render: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const COMPOSITE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const COMPOSITE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D baseTexture;
  uniform sampler2D bloomTexture;
  varying vec2 vUv;
  void main() {
    vec4 baseColor = texture2D(baseTexture, vUv);
    vec4 bloomColor = texture2D(bloomTexture, vUv);
    gl_FragColor = vec4(baseColor.rgb + bloomColor.rgb * 0.72, baseColor.a);
  }
`;

export function createChamberPostProcessing(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): ChamberPostProcessing {
  const bloomLayer = new THREE.Layers();
  bloomLayer.set(BLOOM_LAYER);

  const darkMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

  // Half-resolution HDR render target for selective bloom
  const bloomTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(width / 2)),
    Math.max(1, Math.floor(height / 2)),
    {
      type: THREE.HalfFloatType,
      samples: 0,
    }
  );

  const bloomComposer = new EffectComposer(renderer, bloomTarget);
  bloomComposer.renderToScreen = false;

  const bloomRenderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.28,
    0.35,
    0.88
  );
  bloomComposer.addPass(bloomRenderPass);
  bloomComposer.addPass(bloomPass);

  // Full-resolution beauty + additive bloom composite + ACES OutputPass
  const beautyTarget = new THREE.WebGLRenderTarget(
    Math.max(1, width),
    Math.max(1, height),
    {
      type: THREE.HalfFloatType,
      samples: 4,
    }
  );

  const finalComposer = new EffectComposer(renderer, beautyTarget);
  const beautyPass = new RenderPass(scene, camera);
  finalComposer.addPass(beautyPass);

  const compositeMaterial = new THREE.ShaderMaterial({
    uniforms: {
      baseTexture: { value: null },
      bloomTexture: { value: bloomComposer.renderTarget2.texture },
    },
    vertexShader: COMPOSITE_VERTEX_SHADER,
    fragmentShader: COMPOSITE_FRAGMENT_SHADER,
    defines: {},
  });

  const compositePass = new ShaderPass(compositeMaterial, 'baseTexture');
  compositePass.needsSwap = true;
  finalComposer.addPass(compositePass);

  const outputPass = new OutputPass();
  finalComposer.addPass(outputPass);

  const render = () => {
    const prevBackground = scene.background;
    const prevFog = scene.fog;

    // 1. Darken non-bloom meshes while preserving depth occlusion
    scene.background = null;
    scene.fog = null;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!bloomLayer.test(mesh.layers)) {
          savedMaterials.set(mesh, mesh.material);
          mesh.material = darkMaterial;
        }
      }
    });

    bloomComposer.render();

    // 2. Restore original materials and environment
    for (const [mesh, mat] of savedMaterials.entries()) {
      mesh.material = mat;
    }
    savedMaterials.clear();
    scene.background = prevBackground;
    scene.fog = prevFog;

    // 3. Render beauty pass + composite bloom + single OutputPass
    finalComposer.render();
  };

  const resize = (w: number, h: number) => {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    const halfW = Math.max(1, Math.floor(safeW / 2));
    const halfH = Math.max(1, Math.floor(safeH / 2));

    bloomComposer.setSize(halfW, halfH);
    bloomPass.resolution.set(halfW, halfH);
    finalComposer.setSize(safeW, safeH);
  };

  const dispose = () => {
    darkMaterial.dispose();
    compositeMaterial.dispose();
    bloomPass.dispose();
    bloomTarget.dispose();
    beautyTarget.dispose();
    bloomComposer.dispose();
    finalComposer.dispose();
  };

  return { render, resize, dispose };
}
