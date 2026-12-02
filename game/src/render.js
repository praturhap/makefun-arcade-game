// Draws the arena: backdrop, stars, enemies, the Bloom, shots, pollen and every effect.
// All shapes are canvas vectors drawn as neon strokes (no images).

import { W, H, COLORS, ENEMY } from './config.js';
import { nearestEnemy } from './enemies.js';

let nebula = null;

function buildNebula() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = COLORS.void;
  g.fillRect(0, 0, W, H);
  const blobs = [
    [260, 180, 520, COLORS.nebulaA, 0.75],
    [1020, 560, 600, '#3a0e5c', 0.55],
    [700, 120, 420, '#0f2a5a', 0.45],
    [160, 640, 380, '#4a0f4a', 0.4],
  ];
  for (const [x, y, r, color, a] of blobs) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(7,4,15,0)');
    g.globalAlpha = a;
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  g.globalAlpha = 1;
  return c;
}

// Fill the current path, then stroke it as a soft halo, a coloured line and a bright core.
export function neon(ctx, color, width = 2.5, fill = 0.2) {
  const a = ctx.globalAlpha;
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.globalAlpha = a * fill;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 3.4;
  ctx.globalAlpha = a * 0.16;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.globalAlpha = a;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = width * 0.35;
  ctx.globalAlpha = a * 0.6;
  ctx.stroke();
  ctx.globalAlpha = a;
}

