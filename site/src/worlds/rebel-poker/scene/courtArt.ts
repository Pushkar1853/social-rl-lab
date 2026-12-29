import type { SuitIndex } from '../game/cards';

const INK = '#25201c';
const RED = '#9d2723';
const GREEN = '#315144';
const GOLD = '#b68a36';
const GOLD_LIGHT = '#d6b368';
const SKIN = '#f2dec0';
const SKIN_SHADE = '#d9bc94';
const NAVY = '#203d63';

function drawMiniSuit(
  ctx: CanvasRenderingContext2D,
  suit: SuitIndex,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (suit === 1) {
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.25, -size * 0.25, size * 0.78, 0);
    ctx.quadraticCurveTo(size * 0.25, size * 0.25, 0, size);
    ctx.quadraticCurveTo(-size * 0.25, size * 0.25, -size * 0.78, 0);
    ctx.quadraticCurveTo(-size * 0.25, -size * 0.25, 0, -size);
  } else if (suit === 2) {
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(-size * 1.1, size * 0.15, -size * 1.0, -size * 0.85, -size * 0.45, -size * 0.85);
    ctx.bezierCurveTo(-size * 0.12, -size * 0.85, 0, -size * 0.45, 0, -size * 0.35);
    ctx.bezierCurveTo(0, -size * 0.45, size * 0.12, -size * 0.85, size * 0.45, -size * 0.85);
    ctx.bezierCurveTo(size * 1.0, -size * 0.85, size * 1.1, size * 0.15, 0, size * 0.92);
  } else if (suit === 3) {
    ctx.moveTo(0, -size * 0.95);
    ctx.bezierCurveTo(size * 1.02, -size * 0.1, size * 0.98, size * 0.56, size * 0.4, size * 0.56);
    ctx.bezierCurveTo(size * 0.16, size * 0.56, size * 0.08, size * 0.4, size * 0.08, size * 0.34);
    ctx.lineTo(size * 0.26, size * 0.92);
    ctx.lineTo(-size * 0.26, size * 0.92);
    ctx.lineTo(-size * 0.08, size * 0.34);
    ctx.bezierCurveTo(-size * 0.08, size * 0.4, -size * 0.16, size * 0.56, -size * 0.4, size * 0.56);
    ctx.bezierCurveTo(-size * 0.98, size * 0.56, -size * 1.02, -size * 0.1, 0, -size * 0.95);
  } else {
    const r = size * 0.39;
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

function drawCrosshatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  angle: number,
  alpha = 0.22
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = `rgba(37, 32, 28, ${alpha})`;
  ctx.lineWidth = 1.1;
  const diag = Math.hypot(w, h);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  for (let d = -diag; d <= diag; d += step) {
    ctx.beginPath();
    ctx.moveTo(d, -diag);
    ctx.lineTo(d, diag);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHalfFigure(
  ctx: CanvasRenderingContext2D,
  rank: number,
  suit: SuitIndex,
  bw: number,
  bh: number
): void {
  const halfH = bh * 0.5;
  const cx = bw * 0.5;
  const isRed = suit === 1 || suit === 2;
  const primary = isRed ? RED : GREEN;
  const secondary = isRed ? GREEN : RED;
  const accent = suit === 1 || suit === 3 ? GOLD : NAVY;

  // Clip strictly to upper half (with tiny diagonal woodblock sash split)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(bw, 0);
  ctx.lineTo(bw, halfH + bh * 0.015);
  ctx.lineTo(0, halfH - bh * 0.015);
  ctx.closePath();
  ctx.clip();

  // Subtle engraved backdrop hatching
  drawCrosshatch(ctx, 0, 0, bw, halfH + 10, bw * 0.032, Math.PI / 6, 0.075);

  // Corner suit emblem inside the court frame
  drawMiniSuit(ctx, suit, bw * 0.14, bh * 0.1, bw * 0.085, isRed ? RED : INK);

  // -------------------------------------------------------------------------
  // GARMENTS / ROBE / DOUBLET (lower part of upper half)
  // -------------------------------------------------------------------------
  const shoulderY = bh * 0.31;
  ctx.fillStyle = primary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.8, bw * 0.008);

  // Outer cloak / robe
  ctx.beginPath();
  ctx.moveTo(bw * 0.08, halfH + 14);
  ctx.quadraticCurveTo(bw * 0.12, shoulderY + bh * 0.04, bw * 0.28, shoulderY);
  ctx.lineTo(bw * 0.72, shoulderY);
  ctx.quadraticCurveTo(bw * 0.88, shoulderY + bh * 0.04, bw * 0.92, halfH + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Contrasting surcoat / bodice / central panel
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(bw * 0.32, shoulderY + bh * 0.01);
  ctx.lineTo(bw * 0.68, shoulderY + bh * 0.01);
  ctx.lineTo(bw * 0.74, halfH + 12);
  ctx.lineTo(bw * 0.26, halfH + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ornate gold embroidery / heraldic sash & piping
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(bw * 0.43, shoulderY + bh * 0.01);
  ctx.lineTo(bw * 0.57, shoulderY + bh * 0.01);
  ctx.lineTo(bw * 0.6, halfH + 10);
  ctx.lineTo(bw * 0.4, halfH + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Decorative cross-piping & rosette studs on garment
  ctx.strokeStyle = GOLD_LIGHT;
  ctx.lineWidth = Math.max(1.4, bw * 0.006);
  for (let row = 0; row < 3; row++) {
    const ry = shoulderY + bh * (0.055 + row * 0.048);
    ctx.beginPath();
    ctx.moveTo(bw * 0.28, ry);
    ctx.lineTo(bw * 0.72, ry);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, ry, bw * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }

  // Engraved fold shading on cloak
  drawCrosshatch(
    ctx,
    bw * 0.1,
    shoulderY,
    bw * 0.22,
    halfH - shoulderY + 8,
    bw * 0.024,
    -Math.PI / 5,
    0.26
  );

  // White lace / ruffled collar
  ctx.fillStyle = '#f6eedc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.4, bw * 0.006);
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.15, shoulderY - bh * 0.005);
  ctx.quadraticCurveTo(cx, shoulderY + bh * 0.045, cx + bw * 0.15, shoulderY - bh * 0.005);
  ctx.lineTo(cx + bw * 0.11, shoulderY + bh * 0.025);
  ctx.quadraticCurveTo(cx, shoulderY + bh * 0.06, cx - bw * 0.11, shoulderY + bh * 0.025);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // -------------------------------------------------------------------------
  // HEAD, HAIR, BEARD & FACIAL ENGRAVING
  // -------------------------------------------------------------------------
  const headY = bh * 0.215;
  const headRx = bw * 0.125;
  const headRy = bh * 0.088;

  // Hair volume behind head
  ctx.fillStyle = rank === 11 ? GOLD : rank === 10 ? '#5c3c22' : '#4a311e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, bw * 0.007);
  ctx.beginPath();
  ctx.ellipse(cx - headRx * 0.88, headY + headRy * 0.2, headRx * 0.52, headRy * 0.95, 0.15, 0, Math.PI * 2);
  ctx.ellipse(cx + headRx * 0.88, headY + headRy * 0.2, headRx * 0.52, headRy * 0.95, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Individual engraved curl lines
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.1, bw * 0.0045);
  for (const side of [-1, 1]) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(
        cx + side * headRx * 0.95,
        headY - headRy * 0.1 + c * headRy * 0.42,
        headRx * 0.26,
        0.2,
        Math.PI * 1.4
      );
      ctx.stroke();
    }
  }

  // Face contour
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, bw * 0.007);
  ctx.beginPath();
  ctx.ellipse(cx, headY, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cheek/jaw woodblock shading
  ctx.fillStyle = SKIN_SHADE;
  ctx.beginPath();
  ctx.ellipse(cx + headRx * 0.36, headY + headRy * 0.18, headRx * 0.4, headRy * 0.52, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows & engraved eyes
  const eyeY = headY - headRy * 0.12;
  const eyeSpan = headRx * 0.44;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.4, bw * 0.006);
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeSpan;
    // Brow arch
    ctx.beginPath();
    ctx.moveTo(ex - headRx * 0.24, eyeY - headRy * 0.18);
    ctx.quadraticCurveTo(ex, eyeY - headRy * 0.28, ex + headRx * 0.24, eyeY - headRy * 0.14);
    ctx.stroke();
    // Upper eyelid
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, headRx * 0.18, headRy * 0.08, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    // Pupil
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex - headRx * 0.03, eyeY + headRy * 0.02, headRx * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose bridge & tip
  ctx.beginPath();
  ctx.moveTo(cx - headRx * 0.04, eyeY - headRy * 0.06);
  ctx.lineTo(cx - headRx * 0.12, headY + headRy * 0.22);
  ctx.quadraticCurveTo(cx, headY + headRy * 0.3, cx + headRx * 0.08, headY + headRy * 0.22);
  ctx.stroke();

  // Lips
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(cx - headRx * 0.24, headY + headRy * 0.46);
  ctx.quadraticCurveTo(cx, headY + headRy * 0.38, cx + headRx * 0.24, headY + headRy * 0.46);
  ctx.quadraticCurveTo(cx, headY + headRy * 0.58, cx - headRx * 0.24, headY + headRy * 0.46);
  ctx.fill();
  ctx.stroke();

  // King's sculpted beard & mustache
  if (rank === 11) {
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, bw * 0.006);
    ctx.beginPath();
    ctx.moveTo(cx - headRx * 0.88, headY + headRy * 0.22);
    ctx.quadraticCurveTo(cx - headRx * 0.9, headY + headRy * 1.15, cx, headY + headRy * 1.25);
    ctx.quadraticCurveTo(cx + headRx * 0.9, headY + headRy * 1.15, cx + headRx * 0.88, headY + headRy * 0.22);
    ctx.quadraticCurveTo(cx + headRx * 0.45, headY + headRy * 0.72, cx, headY + headRy * 0.74);
    ctx.quadraticCurveTo(cx - headRx * 0.45, headY + headRy * 0.72, cx - headRx * 0.88, headY + headRy * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mustache
    ctx.beginPath();
    ctx.moveTo(cx, headY + headRy * 0.36);
    ctx.quadraticCurveTo(cx - headRx * 0.35, headY + headRy * 0.26, cx - headRx * 0.62, headY + headRy * 0.52);
    ctx.quadraticCurveTo(cx - headRx * 0.25, headY + headRy * 0.54, cx, headY + headRy * 0.44);
    ctx.quadraticCurveTo(cx + headRx * 0.25, headY + headRy * 0.54, cx + headRx * 0.62, headY + headRy * 0.52);
    ctx.quadraticCurveTo(cx + headRx * 0.35, headY + headRy * 0.26, cx, headY + headRy * 0.36);
    ctx.fill();
    ctx.stroke();
  }

  // -------------------------------------------------------------------------
  // HEADGEAR (King crown, Queen diadem/veil, Jack feathered beret)
  // -------------------------------------------------------------------------
  const crownBaseY = headY - headRy * 0.72;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, bw * 0.007);

  if (rank === 11) {
    // Ornate 19th-century woodblock King's crown with jewels
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx - headRx * 1.05, crownBaseY + bh * 0.02);
    ctx.lineTo(cx - headRx * 1.25, crownBaseY - bh * 0.075);
    ctx.lineTo(cx - headRx * 0.55, crownBaseY - bh * 0.03);
    ctx.lineTo(cx, crownBaseY - bh * 0.095);
    ctx.lineTo(cx + headRx * 0.55, crownBaseY - bh * 0.03);
    ctx.lineTo(cx + headRx * 1.25, crownBaseY - bh * 0.075);
    ctx.lineTo(cx + headRx * 1.05, crownBaseY + bh * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Velvet crown cap & rubies/emeralds
    ctx.fillStyle = primary;
    ctx.fillRect(cx - headRx * 0.96, crownBaseY - bh * 0.005, headRx * 1.92, bh * 0.022);
    ctx.strokeRect(cx - headRx * 0.96, crownBaseY - bh * 0.005, headRx * 1.92, bh * 0.022);
    for (const jx of [-0.6, 0, 0.6]) {
      ctx.fillStyle = jx === 0 ? RED : GREEN;
      ctx.beginPath();
      ctx.arc(cx + headRx * jx, crownBaseY + bh * 0.006, bw * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (rank === 10) {
    // Queen's tall coronet + veil
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx - headRx * 0.95, crownBaseY + bh * 0.018);
    ctx.lineTo(cx - headRx * 0.9, crownBaseY - bh * 0.055);
    ctx.lineTo(cx - headRx * 0.35, crownBaseY - bh * 0.02);
    ctx.lineTo(cx, crownBaseY - bh * 0.085);
    ctx.lineTo(cx + headRx * 0.35, crownBaseY - bh * 0.02);
    ctx.lineTo(cx + headRx * 0.9, crownBaseY - bh * 0.055);
    ctx.lineTo(cx + headRx * 0.95, crownBaseY + bh * 0.018);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pearl tips
    ctx.fillStyle = '#faf3e3';
    for (const [px, py] of [
      [-0.9, -0.058],
      [0, -0.088],
      [0.9, -0.058],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + headRx * px, crownBaseY + bh * py, bw * 0.016, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Jack's cavalier beret + curling feather plume
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(cx - headRx * 1.15, crownBaseY + bh * 0.018);
    ctx.quadraticCurveTo(cx - headRx * 1.35, crownBaseY - bh * 0.06, cx - headRx * 0.1, crownBaseY - bh * 0.065);
    ctx.quadraticCurveTo(cx + headRx * 1.25, crownBaseY - bh * 0.055, cx + headRx * 1.05, crownBaseY + bh * 0.018);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold plume feather
    ctx.fillStyle = GOLD_LIGHT;
    ctx.beginPath();
    ctx.moveTo(cx + headRx * 0.55, crownBaseY - bh * 0.02);
    ctx.quadraticCurveTo(cx + headRx * 1.45, crownBaseY - bh * 0.09, cx + headRx * 1.6, crownBaseY - bh * 0.03);
    ctx.quadraticCurveTo(cx + headRx * 1.15, crownBaseY - bh * 0.02, cx + headRx * 0.65, crownBaseY + bh * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // -------------------------------------------------------------------------
  // SIGNATURE ATTRIBUTE (King's battle-axe/sword, Queen's Tudor rose, Jack's halberd)
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, bw * 0.007);
  if (rank === 11) {
    // King's battle-axe (Diamonds) or broadsword
    const wx = bw * 0.84;
    ctx.fillStyle = '#5e3c23';
    ctx.fillRect(wx - bw * 0.016, bh * 0.08, bw * 0.032, halfH - bh * 0.06);
    ctx.strokeRect(wx - bw * 0.016, bh * 0.08, bw * 0.032, halfH - bh * 0.06);

    ctx.fillStyle = '#cfd5db';
    if (suit === 1) {
      // Classic King of Diamonds battle-axe blade
      ctx.beginPath();
      ctx.moveTo(wx - bw * 0.016, bh * 0.11);
      ctx.quadraticCurveTo(wx - bw * 0.16, bh * 0.08, wx - bw * 0.17, bh * 0.21);
      ctx.quadraticCurveTo(wx - bw * 0.1, bh * 0.24, wx - bw * 0.016, bh * 0.21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Broadsword blade + gold crossguard
      ctx.beginPath();
      ctx.moveTo(wx, bh * 0.05);
      ctx.lineTo(wx + bw * 0.042, bh * 0.28);
      ctx.lineTo(wx - bw * 0.042, bh * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.fillRect(wx - bw * 0.08, bh * 0.28, bw * 0.16, bh * 0.022);
      ctx.strokeRect(wx - bw * 0.08, bh * 0.28, bw * 0.16, bh * 0.022);
    }
  } else if (rank === 10) {
    // Queen's engraved Tudor rose & stem
    const rx = bw * 0.82;
    const ry = bh * 0.24;
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = Math.max(2.2, bw * 0.012);
    ctx.beginPath();
    ctx.moveTo(rx, ry + bh * 0.03);
    ctx.quadraticCurveTo(rx - bw * 0.05, bh * 0.36, bw * 0.72, halfH);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.3, bw * 0.005);
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      ctx.fillStyle = p % 2 === 0 ? RED : '#d66858';
      ctx.beginPath();
      ctx.arc(rx + Math.cos(a) * bw * 0.036, ry + Math.sin(a) * bw * 0.036, bw * 0.032, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(rx, ry, bw * 0.024, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Jack's halberd spear
    const hx = bw * 0.85;
    ctx.fillStyle = '#5e3c23';
    ctx.fillRect(hx - bw * 0.014, bh * 0.06, bw * 0.028, halfH - bh * 0.04);
    ctx.strokeRect(hx - bw * 0.014, bh * 0.06, bw * 0.028, halfH - bh * 0.04);
    ctx.fillStyle = GOLD_LIGHT;
    ctx.beginPath();
    ctx.moveTo(hx, bh * 0.03);
    ctx.lineTo(hx + bw * 0.05, bh * 0.14);
    ctx.lineTo(hx - bw * 0.07, bh * 0.18);
    ctx.lineTo(hx - bw * 0.02, bh * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

export function drawCourtPortrait(
  ctx: CanvasRenderingContext2D,
  rank: number,
  suit: SuitIndex,
  width: number,
  height: number
): void {
  const padX = width * 0.19;
  const padY = height * 0.145;
  const bw = width - padX * 2;
  const bh = height - padY * 2;

  ctx.save();
  ctx.translate(padX, padY);

  // Cream engraved portrait panel
  ctx.fillStyle = '#f3e7ce';
  ctx.fillRect(0, 0, bw, bh);

  // Upper half
  drawHalfFigure(ctx, rank, suit, bw, bh);

  // Rotationally mirrored lower half
  ctx.save();
  ctx.translate(bw, bh);
  ctx.rotate(Math.PI);
  drawHalfFigure(ctx, rank, suit, bw, bh);
  ctx.restore();

  // Diagonal engraved waist band dividing mirrored halves
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, bw * 0.008);
  ctx.beginPath();
  ctx.moveTo(0, bh * 0.485);
  ctx.lineTo(bw, bh * 0.515);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(1.5, bw * 0.006);
  ctx.beginPath();
  ctx.moveTo(0, bh * 0.492);
  ctx.lineTo(bw, bh * 0.522);
  ctx.stroke();

  // Double engraved portrait frame
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.4, width * 0.004);
  ctx.strokeRect(0, 0, bw, bh);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(1.4, width * 0.0025);
  ctx.strokeRect(5, 5, bw - 10, bh - 10);

  ctx.restore();
}
