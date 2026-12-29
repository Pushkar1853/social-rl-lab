import * as THREE from 'three';
import type { MessageEmission } from '../../worlds/s3/simulation/swarmTypes';
import { BLOOM_LAYER } from './renderConfig';
import { MESSAGE_RIBBON_FRAG, MESSAGE_RIBBON_VERT } from './shaders';

/**
 * Pooled instanced quadratic Bézier communication-pulse renderer.
 * Tracks moving drone endpoints, uses screen-space pixel width, and outputs HDR radiance for selective bloom.
 */
export class MessageTrails {
  readonly mesh: THREE.Mesh;

  private readonly maxRibbons: number;
  private visibleCapacity: number;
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
  private readonly strengthAttr: THREE.InstancedBufferAttribute;
  private readonly widthPxAttr: THREE.InstancedBufferAttribute;

  // Active packet tracking for moving endpoints & expiry
  private readonly fromIds: Int32Array;
  private readonly toIds: Int32Array;
  private readonly active: Uint8Array;
  private readonly priority: Uint8Array; // 1 = triggered/selected, 0 = routine

  private communicationEnabled = true;
  private commVisibility = 1.0;
  private dirty = false;

  // Reusable scratch vectors (zero per-frame allocations)
  private readonly _dir = new THREE.Vector3();
  private readonly _perp = new THREE.Vector3();
  private readonly _refUp = new THREE.Vector3(0, 1, 0);
  private readonly _altAxis = new THREE.Vector3(1, 0, 0);

