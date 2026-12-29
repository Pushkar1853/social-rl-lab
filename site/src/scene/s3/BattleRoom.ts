import * as THREE from 'three';
import type { ChamberObstacle } from '../../worlds/s3/simulation/swarmPhysics';
import { createSeededRng } from '../../worlds/s3/simulation/seededRandom';
import {
  buildChamberGeometries,
  buildCoverStarTemplates,
  type LightShaftAnchor,
} from './ChamberGeometry';
import { BLOOM_LAYER, S3_RENDER } from './renderConfig';
import {
  ION_DUST_FRAG,
  ION_DUST_VERT,
  LIGHT_SHAFT_FRAG,
  LIGHT_SHAFT_VERT,
} from './shaders';
import type { SwarmPbrMaps } from './SwarmAssets';

export class BattleRoom {
  readonly group = new THREE.Group();
  readonly opaqueOccluders: THREE.Mesh[] = [];
  readonly maskHiddenObjects: THREE.Object3D[] = [];
  readonly coverStarMeshes: THREE.Mesh[] = [];
  readonly bayLightPositions: THREE.Vector3[] = [];

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  // Shared PBR structural materials (updated asynchronously when maps load)
  private readonly steelMat: THREE.MeshStandardMaterial;
  private readonly hullMat: THREE.MeshStandardMaterial;
  private readonly trussMat: THREE.MeshStandardMaterial;
  private readonly collarMat: THREE.MeshStandardMaterial;
  private readonly insetMat: THREE.MeshStandardMaterial;
  private readonly diffuserMat: THREE.MeshStandardMaterial;
  private readonly starArmorMat: THREE.MeshStandardMaterial;
  private readonly starBevelMat: THREE.MeshStandardMaterial;
  private readonly starTrimMat: THREE.MeshStandardMaterial;

  private readonly shaftMeshes: THREE.Mesh[] = [];
  private readonly shaftUniforms: Array<{
    uTime: { value: number };
    uMotionScale: { value: number };
  }> = [];

  private dustPoints: THREE.Points | null = null;
  private dustUniforms: {
    uTime: { value: number };
    uPixelRatio: { value: number };
    uMotionScale: { value: number };
  } | null = null;
  private readonly dustBaseCount: number;
  private readonly reducedMotion: boolean;

