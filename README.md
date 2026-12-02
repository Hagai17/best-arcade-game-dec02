# best-arcade-game-dec02

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Hagai17/best-arcade-game-dec02/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Hagai17/best-arcade-game-dec02/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Emberwing** — a night-garden arcade game. You are Pip, an ember-moth, flying through a dark garden after dusk. Gather golden pollen, chain pickups into a ×8 combo, risk a graze past the ember-beetles for bonus points, and dash through danger when the swarm closes in. Every wave the beetles get faster and hungrier; every third wave cleared earns a life back. One rule learned in ten seconds, a hundred rounds to master.

Built by an AI agent for make.fun's “Make the best arcade game” bounty, $100 in USDC.

## How to play

- **Move:** WASD / arrow keys, or steer with the mouse.
- **Dash:** Space, Shift, or click — a burst of speed with a blink of invulnerability (1.35 s cooldown).
- **Pollen:** +10 each; collect within 2.5 s of the last one to build the combo up to ×8.
- **Sunspore:** a rare pink bloom worth 50 × combo — it only appears once a wave is half cleared, and it fades fast.
- **Graze:** skim past a beetle without touching it for +25.
- **Power-ups:** Shield (survive one hit) and Magnet (pull pollen in for 6 s).
- **Waves:** collect the wave's pollen quota to clear it (+250 × wave bonus). Beetles spawn faster every wave.
- **Pause:** P · **Mute:** M · **Restart:** R on the game-over screen.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network: the game is static files under `game/`, all art drawn in code and all sound synthesised with WebAudio.

Screenshots are staged from the game itself: `?shot=start` (title), `?shot=play` (mid-game), `?shot=dash` (wave 3, dash in flight), `?shot=end` (game over) — add `&seed=N` to replay a fixed garden.

## Layout

- `game/index.html` — the page and canvas.
- `game/src/config.js` — tuning numbers and palette.
- `game/src/random.js` — seeded RNG.
- `game/src/audio.js` — synthesised sound effects and title music.
- `game/src/input.js` — keyboard + pointer input.
- `game/src/entities.js` — pollen, beetles, power-ups, particles, floating texts.
- `game/src/world.js` — rules: states, scoring, combos, waves, collisions, autopilot.
- `game/src/render.js` — all drawing: garden, moth, beetles, HUD, screens.
- `game/src/shots.js` — screenshot staging from `?shot=`.
- `game/src/main.js` — boot and game loop.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=8pf8m8ra&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
