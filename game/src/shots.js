// Screenshot staging: `?shot=start|play|end|dash&seed=N` puts the game in a
// fixed, lively state so a screenshot is a real render of the game's own
// code, not a mock-up. The cover (start) shows the title over a live garden;
// play runs the autopilot for a few seconds first; end stages a finished run.

import { PHASE, World } from './world.js';
import { makeBeetle, makePollen, makeSunspore } from './entities.js';
import { VIEW } from './config.js';

export function applyShot(world, params) {
  const shot = params.get('shot');
  if (!shot) return { autopilot: false, warmupSeconds: 0 };
  const seed = Number(params.get('seed') || 7);

  if (shot === 'start') {
    // Title screen over a garden already stocked with pollen and beetles.
    world.phase = PHASE.TITLE;
    for (let i = 0; i < 7; i++) world.pollen.push(makePollen(world.rng));
    for (let i = 0; i < 3; i++) world.beetles.push(makeBeetle(world.rng, 1, world.player));
    world.best = 12480;
    return { autopilot: false, warmupSeconds: 0 };
  }

  if (shot === 'play' || shot === 'dash') {
    // A mid-game brawl: wave 2 (play) or wave 3 with a dash in flight (dash).
    // The play shot's quota is set high so the warm-up cannot clear the wave
    // before the screenshot is taken.
    world.startGame();
    world.wave = shot === 'dash' ? 3 : 2;
    world.waveQuota = shot === 'dash' ? world.quotaFor(world.wave) : 20;
    world.score = shot === 'dash' ? 4860 : 2140;
    world.waveCollected = shot === 'dash' ? 9 : 5;
    world.combo = 12;
    world.multiplier = 4;
    world.comboTimer = 2.2;
    world.best = 12480;
    world.pollen.length = 0;
    world.beetles.length = 0;
    for (let i = 0; i < 8; i++) world.pollen.push(makePollen(world.rng));
    world.pollen.push(makeSunspore(world.rng));
    const beetleCount = shot === 'dash' ? 6 : 4;
    for (let i = 0; i < beetleCount; i++) world.beetles.push(makeBeetle(world.rng, world.wave, world.player));
    if (shot === 'dash') {
      world.player.dashTime = 0.12;
      world.player.invulnerable = 0.3;
      world.shield = true;
    }
    return { autopilot: true, warmupSeconds: shot === 'dash' ? 2.2 : 5.5 };
  }

  if (shot === 'end') {
    // A finished run: game over with a real final score and run stats,
    // a genuine new best over the previous 9,800.
    world.startGame();
    world.score = 12480;
    world.prevBest = 9800;
    world.newBest = true;
    world.best = 12480;
    world.wave = 6;
    world.collected = 74;
    world.sunspores = 5;
    world.grazes = 11;
    world.lives = 0;
    world.phase = PHASE.OVER;
    world.overTimer = 1;
    return { autopilot: false, warmupSeconds: 0 };
  }

  return { autopilot: false, warmupSeconds: 0 };
}

export { VIEW };
