import * as THREE from 'three';
import vertexShader from './shaders/fullscreen.vert?raw';
import fragmentShader from './shaders/ocean.frag?raw';
import type { SolarState } from './solar';

export class OceanRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly material: THREE.ShaderMaterial;
  private readonly geometry: THREE.BufferGeometry;

  private rafId: number | null = null;
  private isPaused = false;
  private isReducedMotion = false;
  private isDisposed = false;
  private elapsedSec = 0;
  private lastFrameMs = 0;

  // Rolling frame-time adaptive scale
  private renderScale = 1.0;
  private detailLevel = 1.0;
  private avgFrameMs = 16.6;

  // Smoothly damped pointer parallax state
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerCurrX = 0;
  private pointerCurrY = 0;
  private pointerEnergy = 0;

  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onPointerReset: () => void;

  constructor(canvas: HTMLCanvasElement, initialSolar: SolarState) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Single oversized fullscreen triangle
    this.geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uSunAltitude: { value: THREE.MathUtils.degToRad(initialSolar.altitudeDeg) },
        uSunAzimuth: { value: initialSolar.azimuthRad },
        uCloudDensity: { value: initialSolar.cloudDensity },
        uTimeOfDay: { value: initialSolar.timeOfDay },
        uMist: { value: initialSolar.mistAmount },
        uDetailLevel: { value: 1.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerEnergy: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    this.onPointerMove = (e: PointerEvent) => {
      if (this.isPaused || this.isReducedMotion || this.isDisposed) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, 1 - (e.clientY / h) * 2));
      const dx = nx - this.pointerTargetX;
      const dy = ny - this.pointerTargetY;
      this.pointerTargetX = nx;
      this.pointerTargetY = ny;
      this.pointerEnergy = Math.min(
        1,
        this.pointerEnergy + Math.hypot(dx, dy) * 2.2
      );
    };

    this.onPointerReset = () => {
      this.pointerTargetX = 0;
      this.pointerTargetY = 0;
    };

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onPointerReset, { passive: true });
    window.addEventListener('blur', this.onPointerReset, { passive: true });

    this.resize();
    this.start();
  }

  public updateSolar(solar: SolarState): void {
    if (this.isDisposed) return;
    this.material.uniforms.uSunAltitude.value = THREE.MathUtils.degToRad(
      solar.altitudeDeg
    );
    this.material.uniforms.uSunAzimuth.value = solar.azimuthRad;
    this.material.uniforms.uCloudDensity.value = solar.cloudDensity;
    this.material.uniforms.uTimeOfDay.value = solar.timeOfDay;
    this.material.uniforms.uMist.value = solar.mistAmount;

    if (this.isPaused || this.isReducedMotion) {
      this.renderOnce();
    }
  }

  public resize(): void {
    if (this.isDisposed) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    const dprCap = width < 768 ? 1.25 : 1.5;
    const effectiveDpr =
      Math.min(window.devicePixelRatio || 1, dprCap) * this.renderScale;

    this.renderer.setPixelRatio(effectiveDpr);
    this.renderer.setSize(width, height, false);
    this.material.uniforms.uResolution.value.set(
      this.canvas.width,
      this.canvas.height
    );
    this.renderOnce();
  }

  public setReducedMotion(reduced: boolean): void {
    this.isReducedMotion = reduced;
    if (reduced) {
      this.resetPointerState();
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.resetPointerState();
    } else if (!this.isReducedMotion) {
      this.start();
    }
  }

  private resetPointerState(): void {
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
    this.pointerCurrX = 0;
    this.pointerCurrY = 0;
    this.pointerEnergy = 0;
    this.material.uniforms.uPointer.value.set(0, 0);
    this.material.uniforms.uPointerEnergy.value = 0;
  }

  public renderOnce(): void {
    if (this.isDisposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private start(): void {
    if (this.isPaused || this.isReducedMotion || this.isDisposed || this.rafId !== null) return;
    this.lastFrameMs = performance.now();

    const loop = (now: number) => {
      this.rafId = null;
      if (this.isPaused || this.isReducedMotion || this.isDisposed) return;

      const dtMs = Math.min(now - this.lastFrameMs, 60);
      this.lastFrameMs = now;
      const dtSec = dtMs / 1000;
      this.elapsedSec += dtSec;

      // Rolling frame-time budget adaptation
      this.avgFrameMs = this.avgFrameMs * 0.92 + dtMs * 0.08;
      if (this.avgFrameMs > 28 && this.detailLevel > 0.0) {
        this.detailLevel = 0.0;
        this.material.uniforms.uDetailLevel.value = 0.0;
      } else if (this.avgFrameMs > 34 && this.renderScale > 0.72) {
        this.renderScale = 0.72;
        this.resize();
      } else if (this.avgFrameMs < 18 && this.detailLevel < 1.0) {
        this.detailLevel = 1.0;
        this.material.uniforms.uDetailLevel.value = 1.0;
      }

      // Smooth frame-rate-independent damping for pointer parallax & wind energy
      const smooth = 1 - Math.exp(-dtSec * 4.5);
      this.pointerCurrX += (this.pointerTargetX - this.pointerCurrX) * smooth;
      this.pointerCurrY += (this.pointerTargetY - this.pointerCurrY) * smooth;
      this.pointerEnergy *= Math.exp(-dtSec * 2.2);

      this.material.uniforms.uPointer.value.set(
        this.pointerCurrX,
        this.pointerCurrY
      );
      this.material.uniforms.uPointerEnergy.value = this.pointerEnergy;
      this.material.uniforms.uTime.value = this.elapsedSec;
      this.renderer.render(this.scene, this.camera);

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public dispose(): void {
    this.isDisposed = true;
    window.removeEventListener('pointermove', this.onPointerMove);
    document.documentElement.removeEventListener('pointerleave', this.onPointerReset);
    window.removeEventListener('blur', this.onPointerReset);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
