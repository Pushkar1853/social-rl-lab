import * as THREE from 'three';

export interface ProceduralTextureSet {
  readonly oak: THREE.CanvasTexture;
  readonly leather: THREE.CanvasTexture;
  readonly carpet: THREE.CanvasTexture;
  readonly brass: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createOakTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#493022';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical wood grain streaks
  for (let x = 0; x < 512; x += 2) {
    const wave = Math.sin(x * 0.09) * 0.5 + Math.cos(x * 0.23) * 0.5;
    const alpha = 0.05 + Math.abs(wave) * 0.09;
    ctx.fillStyle = wave > 0 ? `rgba(128, 83, 57, ${alpha})` : `rgba(26, 15, 9, ${alpha})`;
    ctx.fillRect(x, 0, 2, 512);
  }

  // Fine horizontal pores
  for (let i = 0; i < 650; i++) {
    const px = (i * 97) % 512;
    const py = (i * 53) % 512;
    const len = 14 + (i % 38);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(145, 96, 66, 0.09)' : 'rgba(20, 11, 6, 0.12)';
    ctx.fillRect(px, py, 1.5, len);
  }

  // Architectural wainscoting panel seams
  ctx.strokeStyle = 'rgba(18, 10, 5, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 226, 476);
  ctx.strokeRect(268, 18, 226, 476);
  ctx.strokeStyle = 'rgba(165, 116, 80, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 218, 468);
  ctx.strokeRect(272, 22, 218, 468);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLeatherTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#124633';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle leather grain noise
  for (let i = 0; i < 2400; i++) {
    const x = (i * 67) % 256;
    const y = (i * 113) % 256;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(36, 103, 75, 0.16)' : 'rgba(7, 29, 21, 0.18)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Diamond parliamentary tufting lines & buttons
  const step = 64;
  ctx.strokeStyle = 'rgba(6, 24, 17, 0.45)';
  ctx.lineWidth = 2;
  for (let x = -256; x < 512; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 256, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  for (let y = 0; y <= 256; y += step / 2) {
    for (let x = (y / (step / 2)) % 2 === 0 ? 0 : step / 2; x <= 256; x += step) {
      ctx.fillStyle = 'rgba(5, 22, 16, 0.72)';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(46, 128, 94, 0.35)';
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCarpetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0F2621';
  ctx.fillRect(0, 0, 512, 512);

  // Fine woven weft
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(26, 62, 52, 0.35)' : 'rgba(9, 20, 18, 0.35)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillStyle = 'rgba(199, 166, 106, 0.04)';
    ctx.fillRect(x, 0, 1, 512);
  }

  // Subtle brass-gold Westminster runner borders
  ctx.fillStyle = 'rgba(199, 166, 106, 0.45)';
  ctx.fillRect(28, 0, 6, 512);
  ctx.fillRect(478, 0, 6, 512);
  ctx.fillStyle = 'rgba(199, 166, 106, 0.18)';
  ctx.fillRect(42, 0, 2, 512);
  ctx.fillRect(468, 0, 2, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrassTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#B59254');
  grad.addColorStop(0.45, '#D7BA80');
  grad.addColorStop(1, '#9E7C43');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle =
      y % 4 === 0 ? 'rgba(255, 244, 214, 0.08)' : 'rgba(68, 48, 18, 0.09)';
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(): ProceduralTextureSet {
  const oak = createOakTexture();
  const leather = createLeatherTexture();
  const carpet = createCarpetTexture();
  const brass = createBrassTexture();

  return {
    oak,
    leather,
    carpet,
    brass,
    dispose() {
      oak.dispose();
      leather.dispose();
      carpet.dispose();
      brass.dispose();
    },
  };
}
