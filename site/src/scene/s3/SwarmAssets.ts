import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const ASSET_ROOT = `${import.meta.env.BASE_URL}textures/s3-swarms/`;

export const SWARM_ASSETS = {
  steel: {
    map: `${ASSET_ROOT}metal_plate_diff.webp`,
    normal: `${ASSET_ROOT}metal_plate_nor_gl.webp`,
    roughness: `${ASSET_ROOT}metal_plate_rough.webp`,
  },
  blueSteel: {
    map: `${ASSET_ROOT}blue_metal_plate_diff.webp`,
    normal: `${ASSET_ROOT}blue_metal_plate_nor_gl.webp`,
    roughness: `${ASSET_ROOT}blue_metal_plate_rough.webp`,
  },
  environment: `${ASSET_ROOT}blue_photo_studio_1k.hdr`,
} as const;

export interface SwarmPbrMaps {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
}

export interface SwarmAssetCallbacks {
  onSteelReady?: (maps: SwarmPbrMaps) => void;
  onBlueSteelReady?: (maps: SwarmPbrMaps) => void;
  onEnvironmentReady?: (target: THREE.WebGLRenderTarget) => void;
}

function configureTexture(
  texture: THREE.Texture,
  colorTexture: boolean,
  anisotropy: number
): THREE.Texture {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = colorTexture
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export class SwarmAssetLoader {
  private readonly ownedTextures: THREE.Texture[] = [];
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private disposed = false;

  loadAll(
    renderer: THREE.WebGLRenderer,
    isMobile: boolean,
    callbacks: SwarmAssetCallbacks
  ): void {
    const anisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      isMobile ? 4 : 8
    );

    const texLoader = new THREE.TextureLoader();

    const loadTex = async (
      url: string,
      isColor: boolean
    ): Promise<THREE.Texture | null> => {
      try {
        const tex = await texLoader.loadAsync(url);
        if (this.disposed) {
          tex.dispose();
          return null;
        }
        configureTexture(tex, isColor, anisotropy);
        this.ownedTextures.push(tex);
        return tex;
      } catch {
        return null;
      }
    };

    const loadPbrSet = async (
      urls: { readonly map: string; readonly normal: string; readonly roughness: string },
      onReady?: (maps: SwarmPbrMaps) => void
    ) => {
      const [map, normalMap, roughnessMap] = await Promise.all([
        loadTex(urls.map, true),
        loadTex(urls.normal, false),
        loadTex(urls.roughness, false),
      ]);
      if (this.disposed) return;
      if (map || normalMap || roughnessMap) {
        onReady?.({ map, normalMap, roughnessMap });
      }
    };

    void loadPbrSet(SWARM_ASSETS.steel, callbacks.onSteelReady);
    void loadPbrSet(SWARM_ASSETS.blueSteel, callbacks.onBlueSteelReady);
    void this.loadEnvironment(renderer, callbacks.onEnvironmentReady);
  }

  private async loadEnvironment(
    renderer: THREE.WebGLRenderer,
    onReady?: (target: THREE.WebGLRenderTarget) => void
  ): Promise<void> {
    let pmrem: THREE.PMREMGenerator | null = null;
    let hdr: THREE.DataTexture | null = null;
    try {
      hdr = await new RGBELoader().loadAsync(SWARM_ASSETS.environment);
      if (this.disposed) {
        return;
      }
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const target = pmrem.fromEquirectangular(hdr);
      if (this.disposed) {
        target.dispose();
        return;
      }
      if (this.envTarget) {
        this.envTarget.dispose();
      }
      this.envTarget = target;
      onReady?.(target);
    } catch {
      // Fallback: scene remains directionally lit
    } finally {
      hdr?.dispose();
      pmrem?.dispose();
    }
  }

  dispose(): void {
    this.disposed = true;
    for (const tex of this.ownedTextures) {
      tex.dispose();
    }
    this.ownedTextures.length = 0;
    if (this.envTarget) {
      this.envTarget.dispose();
      this.envTarget = null;
    }
  }
}
