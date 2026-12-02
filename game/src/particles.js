// Visual feedback: sparks, rings, floating score text and screen shake.

export function burst(world, x, y, color, count, speed, life = 0.6) {
  const rng = world.rng;
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const s = speed * rng.range(0.25, 1);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: life * rng.range(0.6, 1),
      max: life,
      size: rng.range(1.5, 3.6),
      color,
    });
  }
}

export function ring(world, x, y, color, radius = 60, life = 0.35) {
  world.rings.push({ x, y, color, radius, life, max: life });
}

export function floatText(world, x, y, text, color, size = 22, life = 0.9) {
  world.texts.push({ x, y, text, color, size, life, max: life });
}

export function addShake(world, amount) {
  world.shake = Math.min(26, Math.max(world.shake, amount));
}

export function updateFx(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const drag = Math.exp(-3.2 * dt);
    p.vx *= drag;
    p.vy *= drag;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const r of world.rings) r.life -= dt;
  world.rings = world.rings.filter((r) => r.life > 0);
  for (const t of world.texts) {
    t.life -= dt;
    t.y -= 38 * dt;
  }
  world.texts = world.texts.filter((t) => t.life > 0);
  world.shake = Math.max(0, world.shake - 55 * dt);
  world.flash = Math.max(0, world.flash - 2.2 * dt);
  world.hitReasonT = Math.max(0, world.hitReasonT - dt);
}
