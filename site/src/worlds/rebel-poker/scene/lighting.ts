import * as THREE from 'three';

export interface SaloonLighting {
  readonly group: THREE.Group;
  readonly keyLight: THREE.SpotLight;
  readonly lampGlow: THREE.Mesh;
}

export function createSaloonLighting(isMobile: boolean): SaloonLighting {
  const group = new THREE.Group();

  // Weak cool ambient fill to preserve facial and card detail
  const ambient = new THREE.HemisphereLight(0x8aa8c8, 0x1e130c, 0.42);
  group.add(ambient);

  // Warm 2700K-inspired overhead key spotlight with soft penumbra
  const keyLight = new THREE.SpotLight(0xffcb8c, 34, 14, Math.PI * 0.34, 0.62, 1.45);
  keyLight.position.set(0, 2.72, -0.05);
  keyLight.target.position.set(0, 0.76, -0.1);
  keyLight.castShadow = true;
  const shadowRes = isMobile ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowRes, shadowRes);
  keyLight.shadow.camera.near = 0.8;
  keyLight.shadow.camera.far = 7.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = 3;
  group.add(keyLight);
  group.add(keyLight.target);

  // Subtle card-reading fill from visitor side so hole cards are crisp
  const frontFill = new THREE.PointLight(0xffdfba, 2.8, 6.5, 1.6);
  frontFill.position.set(0, 1.9, 2.1);
  group.add(frontFill);

  // Amber rim light separating the AI opponent from the dark wood background
  const rimLight = new THREE.PointLight(0xe9af65, 5.5, 5.2, 1.6);
  rimLight.position.set(-1.35, 1.75, -2.35);
  group.add(rimLight);

  const rimLightRight = new THREE.PointLight(0xc28542, 3.2, 5.0, 1.7);
  rimLightRight.position.set(1.45, 1.6, -2.2);
  group.add(rimLightRight);

  // Visible enamel-and-brass hanging lamp at (0, 2.85, -0.10)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0, 2.85, -0.1);

  // Brass suspension rod
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0x9b7940,
    metalness: 0.78,
    roughness: 0.34,
  });
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.4, 12),
    rodMat
  );
  rod.position.y = 0.72;
  lampGroup.add(rod);

  // Brass crown cap
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 0.1, 20),
    rodMat
  );
  crown.position.y = 0.06;
  lampGroup.add(crown);

  // Deep forest/dark enamel exterior shade
  const shadeOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.24, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x162920,
      metalness: 0.35,
      roughness: 0.42,
      side: THREE.FrontSide,
    })
  );
  shadeOuter.position.y = -0.08;
  lampGroup.add(shadeOuter);

  // Luminous warm interior of shade
  const lampGlow = new THREE.Mesh(
    new THREE.ConeGeometry(0.41, 0.23, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xffd59e,
      emissive: 0xffb866,
      emissiveIntensity: 1.4,
      roughness: 0.4,
      side: THREE.BackSide,
    })
  );
  lampGlow.position.y = -0.085;
  lampGroup.add(lampGlow);

  // Brass rim ring on the shade edge
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.012, 10, 36),
    rodMat
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = -0.2;
  lampGroup.add(rimRing);

  // Warm bulb core
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe4b8 })
  );
  bulb.position.y = -0.1;
  lampGroup.add(bulb);

  group.add(lampGroup);

  return { group, keyLight, lampGlow };
}
