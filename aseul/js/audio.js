// audio.js — hybrid Web Audio synth + crisp CC0 metallic/impact SFX, plus vibration.

const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]; // five-note scale, climbs with the combo
const SAMPLE_URLS = {
  parry: 'sfx/parry.mp3',
  block: 'sfx/block.mp3',
  dash: 'sfx/dash.mp3',
  hit: 'sfx/hit.mp3',
};

export function createAudio(settings) {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  const samples = {};
  let loadingSamples = false;

  function loadSamples() {
    if (loadingSamples || !ctx || typeof fetch !== 'function') return;
    loadingSamples = true;
    const c = ctx;
    for (const [k, url] of Object.entries(SAMPLE_URLS)) {
      fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => (ab ? c.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) samples[k] = buf; }).catch(() => {});
    }
  }

  // Browsers only allow sound after a touch or a key press, so this is called from those.
  function wake() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.0, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      loadSamples();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  const ready = () => settings.sound && ctx && ctx.state === 'running';

  function sample(name, { gain = 0.5, rate = 1, at = 0 } = {}) {
    const buf = samples[name];
    if (!ready() || !buf) return false;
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

  function tone(freq, dur, { type = 'sine', gain = 0.2, to = 0, at = 0 } = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, { gain = 0.2, freq = 1200, kind = 'lowpass', at = 0 } = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = kind;
    f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    const maxOffset = Math.max(0.01, noiseBuf.duration - (dur + 0.03));
    src.start(t, Math.random() * maxOffset, dur + 0.02);
  }

  const vibe = (pattern) => {
    if (!settings.vibe) return;
    if (typeof window !== 'undefined' && window.AseulNative && typeof window.AseulNative.haptic === 'function') {
      const dur = Array.isArray(pattern) ? Math.max(...pattern) : Number(pattern) || 10;
      const style = dur >= 30 ? 'heavy' : dur >= 14 ? 'medium' : 'light';
      try { window.AseulNative.haptic(style, pattern); return; } catch { /* fallback */ }
    }
    // browsers refuse to vibrate before the first touch, so don't ask until then
    const touched = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (navigator.vibrate && touched) navigator.vibrate(pattern);
  };

  return {
    wake,
    buzz(pattern = 16) { vibe(pattern); },
    quiet(on) { if (master) master.gain.value = on ? 0 : 0.5; }, // while an ad is on screen
    move() {
      sample('dash', { gain: 0.14, rate: 1.18 + Math.random() * 0.12 });
      tone(520, 0.045, { type: 'triangle', gain: 0.065, to: 700 }); vibe(5);
    },
    bump() { tone(140, 0.06, { type: 'square', gain: 0.04 }); vibe([10, 14, 10]); },
    warn() { noise(0.03, { gain: 0.05, freq: 6000, kind: 'highpass' }); },
    pulse(stage, lowLife) {
      const base = Math.min(115, 72 + stage * 2.5);
      tone(base, 0.11, { type: 'sine', gain: lowLife ? 0.09 : 0.05, to: base * 0.72 });
      if (lowLife) tone(base * 1.15, 0.09, { type: 'sine', gain: 0.075, at: 0.11, to: base * 0.8 });
    },
    parry() {
      sample('parry', { gain: 0.66, rate: 1.02 });
      tone(880, 0.14, { type: 'triangle', gain: 0.18, to: 1760 });
      tone(1318.5, 0.24, { type: 'triangle', gain: 0.13, at: 0.03 });
      tone(1760, 0.34, { type: 'sine', gain: 0.11, at: 0.07 });
      noise(0.08, { gain: 0.09, freq: 4200, kind: 'highpass' });
      vibe([16, 24, 34]);
    },
    strike() {
      tone(110, 0.14, { gain: 0.26, to: 46 });
      noise(0.09, { gain: 0.08, freq: 900 });
    },
    graze(tier, combo) {
      const i = (combo - 1) % 10;
      const f = 523.25 * SCALE[i % 5] * (i >= 5 ? 2 : 1);
      sample('dash', { gain: 0.14 + tier * 0.06, rate: 1.0 + tier * 0.15 });
      if (tier === 3) sample('parry', { gain: 0.24, rate: 1.38 });
      tone(f, 0.16, { type: 'triangle', gain: 0.19 });
      tone(f * 2, 0.22, { gain: 0.07 * tier, at: 0.02 });
      if (tier === 3) tone(f * 3, 0.3, { gain: 0.06, at: 0.05 });
      vibe(tier === 3 ? 18 : 8);
    },
    hit() {
      sample('hit', { gain: 0.62 });
      tone(240, 0.32, { type: 'sawtooth', gain: 0.19, to: 52 });
      noise(0.24, { gain: 0.18, freq: 1400 });
      vibe([90, 40, 60]);
    },
    shield() {
      tone(440, 0.25, { gain: 0.14, to: 880 });
      tone(660, 0.3, { type: 'triangle', gain: 0.1, to: 1320, at: 0.04 });
      vibe(14);
    },
    block() {
      sample('block', { gain: 0.5, rate: 1.06 });
      tone(1320, 0.12, { type: 'triangle', gain: 0.11 });
      noise(0.06, { gain: 0.06, freq: 5000, kind: 'highpass' });
      vibe(10);
    },
    charge() {
      tone(784, 0.1, { type: 'triangle', gain: 0.14 });
      tone(1175, 0.2, { type: 'triangle', gain: 0.14, at: 0.08 });
      vibe([12, 20, 16]);
    },
    empty() { tone(180, 0.09, { type: 'square', gain: 0.05, to: 140 }); vibe(12); },
    clear() {
      [523.25, 659.25, 784, 1046.5].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.15, at: i * 0.07 }));
      vibe([14, 24, 14, 24, 28]);
    },
    over() {
      [392, 311.1, 233.1].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.17, at: i * 0.16 }));
      vibe(200);
    },
    record() {
      [659.25, 784, 987.8, 1318.5].forEach((f, i) => tone(f, 0.26, { type: 'triangle', gain: 0.15, at: i * 0.09 }));
    },
    ui() { tone(660, 0.05, { type: 'triangle', gain: 0.08 }); },
    drop() { tone(880, 0.07, { gain: 0.05, to: 1320 }); },
    pickup(kind) {
      if (kind === 'shard') {
        tone(1318.5, 0.07, { type: 'triangle', gain: 0.13 });
        tone(1760, 0.14, { type: 'triangle', gain: 0.11, at: 0.05 });
      } else if (kind === 'slow') {
        tone(660, 0.45, { gain: 0.14, to: 220 });
      } else if (kind === 'wipe') {
        noise(0.35, { gain: 0.16, freq: 2400, kind: 'bandpass' });
        tone(330, 0.3, { type: 'triangle', gain: 0.12, to: 990 });
      } else {
        tone(784, 0.1, { type: 'triangle', gain: 0.14 });
        tone(1175, 0.2, { type: 'triangle', gain: 0.14, at: 0.08 });
      }
      vibe(10);
    },
    revive() {
      [392, 523.25, 659.25, 784, 1046.5].forEach((f, i) => tone(f, 0.24, { type: 'triangle', gain: 0.15, at: i * 0.06 }));
      vibe([30, 30, 60]);
    },
    buy() {
      tone(987.8, 0.08, { type: 'triangle', gain: 0.13 });
      tone(1318.5, 0.08, { type: 'triangle', gain: 0.13, at: 0.07 });
      tone(1975.5, 0.2, { type: 'triangle', gain: 0.1, at: 0.14 });
      vibe(12);
    },
    deny() { tone(160, 0.12, { type: 'square', gain: 0.05, to: 120 }); },
    coins(n) {
      const k = Math.min(6, Math.max(1, n));
      for (let i = 0; i < k; i++) tone(1318.5 * (1 + i * 0.06), 0.07, { type: 'triangle', gain: 0.09, at: i * 0.07 });
    },
  };
}
