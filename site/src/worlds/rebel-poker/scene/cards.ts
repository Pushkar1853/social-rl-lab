import * as THREE from 'three';
import { canRevealAiCards } from '../game/selectors';
import type { Card, GameState } from '../game/types';
import { animateCardDeal, animateCardFlip } from './animations';
import { CardTextureCache } from './cardAtlas';
import { TABLE_SURFACE_Y } from './table';

const CARD_W = 0.27;
const CARD_H = 0.38;
const CARD_THICK = 0.0055;
const CARD_RADIUS = 0.014;

/**
 * Creates a rounded-corner playing card geometry lying in the XZ plane:
 * Group 0: cream paper edge
 * Group 1: front (+Y) face with exact [0, 1] planar UVs
 * Group 2: back (-Y) face with exact [0, 1] planar UVs
 */
function createRoundedCardGeometry(
  width: number,
  height: number,
  thickness: number,
  radius: number
): THREE.BufferGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.4, hh * 0.4);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  shape.closePath();

  // Thin beveled edge body
  const edgeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  edgeGeo.rotateX(-Math.PI / 2);
  edgeGeo.translate(0, -thickness / 2, 0);

  // Planar front (+Y) cap
  const frontGeo = new THREE.ShapeGeometry(shape, 8);
  frontGeo.rotateX(-Math.PI / 2);
  frontGeo.translate(0, thickness / 2 + 0.00095, 0);
  const fPos = frontGeo.getAttribute('position');
  const fUv = new Float32Array(fPos.count * 2);
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    fUv[i * 2] = (x + hw) / width;
    // Top of card is -Z, bottom of card is +Z
    fUv[i * 2 + 1] = 1 - (z + hh) / height;
  }
  frontGeo.setAttribute('uv', new THREE.BufferAttribute(fUv, 2));

  // Planar back (-Y) cap
  const backGeo = new THREE.ShapeGeometry(shape, 8);
  backGeo.rotateX(Math.PI / 2);
  backGeo.translate(0, -(thickness / 2 + 0.00095), 0);
  const bPos = backGeo.getAttribute('position');
  const bUv = new Float32Array(bPos.count * 2);
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const z = bPos.getZ(i);
    bUv[i * 2] = 1 - (x + hw) / width;
    bUv[i * 2 + 1] = 1 - (z + hh) / height;
  }
  backGeo.setAttribute('uv', new THREE.BufferAttribute(bUv, 2));

  // Merge non-indexed geometries into a single multi-group BufferGeometry
  const parts = [edgeGeo.toNonIndexed(), frontGeo.toNonIndexed(), backGeo.toNonIndexed()];
  let totalVerts = 0;
  for (const p of parts) totalVerts += p.getAttribute('position').count;

  const mergedPos = new Float32Array(totalVerts * 3);
  const mergedNorm = new Float32Array(totalVerts * 3);
  const mergedUv = new Float32Array(totalVerts * 2);

  const merged = new THREE.BufferGeometry();
  let offset = 0;
  parts.forEach((p, groupIdx) => {
    const count = p.getAttribute('position').count;
    mergedPos.set(p.getAttribute('position').array as Float32Array, offset * 3);
    mergedNorm.set(p.getAttribute('normal').array as Float32Array, offset * 3);
    const uvAttr = p.getAttribute('uv');
    if (uvAttr) {
      mergedUv.set(uvAttr.array as Float32Array, offset * 2);
    }
    merged.addGroup(offset, count, groupIdx);
    offset += count;
    p.dispose();
  });

  edgeGeo.dispose();
  frontGeo.dispose();
  backGeo.dispose();

  merged.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  return merged;
}

interface CardSlot {
  readonly mesh: THREE.Mesh;
  readonly frontMat: THREE.MeshStandardMaterial;
  readonly backMat: THREE.MeshStandardMaterial;
  readonly edgeMat: THREE.MeshStandardMaterial;
  assignedCard: Card | null;
  faceUp: boolean;
}

export interface TableCardsController {
  readonly group: THREE.Group;
  readonly syncState: (state: GameState, reducedMotion: boolean) => void;
  readonly setHoverNdc: (
    ndcX: number | null,
    ndcY: number | null,
    camera: THREE.Camera
  ) => void;
  readonly setPeeking: (peeking: boolean) => void;
  readonly update: (dt: number) => void;
  readonly isOwnedTexture: (tex: THREE.Texture) => boolean;
  readonly dispose: () => void;
}

