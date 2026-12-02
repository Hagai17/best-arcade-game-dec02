// Emberwing's rules: the state machine (title -> playing -> wave clear ->
// game over), scoring, combos, collisions, waves and the autopilot that
// plays the game for screenshots. No drawing here; render.js draws.

import { BEETLE, COMBO, PLAYER, POLLEN, SUNSPORE, VIEW, WAVES } from './config.js';
import { makeRng, randomPoint, range } from './random.js';
import {
  beetleTargetCount,
  burst,
  makeBeetle,
  makeFloatText,
  makePollen,
  makeSunspore,
  maybeSpawnPowerup,
  topUpPollen,
  updateBeetle,
  updateFloatText,
  updateParticle,
  updatePollen,
  updatePowerup,
  updateSunspore,
} from './entities.js';

export const PHASE = { TITLE: 'title', PLAYING: 'playing', CLEAR: 'clear', OVER: 'over' };

export class World {
  constructor(seed) {
    this.rng = makeRng(seed || 20261202);
    this.reset();
  }

  reset() {
    this.phase = PHASE.TITLE;
    this.time = 0;
    this.score = 0;
    this.best = 0;
    this.newBest = false;
    this.prevBest = 0;
    try {
      this.best = Number(window.localStorage.getItem('emberwing-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.lives = WAVES.maxLives;
    this.wave = 1;
    this.waveCollected = 0;
    this.waveQuota = this.quotaFor(1);
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.grazes = 0;
    this.collected = 0;
    this.sunspores = 0;
    this.player = {
      x: VIEW.w / 2,
      y: VIEW.h / 2 + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      wing: 0,
      dashTime: 0,
      dashCooldown: 0,
      invulnerable: 0,
      trailTimer: 0,
    };
    this.pollen = [];
    this.beetles = [];
    this.powerups = [];
    this.particles = [];
    this.texts = [];
    this.shield = false;
    this.magnet = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.clearTimer = 0;
    this.overTimer = 0;
    this.spawnTimer = { acc: 0 };
    this.beetleTimer = 0;
    this.sunsporeTimer = 0;
    this.powerupTimer = 0;
    this.sunsporeOut = false;
    this.ambient = [];
    for (let i = 0; i < 26; i++) {
      const p = randomPoint(this.rng, 20, VIEW.w, VIEW.h);
      this.ambient.push({ x: p.x, y: p.y, phase: this.rng() * Math.PI * 2, speed: range(this.rng, 0.2, 0.7), size: range(this.rng, 1, 2.6) });
    }
    this.events = []; // one-frame sound/event flags, drained by main.js
  }

  quotaFor(wave) {
    return Math.min(WAVES.quotaMax, WAVES.quotaBase + WAVES.quotaPerWave * (wave - 1));
  }

  startGame() {
    this.reset();
    this.phase = PHASE.PLAYING;
    for (let i = 0; i < POLLEN.onField; i++) this.pollen.push(makePollen(this.rng));
    for (let i = 0; i < beetleTargetCount(1); i++) this.beetles.push(makeBeetle(this.rng, 1, this.player));
    this.banner = 'WAVE 1 — GATHER THE POLLEN';
    this.bannerTimer = 2.2;
    this.events.push('start');
  }

  // --- scoring ------------------------------------------------------------
  addScore(base, x, y, label) {
    const gained = base * this.multiplier;
    this.score += gained;
    this.texts.push(makeFloatText(x, y - 14, `+${gained}`, '#ffe9a8', base >= 50));
    if (label) this.texts.push(makeFloatText(x, y - 36, label, '#9dff8a', false));
    return gained;
  }

  bumpCombo() {
    this.combo += 1;
    this.comboTimer = COMBO.windowSeconds;
    this.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.combo / COMBO.perTier));
  }

  dropCombo() {
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
  }

  // --- waves ---------------------------------------------------------------
  waveClear() {
    const bonus = WAVES.clearBonus * this.wave;
    this.score += bonus;
    this.phase = PHASE.CLEAR;
    this.clearTimer = 2.4;
    this.banner = `WAVE ${this.wave} CLEAR  +${bonus}`;
    this.bannerTimer = 2.4;
    this.events.push('clear');
    if (this.wave % WAVES.lifeEveryWaves === 0 && this.lives < WAVES.maxLives) {
      this.lives += 1;
      this.banner += '  ·  +1 LIFE';
    }
  }

  nextWave() {
    this.wave += 1;
    this.waveCollected = 0;
    this.waveQuota = this.quotaFor(this.wave);
    this.sunsporeOut = false;
    this.phase = PHASE.PLAYING;
    this.banner = `WAVE ${this.wave}`;
    this.bannerTimer = 2.0;
    for (let i = 0; i < beetleTargetCount(this.wave) - this.beetles.length; i++) {
      this.beetles.push(makeBeetle(this.rng, this.wave, this.player));
    }
  }

  gameOver() {
    this.phase = PHASE.OVER;
    this.overTimer = 0;
    this.events.push('over');
    this.prevBest = this.best;
    this.newBest = this.score > this.best;
    if (this.newBest) {
      this.best = this.score;
      try {
        window.localStorage.setItem('emberwing-best', String(this.best));
      } catch {
        // storage unavailable: the score still shows on the game-over screen
      }
    }
  }

  // --- damage ---------------------------------------------------------------
  hurtPlayer(beetle) {
    if (this.shield) {
      this.shield = false;
      this.player.invulnerable = 1.2;
      burst(this.particles, this.player.x, this.player.y, '#7de3ff', 22, 260);
      this.texts.push(makeFloatText(this.player.x, this.player.y - 20, 'SHIELD!', '#7de3ff', true));
      this.events.push('shield');
      beetle.dead = true;
      return;
    }
    this.lives -= 1;
    this.dropCombo();
    this.player.invulnerable = PLAYER.invulnerableAfterHit;
    this.shake = 14;
    burst(this.particles, this.player.x, this.player.y, '#ff8a5a', 30, 320);
    this.events.push('hit');
    beetle.dead = true;
    if (this.lives <= 0) this.gameOver();
  }

  // --- per-frame update ------------------------------------------------------
  update(dt, input, autopilot) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
    for (const a of this.ambient) {
      a.phase += dt * a.speed;
      a.y -= a.speed * 4 * dt;
      if (a.y < -4) { a.y = VIEW.h + 4; a.x = range(this.rng, 0, VIEW.w); }
    }
    for (const p of this.particles) updateParticle(p, dt);
    this.particles = this.particles.filter((p) => !p.dead);
    for (const t of this.texts) updateFloatText(t, dt);
    this.texts = this.texts.filter((t) => !t.dead);

    if (this.phase === PHASE.TITLE) {
      // The title screen's moth sweeps a wide ellipse around the text block,
      // so the cover shows it alive instead of hidden behind the title.
      this.player.wing += dt * 14;
      this.player.x = VIEW.w / 2 + Math.cos(this.time * 0.45) * 360;
      this.player.y = VIEW.h / 2 + 30 + Math.sin(this.time * 0.45) * 120;
      this.player.angle = Math.atan2(Math.cos(this.time * 0.45), -Math.sin(this.time * 0.45));
      return;
    }
    if (this.phase === PHASE.OVER) {
      this.overTimer += dt;
      return;
    }
    if (this.phase === PHASE.CLEAR) {
      this.clearTimer -= dt;
      for (const p of this.pollen) updatePollen(p, dt, this.time);
      if (this.clearTimer <= 0) this.nextWave();
      return;
    }

    // PLAYING
    const p = this.player;
    p.wing += dt * 16;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (this.magnet > 0) this.magnet -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.dropCombo();
    }

