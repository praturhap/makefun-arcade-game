// The Bloom: movement, aiming, firing and the dash.

import { W, H, PLAYER, COLORS } from './config.js';
import { burst, ring } from './particles.js';

export function updatePlayer(world, intent, dt) {
  const p = world.player;
  if (!p.alive) return;

  p.invuln = Math.max(0, p.invuln - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.fireT = Math.max(0, p.fireT - dt);
  p.aim = Math.atan2(intent.aimY - p.y, intent.aimX - p.x);

  let dx = intent.mx;
  let dy = intent.my;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }

  if (intent.dash && p.dashCd <= 0 && p.dashT <= 0) startDash(world, len > 0 ? [dx, dy] : [Math.cos(p.aim), Math.sin(p.aim)]);

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.dashDx * PLAYER.dashSpeed;
    p.vy = p.dashDy * PLAYER.dashSpeed;
    p.trail.push({ x: p.x, y: p.y, life: 0.3 });
    if (p.dashT <= 0) {
      p.vx *= 0.25;
      p.vy *= 0.25;
    }
  } else {
    const k = 1 - Math.exp(-PLAYER.smoothing * dt);
    p.vx += (dx * PLAYER.speed - p.vx) * k;
    p.vy += (dy * PLAYER.speed - p.vy) * k;
  }

  p.x = Math.min(W - p.r, Math.max(p.r, p.x + p.vx * dt));
  p.y = Math.min(H - p.r, Math.max(p.r, p.y + p.vy * dt));

  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);

  if (intent.fire && p.fireT <= 0 && p.dashT <= 0) fire(world);
}

function startDash(world, dir) {
  const p = world.player;
  p.dashT = PLAYER.dashTime;
  p.dashCd = PLAYER.dashCooldown;
  p.dashDx = dir[0];
  p.dashDy = dir[1];
  p.dashId++;
  p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.12);
  ring(world, p.x, p.y, COLORS.cyan, 70, 0.3);
  burst(world, p.x, p.y, COLORS.cyan, 14, 260, 0.35);
  world.sfx('dash');
}

// More combo, more barrels: x3 fires a twin, x6 a triple fan.
function fire(world) {
  const p = world.player;
  p.fireT = PLAYER.fireDelay;
  const angles = world.mult >= 6 ? [-0.11, 0, 0.11] : world.mult >= 3 ? [-0.05, 0.05] : [0];
  for (const off of angles) {
    const a = p.aim + off + world.rng.range(-0.012, 0.012);
    world.bullets.push({
      x: p.x + Math.cos(p.aim) * 18,
      y: p.y + Math.sin(p.aim) * 18,
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      life: PLAYER.bulletLife,
      r: 5,
    });
  }
  world.sfx('shoot', world.rng.next());
}

export function updateBullets(world, dt) {
  for (const b of world.bullets) {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.bullets = world.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20);
}
