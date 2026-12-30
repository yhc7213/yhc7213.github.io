// render.js — draws the board, the player and the effects on a canvas.
import { N, CELLS, RULES, DIRS } from './core.js';
import { tr } from './i18n.js';

const TAU = Math.PI * 2;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const MOVE_MS = 85;
const FLASH_MS = 280;
const GRAZE_LABEL = ['', '스침', '아슬!', '간발!!'];
const PICKUP_LABEL = { shield: '방패 +1', slow: '느리게!', wipe: '싹쓸이!' };
const GHOST_MS = { fade: 110, spark: 110, rainbow: 340 };
const FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';

export function readColors(el = document.documentElement) {
  const cs = getComputedStyle(el);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    bg: v('--bg'), cell: v('--cell'), cellHi: v('--cell-hi'), ink: v('--ink'), danger: v('--danger'),
    hot: v('--hot'), mint: v('--mint'), flash: v('--flash'), cool: v('--cool'), line: v('--line'),
  };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
  else ctx.rect(x - w / 2, y - h / 2, w, h);
}

function starPath(ctx, points, outer, inner, turn = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

// The player's piece, centred on (x, y) and squashed to w × h. `eye` is the colour for faces.
export function drawPiece(ctx, id, x, y, w, h, fill, eye) {
  const s = Math.max(w, h);
  const u = s / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / s, h / s);
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const eyes = (dy, gap, r) => {
    ctx.shadowBlur = 0;
    ctx.fillStyle = eye;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * gap, dy, r * 0.8, r, 0, 0, TAU);
      ctx.fill();
    }
  };

  if (id === 'round') {
    ctx.beginPath();
    ctx.arc(0, 0, u * 1.06, 0, TAU);
    ctx.fill();
  } else if (id === 'diamond') {
    ctx.rotate(Math.PI / 4);
    rounded(ctx, 0, 0, s * 0.86, s * 0.86, s * 0.16);
    ctx.fill();
  } else if (id === 'cat') {
    ctx.beginPath();
    ctx.moveTo(-u, -u * 0.3);
    ctx.lineTo(-u * 0.92, -u * 1.22);
    ctx.lineTo(-u * 0.2, -u * 0.72);
    ctx.lineTo(u * 0.2, -u * 0.72);
    ctx.lineTo(u * 0.92, -u * 1.22);
    ctx.lineTo(u, -u * 0.3);
    ctx.closePath();
    ctx.lineWidth = s * 0.1;
    ctx.stroke();
    ctx.fill();
    rounded(ctx, 0, u * 0.14, s, s * 0.86, s * 0.26);
    ctx.fill();
    eyes(u * 0.08, u * 0.42, u * 0.17);
  } else if (id === 'ghost') {
    ctx.beginPath();
    ctx.arc(0, -u * 0.12, u, Math.PI, 0);
    ctx.lineTo(u, u * 0.82);
    const bumps = 3;
    for (let i = 0; i < bumps; i++) {
      const x1 = u - ((i + 0.5) * 2 * u) / bumps;
      const x2 = u - ((i + 1) * 2 * u) / bumps;
      ctx.quadraticCurveTo(x1, u * (i % 2 ? 1.22 : 0.5), x2, u * 0.82);
    }
    ctx.closePath();
    ctx.fill();
    eyes(-u * 0.18, u * 0.38, u * 0.2);
  } else if (id === 'star') {
    starPath(ctx, 5, u * 1.12, u * 0.56);
    ctx.lineWidth = s * 0.14;
    ctx.stroke();
    ctx.fill();
  } else if (id === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-u, u * 0.78);
    ctx.lineTo(-u, -u * 0.62);
    ctx.lineTo(-u * 0.48, -u * 0.02);
    ctx.lineTo(0, -u * 0.95);
    ctx.lineTo(u * 0.48, -u * 0.02);
    ctx.lineTo(u, -u * 0.62);
    ctx.lineTo(u, u * 0.78);
    ctx.closePath();
    ctx.lineWidth = s * 0.14;
    ctx.stroke();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = eye;
    rounded(ctx, 0, u * 0.5, s * 0.72, s * 0.1, s * 0.05);
    ctx.fill();
  } else {
    rounded(ctx, 0, 0, s, s, s * 0.26);
    ctx.fill();
  }
  ctx.restore();
}

