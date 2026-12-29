import * as THREE from 'three';
import type { ChamberObstacle } from '../../worlds/s3/simulation/swarmPhysics';
import { createSeededRng } from '../../worlds/s3/simulation/seededRandom';
import { LIGHT_SHAFT_FRAG, LIGHT_SHAFT_VERT } from './shaders';

export class BattleRoom {
  readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly shaftUniforms: Array<{ uTime: { value: number } }> = [];
  private dustPoints: THREE.Points | null = null;
  private dustBaseCount: number;

  constructor(
    obstacles: readonly ChamberObstacle[],
    isMobile: boolean
  ) {
    this.dustBaseCount = isMobile ? 300 : 1200;
    this.buildPerimeterRibs();
    this.buildLongitudinalRails();
    this.buildObstacles(obstacles);
    this.buildLightShafts();
    this.buildDust(this.dustBaseCount);
  }

  private buildPerimeterRibs(): void {
    const ribMat = new THREE.LineBasicMaterial({
      color: 0x142938,
      transparent: true,
      opacity: 0.68,
    });
    this.materials.push(ribMat);

    // Sparse octagonal perimeter ribs spanning z from -74 to +74
    const rx = 55;
    const ry = 38;
    const oct = [
      [0.42 * rx, ry],
      [rx, 0.42 * ry],
      [rx, -0.42 * ry],
      [0.42 * rx, -ry],
      [-0.42 * rx, -ry],
      [-rx, -0.42 * ry],
      [-rx, 0.42 * ry],
      [-0.42 * rx, ry],
      [0.42 * rx, ry],
    ];

    const zPositions = [-72, -48, -24, 0, 24, 48, 72];
    const verts: number[] = [];
    for (const z of zPositions) {
      for (let i = 0; i < oct.length - 1; i++) {
        verts.push(oct[i][0], oct[i][1], z, oct[i + 1][0], oct[i + 1][1], z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    this.geometries.push(geo);
    this.group.add(new THREE.LineSegments(geo, ribMat));

    // Distant recessed aperture frame at the far wall (z = -74)
    const apertureMat = new THREE.LineBasicMaterial({
      color: 0x233948,
      transparent: true,
      opacity: 0.55,
    });
    this.materials.push(apertureMat);
    const apVerts: number[] = [];
    const scale = 0.45;
    for (let i = 0; i < oct.length - 1; i++) {
      apVerts.push(
        oct[i][0] * scale,
        oct[i][1] * scale,
        -74,
        oct[i + 1][0] * scale,
        oct[i + 1][1] * scale,
        -74
      );
    }
    const apGeo = new THREE.BufferGeometry();
    apGeo.setAttribute('position', new THREE.Float32BufferAttribute(apVerts, 3));
    this.geometries.push(apGeo);
    this.group.add(new THREE.LineSegments(apGeo, apertureMat));
  }

  private buildLongitudinalRails(): void {
    const railMat = new THREE.LineBasicMaterial({
      color: 0x142938,
      transparent: true,
      opacity: 0.45,
    });
    this.materials.push(railMat);

    const rx = 55;
    const ry = 38;
    const corners = [
      [0.42 * rx, ry],
      [rx, 0.42 * ry],
      [rx, -0.42 * ry],
      [0.42 * rx, -ry],
      [-0.42 * rx, -ry],
      [-rx, -0.42 * ry],
      [-rx, 0.42 * ry],
      [-0.42 * rx, ry],
    ];

    // Interrupted longitudinal segments for zero-gravity scale cues
    const segments: Array<[number, number]> = [
      [-72, -52],
      [-40, -18],
      [-6, 18],
      [30, 56],
    ];
    const verts: number[] = [];
    for (const [cx, cy] of corners) {
      for (const [z0, z1] of segments) {
        verts.push(cx, cy, z0, cx, cy, z1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    this.geometries.push(geo);
    this.group.add(new THREE.LineSegments(geo, railMat));
  }

  private buildObstacles(obstacles: readonly ChamberObstacle[]): void {
    const obGeo = new THREE.IcosahedronGeometry(1, 0);
    const obMat = new THREE.MeshStandardMaterial({
      color: 0x091726,
      roughness: 0.78,
      metalness: 0.25,
      flatShading: true,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x1c3a50,
      transparent: true,
      opacity: 0.45,
    });
    const edgeGeo = new THREE.EdgesGeometry(obGeo);

    this.geometries.push(obGeo, edgeGeo);
    this.materials.push(obMat, edgeMat);

    const rng = createSeededRng(4242);
    for (const ob of obstacles) {
      const holder = new THREE.Group();
      holder.position.set(ob.x, ob.y, ob.z);
      holder.rotation.set(rng.next() * 3, rng.next() * 3, rng.next() * 3);
      holder.scale.set(
        ob.radius * (0.85 + rng.next() * 0.45),
        ob.radius * (0.75 + rng.next() * 0.45),
        ob.radius * (0.9 + rng.next() * 0.5)
      );

      const mesh = new THREE.Mesh(obGeo, obMat);
      const wire = new THREE.LineSegments(edgeGeo, edgeMat);
      holder.add(mesh, wire);
      this.group.add(holder);
    }
  }

  private buildLightShafts(): void {
    const shaftGeo = new THREE.CylinderGeometry(2.5, 11, 78, 14, 1, true);
    this.geometries.push(shaftGeo);

    const specs = [
      { pos: [18, 22, -28], rot: [0.22, 0, -0.34], opacity: 0.065 },
      { pos: [-22, 24, -42], rot: [0.18, 0, 0.28], opacity: 0.05 },
      { pos: [34, 18, 4], rot: [-0.14, 0, -0.25], opacity: 0.055 },
      { pos: [4, 28, -56], rot: [0.25, 0, 0.1], opacity: 0.045 },
    ];

    for (const s of specs) {
      const uniforms = {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#218BFF') },
        uOpacity: { value: s.opacity },
      };
      this.shaftUniforms.push(uniforms);

      const mat = new THREE.ShaderMaterial({
        vertexShader: LIGHT_SHAFT_VERT,
        fragmentShader: LIGHT_SHAFT_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      this.materials.push(mat);

      const mesh = new THREE.Mesh(shaftGeo, mat);
      mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
      mesh.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      this.group.add(mesh);
    }
  }

  private buildDust(count: number): void {
    const rng = createSeededRng(9001);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (rng.next() - 0.5) * 108;
      positions[i3 + 1] = (rng.next() - 0.5) * 72;
      positions[i3 + 2] = (rng.next() - 0.5) * 144;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x7cb8d8,
      size: 0.24,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.geometries.push(geo);
    this.materials.push(mat);

    this.dustPoints = new THREE.Points(geo, mat);
    this.group.add(this.dustPoints);
  }

  setDustScale(fraction: number): void {
    if (!this.dustPoints) return;
    const drawCount = Math.max(
      80,
      Math.floor(this.dustBaseCount * Math.max(0.2, Math.min(1, fraction)))
    );
    this.dustPoints.geometry.setDrawRange(0, drawCount);
  }

  update(time: number): void {
    for (const u of this.shaftUniforms) {
      u.uTime.value = time;
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}
