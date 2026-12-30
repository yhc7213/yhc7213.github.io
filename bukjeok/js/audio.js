// 북적 — cozy hybrid Web Audio synth + CC0 sample SFX & subtle Peak Time sizzle bed.
const SAMPLE_URLS = {
  bell: 'sfx/bell.mp3',
  coin: 'sfx/coin.mp3',
  chime: 'sfx/chime.mp3',
  sizzleTap: 'sfx/sizzle_tap.mp3',
  sizzleLoop: 'sfx/sizzle_loop.mp3',
};

let ctx = null;
let master = null;
let muted = false;
let hapticOn = true;
let lastCoin = 0;
let lastFanfare = 0;
let tapStreak = 0, tapAt = 0;
const samples = {};
let loadingSamples = false;
let peakWant = false;
let peakBed = null;

function loadSamples() {
  if (loadingSamples || !ctx || typeof fetch !== 'function') return;
  loadingSamples = true;
  const c = ctx;
  for (const [k, url] of Object.entries(SAMPLE_URLS)) {
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => (ab ? c.decodeAudioData(ab) : null))
      .then((buf) => {
        if (!buf) return;
        samples[k] = buf;
        if (k === 'sizzleLoop' && peakWant) syncPeakBed();
      }).catch(() => {});
  }
}

function playSample(name, { gain = 0.28, rate = 1, at = 0 } = {}) {
  const buf = samples[name];
  if (muted || !ctx || !master || !buf) return false;
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
    return false;
  }
  try {
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (rate !== 1) src.playbackRate.setValueAtTime(rate, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    src.connect(g).connect(master);
    src.start(t);
    return true;
  } catch { return false; }
}

function syncPeakBed() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const active = peakWant && !muted && ctx.state === 'running';
  if (active) {
    if (peakBed) {
      peakBed.g.gain.setTargetAtTime(0.085, t, 0.35);
      return;
    }
    const buf = samples.sizzleLoop;
    if (!buf) return;
    try {
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      s.buffer = buf;
      s.loop = true;
      if (buf.duration > 0.4) { s.loopStart = 0.12; s.loopEnd = buf.duration - 0.14; }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.setTargetAtTime(0.085, t, 0.45);
      s.connect(g).connect(master);
      s.start(t, buf.duration > 0.4 ? 0.12 : 0);
      peakBed = { s, g };
    } catch { peakBed = null; }
  } else if (peakBed) {
    const old = peakBed;
    peakBed = null;
    try {
      old.g.gain.setTargetAtTime(0.0001, t, 0.2);
      old.s.stop(t + 1.0);
    } catch { /* already stopped */ }
  }
}

export function setPeakBed(on) {
  const next = !!on;
  if (next === peakWant && (!!peakBed === next || !ctx)) return;
  peakWant = next;
  syncPeakBed();
}

export function hush(hidden) {
  if (!ctx) return;
  try {
    if (hidden) ctx.suspend().catch(() => {});
    else if (!muted) ctx.resume().then(() => syncPeakBed()).catch(() => {});
  } catch { /* nothing to do */ }
}

export function setMuted(on) {
  muted = !!on;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.03);
  syncPeakBed();
}
export const isMuted = () => muted;
export function setHaptic(on) { hapticOn = on; }
export const isHaptic = () => hapticOn;

export function buzz(pattern) {
  if (!hapticOn) return;
  if (typeof window !== 'undefined' && window.BukjeokNative && typeof window.BukjeokNative.haptic === 'function') {
    const dur = Array.isArray(pattern) ? Math.max(...pattern) : Number(pattern) || 12;
    const style = dur >= 28 ? 'heavy' : dur >= 16 ? 'medium' : 'light';
    try { window.BukjeokNative.haptic(style, pattern); return; } catch { /* fallback below */ }
  }
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  try { navigator.vibrate(pattern); } catch { /* vibration blocked */ }
}

// Browsers only allow sound after a tap, so this is called from the first one.
export function unlock() {
  if (muted) return;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      loadSamples();
    } catch { ctx = null; }
  } else if (ctx.state !== 'running') {
    ctx.resume().then(() => syncPeakBed()).catch(() => {});
  }
}

function tone(freq, dur, { type = 'sine', gain = 0.08, at = 0, slide = 0 } = {}) {
  if (muted || !ctx || !master) return;
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
    return;
  }
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function fanfareGate() {
  const now = performance.now();
  if (now - lastFanfare < 280) return false;
  lastFanfare = now;
  return true;
}

