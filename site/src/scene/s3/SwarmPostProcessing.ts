import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { S3_RENDER } from './renderConfig';

const BLOOM_COMBINE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tBloom: { value: null as THREE.Texture | null },
    tMask: { value: null as THREE.Texture | null },
    uBloomGain: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tBloom;
    uniform sampler2D tMask;
    uniform float uBloomGain;
    varying vec2 vUv;

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 bloomed = texture2D(tBloom, vUv).rgb;
      vec3 mask = texture2D(tMask, vUv).rgb;
      vec3 glow = max(bloomed - mask, vec3(0.0));
      gl_FragColor = vec4(base.rgb + glow * uBloomGain, base.a);
    }
  `,
};

export interface OccluderEntry {
  mesh: THREE.Mesh;
  originalMaterial: THREE.Material | THREE.Material[];
  doubleSided: boolean;
}

export class SwarmPostProcessing {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly beautyTarget: THREE.WebGLRenderTarget;
  private readonly maskTarget: THREE.WebGLRenderTarget;
  private readonly bloomTarget: THREE.WebGLRenderTarget;

  private readonly beautyComposer: EffectComposer;
  private readonly bloomComposer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly combinePass: ShaderPass;
  private readonly maskTexturePass: TexturePass;

  private readonly darkMatFront: THREE.MeshBasicMaterial;
  private readonly darkMatDouble: THREE.MeshBasicMaterial;
  private readonly blackBg = new THREE.Color(0x000000);

  private readonly occluders: OccluderEntry[] = [];
  private readonly maskHidden: THREE.Object3D[] = [];
  private readonly prevVisibility: boolean[] = [];

  private bloomEnabled = true;
  private bloomResolutionScale: number;
  private lastWidth = 1;
  private lastHeight = 1;
  private lastDpr = 1;
  private disposed = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    isMobile: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.bloomResolutionScale = isMobile
      ? S3_RENDER.bloom.mobileResolutionScale
      : S3_RENDER.bloom.desktopResolutionScale;

    this.darkMatFront = new THREE.MeshBasicMaterial({
      color: 0x000000,
      side: THREE.FrontSide,
      depthWrite: true,
      depthTest: true,
    });
    this.darkMatDouble = new THREE.MeshBasicMaterial({
      color: 0x000000,
      side: THREE.DoubleSide,
      depthWrite: true,
      depthTest: true,
    });

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const samples = !isMobile && isWebGL2 ? 2 : 0;

    this.beautyTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      samples,
    });
    this.beautyTarget.texture.colorSpace = THREE.NoColorSpace;

    this.maskTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0,
    });
    this.maskTarget.texture.colorSpace = THREE.NoColorSpace;

    this.bloomTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false,
      samples: 0,
    });
    this.bloomTarget.texture.colorSpace = THREE.NoColorSpace;

    // Emission bloom composer (reads from maskTarget, adds blurred bloom)
    this.bloomComposer = new EffectComposer(renderer, this.bloomTarget);
    this.bloomComposer.renderToScreen = false;

    this.maskTexturePass = new TexturePass(this.maskTarget.texture, 1.0);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(1, 1),
      isMobile ? S3_RENDER.bloom.mobileStrength : S3_RENDER.bloom.desktopStrength,
      isMobile ? S3_RENDER.bloom.mobileRadius : S3_RENDER.bloom.desktopRadius,
      S3_RENDER.bloom.threshold
    );

    this.bloomComposer.addPass(this.maskTexturePass);
    this.bloomComposer.addPass(this.bloomPass);

    // Beauty composer (RenderPass -> HDR bloom combine -> OutputPass with ACES + sRGB)
    this.beautyComposer = new EffectComposer(renderer, this.beautyTarget);
    const beautyRenderPass = new RenderPass(scene, camera);
    this.combinePass = new ShaderPass(BLOOM_COMBINE_SHADER);
    this.combinePass.uniforms.uBloomGain.value = 1.0;

    const outputPass = new OutputPass();

    this.beautyComposer.addPass(beautyRenderPass);
    this.beautyComposer.addPass(this.combinePass);
    this.beautyComposer.addPass(outputPass);
  }

  registerOccluder(mesh: THREE.Mesh, doubleSided = false): void {
    this.occluders.push({
      mesh,
      originalMaterial: mesh.material,
      doubleSided,
    });
  }

  registerMaskHidden(obj: THREE.Object3D): void {
    this.maskHidden.push(obj);
  }

  setBloomEnabled(enabled: boolean): void {
    this.bloomEnabled = enabled;
    this.combinePass.uniforms.uBloomGain.value = enabled ? 1.0 : 0.0;
  }

  setBloomResolutionScale(scale: number): void {
    if (Math.abs(scale - this.bloomResolutionScale) < 0.01) return;
    this.bloomResolutionScale = scale;
    this.resize(this.lastWidth, this.lastHeight, this.lastDpr);
  }

  resize(width: number, height: number, dpr: number): void {
    if (this.disposed) return;
    const safeW = Math.max(1, Math.floor(width));
    const safeH = Math.max(1, Math.floor(height));
    this.lastWidth = safeW;
    this.lastHeight = safeH;
    this.lastDpr = dpr;

    this.beautyComposer.setPixelRatio(dpr);
    this.beautyComposer.setSize(safeW, safeH);

    const bloomDpr = Math.max(0.25, dpr * this.bloomResolutionScale);
    const maskW = Math.max(1, Math.floor(safeW * bloomDpr));
    const maskH = Math.max(1, Math.floor(safeH * bloomDpr));
    this.maskTarget.setSize(maskW, maskH);

    this.bloomComposer.setPixelRatio(bloomDpr);
    this.bloomComposer.setSize(safeW, safeH);
    this.bloomPass.setSize(maskW, maskH);
  }

  render(): void {
    if (this.disposed) return;

    if (this.bloomEnabled) {
      const prevBg = this.scene.background;
      const prevFog = this.scene.fog;
      const prevEnv = this.scene.environment;

      this.prevVisibility.length = this.maskHidden.length;

      try {
        // Swap non-emitting opaque meshes to black depth occluders
        for (let i = 0; i < this.occluders.length; i++) {
          const entry = this.occluders[i];
          entry.originalMaterial = entry.mesh.material;
          entry.mesh.material = entry.doubleSided
            ? this.darkMatDouble
            : this.darkMatFront;
        }

        // Hide non-emitting transparent atmospheric/UI objects
        for (let i = 0; i < this.maskHidden.length; i++) {
          this.prevVisibility[i] = this.maskHidden[i].visible;
          this.maskHidden[i].visible = false;
        }

        this.scene.background = this.blackBg;
        this.scene.fog = null;
        this.scene.environment = null;

        this.renderer.setRenderTarget(this.maskTarget);
        this.renderer.clear(true, true, false);
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(null);
      } finally {
        for (let i = 0; i < this.occluders.length; i++) {
          this.occluders[i].mesh.material = this.occluders[i].originalMaterial;
        }
        for (let i = 0; i < this.maskHidden.length; i++) {
          this.maskHidden[i].visible = this.prevVisibility[i];
        }
        this.scene.background = prevBg;
        this.scene.fog = prevFog;
        this.scene.environment = prevEnv;
      }

      this.maskTexturePass.map = this.maskTarget.texture;
      this.bloomComposer.render();

      this.combinePass.uniforms.tBloom.value =
        this.bloomComposer.readBuffer.texture;
      this.combinePass.uniforms.tMask.value = this.maskTarget.texture;
    }

    this.beautyComposer.render();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.beautyComposer.dispose();
    this.bloomComposer.dispose();
    this.beautyTarget.dispose();
    this.maskTarget.dispose();
    this.bloomTarget.dispose();
    this.darkMatFront.dispose();
    this.darkMatDouble.dispose();
    this.occluders.length = 0;
    this.maskHidden.length = 0;
  }
}
