// Emberwing's look: every pixel the game draws — the night garden, the moth,
// the beetles, the pollen, the HUD and the title / wave / game-over screens.
// The HUD is drawn on the canvas so it is part of every screenshot.

import { COLORS, VIEW } from './config.js';
import { PHASE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  draw(world, time) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(world, time);
    this.drawAmbient(world);
    for (const pol of world.pollen) {
      if (pol.kind === 'sunspore') this.drawSunspore(pol, time);
      else this.drawPollen(pol, time);
    }
    for (const pu of world.powerups) this.drawPowerup(pu, time);
    for (const b of world.beetles) this.drawBeetle(b, time);
    if (world.phase !== PHASE.OVER) this.drawMoth(world, time);
    this.drawParticles(world);
    this.drawTexts(world);
    this.drawGrass();
    ctx.restore();
    this.drawHud(world);
    if (world.phase === PHASE.TITLE) this.drawTitle(world, time);
    if (world.phase === PHASE.CLEAR) this.drawWaveClear(world);
    if (world.phase === PHASE.OVER) this.drawGameOver(world);
    if (world.bannerTimer > 0 && world.phase === PHASE.PLAYING) this.drawBanner(world);
  }

  // --- backdrop -------------------------------------------------------------
  drawSky(world, time) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.55, COLORS.skyMid);
    g.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);

    // Moon with a soft halo, upper right but clear of the wave HUD.
    const mx = VIEW.w - 260;
    const my = 82;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
    halo.addColorStop(0, COLORS.moonGlow);
    halo.addColorStop(1, 'rgba(245, 238, 218, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 170, 140, 0.5)';
    ctx.beginPath();
    ctx.arc(mx - 10, my - 6, 6, 0, Math.PI * 2);
    ctx.arc(mx + 8, my + 10, 4, 0, Math.PI * 2);
    ctx.arc(mx + 12, my - 12, 3, 0, Math.PI * 2);
    ctx.fill();

    // Stars.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173.3) % VIEW.w;
      const sy = (i * 97.7) % 260;
      const tw = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawAmbient(world) {
    const ctx = this.ctx;
    for (const a of world.ambient) {
      const tw = 0.25 + 0.45 * Math.abs(Math.sin(a.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#cfe8a8';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGrass() {
    const ctx = this.ctx;
    // Layered grass silhouettes along the bottom.
    ctx.fillStyle = COLORS.grassDark;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h);
    for (let x = 0; x <= VIEW.w; x += 24) {
      const h = 26 + 14 * Math.sin(x * 0.05 + 1.3);
      ctx.lineTo(x, VIEW.h - h);
    }
    ctx.lineTo(VIEW.w, VIEW.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.grassMid;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h);
    for (let x = 0; x <= VIEW.w; x += 30) {
      const h = 14 + 10 * Math.sin(x * 0.09 + 4.1);
      ctx.lineTo(x, VIEW.h - h);
    }
    ctx.lineTo(VIEW.w, VIEW.h);
    ctx.closePath();
    ctx.fill();
    // A few glowing night-blooms.
    ctx.fillStyle = 'rgba(157, 255, 138, 0.5)';
    for (let i = 0; i < 7; i++) {
      const x = 60 + i * 140 + Math.sin(i * 7.7) * 30;
      ctx.beginPath();
      ctx.arc(x, VIEW.h - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- entities ---------------------------------------------------------------
  drawPollen(pol, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 2 + pol.phase) * POLLEN_BOB;
    const pulse = 0.75 + 0.25 * Math.sin(time * 3 + pol.phase);
    const glow = ctx.createRadialGradient(pol.x, pol.y + bob, 1, pol.x, pol.y + bob, 22);
    glow.addColorStop(0, 'rgba(255, 211, 77, 0.55)');
    glow.addColorStop(1, 'rgba(255, 211, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(pol.x - 22, pol.y + bob - 22, 44, 44);
    ctx.fillStyle = COLORS.pollen;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(pol.x, pol.y + bob, pol.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.pollenCore;
    ctx.beginPath();
    ctx.arc(pol.x - 2, pol.y + bob - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawSunspore(spore, time) {
    const ctx = this.ctx;
    const fade = Math.min(1, spore.ttl / 2);
    const pulse = 1 + 0.12 * Math.sin(time * 5 + spore.phase);
    const glow = ctx.createRadialGradient(spore.x, spore.y, 2, spore.x, spore.y, 46);
    glow.addColorStop(0, 'rgba(255, 122, 217, 0.6)');
    glow.addColorStop(1, 'rgba(255, 122, 217, 0)');
    ctx.globalAlpha = fade;
    ctx.fillStyle = glow;
    ctx.fillRect(spore.x - 46, spore.y - 46, 92, 92);
    ctx.fillStyle = COLORS.sunspore;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, spore.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.sunsporeCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spore.x, spore.y, spore.r * pulse * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.sunsporeCore;
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×5', spore.x, spore.y + 4);
    ctx.globalAlpha = 1;
  }

  drawPowerup(pu, time) {
    const ctx = this.ctx;
    const isShield = pu.kind === 'shield';
    const color = isShield ? COLORS.shield : COLORS.magnet;
    const bob = Math.sin(time * 2 + pu.phase) * 3;
    const fade = Math.min(1, pu.ttl / 2);
    ctx.globalAlpha = fade;
    const glow = ctx.createRadialGradient(pu.x, pu.y + bob, 1, pu.x, pu.y + bob, 30);
    glow.addColorStop(0, isShield ? 'rgba(125, 227, 255, 0.5)' : 'rgba(157, 255, 138, 0.5)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(pu.x - 30, pu.y + bob - 30, 60, 60);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pu.x, pu.y + bob, pu.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isShield ? 'S' : 'M', pu.x, pu.y + bob + 4.5);
    ctx.globalAlpha = 1;
  }

  drawBeetle(b, time) {
    const ctx = this.ctx;
    const wob = Math.sin(b.wobble) * 0.08;
    const glow = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 34);
    glow.addColorStop(0, COLORS.beetleGlow);
    glow.addColorStop(1, 'rgba(255, 77, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(b.x - 34, b.y - 34, 68, 68);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(wob);
    // Horns.
    ctx.strokeStyle = '#1c060b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(-11, -20);
    ctx.moveTo(6, -10);
    ctx.lineTo(11, -20);
    ctx.stroke();
    // Shell.
    ctx.fillStyle = COLORS.beetleShell;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.beetleBelly;
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shell ridge.
    ctx.strokeStyle = 'rgba(255, 122, 122, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();
    // Glowing eyes.
    ctx.fillStyle = COLORS.beetleEye;
    ctx.beginPath();
    ctx.arc(-5, -5, 2.6, 0, Math.PI * 2);
    ctx.arc(5, -5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#1c060b';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 10, -2);
      ctx.lineTo(s * 19, -8 + Math.sin(time * 9 + b.wobble) * 3);
      ctx.moveTo(s * 12, 4);
      ctx.lineTo(s * 20, 8 - Math.sin(time * 9 + b.wobble) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMoth(world, time) {
    const ctx = this.ctx;
    const p = world.player;
    const blink = p.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink && world.phase === PHASE.PLAYING) ctx.globalAlpha = 0.35;
    // Ember glow.
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 44);
    glow.addColorStop(0, COLORS.mothGlow);
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - 44, p.y - 44, 88, 88);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);
    const flap = Math.sin(p.wing) * 0.55;
    // Wings: two ellipses that flap around the body axis.
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 4, -2);
      ctx.rotate(s * (0.5 + flap));
      ctx.fillStyle = COLORS.mothWing;
      ctx.globalAlpha = blink ? 0.35 : 0.92;
      ctx.beginPath();
      ctx.ellipse(s * 7, -4, 11, 6.5, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 140, 66, 0.55)';
      ctx.beginPath();
      ctx.ellipse(s * 9, -6, 4, 2.5, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = blink ? 0.35 : 1;
    // Body.
    ctx.fillStyle = COLORS.mothBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + antennae.
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(0, -11, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4a12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -13);
    ctx.quadraticCurveTo(-7, -20, -10, -18);
    ctx.moveTo(2, -13);
    ctx.quadraticCurveTo(7, -20, 10, -18);
    ctx.stroke();
    ctx.restore();
    // Shield ring.
    if (world.shield) {
      ctx.strokeStyle = COLORS.shield;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(time * 6);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1;
  }

  drawParticles(world) {
    const ctx = this.ctx;
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawTexts(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    for (const t of world.texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.4));
      ctx.font = t.big
        ? 'bold 20px "Trebuchet MS", Verdana, sans-serif'
        : 'bold 14px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD --------------------------------------------------------------------
  drawHud(world) {
    const ctx = this.ctx;
    // Top bar: a translucent strip so the score always reads.
    ctx.fillStyle = 'rgba(10, 8, 28, 0.55)';
    ctx.fillRect(0, 0, VIEW.w, 46);
    ctx.fillStyle = 'rgba(255, 247, 221, 0.14)';
    ctx.fillRect(0, 46, VIEW.w, 1);

    // Lives: hearts, top left.
    for (let i = 0; i < 3; i++) {
      const x = 26 + i * 30;
      const y = 24;
      ctx.fillStyle = i < world.lives ? '#ff6b81' : 'rgba(255, 107, 129, 0.22)';
      this.drawHeart(x, y, 9);
    }
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 20, 44 - 2);
    ctx.textAlign = 'left';

    // Score: big, top centre.
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S C O R E', VIEW.w / 2, 15);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW.w / 2, 40);

    // Combo meter under the score.
    if (world.multiplier > 1 || world.combo > 0) {
      const w = 120;
      const frac = world.comboTimer / 2.5;
      ctx.fillStyle = 'rgba(255, 211, 77, 0.25)';
      roundRect(ctx, VIEW.w / 2 - w / 2, 50, w, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#ffd34d';
      roundRect(ctx, VIEW.w / 2 - w / 2, 50, w * Math.max(0, frac), 6, 3);
      ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`COMBO ×${world.multiplier}`, VIEW.w / 2, 70);
    }

    // Wave: top right.
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('W A V E', VIEW.w - 20, 15);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(world.wave), VIEW.w - 20, 40);

    // Wave progress: pollen collected toward the quota, under the wave.
    const qfrac = Math.min(1, world.waveCollected / world.waveQuota);
    ctx.fillStyle = 'rgba(255, 247, 221, 0.18)';
    roundRect(ctx, VIEW.w - 140, 50, 120, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#9dff8a';
    roundRect(ctx, VIEW.w - 140, 50, 120 * qfrac, 6, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${world.waveCollected}/${world.waveQuota} POLLEN`, VIEW.w - 20, 70);

    // Dash + power-up status, bottom left.
    const p = world.player;
    const dashReady = p.dashCooldown <= 0;
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = dashReady ? '#ffcf7d' : COLORS.hudDim;
    ctx.fillText(dashReady ? '◆ DASH READY  [SPACE]' : '◆ DASH …', 20, VIEW.h - 18);
    if (world.shield) {
      ctx.fillStyle = COLORS.shield;
      ctx.fillText('⬢ SHIELD', 170, VIEW.h - 18);
    }
    if (world.magnet > 0) {
      ctx.fillStyle = COLORS.magnet;
      ctx.fillText(`◉ MAGNET ${Math.ceil(world.magnet)}s`, world.shield ? 260 : 170, VIEW.h - 18);
    }
    // Best score, bottom right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`BEST ${String(world.best).padStart(6, '0')}`, VIEW.w - 20, VIEW.h - 18);
  }

  drawHeart(x, y, s) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s, x, y - s * 0.3);
    ctx.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.4, y, x, y + s * 0.9);
    ctx.fill();
  }

  drawBanner(world) {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner, VIEW.w / 2, 110);
    ctx.globalAlpha = 1;
  }

  // --- screens ------------------------------------------------------------------
  drawTitle(world, time) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 6, 24, 0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('A NIGHT-GARDEN ARCADE GAME', VIEW.w / 2, 138);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('EMBERWING', VIEW.w / 2, 222);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Guide Pip the ember-moth through the dark garden.', VIEW.w / 2, 258);
    ctx.fillText('Gather golden pollen. Dodge the ember-beetles.', VIEW.w / 2, 284);

    // How to play, three short lines.
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText('✦  POLLEN +10  ·  CHAIN IT FOR ×8 COMBO', VIEW.w / 2, 330);
    ctx.fillStyle = '#ff7ad9';
    ctx.fillText('✦  SUNSPORE ×5  ·  GRAZE A BEETLE +25', VIEW.w / 2, 356);
    ctx.fillStyle = '#7de3ff';
    ctx.fillText('✦  SPACE / CLICK TO DASH THROUGH DANGER', VIEW.w / 2, 382);

    const pulse = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.w / 2, 448);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Move: WASD / arrows / mouse  ·  Dash: Space / click  ·  Pause: P  ·  Mute: M', VIEW.w / 2, 492);
    if (world.best > 0) {
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${world.best.toLocaleString('en-US')}`, VIEW.w / 2, 524);
    }
  }

  drawWaveClear(world) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 6, 24, 0.35)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(world.banner, VIEW.w / 2, VIEW.h / 2 - 10);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Score ${world.score.toLocaleString('en-US')}  ·  Wave ${world.wave + 1} is coming — faster beetles, more pollen`, VIEW.w / 2, VIEW.h / 2 + 30);
  }

  drawGameOver(world) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 6, 24, 0.62)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', VIEW.w / 2, 190);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('T H E   G A R D E N   G O E S   D A R K', VIEW.w / 2, 222);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.w / 2, 268);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(world.score.toLocaleString('en-US'), VIEW.w / 2, 330);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    const bestLine = world.newBest
      ? `★ NEW BEST!  Previous best ${world.prevBest.toLocaleString('en-US')}`
      : `Best ${world.best.toLocaleString('en-US')}`;
    ctx.fillText(bestLine, VIEW.w / 2, 366);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Wave ${world.wave}  ·  ${world.collected} pollen gathered  ·  ${world.sunspores} sunspores  ·  ${world.grazes} grazes`, VIEW.w / 2, 402);
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.w / 2, 462);
    ctx.globalAlpha = 1;
  }
}

const POLLEN_BOB = 3;
