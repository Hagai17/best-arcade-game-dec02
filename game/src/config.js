// Emberwing — tuning and palette. One place for every number the game
// balances on, so a wave can be retuned without touching the logic.

export const VIEW = { w: 960, h: 600 };

export const PLAYER = {
  radius: 13,
  accel: 2400,
  maxSpeed: 285,
  friction: 5.2,
  dashSpeed: 860,
  dashTime: 0.16,
  dashCooldown: 1.35,
  invulnerableAfterHit: 1.6,
  trailEvery: 0.016,
};

export const POLLEN = {
  radius: 9,
  value: 10,
  onField: 7,
  spawnEvery: 0.9,
  bobAmp: 3,
};

export const SUNSPORE = {
  radius: 15,
  value: 50,
  // a sunspore appears at most once per wave, only after the wave is half done
  minWave: 1,
  chancePerSecond: 0.05,
};

export const BEETLE = {
  radius: 15,
  baseSpeed: 78,
  speedPerWave: 9,
  maxSpeed: 235,
  baseCount: 2,
  perWave: 1,
  maxCount: 13,
  spawnEvery: 2.6,
  grazeRadius: 34,
  grazeValue: 25,
};

export const COMBO = {
  windowSeconds: 2.5,
  perTier: 4, // every 4 chained pickups raises the multiplier one step
  maxMultiplier: 8,
};

export const WAVES = {
  quotaBase: 8, // pollen to collect to clear wave 1
  quotaPerWave: 2,
  quotaMax: 20,
  clearBonus: 250, // times the wave number
  lifeEveryWaves: 3, // +1 life (max 3) every third wave cleared
  maxLives: 3,
};

export const POWERUP = {
  shieldSeconds: 0, // shield is a one-hit charge, not a timer
  magnetSeconds: 6,
  chancePerSecond: 0.045,
};

// Night-garden palette: amber light on deep indigo, threats in hot red.
export const COLORS = {
  skyTop: '#141232',
  skyMid: '#1d1a44',
  skyBottom: '#2c2154',
  moon: '#f5eeda',
  moonGlow: 'rgba(245, 238, 218, 0.16)',
  grassDark: '#0d1f16',
  grassMid: '#14301f',
  grassLight: '#1d4a2c',
  pollen: '#ffd34d',
  pollenCore: '#fff3c4',
  sunspore: '#ff7ad9',
  sunsporeCore: '#ffe3f6',
  mothBody: '#ffb347',
  mothWing: '#ffd98a',
  mothGlow: 'rgba(255, 179, 71, 0.35)',
  beetleShell: '#3a0d16',
  beetleBelly: '#7a1626',
  beetleEye: '#ff4d4d',
  beetleGlow: 'rgba(255, 77, 77, 0.22)',
  shield: '#7de3ff',
  magnet: '#9dff8a',
  hudText: '#fff7dd',
  hudDim: 'rgba(255, 247, 221, 0.62)',
  danger: '#ff5a5a',
  banner: '#ffe9a8',
};
