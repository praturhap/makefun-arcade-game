// Keyboard and mouse. Edge presses are held until the end of the frame so nothing is lost.

import { W, H } from './config.js';

const BLOCKED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: W / 2, y: H / 2, down: false, moved: false };

  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) * W) / r.width;
    mouse.y = ((e.clientY - r.top) * H) / r.height;
    mouse.moved = true;
  };

  window.addEventListener('keydown', (e) => {
    if (BLOCKED.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });
  canvas.addEventListener('mousemove', place);
  canvas.addEventListener('mousedown', (e) => {
    place(e);
    canvas.focus();
    if (e.button === 2) pressed.add('RightClick');
    else {
      mouse.down = true;
      pressed.add('LeftClick');
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 2) mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const held = (...codes) => codes.some((c) => keys.has(c));
  const tapped = (...codes) => codes.some((c) => pressed.has(c));

  return {
    mouse,
    held,
    tapped,
    // What the player wants this frame, independent of the device.
    intent() {
      let mx = 0;
      let my = 0;
      if (held('KeyA', 'ArrowLeft')) mx -= 1;
      if (held('KeyD', 'ArrowRight')) mx += 1;
      if (held('KeyW', 'ArrowUp')) my -= 1;
      if (held('KeyS', 'ArrowDown')) my += 1;
      return {
        mx,
        my,
        aimX: mouse.x,
        aimY: mouse.y,
        fire: mouse.down || held('Space'),
        dash: tapped('ShiftLeft', 'ShiftRight', 'RightClick'),
      };
    },
    endFrame() {
      pressed.clear();
    },
  };
}
