// NEON VOID — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 460,
  fireInterval: 0.16,
  rapidInterval: 0.085,
  invulnerable: 2.0,
  startY: 640,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Enemy kinds: shape, colour, hit points, score and movement. */
export const ENEMY = {
  drone: { radius: 18, hp: 1, score: 50, speed: 110, color: '#ff4fd8', name: 'DRONE' },
  weaver: { radius: 17, hp: 1, score: 75, speed: 150, color: '#37e6ff', name: 'WEAVER' },
  gunner: { radius: 22, hp: 3, score: 150, speed: 70, color: '#ff9a3d', name: 'GUNNER' },
  dasher: { radius: 16, hp: 2, score: 125, speed: 90, color: '#ff4d5e', name: 'DASHER' },
  carrier: { radius: 58, hp: 46, score: 1000, speed: 34, color: '#b46bff', name: 'VOID CARRIER' },
};

export const BULLET = {
  playerSpeed: 780,
  enemySpeed: 240,
  radius: 4,
};

/** Power-up kinds: letter, colour, duration in seconds (0 = instant). */
export const POWERUP = {
  spread: { letter: 'S', color: '#ffd166', duration: 14, label: 'TRIPLE SHOT' },
  rapid: { letter: 'R', color: '#37e6ff', duration: 11, label: 'RAPID FIRE' },
  shield: { letter: 'H', color: '#7dff9a', duration: 0, label: 'SHIELD UP' },
  life: { letter: '1', color: '#ff6b9d', duration: 0, label: 'EXTRA SHIP' },
};

export const COMBO = {
  window: 2.5,
  maxMult: 8,
};

/** Waves: how many enemies a wave holds, and how fast they arrive. */
export const WAVE = {
  baseCount: 6,
  perWave: 3,
  spawnInterval: 0.85,
  minInterval: 0.34,
  clearBonus: 250,
  carrierEvery: 5,
};

export const PALETTE = {
  backdrop: '#05060f',
  nebulaA: '#1a0b2e',
  nebulaB: '#06182e',
  grid: '#12162e',
  text: '#eaf6ff',
  muted: '#8fa3c8',
  gold: '#ffd166',
  danger: '#ff4d5e',
  panel: 'rgba(8, 12, 32, 0.78)',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void.best';
