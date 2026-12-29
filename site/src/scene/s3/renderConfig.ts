export const BLOOM_LAYER = 1;

export const S3_RENDER = {
  background: 0x02060b,
  fogColor: 0x07131f,
  fogDensity: 0.0105,

  exposure: 1.18,
  environmentIntensity: 0.92,
  environmentRotationY: 0.65,

  desktopAgents: 288,
  mobileAgents: 120,

  desktopDpr: 1.75,
  mobileDpr: 1.25,

  bloom: {
    desktopStrength: 0.58,
    mobileStrength: 0.4,
    desktopRadius: 0.32,
    mobileRadius: 0.22,
    threshold: 1.05,
    desktopResolutionScale: 0.5,
    mobileResolutionScale: 0.4,
  },

  optics: {
    idle: 2.2,
    cohort: 3.6,
    communicating: 5.2,
    selected: 4.6,
    completion: 3.8,
    contention: 4.0,
  },

  atmosphere: {
    desktopDust: 1800,
    mobileDust: 450,
    desktopShafts: 4,
    mobileShafts: 2,
  },

  ribbons: {
    desktopFull: 160,
    desktopReduced: 96,
    desktopMin: 48,
    mobileFull: 48,
    mobileReduced: 32,
    mobileMin: 20,
  },
} as const;
