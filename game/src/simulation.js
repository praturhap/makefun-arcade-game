// One fixed step of the play state, in a fixed order. Shared by the live loop and the screenshot staging.

import { updatePlayer, updateBullets } from './player.js';
import { updateEnemies } from './enemies.js';
import { resolveCollisions } from './collision.js';
import { updatePollen, updateCombo } from './pickups.js';
import { updateWaves } from './waves.js';
import { updateFx } from './particles.js';

export function stepPlay(world, intent, dt) {
  world.t += dt;
  updatePlayer(world, intent, dt);
  updateBullets(world, dt);
  updateEnemies(world, dt);
  resolveCollisions(world);
  updatePollen(world, dt);
  updateCombo(world, dt);
  if (!world.noWaves) updateWaves(world, dt);
  updateFx(world, dt);
  if (!world.player.alive && world.deadT > 0) {
    world.deadT -= dt;
    if (world.deadT <= 0) world.state = 'gameover';
  }
}
