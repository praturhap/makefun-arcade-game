// The four enemy kinds: how they spawn, move, shoot, take damage and die.

import { W, H, ENEMY, COLORS } from './config.js';
import { burst, ring, floatText, addShake } from './particles.js';
import { dropPollen, addScore, feedCombo } from './pickups.js';

export function spawnEnemy(world, type, x, y, opts = {}) {
  const def = ENEMY[type];
  const small = Boolean(opts.small);
  const e = {
    type,
    x, y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    r: small ? def.r * 0.68 : def.r,
    hp: small ? 1 : def.hp,
    small,
    age: 0,
    flash: 0,
    stun: 0,
    phase: world.rng.range(0, 6.28),
    speedMul: world.speedMul ?? 1,
    shootT: world.rng.range(1.2, 2.6),
    state: 'orbit',
    stateT: world.rng.range(2, 3.5),
    orbitA: world.rng.range(0, 6.28),
    orbitDir: world.rng.sign(),
    lockX: 0,
    lockY: 0,
    dashId: -1,
    dead: false,
  };
  world.enemies.push(e);
  return e;
}

// A point just outside one of the four edges.
export function edgeSpawnPoint(world) {
  const rng = world.rng;
  const side = rng.int(0, 3);
  const m = 40;
  if (side === 0) return [rng.range(0, W), -m];
  if (side === 1) return [W + m, rng.range(0, H)];
  if (side === 2) return [rng.range(0, W), H + m];
  return [-m, rng.range(0, H)];
}

function steer(e, tx, ty, speed, turn, dt) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const k = 1 - Math.exp(-turn * dt);
  e.vx += ((dx / d) * speed - e.vx) * k;
  e.vy += ((dy / d) * speed - e.vy) * k;
}

const behaviours = {
  mite(world, e, p, dt) {
    const speed = ENEMY.mite.speed * e.speedMul * (e.small ? 1.35 : 1);
    steer(e, p.x, p.y, speed, 3.2, dt);
  },

  weaver(world, e, p, dt) {
    const away = Math.atan2(e.y - p.y, e.x - p.x);
    const wantX = p.x + Math.cos(away) * 330;
    const wantY = p.y + Math.sin(away) * 330;
    const sway = Math.sin(e.age * 2.3 + e.phase) * 150;
    steer(e, wantX - Math.sin(away) * sway, wantY + Math.cos(away) * sway, ENEMY.weaver.speed * e.speedMul, 2.4, dt);
    e.shootT -= dt;
    if (e.shootT < 0.4) e.flash = Math.max(e.flash, 0.05);
    if (e.shootT <= 0 && p.alive) {
      e.shootT = Math.max(1.3, 2.7 - world.wave * 0.08);
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      const sp = Math.min(290, 190 + world.wave * 5);
      world.spores.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, life: 6, age: 0 });
    }
  },

  splitter(world, e, p, dt) {
    steer(e, p.x, p.y, ENEMY.splitter.speed * e.speedMul, 1.6, dt);
  },

  orbiter(world, e, p, dt) {
    e.stateT -= dt;
    if (e.state === 'orbit') {
      e.orbitA += e.orbitDir * 1.25 * dt;
      steer(e, p.x + Math.cos(e.orbitA) * 260, p.y + Math.sin(e.orbitA) * 260, ENEMY.orbiter.speed * e.speedMul, 4, dt);
      if (e.stateT <= 0) {
        e.state = 'aim';
        e.stateT = 0.6;
      }
    } else if (e.state === 'aim') {
      e.vx *= Math.exp(-9 * dt);
      e.vy *= Math.exp(-9 * dt);
      const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
      e.lockX = (p.x - e.x) / d;
      e.lockY = (p.y - e.y) / d;
      if (e.stateT <= 0) {
        e.state = 'charge';
        e.stateT = 0.85;
      }
    } else {
      e.vx = e.lockX * 560;
      e.vy = e.lockY * 560;
      if (e.stateT <= 0) {
        e.state = 'orbit';
        e.stateT = world.rng.range(2.2, 3.6);
        e.orbitA = Math.atan2(e.y - p.y, e.x - p.x);
      }
    }
  },
};

export function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.age += dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.stun > 0) {
      e.stun -= dt;
      e.vx *= Math.exp(-4 * dt);
      e.vy *= Math.exp(-4 * dt);
    } else {
      behaviours[e.type](world, e, p, dt);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
  separate(world.enemies);
  for (const s of world.spores) {
    s.age += dt;
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  world.spores = world.spores.filter((s) => s.life > 0 && s.x > -40 && s.x < W + 40 && s.y > -40 && s.y < H + 40);
}

// Keep bodies from stacking into one blob.
function separate(list) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = (a.r + b.r) * 0.8;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) * 0.5;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }
}

export function damageEnemy(world, e, amount) {
  if (e.dead) return false;
  e.hp -= amount;
  e.flash = 0.1;
  if (e.hp <= 0) {
    killEnemy(world, e);
    return true;
  }
  return false;
}

function killEnemy(world, e) {
  const def = ENEMY[e.type];
  e.dead = true;
  world.kills++;
  const base = e.small ? Math.round(def.score * 0.4) : def.score;
  const gained = addScore(world, base);
  feedCombo(world, 1);
  floatText(world, e.x, e.y - 8, `+${gained}`, def.color, e.small ? 18 : 24);
  burst(world, e.x, e.y, def.color, e.small ? 12 : 26, e.small ? 230 : 360, 0.7);
  burst(world, e.x, e.y, COLORS.white, 6, 200, 0.4);
  ring(world, e.x, e.y, def.color, e.small ? 36 : 64, 0.35);
  addShake(world, e.small ? 2 : e.type === 'splitter' ? 7 : 4);
  dropPollen(world, e.x, e.y, e.small ? 1 : def.pollen);
  world.sfx('boom');
  if (e.type === 'splitter') {
    for (let i = 0; i < 3; i++) {
      const a = e.phase + (i * Math.PI * 2) / 3;
      spawnEnemy(world, 'mite', e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14, { small: true, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260 });
    }
  }
}

export function sweepDead(world) {
  world.enemies = world.enemies.filter((e) => !e.dead);
}

export function nearestEnemy(world) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const e of world.enemies) {
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}
