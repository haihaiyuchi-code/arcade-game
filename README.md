[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/haihaiyuchi-code/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/haihaiyuchi-code/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# NEON VOID — a neon arcade shooter

Blast wave after wave of void hostiles in a neon starfield. Survive the swarm, chain
kills into a x8 combo, grab power-ups, and stand down the Void Carrier every 5th wave.

## How to play

Open `game/index.html` in a desktop browser — the game is plain static files and plays
fully offline, no network requests, no build step.

| Action | Controls |
| --- | --- |
| Move the ship | WASD / arrow keys, or move the mouse |
| Fire | Hold Space (or Z / J), or hold the mouse button |
| Pause | P or Esc |
| Sound on/off | M |
| Restart after game over | R or Enter |

## The game

- **Waves that escalate** — each wave sends more hostiles, faster. Clear a wave for a
  bonus of 250 points times the wave number.
- **Four hostile kinds, each with its own behaviour**
  - **Drone** (magenta diamond) — drifts down in a slow sway.
  - **Weaver** (cyan triangle) — sweeps side to side in a wide sine wave.
  - **Gunner** (orange hexagon) — parks high up, strafes, and fires aimed shots.
  - **Dasher** (red dart) — locks on, flashes a warning, then dashes at your ship.
- **Void Carrier boss** — every 5th wave a capital ship arrives with a health bar,
  a rotating ring, and radial bullet bursts. Worth 1,000 points.
- **Power-ups** — hostiles sometimes drop them: **S** triple shot, **R** rapid fire,
  **H** shield (absorbs one hit), **1** extra ship (up to 5).
- **Combo scoring** — kills within 2.5 seconds of each other build a multiplier up
  to x8; getting hit resets it.
- **Juice** — parallax starfield, nebula clouds, engine trail, explosion particles
  and shockwave rings, screen shake, a low-life warning vignette, and synthesized
  WebAudio sound effects (laser, explosions, power-up arpeggio, wave fanfare) —
  no audio files.
- **Score chase** — the best score is saved in the browser; the HUD always shows
  score (top centre), ships (top left) and wave (top right).

## Files

- `main.ts` — the Node 22 entry point: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `game/` — the playable game: `index.html` plus ES modules under `game/src/`
  (`config`, `world`, `render`, `input`, `audio`, `shots`, `random`).
- `screenshots/` — four real renders of the game's own code: title screen, a busy
  wave-4 fight, the wave-5 Void Carrier boss fight, and the game-over screen with
  the final score.
- `serve.ts` — a tiny static server for local play-testing (`node serve.ts`, then
  open http://localhost:8080).
- `shots.json` — the deterministic screenshot scenes (`?shot=title|play|boss|end`).

## License

MIT — see `LICENSE`.
