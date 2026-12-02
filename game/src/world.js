// NEON VOID — the simulation: the ship, bullets, four enemy kinds plus the Void
// Carrier boss, waves, power-ups, combo scoring, particles and screen shake. Every
// random choice goes through the seeded rng, so the same seed always plays the same
// game — that is what makes the screenshot scenes repeatable. `sfx` is a bag of sound
// functions; screenshot staging passes silent ones.

import {
  BULLET,
  COMBO,
  ENEMY,
  FIELD,
  LIVES,
  MAX_LIVES,
  PLAYER,
  POWERUP,
  WAVE,
} from './config.js';
import { createRandom } from './random.js';

const TAU = Math.PI * 2;

const SILENT_SFX = {
  shoot() {},
  enemyShoot() {},
  explosion() {},
  hurt() {},
  powerup() {},
  waveClear() {},
  gameOver() {},
  comboLost() {},
};

export function silentSfx() {
  return SILENT_SFX;
}

/** A fresh run: a new starfield, a ship at the bottom, wave one about to arrive. */
export function createGame(seed) {
  const rng = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      z: 0.25 + rng() * 0.75,
      r: 0.6 + rng() * 1.7,
      tw: rng() * TAU,
    });
  }
  return {
    seed,
    rng,
    screen: 'title',
    paused: false,
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    combo: { count: 0, mult: 1, timer: 0 },
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    player: {
      x: FIELD.width / 2,
      y: PLAYER.startY,
      fireCooldown: 0,
      invuln: 0,
      shield: false,
      spreadT: 0,
      rapidT: 0,
      trail: 0,
    },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    floats: [],
    stars,
    spawnQueue: [],
    spawnTimer: 0,
    betweenWaves: 0,
    banner: null,
    shake: 0,
    flash: 0,
    overReason: '',
    bossActive: false,
  };
}

/** Start (or restart) a run from the title / game-over screen. */
export function startRun(game, best) {
  const fresh = createGame(game.seed);
  fresh.best = best;
  fresh.screen = 'play';
  fresh.banner = { text: 'WAVE 1', sub: 'HOSTILES INBOUND', ttl: 2.2 };
  fresh.spawnQueue = buildWave(fresh, 1);
  fresh.spawnTimer = 0.6;
  return fresh;
}

function waveSpeedScale(wave) {
  return 1 + Math.min(0.9, (wave - 1) * 0.09);
}

/** The enemy list for a wave: drones first, weavers and dashers join in, gunners from
 * wave 3, and every fifth wave a Void Carrier leads the formation. */
export function buildWave(game, wave) {
  const rng = game.rng;
  const queue = [];
  const count = WAVE.baseCount + WAVE.perWave * (wave - 1);
  for (let i = 0; i < count; i += 1) {
    const roll = rng();
    let kind = 'drone';
    if (wave >= 4 && roll < 0.18) kind = 'gunner';
    else if (wave >= 3 && roll < 0.38) kind = 'dasher';
    else if (wave >= 2 && roll < 0.62) kind = 'weaver';
    queue.push(kind);
  }
  if (wave % WAVE.carrierEvery === 0) queue.unshift('carrier');
  return queue;
}

function spawnEnemy(game, kind) {
  const rng = game.rng;
  const def = ENEMY[kind];
  const scale = waveSpeedScale(game.wave);
  const enemy = {
    kind,
    x: kind === 'carrier' ? FIELD.width / 2 : 60 + rng() * (FIELD.width - 120),
    y: -40,
    vx: 0,
    vy: def.speed * scale,
    hp: kind === 'carrier' ? def.hp + (game.wave - 5) * 6 : def.hp,
    maxHp: kind === 'carrier' ? def.hp + (game.wave - 5) * 6 : def.hp,
    radius: def.radius,
    t: rng() * TAU,
    baseX: 0,
    amp: 40 + rng() * 90,
    freq: 1.2 + rng() * 1.4,
    state: 'enter',
    stateT: 0,
    fireT: 1 + rng() * 1.2,
    flash: 0,
  };
  enemy.baseX = enemy.x;
  game.enemies.push(enemy);
  if (kind === 'carrier') game.bossActive = true;
}

function firePlayerBullets(game, sfx) {
  const p = game.player;
  const spread = p.spreadT > 0;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const a of angles) {
    game.bullets.push({
      x: p.x + Math.sin(a) * 10,
      y: p.y - 22,
      vx: Math.sin(a) * BULLET.playerSpeed,
      vy: -Math.cos(a) * BULLET.playerSpeed,
      radius: BULLET.radius,
    });
  }
  game.shotsFired += angles.length;
  sfx.shoot();
}

