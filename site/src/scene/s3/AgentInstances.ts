import * as THREE from 'three';
import type { SwarmPhysics } from '../../worlds/s3/simulation/swarmPhysics';
import { buildDroneGeometries } from './DroneGeometry';
import { BLOOM_LAYER, S3_RENDER } from './renderConfig';
import {
  AGENT_INDICATOR_FRAG,
  AGENT_INDICATOR_VERT,
  DRONE_OPTICS_FRAG,
  DRONE_OPTICS_VERT,
} from './shaders';
import type { SwarmPbrMaps } from './SwarmAssets';

export class AgentInstances {
  readonly group = new THREE.Group();
  readonly hitProxyMesh: THREE.InstancedMesh;
  readonly opaqueOccluders: THREE.Mesh[] = [];
  readonly maskHiddenObjects: THREE.Object3D[] = [];
  readonly renderedPositions: Float32Array;

  private readonly count: number;
  private readonly reducedMotion: boolean;

  private readonly chassisMesh: THREE.InstancedMesh;
  private readonly finsMesh: THREE.InstancedMesh;
  private readonly tailsMesh: THREE.InstancedMesh;
  private readonly bezelMesh: THREE.InstancedMesh;
  private readonly opticsMesh: THREE.InstancedMesh;
  private readonly indicatorMesh: THREE.Mesh;

  private readonly chassisMat: THREE.MeshPhysicalMaterial;
  private readonly tailUniforms = {
    uTime: { value: 0 },
    uMotionScale: { value: 1 },
  };

  // Instanced optical attributes
  private readonly emissionAttr: THREE.InstancedBufferAttribute;
  private readonly opticsKnowledgeAttr: THREE.InstancedBufferAttribute;
  private readonly opticsPulseAgeAttr: THREE.InstancedBufferAttribute;
  private readonly opticsSelectedAttr: THREE.InstancedBufferAttribute;
  private readonly opticsCohortAttr: THREE.InstancedBufferAttribute;

  // Instanced indicator billboard attributes
  private readonly indicatorGeo: THREE.InstancedBufferGeometry;
  private readonly indOffsetAttr: THREE.InstancedBufferAttribute;
  private readonly indPulseAgeAttr: THREE.InstancedBufferAttribute;
  private readonly indSelectedAttr: THREE.InstancedBufferAttribute;
  private readonly indCohortAttr: THREE.InstancedBufferAttribute;
  private readonly indKnowledgeAttr: THREE.InstancedBufferAttribute;

  // Persistent per-agent orientation & banking state (zero per-frame allocations)
  private readonly orientations: Float32Array;
  private readonly previousVelocity: Float32Array;
  private readonly bankAngles: Float32Array;
  private readonly agentPhases: Float32Array;
  private initializedOrientation = false;

  // Reusable math scratch objects
  private readonly _forward = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();
  private readonly _up = new THREE.Vector3();
  private readonly _refUp = new THREE.Vector3(0, 1, 0);
  private readonly _localForward = new THREE.Vector3(0, 0, 1);
  private readonly _prevRight = new THREE.Vector3(1, 0, 0);
  private readonly _velCur = new THREE.Vector3();
  private readonly _velPrev = new THREE.Vector3();
  private readonly _acc = new THREE.Vector3();
  private readonly _pos = new THREE.Vector3();
  private readonly _scale = new THREE.Vector3();
  private readonly _basis = new THREE.Matrix4();
  private readonly _mat = new THREE.Matrix4();
  private readonly _curQuat = new THREE.Quaternion();
  private readonly _targetQuat = new THREE.Quaternion();
  private readonly _rollQuat = new THREE.Quaternion();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(count: number, reducedMotion: boolean) {
    this.count = count;
    this.reducedMotion = reducedMotion;
    this.tailUniforms.uMotionScale.value = reducedMotion ? 0 : 1;

    this.renderedPositions = new Float32Array(count * 3);
    this.orientations = new Float32Array(count * 4);
    this.previousVelocity = new Float32Array(count * 3);
    this.bankAngles = new Float32Array(count);
    this.agentPhases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      this.orientations[i * 4 + 3] = 1; // identity quaternion
      this.agentPhases[i] = ((i * 1.6180339) % 1) * Math.PI * 2;
    }

    const droneGeos = buildDroneGeometries();
    this.geometries.push(
      droneGeos.chassis,
      droneGeos.fins,
      droneGeos.tails,
      droneGeos.bezel,
      droneGeos.optics
    );

    // 1. Satin titanium / gunmetal faceted carapace + shoulder armor
    this.chassisMat = new THREE.MeshPhysicalMaterial({
      color: 0x607584,
      normalScale: new THREE.Vector2(0.32, 0.32),
      metalness: 0.85,
      roughness: 0.25,
      clearcoat: 0.4,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.0,
    });
    this.chassisMesh = new THREE.InstancedMesh(
      droneGeos.chassis,
      this.chassisMat,
      count
    );
    this.chassisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.chassisMesh.frustumCulled = false;