// What lies on the board to be picked up, drawn inside a box of side `s`.
function drawPickup(ctx, kind, x, y, s, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'shard') {
    ctx.fillStyle = pal.hot;
    ctx.rotate(Math.PI / 4);
    rounded(ctx, 0, 0, s * 0.62, s * 0.62, s * 0.12);
    ctx.fill();
    ctx.globalAlpha *= 0.45;
    ctx.fillStyle = pal.bg;
    rounded(ctx, s * 0.1, s * 0.1, s * 0.24, s * 0.24, s * 0.05);
    ctx.fill();
  } else if (kind === 'shield') {
    ctx.strokeStyle = pal.mint;
    ctx.lineWidth = s * 0.16;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.36, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = pal.mint;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.13, 0, TAU);
    ctx.fill();
  } else if (kind === 'slow') {
    ctx.strokeStyle = pal.cool;
    ctx.lineWidth = s * 0.13;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.4, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.lineTo(0, 0);
    ctx.lineTo(s * 0.16, s * 0.1);
    ctx.stroke();
  } else {
    ctx.fillStyle = pal.ink;
    ctx.strokeStyle = pal.ink;
    starPath(ctx, 4, s * 0.5, s * 0.15);
    ctx.lineWidth = s * 0.08;
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}

// A small picture of one look for the shop.
export function drawLookPreview(canvas, kind, id, pal) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const size = 44;
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (kind === 'piece') {
    drawPiece(ctx, id, size / 2, size / 2 + (id === 'cat' ? 3 : 0), 25, 25, pal.ink, pal.bg);
    return;
  }
  // trail: three after-images running off to the left, then the piece
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.16 + i * 0.14;
    ctx.fillStyle = id === 'rainbow' ? `hsl(${200 + i * 70} 90% 65%)` : pal.ink;
    if (id !== 'spark') {
      rounded(ctx, 8 + i * 7, size / 2, 15, 15, 4);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (id === 'spark') {
    ctx.fillStyle = pal.hot;
    for (const [dx, dy, r] of [[7, 15, 3], [13, 28, 2.4], [5, 25, 2], [17, 19, 2.6], [11, 21, 1.6]]) {
      rounded(ctx, dx, dy, r * 2, r * 2, r * 0.6);
      ctx.fill();
    }
  }
  drawPiece(ctx, 'square', 31, size / 2, 17, 17, pal.ink, pal.bg);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let css = 0, dpr = 1, pad = 0, gap = 0, cell = 0;
  let pal = {};
  let look = { piece: 'square', trail: 'fade' };

  const flashAt = new Float64Array(CELLS).fill(-1e9);
  const wipeAt = new Float64Array(CELLS).fill(-1e9);
  const me = { from: 12, to: 12, at: -1e9 };
  let sparks = [], texts = [], rings = [], streaks = [], ghosts = [], vfx = [];
  let shakeAt = -1e9, shakeMag = 1, shakeDur = 300, shakeOn = true, hurtAt = -1e9, bump = null, lastNow = 0, hue = 0;

  // Theme-tinted metallic spark sheet for parries and Tier-3 grazes.
  const PARRY_FRAMES = 10;
  let parryImg = null, parryTint = null, parryColor = '';
  if (typeof Image !== 'undefined') {
    parryImg = new Image();
    parryImg.decoding = 'async';
    parryImg.src = 'vfx/parry.webp';
  }
  function getParrySheet(color) {
    if (!parryImg || !parryImg.complete || !parryImg.naturalWidth) return null;
    const key = color || '#ffb43b';
    if (parryTint && parryColor === key) return parryTint;
    const oc = document.createElement('canvas');
    oc.width = parryImg.naturalWidth;
    oc.height = parryImg.naturalHeight;
    const og = oc.getContext('2d');
    og.drawImage(parryImg, 0, 0);
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = key;
    og.fillRect(0, 0, oc.width, oc.height);
    parryTint = oc;
    parryColor = key;
    return oc;
  }

  function setShake(on) { shakeOn = !!on; }

  function readPalette() {
    pal = readColors();
  }

  function setLook(next) {
    look = { ...look, ...next };
  }

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    css = Math.max(120, Math.floor(Math.min(box.width, box.height)));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.width = canvas.style.height = `${css}px`;
    canvas.width = canvas.height = Math.round(css * dpr);
    pad = css * 0.02;
    gap = css * 0.024;
    cell = (css - pad * 2 - gap * (N - 1)) / N;
  }

  const cx = (c) => pad + (c % N) * (cell + gap) + cell / 2;
  const cy = (c) => pad + ((c / N) | 0) * (cell + gap) + cell / 2;
  const box = (x, y, w, h, r) => rounded(ctx, x, y, w, h, r);

  function reset(g) {
    me.from = me.to = g.pos;
    me.at = -1e9;
    flashAt.fill(-1e9);
    wipeAt.fill(-1e9);
    sparks = [];
    texts = [];
    rings = [];
    streaks = [];
    ghosts = [];
    vfx = [];
    shakeAt = hurtAt = -1e9;
    bump = null;
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = speed * (0.4 + Math.random() * 0.8);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 320 + Math.random() * 260, color, size: cell * (0.05 + Math.random() * 0.05) });
    }
  }

  const word = (x, y, text, color, size = 0.24, life = 900) => {
    texts.push({ x, y, age: 0, life, text, color, size: cell * size });
  };

  // Turns what happened in the rules into things to see. `quiet` leaves out the text (home screen demo).
  function onEvents(events, g, now, quiet = false) {
    for (const e of events) {
      if (e.t === 'move') {
        me.from = e.from; me.to = e.to; me.at = now;
        hue = (hue + 47) % 360;
        ghosts.push({ cell: e.from, at: now, hue });
        if (ghosts.length > 6) ghosts.shift();
        if (look.trail === 'spark') burst(cx(e.from), cy(e.from), pal.hot, 4, cell * 0.0028);
      } else if (e.t === 'bump') {
        bump = { at: now, dx: DIRS[e.dir][0], dy: DIRS[e.dir][1] };
      } else if (e.t === 'strike') {
        for (let c = 0; c < CELLS; c++) if (e.mask & (1 << c)) flashAt[c] = now;
      } else if (e.t === 'wipe') {
        for (let c = 0; c < CELLS; c++) if (e.mask & (1 << c)) wipeAt[c] = now;
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 520, r0: cell * 0.4, r1: cell * 3.4, color: pal.ink });
      } else if (e.t === 'graze') {
        const color = e.tier === 3 ? pal.hot : pal.mint;
        burst(cx(e.cell), cy(e.cell), color, 5 + e.tier * 4, cell * 0.004);
        if (e.tier === 3) {
          shakeAt = now; shakeMag = 0.42; shakeDur = 150;
          if (!calm) vfx.push({ x: cx(e.cell), y: cy(e.cell), age: 0, life: 240, size: cell * 1.45, rot: Math.random() * TAU });
        }
        if (e.tier >= 2) streaks.push({ from: e.cell, to: g.pos, age: 0, life: e.tier === 3 ? 340 : 240, color });
        if (!quiet) word(cx(g.pos), cy(g.pos) - cell * 0.55, `${tr(GRAZE_LABEL[e.tier])} +${e.gained}`, color, 0.24 + e.tier * 0.03, 850);
      } else if (e.t === 'parry') {
        shakeAt = now; shakeMag = 0.85; shakeDur = 260;
        for (let c = 0; c < CELLS; c++) if (e.mask & (1 << c)) wipeAt[c] = now;
        vfx.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: calm ? 180 : 360, size: cell * 2.55, rot: Math.random() * TAU });
        burst(cx(g.pos), cy(g.pos), pal.hot, 26, cell * 0.007);
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 480, r0: cell * 0.35, r1: cell * 2.5, color: pal.hot });
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 360, r0: cell * 0.2, r1: cell * 1.7, color: pal.flash });
        if (!quiet) word(cx(g.pos), cy(g.pos) - cell * 0.65, `${tr('간발 패링!!')} +${e.gained}`, pal.hot, 0.32, 1100);
      } else if (e.t === 'hit') {
        shakeAt = hurtAt = now; shakeMag = 1; shakeDur = 300;
        burst(cx(g.pos), cy(g.pos), pal.danger, 18, cell * 0.006);
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 420, r0: cell * 0.3, r1: cell * 1.5, color: pal.danger });
      } else if (e.t === 'revive') {
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 700, r0: cell * 2.6, r1: cell * 0.5, color: pal.mint });
        burst(cx(g.pos), cy(g.pos), pal.mint, 22, cell * 0.006);
        if (!quiet) word(cx(g.pos), cy(g.pos) - cell * 0.6, tr('다시 한 번!'), pal.mint, 0.32, 1200);
      } else if (e.t === 'shield' || e.t === 'block') {
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 380, r0: cell * 0.4, r1: cell * (e.t === 'shield' ? 1.6 : 1.0), color: pal.mint });
      } else if (e.t === 'charge') {
        rings.push({ x: cx(g.pos), y: cy(g.pos), age: 0, life: 500, r0: cell * 1.1, r1: cell * 0.45, color: pal.mint });
        if (!quiet) word(cx(g.pos), cy(g.pos) + cell * 0.75, tr('방패 +1'), pal.mint);
      } else if (e.t === 'drop') {
        rings.push({ x: cx(e.cell), y: cy(e.cell), age: 0, life: 420, r0: cell * 0.7, r1: cell * 0.25, color: pal.line });
      } else if (e.t === 'pickup') {
        const color = e.kind === 'shard' ? pal.hot : e.kind === 'shield' ? pal.mint : e.kind === 'slow' ? pal.cool : pal.ink;
        burst(cx(e.cell), cy(e.cell), color, 10, cell * 0.0045);
        rings.push({ x: cx(e.cell), y: cy(e.cell), age: 0, life: 360, r0: cell * 0.3, r1: cell * 0.9, color });
        if (!quiet) {
          const text = e.kind === 'shard' ? tr(`조각 +${e.shards}`) : e.kind === 'shield' && e.gained ? `+${e.gained}` : tr(PICKUP_LABEL[e.kind]);
          word(cx(e.cell), cy(e.cell) + cell * 0.75, text, color);
        }
      }
    }
  }

  // `alpha` is how far we are into the next tick (0..1), so warnings grow smoothly.
  function draw(g, now, alpha = 0) {
    const dt = Math.min(50, now - lastNow);
    lastNow = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, css, css);

    const shake = now - shakeAt;
    if (!calm && shakeOn && shake < shakeDur) {
      const a = (1 - shake / shakeDur) * css * 0.02 * shakeMag;
      ctx.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a);
    }

    // the soonest warning on each cell (in real ticks to strike), and whether another is queued behind it
    const left = new Float32Array(CELLS).fill(1e9);
    const prog = new Float32Array(CELLS).fill(-1);
    const more = new Uint8Array(CELLS);
    const part = g.slow > 0 ? alpha * 0.5 : alpha;
    const slowHaz = g.slow > 0 ? g.slow * 0.5 : 0;
    for (const h of g.hazards) {
      if (h.left > h.warn) continue;
      const l = Math.max(0, h.left - part);
      const realL = l <= slowHaz ? l * 2 : slowHaz * 2 + (l - slowHaz);
      for (let c = 0; c < CELLS; c++) {
        if (!(h.mask & (1 << c))) continue;
        if (prog[c] >= 0) more[c] = 1;
        if (realL < left[c]) { left[c] = realL; prog[c] = 1 - l / h.warn; }
      }
    }

    const r = cell * 0.2;
    const slowK = g.slow > 0 ? Math.min(1, g.slow / 40) : 0;
    for (let c = 0; c < CELLS; c++) {
      const x = cx(c), y = cy(c);
      ctx.fillStyle = pal.cell;
      box(x, y, cell, cell, r);
      ctx.fill();
      if (slowK > 0) { // time is running slow: the whole board cools down
        ctx.globalAlpha = 0.5 * slowK;
        ctx.strokeStyle = pal.cool;
        ctx.lineWidth = cell * 0.035;
        box(x, y, cell * 0.96, cell * 0.96, r);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const p = prog[c];
      if (p >= 0) {
        // Keep the initial telegraph red even at stage 15+ (warn <= 24), then shift to yellow in the graze window.
        const inGraze = left[c] <= RULES.grazeTicks[0] && p >= 0.35;
        const inClosest = left[c] <= RULES.grazeTicks[2] + (g.grazeBonus || 0);
        ctx.fillStyle = inGraze ? pal.hot : pal.danger;
        ctx.globalAlpha = 0.16 + 0.12 * p;
        box(x, y, cell, cell, r);
        ctx.fill();
        const s = cell * (0.2 + 0.8 * p);
        ctx.globalAlpha = 0.5 + 0.5 * p;
        box(x, y, s, s, r * (s / cell));
        ctx.fill();
        // Make danger readable independently of color.
        ctx.save();
        box(x, y, cell * .94, cell * .94, r);
        ctx.clip();
        ctx.globalAlpha = .42;
        ctx.strokeStyle = pal.flash;
        ctx.lineWidth = cell * .035;
        for (let d = -.75; d <= .76; d += .25) {
          ctx.beginPath();
          ctx.moveTo(x + cell * (d - .5), y + cell * .5);
          ctx.lineTo(x + cell * (d + .5), y - cell * .5);
          ctx.stroke();
        }
        ctx.restore();
        if (inClosest) { // final 8-tick Tier-3 ("간발!!") sweet-spot cue
          const k = Math.max(0, left[c] / RULES.grazeTicks[2]);
          const rim = cell * (0.82 + 0.16 * (1 - k));
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = pal.flash;
          ctx.lineWidth = cell * 0.055;
          box(x, y, rim, rim, r * (rim / cell));
          ctx.stroke();
        }
        if (more[c]) { // a second strike is coming to this cell right after
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = pal.danger;
          ctx.lineWidth = cell * 0.045;
          box(x, y, cell * 0.94, cell * 0.94, r);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      const f = now - flashAt[c];
      if (f < FLASH_MS) {
        const k = 1 - f / FLASH_MS;
        const s = cell * (1 + 0.12 * k);
        ctx.globalAlpha = k * k;
        ctx.fillStyle = pal.flash;
        box(x, y, s, s, r);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const wf = now - wipeAt[c];
      if (wf < 360) { // a cleared warning shrinks away instead of blowing up
        const k = 1 - wf / 360;
        ctx.globalAlpha = 0.5 * k;
        ctx.fillStyle = pal.mint;
        box(x, y, cell * k, cell * k, r * k);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // things to pick up
    for (const p of g.pickups) {
      if (p.left < 90 && Math.floor(p.left / 7) % 2) continue; // about to go: blink
      const age = RULES.pickupLife - p.left;
      const grow = Math.min(1, age / 10);
      const bob = calm ? 0 : Math.sin(now / 260 + p.id) * cell * 0.03;
      const x = cx(p.cell), y = cy(p.cell) + bob;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = pal.cellHi;
      box(x, y, cell * 0.66 * grow, cell * 0.66 * grow, cell * 0.2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawPickup(ctx, p.kind, x, y, cell * 0.46 * grow, pal);
    }

    // rings
    rings = rings.filter((o) => (o.age += dt) < o.life);
    for (const o of rings) {
      const k = o.age / o.life;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = o.color;
      ctx.lineWidth = cell * 0.07 * (1 - k * 0.6);
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r0 + (o.r1 - o.r0) * easeOut(k), 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // player
    const t = Math.min(1, (now - me.at) / MOVE_MS);
    const e = easeOut(t);
    let x = cx(me.from) + (cx(me.to) - cx(me.from)) * e;
    let y = cy(me.from) + (cy(me.to) - cy(me.from)) * e;
    if (bump && now - bump.at < 140) {
      const k = Math.sin(((now - bump.at) / 140) * Math.PI) * cell * 0.14;
      x += bump.dx * k;
      y += bump.dy * k;
    }
    const size = cell * 0.58;
    const stretch = t < 1 ? Math.sin(t * Math.PI) * 0.24 : 0;
    const sideways = (me.from / N | 0) === (me.to / N | 0);
    const w = size * (1 + (sideways ? stretch : -stretch * 0.6));
    const h = size * (1 + (sideways ? -stretch * 0.6 : stretch));

    // after-images where the piece has just been
    const ghostMs = GHOST_MS[look.trail] || GHOST_MS.fade;
    ghosts = ghosts.filter((o) => now - o.at < ghostMs);
    for (const o of ghosts) {
      const k = 1 - (now - o.at) / ghostMs;
      const rainbow = look.trail === 'rainbow';
      ctx.globalAlpha = (rainbow ? 0.5 : 0.24) * k;
      const s = size * (rainbow ? 0.6 + 0.4 * k : 1);
      drawPiece(ctx, look.piece, cx(o.cell), cy(o.cell), s, s, rainbow ? `hsl(${o.hue} 90% 65%)` : pal.ink, pal.bg);
    }
    ctx.globalAlpha = 1;

    if (g.shield > 0) {
      const k = Math.max(0, (g.shield - alpha) / g.shieldTicks);
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = pal.mint;
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.52, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = pal.mint;
      ctx.lineWidth = cell * 0.07;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.52, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      ctx.stroke();
    }

    const hurt = now - hurtAt < 170;
    const fill = hurt ? pal.danger : pal.ink;
    ctx.globalAlpha = g.invuln > 0 && !g.over && !hurt && Math.floor(now / 75) % 2 ? 0.3 : 1;
    ctx.shadowColor = fill;
    ctx.shadowBlur = cell * 0.28 * dpr;
    drawPiece(ctx, look.piece, x, y, w, h, fill, pal.bg);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // directional escape streak arcs on Tier-2/3 grazes
    streaks = streaks.filter((s) => (s.age += dt) < s.life);
    for (const s of streaks) {
      const k = 1 - s.age / s.life;
      ctx.save();
      ctx.globalAlpha = 0.85 * k;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = cell * 0.14 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx(s.from), cy(s.from));
      ctx.lineTo(cx(s.to), cy(s.to));
      ctx.stroke();
      ctx.restore();
    }

    // theme-tinted parry / Tier-3 spark bursts
    vfx = vfx.filter((o) => (o.age += dt) < o.life);
    if (vfx.length) {
      const sheet = getParrySheet(pal.hot);
      if (sheet) {
        const fw = sheet.width / PARRY_FRAMES;
        const fh = sheet.height;
        for (const o of vfx) {
          const k = o.age / o.life;
          const idx = Math.min(PARRY_FRAMES - 1, Math.floor(k * PARRY_FRAMES));
          ctx.save();
          ctx.globalAlpha = k < 0.7 ? 0.92 : 0.92 * (1 - (k - 0.7) / 0.3);
          ctx.translate(o.x, o.y);
          ctx.rotate(o.rot);
          ctx.drawImage(sheet, idx * fw, 0, fw, fh, -o.size / 2, -o.size / 2, o.size, o.size);
          ctx.restore();
        }
      }
    }

    // sparks
    sparks = sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      ctx.globalAlpha = 1 - s.age / s.life;
      ctx.fillStyle = s.color;
      box(s.x, s.y, s.size, s.size, s.size * 0.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floating words
    texts = texts.filter((o) => (o.age += dt) < o.life);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const o of texts) {
      const k = o.age / o.life;
      const pop = k < 0.12 ? 0.7 + (k / 0.12) * 0.3 : 1;
      ctx.font = `800 ${o.size * pop}px ${FONT}`;
      const half = ctx.measureText(o.text).width / 2 + 4;
      const tx = Math.max(half, Math.min(css - half, o.x));
      const ty = Math.max(o.size, Math.min(css - o.size, o.y - cell * 0.45 * easeOut(k)));
      ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = o.size * 0.28;
      ctx.strokeText(o.text, tx, ty);
      ctx.fillStyle = o.color;
      ctx.fillText(o.text, tx, ty);
    }
    ctx.globalAlpha = 1;
  }

  readPalette();
  resize();
  return { resize, draw, onEvents, reset, readPalette, setLook, setShake };
}
