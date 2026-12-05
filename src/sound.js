/* ---------------------------------------------------------------------
   SOUND

   Every sound here is built from oscillators and noise at the moment it
   plays. Nothing is downloaded, so there are no audio files in the repo,
   nothing to wait for on a slow connection, and no licensing to worry
   about.

   Browsers refuse to make noise until the player has interacted with the
   page, so the audio context stays shut until the first click.
--------------------------------------------------------------------- */

const MUTE_KEY = "oldworld-muted";

let ctx = null;
let master = null;
let muted = (() => {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
})();

function wake() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.3;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function isMuted() { return muted; }
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch {}
  if (master) master.gain.value = muted ? 0 : 0.3;
}
export function toggleMute() { setMuted(!muted); return muted; }

/* A burst of filtered noise — the basis of drums, hooves and steel. */
function noise(duration, { type = "lowpass", freq = 1000, q = 1, gain = 0.5, attack = 0.005, at = 0 } = {}) {
  const c = wake(); if (!c) return;
  const t0 = c.currentTime + at;
  const frames = Math.max(1, Math.floor(c.sampleRate * duration));
  const buf = c.createBuffer(1, frames, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(f).connect(g).connect(master);
  src.start(t0); src.stop(t0 + duration + 0.02);
}

/* A single pitched note. */
function tone(freq, duration, { type = "sine", gain = 0.3, at = 0, slideTo = null, attack = 0.01 } = {}) {
  const c = wake(); if (!c) return;
  const t0 = c.currentTime + at;
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + duration + 0.02);
}

/* ---- the sounds the campaign makes ---- */

/* A war horn. Opens a round. */
export function horn() {
  const base = 146.83; // D3
  [0, 0.26].forEach((at, i) => {
    tone(base * (i ? 1.5 : 1), i ? 1.5 : 0.42, { type: "sawtooth", gain: 0.16, at, attack: 0.07 });
    tone(base * (i ? 3 : 2), i ? 1.4 : 0.4, { type: "triangle", gain: 0.07, at, attack: 0.09 });
  });
}

/* Hooves. An army sets out. */
export function march() {
  for (let i = 0; i < 6; i++) {
    noise(0.1, { type: "lowpass", freq: 320, gain: 0.3, at: i * 0.11 });
    tone(70, 0.1, { type: "sine", gain: 0.16, at: i * 0.11 });
  }
}

/* Dice on a table, then the result landing. */
export function diceRoll(duration = 1.1) {
  const n = Math.round(duration / 0.06);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    noise(0.04, { type: "bandpass", freq: 2400 + Math.random() * 1800, q: 2,
                  gain: 0.22 * (1 - t * 0.65), at: i * 0.06 });
  }
}

/* The number lands. Good rolls ring up, bad rolls fall away. */
export function rollResult(good) {
  if (good) {
    tone(523.25, 0.16, { type: "triangle", gain: 0.22 });
    tone(783.99, 0.34, { type: "triangle", gain: 0.2, at: 0.11 });
  } else {
    tone(196, 0.3, { type: "sawtooth", gain: 0.16, slideTo: 110 });
    noise(0.3, { type: "lowpass", freq: 420, gain: 0.2 });
  }
}

/* Steel on steel. A battle begins. */
export function clash() {
  for (let i = 0; i < 7; i++) {
    const at = i * 0.055 + Math.random() * 0.02;
    noise(0.14, { type: "bandpass", freq: 2600 + Math.random() * 2600, q: 5, gain: 0.3, at });
    tone(1200 + Math.random() * 900, 0.1, { type: "square", gain: 0.05, at });
  }
  noise(0.5, { type: "lowpass", freq: 200, gain: 0.34 });
}

/* Drums under the fighting. */
export function warDrums(beats = 4) {
  for (let i = 0; i < beats; i++) {
    const at = i * 0.34;
    tone(58, 0.26, { type: "sine", gain: 0.34, at, slideTo: 40 });
    noise(0.1, { type: "lowpass", freq: 260, gain: 0.2, at });
  }
}

/* A fanfare for the winner. */
export function victory() {
  [[392, 0], [523.25, 0.15], [659.25, 0.3], [783.99, 0.46]].forEach(([f, at]) => {
    tone(f, at === 0.46 ? 0.75 : 0.22, { type: "sawtooth", gain: 0.15, at, attack: 0.02 });
    tone(f * 2, at === 0.46 ? 0.7 : 0.2, { type: "triangle", gain: 0.06, at, attack: 0.03 });
  });
}

/* A beaten army falling back. */
export function retreat() {
  tone(330, 0.85, { type: "sawtooth", gain: 0.14, slideTo: 110, attack: 0.04 });
  noise(0.85, { type: "lowpass", freq: 300, gain: 0.14 });
}

/* A province changing hands. */
export function claim() {
  tone(440, 0.1, { type: "triangle", gain: 0.16 });
  tone(659.25, 0.2, { type: "triangle", gain: 0.14, at: 0.08 });
}

/* Orders sealed and handed over. */
export function seal() {
  noise(0.14, { type: "lowpass", freq: 700, gain: 0.3 });
  tone(130, 0.22, { type: "sine", gain: 0.22, slideTo: 90 });
}

export default {
  horn, march, diceRoll, rollResult, clash, warDrums, victory, retreat, claim, seal,
  isMuted, setMuted, toggleMute,
};
