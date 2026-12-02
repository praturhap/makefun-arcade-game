// Pollen drops, the magnet that pulls them in, and the combo multiplier they feed.

import { COMBO, POLLEN, SCORE, COLORS } from './config.js';
import { burst, floatText } from './particles.js';

export function dropPollen(world, x, y, count) {
  const rng = world.rng;
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const s = rng.range(60, 220);
    world.pollen.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: POLLEN.life, r: 5, bob: rng.range(0, 6.28) });
  }
}

// Score with the current multiplier applied.
export function addScore(world, base) {
  const gained = base * world.mult;
  world.score += gained;
  return gained;
}

// Each kill or pickup feeds the chain; a full chain raises the multiplier.
export function feedCombo(world, amount = 1) {
  world.comboTimer = COMBO.timeout;
  world.decayTimer = 0;
  world.chain += amount;
  while (world.chain >= COMBO.chainPerLevel && world.mult < COMBO.maxMult) {
    world.chain -= COMBO.chainPerLevel;
    world.mult++;
    world.bestMult = Math.max(world.bestMult, world.mult);
    floatText(world, world.player.x, world.player.y - 34, `COMBO x${world.mult}`, COLORS.yellow, 26, 1.1);
  }
  if (world.mult >= COMBO.maxMult) world.chain = Math.min(world.chain, COMBO.chainPerLevel - 1);
}

// Without a kill for three seconds the multiplier bleeds away.
export function updateCombo(world, dt) {
  if (world.mult <= 1 && world.chain === 0) return;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    return;
  }
  world.decayTimer -= dt;
  if (world.decayTimer <= 0) {
    world.decayTimer = COMBO.decayEvery;
    if (world.mult > 1) world.mult--;
    else world.chain = 0;
    world.chain = 0;
  }
}

export function updatePollen(world, dt) {
  const p = world.player;
  const reach = POLLEN.magnetRadius + world.mult * 8;
  for (const g of world.pollen) {
    g.life -= dt;
    g.bob += dt * 5;
    const dx = p.x - g.x;
    const dy = p.y - g.y;
    const d = Math.hypot(dx, dy) || 1;
    if (p.alive && (world.vacuum || d < reach)) {
      const pull = POLLEN.pull * (world.vacuum ? 1.4 : 1 - d / reach + 0.25);
      g.vx += (dx / d) * pull * dt;
      g.vy += (dy / d) * pull * dt;
    }
    const drag = Math.exp(-(world.vacuum || d < reach ? 2.2 : 3.4) * dt);
    g.vx *= drag;
    g.vy *= drag;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (p.alive && d < p.r + 12) {
      g.life = 0;
      addScore(world, SCORE.pollen);
      feedCombo(world, 0.5);
      burst(world, g.x, g.y, COLORS.pollen, 4, 130, 0.35);
      world.sfx('pickup', Math.min(8, world.mult));
    }
  }
  world.pollen = world.pollen.filter((g) => g.life > 0);
  if (world.vacuum && world.pollen.length === 0) world.vacuum = false;
}
