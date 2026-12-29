import * as THREE from 'three';
import {
  cardRank,
  cardSuit,
  isRedSuit,
  RANK_CHARS,
  type SuitIndex,
} from '../game/cards';
import type { Card } from '../game/types';
import { drawCourtPortrait } from './courtArt';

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
    ctx.bezierCurveTo(
      -size * 1.15,
      size * 0.15,
      -size * 1.05,
      -size * 0.85,
      -size * 0.45,
      -size * 0.85
    );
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
    [0.5, 0.23],
    [0.5, 0.77, true],
  ], // 2
  1: [
    [0.5, 0.21],
    [0.5, 0.5],
    [0.5, 0.79, true],
  ], // 3
  2: [
    [0.34, 0.23],
    [0.66, 0.23],
    [0.34, 0.77, true],
    [0.66, 0.77, true],
  ], // 4
  3: [
    [0.34, 0.23],
    [0.66, 0.23],
    [0.5, 0.5],
    [0.34, 0.77, true],
    [0.66, 0.77, true],
  ], // 5
  4: [
    [0.34, 0.22],
    [0.66, 0.22],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.34, 0.78, true],
    [0.66, 0.78, true],
  ], // 6
  5: [
    [0.34, 0.21],
    [0.66, 0.21],
    [0.5, 0.36],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.34, 0.79, true],
    [0.66, 0.79, true],
  ], // 7
  6: [
    [0.34, 0.21],
    [0.66, 0.21],
    [0.5, 0.35],
    [0.34, 0.5],
    [0.66, 0.5],
    [0.5, 0.65, true],
    [0.34, 0.79, true],
    [0.66, 0.79, true],
  ], // 8
  7: [
    [0.34, 0.19],
    [0.66, 0.19],
    [0.34, 0.39],
    [0.66, 0.39],
    [0.5, 0.5],
    [0.34, 0.61, true],
    [0.66, 0.61, true],
    [0.34, 0.81, true],
    [0.66, 0.81, true],
  ], // 9
  8: [
    [0.34, 0.19],
    [0.66, 0.19],
    [0.5, 0.3],
    [0.34, 0.4],
    [0.66, 0.4],
    [0.34, 0.6, true],
    [0.66, 0.6, true],
    [0.5, 0.7, true],
    [0.34, 0.81, true],
    [0.66, 0.81, true],
  ], // T
};

function drawAgedLinenStock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seedInit: number
): void {
  // Base aged cream linen gradient
  const baseGrad = ctx.createRadialGradient(
    w * 0.48,
    h * 0.46,
    w * 0.08,
    w * 0.5,
    h * 0.5,
    h * 0.68
  );
  baseGrad.addColorStop(0, '#f7eed9');
  baseGrad.addColorStop(0.65, '#efe2c5');
  baseGrad.addColorStop(1, '#d2bc93');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Fine linen cross-weave texture
  ctx.strokeStyle = 'rgba(130, 102, 65, 0.055)';
  ctx.lineWidth = 1;
  const step = Math.max(4, Math.round(w / 110));
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Deterministic subtle paper foxing / uneven discoloration
  let seed = seedInit >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 24; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const sr = w * (0.04 + rand() * 0.1);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    g.addColorStop(0, 'rgba(165, 130, 82, 0.06)');
    g.addColorStop(1, 'rgba(165, 130, 82, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  // Soft edge aging border
  ctx.strokeStyle = 'rgba(150, 118, 76, 0.45)';
  ctx.lineWidth = Math.max(4, w * 0.012);
  ctx.strokeRect(
    w * 0.008,
    w * 0.008,
    w - w * 0.016,
    h - w * 0.016
  );

  // Thin double-line engraved inner card border
  ctx.strokeStyle = 'rgba(92, 72, 48, 0.25)';
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.strokeRect(w * 0.038, h * 0.028, w * 0.924, h * 0.944);
}

function drawOrnateAce(
  ctx: CanvasRenderingContext2D,
  suit: SuitIndex,
  ink: string,
  w: number,
  h: number
): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = w * 0.23;

  // Engraved ornamental laurel/filigree halo around the Ace pip
  ctx.save();
  ctx.strokeStyle = '#b68a36';
  ctx.lineWidth = Math.max(2, w * 0.004);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(37, 32, 28, 0.35)';
  ctx.lineWidth = Math.max(1.4, w * 0.0025);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.lineTo(cx + Math.cos(a) * r * 1.24, cy + Math.sin(a) * r * 1.24);
    ctx.stroke();
  }

  ctx.fillStyle = ink;
  drawSuitPath(ctx, suit, cx, cy, w * 0.19);
  ctx.restore();
}

