import * as THREE from 'three';

const ROOT = `${import.meta.env.BASE_URL}textures/rebel-poker/`;

export type Surface =
  | 'dark_wood'
  | 'wood_table_worn'
  | 'baize_felt'
  | 'leather';

export type MapKind = 'diff' | 'nor_gl' | 'rough';

const ALL_SURFACES: readonly Surface[] = [
  'dark_wood',
  'wood_table_worn',
  'baize_felt',
  'leather',
];

const ALL_KINDS: readonly MapKind[] = ['diff', 'nor_gl', 'rough'];

export interface TextureLibrary {
  readonly get: (
    surface: Surface,
    kind: MapKind,
    repeatX?: number,
    repeatY?: number
  ) => THREE.Texture;
  readonly isOwned: (tex: THREE.Texture) => boolean;
  readonly getLoadedCount: () => number;
  readonly totalBaseTextures: number;
  readonly dispose: () => void;
}

export function createTextureLibrary(
  renderer: THREE.WebGLRenderer,
  onLoadedChange?: (loaded: number, total: number) => void
): TextureLibrary {
  const loader = new THREE.TextureLoader();
  const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const baseTextures = new Map<string, THREE.Texture>();
  const variantTextures = new Map<string, THREE.Texture>();
  const owned = new Set<THREE.Texture>();

  let loadedCount = 0;
  let disposed = false;
  const totalBaseTextures = ALL_SURFACES.length * ALL_KINDS.length;

  const configureTexture = (
    tex: THREE.Texture,
    kind: MapKind,
    repeatX: number,
    repeatY: number
  ) => {
    tex.colorSpace =
      kind === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = anisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
  };

  // Preload all 12 committed PBR maps once so image sources are shared across repeat variants
  for (const surface of ALL_SURFACES) {
    for (const kind of ALL_KINDS) {
      const file = `${surface}_${kind}_1k.jpg`;
      const tex = loader.load(
        ROOT + file,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedCount += 1;
          // Propagate loaded image to any repeat variants sharing this base key
          for (const [vKey, vTex] of variantTextures.entries()) {
            if (vKey.startsWith(`${file}:`)) {
              vTex.image = loadedTex.image;
              vTex.needsUpdate = true;
            }
          }
          onLoadedChange?.(loadedCount, totalBaseTextures);
        },
        undefined,
        () => {
          // Graceful fallback: material retains base tint color if a texture fails
        }
      );
      configureTexture(tex, kind, 1, 1);
      baseTextures.set(file, tex);
      owned.add(tex);
    }
  }

  const get = (
    surface: Surface,
    kind: MapKind,
    repeatX = 1,
    repeatY = 1
  ): THREE.Texture => {
    const file = `${surface}_${kind}_1k.jpg`;
    if (repeatX === 1 && repeatY === 1) {
      return baseTextures.get(file)!;
    }

    const key = `${file}:${repeatX}:${repeatY}`;
    const cached = variantTextures.get(key);
    if (cached) return cached;

    const base = baseTextures.get(file)!;
    const variant = base.clone();
    variant.source = base.source;
    configureTexture(variant, kind, repeatX, repeatY);
    variantTextures.set(key, variant);
    owned.add(variant);
    return variant;
  };

  return {
    get,
    isOwned: (tex: THREE.Texture) => owned.has(tex),
    getLoadedCount: () => loadedCount,
    totalBaseTextures,
    dispose: () => {
      disposed = true;
      for (const tex of owned) {
        tex.dispose();
      }
      owned.clear();
      baseTextures.clear();
      variantTextures.clear();
    },
  };
}
