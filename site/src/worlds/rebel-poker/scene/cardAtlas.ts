import * as THREE from 'three';
import { cardRank, cardSuit, isRedSuit, RANK_CHARS, type SuitIndex } from '../game/cards';
import type { Card } from '../game/types';

function drawSuitPath(
  ctx: CanvasRenderingContext2D,
  suit: SuitIndex,
  cx: number,
  cy: number,
  size: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();

  if (suit === 1) {
    // Diamond
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.25, -size * 0.25, size * 0.78, 0);
    ctx.quadraticCurveTo(size * 0.25, size * 0.25, 0, size);
    ctx.quadraticCurveTo(-size * 0.25, size * 0.25, -size * 0.78, 0);
    ctx.quadraticCurveTo(-size * 0.25, -size * 0.25, 0, -size);
  } else if (suit === 2) {
    // Heart
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(-size * 1.15, size * 0.15, -size * 1.05, -size * 0.85, -size * 0.45, -size * 0.85);
    ctx.bezierCurveTo(-size * 0.12, -size * 0.85, 0, -size * 0.45, 0, -size * 0.35);
    ctx.bezierCurveTo(0, -size * 0.45, size * 0.12, -size * 0.85, size * 0.45, -size * 0.85);
    ctx.bezierCurveTo(size * 1.05, -size * 0.85, size * 1.15, size * 0.15, 0, size * 0.92);
  } else if (suit === 3) {
    // Spade
    ctx.moveTo(0, -size * 0.95);
    ctx.bezierCurveTo(size * 1.05, -size * 0.1, size * 1.02, size * 0.58, size * 0.42, size * 0.58);
    ctx.bezierCurveTo(size * 0.18, size * 0.58, size * 0.08, size * 0.4, 0.08 * size, size * 0.34);
    ctx.lineTo(size * 0.26, size * 0.92);
    ctx.lineTo(-size * 0.26, size * 0.92);
    ctx.lineTo(-0.08 * size, size * 0.34);
    ctx.bezierCurveTo(-size * 0.08, size * 0.4, -size * 0.18, size * 0.58, -size * 0.42, size * 0.58);
    ctx.bezierCurveTo(-size * 1.02, size * 0.58, -size * 1.05, -size * 0.1, 0, -size * 0.95);
  } else {
    // Club
    const r = size * 0.4;
    ctx.arc(0, -size * 0.42, r, 0, Math.PI * 2);
    ctx.moveTo(-size * 0.42 + r, size * 0.14);
    ctx.arc(-size * 0.42, size * 0.14, r, 0, Math.PI * 2);
    ctx.moveTo(size * 0.42 + r, size * 0.14);
    ctx.arc(size * 0.42, size * 0.14, r, 0, Math.PI * 2);
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.26, size * 0.92);
    ctx.lineTo(-size * 0.26, size * 0.92);
    ctx.closePath();
  }

  ctx.fill();
  ctx.restore();
}

const PIP_LAYOUTS: Record<number, ReadonlyArray<[number, number, boolean?]>> = {
  0: [
    [0.5, 0.24],
    [0.5, 0.76, true],
  ], // 2
  1: [
    [0.5, 0.22],
    [0.5, 0.5],
    [0.5, 0.78, true],
  ], // 3
  2: [
    [0.34, 0.24],
    [0.66, 0.24],
    [0.34, 0.76, true],
    [0.66, 0.76, true],
  ], // 4
  3: [
    [0.34, 0.24],
    [0.66, 0.24],
    [0.5, 0.5],
    [0.34, 0.76, true],
    [0.66, 0.76, true],
  ], // 5
  4: [
    [0.34, 0.23],
    [0.66, 0.23],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.34, 0.77, true],
    [0.66, 0.77, true],
  ], // 6
  5: [
    [0.34, 0.22],
    [0.66, 0.22],
    [0.5, 0.36],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.34, 0.78, true],
    [0.66, 0.78, true],
  ], // 7
  6: [
    [0.34, 0.22],
    [0.66, 0.22],
    [0.5, 0.36],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.5, 0.64, true],
    [0.34, 0.78, true],
    [0.66, 0.78, true],
  ], // 8
  7: [
    [0.34, 0.2],
    [0.66, 0.2],
    [0.34, 0.4],
    [0.66, 0.4],
    [0.5, 0.5],
    [0.34, 0.6, true],
    [0.66, 0.6, true],
    [0.34, 0.8, true],
    [0.66, 0.8, true],
  ], // 9
  8: [
    [0.34, 0.2],
    [0.66, 0.2],
    [0.5, 0.31],
    [0.34, 0.41],
    [0.66, 0.41],
    [0.34, 0.59, true],
    [0.66, 0.59, true],
    [0.5, 0.69, true],
    [0.34, 0.8, true],
    [0.66, 0.8, true],
  ], // T
};