function polygon(ctx, x, y, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBackdrop(ctx, world) {
  nebula ??= buildNebula();
  ctx.drawImage(nebula, 0, 0);
  const p = world.player;
  ctx.save();
  for (const s of world.stars) {
    // Nearer stars slide further against the player's position.
    const depth = 0.15 + s.z * 0.85;
    const x = (((s.x - p.x * 0.05 * depth) % W) + W) % W;
    const y = (((s.y - p.y * 0.05 * depth + world.uiT * 4 * depth) % H) + H) % H;
    const tw = 0.55 + 0.45 * Math.sin(world.uiT * 2 + s.tw);
    ctx.globalAlpha = (0.25 + 0.6 * depth) * tw;
    ctx.fillStyle = s.z > 0.8 ? COLORS.cyan : s.z > 0.5 ? COLORS.white : COLORS.purple;
    const size = 0.8 + depth * 1.8;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
  // Faint arena grid and frame.
  ctx.save();
  ctx.strokeStyle = 'rgba(181,107,255,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 0; y <= H; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(61,245,255,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  ctx.restore();
}

export function drawEnemyShape(ctx, e, spotlight, clock) {
  const def = ENEMY[e.type];
  const color = e.flash > 0 ? '#ffffff' : def.color;
  const width = spotlight ? 3.6 : 2.4;
  ctx.save();
  ctx.globalAlpha = spotlight ? 1 : 0.82;

  if (e.type === 'mite') {
    const a = Math.atan2(e.vy, e.vx || 0.001);
    const r = e.r;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * r * 1.35, e.y + Math.sin(a) * r * 1.35);
    ctx.lineTo(e.x + Math.cos(a + 2.5) * r, e.y + Math.sin(a + 2.5) * r);
    ctx.lineTo(e.x + Math.cos(a + Math.PI) * r * 0.35, e.y + Math.sin(a + Math.PI) * r * 0.35);
    ctx.lineTo(e.x + Math.cos(a - 2.5) * r, e.y + Math.sin(a - 2.5) * r);
    ctx.closePath();
    neon(ctx, color, width, 0.3);
  } else if (e.type === 'weaver') {
    const warn = e.shootT < 0.45;
    polygon(ctx, e.x, e.y, e.r * (warn ? 1.15 : 1), 4, Math.PI / 4 + Math.sin(e.age * 2) * 0.2);
    neon(ctx, warn ? '#ffffff' : color, width, 0.28);
    polygon(ctx, e.x, e.y, e.r * 0.4, 4, Math.PI / 4);
    neon(ctx, color, 1.6, 0.6);
  } else if (e.type === 'splitter') {
    polygon(ctx, e.x, e.y, e.r, 6, e.age * 0.6);
    neon(ctx, color, width + 0.6, 0.25);
    polygon(ctx, e.x, e.y, e.r * 0.55, 6, -e.age * 0.9);
    neon(ctx, color, 1.8, 0.45);
    for (let i = 0; i < 3; i++) {
      const a = e.age * 1.4 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * e.r * 0.28, e.y + Math.sin(a) * e.r * 0.28, 2.4, 0, 7);
      neon(ctx, COLORS.white, 1, 1);
    }
  } else {
    const aiming = e.state === 'aim';
    if (aiming) {
      ctx.save();
      ctx.strokeStyle = COLORS.purple;
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(clock * 40);
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + e.lockX * 420, e.y + e.lockY * 420);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * (aiming ? 1.2 : 1), 0, Math.PI * 2);
    neon(ctx, aiming ? '#ffffff' : color, width, 0.28);
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * 0.5, e.age * 3, e.age * 3 + 4.2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
    if (e.state === 'charge') {
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - e.lockX * 70, e.y - e.lockY * 70);
      ctx.lineWidth = e.r * 1.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }

  if (spotlight) {
    // The closest threat gets a pulsing warning ring.
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(clock * 9);
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 10 + Math.sin(clock * 9) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.white;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlayerShape(ctx, p, clock, dim = 1) {
  ctx.save();
  const blink = p.invuln > 0 && p.dashT <= 0 ? (Math.floor(clock * 16) % 2 ? 0.25 : 0.9) : 1;
  ctx.globalAlpha = blink * dim;
  const a = p.aim;
  const r = p.r;
  const stretch = p.dashT > 0 ? 1.7 : 1;
  const pt = (ang, len) => [p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len];
  const nose = pt(a, r * 1.9 * stretch);
  const left = pt(a + 2.45, r * 1.5);
  const right = pt(a - 2.45, r * 1.5);
  const tail = pt(a + Math.PI, r * 0.5);
  ctx.beginPath();
  ctx.moveTo(...nose);
  ctx.lineTo(...left);
  ctx.lineTo(...tail);
  ctx.lineTo(...right);
  ctx.closePath();
  neon(ctx, COLORS.cyan, 2.8, 0.3);
  // Three petals around the core.
  for (let i = 0; i < 3; i++) {
    const pa = clock * 2 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(pa) * r * 0.55, p.y + Math.sin(pa) * r * 0.55, 3.2, 0, 7);
    neon(ctx, COLORS.magenta, 1.2, 0.9);
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3, 0, 7);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, world) {
  const clock = world.uiT;
  ctx.save();
  if (world.shake > 0) ctx.translate((world.rng.next() - 0.5) * world.shake, (world.rng.next() - 0.5) * world.shake);
  drawBackdrop(ctx, world);

  const p = world.player;

  for (const g of world.pollen) {
    const fade = Math.min(1, g.life / 1.5);
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(g.x, g.y + Math.sin(g.bob) * 1.5, 4.2, 0, 7);
    neon(ctx, COLORS.pollen, 1.6, 0.9);
  }
  ctx.globalAlpha = 1;

  for (const t of p.trail) {
    ctx.globalAlpha = (t.life / 0.3) * 0.5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, p.r * (0.5 + t.life), 0, 7);
    ctx.fillStyle = COLORS.cyan;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const hot = nearestEnemy(world);
  for (const e of world.enemies) drawEnemyShape(ctx, e, e === hot && p.alive, clock);

  for (const s of world.spores) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + Math.sin(s.age * 14) * 1.2, 0, 7);
    neon(ctx, COLORS.red, 2.4, 0.7);
  }

  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.022, b.y - b.vy * 0.022);
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.9;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (p.alive) {
    if (world.reticle) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.setLineDash([4, 12]);
      ctx.strokeStyle = COLORS.cyan;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(world.reticle.x, world.reticle.y);
      ctx.stroke();
      ctx.restore();
    }
    drawPlayerShape(ctx, p, clock);
  }

  for (const r of world.rings) {
    const k = 1 - r.life / r.max;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * (0.2 + 0.8 * k), 0, 7);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (const q of world.particles) {
    ctx.globalAlpha = Math.max(0, q.life / q.max);
    ctx.fillStyle = q.color;
    ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const t of world.texts) {
    ctx.globalAlpha = Math.min(1, (t.life / t.max) * 1.8);
    ctx.font = `bold ${t.size}px ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(5,2,12,0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (world.reticle && p.alive) {
    const { x, y } = world.reticle;
    ctx.strokeStyle = COLORS.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, 7);
    ctx.moveTo(x - 17, y);
    ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 17, y);
    ctx.moveTo(x, y - 17);
    ctx.lineTo(x, y - 6);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y + 17);
    ctx.stroke();
  }
  ctx.restore();

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${Math.min(0.5, world.flash)})`;
    ctx.fillRect(0, 0, W, H);
    const edge = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    edge.addColorStop(0, 'rgba(255,0,40,0)');
    edge.addColorStop(1, `rgba(255,0,40,${Math.min(0.7, world.flash * 1.2)})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
  }
}