const MAX_CACHED_FACES = 16;

export class CardTextureCache {
  private readonly faces = new Map<Card, THREE.CanvasTexture>();
  private readonly owned = new Set<THREE.Texture>();
  public readonly backTexture: THREE.CanvasTexture;
  private readonly texW: number;
  private readonly texH: number;
  private readonly anisotropy: number;

  constructor(isMobile = false, maxAnisotropy = 8) {
    this.texW = isMobile ? 512 : 768;
    this.texH = isMobile ? 720 : 1080;
    this.anisotropy = Math.min(maxAnisotropy, 8);
    this.backTexture = this.createBackTexture();
    this.owned.add(this.backTexture);
  }

  public isOwned(tex: THREE.Texture): boolean {
    return this.owned.has(tex);
  }

  public getFaceTexture(
    card: Card,
    pinnedCards?: ReadonlySet<Card>
  ): THREE.CanvasTexture {
    const cached = this.faces.get(card);
    if (cached) {
      // Refresh LRU order
      this.faces.delete(card);
      this.faces.set(card, cached);
      return cached;
    }

    const w = this.texW;
    const h = this.texH;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    drawAgedLinenStock(ctx, w, h, 1771 + card * 3571);

    const rank = cardRank(card);
    const suit = cardSuit(card);
    const ink = isRedSuit(suit) ? '#9d2723' : '#25201c';
    const rankStr = RANK_CHARS[rank] === 'T' ? '10' : RANK_CHARS[rank];

    // Classic serif mirrored indices (top-left & bottom-right)
    const drawCorner = (flipped: boolean) => {
      ctx.save();
      if (flipped) {
        ctx.translate(w, h);
        ctx.rotate(Math.PI);
      }
      ctx.fillStyle = ink;
      const fontSize = Math.round(w * (rankStr === '10' ? 0.125 : 0.145));
      ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(rankStr, w * 0.115, h * 0.044);
      drawSuitPath(ctx, suit, w * 0.115, h * 0.18, w * 0.052);
      ctx.restore();
    };
    drawCorner(false);
    drawCorner(true);

    // Center artwork: Ace, Illustrated Court (J/Q/K), or crisp pip layout
    ctx.fillStyle = ink;
    if (rank === 12) {
      drawOrnateAce(ctx, suit, ink, w, h);
    } else if (rank >= 9 && rank <= 11) {
      drawCourtPortrait(ctx, rank, suit, w, h);
    } else {
      const pips = PIP_LAYOUTS[rank] ?? [];
      const pipSize = w * 0.072;
      for (const [px, py, invert] of pips) {
        ctx.save();
        ctx.translate(w * px, h * py);
        if (invert) ctx.rotate(Math.PI);
        drawSuitPath(ctx, suit, 0, 0, pipSize);
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.faces.set(card, tex);
    this.owned.add(tex);

    // Evict oldest unpinned texture if cache exceeds bound
    if (this.faces.size > MAX_CACHED_FACES) {
      for (const [key, oldTex] of this.faces.entries()) {
        if (this.faces.size <= MAX_CACHED_FACES) break;
        if (key === card || pinnedCards?.has(key)) continue;
        this.faces.delete(key);
        this.owned.delete(oldTex);
        oldTex.dispose();
      }
    }

    return tex;
  }

  /**
   * Intricate 19th-century navy-blue filigree playing card back.
   */
  private createBackTexture(): THREE.CanvasTexture {
    const w = this.texW;
    const h = this.texH;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Aged ivory margin stock
    drawAgedLinenStock(ctx, w, h, 9001);

    const m = w * 0.055;
    const fw = w - m * 2;
    const fh = h - m * 2;

    // Deep vintage navy-blue engraved field
    ctx.fillStyle = '#203d63';
    ctx.fillRect(m, m, fw, fh);

    // Outer & inner ivory filigree borders
    ctx.strokeStyle = '#ede0c2';
    ctx.lineWidth = Math.max(3, w * 0.006);
    ctx.strokeRect(m + w * 0.02, m + w * 0.02, fw - w * 0.04, fh - w * 0.04);

    ctx.lineWidth = Math.max(1.5, w * 0.0028);
    ctx.strokeRect(m + w * 0.045, m + w * 0.045, fw - w * 0.09, fh - w * 0.09);

    // Fine diagonal crosshatched guilloché background inside the navy field
    ctx.save();
    ctx.beginPath();
    ctx.rect(m + w * 0.048, m + w * 0.048, fw - w * 0.096, fh - w * 0.096);
    ctx.clip();

    ctx.strokeStyle = 'rgba(237, 224, 194, 0.22)';
    ctx.lineWidth = Math.max(1, w * 0.0018);
    const step = w * 0.036;
    for (let d = -h; d < w + h; d += step) {
      ctx.beginPath();
      ctx.moveTo(d, m);
      ctx.lineTo(d + fh, m + fh);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(d, m + fh);
      ctx.lineTo(d + fh, m);
      ctx.stroke();
    }

    // Nested guilloché sinusoidal wave bands
    ctx.strokeStyle = 'rgba(237, 224, 194, 0.45)';
    ctx.lineWidth = Math.max(1.4, w * 0.0026);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let t = 0; t <= 80; t++) {
        const py = m + w * 0.08 + (t / 80) * (fh - w * 0.16);
        const px =
          w * 0.5 +
          side * (fw * 0.34 + Math.sin(t * 0.55) * w * 0.025);
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Four ornamental corner flourishes (mirrored)
    const drawCornerFlourish = (sx: number, sy: number) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(sx, sy);
      ctx.strokeStyle = '#efe2c5';
      ctx.fillStyle = '#efe2c5';
      ctx.lineWidth = Math.max(2, w * 0.004);
      const bx = fw * 0.5 - w * 0.075;
      const by = fh * 0.5 - w * 0.075;
      ctx.beginPath();
      ctx.arc(bx - w * 0.06, by - w * 0.06, w * 0.055, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx - w * 0.025, by - w * 0.025, w * 0.016, 0, Math.PI * 2);
      ctx.fill();
      // Scrollwork vine
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.03, by - w * 0.11);
      ctx.bezierCurveTo(
        bx - w * 0.16,
        by - w * 0.12,
        bx - w * 0.14,
        by - w * 0.24,
        bx - w * 0.05,
        by - w * 0.26
      );
      ctx.stroke();
      ctx.restore();
    };
    drawCornerFlourish(1, 1);
    drawCornerFlourish(-1, 1);
    drawCornerFlourish(1, -1);
    drawCornerFlourish(-1, -1);

    // Central circular rosette medallion
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.fillStyle = '#183050';
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#efe2c5';
    ctx.lineWidth = Math.max(2.6, w * 0.005);
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(1.6, w * 0.003);
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.175, 0, Math.PI * 2);
    ctx.stroke();

    // 12-petal rosette star
    const petals = 12;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.035);
      ctx.quadraticCurveTo(w * 0.04, -w * 0.1, 0, -w * 0.165);
      ctx.quadraticCurveTo(-w * 0.04, -w * 0.1, 0, -w * 0.035);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Center diamond star
    ctx.fillStyle = '#efe2c5';
    ctx.beginPath();
    ctx.moveTo(cx, cy - w * 0.055);
    ctx.lineTo(cx + w * 0.04, cy);
    ctx.lineTo(cx, cy + w * 0.055);
    ctx.lineTo(cx - w * 0.04, cy);
    ctx.closePath();
    ctx.fill();

    // Upper & lower floral medallions
    for (const dir of [-1, 1]) {
      const my = cy + dir * fh * 0.28;
      ctx.beginPath();
      ctx.arc(cx, my, w * 0.075, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, my, w * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  public dispose(): void {
    for (const tex of this.owned) {
      tex.dispose();
    }
    this.owned.clear();
    this.faces.clear();
  }
}
