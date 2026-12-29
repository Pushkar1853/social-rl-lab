import * as THREE from 'three';
import type { SwarmPhysics } from '../../worlds/s3/simulation/swarmPhysics';
import { AGENT_HALO_FRAG, AGENT_HALO_VERT } from './shaders';

export class AgentInstances {
  readonly group = new THREE.Group();
  readonly hitProxyMesh: THREE.InstancedMesh;

  private readonly count: number;
  private readonly bodyMesh: THREE.InstancedMesh;
  private readonly coreMesh: THREE.InstancedMesh;
  private readonly haloMesh: THREE.Mesh;

  private readonly haloGeo: THREE.InstancedBufferGeometry;
  private readonly offsetAttr: THREE.InstancedBufferAttribute;
  private readonly intensityAttr: THREE.InstancedBufferAttribute;
  private readonly knowledgeAttr: THREE.InstancedBufferAttribute;
  private readonly pulseAgeAttr: THREE.InstancedBufferAttribute;
  private readonly selectedAttr: THREE.InstancedBufferAttribute;

  private readonly pulseAges: Float32Array;

  // Reusable math objects (zero per-frame allocations)
  private readonly dummyObj = new THREE.Object3D();
  private readonly dirVec = new THREE.Vector3();
  private readonly upVec = new THREE.Vector3(0, 1, 0);
  private readonly quat = new THREE.Quaternion();
  private readonly colorTmp = new THREE.Color();
  private readonly cBlue = new THREE.Color('#218BFF');
  private readonly cCyan = new THREE.Color('#39DEFF');
  private readonly cMint = new THREE.Color('#75E7BC');
  private readonly cCore = new THREE.Color('#D5FAFF');

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(count: number) {
    this.count = count;
    this.pulseAges = new Float32Array(count).fill(-1);

    // Layer 1: Faceted elongated octahedral spacecraft body aligned to velocity
    const bodyGeo = new THREE.OctahedronGeometry(0.46, 0);
    bodyGeo.scale(0.65, 0.52, 1.85);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.45,
      emissive: 0x0b2a4a,
      emissiveIntensity: 0.7,
      flatShading: true,
    });
    this.bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    this.bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bodyMesh.frustumCulled = false;

    // Layer 2: Bright cyan central emitter core
    const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    this.coreMesh = new THREE.InstancedMesh(coreGeo, coreMat, count);
    this.coreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coreMesh.frustumCulled = false;

    // Layer 3: Camera-facing additive halo billboard with radial falloff & brackets
    const basePlane = new THREE.PlaneGeometry(1, 1);
    this.haloGeo = new THREE.InstancedBufferGeometry();
    this.haloGeo.index = basePlane.index;
    this.haloGeo.attributes.position = basePlane.attributes.position;
    this.haloGeo.attributes.uv = basePlane.attributes.uv;
    this.haloGeo.instanceCount = count;

    this.offsetAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count * 3),
      3
    );
    this.offsetAttr.setUsage(THREE.DynamicDrawUsage);
    this.intensityAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.intensityAttr.setUsage(THREE.DynamicDrawUsage);
    this.knowledgeAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.knowledgeAttr.setUsage(THREE.DynamicDrawUsage);
    this.pulseAgeAttr = new THREE.InstancedBufferAttribute(this.pulseAges, 1);
    this.pulseAgeAttr.setUsage(THREE.DynamicDrawUsage);
    this.selectedAttr = new THREE.InstancedBufferAttribute(
      new Float32Array(count),
      1
    );
    this.selectedAttr.setUsage(THREE.DynamicDrawUsage);

    this.haloGeo.setAttribute('aOffset', this.offsetAttr);
    this.haloGeo.setAttribute('aIntensity', this.intensityAttr);
    this.haloGeo.setAttribute('aKnowledge', this.knowledgeAttr);
    this.haloGeo.setAttribute('aPulseAge', this.pulseAgeAttr);
    this.haloGeo.setAttribute('aSelected', this.selectedAttr);

    const haloMat = new THREE.ShaderMaterial({
      vertexShader: AGENT_HALO_VERT,
      fragmentShader: AGENT_HALO_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.haloMesh = new THREE.Mesh(this.haloGeo, haloMat);
    this.haloMesh.frustumCulled = false;

    // Enlarged interaction hit proxy for accessible click/tap picking
    const proxyGeo = new THREE.SphereGeometry(1.55, 6, 6);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitProxyMesh = new THREE.InstancedMesh(proxyGeo, proxyMat, count);
    this.hitProxyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.hitProxyMesh.frustumCulled = false;

    this.geometries.push(bodyGeo, coreGeo, basePlane, this.haloGeo, proxyGeo);
    this.materials.push(bodyMat, coreMat, haloMat, proxyMat);

    this.group.add(
      this.bodyMesh,
      this.coreMesh,
      this.haloMesh,
      this.hitProxyMesh
    );
  }

  sync(physics: SwarmPhysics): void {
    const simTime = physics.getSimTime();
    const pos = physics.pos;
    const vel = physics.vel;
    const knowledge = physics.knowledge;
    const intensity = physics.intensity;
    const pulseTime = physics.pulseTime;
    const selected = physics.selectedArr;
    const cohort = physics.cohortMask;

    const offsetArr = this.offsetAttr.array as Float32Array;
    const intArr = this.intensityAttr.array as Float32Array;
    const knowArr = this.knowledgeAttr.array as Float32Array;
    const selArr = this.selectedAttr.array as Float32Array;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const px = pos[i3];
      const py = pos[i3 + 1];
      const pz = pos[i3 + 2];

      offsetArr[i3] = px;
      offsetArr[i3 + 1] = py;
      offsetArr[i3 + 2] = pz;

      const k = knowledge[i];
      const intens = intensity[i];
      const isSel = selected[i];
      const isCohort = cohort[i] === 1;

      intArr[i] = intens;
      knowArr[i] = k;
      selArr[i] = isSel;
      const age = simTime - pulseTime[i];
      this.pulseAges[i] = age >= 0 && age < 1.2 ? age : -1;

      // Orient spacecraft along velocity
      this.dirVec.set(vel[i3], vel[i3 + 1], vel[i3 + 2]);
      if (this.dirVec.lengthSq() > 0.0001) {
        this.dirVec.normalize();
        this.quat.setFromUnitVectors(this.upVec, this.dirVec);
        // Align elongated Z nose to velocity
        this.dummyObj.position.set(px, py, pz);
        this.dummyObj.lookAt(
          px + this.dirVec.x,
          py + this.dirVec.y,
          pz + this.dirVec.z
        );
      } else {
        this.dummyObj.position.set(px, py, pz);
        this.dummyObj.rotation.set(0, 0, 0);
      }

      const scale = isSel > 0.5 ? 1.55 : isCohort ? 1.28 : 0.88;
      this.dummyObj.scale.setScalar(scale);
      this.dummyObj.updateMatrix();

      this.bodyMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.coreMesh.setMatrixAt(i, this.dummyObj.matrix);
      this.hitProxyMesh.setMatrixAt(i, this.dummyObj.matrix);

      // Color tint by knowledge state
      if (k > 0.82) {
        this.colorTmp.copy(this.cMint);
      } else if (k > 0.45) {
        this.colorTmp.copy(this.cCyan);
      } else {
        this.colorTmp.copy(this.cBlue);
      }
      this.bodyMesh.setColorAt(i, this.colorTmp);

      this.colorTmp.lerp(this.cCore, isCohort || isSel > 0.5 ? 0.85 : 0.45);
      this.coreMesh.setColorAt(i, this.colorTmp);
    }

    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.coreMesh.instanceMatrix.needsUpdate = true;
    this.hitProxyMesh.instanceMatrix.needsUpdate = true;
    if (this.bodyMesh.instanceColor) {
      this.bodyMesh.instanceColor.needsUpdate = true;
    }
    if (this.coreMesh.instanceColor) {
      this.coreMesh.instanceColor.needsUpdate = true;
    }

    this.offsetAttr.needsUpdate = true;
    this.intensityAttr.needsUpdate = true;
    this.knowledgeAttr.needsUpdate = true;
    this.pulseAgeAttr.needsUpdate = true;
    this.selectedAttr.needsUpdate = true;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
