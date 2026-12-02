// All tuning numbers, colours and the wave table live here.

export const W = 1280;
export const H = 720;

export const FONT = 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace';

export const COLORS = {
  void: '#07040f',
  nebulaA: '#2a0f55',
  nebulaB: '#12082e',
  cyan: '#3df5ff',
  magenta: '#ff3fb4',
  yellow: '#ffe83d',
  orange: '#ff8a2b',
  purple: '#b56bff',
  white: '#f4f0ff',
  red: '#ff3b4a',
  pollen: '#9dffb0',
  dim: '#8f86b8',
};

export const PLAYER = {
  radius: 11,
  speed: 340,
  smoothing: 16,
  fireDelay: 0.11,
  bulletSpeed: 900,
  bulletLife: 0.75,
  dashTime: 0.2,
  dashSpeed: 1150,
  dashCooldown: 1.5,
  invulnAfterHit: 1.5,
  startLives: 3,
  maxLives: 3,
};

export const ENEMY = {
  mite:     { r: 13, hp: 1, speed: 125, score: 100, color: COLORS.magenta, pollen: 1, label: 'MITE' },
  weaver:   { r: 16, hp: 2, speed: 95,  score: 250, color: COLORS.yellow,  pollen: 2, label: 'WEAVER' },
  splitter: { r: 25, hp: 5, speed: 62,  score: 300, color: COLORS.orange,  pollen: 3, label: 'SPLITTER' },
  orbiter:  { r: 15, hp: 2, speed: 260, score: 200, color: COLORS.purple,  pollen: 2, label: 'ORBITER' },
};

export const COMBO = {
  timeout: 3,
  maxMult: 8,
  chainPerLevel: 4,
  decayEvery: 1,
};

export const SCORE = {
  pollen: 25,
  risk: 50,
  waveClear: 100,
};

export const POLLEN = {
  magnetRadius: 175,
  pull: 1500,
  life: 9,
};

// What a wave contains. Each wave adds more bodies, more speed and a wider mix.
export function waveSpec(n) {
  const mites = Math.min(30, 5 + 2 * n);
  const weavers = n >= 2 ? Math.min(8, 1 + Math.floor((n - 2) / 2)) : 0;
  const splitters = n >= 3 ? Math.min(5, 1 + Math.floor((n - 3) / 2)) : 0;
  const orbiters = n >= 5 ? Math.min(7, 1 + Math.floor((n - 5) / 2)) : 0;
  const notes = {
    1: 'MOVE. SHOOT. COLLECT THE POLLEN.',
    2: 'WEAVERS FIRE SPORE SHOTS',
    3: 'SPLITTERS BURST INTO MITES',
    5: 'ORBITERS CIRCLE, THEN CHARGE',
  };
  return {
    mites, weavers, splitters, orbiters,
    speedMul: Math.min(1.8, 1 + 0.04 * n),
    interval: Math.max(0.22, 0.85 - 0.04 * n),
    maxAlive: Math.min(42, 11 + 2 * n),
    note: notes[n] ?? '',
  };
}
