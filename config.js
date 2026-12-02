// EMBERFALL — tuning constants. One place for every number the game balances on,
// so the world, the renderer and the screenshot autopilot all read the same truth.
export const FIELD = {
  width: 960,
  height: 540,
  // Playable area inset: the bird never hides under the HUD bar.
  top: 64,
  bottom: 528,
};

export const PLAYER = {
  radius: 16,
  // Top speed in pixels per second; steering eases toward it so motion feels weighty.
  speed: 470,
  accel: 2600,
  // Seconds of blinking safety after a shard hits.
  invulnerableSeconds: 1.6,
  // Trail particles shed per second while moving.
  trailPerSecond: 90,
};

export const SPARK = {
  radius: 11,
  basePoints: 10,
  // Seconds between spark spawns at wave 1; each wave shaves a little off, to a floor.
  spawnEvery: 0.55,
  spawnStepPerWave: 0.04,
  spawnFloor: 0.26,
  fallSpeed: 95,
  fallSpeedPerWave: 12,
  wobbleAmplitude: 26,
  wobbleFrequency: 1.6,
};

export const SHARD = {
  radius: 15,
  spawnEvery: 1.15,
  spawnStepPerWave: 0.07,
  spawnFloor: 0.5,
  fallSpeed: 150,
  fallSpeedPerWave: 22,
  spinSpeed: 2.4,
};

export const SUNSPARK = {
  radius: 18,
  basePoints: 50,
  fallSpeed: 70,
};

// Combo: collecting again within this window raises the multiplier (cap COMBO_MAX).
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 5;
// Sparks collected to finish a wave and raise the difficulty.
export const SPARKS_PER_WAVE = 15;

export const LIVES_START = 3;
export const STEP = 1 / 60;

export const COLORS = {
  skyTop: '#0b1026',
  skyMid: '#1b2a52',
  skyBottom: '#3a2b5e',
  auroraA: 'rgba(64, 224, 180, 0.20)',
  auroraB: 'rgba(150, 110, 255, 0.16)',
  moon: '#f5edd0',
  spark: '#ffd75e',
  sparkCore: '#fff3c4',
  sunSpark: '#ffb347',
  shard: '#8b93b8',
  shardEdge: '#e5484d',
  birdBody: '#ff9a3d',
  birdBelly: '#ffd75e',
  birdWing: '#ff7b2f',
  hudText: '#ffffff',
  hudDim: '#c9d2ff',
  heart: '#ff5d73',
  heartEmpty: 'rgba(255,255,255,0.22)',
  banner: '#ffd75e',
  danger: '#ff5d73',
};