    // Steering: keys, pointer, or the autopilot (screenshots / attract).
    let mx = 0;
    let my = 0;
    if (autopilot) {
      const steer = this.autopilotSteer();
      mx = steer.x;
      my = steer.y;
      if (steer.dash) this.tryDash();
    } else if (input) {
      const axis = input.axis();
      if (axis.x !== 0 || axis.y !== 0) {
        mx = axis.x;
        my = axis.y;
      } else if (input.pointer.active && input.pointer.x !== null) {
        const dx = input.pointer.x - p.x;
        const dy = input.pointer.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          mx = dx / d;
          my = dy / d;
        }
      }
      if (input.dashRequested()) this.tryDash();
    }

    if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.x += Math.cos(p.angle) * PLAYER.dashSpeed * dt;
      p.y += Math.sin(p.angle) * PLAYER.dashSpeed * dt;
      p.trailTimer -= dt;
      if (p.trailTimer <= 0) {
        p.trailTimer = PLAYER.trailEvery;
        this.particles.push({
          x: p.x, y: p.y, vx: 0, vy: 0,
          life: 0.35, maxLife: 0.35, size: 5, color: COLORS_DASH, dead: false,
        });
      }
    } else {
      const len = Math.hypot(mx, my);
      if (len > 0) {
        p.vx += (mx / len) * PLAYER.accel * dt;
        p.vy += (my / len) * PLAYER.accel * dt;
      }
      const sp = Math.hypot(p.vx, p.vy);
      const max = PLAYER.maxSpeed;
      if (sp > max) {
        p.vx = (p.vx / sp) * max;
        p.vy = (p.vy / sp) * max;
      }
      p.vx -= p.vx * PLAYER.friction * dt;
      p.vy -= p.vy * PLAYER.friction * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (sp > 30) p.angle = Math.atan2(p.vy, p.vx);
    }
    p.x = Math.max(16, Math.min(VIEW.w - 16, p.x));
    p.y = Math.max(58, Math.min(VIEW.h - 16, p.y));

    // Pollen drift + magnet pull + collection.
    for (const pol of this.pollen) {
      updatePollen(pol, dt, this.time);
      if (this.magnet > 0) {
        const dx = p.x - pol.x;
        const dy = p.y - pol.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 190) {
          pol.x += (dx / d) * 260 * dt;
          pol.y += (dy / d) * 260 * dt;
        }
      }
      const d = Math.hypot(pol.x - p.x, pol.y - p.y);
      if (d < pol.r + PLAYER.radius) {
        pol.dead = true;
        this.bumpCombo();
        this.addScore(POLLEN.value, pol.x, pol.y);
        this.waveCollected += 1;
        this.collected += 1;
        burst(this.particles, pol.x, pol.y, '#ffd34d', 10, 160);
        this.events.push('pickup');
      }
    }
    this.pollen = this.pollen.filter((x) => !x.dead);
    topUpPollen(this.pollen, this.rng, dt, this.spawnTimer);

    // Sunspore: one per wave, worth risking a beetle for.
    this.sunsporeTimer += dt;
    if (!this.sunsporeOut && this.waveCollected >= Math.floor(this.waveQuota / 2) && this.sunsporeTimer > 1 / SUNSPORE.chancePerSecond) {
      this.sunsporeTimer = 0;
      this.pollen.push(makeSunspore(this.rng));
      this.sunsporeOut = true;
    }
    for (const pol of this.pollen) {
      if (pol.kind !== 'sunspore') continue;
      updateSunspore(pol, dt);
      const d = Math.hypot(pol.x - p.x, pol.y - p.y);
      if (d < pol.r + PLAYER.radius) {
        pol.dead = true;
        this.bumpCombo();
        this.addScore(SUNSPORE.value, pol.x, pol.y, 'SUNSPORE!');
        this.sunspores += 1;
        burst(this.particles, pol.x, pol.y, '#ff7ad9', 24, 260);
        this.events.push('sunspore');
      }
    }
    this.pollen = this.pollen.filter((x) => !x.dead);

    // Beetles: chase, graze, collide.
    this.beetleTimer += dt;
    if (this.beetleTimer >= BEETLE.spawnEvery && this.beetles.length < beetleTargetCount(this.wave)) {
      this.beetleTimer = 0;
      this.beetles.push(makeBeetle(this.rng, this.wave, p));
    }
    for (const b of this.beetles) {
      updateBeetle(b, p, dt);
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < BEETLE.grazeRadius + PLAYER.radius && d >= b.r + PLAYER.radius && this.time - b.grazedAt > 1 && p.invulnerable <= 0 && p.dashTime <= 0) {
        b.grazedAt = this.time;
        this.grazes += 1;
        this.addScore(BEETLE.grazeValue, p.x, p.y - 10, 'GRAZE!');
        this.events.push('graze');
      }
      if (d < b.r + PLAYER.radius - 2 && p.invulnerable <= 0 && p.dashTime <= 0) {
        this.hurtPlayer(b);
      }
    }
    this.beetles = this.beetles.filter((b) => !b.dead && b.x > -60 && b.x < VIEW.w + 60 && b.y > -60 && b.y < VIEW.h + 60);

    // Power-ups.
    maybeSpawnPowerup(this.powerups, this.rng, dt, this);
    for (const pu of this.powerups) {
      updatePowerup(pu, dt);
      const d = Math.hypot(pu.x - p.x, pu.y - p.y);
      if (d < pu.r + PLAYER.radius) {
        pu.dead = true;
        if (pu.kind === 'shield') {
          this.shield = true;
          this.texts.push(makeFloatText(p.x, p.y - 20, 'SHIELD!', '#7de3ff', true));
        } else {
          this.magnet = 6;
          this.texts.push(makeFloatText(p.x, p.y - 20, 'MAGNET!', '#9dff8a', true));
        }
        burst(this.particles, pu.x, pu.y, pu.kind === 'shield' ? '#7de3ff' : '#9dff8a', 16, 200);
        this.events.push('powerup');
      }
    }
    this.powerups = this.powerups.filter((x) => !x.dead);

    if (this.waveCollected >= this.waveQuota) this.waveClear();
  }

  tryDash() {
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTime > 0) return;
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invulnerable = Math.max(p.invulnerable, 0.35);
    this.events.push('dash');
  }

  // The autopilot: chase the nearest pollen, dash away when a beetle closes
  // in. Good enough to stage a lively mid-game screenshot.
  autopilotSteer() {
    const p = this.player;
    let target = null;
    let best = Infinity;
    for (const pol of this.pollen) {
      const d = Math.hypot(pol.x - p.x, pol.y - p.y);
      const w = pol.kind === 'sunspore' ? d * 0.4 : d;
      if (w < best) {
        best = w;
        target = pol;
      }
    }
    let dash = false;
    for (const b of this.beetles) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < 95) {
        dash = true;
        // steer away from the beetle instead of toward the pollen
        target = { x: p.x + (p.x - b.x), y: p.y + (p.y - b.y) };
        break;
      }
    }
    if (!target) return { x: 0, y: -1, dash: false };
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d, dash };
  }
}

const COLORS_DASH = '#ffcf7d';