  constructor(
    obstacles: readonly ChamberObstacle[],
    isMobile: boolean,
    reducedMotion: boolean
  ) {
    this.reducedMotion = reducedMotion;
    this.dustBaseCount = isMobile
      ? S3_RENDER.atmosphere.mobileDust
      : S3_RENDER.atmosphere.desktopDust;

    // Calibrated fallback metallic materials before async PBR maps finish loading
    this.steelMat = new THREE.MeshStandardMaterial({
      color: 0xb2bec7,
      metalness: 0.82,
      roughness: 0.76,
      normalScale: new THREE.Vector2(0.65, 0.65),
    });
    this.hullMat = new THREE.MeshStandardMaterial({
      color: 0x718392,
      metalness: 0.74,
      roughness: 0.85,
      normalScale: new THREE.Vector2(0.48, 0.48),
    });
    this.trussMat = new THREE.MeshStandardMaterial({
      color: 0x899ba8,
      metalness: 0.84,
      roughness: 0.68,
      normalScale: new THREE.Vector2(0.58, 0.58),
    });
    this.collarMat = new THREE.MeshStandardMaterial({
      color: 0xa1b1bd,
      metalness: 0.88,
      roughness: 0.6,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    this.insetMat = new THREE.MeshStandardMaterial({
      color: 0x253643,
      metalness: 0.72,
      roughness: 0.82,
      normalScale: new THREE.Vector2(0.35, 0.35),
    });
    this.diffuserMat = new THREE.MeshStandardMaterial({
      color: 0x183544,
      emissive: 0x39deff,
      emissiveIntensity: 2.2,
      roughness: 0.32,
      metalness: 0.18,
    });
    this.starArmorMat = new THREE.MeshStandardMaterial({
      color: 0xa6bacb,
      metalness: 0.87,
      roughness: 0.6,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    this.starBevelMat = new THREE.MeshStandardMaterial({
      color: 0x93adbc,
      metalness: 0.9,
      roughness: 0.38,
    });
    this.starTrimMat = new THREE.MeshStandardMaterial({
      color: 0x102c38,
      emissive: 0x39deff,
      emissiveIntensity: 1.85,
      metalness: 0.25,
      roughness: 0.4,
    });

    this.materials.push(
      this.steelMat,
      this.hullMat,
      this.trussMat,
      this.collarMat,
      this.insetMat,
      this.diffuserMat,
      this.starArmorMat,
      this.starBevelMat,
      this.starTrimMat
    );

    const chamber = buildChamberGeometries(isMobile);
    this.bayLightPositions.push(...chamber.bayLightPositions);

    this.addStaticMesh(chamber.hullPanels, this.hullMat, true);
    this.addStaticMesh(chamber.hullBacking, this.insetMat, true);
    this.addStaticMesh(chamber.structuralSteel, this.steelMat, true);
    this.addStaticMesh(chamber.trussBraces, this.trussMat, true);
    this.addStaticMesh(chamber.bulkheadCollars, this.collarMat, true);
    this.addStaticMesh(chamber.lightBayRecesses, this.insetMat, true);

    // Emissive lighting bay diffusers (bloom-eligible, NOT occluders)
    this.geometries.push(chamber.lightBayDiffusers);
    const diffuserMesh = new THREE.Mesh(
      chamber.lightBayDiffusers,
      this.diffuserMat
    );
    diffuserMesh.layers.enable(BLOOM_LAYER);
    this.group.add(diffuserMesh);

    this.buildCoverStars(obstacles);
    this.buildLightShafts(chamber.shaftAnchors);
    this.buildDust(this.dustBaseCount);
  }

  private addStaticMesh(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    isOccluder: boolean
  ): THREE.Mesh {
    this.geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
    if (isOccluder) {
      this.opaqueOccluders.push(mesh);
    }
    return mesh;
  }

  applySteelMaps(maps: SwarmPbrMaps): void {
    const targets = [
      this.steelMat,
      this.hullMat,
      this.trussMat,
      this.collarMat,
    ];
    for (const mat of targets) {
      if (maps.map) mat.map = maps.map;
      if (maps.normalMap) mat.normalMap = maps.normalMap;
      if (maps.roughnessMap) mat.roughnessMap = maps.roughnessMap;
      mat.needsUpdate = true;
    }
    if (maps.normalMap) {
      this.insetMat.normalMap = maps.normalMap;
      this.insetMat.needsUpdate = true;
    }
  }

  applyBlueSteelMaps(maps: SwarmPbrMaps): void {
    if (maps.map) this.starArmorMat.map = maps.map;
    if (maps.normalMap) this.starArmorMat.normalMap = maps.normalMap;
    if (maps.roughnessMap) this.starArmorMat.roughnessMap = maps.roughnessMap;
    this.starArmorMat.needsUpdate = true;
  }

  private buildCoverStars(obstacles: readonly ChamberObstacle[]): void {
    const templates = buildCoverStarTemplates();
    for (const tpl of templates) {
      this.geometries.push(
        tpl.armorGeo,
        tpl.bevelGeo,
        tpl.insetGeo,
        tpl.trimGeo
      );
    }

    const rng = createSeededRng(4242);

    // Group obstacles by template variant and render each layer as an InstancedMesh
    const variantIndices: number[][] = templates.map(() => []);
    for (let i = 0; i < obstacles.length; i++) {
      variantIndices[i % templates.length].push(i);
    }

    const dummy = new THREE.Object3D();

    for (let v = 0; v < templates.length; v++) {
      const indices = variantIndices[v];
      if (indices.length === 0) continue;
      const tpl = templates[v];
      const count = indices.length;

      const armorMesh = new THREE.InstancedMesh(
        tpl.armorGeo,
        this.starArmorMat,
        count
      );
      const bevelMesh = new THREE.InstancedMesh(
        tpl.bevelGeo,
        this.starBevelMat,
        count
      );
      const insetMesh = new THREE.InstancedMesh(
        tpl.insetGeo,
        this.insetMat,
        count
      );
      const trimMesh = new THREE.InstancedMesh(
        tpl.trimGeo,
        this.starTrimMat,
        count
      );
      trimMesh.layers.enable(BLOOM_LAYER);

      for (let k = 0; k < count; k++) {
        const ob = obstacles[indices[k]];
        dummy.position.set(ob.x, ob.y, ob.z);
        dummy.rotation.set(
          rng.next() * Math.PI * 2,
          rng.next() * Math.PI * 2,
          rng.next() * Math.PI * 2
        );
        // Strictly aligned with physics collision sphere radius
        dummy.scale.setScalar(ob.radius);
        dummy.updateMatrix();

        armorMesh.setMatrixAt(k, dummy.matrix);
        bevelMesh.setMatrixAt(k, dummy.matrix);
        insetMesh.setMatrixAt(k, dummy.matrix);
        trimMesh.setMatrixAt(k, dummy.matrix);
      }

      armorMesh.instanceMatrix.needsUpdate = true;
      bevelMesh.instanceMatrix.needsUpdate = true;
      insetMesh.instanceMatrix.needsUpdate = true;
      trimMesh.instanceMatrix.needsUpdate = true;

      armorMesh.computeBoundingSphere();
      bevelMesh.computeBoundingSphere();
      insetMesh.computeBoundingSphere();
      trimMesh.computeBoundingSphere();

      this.group.add(armorMesh, bevelMesh, insetMesh, trimMesh);
      this.opaqueOccluders.push(armorMesh, bevelMesh, insetMesh);
      this.coverStarMeshes.push(armorMesh);
    }
  }

  private buildLightShafts(anchors: readonly LightShaftAnchor[]): void {
    const downAxis = new THREE.Vector3(0, -1, 0);
    const dir = new THREE.Vector3();

    for (const anchor of anchors) {
      const length = anchor.start.distanceTo(anchor.end);
      const shaftGeo = new THREE.CylinderGeometry(
        anchor.sourceRadius,
        anchor.terminalRadius,
        length,
        24,
        1,
        true
      );
      this.geometries.push(shaftGeo);

      const uniforms = {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(anchor.color) },
        uOpacity: { value: anchor.opacity * 1.65 },
        uMotionScale: { value: this.reducedMotion ? 0 : 1 },
      };
      this.shaftUniforms.push(uniforms);

      const mat = new THREE.ShaderMaterial({
        vertexShader: LIGHT_SHAFT_VERT,
        fragmentShader: LIGHT_SHAFT_FRAG,
        uniforms,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      this.materials.push(mat);

      const mesh = new THREE.Mesh(shaftGeo, mat);
      dir.subVectors(anchor.end, anchor.start).normalize();
      mesh.quaternion.setFromUnitVectors(downAxis, dir);
      mesh.position.copy(anchor.start).lerp(anchor.end, 0.5);

      this.group.add(mesh);
      this.shaftMeshes.push(mesh);
      this.maskHiddenObjects.push(mesh);
    }
  }

  private buildDust(count: number): void {
    const rng = createSeededRng(9001);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const drifts = new Float32Array(count * 3);
    const brightness = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (rng.next() - 0.5) * 102;
      positions[i3 + 1] = (rng.next() - 0.5) * 68;
      positions[i3 + 2] = (rng.next() - 0.5) * 136;

      seeds[i] = rng.next();
      sizes[i] = 0.65 + rng.next() * 1.15;
      drifts[i3] = (rng.next() - 0.5) * 0.9;
      drifts[i3 + 1] = (rng.next() - 0.5) * 0.7;
      drifts[i3 + 2] = (rng.next() - 0.5) * 0.9;
      brightness[i] = rng.next() < 0.16 ? 0.75 + rng.next() * 0.25 : rng.next() * 0.3;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 3));
    geo.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uMotionScale: { value: this.reducedMotion ? 0 : 1 },
      uBaseColor: { value: new THREE.Color(0x6e90a8) },
      uBrightColor: { value: new THREE.Color(0xbce6f7) },
    };
    this.dustUniforms = uniforms;

    const mat = new THREE.ShaderMaterial({
      vertexShader: ION_DUST_VERT,
      fragmentShader: ION_DUST_FRAG,
      uniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.geometries.push(geo);
    this.materials.push(mat);

    this.dustPoints = new THREE.Points(geo, mat);
    this.group.add(this.dustPoints);
    this.maskHiddenObjects.push(this.dustPoints);
  }

  setPixelRatio(dpr: number): void {
    if (this.dustUniforms) {
      this.dustUniforms.uPixelRatio.value = dpr;
    }
  }

  setDustScale(fraction: number): void {
    if (!this.dustPoints) return;
    const drawCount = Math.max(
      120,
      Math.floor(this.dustBaseCount * Math.max(0.2, Math.min(1, fraction)))
    );
    this.dustPoints.geometry.setDrawRange(0, drawCount);
  }

  setShaftCount(limit: number): void {
    for (let i = 0; i < this.shaftMeshes.length; i++) {
      this.shaftMeshes[i].visible = i < limit;
    }
  }

  update(time: number): void {
    for (let i = 0; i < this.shaftUniforms.length; i++) {
      this.shaftUniforms[i].uTime.value = time;
    }
    if (this.dustUniforms) {
      this.dustUniforms.uTime.value = time;
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.opaqueOccluders.length = 0;
    this.maskHiddenObjects.length = 0;
    this.coverStarMeshes.length = 0;
    this.shaftMeshes.length = 0;
  }
}
