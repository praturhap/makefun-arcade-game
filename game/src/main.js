// Entry point: the frame loop and the title / play / game over state machine.

import { W, H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetRun } from './world.js';
import { stepPlay } from './simulation.js';
import { updateFx } from './particles.js';
import { startWave } from './waves.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawPause, drawGameOver } from './hud.js';
import { stageShot } from './shots.js';

const HIGH_KEY = 'voidbloom-high-score';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const world = createWorld(seed);
world.sfx = (name, pitch) => audio.play(name, pitch);
world.highScore = loadHighScore();

let paused = false;
let overHandled = false;
let last = performance.now();

const shotName = params.get('shot');
if (shotName) stageShot(world, shotName);

function loadHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    localStorage.setItem(HIGH_KEY, String(value));
  } catch {
    // Storage may be unavailable; the score just will not persist.
  }
}

function startRun() {
  audio.wake();
  resetRun(world);
  world.state = 'play';
  overHandled = false;
  paused = false;
  startWave(world, 1);
  audio.play('start');
}

function onGameOver() {
  overHandled = true;
  world.uiT = 0;
  if (world.score > world.highScore) {
    world.highScore = world.score;
    saveHighScore(world.score);
  }
  audio.play('gameover');
}

function handleGlobalKeys() {
  if (input.tapped('KeyM')) audio.toggleMute();
  if (world.state === 'play' && (input.tapped('KeyP', 'Escape'))) paused = !paused;
}

function update(dt) {
  handleGlobalKeys();
  if (world.frozen) return;

  if (world.state === 'title') {
    world.uiT += dt;
    if (input.tapped('Enter', 'Space', 'LeftClick')) startRun();
    return;
  }

  if (world.state === 'play') {
    if (paused) return;
    world.uiT += dt;
    const intent = input.intent();
    world.reticle = input.mouse.moved ? { x: input.mouse.x, y: input.mouse.y } : null;
    // Two sub-steps on slow frames keep fast shots and dashes from skipping through enemies.
    const steps = dt > 1 / 70 ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      stepPlay(world, i === 0 ? intent : { ...intent, dash: false }, dt / steps);
    }
    audio.pulse(dt, world.wave);
    if (world.state === 'gameover' && !overHandled) onGameOver();
    return;
  }

  // Game over: effects keep settling, and R restarts at once.
  world.uiT += dt;
  updateFx(world, dt);
  if (input.tapped('KeyR', 'Enter') || (world.uiT > 0.5 && input.tapped('LeftClick'))) startRun();
}

function render() {
  drawScene(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'gameover') drawGameOver(ctx, world);
  else {
    drawHud(ctx, world);
    if (paused) drawPause(ctx);
  }
  canvas.style.cursor = world.state === 'play' && !paused ? 'none' : 'default';
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  input.endFrame();
}

window.addEventListener('blur', () => {
  if (world.state === 'play') paused = true;
});

canvas.width = W;
canvas.height = H;
canvas.focus();
requestAnimationFrame(frame);
