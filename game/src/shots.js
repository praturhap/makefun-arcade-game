// Screenshot staging: ?shot=title | play | play2 | end  (optional &seed=N).
// The scene is not painted by hand. It is built by running the real simulation for a short, scripted
// stretch with a simple autopilot, then frozen, so the frame comes from the game's own code.

import { W, H, COLORS } from './config.js';
import { resetRun } from './world.js';
import { spawnEnemy } from './enemies.js';
import { dropPollen } from './pickups.js';
import { stepPlay } from './simulation.js';
import { floatText } from './particles.js';

const STEP = 1 / 60;

const SCENES = {
  play: {
    wave: 4, score: 12450, mult: 5, chain: 2, lives: 2, steps: 80, dashAt: -1,
    player: [600, 410], roster: { mite: 10, weaver: 2, splitter: 2, orbiter: 1 },
    reason: 'HIT BY SPORE SHOT',
  },
  play2: {
    wave: 7, score: 28300, mult: 8, chain: 0, lives: 3, steps: 62, dashAt: 50,
    player: [420, 440], roster: { mite: 14, weaver: 3, splitter: 3, orbiter: 2 },
    reason: '',
  },
  end: {
    wave: 9, score: 34820, mult: 8, chain: 0, lives: 0, steps: 70, dashAt: -1,
    player: [640, 380], roster: { mite: 12, weaver: 3, splitter: 2, orbiter: 2 },
    reason: 'HIT BY SPORE SHOT',
  },
};

// A ring of enemies around the player at varied distances, in deterministic order.
function populate(world, scene) {
  const rng = world.rng;
  const [px, py] = scene.player;
  let index = 0;
  for (const [type, count] of Object.entries(scene.roster)) {
    for (let i = 0; i < count; i++) {
      const a = rng.range(0, Math.PI * 2);
      const d = 150 + rng.range(0, 1) * (type === 'weaver' ? 330 : 380) + index++ * 4;
      const x = Math.min(W - 40, Math.max(40, px + Math.cos(a) * d));
      const y = Math.min(H - 40, Math.max(190, py + Math.sin(a) * d * 0.8));
      spawnEnemy(world, type, x, y);
    }
  }
  for (let i = 0; i < 6; i++) {
    world.spores.push({ x: rng.range(120, W - 120), y: rng.range(200, H - 80), vx: rng.range(-90, 90), vy: rng.range(-90, 90), r: 7, life: 6, age: rng.range(0, 3) });
  }
  for (let i = 0; i < 9; i++) dropPollen(world, px + rng.range(-260, 260), py + rng.range(-200, 150), 2);
}

function autopilot(world, i, scene) {
  const p = world.player;
  let target = null;
  let best = Infinity;
  for (const e of world.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < best) {
      best = d;
      target = e;
    }
  }
  return {
    mx: Math.cos(i * 0.07),
    my: Math.sin(i * 0.09),
    aimX: target ? target.x : p.x + 100,
    aimY: target ? target.y : p.y,
    fire: true,
    dash: i === scene.dashAt,
  };
}

function buildArena(world, name) {
  const scene = SCENES[name];
  resetRun(world);
  world.noWaves = true;
  world.godMode = true;
  world.wave = scene.wave;
  world.speedMul = 1 + scene.wave * 0.04;
  world.player.x = scene.player[0];
  world.player.y = scene.player[1];
  world.mult = scene.mult;
  populate(world, scene);

  for (let i = 0; i < scene.steps; i++) {
    stepPlay(world, autopilot(world, i, scene), STEP);
    world.uiT += STEP;
  }

  const p = world.player;
  world.godMode = false;
  world.score = scene.score;
  world.mult = scene.mult;
  world.chain = scene.chain;
  world.bestMult = scene.mult;
  world.comboTimer = 2.4;
  world.lives = scene.lives;
  world.flash = 0;
  world.shake = 0;
  world.kills = scene.wave * 14 + 9;
  const target = world.enemies[0];
  world.reticle = { x: target ? target.x : p.x + 200, y: target ? target.y : p.y };
  p.invuln = 0;
  if (scene.reason) {
    world.hitReason = scene.reason;
    world.hitReasonT = 1.6;
  }
  if (name === 'play2') {
    floatText(world, p.x + 140, p.y - 40, 'RISK HARVEST +400', COLORS.cyan, 24, 1);
  }
  if (name === 'end') {
    p.alive = false;
    world.killedBy = scene.reason;
    world.state = 'gameover';
    world.highScore = 20110;
    world.uiT = 2.4;
  } else {
    world.state = 'play';
  }
}

export function stageShot(world, name) {
  world.frozen = true;
  if (name === 'title') {
    world.state = 'title';
    world.uiT = 2.3;
    return true;
  }
  if (SCENES[name]) {
    buildArena(world, name);
    return true;
  }
  world.frozen = false;
  return false;
}
