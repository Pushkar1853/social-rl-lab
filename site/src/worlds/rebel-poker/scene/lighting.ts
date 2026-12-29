import { gsap } from 'gsap';
import * as THREE from 'three';
import type { TableMode } from './table';

export interface SaloonLighting {
  readonly group: THREE.Group;
  readonly sun: THREE.DirectionalLight;
  readonly lamp: THREE.SpotLight;
  readonly setMode: (
    mode: TableMode,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    instant: boolean
  ) => void;
  readonly dispose: () => void;
}

const SALOON_CFG = {
  sunIntensity: 2.9,
  sunColor: new THREE.Color(0xffd39a),
  sunPos: new THREE.Vector3(-3.8, 3.1, -1.5),
  sunTarget: new THREE.Vector3(0.35, 0.76, 0.2),
  lampIntensity: 18,
  hemiIntensity: 0.34,
  hemiSky: new THREE.Color(0xa6b8ce),
  hemiGround: new THREE.Color(0x352317),
  rimIntensity: 8.5,
  sconceIntensity: 1.35,
  frontFillIntensity: 1.45,
  envIntensity: 0.42,
  exposure: 1.06,
  fogColor: new THREE.Color(0x1f150e),
  fogDensity: 0.092,
  bgColor: new THREE.Color(0x160f0b),
};

const CAMP_CFG = {
  sunIntensity: 3.7,
  sunColor: new THREE.Color(0xffb970),
  sunPos: new THREE.Vector3(-5.1, 2.05, -1.2),
  sunTarget: new THREE.Vector3(0.3, 0.76, 0.15),
  lampIntensity: 0,
  hemiIntensity: 0.46,
  hemiSky: new THREE.Color(0xd8a882),
  hemiGround: new THREE.Color(0x3d2818),
  rimIntensity: 5.5,
  sconceIntensity: 0,
  frontFillIntensity: 1.15,
  envIntensity: 0.5,
  exposure: 1.12,
  fogColor: new THREE.Color(0x3a2518),
  fogDensity: 0.052,
  bgColor: new THREE.Color(0x2c1b12),
};

