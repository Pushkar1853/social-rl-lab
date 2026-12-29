import * as THREE from 'three';
import type { Card, GameState } from '../game/types';
import { canRevealAiCards } from '../game/selectors';
import { animateCardDeal, animateCardFlip } from './animations';
import { CardTextureCache } from './cardAtlas';
import { TABLE_SURFACE_Y } from './table';

const CARD_W = 0.27;
const CARD_H = 0.38;
const CARD_THICK = 0.005;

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
  readonly dispose: () => void;
}

export function createTableCards(): TableCardsController {
  const group = new THREE.Group();
  const cache = new CardTextureCache();
  const geo = new THREE.BoxGeometry(CARD_W, CARD_THICK, CARD_H);

  const makeSlot = (): CardSlot => {
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xe6decb,
      roughness: 0.65,
      metalness: 0.02,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: cache.backTexture,
      roughness: 0.42,
      metalness: 0.04,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: cache.backTexture,
      roughness: 0.46,
      metalness: 0.05,
    });
    // BoxGeometry material order: [+x, -x, +y (top/front), -y (bottom/back), +z, -z]
    const mesh = new THREE.Mesh(geo, [
      edgeMat,
      edgeMat,
      frontMat,
      backMat,
      edgeMat,
      edgeMat,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    group.add(mesh);
    return {
      mesh,
      frontMat,
      backMat,
      edgeMat,
      assignedCard: null,
      faceUp: false,
    };
  };

  const visitorSlots: [CardSlot, CardSlot] = [makeSlot(), makeSlot()];
  const aiSlots: [CardSlot, CardSlot] = [makeSlot(), makeSlot()];
  const boardSlots: CardSlot[] = [
    makeSlot(),
    makeSlot(),
    makeSlot(),
    makeSlot(),
    makeSlot(),
  ];

  // Subtle brass-trimmed card deck sitting to the left of the community board
  const deckMesh = new THREE.Mesh(
    new THREE.BoxGeometry(CARD_W, 0.055, CARD_H),
    new THREE.MeshStandardMaterial({
      map: cache.backTexture,
      roughness: 0.55,
      metalness: 0.04,
    })
  );
  deckMesh.position.set(-1.12, TABLE_SURFACE_Y + 0.028, -0.08);
  deckMesh.rotation.y = 0.08;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  let lastHandId = -1;
  let lastBoardCount = 0;
  let lastAiRevealed = false;

  const syncState = (state: GameState, reducedMotion: boolean) => {
    const isNewHand = state.handId !== lastHandId;
    const revealAi = canRevealAiCards(state);
    const winningSet = new Set(state.result?.winningCards ?? []);

    // Visitor hole cards: face-up, tilted slightly toward the visitor camera
    const visitorPositions: Array<[number, number, number, number]> = [
      [-0.155, TABLE_SURFACE_Y + 0.022, 0.66, 0.06],
      [0.155, TABLE_SURFACE_Y + 0.024, 0.66, -0.06],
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
        slot.frontMat.map = cache.getFaceTexture(card);
        slot.frontMat.needsUpdate = true;
      }
      const [tx, ty, tz, rotY] = visitorPositions[i];
      slot.mesh.rotation.set(0.14, rotY, 0);
      slot.frontMat.emissive.setHex(winningSet.has(card) ? 0x10b981 : 0x000000);
      slot.frontMat.emissiveIntensity = winningSet.has(card) ? 0.18 : 0;

      if (isNewHand) {
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.12, TABLE_SURFACE_Y + 0.08, -0.08),
          new THREE.Vector3(tx, ty, tz),
          i * 0.12,
          reducedMotion
        );
      } else {
        slot.mesh.position.set(tx, ty, tz);
      }
    }

    // AI opponent hole cards: NEVER bind face texture unless revealAi is strictly true
    const aiPositions: Array<[number, number, number, number]> = [
      [-0.15, TABLE_SURFACE_Y + 0.012, -0.68, -0.05],
      [0.15, TABLE_SURFACE_Y + 0.014, -0.68, 0.05],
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
          slot.frontMat.map = cache.getFaceTexture(card);
          slot.frontMat.needsUpdate = true;
          if (!lastAiRevealed) {
            animateCardFlip(slot.mesh, true, reducedMotion);
          } else {
            slot.mesh.rotation.set(0, rotY, 0);
          }
        }
        slot.frontMat.emissive.setHex(winningSet.has(card) ? 0x10b981 : 0x000000);
        slot.frontMat.emissiveIntensity = winningSet.has(card) ? 0.18 : 0;
      } else {
        // Strictly keep back texture on BOTH sides so card face can never leak during animation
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

      if (isNewHand) {
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.12, TABLE_SURFACE_Y + 0.08, -0.08),
          new THREE.Vector3(tx, ty, tz),
          0.06 + i * 0.12,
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
        slot.frontMat.map = cache.getFaceTexture(card);
        slot.frontMat.needsUpdate = true;
      }
      const tx = (i - 2) * 0.315;
      const ty = TABLE_SURFACE_Y + 0.01;
      const tz = -0.03;
      slot.mesh.rotation.set(0, 0, 0);
      slot.frontMat.emissive.setHex(winningSet.has(card) ? 0x10b981 : 0x000000);
      slot.frontMat.emissiveIntensity = winningSet.has(card) ? 0.2 : 0;

      if (isNewlyRevealed) {
        const delay = i < 3 && lastBoardCount === 0 ? i * 0.09 : 0;
        animateCardDeal(
          slot.mesh,
          new THREE.Vector3(-1.12, TABLE_SURFACE_Y + 0.09, -0.08),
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
    dispose: () => {
      cache.dispose();
    },
  };
}
