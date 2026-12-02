// Everything that lives in the garden: pollen to collect, beetles to dodge,
// power-ups to grab, and the particles and floating score texts that sell
// every hit. Pure state + update; render.js draws them.

import { BEETLE, POLLEN, POWERUP, SUNSPORE, VIEW } from './config.js';
import { randomPoint, range } from './random.js';

export function makePollen(rng, x, y) {
  return {
    kind: 'pollen',
    x: x ?? range(rng, 40, VIEW.w - 40),
    y: y ?? range(rng, 90, VIEW.h - 40),
    r: POLLEN.radius,
    phase: rng() * Math.PI * 2,
    hue: 42 + rng() * 8,
    dead: false,
  };
}

export function makeSunspore(rng) {
  const p = randomPoint(rng, 70, VIEW.w, VIEW.h);
  return {
    kind: 'sunspore',
    x: p.x,
    y: p.y,
    r: SUNSPORE.radius,
    phase: rng() * Math.PI * 2,
    ttl: 9, // it fades if ignored
    dead: false,
  };
}

export function makeBeetle(rng, wave, player) {
  // Spawn on the far edge from the player so nothing appears on top of them.
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = range(rng, 0, VIEW.w); y = -24; }
  else if (edge === 1) { x = VIEW.w + 24; y = range(rng, 0, VIEW.h); }
  else if (edge === 2) { x = range(rng, 0, VIEW.w); y = VIEW.h + 24; }
  else { x = -24; y = range(rng, 0, VIEW.h); }
  const speed = Math.min(
    BEETLE.maxSpeed,
    BEETLE.baseSpeed + BEETLE.speedPerWave * (wave - 1) + range(rng, -12, 22),
  );
  return {
    kind: 'beetle',
    x,
    y,
    r: BEETLE.radius,
    speed,
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: range(rng, 1.6, 3.2),
    grazedAt: -10, // last time (seconds) this beetle paid a graze bonus
    dead: false,
  };
}

export function makePowerup(rng, kind) {
  const p = randomPoint(rng, 60, VIEW.w, VIEW.h);
  return {
    kind,
    x: p.x,
    y: p.y,
    r: 13,
    phase: rng() * Math.PI * 2,
    ttl: 10,
    dead: false,
  };
}

export function makeParticle(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color, dead: false };
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push(makeParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.4 + Math.random() * 0.5, 2 + Math.random() * 3, color));
  }
}

export function makeFloatText(x, y, text, color, big) {
  return { x, y, text, color, life: 1, big: !!big, dead: false };
}

// --- updates ---------------------------------------------------------------

export function updatePollen(pollen, dt, time) {
  pollen.phase += dt * 2;
  pollen.y += Math.sin(time * 2 + pollen.phase) * 6 * dt;
}

export function updateSunspore(spore, dt) {
  spore.phase += dt * 2.4;
  spore.ttl -= dt;
  if (spore.ttl <= 0) spore.dead = true;
}

// A beetle chases the player with a wobble, so its path reads as alive
// instead of a straight homing line.
export function updateBeetle(beetle, player, dt) {
  beetle.wobble += beetle.wobbleSpeed * dt;
  const dx = player.x - beetle.x;
  const dy = player.y - beetle.y;
  const d = Math.hypot(dx, dy) || 1;
  const wob = Math.sin(beetle.wobble) * 0.45;
  const nx = dx / d + -dy / d * wob;
  const ny = dy / d + dx / d * wob;
  const n = Math.hypot(nx, ny) || 1;
  beetle.x += (nx / n) * beetle.speed * dt;
  beetle.y += (ny / n) * beetle.speed * dt;
}

export function updatePowerup(powerup, dt) {
  powerup.phase += dt * 2;
  powerup.ttl -= dt;
  if (powerup.ttl <= 0) powerup.dead = true;
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.96;
  p.vy *= 0.96;
  p.life -= dt;
  if (p.life <= 0) p.dead = true;
}

export function updateFloatText(t, dt) {
  t.y -= 34 * dt;
  t.life -= dt * 0.9;
  if (t.life <= 0) t.dead = true;
}

// Keep the garden stocked: pollen drifts back in, beetles arrive on schedule.
export function topUpPollen(list, rng, dt, timer) {
  timer.acc += dt;
  if (timer.acc >= POLLEN.spawnEvery && list.filter((p) => p.kind === 'pollen').length < POLLEN.onField) {
    timer.acc = 0;
    list.push(makePollen(rng));
  }
  return timer.acc;
}

export function beetleTargetCount(wave) {
  return Math.min(BEETLE.maxCount, BEETLE.baseCount + BEETLE.perWave * (wave - 1));
}

export function maybeSpawnPowerup(list, rng, dt, state) {
  state.powerupTimer += dt;
  if (state.powerupTimer < 1 / POWERUP.chancePerSecond) return;
  state.powerupTimer = 0;
  if (list.some((p) => p.kind === 'shield' || p.kind === 'magnet')) return;
  list.push(makePowerup(rng, rng() < 0.5 ? 'shield' : 'magnet'));
}
