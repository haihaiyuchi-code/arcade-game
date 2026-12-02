// NEON VOID — the screenshot scenes behind ?shot=title|play|boss|end. Each one plays
// the real rules forward from a fresh run, steered by a simple autopilot (chase the
// lowest hostile, dodge the nearest incoming bullet), so the frame is what a real game
// looks like and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { silentSfx, startRun, stepWorld } from './world.js';

const SFX = silentSfx();

/** Steer toward the nearest hostile's x, away from the nearest bullet overhead. */
function autopilot(game, dodge) {
  const p = game.player;
  let ax = 0;
  let ay = 0;

  if (dodge) {
    // Dodge the bullet that will cross the ship's line soonest: project each bullet
    // to the ship's height and move away from where it will arrive.
    let threatX = null;
    let threatT = Infinity;
    for (const b of game.enemyBullets) {
      if (b.vy <= 0) continue;
      const t = (p.y - b.y) / b.vy;
      if (t < 0 || t > 0.9) continue;
      const arriveX = b.x + b.vx * t;
      if (Math.abs(arriveX - p.x) < 62 && t < threatT) {
        threatT = t;
        threatX = arriveX;
      }
    }
    if (threatX !== null) {
      ax = threatX > p.x ? -1 : 1;
    }
    // Do not sit under a hostile about to ram.
    if (ax === 0) {
      for (const e of game.enemies) {
        const dy = p.y - e.y;
        if (dy > 0 && dy < 130 && Math.abs(e.x - p.x) < 40) {
          ax = e.x > p.x ? -1 : 1;
          break;
        }
      }
    }
  }

  if (ax === 0) {
    // Chase the lowest hostile, aiming where it will be when the shot arrives.
    let target = null;
    for (const e of game.enemies) {
      if (target === null || e.y > target.y) target = e;
    }
    if (target !== null) {
      const flight = Math.max(0, (p.y - target.y) / 780);
      const aimX = predictedX(target, flight);
      const dx = aimX - p.x;
      if (dx > 8) ax = 1;
      else if (dx < -8) ax = -1;
    }
  }

  // Hold a firing line near the bottom of the field.
  if (p.y < 580) ay = 1;
  else if (p.y > 640) ay = -1;

  return { ax, ay, fire: true };
}

/** Where an enemy will be `ahead` seconds from now, from its movement pattern. */
function predictedX(e, ahead) {
  if (e.kind === 'weaver') return e.baseX + Math.sin((e.t + ahead) * e.freq) * e.amp;
  if (e.kind === 'drone') return e.baseX + Math.sin((e.t + ahead) * 1.6) * 26;
  if (e.kind === 'gunner' && e.state === 'strafe') return e.baseX + Math.sin((e.t + ahead) * 0.7) * 150;
  if (e.kind === 'dasher' && e.state === 'dash') return e.x + e.vx * ahead;
  if (e.kind === 'carrier') return 640 + Math.sin((e.t + ahead) * 0.55) * 340;
  return e.x;
}

/** A hurried pilot: it fires and chases, but never dodges — it gets caught out, as a
 * rushed player is. */
function carelessPilot(game) {
  const p = game.player;
  let ax = 0;
  let target = null;
  for (const e of game.enemies) {
    if (target === null || e.y > target.y) target = e;
  }
  if (target !== null) {
    const dx = target.x - p.x;
    if (dx > 10) ax = 1;
    else if (dx < -10) ax = -1;
  }
  return { ax, ay: p.y < 620 ? 1 : 0, fire: true };
}

function runSteps(game, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(game, pilot(game), STEP, SFX);
    if (game.screen === 'over') return true;
  }
  return game.screen === 'over';
}

/**
 * Stage the named scene on a fresh game and return the game to draw. The title scene
 * just lets the starfield drift; play and boss simulate real combat; end plays
 * carelessly until the ship is destroyed.
 */
export function stageShot(name, game) {
  if (name === 'title') {
    for (let i = 0; i < 5 / STEP; i += 1) stepWorld(game, { ax: 0, ay: 0, fire: false }, STEP, SFX);
    return game;
  }

  let run = startRun(game, 0);
  if (name === 'boss') {
    // Fight through to wave 5, then hold the frame mid-boss-fight: wait until the
    // Carrier has arrived in the fight zone, then a few seconds of its bullet rings.
    for (let guard = 0; guard < 240 / STEP; guard += 1) {
      if (run.screen === 'over') break;
      const carrier = run.enemies.find((e) => e.kind === 'carrier');
      if (run.wave >= 5 && carrier !== undefined && carrier.y > 80) break;
      stepWorld(run, autopilot(run, true), STEP, SFX);
    }
    runSteps(run, 3.0, (g) => autopilot(g, true));
    return run;
  }

  if (name === 'end') {
    runSteps(run, 300, carelessPilot);
    if (run.screen === 'over') runSteps(run, 0.8, (g) => ({ ax: 0, ay: 0, fire: false }));
    return run;
  }

  // play: a busy mid-fight frame — wave 2 or later, a crowded sky, shots and
  // explosions everywhere, and ideally a combo running.
  let elapsed = 0;
  for (let guard = 0; guard < 120 / STEP; guard += 1) {
    stepWorld(run, autopilot(run, true), STEP, SFX);
    elapsed += STEP;
    if (run.screen === 'over') break;
    if (
      elapsed > 30 &&
      run.wave >= 2 &&
      run.enemies.length >= 7 &&
      run.bullets.length >= 5 &&
      (run.combo.mult > 1 || run.particles.length >= 18) &&
      run.banner === null
    ) {
      break;
    }
  }
  return run;
}
