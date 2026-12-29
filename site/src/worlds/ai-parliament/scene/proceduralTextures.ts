import * as THREE from 'three';

/**
 * Generates planar/box-projected UVs in physical meters on any BufferGeometry
 * so shared PBR textures tile at consistent real-world texel density without
 * mutating shared Texture.repeat values per mesh.
 */
export function applyMeterBoxUVs(
  geometry: THREE.BufferGeometry,
  metersPerTileU = 1.6,
  metersPerTileV = 1.6
): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position');
  if (!pos) return geometry;

  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }
  const nor = geometry.getAttribute('normal');
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));

    let u: number;
    let v: number;
    if (ny >= nx && ny >= nz) {
      // Top / bottom face
      u = x / metersPerTileU;
      v = z / metersPerTileV;
    } else if (nx >= nz) {
      // Left / right face (grain along Z or Y)
      u = z / metersPerTileU;
      v = y / metersPerTileV;
    } else {
      // Front / back face
      u = x / metersPerTileU;
      v = y / metersPerTileV;
    }

    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Creates a 1024x1024 warm ivory traditional House of Commons clock dial texture.
 * Hands are separate 3D meshes updated once per second from Europe/London time.
 */
export function createClockDialTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.47;

  // Warm aged ivory parchment dial with subtle radial shading
  const bg = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
  bg.addColorStop(0, '#f5ebd3');
  bg.addColorStop(0.72, '#eadbb8');
  bg.addColorStop(1, '#cbb68a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Outer railway minute track rings
  ctx.strokeStyle = '#241b12';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  // Inner gilded decorative ring
  ctx.strokeStyle = '#9c7834';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(36, 27, 18, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute ticks
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = radius * (isHour ? 0.83 : 0.86);
    const r1 = radius * 0.92;
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = isHour ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Traditional Roman numerals (IIII for 4 per Westminster convention)
  const numerals = [
    'XII', 'I', 'II', 'III', 'IIII', 'V',
    'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
  ];
  ctx.fillStyle = '#1a130c';
  ctx.font = '700 66px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  numerals.forEach((label, idx) => {
    const angle = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    const nr = radius * 0.71;
    const x = cx + Math.cos(angle) * nr;
    const y = cy + Math.sin(angle) * nr;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  // Subtle Westminster inscription
  ctx.fillStyle = '#523e24';
  ctx.font = '600 22px Georgia, "Times New Roman", serif';
  ctx.fillText('WESTMINSTER', cx, cy - radius * 0.24);
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillText('LONDON', cx, cy + radius * 0.26);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a bespoke 512x512 heraldic brass portcullis medallion texture
 * for the Speaker's Canopy.
 */
export function createCrestTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240);
  bg.addColorStop(0, '#5a3a1d');
  bg.addColorStop(0.7, '#2f1c0e');
  bg.addColorStop(1, '#1a0e07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Outer brass wreath rings
  ctx.strokeStyle = '#e5be5c';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#b48a34';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Simplified parliamentary portcullis grille
  ctx.strokeStyle = '#f0cc71';
  ctx.lineWidth = 10;
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 32;
    ctx.beginPath();
    ctx.moveTo(x, cy - 55);
    ctx.lineTo(x, cy + 88);
    ctx.stroke();

    // Spike at bottom
    ctx.fillStyle = '#f0cc71';
    ctx.beginPath();
    ctx.moveTo(x - 7, cy + 86);
    ctx.lineTo(x + 7, cy + 86);
    ctx.lineTo(x, cy + 108);
    ctx.closePath();
    ctx.fill();
  }
  for (let j = -1; j <= 2; j++) {
    const y = cy - 18 + j * 34;
    ctx.beginPath();
    ctx.moveTo(cx - 72, y);
    ctx.lineTo(cx + 72, y);
    ctx.stroke();
  }

  // Top crown silhouette
  ctx.fillStyle = '#f0cc71';
  ctx.beginPath();
  ctx.moveTo(cx - 64, cy - 72);
  ctx.lineTo(cx - 48, cy - 122);
  ctx.lineTo(cx - 18, cy - 92);
  ctx.lineTo(cx, cy - 134);
  ctx.lineTo(cx + 18, cy - 92);
  ctx.lineTo(cx + 48, cy - 122);
  ctx.lineTo(cx + 64, cy - 72);
  ctx.closePath();
  ctx.fill();

  // Chains draping sides
  ctx.strokeStyle = '#d4aa4b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 74, cy - 42);
  ctx.quadraticCurveTo(cx - 120, cy + 20, cx - 96, cy + 92);
  ctx.moveTo(cx + 74, cy - 42);
  ctx.quadraticCurveTo(cx + 120, cy + 20, cx + 96, cy + 92);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft radial ambient-occlusion contact shadow decal for beneath furniture & feet.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(6, 4, 3, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 4, 3, 0.34)');
  grad.addColorStop(1, 'rgba(6, 4, 3, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
