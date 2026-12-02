// NEON VOID — all sound is synthesized with WebAudio: no audio files, no network.
// The context is created on the first user gesture (start / click), so the game stays
// silent — and error-free — until the player opts in. In screenshot mode it is never
// created at all.

let ctx = null;
let muted = false;
let master = null;

export function initAudio() {
  if (ctx !== null) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  if (master !== null) master.gain.value = muted ? 0 : 0.32;
}

/** A short oscillator blip that slides from `from` Hz to `to` Hz. */
function blip(from, to, duration, type, volume, when = 0) {
  if (ctx === null || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, from), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Filtered noise burst: explosions and hits. */
function noise(duration, volume, cutoff, when = 0) {
  if (ctx === null || muted) return;
  const t0 = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(t0);
}

export function playShoot() {
  blip(920, 260, 0.09, 'square', 0.10);
}

export function playEnemyShoot() {
  blip(300, 140, 0.14, 'sawtooth', 0.05);
}

export function playExplosion(big = false) {
  noise(big ? 0.55 : 0.28, big ? 0.5 : 0.28, big ? 900 : 1600);
  blip(big ? 180 : 220, 40, big ? 0.5 : 0.25, 'sine', 0.35);
}

export function playHurt() {
  noise(0.4, 0.4, 700);
  blip(320, 55, 0.4, 'sawtooth', 0.3);
}

export function playPowerup() {
  blip(523, 523, 0.09, 'sine', 0.22);
  blip(659, 659, 0.09, 'sine', 0.22, 0.08);
  blip(784, 784, 0.14, 'sine', 0.24, 0.16);
}

export function playWaveClear() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((note, i) => blip(note, note, 0.16, 'triangle', 0.22, i * 0.09));
}

export function playGameOver() {
  const notes = [392, 330, 262, 196];
  notes.forEach((note, i) => blip(note, note * 0.94, 0.3, 'triangle', 0.24, i * 0.22));
}

export function playClick() {
  blip(660, 660, 0.06, 'sine', 0.16);
}

export function playComboLost() {
  blip(440, 180, 0.18, 'triangle', 0.12);
}