function fireEnemyBullet(game, from, targetX, targetY, speed) {
  const dx = targetX - from.x;
  const dy = targetY - from.y;
  const len = Math.hypot(dx, dy) || 1;
  game.enemyBullets.push({
    x: from.x,
    y: from.y + from.radius * 0.6,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: 5,
  });
}

function burst(game, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i += 1) {
    const a = game.rng() * TAU;
    const v = speed * (0.3 + game.rng() * 0.7);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      ttl: 0.4 + game.rng() * 0.5,
      maxTtl: 0.9,
      r: 1.5 + game.rng() * 3,
      color,
      ring: false,
    });
  }
}

function ring(game, x, y, color) {
  game.particles.push({ x, y, vx: 0, vy: 0, ttl: 0.45, maxTtl: 0.45, r: 8, color, ring: true });
}

function addFloat(game, x, y, text, color) {
  game.floats.push({ x, y, text, color, ttl: 1.1, maxTtl: 1.1 });
}

function dropPowerup(game, x, y) {
  const rng = game.rng;
  if (rng() > 0.14) return;
  const roll = rng();
  let kind = 'spread';
  if (roll < 0.3) kind = 'rapid';
  else if (roll < 0.58) kind = 'shield';
  else if (roll < 0.88) kind = 'spread';
  else kind = 'life';
  if (kind === 'life' && game.lives >= MAX_LIVES) kind = 'shield';
  game.powerups.push({ kind, x, y, vy: 90, t: rng() * TAU, ttl: 9 });
}

function applyPowerup(game, kind, sfx) {
  const p = game.player;
  const def = POWERUP[kind];
  if (kind === 'spread') p.spreadT = def.duration;
  else if (kind === 'rapid') p.rapidT = def.duration;
  else if (kind === 'shield') p.shield = true;
  else if (kind === 'life') game.lives = Math.min(MAX_LIVES, game.lives + 1);
  addFloat(game, p.x, p.y - 34, def.label, def.color);
  sfx.powerup();
}

function killEnemy(game, enemy, sfx) {
  const def = ENEMY[enemy.kind];
  game.kills += 1;
  game.combo.count += 1;
  game.combo.timer = COMBO.window;
  game.combo.mult = Math.min(COMBO.maxMult, 1 + Math.floor(game.combo.count / 5));
  const gained = def.score * game.combo.mult;
  game.score += gained;
  addFloat(game, enemy.x, enemy.y - 10, `+${gained}${game.combo.mult > 1 ? ` x${game.combo.mult}` : ''}`, def.color);
  burst(game, enemy.x, enemy.y, def.color, enemy.kind === 'carrier' ? 60 : 22, enemy.kind === 'carrier' ? 420 : 260);
  ring(game, enemy.x, enemy.y, def.color);
  if (enemy.kind === 'carrier') {
    game.shake = Math.max(game.shake, 16);
    game.flash = 0.25;
    game.bossActive = false;
    sfx.explosion(true);
  } else {
    game.shake = Math.max(game.shake, 4);
    sfx.explosion(false);
  }
  dropPowerup(game, enemy.x, enemy.y);
}

function hurtPlayer(game, sfx) {
  const p = game.player;
  if (p.invuln > 0) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    burst(game, p.x, p.y, '#7dff9a', 18, 300);
    ring(game, p.x, p.y, '#7dff9a');
    game.shake = Math.max(game.shake, 8);
    sfx.hurt();
    return;
  }
  game.lives -= 1;
  game.combo.count = 0;
  game.combo.mult = 1;
  game.combo.timer = 0;
  p.invuln = PLAYER.invulnerable;
  p.spreadT = 0;
  p.rapidT = 0;
  burst(game, p.x, p.y, '#ff4d5e', 40, 380);
  ring(game, p.x, p.y, '#ff8a7a');
  game.shake = 18;
  game.flash = 0.3;
  sfx.hurt();
  sfx.comboLost();
  if (game.lives <= 0) {
    game.screen = 'over';
    game.overReason = 'YOUR SHIP WAS DESTROYED';
    game.best = Math.max(game.best, game.score);
    burst(game, p.x, p.y, '#eaf6ff', 70, 460);
    sfx.gameOver();
  }
}