    // 2. Swept stabilizer fins (darker gunmetal)
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d5a,
      metalness: 0.88,
      roughness: 0.36,
    });
    this.finsMesh = new THREE.InstancedMesh(droneGeos.fins, finMat, count);
    this.finsMesh.instanceMatrix = this.chassisMesh.instanceMatrix;
    this.finsMesh.frustumCulled = false;

    // 3. Articulated sentinel tails with procedural vertex-shader wave
    const tailPhaseAttr = new THREE.InstancedBufferAttribute(
      this.agentPhases,
      1
    );
    droneGeos.tails.setAttribute('aPhase', tailPhaseAttr);

    const tailMat = new THREE.MeshStandardMaterial({
      color: 0x344653,
      metalness: 0.88,
      roughness: 0.38,
    });
    tailMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.tailUniforms.uTime;
      shader.uniforms.uMotionScale = this.tailUniforms.uMotionScale;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uMotionScale;
          attribute float aTailWeight;
          attribute float aPhase;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          float tailT = uTime * uMotionScale * 2.6 + aPhase;
          transformed.x += sin(tailT - aTailWeight * 2.8) * 0.055 * aTailWeight;
          transformed.y += cos(tailT * 0.72 - aTailWeight * 2.0) * 0.035 * aTailWeight;
          `
        );
    };
    this.tailsMesh = new THREE.InstancedMesh(droneGeos.tails, tailMat, count);
    this.tailsMesh.instanceMatrix = this.chassisMesh.instanceMatrix;
    this.tailsMesh.frustumCulled = false;

    // 4. Machined optical bezel & socket
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x263744,
      metalness: 0.88,
      roughness: 0.42,
    });
    this.bezelMesh = new THREE.InstancedMesh(droneGeos.bezel, bezelMat, count);
    this.bezelMesh.instanceMatrix = this.chassisMesh.instanceMatrix;
    this.bezelMesh.frustumCulled = false;

    // 5. Recessed HDR optical sensor (bloom-eligible!)
    this.emissionAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.opticsKnowledgeAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.opticsPulseAgeAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count).fill(-1),
      1
    );
    this.opticsSelectedAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.opticsCohortAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );

    this.emissionAttr.setUsage(THREE.DynamicDrawUsage);
    this.opticsKnowledgeAttr.setUsage(THREE.DynamicDrawUsage);
    this.opticsPulseAgeAttr.setUsage(THREE.DynamicDrawUsage);
    this.opticsSelectedAttr.setUsage(THREE.DynamicDrawUsage);
    this.opticsCohortAttr.setUsage(THREE.DynamicDrawUsage);

    droneGeos.optics.setAttribute('aEmission', this.emissionAttr);
    droneGeos.optics.setAttribute('aKnowledge', this.opticsKnowledgeAttr);
    droneGeos.optics.setAttribute('aPulseAge', this.opticsPulseAgeAttr);
    droneGeos.optics.setAttribute('aSelected', this.opticsSelectedAttr);
    droneGeos.optics.setAttribute('aCohort', this.opticsCohortAttr);

    const opticsMat = new THREE.ShaderMaterial({
      vertexShader: DRONE_OPTICS_VERT,
      fragmentShader: DRONE_OPTICS_FRAG,
      uniforms: {
        uSensorColor: { value: new THREE.Color(0x39deff) },
        uSensorCenter: { value: new THREE.Color(0xcbf7ff) },
        uMintColor: { value: new THREE.Color(0x75e7bc) },
        uAmberColor: { value: new THREE.Color(0xffad68) },
      },
      transparent: false,
      depthWrite: true,
      depthTest: true,
    });
    this.opticsMesh = new THREE.InstancedMesh(
      droneGeos.optics,
      opticsMat,
      count
    );
    this.opticsMesh.instanceMatrix = this.chassisMesh.instanceMatrix;
    this.opticsMesh.frustumCulled = false;
    this.opticsMesh.layers.enable(BLOOM_LAYER);

    // 6. Restrained camera-facing targeting brackets & send rings (non-bloom)
    const basePlane = new THREE.PlaneGeometry(1, 1);
    this.indicatorGeo = new THREE.InstancedBufferGeometry();
    this.indicatorGeo.index = basePlane.index;
    this.indicatorGeo.attributes.position = basePlane.attributes.position;
    this.indicatorGeo.attributes.uv = basePlane.attributes.uv;
    this.indicatorGeo.instanceCount = count;

    this.indOffsetAttr = new THREE.InstancedBufferAttribute(
      this.renderedPositions,
      3
    );
    this.indPulseAgeAttr = new THREE.InstancedBufferAttribute(
      this.opticsPulseAgeAttr.array as Float32Array,
      1
    );
    this.indSelectedAttr = new THREE.InstancedBufferAttribute(
      this.opticsSelectedAttr.array as Float32Array,
      1
    );
    this.indCohortAttr = new THREE.InstancedBufferAttribute(
      this.opticsCohortAttr.array as Float32Array,
      1
    );
    this.indKnowledgeAttr = new THREE.InstancedBufferAttribute(
      this.opticsKnowledgeAttr.array as Float32Array,
      1
    );

    this.indOffsetAttr.setUsage(THREE.DynamicDrawUsage);
    this.indicatorGeo.setAttribute('aOffset', this.indOffsetAttr);
    this.indicatorGeo.setAttribute('aPulseAge', this.indPulseAgeAttr);
    this.indicatorGeo.setAttribute('aSelected', this.indSelectedAttr);
    this.indicatorGeo.setAttribute('aCohort', this.indCohortAttr);
    this.indicatorGeo.setAttribute('aKnowledge', this.indKnowledgeAttr);

    const indicatorMat = new THREE.ShaderMaterial({
      vertexShader: AGENT_INDICATOR_VERT,
      fragmentShader: AGENT_INDICATOR_FRAG,
      uniforms: {
        uCyanColor: { value: new THREE.Color(0x39deff) },
        uMintColor: { value: new THREE.Color(0x75e7bc) },
        uBracketColor: { value: new THREE.Color(0xedf5fa) },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.indicatorMesh = new THREE.Mesh(this.indicatorGeo, indicatorMat);
    this.indicatorMesh.frustumCulled = false;

    // 7. Invisible picking proxy (never rendered)
    const proxyGeo = new THREE.SphereGeometry(1.35, 6, 6);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitProxyMesh = new THREE.InstancedMesh(proxyGeo, proxyMat, count);
    this.hitProxyMesh.instanceMatrix = this.chassisMesh.instanceMatrix;
    this.hitProxyMesh.frustumCulled = false;
    // Conservative chamber bounding sphere so Three.js raycaster always tests all instances
    this.hitProxyMesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0, 0),
      120
    );

    this.geometries.push(basePlane, this.indicatorGeo, proxyGeo);
    this.materials.push(
      this.chassisMat,
      finMat,
      tailMat,
      bezelMat,
      opticsMat,
      indicatorMat,
      proxyMat
    );

    this.opaqueOccluders.push(
      this.chassisMesh,
      this.finsMesh,
      this.tailsMesh,
      this.bezelMesh
    );
    this.maskHiddenObjects.push(this.indicatorMesh, this.hitProxyMesh);

    this.group.add(
      this.chassisMesh,
      this.finsMesh,
      this.tailsMesh,
      this.bezelMesh,
      this.opticsMesh,
      this.indicatorMesh,
      this.hitProxyMesh
    );
  }

  applyBlueSteelMaps(maps: SwarmPbrMaps): void {
    if (maps.normalMap) this.chassisMat.normalMap = maps.normalMap;
    if (maps.roughnessMap) this.chassisMat.roughnessMap = maps.roughnessMap;
    this.chassisMat.needsUpdate = true;
  }

  setTailAnimationEnabled(enabled: boolean): void {
    this.tailUniforms.uMotionScale.value =
      !this.reducedMotion && enabled ? 1 : 0;
  }

  sync(physics: SwarmPhysics, dt: number): void {
    const simTime = physics.getSimTime();
    this.tailUniforms.uTime.value = simTime;

    const pos = physics.pos;
    const vel = physics.vel;
    const knowledge = physics.knowledge;
    const pulseTime = physics.pulseTime;
    const selected = physics.selectedArr;
    const cohort = physics.cohortMask;
    const commEnabled = physics.isCommunicationEnabled();

    const emArr = this.emissionAttr.array as Float32Array;
    const knowArr = this.opticsKnowledgeAttr.array as Float32Array;
    const pulseArr = this.opticsPulseAgeAttr.array as Float32Array;
    const selArr = this.opticsSelectedAttr.array as Float32Array;
    const cohArr = this.opticsCohortAttr.array as Float32Array;

    const safeDt = Math.max(dt, 1 / 120);
    const bankAlpha = 1 - Math.exp(-safeDt / 0.16);
    const orientAlpha = this.initializedOrientation
      ? 1 - Math.exp(-safeDt / 0.12)
      : 1;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;

      const phase = this.agentPhases[i];
      const hoverX = this.reducedMotion
        ? 0
        : 0.025 * Math.cos(simTime * 0.82 + phase);
      const hoverY = this.reducedMotion
        ? 0
        : 0.045 * Math.sin(simTime * 1.15 + phase);

      const px = pos[i3] + hoverX;
      const py = pos[i3 + 1] + hoverY;
      const pz = pos[i3 + 2];

      this.renderedPositions[i3] = px;
      this.renderedPositions[i3 + 1] = py;
      this.renderedPositions[i3 + 2] = pz;

      const vx = vel[i3];
      const vy = vel[i3 + 1];
      const vz = vel[i3 + 2];

      this._curQuat.set(
        this.orientations[i4],
        this.orientations[i4 + 1],
        this.orientations[i4 + 2],
        this.orientations[i4 + 3]
      );

      this._forward.set(vx, vy, vz);
      if (this._forward.lengthSq() > 1e-6) {
        this._forward.normalize();

        this._right.crossVectors(this._refUp, this._forward);
        if (this._right.lengthSq() < 1e-5) {
          this._prevRight.set(1, 0, 0).applyQuaternion(this._curQuat);
          this._right.copy(this._prevRight);
        }
        this._right.normalize();
        this._up.crossVectors(this._forward, this._right).normalize();

        this._basis.makeBasis(this._right, this._up, this._forward);
        this._targetQuat.setFromRotationMatrix(this._basis);

        // Banking from lateral acceleration
        if (this.initializedOrientation && !this.reducedMotion) {
          this._velCur.set(vx, vy, vz);
          this._velPrev.set(
            this.previousVelocity[i3],
            this.previousVelocity[i3 + 1],
            this.previousVelocity[i3 + 2]
          );
          this._acc
            .subVectors(this._velCur, this._velPrev)
            .multiplyScalar(1 / safeDt);
          const latAcc = this._acc.dot(this._right);
          const targetBank = THREE.MathUtils.clamp(-latAcc * 0.035, -0.48, 0.48);
          this.bankAngles[i] += (targetBank - this.bankAngles[i]) * bankAlpha;
        } else {
          this.bankAngles[i] = 0;
        }

        if (Math.abs(this.bankAngles[i]) > 1e-4) {
          this._rollQuat.setFromAxisAngle(
            this._localForward,
            this.bankAngles[i]
          );
          this._targetQuat.multiply(this._rollQuat);
        }

        this._curQuat.slerp(this._targetQuat, orientAlpha);
        this._curQuat.normalize();
      }

      this.orientations[i4] = this._curQuat.x;
      this.orientations[i4 + 1] = this._curQuat.y;
      this.orientations[i4 + 2] = this._curQuat.z;
      this.orientations[i4 + 3] = this._curQuat.w;

      this.previousVelocity[i3] = vx;
      this.previousVelocity[i3 + 1] = vy;
      this.previousVelocity[i3 + 2] = vz;

      const isSel = selected[i] > 0.5;
      const isCohort = cohort[i] === 1;
      const scale = isSel ? 1.14 : isCohort ? 1.08 : 1.0;

      this._pos.set(px, py, pz);
      this._scale.setScalar(scale);
      this._mat.compose(this._pos, this._curQuat, this._scale);
      this.chassisMesh.setMatrixAt(i, this._mat);

      // Optical state hierarchy
      const k = knowledge[i];
      const rawAge = simTime - pulseTime[i];
      const activePulse = commEnabled && rawAge >= 0 && rawAge < 0.95;
      const pulseAge = activePulse ? rawAge : -1;

      let emission: number = S3_RENDER.optics.idle;
      if (isCohort) emission = S3_RENDER.optics.cohort;
      if (k > 0.85) emission = Math.max(emission, S3_RENDER.optics.completion);
      if (isSel) emission = Math.max(emission, S3_RENDER.optics.selected);
      if (activePulse && rawAge < 0.55) {
        const flash = 1 - rawAge / 0.55;
        emission = Math.max(
          emission,
          S3_RENDER.optics.cohort +
            (S3_RENDER.optics.communicating - S3_RENDER.optics.cohort) * flash
        );
      }

      emArr[i] = emission;
      knowArr[i] = k;
      pulseArr[i] = pulseAge;
      selArr[i] = isSel ? 1 : 0;
      cohArr[i] = isCohort ? 1 : 0;
    }

    this.initializedOrientation = true;

    this.chassisMesh.instanceMatrix.needsUpdate = true;
    this.emissionAttr.needsUpdate = true;
    this.opticsKnowledgeAttr.needsUpdate = true;
    this.opticsPulseAgeAttr.needsUpdate = true;
    this.opticsSelectedAttr.needsUpdate = true;
    this.opticsCohortAttr.needsUpdate = true;

    this.indOffsetAttr.needsUpdate = true;
    this.indPulseAgeAttr.needsUpdate = true;
    this.indSelectedAttr.needsUpdate = true;
    this.indCohortAttr.needsUpdate = true;
    this.indKnowledgeAttr.needsUpdate = true;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.opaqueOccluders.length = 0;
    this.maskHiddenObjects.length = 0;
  }
}
