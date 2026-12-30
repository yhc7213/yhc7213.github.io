// audio.js — hybrid Web Audio pentatonic synth + delicate CC0 acoustic SFX.

const PENTATONIC = [0, 2, 4, 7, 9];
const SAMPLE_URLS = {
  pluck: 'sfx/pluck.mp3',
  pop: 'sfx/pop.mp3',
  clear: 'sfx/clear.mp3',
  chime: 'sfx/chime.mp3',
};

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.samples = {};
    this._loading = false;
    this.enabled = true;
    this.haptics = true;
  }

  _loadSamples() {
    if (this._loading || !this.ctx || typeof fetch !== 'function') return;
    this._loading = true;
    const c = this.ctx;
    for (const [k, url] of Object.entries(SAMPLE_URLS)) {
      fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => (ab ? c.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) this.samples[k] = buf; }).catch(() => {});
    }
  }

  _sample(name, { gain = 0.3, rate = 1, when = 0 } = {}) {
    const buf = this.samples[name];
    if (!this.enabled || !this.ctx || !this.master || !buf) return false;
    try {
      const t = this.ctx.currentTime + when;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      if (rate !== 1) src.playbackRate.setValueAtTime(rate, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      src.connect(g).connect(this.master);
      src.start(t);
      return true;
    } catch { return false; }
  }

  // Browsers only allow sound after the first touch, so this is called from pointerdown.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this._loadSamples();
      } catch { this.ctx = null; return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  _noise(dur, { gain = 0.14, freq = 1400, kind = 'bandpass', when = 0 } = {}) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = this.noiseBuf;
    f.type = kind;
    f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * Math.max(0.01, this.noiseBuf.duration - dur - 0.02), dur + 0.02);
  }

  _tone(freq, { dur = 0.22, gain = 0.22, type = 'sine', when = 0, overtone = 0.12 } = {}) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.02);
    if (overtone > 0) {
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(gain * overtone, t + 0.005);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.35);
      g2.connect(this.master);
      const o2 = this.ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 4, t);
      o2.connect(g2);
      o2.start(t);
      o2.stop(t + dur * 0.4);
    }
  }

  _note(step) {
    const semis = PENTATONIC[step % 5] + 12 * Math.floor(step / 5);
    return 293.66 * Math.pow(2, semis / 12);
  }

  // one step up the scale for every tile added to the chain
  tick(n) {
    const f = this._note(Math.min(n, 12));
    this._sample('pluck', { gain: 0.26, rate: Math.max(0.6, Math.min(2.2, f / 392)) });
    this._tone(f, { dur: 0.2, gain: 0.16 });
  }
  back() { this._tone(196, { dur: 0.1, gain: 0.1, overtone: 0 }); }
  exact(n) {
    this._sample('pop', { gain: 0.32, rate: 1.08 });
    this._tone(this._note(Math.min(n, 12)) * 2, { dur: 0.3, gain: 0.13, when: 0.05 });
  }
  knot() {
    this._sample('pop', { gain: 0.36, rate: 0.96 });
    this._sample('clear', { gain: 0.26, rate: 1.1, when: 0.04 });
    [4, 7, 9, 12].forEach((s, i) => this._tone(this._note(s), { dur: 0.34, gain: 0.13, when: i * 0.045 }));
    this._noise(0.07, { gain: 0.09, freq: 2400, kind: 'highpass', when: 0.02 });
  }
  stone() {
    this._noise(0.14, { gain: 0.2, freq: 950, kind: 'bandpass' });
    this._tone(120, { dur: 0.12, gain: 0.14, type: 'triangle', overtone: 0 });
  }
  clear(len) {
    const n = Math.min(len, 7);
    this._sample('clear', { gain: 0.34, rate: 0.96 + Math.min(len, 8) * 0.03 });
    for (let i = 0; i < n; i++) this._tone(this._note(i + 2), { dur: 0.32, gain: 0.14, when: i * 0.045 });
    this._tone(this._note(n + 4), { dur: 0.5, gain: 0.13, when: n * 0.045 });
  }
  bad() { this._tone(130.8, { dur: 0.16, gain: 0.16, type: 'triangle', overtone: 0 }); }
  refund() {
    this._tone(880, { dur: 0.18, gain: 0.12, when: 0.3 });
    this._tone(1174.7, { dur: 0.3, gain: 0.12, when: 0.38 });
  }
  level() {
    this._sample('chime', { gain: 0.34, when: 0.32 });
    [0, 2, 4, 5, 7].forEach((s, i) => this._tone(this._note(s + 3), { dur: 0.4, gain: 0.13, when: 0.35 + i * 0.07 }));
  }
  shuffle() {
    for (let i = 0; i < 5; i++) this._tone(300 + i * 70, { dur: 0.08, gain: 0.07, when: i * 0.04, overtone: 0 });
  }
  over() {
    [7, 5, 3, 0].forEach((s, i) => this._tone(this._note(s), { dur: 0.5, gain: 0.16, when: i * 0.16 }));
  }
  tap() { this._tone(520, { dur: 0.07, gain: 0.08, overtone: 0 }); }
  // a long chain: a bright rising flourish on top of the normal clear
  praise(len) {
    const n = Math.min(len, 8);
    this._sample('chime', { gain: 0.28, rate: 1.12, when: 0.2 });
    for (let i = 0; i < 4; i++) this._tone(this._note(n + i * 2), { dur: 0.36, gain: 0.09, when: 0.22 + i * 0.06 });
  }
  streak(n) {
    const base = this._note(Math.min(n + 4, 12));
    this._tone(base, { dur: 0.16, gain: 0.1, when: 0.12, type: 'triangle' });
    this._tone(base * 1.5, { dur: 0.3, gain: 0.1, when: 0.2, type: 'triangle' });
  }
  mission() {
    this._sample('chime', { gain: 0.32, rate: 1.04, when: 0.42 });
    [5, 7, 9, 10].forEach((s, i) => this._tone(this._note(s), { dur: 0.34, gain: 0.12, when: 0.45 + i * 0.075 }));
  }
  swap() {
    this._tone(392, { dur: 0.12, gain: 0.12 });
    this._tone(587.3, { dur: 0.2, gain: 0.12, when: 0.07 });
  }
  land() {
    this._tone(110, { dur: 0.09, gain: 0.08, type: 'triangle', overtone: 0 });
    this._noise(0.03, { gain: 0.05, freq: 500, kind: 'lowpass' });
  }
  // beads arriving: a quick run of bright ticks
  coin(n = 3) {
    for (let i = 0; i < Math.min(6, n); i++) this._tone(1318.5 * Math.pow(2, (i % 3) / 12), { dur: 0.12, gain: 0.09, when: i * 0.06 });
  }
  buy() {
    this._sample('pop', { gain: 0.24, rate: 1.15 });
    this._tone(659.3, { dur: 0.14, gain: 0.11 });
    this._tone(987.8, { dur: 0.26, gain: 0.11, when: 0.08 });
  }
  hammer() {
    this._tone(98, { dur: 0.16, gain: 0.22, type: 'triangle', overtone: 0 });
    this._tone(1568, { dur: 0.1, gain: 0.07, when: 0.02 });
    this._noise(0.14, { gain: 0.22, freq: 1100, kind: 'bandpass' });
  }
  win() {
    this._sample('chime', { gain: 0.36, rate: 1.06, when: 0.46 });
    [3, 5, 7, 10, 12].forEach((s, i) => this._tone(this._note(s), { dur: 0.4, gain: 0.12, when: 0.5 + i * 0.08 }));
  }

  vibrate(pattern, style = 'light') {
    if (!this.haptics) return;
    if (window.ItsemNative && typeof window.ItsemNative.haptic === 'function') {
      try { window.ItsemNative.haptic(style, pattern); return; } catch { /* fall through */ }
    }
    if (!navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch { /* not allowed here */ }
  }
}
