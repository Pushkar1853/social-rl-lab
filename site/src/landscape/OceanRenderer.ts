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
  private isDisposed = false;
  private elapsedSec = 0;
  private lastFrameMs = 0;

  // Rolling frame-time adaptive scale
  private renderScale = 1.0;
  private detailLevel = 1.0;
  private avgFrameMs = 16.6;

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
      },
    });

    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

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

    if (this.isPaused) {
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

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else {
      this.start();
    }
  }

  public renderOnce(): void {
    if (this.isDisposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private start(): void {
    if (this.isPaused || this.isDisposed || this.rafId !== null) return;
    this.lastFrameMs = performance.now();

    const loop = (now: number) => {
      this.rafId = null;
      if (this.isPaused || this.isDisposed) return;

      const dtMs = Math.min(now - this.lastFrameMs, 60);
      this.lastFrameMs = now;
      this.elapsedSec += dtMs / 1000;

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

      this.material.uniforms.uTime.value = this.elapsedSec;
      this.renderer.render(this.scene, this.camera);

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  public dispose(): void {
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
