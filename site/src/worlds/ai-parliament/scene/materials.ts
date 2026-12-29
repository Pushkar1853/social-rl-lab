import * as THREE from 'three';
import type { AgentVisualStatus } from '../simulation/types';
import {
  createClockDialTexture,
  createContactShadowTexture,
  createCrestTexture,
} from './proceduralTextures';

export const STATUS_COLORS: Record<AgentVisualStatus, number> = {
  active: 0x5be3ff,
  audit: 0xffb84d,
  juror: 0x9ceeff,
  expelled: 0xff4d5a,
};

export interface MaterialRegistry {
  // Architecture & furniture PBR materials
  readonly oakPanel: THREE.MeshStandardMaterial;
  readonly oakTimber: THREE.MeshStandardMaterial;
  readonly oakDark: THREE.MeshStandardMaterial;
  readonly oakPolished: THREE.MeshStandardMaterial;
  readonly leatherBase: THREE.MeshPhysicalMaterial;
  readonly leatherCushion: THREE.MeshPhysicalMaterial;
  readonly leatherButton: THREE.MeshStandardMaterial;
  readonly carpet: THREE.MeshStandardMaterial;
  readonly crimsonLine: THREE.MeshStandardMaterial;
  readonly brassAged: THREE.MeshStandardMaterial;
  readonly brassPolished: THREE.MeshStandardMaterial;
  readonly clerestoryGlass: THREE.MeshStandardMaterial;
  readonly lampFilament: THREE.MeshStandardMaterial;
  readonly clockDial: THREE.MeshStandardMaterial;
  readonly clockHand: THREE.MeshStandardMaterial;
  readonly speakerCrest: THREE.MeshStandardMaterial;
  readonly contactShadow: THREE.MeshBasicMaterial;
  readonly paperPage: THREE.MeshStandardMaterial;
  readonly bookBindings: readonly THREE.MeshStandardMaterial[];

  // Tesla Optimus Gen 2 shared materials
  readonly robotShell: THREE.MeshPhysicalMaterial;
  readonly robotShellDimmed: THREE.MeshPhysicalMaterial;
  readonly robotVisor: THREE.MeshPhysicalMaterial;
  readonly robotActuator: THREE.MeshStandardMaterial;
  readonly robotFlexJoint: THREE.MeshStandardMaterial;
  readonly statusRimMaterials: Record<AgentVisualStatus, THREE.MeshStandardMaterial>;
  readonly statusRimDimmed: THREE.MeshStandardMaterial;

  dispose: () => void;
}

const ASSET_ROOT = `${import.meta.env.BASE_URL}textures/ai-parliament/`;

