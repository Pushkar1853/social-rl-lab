import * as THREE from 'three';
import type { MessageEmission } from '../../worlds/s3/simulation/swarmPhysics';
import { MESSAGE_RIBBON_FRAG, MESSAGE_RIBBON_VERT } from './shaders';

/**
 * Pooled instanced quadratic Bézier ribbon renderer.
 * Never creates a Three.js object per message.
 */
export class MessageTrails {
  readonly mesh: THREE.Mesh;

  private readonly maxRibbons: number;
  private cursor = 0;

  private readonly basePlane: THREE.PlaneGeometry;
  private readonly instGeo: THREE.InstancedBufferGeometry;
  private readonly material: THREE.ShaderMaterial;

  private readonly startAttr: THREE.InstancedBufferAttribute;
  private readonly endAttr: THREE.InstancedBufferAttribute;
  private readonly bendAttr: THREE.InstancedBufferAttribute;
  private readonly startTimeAttr: THREE.InstancedBufferAttribute;
  private readonly durationAttr: THREE.InstancedBufferAttribute;
  private readonly colorTypeAttr: THREE.InstancedBufferAttribute;

  private dirty = false;

  constructor(maxRibbons: number) {
    this.maxRibbons = maxRibbons;

    // 16 subdivisions along the Bézier curve
    this.basePlane = new THREE.PlaneGeometry(1, 1, 16, 1);
    this.instGeo = new THREE.InstancedBufferGeometry();
    this.instGeo.index = this.basePlane.index;
    this.instGeo.attributes.position = this.basePlane.attributes.position;
    this.instGeo.attributes.uv = this.basePlane.attributes.uv;
    this.instGeo.instanceCount = maxRibbons;

    this.startAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons * 3),
      3
    );
    this.endAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons * 3),
      3
    );
    this.bendAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons * 3),
      3
    );
    this.startTimeAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons).fill(-999),
      1
    );
    this.durationAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons).fill(0.75),
      1
    );
    this.colorTypeAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons),
      1
    );

    this.startAttr.setUsage(THREE.DynamicDrawUsage);
    this.endAttr.setUsage(THREE.DynamicDrawUsage);
    this.bendAttr.setUsage(THREE.DynamicDrawUsage);
    this.startTimeAttr.setUsage(THREE.DynamicDrawUsage);
    this.durationAttr.setUsage(THREE.DynamicDrawUsage);
    this.colorTypeAttr.setUsage(THREE.DynamicDrawUsage);

    this.instGeo.setAttribute('aStart', this.startAttr);
    this.instGeo.setAttribute('aEnd', this.endAttr);
    this.instGeo.setAttribute('aBend', this.bendAttr);
    this.instGeo.setAttribute('aStartTime', this.startTimeAttr);
    this.instGeo.setAttribute('aDuration', this.durationAttr);
    this.instGeo.setAttribute('aColorType', this.colorTypeAttr);

    this.material = new THREE.ShaderMaterial({
      vertexShader: MESSAGE_RIBBON_VERT,
      fragmentShader: MESSAGE_RIBBON_FRAG,
      uniforms: {
        uTime: { value: 0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.Mesh(this.instGeo, this.material);
    this.mesh.frustumCulled = false;
  }

  emit(msg: MessageEmission, simTime: number): void {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxRibbons;
    const i3 = idx * 3;

    const sArr = this.startAttr.array as Float32Array;
    const eArr = this.endAttr.array as Float32Array;
    const bArr = this.bendAttr.array as Float32Array;
    const tArr = this.startTimeAttr.array as Float32Array;
    const dArr = this.durationAttr.array as Float32Array;
    const cArr = this.colorTypeAttr.array as Float32Array;

    sArr[i3] = msg.fromX;
    sArr[i3 + 1] = msg.fromY;
    sArr[i3 + 2] = msg.fromZ;

    eArr[i3] = msg.toX;
    eArr[i3 + 1] = msg.toY;
    eArr[i3 + 2] = msg.toZ;

    // Gentle perpendicular arc bend
    const dx = msg.toX - msg.fromX;
    const dy = msg.toY - msg.fromY;
    const dz = msg.toZ - msg.fromZ;
    const dist = Math.hypot(dx, dy, dz);
    const arcHeight = Math.min(8, Math.max(1.8, dist * 0.22));
    const sign = idx % 2 === 0 ? 1 : -1;

    bArr[i3] = -dy * 0.12 * sign;
    bArr[i3 + 1] = arcHeight;
    bArr[i3 + 2] = dx * 0.08 * sign;

    tArr[idx] = simTime;
    dArr[idx] = msg.duration;
    cArr[idx] = msg.colorType;
    this.dirty = true;
  }

  setVisibleLimit(fraction: number): void {
    const count = Math.max(
      16,
      Math.floor(this.maxRibbons * Math.max(0.25, Math.min(1, fraction)))
    );
    this.instGeo.instanceCount = count;
  }

  update(simTime: number): void {
    this.material.uniforms.uTime.value = simTime;
    if (this.dirty) {
      this.startAttr.needsUpdate = true;
      this.endAttr.needsUpdate = true;
      this.bendAttr.needsUpdate = true;
      this.startTimeAttr.needsUpdate = true;
      this.durationAttr.needsUpdate = true;
      this.colorTypeAttr.needsUpdate = true;
      this.dirty = false;
    }
  }

  dispose(): void {
    this.basePlane.dispose();
    this.instGeo.dispose();
    this.material.dispose();
  }
}
