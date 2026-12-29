import * as THREE from 'three';

export function disposeMaterial(mat: THREE.Material | THREE.Material[]): void {
  const list = Array.isArray(mat) ? mat : [mat];
  for (const m of list) {
    const rec = m as unknown as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      const val = rec[key];
      if (val && typeof val === 'object' && 'isTexture' in val) {
        (val as THREE.Texture).dispose();
      }
    }
    m.dispose();
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      disposeMaterial(mesh.material);
    }
  });
}