export const sfx = {
  coin(big) {
    const now = performance.now();
    if (now - lastCoin < (big ? 60 : 170)) return;
    lastCoin = now;
    playSample('coin', { gain: big ? 0.3 : 0.14, rate: big ? 1.08 : 0.96 + Math.random() * 0.14 });
    tone(big ? 1320 : 990 + Math.random() * 120, 0.09, { type: 'triangle', gain: big ? 0.055 : 0.028 });
    if (big) tone(1760, 0.14, { type: 'triangle', gain: 0.05, at: 0.06 });
  },
  tap() {
    const now = performance.now();
    tapStreak = now - tapAt < 650 ? Math.min(8, tapStreak + 1) : 0;
    tapAt = now;
    playSample('sizzleTap', { gain: 0.14, rate: 0.92 + tapStreak * 0.04 });
    tone(500 + tapStreak * 36, 0.05, { type: 'square', gain: 0.02, slide: 1.45 });
    buzz(8);
  },
  buy() {
    playSample('coin', { gain: 0.22, rate: 1.06 });
    tone(660, 0.07, { type: 'triangle', gain: 0.05 }); tone(880, 0.09, { type: 'triangle', gain: 0.05, at: 0.05 }); buzz(12);
  },
  deny() { tone(180, 0.12, { type: 'sawtooth', gain: 0.03, slide: 0.7 }); buzz([14, 24, 14]); },
  combo() {
    playSample('bell', { gain: 0.22, rate: 1.16 });
    tone(784, 0.08, { type: 'triangle', gain: 0.05 }); tone(1047, 0.12, { type: 'triangle', gain: 0.055, at: 0.06 }); buzz(10);
  },
  deom() {
    playSample('chime', { gain: 0.3, rate: 1.05 });
    [587, 880, 1175].forEach((f, n) => tone(f, 0.12, { type: 'triangle', gain: 0.055, at: n * 0.055 })); buzz([14, 18, 22]);
  },
  peak() {
    playSample('bell', { gain: 0.34, rate: 1.0 });
    playSample('chime', { gain: 0.26, rate: 1.08, at: 0.09 });
    [523, 659, 784, 1047, 1319].forEach((f, n) => tone(f, 0.2, { type: 'triangle', gain: 0.068, at: n * 0.065 })); buzz([22, 26, 28, 26, 40]);
  },
  mile() {
    if (!fanfareGate()) return;
    playSample('chime', { gain: 0.26, rate: 1.02 });
    [523, 659, 784, 1047].forEach((f, n) => tone(f, 0.16, { type: 'triangle', gain: 0.06, at: n * 0.07 })); buzz([18, 24, 28]);
  },
  open() {
    lastFanfare = performance.now();
    playSample('bell', { gain: 0.36, rate: 0.96 });
    [392, 523, 659, 784, 1047].forEach((f, n) => tone(f, 0.22, { type: 'triangle', gain: 0.065, at: n * 0.09 })); buzz([20, 30, 35]);
  },
  goal() {
    if (!fanfareGate()) return;
    playSample('chime', { gain: 0.28, rate: 1.0 });
    tone(784, 0.1, { type: 'triangle', gain: 0.06 }); tone(1175, 0.2, { type: 'triangle', gain: 0.06, at: 0.09 }); buzz([16, 20, 24]);
  },
  bus() {
    playSample('bell', { gain: 0.24, rate: 0.85 });
    tone(330, 0.16, { type: 'square', gain: 0.036 }); tone(330, 0.2, { type: 'square', gain: 0.036, at: 0.2 }); buzz([20, 30, 20]);
  },
  find() {
    if (!fanfareGate()) return;
    playSample('chime', { gain: 0.28, rate: 1.1 });
    [659, 880, 1109, 1319].forEach((f, n) => tone(f, 0.18, { type: 'triangle', gain: 0.06, at: n * 0.08 })); buzz([18, 24, 30]);
  },
  meow() { tone(780, 0.3, { type: 'sine', gain: 0.06, slide: 0.6 }); tone(1170, 0.22, { type: 'triangle', gain: 0.02, slide: 0.66 }); buzz(12); },
  boost() { tone(600, 0.25, { type: 'sawtooth', gain: 0.035, slide: 2 }); buzz([18, 20, 28]); },
  move() {
    lastFanfare = performance.now();
    playSample('bell', { gain: 0.32, rate: 1.04 });
    [262, 330, 392, 523, 659, 784].forEach((f, n) => tone(f, 0.3, { type: 'sine', gain: 0.07, at: n * 0.1 })); buzz([24, 36, 48]);
  },
};
