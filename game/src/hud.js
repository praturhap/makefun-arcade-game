// Everything drawn on top of the arena: HUD, wave banner, title, pause and game over screens.
// The HUD is painted on the canvas so it always appears in screenshots.

import { W, H, COLORS, FONT, PLAYER, COMBO, ENEMY } from './config.js';
import { neon, drawEnemyShape, drawPlayerShape } from './render.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

function label(ctx, str, x, y, { size = 20, color = COLORS.white, align = 'left', glow = 0, spacing = 0, alpha = 1 } = {}) {
  ctx.save();
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = alpha;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(5,2,12,0.9)';
  ctx.strokeText(str, x, y);
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}

export function drawHud(ctx, world) {
  // Score, top centre.
  label(ctx, 'SCORE', W / 2, 24, { size: 13, color: COLORS.dim, align: 'center', spacing: 6 });
  label(ctx, fmt(world.score), W / 2, 76, { size: 58, color: COLORS.white, align: 'center', glow: 18 });

  // Combo multiplier and dash bar under the score.
  const hot = world.mult > 1;
  label(ctx, `COMBO x${world.mult}`, W / 2, 106, { size: 22, color: hot ? COLORS.yellow : COLORS.dim, align: 'center', glow: hot ? 10 : 0 });
  const bx = W / 2 - 130;
  const meter = world.mult >= COMBO.maxMult ? 1 : world.chain / COMBO.chainPerLevel;
  bar(ctx, bx, 114, 260, 6, meter, COLORS.yellow, world.comboTimer > 0 || world.mult === 1 ? 1 : 0.5);
  const p = world.player;
  const ready = p.dashCd <= 0;
  bar(ctx, bx, 132, 260, 8, 1 - p.dashCd / PLAYER.dashCooldown, ready ? COLORS.cyan : '#2b8d99', 1);
  label(ctx, ready ? 'DASH READY' : 'DASH', bx - 12, 141, { size: 14, color: ready ? COLORS.cyan : COLORS.dim, align: 'right' });

  // Wave and title, top left.
  label(ctx, 'VOIDBLOOM', 28, 30, { size: 14, color: COLORS.magenta, spacing: 5 });
  label(ctx, `WAVE ${world.wave}`, 28, 72, { size: 38, color: COLORS.cyan, glow: 12 });
  label(ctx, `BEST ${fmt(Math.max(world.highScore, world.score))}`, 28, 98, { size: 15, color: COLORS.dim });

  // Lives, top right.
  label(ctx, 'LIVES', W - 28, 30, { size: 14, color: COLORS.dim, align: 'right', spacing: 5 });
  for (let i = 0; i < PLAYER.maxLives; i++) {
    const x = W - 48 - i * 50;
    const full = i < world.lives;
    heartPath(ctx, x, 62, 17);
    ctx.save();
    ctx.globalAlpha = full ? 1 : 0.4;
    neon(ctx, full ? COLORS.red : '#6a5a8a', full ? 2.6 : 1.8, full ? 0.55 : 0.05);
    ctx.restore();
  }

  // Reason for the last hit.
  if (world.hitReasonT > 0 && world.state !== 'gameover') {
    const a = Math.min(1, world.hitReasonT * 1.5);
    label(ctx, world.hitReason, W / 2, H - 76, { size: 34, color: COLORS.red, align: 'center', glow: 14, alpha: a, spacing: 2 });
    label(ctx, world.lives > 0 ? `${world.lives} ${world.lives === 1 ? 'HEART' : 'HEARTS'} LEFT` : 'NO HEARTS LEFT', W / 2, H - 48, { size: 16, color: COLORS.white, align: 'center', alpha: a });
  }

  drawBanner(ctx, world);
}

function bar(ctx, x, y, w, h, fraction, color, alpha) {
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#1a1030';
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, fraction)), h);
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
  ctx.restore();
}

function drawBanner(ctx, world) {
  const b = world.banner;
  if (!b) return;
  const age = b.max - b.t;
  const fade = Math.min(1, age * 5, b.t * 2.5);
  const pop = 1 + Math.max(0, 0.25 - age) * 2;
  ctx.save();
  ctx.translate(W / 2, H / 2 - 40);
  ctx.scale(pop, pop);
  label(ctx, b.text, 0, 0, { size: 128, color: COLORS.magenta, align: 'center', glow: 30, alpha: fade, spacing: 8 });
  ctx.restore();
  if (b.sub) label(ctx, b.sub, W / 2, H / 2 + 10, { size: 24, color: COLORS.white, align: 'center', alpha: fade, spacing: 3 });
}

const pulse = (t, speed = 4) => 0.7 + 0.3 * Math.sin(t * speed);