  constructor(maxRibbons: number, isMobile: boolean) {
    this.maxRibbons = maxRibbons;
    this.visibleCapacity = maxRibbons;

    const segments = isMobile ? 14 : 24;
    this.basePlane = new THREE.PlaneGeometry(1, 1, segments, 1);
    this.instGeo = new THREE.InstancedBufferGeometry();
    this.instGeo.index = this.basePlane.index;
    this.instGeo.attributes.position = this.basePlane.attributes.position;
    this.instGeo.attributes.uv = this.basePlane.attributes.uv;
    this.instGeo.instanceCount = this.visibleCapacity;

    this.fromIds = new Int32Array(maxRibbons).fill(-1);
    this.toIds = new Int32Array(maxRibbons).fill(-1);
    this.active = new Uint8Array(maxRibbons);
    this.priority = new Uint8Array(maxRibbons);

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
    this.strengthAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons).fill(1.0),
      1
    );
    this.widthPxAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(maxRibbons).fill(1.6),
      1
    );

    this.startAttr.setUsage(THREE.DynamicDrawUsage);
    this.endAttr.setUsage(THREE.DynamicDrawUsage);
    this.bendAttr.setUsage(THREE.DynamicDrawUsage);
    this.startTimeAttr.setUsage(THREE.DynamicDrawUsage);
    this.durationAttr.setUsage(THREE.DynamicDrawUsage);
    this.colorTypeAttr.setUsage(THREE.DynamicDrawUsage);
    this.strengthAttr.setUsage(THREE.DynamicDrawUsage);
    this.widthPxAttr.setUsage(THREE.DynamicDrawUsage);

    this.instGeo.setAttribute('aStart', this.startAttr);
    this.instGeo.setAttribute('aEnd', this.endAttr);
    this.instGeo.setAttribute('aBend', this.bendAttr);
    this.instGeo.setAttribute('aStartTime', this.startTimeAttr);
    this.instGeo.setAttribute('aDuration', this.durationAttr);
    this.instGeo.setAttribute('aColorType', this.colorTypeAttr);
    this.instGeo.setAttribute('aStrength', this.strengthAttr);
    this.instGeo.setAttribute('aWidthPx', this.widthPxAttr);

    this.material = new THREE.ShaderMaterial({
      vertexShader: MESSAGE_RIBBON_VERT,
      fragmentShader: MESSAGE_RIBBON_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1440, 900) },
        uDpr: { value: 1.0 },
        uCommunicationVisibility: { value: 1.0 },
        uCyanColor: { value: new THREE.Color(0x39deff) },
        uMintColor: { value: new THREE.Color(0x75e7bc) },
        uAmberColor: { value: new THREE.Color(0xffad68) },
        uHeadCoreColor: { value: new THREE.Color(0xdcfaff) },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.Mesh(this.instGeo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.layers.enable(BLOOM_LAYER);
  }

  setResolution(width: number, height: number, dpr: number): void {
    this.material.uniforms.uResolution.value.set(
      Math.max(1, width * dpr),
      Math.max(1, height * dpr)
    );
    this.material.uniforms.uDpr.value = dpr;
  }

  setCommunicationEnabled(enabled: boolean): void {
    this.communicationEnabled = enabled;
  }

  setVisibleCapacity(capacity: number): void {
    const nextCap = Math.max(16, Math.min(this.maxRibbons, Math.floor(capacity)));
    this.visibleCapacity = nextCap;
    this.cursor = this.cursor % this.visibleCapacity;
    this.instGeo.instanceCount = this.visibleCapacity;
  }

  private computeBend(
    fx: number,
    fy: number,
    fz: number,
    tx: number,
    ty: number,
    tz: number,
    fromId: number,
    toId: number,
    outArr: Float32Array,
    i3: number
  ): void {
    this._dir.set(tx - fx, ty - fy, tz - fz);
    const dist = this._dir.length();
    if (dist < 0.001) {
      outArr[i3] = 0;
      outArr[i3 + 1] = 0.6;
      outArr[i3 + 2] = 0;
      return;
    }
    this._dir.divideScalar(dist);
    this._perp.crossVectors(this._dir, this._refUp);
    if (this._perp.lengthSq() < 0.0001) {
      this._perp.crossVectors(this._dir, this._altAxis);
    }
    this._perp.normalize();

    const bendHeight = THREE.MathUtils.clamp(dist * 0.18, 0.55, 5.5);
    // Stable curve polarity seeded from sender & receiver IDs
    const pairHash = ((fromId * 73856093) ^ (toId * 19349663)) & 1;
    const sign = pairHash === 0 ? 1 : -1;

    outArr[i3] = this._perp.x * bendHeight * 0.55 * sign;
    outArr[i3 + 1] = bendHeight * 0.85;
    outArr[i3 + 2] = this._perp.z * bendHeight * 0.55 * sign;
  }

  emit(
    msg: MessageEmission,
    isPriority = false,
    isSelectedSender = false
  ): void {
    if (!this.communicationEnabled) return;

    // Prefer an expired/inactive slot within visibleCapacity before overwriting active packets
    let idx = -1;
    for (let k = 0; k < this.visibleCapacity; k++) {
      const candidate = (this.cursor + k) % this.visibleCapacity;
      if (this.active[candidate] === 0) {
        idx = candidate;
        break;
      }
    }
    if (idx === -1) {
      // If all slots active, prefer overwriting a non-priority slot
      for (let k = 0; k < this.visibleCapacity; k++) {
        const candidate = (this.cursor + k) % this.visibleCapacity;
        if (this.priority[candidate] === 0 || isPriority) {
          idx = candidate;
          break;
        }
      }
    }
    if (idx === -1) {
      idx = this.cursor;
    }
    this.cursor = (idx + 1) % this.visibleCapacity;

    const i3 = idx * 3;
    const sArr = this.startAttr.array as Float32Array;
    const eArr = this.endAttr.array as Float32Array;
    const bArr = this.bendAttr.array as Float32Array;
    const tArr = this.startTimeAttr.array as Float32Array;
    const dArr = this.durationAttr.array as Float32Array;
    const cArr = this.colorTypeAttr.array as Float32Array;
    const strArr = this.strengthAttr.array as Float32Array;
    const wArr = this.widthPxAttr.array as Float32Array;

    this.fromIds[idx] = msg.fromId;
    this.toIds[idx] = msg.toId;
    this.active[idx] = 1;
    this.priority[idx] = isPriority || msg.kind !== 'direct' ? 1 : 0;

    sArr[i3] = msg.fromX;
    sArr[i3 + 1] = msg.fromY;
    sArr[i3 + 2] = msg.fromZ;

    eArr[i3] = msg.toX;
    eArr[i3 + 1] = msg.toY;
    eArr[i3 + 2] = msg.toZ;

    this.computeBend(
      msg.fromX,
      msg.fromY,
      msg.fromZ,
      msg.toX,
      msg.toY,
      msg.toZ,
      msg.fromId,
      msg.toId,
      bArr,
      i3
    );

    tArr[idx] = msg.simTime;
    dArr[idx] = msg.duration;
    cArr[idx] = msg.colorType;
    strArr[idx] = msg.strength;
    wArr[idx] = isSelectedSender
      ? 3.4
      : msg.kind === 'broadcast'
      ? 3.0
      : msg.kind === 'coordinate'
      ? 2.4
      : 1.9;

    this.dirty = true;
  }

  private clearAllSlots(): void {
    const tArr = this.startTimeAttr.array as Float32Array;
    tArr.fill(-999);
    this.active.fill(0);
    this.fromIds.fill(-1);
    this.toIds.fill(-1);
    this.startTimeAttr.needsUpdate = true;
  }

  update(
    simTime: number,
    dt: number,
    renderedPositions: Float32Array,
    agentCount: number
  ): void {
    this.material.uniforms.uTime.value = simTime;

    // Smooth ~180ms communication fade when toggled off
    const targetVis = this.communicationEnabled ? 1.0 : 0.0;
    if (Math.abs(this.commVisibility - targetVis) > 0.001) {
      const step = dt / 0.18;
      if (targetVis > this.commVisibility) {
        this.commVisibility = Math.min(1, this.commVisibility + step);
      } else {
        this.commVisibility = Math.max(0, this.commVisibility - step);
        if (this.commVisibility <= 0.001) {
          this.commVisibility = 0;
          this.clearAllSlots();
        }
      }
      this.material.uniforms.uCommunicationVisibility.value = this.commVisibility;
    }

    // Track moving drone endpoints for active packets
    const sArr = this.startAttr.array as Float32Array;
    const eArr = this.endAttr.array as Float32Array;
    const bArr = this.bendAttr.array as Float32Array;
    const tArr = this.startTimeAttr.array as Float32Array;
    const dArr = this.durationAttr.array as Float32Array;
    let movedAny = false;

    for (let i = 0; i < this.visibleCapacity; i++) {
      if (this.active[i] === 0) continue;
      if (simTime > tArr[i] + dArr[i] * 1.18) {
        this.active[i] = 0;
        continue;
      }
      const fId = this.fromIds[i];
      const tId = this.toIds[i];
      if (fId >= 0 && fId < agentCount && tId >= 0 && tId < agentCount) {
        const i3 = i * 3;
        const f3 = fId * 3;
        const to3 = tId * 3;
        const fx = renderedPositions[f3];
        const fy = renderedPositions[f3 + 1];
        const fz = renderedPositions[f3 + 2];
        const tx = renderedPositions[to3];
        const ty = renderedPositions[to3 + 1];
        const tz = renderedPositions[to3 + 2];
        sArr[i3] = fx;
        sArr[i3 + 1] = fy;
        sArr[i3 + 2] = fz;
        eArr[i3] = tx;
        eArr[i3 + 1] = ty;
        eArr[i3 + 2] = tz;
        this.computeBend(fx, fy, fz, tx, ty, tz, fId, tId, bArr, i3);
        movedAny = true;
      }
    }

    if (this.dirty || movedAny) {
      this.startAttr.needsUpdate = true;
      this.endAttr.needsUpdate = true;
      this.bendAttr.needsUpdate = true;
    }
    if (this.dirty) {
      this.startTimeAttr.needsUpdate = true;
      this.durationAttr.needsUpdate = true;
      this.colorTypeAttr.needsUpdate = true;
      this.strengthAttr.needsUpdate = true;
      this.widthPxAttr.needsUpdate = true;
      this.dirty = false;
    }
  }

  dispose(): void {
    this.basePlane.dispose();
    this.instGeo.dispose();
    this.material.dispose();
  }
}
