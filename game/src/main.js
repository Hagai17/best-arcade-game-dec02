// Emberwing — entry point. Boots the canvas, runs the fixed-step loop,
// wires input to the world, and plays one sound per event the world raises.

import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { PHASE, World } from './world.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261202);
const world = new World(seed);
const input = new Input(canvas);
const renderer = new Renderer(ctx);
const sounds = new SoundBank();

const shot = applyShot(world, params);
let autopilot = shot.autopilot;
let warmupLeft = shot.warmupSeconds;
let paused = false;
let last = performance.now();

function playEventSounds() {
  for (const e of world.events) {
    if (e === 'pickup') sounds.pickup(world.multiplier);
    else if (e === 'sunspore') sounds.sunspore();
    else if (e === 'graze') sounds.graze();
    else if (e === 'dash') sounds.dash();
    else if (e === 'hit') sounds.hit();
    else if (e === 'shield') sounds.powerup();
    else if (e === 'powerup') sounds.powerup();
    else if (e === 'clear') sounds.waveClear();
    else if (e === 'over') sounds.gameOver();
    else if (e === 'start') sounds.startMusic();
  }
  world.events.length = 0;
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // First gesture unlocks audio.
  if (input.wasPressed('Enter') || input.wasPressed('pointer') || input.keys.size > 0) {
    sounds.ensure();
  }

  if (input.wasPressed('m') || input.wasPressed('M')) sounds.toggleMute();
  if (input.wasPressed('p') || input.wasPressed('P')) {
    if (world.phase === PHASE.PLAYING) paused = !paused;
  }

  if (!paused) {
    if (world.phase === PHASE.TITLE) {
      if (input.wasPressed('Enter') || input.wasPressed('pointer') || input.wasPressed(' ')) {
        sounds.ensure();
        sounds.stopMusic();
        world.startGame();
        autopilot = false;
      } else {
        sounds.startMusic();
      }
    } else if (world.phase === PHASE.OVER) {
      if (world.overTimer > 0.6 && (input.wasPressed('r') || input.wasPressed('R') || input.wasPressed('Enter') || input.wasPressed('pointer'))) {
        sounds.ensure();
        world.startGame();
        autopilot = false;
      }
    }

    if (warmupLeft > 0) {
      // Screenshot warm-up: step the autopilot in fixed slices so the play
      // shot catches the game mid-brawl instead of at spawn.
      const step = 1 / 60;
      while (warmupLeft > 0) {
        world.update(step, null, true);
        warmupLeft -= step;
      }
      warmupLeft = 0;
    } else {
      world.update(dt, input, autopilot);
    }
  }

  playEventSounds();
  renderer.draw(world, world.time);
  input.endFrame();
}

// Expose the live state for debugging and for the shot harness.
window.__emberwing = { world, params };
requestAnimationFrame(frame);