export function drawTitle(ctx, world) {
  const t = world.uiT;
  ctx.fillStyle = 'rgba(5,2,12,0.35)';
  ctx.fillRect(0, 0, W, H);

  const grad = ctx.createLinearGradient(260, 0, 1020, 0);
  grad.addColorStop(0, COLORS.cyan);
  grad.addColorStop(0.5, COLORS.white);
  grad.addColorStop(1, COLORS.magenta);
  ctx.save();
  ctx.font = `bold 128px ${FONT}`;
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  ctx.shadowColor = COLORS.magenta;
  ctx.shadowBlur = 36;
  ctx.fillStyle = grad;
  ctx.fillText('VOIDBLOOM', W / 2 + 3, 168);
  ctx.restore();
  label(ctx, 'NEON SPORE HARVEST', W / 2, 214, { size: 30, color: COLORS.magenta, align: 'center', spacing: 12, glow: 10 });

  // Cast row: you and the four enemies.
  const cast = [
    { name: 'BLOOM', note: 'THAT IS YOU' },
    { name: 'MITE', note: 'SWARMS YOU', type: 'mite' },
    { name: 'WEAVER', note: 'FIRES SPORES', type: 'weaver' },
    { name: 'SPLITTER', note: 'BURSTS INTO 3', type: 'splitter' },
    { name: 'ORBITER', note: 'CIRCLES, CHARGES', type: 'orbiter' },
  ];
  cast.forEach((c, i) => {
    const x = 160 + i * 240;
    const y = 318;
    if (c.type) {
      const e = { type: c.type, x, y, vx: 1, vy: 0, r: ENEMY[c.type].r * 1.3, age: t, flash: 0, shootT: 3, state: 'orbit', lockX: 1, lockY: 0 };
      drawEnemyShape(ctx, e, false, t);
    } else {
      drawPlayerShape(ctx, { x, y, r: 15, aim: -Math.PI / 2 + Math.sin(t) * 0.4, dashT: 0, invuln: 0 }, t);
    }
    label(ctx, c.name, x, y + 52, { size: 20, color: c.type ? ENEMY[c.type].color : COLORS.cyan, align: 'center', spacing: 2 });
    label(ctx, c.note, x, y + 76, { size: 13, color: COLORS.dim, align: 'center' });
  });

  const rows = [
    ['WASD / ARROWS', 'MOVE', 'MOUSE', 'AIM', 'CLICK / SPACE', 'FIRE'],
    ['SHIFT / RIGHT CLICK', 'DASH (INVINCIBLE)', 'P / ESC', 'PAUSE', 'M', 'MUTE'],
  ];
  rows.forEach((r, i) => {
    const y = 460 + i * 34;
    let line = '';
    for (let k = 0; k < r.length; k += 2) line += `${k ? '   |   ' : ''}${r[k]} ${r[k + 1]}`;
    label(ctx, line, W / 2, y, { size: 19, color: COLORS.white, align: 'center' });
  });
  label(ctx, 'COLLECT POLLEN TO BUILD COMBO  -  DASH THROUGH ENEMIES FOR RISK HARVEST BONUS', W / 2, 540, { size: 16, color: COLORS.yellow, align: 'center' });

  label(ctx, 'CLICK / PRESS ENTER TO START', W / 2, 606, { size: 38, color: COLORS.cyan, align: 'center', glow: 16, alpha: pulse(t, 5) });
  label(ctx, `HIGH SCORE ${fmt(world.highScore)}`, W / 2, 664, { size: 24, color: COLORS.yellow, align: 'center', spacing: 3 });
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,2,12,0.6)';
  ctx.fillRect(0, 0, W, H);
  label(ctx, 'PAUSED', W / 2, H / 2, { size: 96, color: COLORS.cyan, align: 'center', glow: 24, spacing: 8 });
  label(ctx, 'P / ESC TO RESUME   -   M TO MUTE', W / 2, H / 2 + 54, { size: 22, color: COLORS.white, align: 'center' });
}

export function drawGameOver(ctx, world) {
  const t = world.uiT;
  ctx.fillStyle = 'rgba(5,2,12,0.82)';
  ctx.fillRect(0, 0, W, H);
  drawHud(ctx, world);
  label(ctx, 'GAME OVER', W / 2, 260, { size: 130, color: COLORS.red, align: 'center', glow: 32, spacing: 6 });
  label(ctx, `FINAL SCORE: ${fmt(world.score)}`, W / 2, 346, { size: 62, color: COLORS.white, align: 'center', glow: 16 });
  if (world.score > 0 && world.score >= world.highScore) {
    label(ctx, 'NEW HIGH SCORE!', W / 2, 392, { size: 26, color: COLORS.yellow, align: 'center', glow: 10, alpha: pulse(t, 6), spacing: 4 });
  }
  label(ctx, `WAVE ${world.wave} REACHED    BEST COMBO x${world.bestMult}    ${world.kills} KILLS`, W / 2, 442, { size: 26, color: COLORS.cyan, align: 'center' });
  if (world.killedBy) label(ctx, `FINISHED OFF: ${world.killedBy}`, W / 2, 484, { size: 22, color: COLORS.red, align: 'center' });
  label(ctx, 'PRESS R TO RESTART', W / 2, 580, { size: 44, color: COLORS.magenta, align: 'center', glow: 18, alpha: pulse(t, 5), spacing: 3 });
  label(ctx, 'OR PRESS ENTER / CLICK', W / 2, 620, { size: 17, color: COLORS.dim, align: 'center' });
}
