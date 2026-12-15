// Tiny synthesized sounds (Web Audio, no assets, no network). Every cue goes
// through a master gain (~0.8) and a gentle WaveShaper soft clipper, and each
// cue is throttled so rapid clicking cannot stack into a loud burst.

let ctx = null;
let master = null;
let muted = false;
const lastPlayed = {};

function softClipCurve() {
  const n = 256;
  const curve = new Float32Array(n);
  const drive = 2;
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x) / norm;
  }
  return curve;
}

export function ensureAudio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    const shaper = ctx.createWaveShaper();
    shaper.curve = softClipCurve();
    shaper.oversample = "2x";
    master.connect(shaper).connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(m) {
  muted = Boolean(m);
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.02);
}

export function isMuted() {
  return muted;
}

function throttled(key, ms) {
  const now = performance.now();
  if (lastPlayed[key] && now - lastPlayed[key] < ms) return true;
  lastPlayed[key] = now;
  return false;
}

function tone(freq, dur, type = "sine", vol = 0.15, delay = 0, slideTo = null) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function bell(freq, dur, vol, delay = 0) {
  tone(freq, dur, "sine", vol, delay);
  tone(freq * 2, dur * 0.6, "sine", vol * 0.3, delay);
}

export function playClick() {
  if (throttled("click", 70)) return;
  tone(760, 0.06, "triangle", 0.09, 0, 540);
}

export function playFind() {
  if (throttled("find", 90)) return;
  bell(1046, 0.18, 0.14, 0);
  bell(1318, 0.18, 0.13, 0.06);
  bell(1568, 0.26, 0.12, 0.12);
}

export function playWrong() {
  if (throttled("wrong", 140)) return;
  tone(165, 0.18, "sawtooth", 0.08, 0, 95);
  tone(110, 0.16, "square", 0.06, 0.07, 82);
}

export function playHint() {
  if (throttled("hint", 150)) return;
  tone(880, 0.12, "sine", 0.11, 0);
  tone(880, 0.12, "sine", 0.08, 0.14);
  tone(1174, 0.2, "sine", 0.09, 0.28);
}

export function playClear() {
  if (throttled("clear", 300)) return;
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.14, i * 0.08));
  [523, 659, 784].forEach((f) => tone(f, 0.32, "triangle", 0.06, 0.32));
}

export function playWin() {
  if (throttled("win", 400)) return;
  [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.24, "triangle", 0.14, i * 0.09));
  [523, 659, 784, 1046].forEach((f) => tone(f, 0.55, "triangle", 0.07, 0.55));
  bell(2093, 0.4, 0.05, 0.55);
}

export function playLose() {
  if (throttled("lose", 400)) return;
  tone(440, 0.2, "triangle", 0.12, 0, 415);
  tone(349, 0.2, "triangle", 0.12, 0.14, 330);
  tone(293, 0.24, "triangle", 0.12, 0.28, 262);
  tone(220, 0.45, "triangle", 0.12, 0.44, 185);
}

export function playTick(urgent) {
  if (throttled("tick", 120)) return;
  tone(urgent ? 1650 : 1250, 0.04, "sine", 0.06);
}