export function createMaterialRegistry(
  renderer: THREE.WebGLRenderer
): MaterialRegistry {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTextures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  const loadMap = (file: string, diffuse = false): THREE.Texture => {
    const tex = loader.load(`${ASSET_ROOT}${file}`);
    tex.colorSpace = diffuse ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return trackTex(tex);
  };

  const loadPBR = (name: string) => ({
    map: loadMap(`${name}_diff.jpg`, true),
    normalMap: loadMap(`${name}_nor.jpg`, false),
    roughnessMap: loadMap(`${name}_rough.jpg`, false),
  });

  const oakPanelMaps = loadPBR('oak_panel');
  const oakTimberMaps = loadPBR('oak_timber');
  const leatherMaps = loadPBR('leather');
  const carpetMaps = loadPBR('carpet');
  const brassMaps = loadPBR('brass');

  const oakPanel = trackMat(
    new THREE.MeshStandardMaterial({
      ...oakPanelMaps,
      color: 0xc3a184,
      roughness: 0.95,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.85, 0.85),
    })
  );

  const oakTimber = trackMat(
    new THREE.MeshStandardMaterial({
      ...oakTimberMaps,
      color: 0xb89472,
      roughness: 0.86,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.65, 0.65),
    })
  );

  const oakDark = trackMat(
    new THREE.MeshStandardMaterial({
      ...oakTimberMaps,
      color: 0x856548,
      roughness: 0.9,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.6, 0.6),
    })
  );

  const oakPolished = trackMat(
    new THREE.MeshStandardMaterial({
      ...oakTimberMaps,
      color: 0xc9a47b,
      roughness: 0.68,
      metalness: 0.02,
      normalScale: new THREE.Vector2(0.35, 0.35),
    })
  );

  const leatherBase = trackMat(
    new THREE.MeshPhysicalMaterial({
      ...leatherMaps,
      color: 0x0e5c36,
      roughness: 0.82,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.52,
      normalScale: new THREE.Vector2(0.48, 0.48),
    })
  );

  const leatherCushion = trackMat(
    new THREE.MeshPhysicalMaterial({
      ...leatherMaps,
      color: 0x11663c,
      roughness: 0.76,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.46,
      normalScale: new THREE.Vector2(0.42, 0.42),
    })
  );

  const leatherButton = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x083820,
      roughness: 0.58,
      metalness: 0.02,
    })
  );

  const carpet = trackMat(
    new THREE.MeshStandardMaterial({
      ...carpetMaps,
      color: 0x2a5a40,
      roughness: 1.0,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.75, 0.75),
    })
  );

  const crimsonLine = trackMat(
    new THREE.MeshStandardMaterial({
      ...carpetMaps,
      color: 0x8e1f26,
      roughness: 0.92,
      metalness: 0.0,
      normalScale: new THREE.Vector2(0.4, 0.4),
    })
  );

  const brassAged = trackMat(
    new THREE.MeshStandardMaterial({
      ...brassMaps,
      color: 0xd6b04c,
      roughness: 0.72,
      metalness: 0.92,
      normalScale: new THREE.Vector2(0.22, 0.22),
    })
  );

  const brassPolished = trackMat(
    new THREE.MeshStandardMaterial({
      ...brassMaps,
      color: 0xe4bf5c,
      roughness: 0.42,
      metalness: 0.94,
      normalScale: new THREE.Vector2(0.15, 0.15),
    })
  );

  const clerestoryGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2be82,
      emissive: 0xd99b4e,
      emissiveIntensity: 0.30,
      roughness: 0.42,
      metalness: 0.0,
    })
  );

  const lampFilament = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7e3,
      emissive: 0xffd38c,
      emissiveIntensity: 2.6,
      roughness: 0.15,
      metalness: 0.0,
    })
  );

  const clockDialTex = trackTex(createClockDialTexture());
  const clockDial = trackMat(
    new THREE.MeshStandardMaterial({
      map: clockDialTex,
      roughness: 0.65,
      metalness: 0.0,
      emissive: 0xffe6b8,
      emissiveMap: clockDialTex,
      emissiveIntensity: 0.18,
    })
  );

  const clockHand = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16120e,
      roughness: 0.42,
      metalness: 0.55,
    })
  );

  const crestTex = trackTex(createCrestTexture());
  const speakerCrest = trackMat(
    new THREE.MeshStandardMaterial({
      map: crestTex,
      roughness: 0.48,
      metalness: 0.62,
    })
  );

  const shadowTex = trackTex(createContactShadowTexture());
  const contactShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );

  const paperPage = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeae0c8,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const bookBindings = [0x15472f, 0x5c1d22, 0x26354d, 0x4f3520].map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        ...leatherMaps,
        color: hex,
        roughness: 0.78,
        metalness: 0.04,
        normalScale: new THREE.Vector2(0.3, 0.3),
      })
    )
  );

  // Tesla Optimus Gen 2 shared materials
  const robotShell = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf0f2f5,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
  );

  const robotShellDimmed = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7a7e84,
      roughness: 0.42,
      metalness: 0.1,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    })
  );

  const robotVisor = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x090b10,
      roughness: 0.04,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const robotActuator = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171a20,
      metalness: 0.78,
      roughness: 0.34,
    })
  );

  const robotFlexJoint = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101216,
      metalness: 0.12,
      roughness: 0.72,
    })
  );

  const makeRim = (hex: number, intensity: number) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness: 0.2,
        metalness: 0.1,
      })
    );

  const statusRimMaterials: Record<AgentVisualStatus, THREE.MeshStandardMaterial> = {
    active: makeRim(STATUS_COLORS.active, 1.55),
    audit: makeRim(STATUS_COLORS.audit, 1.85),
    juror: makeRim(STATUS_COLORS.juror, 2.05),
    expelled: makeRim(STATUS_COLORS.expelled, 2.2),
  };

  const statusRimDimmed = makeRim(0x3a2024, 0.22);

  return {
    oakPanel,
    oakTimber,
    oakDark,
    oakPolished,
    leatherBase,
    leatherCushion,
    leatherButton,
    carpet,
    crimsonLine,
    brassAged,
    brassPolished,
    clerestoryGlass,
    lampFilament,
    clockDial,
    clockHand,
    speakerCrest,
    contactShadow,
    paperPage,
    bookBindings,
    robotShell,
    robotShellDimmed,
    robotVisor,
    robotActuator,
    robotFlexJoint,
    statusRimMaterials,
    statusRimDimmed,
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