export function createSaloonLighting(isMobile: boolean): SaloonLighting {
  const group = new THREE.Group();
  const activeTweens: gsap.core.Tween[] = [];

  // Cool sky / warm timber ground hemisphere fill
  const hemi = new THREE.HemisphereLight(
    SALOON_CFG.hemiSky.getHex(),
    SALOON_CFG.hemiGround.getHex(),
    SALOON_CFG.hemiIntensity
  );
  group.add(hemi);

  // Primary asymmetrical sunlit left saloon window directional light
  const sun = new THREE.DirectionalLight(
    SALOON_CFG.sunColor.getHex(),
    SALOON_CFG.sunIntensity
  );
  sun.position.copy(SALOON_CFG.sunPos);
  sun.target.position.copy(SALOON_CFG.sunTarget);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -2.35,
    right: 2.35,
    top: 2.15,
    bottom: -2.15,
    near: 0.1,
    far: 11,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.0018;
  sun.shadow.radius = 2.5;
  group.add(sun);
  group.add(sun.target);

  // Warm overhead pendant pool spotlight (saloon mode)
  const lamp = new THREE.SpotLight(
    0xffbd79,
    SALOON_CFG.lampIntensity,
    5.4,
    Math.PI / 3.9,
    0.72,
    2
  );
  lamp.position.set(0, 2.56, -0.05);
  lamp.target.position.set(0, 0.76, 0);
  lamp.castShadow = !isMobile;
  if (!isMobile) {
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.camera.near = 0.2;
    lamp.shadow.camera.far = 5.2;
    lamp.shadow.bias = -0.00012;
    lamp.shadow.normalBias = 0.0014;
    lamp.shadow.radius = 2.2;
    lamp.shadow.camera.updateProjectionMatrix();
  }
  group.add(lamp);
  group.add(lamp.target);

  // Golden window rim spotlight separating the opponent silhouette
  const rimSpot = new THREE.SpotLight(
    0xffc187,
    SALOON_CFG.rimIntensity,
    5.5,
    Math.PI / 3.2,
    0.85,
    1.8
  );
  rimSpot.position.set(-1.6, 2.1, -2.5);
  rimSpot.target.position.set(0, 1.35, -1.35);
  group.add(rimSpot);
  group.add(rimSpot.target);

  // Soft foreground reading fill so fanned hole cards stay crisp without flattening shadows
  const frontFill = new THREE.PointLight(
    0xffe0b8,
    SALOON_CFG.frontFillIntensity,
    4.8,
    1.7
  );
  frontFill.position.set(0.15, 1.75, 2.05);
  group.add(frontFill);

  // Local back-wall oil sconce glow pools
  const sconces: THREE.PointLight[] = [];
  for (const sx of [-2.4, 2.4]) {
    const sconce = new THREE.PointLight(
      0xff9d52,
      SALOON_CFG.sconceIntensity,
      4.5,
      1.8
    );
    sconce.position.set(sx, 2.25, -3.55);
    group.add(sconce);
    sconces.push(sconce);
  }

  const killTweens = () => {
    for (const tw of activeTweens) tw.kill();
    activeTweens.length = 0;
  };

  const setMode = (
    mode: TableMode,
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    instant: boolean
  ) => {
    killTweens();
    const target = mode === 'camp' ? CAMP_CFG : SALOON_CFG;
    const dur = instant ? 0 : 0.3;

    if (dur === 0) {
      sun.intensity = target.sunIntensity;
      sun.color.copy(target.sunColor);
      sun.position.copy(target.sunPos);
      sun.target.position.copy(target.sunTarget);
      lamp.intensity = target.lampIntensity;
      hemi.intensity = target.hemiIntensity;
      hemi.color.copy(target.hemiSky);
      hemi.groundColor.copy(target.hemiGround);
      rimSpot.intensity = target.rimIntensity;
      frontFill.intensity = target.frontFillIntensity;
      for (const s of sconces) s.intensity = target.sconceIntensity;
      scene.environmentIntensity = target.envIntensity;
      renderer.toneMappingExposure = target.exposure;
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(target.bgColor);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(target.fogColor);
        scene.fog.density = target.fogDensity;
      }
      return;
    }

    const proxy = { t: 0 };
    const startSunColor = sun.color.clone();
    const startSunPos = sun.position.clone();
    const startHemiSky = hemi.color.clone();
    const startHemiGround = hemi.groundColor.clone();
    const startBg =
      scene.background instanceof THREE.Color
        ? scene.background.clone()
        : new THREE.Color(0x160f0b);
    const startFogColor =
      scene.fog instanceof THREE.FogExp2
        ? scene.fog.color.clone()
        : new THREE.Color(0x1f150e);
    const startFogDensity =
      scene.fog instanceof THREE.FogExp2 ? scene.fog.density : 0.092;
    const startSunInt = sun.intensity;
    const startLampInt = lamp.intensity;
    const startHemiInt = hemi.intensity;
    const startRimInt = rimSpot.intensity;
    const startFillInt = frontFill.intensity;
    const startSconceInt = sconces[0]?.intensity ?? 0;
    const startEnvInt = scene.environmentIntensity;
    const startExposure = renderer.toneMappingExposure;

    activeTweens.push(
      gsap.to(proxy, {
        t: 1,
        duration: dur,
        ease: 'power2.inOut',
        onUpdate: () => {
          const k = proxy.t;
          sun.intensity = THREE.MathUtils.lerp(startSunInt, target.sunIntensity, k);
          sun.color.copy(startSunColor).lerp(target.sunColor, k);
          sun.position.lerpVectors(startSunPos, target.sunPos, k);
          lamp.intensity = THREE.MathUtils.lerp(startLampInt, target.lampIntensity, k);
          hemi.intensity = THREE.MathUtils.lerp(startHemiInt, target.hemiIntensity, k);
          hemi.color.copy(startHemiSky).lerp(target.hemiSky, k);
          hemi.groundColor.copy(startHemiGround).lerp(target.hemiGround, k);
          rimSpot.intensity = THREE.MathUtils.lerp(startRimInt, target.rimIntensity, k);
          frontFill.intensity = THREE.MathUtils.lerp(
            startFillInt,
            target.frontFillIntensity,
            k
          );
          const si = THREE.MathUtils.lerp(startSconceInt, target.sconceIntensity, k);
          for (const s of sconces) s.intensity = si;
          scene.environmentIntensity = THREE.MathUtils.lerp(
            startEnvInt,
            target.envIntensity,
            k
          );
          renderer.toneMappingExposure = THREE.MathUtils.lerp(
            startExposure,
            target.exposure,
            k
          );
          if (scene.background instanceof THREE.Color) {
            scene.background.copy(startBg).lerp(target.bgColor, k);
          }
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(startFogColor).lerp(target.fogColor, k);
            scene.fog.density = THREE.MathUtils.lerp(
              startFogDensity,
              target.fogDensity,
              k
            );
          }
        },
      })
    );
  };

  return {
    group,
    sun,
    lamp,
    setMode,
    dispose: killTweens,
  };
}
