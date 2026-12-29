import * as THREE from 'three';

function createWoodPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b110b';
  ctx.fillRect(0, 0, 512, 512);

  // Vertical wood planks with subtle grain
  const plankCount = 8;
  const plankW = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const x = i * plankW;
    const shade = 22 + ((i * 13) % 10);
    ctx.fillStyle = `rgb(${shade + 8}, ${shade - 4}, ${shade - 10})`;
    ctx.fillRect(x + 1, 0, plankW - 2, 512);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();

    // Subtle grain streaks
    ctx.strokeStyle = 'rgba(255, 210, 165, 0.03)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 18; g++) {
      const gx = x + 4 + ((g * 19 + i * 7) % (plankW - 8));
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + Math.sin(g) * 3, 512);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

export function createSaloonRoom(): THREE.Group {
  const group = new THREE.Group();
  const woodTex = createWoodPanelTexture();

  const wallMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), wallMat);
  backWall.position.set(0, 2.5, -3.9);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Side walls angled slightly to enclose the saloon interior
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), wallMat);
  leftWall.position.set(-5.2, 2.5, -0.5);
  leftWall.rotation.y = Math.PI / 2;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), wallMat);
  rightWall.position.set(5.2, 2.5, -0.5);
  rightWall.rotation.y = -Math.PI / 2;
  group.add(rightWall);

  // Dark hardwood floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x120c08,
    roughness: 0.9,
    metalness: 0.02,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  group.add(floor);

  // Wainscoting chair rail + back shelves with muted silhouettes
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2b1910,
    roughness: 0.72,
    metalness: 0.08,
  });

  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(11, 0.09, 0.08), trimMat);
  chairRail.position.set(0, 1.32, -3.84);
  group.add(chairRail);

  // Two subtle background shelves on the back wall
  const shelfY = [1.85, 2.45];
  const bottleMat = new THREE.MeshStandardMaterial({
    color: 0x24170f,
    roughness: 0.35,
    metalness: 0.15,
  });
  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: 0x5c3416,
    roughness: 0.25,
    metalness: 0.1,
  });

  for (const sy of shelfY) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.26), trimMat);
    shelf.position.set(0, sy, -3.76);
    group.add(shelf);

    // Subtle bottle & book silhouettes along the shelf edges (avoiding center behind opponent)
    const positions = [-2.4, -2.05, -1.7, 1.75, 2.1, 2.42];
    positions.forEach((px, idx) => {
      const h = 0.24 + (idx % 3) * 0.07;
      const r = 0.045 + (idx % 2) * 0.01;
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.55, r, h, 10),
        idx % 2 === 0 ? amberGlassMat : bottleMat
      );
      bottle.position.set(px, sy + 0.03 + h / 2, -3.76);
      group.add(bottle);
    });
  }

  // Framed vintage western ledger / mirror frame behind opponent (subtle silhouette)
  const frameOuter = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.15, 0.06),
    trimMat
  );
  frameOuter.position.set(0, 2.15, -3.85);
  group.add(frameOuter);

  const frameInner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.98),
    new THREE.MeshStandardMaterial({
      color: 0x10171d,
      roughness: 0.55,
      metalness: 0.2,
    })
  );
  frameInner.position.set(0, 2.15, -3.815);
  group.add(frameInner);

  return group;
}
