// Wave director: builds each wave's roster, feeds it in, and moves on when the field is clear.

import { waveSpec, SCORE, PLAYER, COLORS, W, H } from './config.js';
import { spawnEnemy, edgeSpawnPoint } from './enemies.js';
import { floatText } from './particles.js';

export function startWave(world, n) {
  const spec = waveSpec(n);
  const queue = [];
  const add = (type, count) => { for (let i = 0; i < count; i++) queue.push(type); };
  add('mite', spec.mites);
  add('weaver', spec.weavers);
  add('splitter', spec.splitters);
  add('orbiter', spec.orbiters);
  world.rng.shuffle(queue);
  world.wave = n;
  world.speedMul = spec.speedMul;
  world.waveState = { spec, queue, spawnT: 1.6, phase: 'active', clearT: 0 };
  world.banner = { text: `WAVE ${n}`, sub: spec.note, t: 2.1, max: 2.1 };
  world.sfx('wave');
}

export function updateWaves(world, dt) {
  const ws = world.waveState;
  if (!ws) return;
  if (world.banner) {
    world.banner.t -= dt;
    if (world.banner.t <= 0) world.banner = null;
  }

  if (ws.phase === 'clear') {
    ws.clearT -= dt;
    if (ws.clearT <= 0) startWave(world, world.wave + 1);
    return;
  }

  if (ws.queue.length > 0) {
    ws.spawnT -= dt;
    if (ws.spawnT <= 0 && world.enemies.length < ws.spec.maxAlive) {
      const [x, y] = edgeSpawnPoint(world);
      spawnEnemy(world, ws.queue.pop(), x, y);
      ws.spawnT = ws.spec.interval;
    }
    return;
  }

  if (world.enemies.length === 0 && world.player.alive) {
    ws.phase = 'clear';
    ws.clearT = 2.4;
    world.vacuum = true;
    const bonus = SCORE.waveClear * world.wave;
    world.score += bonus;
    floatText(world, W / 2, H / 2 + 40, `WAVE CLEAR  +${bonus}`, COLORS.cyan, 34, 1.8);
    if (world.wave % 5 === 0 && world.lives < PLAYER.maxLives) {
      world.lives++;
      floatText(world, W / 2, H / 2 + 80, '+1 HEART', COLORS.red, 30, 1.8);
      world.sfx('life');
    }
  }
}