function updateEnemy(game, e, dt, sfx) {
  const p = game.player;
  const def = ENEMY[e.kind];
  e.t += dt;
  e.flash = Math.max(0, e.flash - dt * 4);
  const scale = waveSpeedScale(game.wave);
  if (e.kind === 'drone') {
    e.y += e.vy * dt;
    e.x = e.baseX + Math.sin(e.t * 1.6) * 26;
  } else if (e.kind === 'weaver') {
    e.y += e.vy * 0.8 * dt;
    e.x = e.baseX + Math.sin(e.t * e.freq) * e.amp;
  } else if (e.kind === 'gunner') {
    if (e.state === 'enter') {
      e.y += e.vy * dt;
      if (e.y > 130 + (e.baseX % 90)) e.state = 'strafe';
    } else {
      e.x = e.baseX + Math.sin(e.t * 0.7) * 150;
      e.y += Math.sin(e.t * 0.5) * 12 * dt;
      e.fireT -= dt;
      if (e.fireT <= 0) {
        e.fireT = 1.8 + game.rng() * 0.8;
        fireEnemyBullet(game, e, p.x, p.y, BULLET.enemySpeed * scale);
        sfx.enemyShoot();
      }
    }
  } else if (e.kind === 'dasher') {
    if (e.state === 'enter') {
      e.y += e.vy * dt;
      if (e.y > 120) {
        e.state = 'aim';
        e.stateT = 0.7;
      }
    } else if (e.state === 'aim') {
      e.stateT -= dt;
      e.flash = 0.6;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const len = Math.hypot(dx, dy) || 1;
      e.vx = (dx / len) * 520 * scale;
      e.vy = (dy / len) * 520 * scale;
      if (e.stateT <= 0) e.state = 'dash';
    } else if (e.state === 'dash') {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
  } else if (e.kind === 'carrier') {
    if (e.state === 'enter') {
      e.y += e.vy * dt;
      if (e.y > 110) e.state = 'fight';
    } else {
      e.x = FIELD.width / 2 + Math.sin(e.t * 0.55) * 340;
      e.fireT -= dt;
      if (e.fireT <= 0) {
        e.fireT = 2.1;
        const n = 10;
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * TAU + e.t;
          game.enemyBullets.push({
            x: e.x,
            y: e.y + 30,
            vx: Math.cos(a) * BULLET.enemySpeed * 0.8,
            vy: Math.abs(Math.sin(a)) * BULLET.enemySpeed * 0.8 + 60,
            radius: 5,
          });
        }
        fireEnemyBullet(game, e, p.x, p.y, BULLET.enemySpeed * 1.15 * scale);
        sfx.enemyShoot();
      }
    }
  }
  // Drifted off the bottom: gone, no penalty.
  if (e.y > FIELD.height + 90 || e.x < -120 || e.x > FIELD.width + 120) e.gone = true;
}

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

/**
 * One fixed simulation step. `ctl` is { ax, ay, fire } — the steering vector and the
 * trigger, from the keyboard/mouse in live play or from the autopilot in screenshots.
 */