export function createTableCards(
  isMobile: boolean,
  maxAnisotropy: number
): TableCardsController {
  const group = new THREE.Group();
  const cache = new CardTextureCache(isMobile, maxAnisotropy);
  const geo = createRoundedCardGeometry(CARD_W, CARD_H, CARD_THICK, CARD_RADIUS);

  const makeSlot = (parent: THREE.Object3D): CardSlot => {
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xe3d6bb,
      roughness: 0.84,
      metalness: 0,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: cache.backTexture,
      roughness: 0.78,
      metalness: 0,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: cache.backTexture,
      roughness: 0.8,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(geo, [edgeMat, frontMat, backMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    parent.add(mesh);
    return {
      mesh,
      frontMat,
      backMat,
      edgeMat,
      assignedCard: null,
      faceUp: false,
    };
  };

  // First-person foreground hole-card fan rig
  const fanRig = new THREE.Group();
  const FAN_BASE_Y = TABLE_SURFACE_Y + 0.19;
  const FAN_BASE_Z = 1.04;
  const FAN_BASE_TILT = 0.62; // ~35.5 deg toward camera so vintage indices & court art shine
  fanRig.position.set(0, FAN_BASE_Y, FAN_BASE_Z);
  fanRig.rotation.set(FAN_BASE_TILT, 0, 0);
  group.add(fanRig);

  const visitorSlots: [CardSlot, CardSlot] = [
    makeSlot(fanRig),
    makeSlot(fanRig),
  ];
  const aiSlots: [CardSlot, CardSlot] = [makeSlot(group), makeSlot(group)];
  const boardSlots: CardSlot[] = [
    makeSlot(group),
    makeSlot(group),
    makeSlot(group),
    makeSlot(group),
    makeSlot(group),
  ];

  // Stacked vintage blue-backed deck sitting on the left of the playing surface
  const deckGeo = createRoundedCardGeometry(CARD_W, CARD_H, 0.056, CARD_RADIUS);
  const deckEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xdccfae,
    roughness: 0.88,
    metalness: 0,
  });
  const deckBackMat = new THREE.MeshStandardMaterial({
    map: cache.backTexture,
    roughness: 0.8,
    metalness: 0,
  });
  const deckMesh = new THREE.Mesh(deckGeo, [
    deckEdgeMat,
    deckBackMat,
    deckBackMat,
  ]);
  deckMesh.position.set(-1.14, TABLE_SURFACE_Y + 0.029, -0.08);
  deckMesh.rotation.y = 0.09;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let hoverPeeking = false;
  let manualPeeking = false;
  let peekProgress = 0;

  let lastHandId = -1;
  let lastBoardCount = 0;
  let lastAiRevealed = false;

  const setHoverNdc = (
    ndcX: number | null,
    ndcY: number | null,
    camera: THREE.Camera
  ) => {
    if (ndcX === null || ndcY === null) {
      hoverPeeking = false;
      return;
    }
    pointerNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(
      [visitorSlots[0].mesh, visitorSlots[1].mesh],
      false
    );
    hoverPeeking = hits.length > 0;
  };

  const setPeeking = (peeking: boolean) => {
    manualPeeking = peeking;
  };

  const update = (dt: number) => {
    const target = hoverPeeking || manualPeeking ? 1 : 0;
    const rate = 1 - Math.exp(-10 * dt);
    peekProgress += (target - peekProgress) * rate;
    fanRig.position.y = FAN_BASE_Y + peekProgress * 0.075;
    fanRig.position.z = FAN_BASE_Z + peekProgress * 0.06;
    fanRig.rotation.x = FAN_BASE_TILT + peekProgress * 0.16;
  };

  const syncState = (state: GameState, reducedMotion: boolean) => {
    const isFirstSync = lastHandId === -1;
    const isNewHand = state.handId !== lastHandId;
    const animateNewDeal = isNewHand && !isFirstSync;
    const revealAi = canRevealAiCards(state);
    const winningSet = new Set(state.result?.winningCards ?? []);

    // Collect currently visible cards so LRU cache never evicts active cards
    const pinned = new Set<Card>();
    for (const c of state.players[0].hole) pinned.add(c);
    for (const c of state.board) pinned.add(c);
    if (revealAi) {
      for (const c of state.players[1].hole) pinned.add(c);
    }

    // Visitor first-person hole-card fan (local coordinates inside fanRig)
    const fanLocalPositions: ReadonlyArray<readonly [number, number, number, number]> = [
      [-0.095, 0.0, 0.0, 0.19],
      [0.095, 0.008, 0.012, -0.19],
    ];
    for (let i = 0; i < 2; i++) {
      const slot = visitorSlots[i];
      const card = state.players[0].hole[i] ?? null;
      if (card === null) {
        slot.mesh.visible = false;
        continue;
      }
      slot.mesh.visible = true;
      if (slot.assignedCard !== card) {
        slot.assignedCard = card;
        slot.frontMat.map = cache.getFaceTexture(card, pinned);
        slot.frontMat.needsUpdate = true;
      }
      const [lx, ly, lz, rotY] = fanLocalPositions[i];
      slot.mesh.rotation.set(0, rotY, 0);
      const isWin = winningSet.has(card);
      slot.frontMat.emissive.setHex(isWin ? 0xc69642 : 0x000000);
      slot.frontMat.emissiveIntensity = isWin ? 0.14 : 0;

      if (animateNewDeal) {
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.1, 0.05, -0.95),
          new THREE.Vector3(lx, ly, lz),
          i * 0.11,
          reducedMotion
        );
      } else {
        slot.mesh.position.set(lx, ly, lz);
      }
    }

    // AI opponent hole cards: STRICTLY NEVER bind face texture unless revealAi === true
    const aiPositions: ReadonlyArray<readonly [number, number, number, number]> = [
      [-0.155, TABLE_SURFACE_Y + 0.01, -0.7, -0.05],
      [0.155, TABLE_SURFACE_Y + 0.012, -0.7, 0.05],
    ];
    for (let i = 0; i < 2; i++) {
      const slot = aiSlots[i];
      const card = state.players[1].hole[i] ?? null;
      if (card === null) {
        slot.mesh.visible = false;
        continue;
      }
      slot.mesh.visible = true;
      const [tx, ty, tz, rotY] = aiPositions[i];

      if (revealAi) {
        if (slot.assignedCard !== card || !slot.faceUp) {
          slot.assignedCard = card;
          slot.faceUp = true;
          slot.frontMat.map = cache.getFaceTexture(card, pinned);
          slot.frontMat.needsUpdate = true;
          if (!lastAiRevealed) {
            animateCardFlip(slot.mesh, true, reducedMotion);
          } else {
            slot.mesh.rotation.set(0, rotY, 0);
          }
        }
        const isWin = winningSet.has(card);
        slot.frontMat.emissive.setHex(isWin ? 0xc69642 : 0x000000);
        slot.frontMat.emissiveIntensity = isWin ? 0.14 : 0;
      } else {
        // Bind back texture to BOTH sides so private AI cards can never leak
        if (slot.faceUp || slot.assignedCard !== null) {
          slot.assignedCard = null;
          slot.faceUp = false;
          slot.frontMat.map = cache.backTexture;
          slot.frontMat.needsUpdate = true;
          slot.frontMat.emissive.setHex(0x000000);
          slot.frontMat.emissiveIntensity = 0;
        }
        slot.mesh.rotation.set(0, rotY, Math.PI);
      }

      if (animateNewDeal) {
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.14, TABLE_SURFACE_Y + 0.08, -0.08),
          new THREE.Vector3(tx, ty, tz),
          0.06 + i * 0.11,
          reducedMotion
        );
      } else {
        slot.mesh.position.set(tx, ty, tz);
      }
    }

    // Community board cards (up to 5)
    for (let i = 0; i < 5; i++) {
      const slot = boardSlots[i];
      const card = state.board[i] ?? null;
      if (card === null) {
        slot.mesh.visible = false;
        slot.assignedCard = null;
        continue;
      }
      slot.mesh.visible = true;
      const isNewlyRevealed = isNewHand || i >= lastBoardCount;
      if (slot.assignedCard !== card) {
        slot.assignedCard = card;
        slot.frontMat.map = cache.getFaceTexture(card, pinned);
        slot.frontMat.needsUpdate = true;
      }
      const tx = (i - 2) * 0.315;
      const ty = TABLE_SURFACE_Y + 0.008;
      const tz = -0.04;
      slot.mesh.rotation.set(0, (i - 2) * 0.008, 0);
      const isWin = winningSet.has(card);
      slot.frontMat.emissive.setHex(isWin ? 0xc69642 : 0x000000);
      slot.frontMat.emissiveIntensity = isWin ? 0.15 : 0;

      if (isNewlyRevealed) {
        const delay = i < 3 && lastBoardCount === 0 ? i * 0.09 : 0;
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.14, TABLE_SURFACE_Y + 0.09, -0.08),
          new THREE.Vector3(tx, ty, tz),
          delay,
          reducedMotion
        );
      } else {
        slot.mesh.position.set(tx, ty, tz);
      }
    }

    lastHandId = state.handId;
    lastBoardCount = state.board.length;
    lastAiRevealed = revealAi;
  };

  return {
    group,
    syncState,
    setHoverNdc,
    setPeeking,
    update,
    isOwnedTexture: (tex: THREE.Texture) => cache.isOwned(tex),
    dispose: () => {
      cache.dispose();
    },
  };
}
