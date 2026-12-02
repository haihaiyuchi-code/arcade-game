// NEON VOID — every pixel the player sees: the starfield and nebula, the neon ship
// and enemies, bullets, particles, the HUD (score top centre, lives top left, wave
// top right), the title screen and the game-over screen. Drawing only reads the game
// state; the rules live in world.js.

import { BULLET, ENEMY, FIELD, FONT, PALETTE, PLAYER, POWERUP } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawHeart(ctx, x, y, size, color, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    glow(ctx, color, 10);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,107,157,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  noGlow(ctx);
}

function drawBackground(ctx, game) {
  // Deep-space gradient.
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#070818');
  g.addColorStop(0.55, PALETTE.backdrop);
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Two slow nebula clouds, placed by the seed so every run looks the same.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(240, 180, 420, 'rgba(120, 40, 180, 0.20)');
  neb(1060, 520, 460, 'rgba(20, 90, 160, 0.18)');
  neb(880, 120, 300, 'rgba(255, 60, 140, 0.10)');

  // Faint perspective grid near the bottom, like a synthwave floor.
  ctx.save();
  ctx.strokeStyle = 'rgba(55, 230, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 16; i += 1) {
    const x = (i / 16) * FIELD.width;
    ctx.beginPath();
    ctx.moveTo(x, 560);
    ctx.lineTo(FIELD.width / 2 + (x - FIELD.width / 2) * 1.6, FIELD.height);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i += 1) {
    const y = 580 + i * 34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Parallax stars.
  for (const s of game.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
    ctx.globalAlpha = a * (0.4 + s.z * 0.6);
    ctx.fillStyle = s.z > 0.8 ? '#cfe9ff' : '#7fa8d8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (game.screen === 'over') return;
  if (p.invuln > 0 && Math.floor(game.time * 14) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(p.x, p.y);
  // Engine flame.
  const flame = 14 + Math.sin(game.time * 40) * 5;
  const fg = ctx.createLinearGradient(0, 10, 0, 10 + flame + 12);
  fg.addColorStop(0, '#ffe9a8');
  fg.addColorStop(0.5, '#ff9a3d');
  fg.addColorStop(1, 'rgba(255,77,94,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(0, 12 + flame + 10);
  ctx.lineTo(6, 12);
  ctx.closePath();
  ctx.fill();
  // Hull: a sleek dart.
  glow(ctx, '#37b6ff', 16);
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#0b2a4a';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(5, 4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  // Wing accents.
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(-14, 6, 5, 3);
  ctx.fillRect(9, 6, 5, 3);
  // Shield bubble.
  if (p.shield) {
    ctx.strokeStyle = 'rgba(125,255,154,0.85)';
    ctx.lineWidth = 2;
    glow(ctx, '#7dff9a', 12);
    ctx.beginPath();
    ctx.arc(0, 0, 30 + Math.sin(game.time * 5) * 2, 0, TAU);
    ctx.stroke();
    noGlow(ctx);
  }
  ctx.restore();
}

function drawEnemy(ctx, e) {
  const def = ENEMY[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0.4;
  const body = flash ? '#ffffff' : def.color;
  glow(ctx, def.color, 14);
  if (e.kind === 'drone') {
    ctx.rotate(Math.sin(e.t * 2) * 0.2);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-15, 0);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#1a0512';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.rotate(Math.cos(e.t * e.freq) * 0.35);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(16, 12);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#04121a';
    ctx.beginPath();
    ctx.arc(0, 2, 5, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'gunner') {
    ctx.fillStyle = body;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      const px = Math.cos(a) * 22;
      const py = Math.sin(a) * 22;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#2a1503';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
    // Barrel.
    ctx.fillStyle = body;
    ctx.fillRect(-3, 18, 6, 12);
  } else if (e.kind === 'dasher') {
    const ang = Math.atan2(e.vy, e.vx);
    ctx.rotate(e.state === 'dash' ? ang + Math.PI / 2 : Math.PI);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(12, 10);
    ctx.lineTo(0, 4);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, -4, 3, 0, TAU);
    ctx.fill();
    if (e.state === 'aim') {
      ctx.rotate(-(e.state === 'dash' ? ang + Math.PI / 2 : Math.PI));
      ctx.strokeStyle = 'rgba(255,77,94,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(game.time * 20) * 4, 0, TAU);
      ctx.stroke();
    }
  } else if (e.kind === 'carrier') {
    // Capital ship: wide hull, rotating ring, glowing core, HP bar.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-58, -18);
    ctx.lineTo(58, -18);
    ctx.lineTo(44, 14);
    ctx.lineTo(20, 30);
    ctx.lineTo(-20, 30);
    ctx.lineTo(-44, 14);
    ctx.closePath();
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.rotate(e.t * 0.6);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff';
    glow(ctx, '#fff', 18);
    ctx.beginPath();
    ctx.arc(0, 2, 10 + Math.sin(e.t * 6) * 2, 0, TAU);
    ctx.fill();
    noGlow(ctx);
    // Turrets.
    ctx.fillStyle = '#2a0a44';
    ctx.fillRect(-46, -8, 10, 8);
    ctx.fillRect(36, -8, 10, 8);
    // HP bar.
    const w = 110;
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-w / 2, -44, w, 8);
    ctx.fillStyle = ratio > 0.5 ? '#7dff9a' : ratio > 0.25 ? '#ffd166' : '#ff4d5e';
    ctx.fillRect(-w / 2, -44, w * ratio, 8);
    ctx.strokeStyle = 'rgba(234,246,255,0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -44, w, 8);
    text(ctx, 'VOID CARRIER', 0, -58, 13, '#e9d5ff', 'center', 800);
  }
  ctx.restore();
}

function drawBullets(ctx, game) {
  for (const b of game.bullets) {
    ctx.save();
    glow(ctx, '#7de3ff', 10);
    ctx.strokeStyle = '#bff4ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + 8);
    ctx.lineTo(b.x, b.y - 8);
    ctx.stroke();
    ctx.restore();
  }
  for (const b of game.enemyBullets) {
    ctx.save();
    glow(ctx, '#ff4d5e', 10);
    ctx.fillStyle = '#ff8a7a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, game) {
  for (const u of game.powerups) {
    const def = POWERUP[u.kind];
    const bob = Math.sin(u.t * 4) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    glow(ctx, def.color, 14);
    ctx.fillStyle = 'rgba(8,12,32,0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    noGlow(ctx);
    text(ctx, def.letter, 0, 1, 18, def.color, 'center', 800);
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const a = Math.max(0, pt.ttl / pt.maxTtl);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.ring) {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * a + 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const f of game.floats) {
    const a = Math.max(0, f.ttl / f.maxTtl);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center', 800, a);
  }
}

function drawHUD(ctx, game) {
  const p = game.player;
  // Top strip.
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Lives, top left: hearts + count.
  text(ctx, 'SHIPS', 24, 22, 12, PALETTE.muted, 'left', 800);
  for (let i = 0; i < 5; i += 1) {
    drawHeart(ctx, 34 + i * 30, 46, 15, '#ff6b9d', i < game.lives);
  }

  // Score, top centre.
  text(ctx, 'SCORE', FIELD.width / 2, 20, 12, PALETTE.muted, 'center', 800);
  text(ctx, String(game.score).padStart(6, '0'), FIELD.width / 2, 44, 28, '#fff', 'center', 800);
  if (game.combo.mult > 1) {
    const w = 120;
    const ratio = Math.max(0, game.combo.timer / 2.5);
    text(ctx, `COMBO x${game.combo.mult}`, FIELD.width / 2, 66, 14, '#ffd166', 'center', 800);
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    ctx.fillRect(FIELD.width / 2 - w / 2, 78, w, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(FIELD.width / 2 - w / 2, 78, w * ratio, 5);
  }

  // Wave + best, top right.
  text(ctx, `WAVE ${game.wave}`, FIELD.width - 24, 26, 24, '#37e6ff', 'right', 800);
  text(ctx, `BEST ${Math.max(game.best, game.score).toLocaleString('en-US')}`, FIELD.width - 24, 50, 13, PALETTE.muted, 'right', 700);

  // Active power-ups, bottom left.
  let py = FIELD.height - 24;
  const bar = (label, remain, total, color) => {
    text(ctx, label, 24, py - 8, 12, color, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(24, py, 110, 5);
    ctx.fillStyle = color;
    ctx.fillRect(24, py, 110 * Math.max(0, remain / total), 5);
    py -= 30;
  };
  if (p.spreadT > 0) bar('TRIPLE SHOT', p.spreadT, 14, '#ffd166');
  if (p.rapidT > 0) bar('RAPID FIRE', p.rapidT, 11, '#37e6ff');
  if (p.shield) text(ctx, 'SHIELD READY', 24, py - 8, 12, '#7dff9a', 'left', 800);

  // Low-life warning vignette.
  if (game.lives === 1 && game.screen === 'play') {
    const pulse = 0.10 + 0.08 * Math.sin(game.time * 6);
    const vg = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.42,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.75,
    );
    vg.addColorStop(0, 'rgba(255,0,40,0)');
    vg.addColorStop(1, `rgba(255,0,40,${pulse})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  // Wave banner.
  if (game.banner !== null) {
    const a = Math.min(1, game.banner.ttl / 0.5, (2.2 - game.banner.ttl) / 0.3 + 0.4);
    text(ctx, game.banner.text, FIELD.width / 2, 250, 54, '#fff', 'center', 900, Math.min(1, a));
    text(ctx, game.banner.sub, FIELD.width / 2, 296, 18, '#ffd166', 'center', 800, Math.min(1, a));
  }

  // Mute hint.
  text(ctx, 'M — SOUND', FIELD.width - 24, FIELD.height - 18, 11, 'rgba(143,163,200,0.7)', 'right', 700);
}

function drawTitle(ctx, game) {
  // Decorative drifting hostiles behind the menu.
  const deco = [
    { kind: 'drone', x: 180, y: 150, t: 1 },
    { kind: 'weaver', x: 1100, y: 190, t: 2 },
    { kind: 'gunner', x: 1010, y: 470, t: 3 },
    { kind: 'dasher', x: 260, y: 500, t: 4 },
  ];
  for (const d of deco) {
    const e = { ...d, t: game.time + d.t, state: 'enter', flash: 0, hp: 1, maxHp: 1, radius: 18, baseX: d.x, freq: 1.4, vy: 0, vx: 0 };
    ctx.save();
    ctx.globalAlpha = 0.75;
    drawEnemy(ctx, e);
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(4, 6, 18, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const pulse = 1 + Math.sin(game.time * 2.4) * 0.02;
  ctx.save();
  ctx.translate(FIELD.width / 2, 218);
  ctx.scale(pulse, pulse);
  glow(ctx, '#37e6ff', 34);
  text(ctx, 'NEON', 0, -28, 96, '#37e6ff', 'center', 900);
  glow(ctx, '#ff4fd8', 34);
  text(ctx, 'VOID', 0, 58, 96, '#ff4fd8', 'center', 900);
  ctx.restore();

  text(ctx, 'A NEON ARCADE SHOOTER  ·  SURVIVE THE SWARM', FIELD.width / 2, 330, 17, '#ffd166', 'center', 800);
  text(ctx, 'Blast wave after wave of void hostiles. Grab S / R / H power-ups,', FIELD.width / 2, 392, 16, PALETTE.text, 'center', 600);
  text(ctx, 'chain kills into a x8 combo, and stand down the Void Carrier every 5th wave.', FIELD.width / 2, 416, 16, PALETTE.text, 'center', 600);

  // Controls panel.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, FIELD.width / 2 - 330, 448, 660, 92, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(55,230,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'MOVE', FIELD.width / 2 - 250, 478, 13, '#37e6ff', 'center', 800);
  text(ctx, 'WASD / ARROWS / MOUSE', FIELD.width / 2 - 250, 504, 15, PALETTE.text, 'center', 700);
  text(ctx, 'FIRE', FIELD.width / 2, 478, 13, '#ff4fd8', 'center', 800);
  text(ctx, 'SPACE / HOLD CLICK', FIELD.width / 2, 504, 15, PALETTE.text, 'center', 700);
  text(ctx, 'PAUSE', FIELD.width / 2 + 250, 478, 13, '#ffd166', 'center', 800);
  text(ctx, 'P  ·  M SOUND', FIELD.width / 2 + 250, 504, 15, PALETTE.text, 'center', 700);

  if (game.best > 0) {
    text(ctx, `BEST SCORE  ${game.best.toLocaleString('en-US')}`, FIELD.width / 2, 570, 16, PALETTE.muted, 'center', 800);
  }
  const blink = 0.55 + 0.45 * Math.sin(game.time * 4);
  text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 612, 20, '#fff', 'center', 800, blink);
  text(ctx, '3 SHIPS  ·  EVERY 5TH WAVE A VOID CARRIER  ·  NO NETWORK, PLAYS OFFLINE', FIELD.width / 2, 668, 12, PALETTE.muted, 'center', 700);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  glow(ctx, '#ff4d5e', 30);
  text(ctx, 'GAME OVER', FIELD.width / 2, 168, 72, '#ff4d5e', 'center', 900);
  noGlow(ctx);
  text(ctx, game.overReason, FIELD.width / 2, 226, 17, PALETTE.text, 'center', 700);

  ctx.fillStyle = PALETTE.panel;
  rr(ctx, FIELD.width / 2 - 300, 258, 600, 190, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,77,94,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'FINAL SCORE', FIELD.width / 2, 292, 14, PALETTE.muted, 'center', 800);
  text(ctx, game.score.toLocaleString('en-US'), FIELD.width / 2, 336, 52, '#fff', 'center', 900);
  const isBest = game.score > 0 && game.score >= game.best;
  if (isBest) text(ctx, '★ NEW BEST SCORE ★', FIELD.width / 2, 384, 16, '#ffd166', 'center', 800);
  text(ctx, `WAVE REACHED ${game.wave}    ·    HOSTILES DOWN ${game.kills}    ·    ACCURACY ${game.shotsFired > 0 ? Math.round((100 * game.shotsHit) / game.shotsFired) : 0}%`, FIELD.width / 2, 420, 15, PALETTE.muted, 'center', 700);

  const blink = 0.55 + 0.45 * Math.sin(game.time * 4);
  text(ctx, 'PRESS R OR ENTER TO FLY AGAIN', FIELD.width / 2, 512, 20, '#fff', 'center', 800, blink);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 10, 56, '#fff', 'center', 900);
  text(ctx, 'PRESS P TO RESUME', FIELD.width / 2, FIELD.height / 2 + 44, 17, PALETTE.muted, 'center', 700);
}

/** Draw one frame of the game. */
export function render(ctx, game) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (game.shake > 0.2) {
    const s = game.shake;
    ctx.translate((Math.sin(game.time * 91) * s) / 2, (Math.cos(game.time * 113) * s) / 2);
  }
  drawBackground(ctx, game);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
  } else {
    for (const e of game.enemies) drawEnemy(ctx, e);
    drawPowerups(ctx, game);
    drawBullets(ctx, game);
    drawPlayer(ctx, game);
    drawParticles(ctx, game);
    drawHUD(ctx, game);
    if (game.screen === 'over') drawGameOver(ctx, game);
    else if (game.paused) drawPaused(ctx);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 240, ${game.flash * 0.5})`;
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  }
  ctx.restore();
}