export function stepWorld(game, ctl, dt, sfx) {
  game.time += dt;
  const p = game.player;

  // Starfield drift (also runs on the title screen, behind the menu).
  for (const s of game.stars) {
    s.y += 26 * s.z * dt;
    s.tw += dt * 2;
    if (s.y > FIELD.height + 2) {
      s.y = -2;
      s.x = game.rng() * FIELD.width;
    }
  }

  if (game.screen !== 'play' || game.paused) {
    updateFx(game, dt);
    return;
  }

  // --- player movement ---
  let ax = ctl.ax;
  let ay = ctl.ay;
  const len = Math.hypot(ax, ay);
  if (len > 1) {
    ax /= len;
    ay /= len;
  }
  p.x = Math.max(24, Math.min(FIELD.width - 24, p.x + ax * PLAYER.speed * dt));
  p.y = Math.max(120, Math.min(FIELD.height - 30, p.y + ay * PLAYER.speed * dt));
  p.fireCooldown -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.spreadT = Math.max(0, p.spreadT - dt);
  p.rapidT = Math.max(0, p.rapidT - dt);
  p.trail -= dt;
  if (p.trail <= 0) {
    p.trail = 0.03;
    game.particles.push({
      x: p.x + (game.rng() - 0.5) * 8,
      y: p.y + 18,
      vx: (game.rng() - 0.5) * 20,
      vy: 120 + game.rng() * 60,
      ttl: 0.35,
      maxTtl: 0.35,
      r: 2 + game.rng() * 2,
      color: '#37b6ff',
      ring: false,
    });
  }

  if (ctl.fire && p.fireCooldown <= 0) {
    p.fireCooldown = p.rapidT > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
    firePlayerBullets(game, sfx);
  }

  // --- combo timer ---
  if (game.combo.timer > 0) {
    game.combo.timer -= dt;
    if (game.combo.timer <= 0) {
      game.combo.count = 0;
      game.combo.mult = 1;
    }
  }

  // --- spawning ---
  if (game.spawnQueue.length > 0) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      game.spawnTimer = Math.max(WAVE.minInterval, WAVE.spawnInterval - game.wave * 0.05);
      spawnEnemy(game, game.spawnQueue.shift());
    }
  } else if (game.enemies.length === 0 && game.screen === 'play') {
    // Wave cleared.
    if (game.betweenWaves <= 0) {
      const bonus = WAVE.clearBonus * game.wave;
      game.score += bonus;
      addFloat(game, FIELD.width / 2, 300, `WAVE BONUS +${bonus}`, '#ffd166');
      game.banner = { text: `WAVE ${game.wave} CLEAR`, sub: `BONUS +${bonus}`, ttl: 2.2 };
      game.betweenWaves = 2.4;
      sfx.waveClear();
    }
    game.betweenWaves -= dt;
    if (game.betweenWaves <= 0) {
      game.wave += 1;
      game.spawnQueue = buildWave(game, game.wave);
      game.spawnTimer = 0.8;
      game.banner = { text: `WAVE ${game.wave}`, sub: game.wave % WAVE.carrierEvery === 0 ? 'WARNING: VOID CARRIER' : 'HOSTILES INBOUND', ttl: 2.2 };
    }
  }

  // --- enemies ---
  for (const e of game.enemies) updateEnemy(game, e, dt, sfx);
  game.enemies = game.enemies.filter((e) => !e.gone);

  // --- player bullets ---
  for (const b of game.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > FIELD.width + 20) b.gone = true;
  }
  for (const b of game.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > FIELD.height + 20 || b.x < -20 || b.x > FIELD.width + 20) b.gone = true;
  }

  // --- collisions: player bullets vs enemies ---
  for (const b of game.bullets) {
    if (b.gone) continue;
    for (const e of game.enemies) {
      if (e.gone) continue;
      if (circleHit(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
        b.gone = true;
        e.hp -= 1;
        e.flash = 1;
        game.shotsHit += 1;
        burst(game, b.x, b.y, '#ffd166', 4, 140);
        if (e.hp <= 0) {
          e.gone = true;
          killEnemy(game, e, sfx);
        }
        break;
      }
    }
  }

  // --- collisions: enemy bullets vs player ---
  for (const b of game.enemyBullets) {
    if (b.gone) continue;
    if (circleHit(b.x, b.y, b.radius, p.x, p.y, PLAYER.radius - 4)) {
      b.gone = true;
      hurtPlayer(game, sfx);
      if (game.screen !== 'play') break;
    }
  }

  // --- collisions: enemies ramming the player ---
  if (game.screen === 'play') {
    for (const e of game.enemies) {
      if (e.gone) continue;
      if (circleHit(e.x, e.y, e.radius - 4, p.x, p.y, PLAYER.radius - 4)) {
        e.gone = true;
        killEnemy(game, e, sfx);
        hurtPlayer(game, sfx);
        if (game.screen !== 'play') break;
      }
    }
  }

  // --- power-ups ---
  for (const u of game.powerups) {
    u.t += dt;
    u.ttl -= dt;
    u.y += u.vy * dt;
    u.x += Math.sin(u.t * 3) * 24 * dt;
    const d = Math.hypot(p.x - u.x, p.y - u.y);
    if (d < 130) {
      u.x += ((p.x - u.x) / (d || 1)) * 260 * dt;
      u.y += ((p.y - u.y) / (d || 1)) * 260 * dt;
    }
    if (d < 34) {
      u.gone = true;
      applyPowerup(game, u.kind, sfx);
    }
    if (u.ttl <= 0 || u.y > FIELD.height + 30) u.gone = true;
  }
  game.powerups = game.powerups.filter((u) => !u.gone);
  game.bullets = game.bullets.filter((b) => !b.gone);
  game.enemyBullets = game.enemyBullets.filter((b) => !b.gone);

  updateFx(game, dt);
}

function updateFx(game, dt) {
  if (game.banner !== null) {
    game.banner.ttl -= dt;
    if (game.banner.ttl <= 0) game.banner = null;
  }
  game.shake = Math.max(0, game.shake - dt * 42);
  game.flash = Math.max(0, game.flash - dt * 1.4);
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.ttl -= dt;
    if (pt.ring) pt.r += 340 * dt;
  }
  game.particles = game.particles.filter((pt) => pt.ttl > 0);
  for (const f of game.floats) {
    f.y -= 42 * dt;
    f.ttl -= dt;
  }
  game.floats = game.floats.filter((f) => f.ttl > 0);
}
