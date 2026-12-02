// Every overlap in the game: shots on enemies, dash through enemies, enemies and spores on the player.

import { ENEMY, SCORE, COLORS, PLAYER } from './config.js';
import { damageEnemy, sweepDead } from './enemies.js';
import { addScore, feedCombo } from './pickups.js';
import { burst, ring, floatText, addShake } from './particles.js';

const touching = (a, b, pad = 0) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r + pad) ** 2;

export function resolveCollisions(world) {
  const p = world.player;

  // Player shots against enemies.
  for (const b of world.bullets) {
    for (const e of world.enemies) {
      if (e.dead || !touching(b, e)) continue;
      b.life = 0;
      burst(world, b.x, b.y, ENEMY[e.type].color, 4, 160, 0.25);
      damageEnemy(world, e, 1);
      break;
    }
  }

  // The dash cuts through enemies and pays out for the risk.
  if (p.alive && p.dashT > 0) {
    for (const e of world.enemies) {
      if (e.dead || e.dashId === p.dashId || !touching(p, e, 8)) continue;
      e.dashId = p.dashId;
      const gained = addScore(world, SCORE.risk);
      feedCombo(world, 1);
      floatText(world, e.x, e.y - 26, `RISK HARVEST +${gained}`, COLORS.cyan, 22, 1.1);
      ring(world, e.x, e.y, COLORS.cyan, 80, 0.3);
      world.sfx('risk');
      damageEnemy(world, e, 2);
    }
  }

  // Enemy bodies and spores against the player.
  if (p.alive && p.invuln <= 0) {
    for (const e of world.enemies) {
      if (!e.dead && touching(p, e, -3)) return hurtPlayer(world, `HIT BY ${ENEMY[e.type].label}`);
    }
    for (const s of world.spores) {
      if (touching(p, s, -2)) return hurtPlayer(world, 'HIT BY SPORE SHOT');
    }
  }
  sweepDead(world);
}

function hurtPlayer(world, reason) {
  const p = world.player;
  sweepDead(world);
  if (world.godMode) return;
  world.lives--;
  p.invuln = PLAYER.invulnAfterHit;
  world.hitReason = reason;
  world.hitReasonT = 2.4;
  world.flash = 0.6;
  addShake(world, 22);
  world.mult = Math.max(1, Math.floor(world.mult / 2));
  world.chain = 0;
  burst(world, p.x, p.y, COLORS.red, 34, 420, 0.8);
  ring(world, p.x, p.y, COLORS.red, 180, 0.5);
  world.sfx('hurt');

  // Shock wave: shove nearby enemies away and wipe spore shots.
  for (const e of world.enemies) {
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 220) {
      e.vx += (dx / d) * 650;
      e.vy += (dy / d) * 650;
      e.stun = 0.45;
    }
  }
  world.spores = world.spores.filter((s) => (s.x - p.x) ** 2 + (s.y - p.y) ** 2 > 240 * 240);

  if (world.lives <= 0) {
    world.lives = 0;
    p.alive = false;
    world.killedBy = reason;
    world.deadT = 1.1;
    burst(world, p.x, p.y, COLORS.cyan, 60, 520, 1.2);
    ring(world, p.x, p.y, COLORS.cyan, 260, 0.7);
  }
}
