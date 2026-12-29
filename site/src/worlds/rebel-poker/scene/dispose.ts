import * as THREE from 'three';

export interface DisposeOptions {
  readonly isExternalTexture?: (tex: THREE.Texture) => boolean;
}

export function disposeObject3D(
  root: THREE.Object3D,
  options: DisposeOptions = {}
): void {
  const { isExternalTexture } = options;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  const collectMaterial = (mat: THREE.Material | THREE.Material[]) => {
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      if (materials.has(m)) continue;
      materials.add(m);

      const rec = m as unknown as Record<string, unknown>;
      for (const key of Object.keys(rec)) {
        const val = rec[key];
        if (val && typeof val === 'object' && 'isTexture' in val) {
          const tex = val as THREE.Texture;
          if (!isExternalTexture?.(tex)) {
            textures.add(tex);
          }
        }
      }

      if (m instanceof THREE.ShaderMaterial && m.uniforms) {
        for (const uniform of Object.values(m.uniforms)) {
          const val = uniform?.value;
          if (val && typeof val === 'object' && 'isTexture' in val) {
            const tex = val as THREE.Texture;
            if (!isExternalTexture?.(tex)) {
              textures.add(tex);
            }
          }
        }
      }
    }
  };

  root.traverse((obj) => {
    const renderable = obj as THREE.Mesh | THREE.Points | THREE.Line;
    if (renderable.geometry) {
      geometries.add(renderable.geometry);
    }
    if (renderable.material) {
      collectMaterial(renderable.material);
    }
    if (obj instanceof THREE.Light && obj.shadow?.map) {
      obj.shadow.map.dispose();
    }
  });

  for (const tex of textures) {
    tex.dispose();
  }
  for (const mat of materials) {
    mat.dispose();
  }
  for (const geo of geometries) {
    geo.dispose();
  }
}
