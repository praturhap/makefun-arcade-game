// The mutable game state: one object holding everything a run needs.

import { W, H, PLAYER } from './config.js';
import { createRng } from './random.js';

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRng(seed),
    state: 'title', // title | play | gameover
    uiT: 0,
    sfx: () => {},
    frozen: false,
    godMode: false,
    noWaves: false,
    highScore: 0,
    stars: [],
  };
  for (let i = 0; i < 150; i++) {
    const z = world.rng.next();
    world.stars.push({ x: world.rng.range(0, W), y: world.rng.range(0, H), z, tw: world.rng.range(0, 6.28) });
  }
  resetRun(world);
  return world;
}

export function resetRun(world) {
  Object.assign(world, {
    t: 0,
    score: 0,
    wave: 0,
    lives: PLAYER.startLives,
    mult: 1,
    chain: 0,
    comboTimer: 0,
    decayTimer: 0,
    bestMult: 1,
    kills: 0,
    shake: 0,
    flash: 0,
    hitReason: '',
    hitReasonT: 0,
    deadT: 0,
    killedBy: '',
    vacuum: false,
    enemies: [],
    bullets: [],
    spores: [],
    pollen: [],
    particles: [],
    rings: [],
    texts: [],
    banner: null,
    waveState: null,
  });
  world.player = {
    x: W / 2,
    y: H / 2 + 80,
    vx: 0,
    vy: 0,
    r: PLAYER.radius,
    aim: -Math.PI / 2,
    fireT: 0,
    dashT: 0,
    dashCd: 0,
    dashId: 0,
    dashDx: 0,
    dashDy: -1,
    invuln: 0,
    trail: [],
    alive: true,
  };
}
