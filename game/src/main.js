// NEON VOID — the game loop: input, the fixed-step simulation, and the renderer.
// Open game/index.html and play. With ?shot=title|play|boss|end&seed=N it stages one
// deterministic scene and draws a single frame, for screenshots.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createGame, startRun, stepWorld } from './world.js';
import { createInput } from './input.js';
import {
  initAudio,
  isMuted,
  playClick,
  playExplosion,
  playGameOver,
  playHurt,
  playPowerup,
  playShoot,
  playWaveClear,
  setMuted,
  playEnemyShoot,
  playComboLost,
} from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? '7');
const startSeed = Number.isFinite(seedParam) ? seedParam : 7;

const SFX = {
  shoot: playShoot,
  enemyShoot: playEnemyShoot,
  explosion: playExplosion,
  hurt: playHurt,
  powerup: playPowerup,
  waveClear: playWaveClear,
  gameOver: playGameOver,
  comboLost: playComboLost,
};

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const value = raw === null ? 0 : Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or no storage: the best score just does not persist.
  }
}

let game = createGame((Date.now() % 100000) | 0);
game.best = loadBest();
const input = createInput(canvas);
window.__neonVoid = game;

/** Steering for this frame: keys win; otherwise the mouse steers the ship. */
function controlForFrame() {
  const keys = input.axes();
  let ax = keys.x;
  let ay = keys.y;
  const mouse = input.mouse;
  if (ax === 0 && ay === 0 && mouse.active) {
    const dx = mouse.x - game.player.x;
    const dy = mouse.y - game.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      const speed = Math.min(1, dist / 90);
      ax = (dx / dist) * speed;
      ay = (dy / dist) * speed;
    }
  }
  return { ax, ay, fire: input.firing() };
}

function handleKeys() {
  if (input.wasPressed('KeyM')) setMuted(!isMuted());
  if (game.screen === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('MouseClick')) {
      initAudio();
      playClick();
      game = startRun(game, game.best);
      window.__neonVoid = game;
    }
    return;
  }
  if (game.screen === 'over') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('MouseClick')) {
      initAudio();
      playClick();
      game = startRun(game, game.best);
      window.__neonVoid = game;
    }
    return;
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    game.paused = !game.paused;
    playClick();
  }
}

function update(dt) {
  handleKeys();
  const wasOver = game.screen === 'over';
  const prevBest = game.best;
  stepWorld(game, controlForFrame(), dt, SFX);
  if (game.screen === 'over' && !wasOver) saveBest(game.best);
  if (game.best !== prevBest) saveBest(game.best);
  input.endFrame();
}

let lastNow = performance.now();
let acc = 0;
function tick(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    update(STEP);
    acc -= STEP;
    guard += 1;
  }
  if (guard === 5) acc = 0;
  render(ctx, game);
  requestAnimationFrame(tick);
}

if (shotName !== null) {
  // Screenshot mode: a fresh game from the URL seed, so the same seed always gives
  // the same frame; stage one deterministic scene and draw a single frame.
  game = createGame(startSeed);
  game.best = 0;
  game = stageShot(shotName, game);
  window.__neonVoid = game;
  render(ctx, game);
  window.__neonVoidReady = true;
} else {
  requestAnimationFrame(tick);
}