function drawGeometricCourt(
  ctx: CanvasRenderingContext2D,
  rank: number,
  suit: SuitIndex,
  ink: string,
  w: number,
  h: number
): void {
  const padX = w * 0.22;
  const padY = h * 0.19;
  const bw = w - padX * 2;
  const bh = h - padY * 2;

  ctx.save();
  ctx.strokeStyle = '#c5a468';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(padX, padY, bw, bh);

  // Subtle geometric diamond backdrop
  ctx.fillStyle = isRedSuit(suit) ? 'rgba(185, 28, 28, 0.08)' : 'rgba(17, 24, 39, 0.08)';
  ctx.beginPath();
  ctx.moveTo(w / 2, padY + 12);
  ctx.lineTo(padX + bw - 10, h / 2);
  ctx.lineTo(w / 2, padY + bh - 12);
  ctx.lineTo(padX + 10, h / 2);
  ctx.closePath();
  ctx.fill();

  // Crown / chevron emblem by court rank (J=9, Q=10, K=11)
  ctx.fillStyle = '#b9934c';
  const crownY = h * 0.34;
  ctx.beginPath();
  if (rank === 11) {
    // King 3-point crown
    ctx.moveTo(w * 0.34, crownY + 26);
    ctx.lineTo(w * 0.32, crownY - 6);
    ctx.lineTo(w * 0.42, crownY + 8);
    ctx.lineTo(w * 0.5, crownY - 14);
    ctx.lineTo(w * 0.58, crownY + 8);
    ctx.lineTo(w * 0.68, crownY - 6);
    ctx.lineTo(w * 0.66, crownY + 26);
  } else if (rank === 10) {
    // Queen coronet
    ctx.moveTo(w * 0.36, crownY + 22);
    ctx.lineTo(w * 0.38, crownY);
    ctx.lineTo(w * 0.5, crownY - 12);
    ctx.lineTo(w * 0.62, crownY);
    ctx.lineTo(w * 0.64, crownY + 22);
  } else {
    // Jack shield crest
    ctx.moveTo(w * 0.38, crownY - 6);
    ctx.lineTo(w * 0.62, crownY - 6);
    ctx.lineTo(w * 0.62, crownY + 14);
    ctx.lineTo(w * 0.5, crownY + 26);
    ctx.lineTo(w * 0.38, crownY + 14);
  }
  ctx.closePath();
  ctx.fill();

  // Central suit emblem
  ctx.fillStyle = ink;
  drawSuitPath(ctx, suit, w / 2, h * 0.58, 30);

  // Subtle mirrored hairline divider
  ctx.strokeStyle = 'rgba(185, 147, 76, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 12, h * 0.46);
  ctx.lineTo(padX + bw - 12, h * 0.46);
  ctx.stroke();

  ctx.restore();
}

export class CardTextureCache {
  private readonly faces = new Map<Card, THREE.CanvasTexture>();
  public readonly backTexture: THREE.CanvasTexture;

  constructor() {
    this.backTexture = this.createBackTexture();
  }

  public getFaceTexture(card: Card): THREE.CanvasTexture {
    const cached = this.faces.get(card);
    if (cached) return cached;

    const w = 256;
    const h = 360;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Ivory stock background with subtle paper border
    ctx.fillStyle = '#F5F0E3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#DDD3BE';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    const rank = cardRank(card);
    const suit = cardSuit(card);
    const ink = isRedSuit(suit) ? '#B91C1C' : '#111827';
    const rankStr = RANK_CHARS[rank] === 'T' ? '10' : RANK_CHARS[rank];

    // Mirrored top-left & bottom-right corners
    const drawCorner = (flipped: boolean) => {
      ctx.save();
      if (flipped) {
        ctx.translate(w, h);
        ctx.rotate(Math.PI);
      }
      ctx.fillStyle = ink;
      ctx.font = '700 38px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(rankStr, 30, 18);
      drawSuitPath(ctx, suit, 30, 74, 13);
      ctx.restore();
    };
    drawCorner(false);
    drawCorner(true);

    // Center artwork: Ace, Court (J/Q/K), or traditional pip placement
    ctx.fillStyle = ink;
    if (rank === 12) {
      drawSuitPath(ctx, suit, w / 2, h / 2, 46);
    } else if (rank >= 9 && rank <= 11) {
      drawGeometricCourt(ctx, rank, suit, ink, w, h);
    } else {
      const pips = PIP_LAYOUTS[rank] ?? [];
      for (const [px, py, invert] of pips) {
        ctx.save();
        ctx.translate(w * px, h * py);
        if (invert) ctx.rotate(Math.PI);
        drawSuitPath(ctx, suit, 0, 0, 17);
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.faces.set(card, tex);
    return tex;
  }

  private createBackTexture(): THREE.CanvasTexture {
    const w = 256;
    const h = 360;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Ivory outer margin
    ctx.fillStyle = '#EFE9D9';
    ctx.fillRect(0, 0, w, h);

    // Dark oxblood field
    ctx.fillStyle = '#4B141A';
    ctx.fillRect(14, 14, w - 28, h - 28);

    // Engraved symmetrical brass/ivory linework
    ctx.strokeStyle = '#C9A568';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 30, w - 60, h - 60);

    // Fine lattice pattern
    ctx.strokeStyle = 'rgba(201, 165, 104, 0.28)';
    for (let y = 42; y < h - 42; y += 20) {
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(w - 34, y);
      ctx.stroke();
    }
    for (let x = 42; x < w - 42; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x, h - 34);
      ctx.stroke();
    }

    // Central symmetrical medallion
    ctx.strokeStyle = '#D8B77A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - 58);
    ctx.lineTo(w / 2 + 42, h / 2);
    ctx.lineTo(w / 2, h / 2 + 58);
    ctx.lineTo(w / 2 - 42, h / 2);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  public dispose(): void {
    this.backTexture.dispose();
    for (const tex of this.faces.values()) {
      tex.dispose();
    }
    this.faces.clear();
  }
}
