// core.js — 간발 rules. Pure logic, no DOM, so it runs in the browser, in Node tests and in the simulator.
// Time is counted in ticks (60 per second). The same seed and the same inputs always give the same game.

export const N = 5;
export const CELLS = N * N;
export const CENTER = 12;
export const TPS = 60;
export const FULL = (1 << CELLS) - 1;

export const RULES = {
  lives: 3,
  invuln: 90,                 // ticks of safety after a hit
  shield: 72,                 // ticks one shield lasts
  maxCharges: 2,
  startCharges: 1,
  moveCooldown: 5,            // ticks between two moves
  grazeTicks: [24, 15, 8],    // left the cell this many ticks before it blew up, or fewer → tier 1, 2, 3
  grazeScore: [0, 30, 70, 150],
  grazeGauge: [0, 12, 22, 40],
  gaugeMax: 100,
  comboCap: 20,               // the combo multiplier stops growing here (×3)
  stageTicks: 18 * TPS,
  restTicks: 100,
  clearBonus: 100,
  healUntil: 9,               // clearing a stage gives a life back up to this stage; after it, none
  ticksPerPoint: 6,           // 10 points per second survived
  // The pattern maker only adds a pattern that a player with these reflexes can live through.
  solverReact: 14,
  solverStep: 9,
  // things lying on the board that you pick up by stepping on them
  pickupFirst: 200,           // ticks into a stage before the first one shows up
  pickupEvery: [280, 420],    // ticks between two (picked at random in this range)
  pickupLife: 300,            // ticks one stays on the board
  slowTicks: 300,             // ticks the 'slow' pickup lasts: warnings fill at half speed
  reviveInvuln: 150,
  // 조각 (shards) are what a run pays out; the shop in meta.js spends them
  shardPickup: 5,
  shardClosest: 1,            // per tier-3 graze
  shardClear: 4,              // per stage cleared, plus the stage number
  shardPerfect: 3,            // extra for a stage cleared without a hit
  // 간발 패링: tapping Shield right before a strike triggers a counter-shockwave
  parryTicks: 10,             // max ticks after shield activation that count as a Parry (~167ms)
  parryScore: 250,
  parryGauge: 45,
  parryShards: 2,
};

// Classic-only risk-reward pacts offered every 3 stages during rest.
export const PACTS = {
  blade: { name: '칼날 걸음', gain: '스침·패링 점수 +35%', risk: '방패 지속 −0.3초' },
  blink: { name: '신속한 발', gain: '이동 쿨다운 5→3틱', risk: '경고 2틱 빨라짐' },
  magnet: { name: '방패 공명', gain: '게이지 충전 +40% · 방패 +1', risk: '피격 무적 −0.3초' },
  greed: { name: '황금 욕심', gain: '조각 +25 · 조각 획득 +50%', risk: '목숨 −1' },
  focus: { name: '집중의 눈', gain: '간발!! 창 +3틱 · 느리게 3초', risk: '1단계 스침 점수 절반' },
  bastion: { name: '불굴의 방벽', gain: '목숨 +1 · 방패 가득 충전', risk: '점수 배수 −10%' },
};
export const PACT_IDS = Object.keys(PACTS);

// What the upgrades and items bought in the shop change. All zero in the fair modes (daily, duel).
export const NO_MODS = Object.freeze({
  shield: 0,        // extra ticks a shield lasts
  maxCharges: 0,    // extra shield charges you can hold
  startCharges: 0,  // extra charges at the start
  gauge: 0,         // extra gauge per graze, as a fraction (0.12 = +12%)
  invuln: 0,        // extra ticks of safety after a hit
  maxLives: 0,      // extra lives (also raises what a stage clear can heal up to)
  bonusLives: 0,    // lives on top of the maximum, for this run only
  revives: 0,       // times the run picks itself up after the last life is gone
  fullCharges: 0,   // 1: start with every charge filled
});

export const PICKUPS = {
  shard: { from: 1, weight: 5 },
  shield: { from: 2, weight: 2 },
  slow: { from: 3, weight: 2 },
  wipe: { from: 4, weight: 1 },
};
export const PICKUP_NAMES = Object.keys(PICKUPS);

export const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const IDLE = Object.freeze({ move: null, tap: false });

// ---------- random ----------

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mix(a, b) {
  let h = (a ^ Math.imul((b + 0x9E3779B9) | 0, 0x85EBCA6B)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21F0AAAD);
  h = Math.imul(h ^ (h >>> 15), 0x735A2D97);
  return (h ^ (h >>> 15)) >>> 0;
}

// ---------- board as a 25-bit mask ----------

export const cellOf = (x, y) => y * N + x;
export const rowMask = (y) => 0b11111 << (y * N);
export const colMask = (x) => 0b0000100001000010000100001 << x;

const NOT_FIRST_COL = FULL & ~colMask(0);
const NOT_LAST_COL = FULL & ~colMask(N - 1);

// Every cell of `m` plus the cells directly above, below, left and right of it.
export function dilate(m) {
  return (m | (m << N) | (m >>> N) | ((m & NOT_LAST_COL) << 1) | ((m & NOT_FIRST_COL) >>> 1)) & FULL;
}

export function maskCells(m) {
  const out = [];
  for (let c = 0; c < CELLS; c++) if (m & (1 << c)) out.push(c);
  return out;
}

function popcount(m) {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
}

// RINGS[0] centre cell, RINGS[1] the 8 cells around it, RINGS[2] the 16 edge cells.
const RINGS = [0, 0, 0];
for (let c = 0; c < CELLS; c++) {
  RINGS[Math.max(Math.abs((c % N) - 2), Math.abs(((c / N) | 0) - 2))] |= 1 << c;
}

// Can a player on `pos` live through every strike in `strikes` ([{ mask, left }]) if the
// first move takes `react` ticks and each move after that takes `stepTicks`?
export function survivable(pos, strikes, react = RULES.solverReact, stepTicks = RULES.solverStep) {
  const list = strikes.slice().sort((a, b) => a.left - b.left);
  let reach = 1 << pos;
  let used = 0;
  for (let i = 0; i < list.length;) {
    const t = list[i].left;
    let hit = 0;
    while (i < list.length && list[i].left === t) hit |= list[i++].mask;
    const can = t < react ? 0 : 1 + Math.floor((t - react) / stepTicks);
    for (; used < can && reach !== FULL; used++) reach = dilate(reach);
    used = can;
    reach &= ~hit;
    if (!reach) return false;
  }
  return true;
}

// ---------- patterns ----------

// Each builder returns strikes [{ mask, delay }]: `mask` blows up `delay` ticks from now.
const PATTERNS = {
  // one to three full rows or columns, usually through the player
  line: {
    from: 1, weight: 3,
    build(g, p, rng) {
      const px = g.pos % N;
      const py = (g.pos / N) | 0;
      let n = 1;
      if (g.stage >= 3 && rng() < 0.45) n++;
      if (g.stage >= 7 && rng() < 0.35) n++;
      let mask = 0;
      for (let i = 0; i < n; i++) {
        const horiz = rng() < 0.5;
        const aimed = i === 0 && rng() < 0.6;
        const idx = aimed ? (horiz ? py : px) : Math.floor(rng() * N);
        mask |= horiz ? rowMask(idx) : colMask(idx);
      }
      return [{ mask, delay: p.warn }];
    },
  },
  // scattered single cells
  cells: {
    from: 2, weight: 3,
    build(g, p, rng) {
      const k = Math.min(13, 5 + g.stage);
      let mask = rng() < 0.75 ? 1 << g.pos : 0;
      for (let guard = 0; popcount(mask) < k && guard < 200; guard++) mask |= 1 << Math.floor(rng() * CELLS);
      return [{ mask, delay: p.warn }];
    },
  },
  // a wall with one hole that crosses the board line by line
  sweep: {
    from: 3, weight: 2,
    build(g, p, rng) {
      const vertical = rng() < 0.5; // true: a column that travels sideways
      const rev = rng() < 0.5;
      const gapT = Math.max(9, Math.round(p.warn * 0.28));
      let gap = Math.floor(rng() * N);
      const out = [];
      for (let i = 0; i < N; i++) {
        const idx = rev ? N - 1 - i : i;
        const line = vertical ? colMask(idx) : rowMask(idx);
        const hole = vertical ? cellOf(idx, gap) : cellOf(gap, idx);
        out.push({ mask: line & ~(1 << hole), delay: p.warn + i * gapT });
        if (g.stage >= 5 && rng() < 0.5) gap = Math.max(0, Math.min(N - 1, gap + (rng() < 0.5 ? -1 : 1)));
      }
      return out;
    },
  },
  // a plus shape centred on the player: one step is not enough
  burst: {
    from: 4, weight: 2,
    build(g, p) {
      const delay = Math.max(RULES.solverReact + RULES.solverStep + 4, Math.round(p.warn * 0.9));
      return [{ mask: dilate(1 << g.pos), delay }];
    },
  },
  // one colour of the checkerboard, then the other
  checker: {
    from: 5, weight: 2,
    build(g, p, rng) {
      let a = 0;
      const par = rng() < 0.5 ? 0 : 1;
      for (let c = 0; c < CELLS; c++) if (c % 2 === par) a |= 1 << c;
      const gapT = Math.max(22, Math.round(p.warn * 0.5));
      return [{ mask: a, delay: p.warn }, { mask: FULL & ~a, delay: p.warn + gapT }];
    },
  },
  // rings closing in on the centre, or opening out from it
  ring: {
    from: 6, weight: 2,
    build(g, p, rng) {
      const order = rng() < 0.5 ? [2, 1, 0] : [0, 1, 2];
      const gapT = Math.max(20, Math.round(p.warn * 0.45));
      return order.map((r, i) => ({ mask: RINGS[r], delay: p.warn + i * gapT }));
    },
  },
  // aimed crosshair (+) on the player, followed by the diagonal X around that same cell
  cross: {
    from: 7, weight: 2,
    build(g, p) {
      const px = g.pos % N;
      const py = (g.pos / N) | 0;
      const plus = rowMask(py) | colMask(px);
      let diag = 0;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-2, -2], [2, -2], [-2, 2], [2, 2]]) {
        const x = px + dx;
        const y = py + dy;
        if (x >= 0 && y >= 0 && x < N && y < N) diag |= 1 << cellOf(x, y);
      }
      const gapT = Math.max(20, Math.round(p.warn * 0.55));
      return diag ? [{ mask: plus, delay: p.warn }, { mask: diag, delay: p.warn + gapT }] : [{ mask: plus, delay: p.warn }];
    },
  },
  // double-strike aftershock: hits a slab around the player, then echoes the exact same cells
  echo: {
    from: 8, weight: 2,
    build(g, p, rng) {
      const px = g.pos % N;
      const py = (g.pos / N) | 0;
      const horiz = rng() < 0.5;
      const idx = horiz ? py : px;
      const adj = idx === 0 ? 1 : idx === N - 1 ? N - 2 : idx + (rng() < 0.5 ? -1 : 1);
      const slab = horiz ? (rowMask(idx) | rowMask(adj)) : (colMask(idx) | colMask(adj));
      const gapT = Math.max(22, Math.round(p.warn * 0.65));
      return [{ mask: slab, delay: p.warn }, { mask: slab, delay: p.warn + gapT }];
    },
  },
};

export const PATTERN_NAMES = Object.keys(PATTERNS);

// The numbers for a stage never change, and the pattern maker asks for them many times a second.
const stageCache = new Map();
export function stageParams(stage) {
  const s = Math.max(1, stage);
  let p = stageCache.get(s);
  if (!p) stageCache.set(s, p = Object.freeze(makeStageParams(s)));
  return p;
}

function makeStageParams(s) {
  return {
    // ticks a warning shows before it blows up: 68 at stage 1, 30 at stage 9, then slowly down to 24
    warn: s <= 9 ? Math.round(68 - 4.75 * (s - 1)) : Math.max(24, 39 - s),
    // ticks between two patterns: 72 at stage 1, 28 at stage 9, then slowly down to 22
    beat: s <= 9 ? Math.floor(72 - 5.5 * (s - 1)) : Math.max(22, 37 - s),
    overlap: Math.min(1, Math.max(0.25, 1 - 0.15 * (s - 3))),
    maxGroups: s < 3 ? 1 : s < 6 ? 2 : s < 11 ? 3 : 4,
    patterns: Object.freeze(PATTERN_NAMES.filter((n) => PATTERNS[n].from <= s)),
    fresh: PATTERN_NAMES.find((n) => PATTERNS[n].from === s) || null,
  };
}

function pickPattern(p, rng, last) {
  let total = 0;
  const w = p.patterns.map((n) => {
    const x = PATTERNS[n].weight * (n === last ? 0.35 : 1);
    total += x;
    return x;
  });
  let x = rng() * total;
  for (let i = 0; i < w.length; i++) {
    x -= w[i];
    if (x < 0) return p.patterns[i];
  }
  return p.patterns[p.patterns.length - 1];
}

function trySpawn(g, ev) {
  const p = stageParams(g.stage);
  const warn = Math.max(18, p.warn - (g.warnCut || 0));
  const effP = warn === p.warn ? p : { ...p, warn };
  // how many patterns are on the board: strikes of one pattern sit next to each other in the list
  let groups = 0;
  let prev = -1;
  for (const h of g.hazards) if (h.group !== prev) { groups++; prev = h.group; }
  if (groups >= p.maxGroups) { g.nextSpawn = g.stageTick + 4; return; }

  const rng = makeRng(mix(mix(g.seed, g.stage), g.beat));
  const showcase = g.beat === 0 && p.fresh;
  g.beat++;
  // Ignore imminent hazards the player is currently standing on (intentional late grazing)
  // so holding position for a Tier-3 graze does not throttle new pattern spawns.
  const pending = [];
  for (const h of g.hazards) {
    if (h.left < RULES.solverReact && (h.mask & (1 << g.pos))) continue;
    pending.push({ mask: h.mask, left: h.left });
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const name = attempt === 0 && showcase ? p.fresh : pickPattern(p, rng, g.lastPattern);
    const strikes = PATTERNS[name].build(g, effP, rng);
    if (!survivable(g.pos, pending.concat(strikes.map((s) => ({ mask: s.mask, left: s.delay }))))) continue;
    const group = g.nextGroup++;
    let first = Infinity;
    let last = 0;
    for (const s of strikes) {
      g.hazards.push({ id: g.nextId++, group, name, mask: s.mask, left: s.delay, warn: Math.min(s.delay, warn) });
      first = Math.min(first, s.delay);
      last = Math.max(last, s.delay);
    }
    g.lastPattern = name;
    g.nextSpawn = g.stageTick + p.beat + Math.round((last - first) * p.overlap);
    ev.push({ t: 'spawn', name, group });
    return;
  }
  g.nextSpawn = g.stageTick + 8; // nothing fair fits right now: try again shortly
}

// ---------- game ----------

export function newGame({ mode = 'classic', seed = 1, dayKey = null, mods = null } = {}) {
  const m = { ...NO_MODS, ...(mods || {}) };
  const startCharges = RULES.startCharges + m.startCharges;
  const maxCharges = Math.max(RULES.maxCharges + m.maxCharges, startCharges);
  const maxLives = RULES.lives + m.maxLives;
  return {
    v: 2,
    mode,
    dayKey,
    seed: seed >>> 0,
    tick: 0,
    pos: CENTER,
    moveCd: 0,
    leftAt: new Array(CELLS).fill(-9999), // tick at which the player last stepped off each cell
    // this run's own numbers: the base rules plus whatever the shop added
    maxLives,
    maxCharges,
    shieldTicks: RULES.shield + m.shield,
    invulnTicks: RULES.invuln + m.invuln,
    gaugeMul: 1 + m.gauge,
    revives: m.revives,
    lives: maxLives + m.bonusLives,
    invuln: 0,
    shield: 0,
    parryAt: -9999,
    parries: 0,
    pacts: [],
    moveCdBase: RULES.moveCooldown,
    scoreMul: 1,
    shardMul: 1,
    grazeBonus: 0,
    graze1Mul: 1,
    warnCut: 0,
    charges: m.fullCharges ? maxCharges : Math.min(maxCharges, startCharges),
    gauge: 0,
    slow: 0,
    pickups: [],
    nextPickup: RULES.pickupFirst,
    pickupN: 0,
    picked: 0,
    shards: 0,
    perfects: 0,
    revived: 0,
    wiped: false,   // set for the rest of a tick when a pickup or a revive empties the board
    score: 0,
    combo: 0,
    bestCombo: 0,
    grazes: [0, 0, 0, 0], // count per tier
    hits: 0,
    blocks: 0,
    moves: 0,
    playTicks: 0,
    stage: 1,
    stageHits: 0,
    phase: 'rest', // rest → play → drain → (next stage) rest
    phaseLeft: RULES.restTicks,
    stageTick: 0,
    nextSpawn: 0,
    beat: 0,
    lastPattern: null,
    hazards: [],
    nextId: 1,
    nextGroup: 1,
    over: false,
  };
}

// Picks an ended run up again where it stopped: one life, an empty board, a moment of safety.
// (The reward for watching an ad, in classic only. Daily and duel runs never use it.)
export function continueRun(g) {
  if (!g.over) return false;
  g.over = false;
  g.lives = 1;
  g.invuln = RULES.reviveInvuln;
  g.shield = 0;
  g.hazards.length = 0;
  return true;
}

function resolveStrike(g, h, ev) {
  ev.push({ t: 'strike', mask: h.mask, name: h.name });
  if (h.mask & (1 << g.pos)) {
    if (g.shield > 0) {
      g.blocks++;
      ev.push({ t: 'block' });
      // 간발 패링: shielding right before impact triggers a counter-shockwave clearing adjacent hazards.
      if (g.tick - g.parryAt <= RULES.parryTicks) {
        g.parryAt = -9999;
        g.parries++;
        g.combo++;
        g.bestCombo = Math.max(g.bestCombo, g.combo);
        const blast = dilate(1 << g.pos);
        let cleared = h.mask;
        for (const o of g.hazards) {
          if (o !== h && !o._parried && (o.mask & blast)) {
            o._parried = true;
            cleared |= o.mask;
          }
        }
        const mult = 1 + Math.min(g.combo - 1, RULES.comboCap) * 0.1;
        const gained = Math.round(RULES.parryScore * mult * (g.scoreMul || 1));
        const shards = Math.max(1, Math.round(RULES.parryShards * (g.shardMul || 1)));
        g.score += gained;
        g.shards += shards;
        ev.push({ t: 'parry', mask: cleared, gained, combo: g.combo, shards });
        g.gauge += Math.round(RULES.parryGauge * g.gaugeMul);
        if (g.gauge >= RULES.gaugeMax) {
          if (g.charges < g.maxCharges) {
            g.charges++;
            g.gauge -= RULES.gaugeMax;
            ev.push({ t: 'charge', charges: g.charges });
          } else {
            g.gauge = RULES.gaugeMax;
          }
        }
      }
    } else if (g.invuln === 0) {
      g.lives--;
      g.hits++;
      g.stageHits++;
      g.combo = 0;
      g.invuln = g.invulnTicks;
      ev.push({ t: 'hit', lives: g.lives });
      if (g.lives <= 0) {
        if (g.revives > 0) {
          // the revive item: back on your feet with one life and an empty board
          g.revives--;
          g.revived++;
          g.lives = 1;
          g.invuln = RULES.reviveInvuln;
          g.wiped = true;
          ev.push({ t: 'revive' });
        } else {
          g.over = true;
          ev.push({ t: 'over' });
        }
      }
    }
    return;
  }
  if (g.shield > 0 || g.invuln > 0) return; // no risk taken, no reward

  let last = -9999;
  let cell = -1;
  for (let c = 0; c < CELLS; c++) {
    if (h.mask & (1 << c) && g.leftAt[c] > last) { last = g.leftAt[c]; cell = c; }
  }
  const ago = g.tick - last;
  const [t1, t2, t3] = RULES.grazeTicks;
  const t3Eff = t3 + (g.grazeBonus || 0);
  const tier = ago <= t3Eff ? 3 : ago <= t2 ? 2 : ago <= t1 ? 1 : 0;
  if (!tier) return;

  g.combo++;
  g.bestCombo = Math.max(g.bestCombo, g.combo);
  g.grazes[tier]++;
  if (tier === 3) g.shards += Math.max(1, Math.round(RULES.shardClosest * (g.shardMul || 1)));
  const mult = 1 + Math.min(g.combo - 1, RULES.comboCap) * 0.1;
  const basePts = tier === 1 ? RULES.grazeScore[1] * (g.graze1Mul || 1) : RULES.grazeScore[tier];
  const gained = Math.round(basePts * mult * (g.scoreMul || 1));
  g.score += gained;
  ev.push({ t: 'graze', tier, gained, combo: g.combo, cell });

  g.gauge += Math.round(RULES.grazeGauge[tier] * g.gaugeMul);
  if (g.gauge >= RULES.gaugeMax) {
    if (g.charges < g.maxCharges) {
      g.charges++;
      g.gauge -= RULES.gaugeMax;
      ev.push({ t: 'charge', charges: g.charges });
    } else {
      g.gauge = RULES.gaugeMax;
    }
  }
}

function spawnPickup(g, ev) {
  const rng = makeRng(mix(mix(g.seed, g.stage), 7000 + g.pickupN));
  g.pickupN++;
  const [lo, hi] = RULES.pickupEvery;
  g.nextPickup = g.stageTick + lo + Math.floor(rng() * (hi - lo));

  const kinds = PICKUP_NAMES.filter((k) => PICKUPS[k].from <= g.stage);
  let total = 0;
  for (const k of kinds) total += PICKUPS[k].weight;
  let x = rng() * total;
  let kind = kinds[0];
  for (const k of kinds) { x -= PICKUPS[k].weight; if (x < 0) { kind = k; break; } }

  // at least two steps away, so it is something to go and get
  const px = g.pos % N;
  const py = (g.pos / N) | 0;
  const free = [];
  for (let c = 0; c < CELLS; c++) {
    if (Math.abs((c % N) - px) + Math.abs(((c / N) | 0) - py) < 2) continue;
    if (g.pickups.some((p) => p.cell === c)) continue;
    free.push(c);
  }
  if (!free.length) return;
  const cell = free[Math.floor(rng() * free.length)];
  g.pickups.push({ id: g.nextId++, kind, cell, left: RULES.pickupLife });
  ev.push({ t: 'drop', kind, cell });
}

function takePickup(g, i, ev) {
  const p = g.pickups[i];
  g.pickups.splice(i, 1);
  g.picked++;
  const e = { t: 'pickup', kind: p.kind, cell: p.cell };
  if (p.kind === 'shard') {
    g.shards += RULES.shardPickup;
    e.shards = RULES.shardPickup;
  } else if (p.kind === 'shield') {
    if (g.charges < g.maxCharges) g.charges++;
    else { g.score += 100; e.gained = 100; } // no room for it: points instead
  } else if (p.kind === 'slow') {
    g.slow = RULES.slowTicks;
  } else if (p.kind === 'wipe') {
    g.wiped = true;
    const n = g.hazards.length;
    const mult = 1 + Math.min(Math.max(0, g.combo - 1), RULES.comboCap) * 0.1;
    e.gained = Math.round(100 * n * mult * (g.scoreMul || 1));
    g.score += e.gained;
    if (n > 0) {
      g.gauge = Math.min(RULES.gaugeMax, g.gauge + Math.round(Math.min(50, n * 15) * g.gaugeMul));
      if (g.gauge >= RULES.gaugeMax && g.charges < g.maxCharges) {
        g.charges++;
        g.gauge -= RULES.gaugeMax;
        ev.push({ t: 'charge', charges: g.charges });
      }
    }
  }
  ev.push(e);
}

// Advances the game by one tick. `input` is { move: 'U'|'D'|'L'|'R'|null, tap: boolean }.
// Returns the list of things that happened, for the screen and the sound to react to.
// A caller that plays many ticks and does not keep the list can pass its own array to be reused.
export function step(g, input = IDLE, ev = []) {
  if (g.over) return ev;

  if (input.tap && g.shield === 0) {
    if (g.charges > 0) {
      g.charges--;
      g.shield = g.shieldTicks;
      g.parryAt = g.tick;
      ev.push({ t: 'shield' });
    } else {
      ev.push({ t: 'empty' });
    }
  }

  if (input.move && g.moveCd === 0) {
    const d = DIRS[input.move];
    const x = (g.pos % N) + d[0];
    const y = ((g.pos / N) | 0) + d[1];
    if (x < 0 || y < 0 || x >= N || y >= N) {
      ev.push({ t: 'bump', dir: input.move });
    } else {
      const from = g.pos;
      g.leftAt[from] = g.tick;
      g.pos = y * N + x;
      g.moveCd = g.moveCdBase || RULES.moveCooldown;
      g.moves++;
      ev.push({ t: 'move', from, to: g.pos, dir: input.move });
      const at = g.pickups.findIndex((p) => p.cell === g.pos);
      if (at >= 0) takePickup(g, at, ev);
    }
  }

  // While 'slow' is on, the warnings and the pattern clock only move every other tick.
  const held = g.slow > 0 && (g.tick & 1) === 1;

  let wipedMask = 0;
  if (!held && !g.wiped) {
    const list = g.hazards;
    const count = list.length;
    let keep = 0;
    for (let i = 0; i < count; i++) {
      const h = list[i];
      if (h._parried) continue;
      if (g.wiped) { wipedMask |= h.mask; continue; } // a revive just cleared the board
      if (--h.left > 0) {
        if (h.left === h.warn) ev.push({ t: 'warn', name: h.name });
        if (keep !== i) list[keep] = h; // most ticks nothing strikes and nothing has to move
        keep++;
      } else if (!g.over) {
        resolveStrike(g, h, ev);
      }
    }
    if (keep !== count) list.length = keep;
    // Strip any earlier hazards that were parried by a later strike in the same tick.
    let clean = 0;
    for (let i = 0; i < list.length; i++) {
      if (!list[i]._parried) {
        if (clean !== i) list[clean] = list[i];
        clean++;
      }
    }
    if (clean !== list.length) list.length = clean;
  }
  if (g.wiped) {
    let mask = wipedMask;
    for (const h of g.hazards) mask |= h.mask;
    g.hazards.length = 0;
    g.wiped = false;
    ev.push({ t: 'wipe', mask });
  }

  if (!g.over) {
    if (g.invuln > 0) g.invuln--;
    if (g.shield > 0) g.shield--;
    if (g.slow > 0) g.slow--;
    const drops = g.pickups;
    for (let i = drops.length - 1; i >= 0; i--) {
      if (--drops[i].left <= 0) drops.splice(i, 1);
    }

    if (g.phase === 'rest') {
      if (--g.phaseLeft <= 0) {
        g.phase = 'play';
        g.stageTick = 0;
        g.nextSpawn = 0;
        g.beat = 0;
      }
    } else {
      if (++g.playTicks % RULES.ticksPerPoint === 0) g.score++;
      if (g.phase === 'play') {
        if (!held) {
          if (g.stageTick >= g.nextSpawn) trySpawn(g, ev);
          if (g.stageTick >= g.nextPickup) spawnPickup(g, ev);
          if (++g.stageTick >= RULES.stageTicks) g.phase = 'drain';
        }
      } else if (g.hazards.length === 0) {
        const perfect = g.stageHits === 0;
        const bonus = RULES.clearBonus * g.stage * (perfect ? 2 : 1);
        const healed = g.lives < g.maxLives && g.stage <= RULES.healUntil;
        const shards = Math.round((RULES.shardClear + g.stage + (perfect ? RULES.shardPerfect : 0)) * (g.shardMul || 1));
        g.score += bonus;
        g.shards += shards;
        if (perfect) g.perfects++;
        if (healed) g.lives++;
        ev.push({ t: 'clear', stage: g.stage, bonus, perfect, healed, shards });
        g.stage++;
        g.stageHits = 0;
        g.nextPickup = RULES.pickupFirst;
        g.pickupN = 0;
        g.phase = 'rest';
        g.phaseLeft = RULES.restTicks;
        ev.push({ t: 'stage', stage: g.stage, fresh: stageParams(g.stage).fresh });
      }
    }
  }

  if (g.moveCd > 0) g.moveCd--;
  g.tick++;
  return ev;
}

// Classic-only risk-reward pacts: two deterministic options offered every 3 cleared stages.
export function offerPacts(g) {
  if (!g || g.mode !== 'classic') return [];
  const pool = PACT_IDS.filter((id) => !g.pacts.includes(id) && (id !== 'greed' || g.lives >= 2));
  if (pool.length <= 2) return pool;
  const rng = makeRng(mix(mix(g.seed, g.stage), 9103));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 2);
}

export function applyPact(g, id) {
  if (!g || g.mode !== 'classic' || !PACTS[id] || g.pacts.includes(id)) return false;
  if (id === 'greed' && g.lives < 2) return false;
  g.pacts.push(id);
  switch (id) {
    case 'blade':
      g.scoreMul = Number(((g.scoreMul || 1) * 1.35).toFixed(3));
      g.shieldTicks = Math.max(36, g.shieldTicks - 18);
      break;
    case 'blink':
      g.moveCdBase = 3;
      g.warnCut = (g.warnCut || 0) + 2;
      break;
    case 'magnet':
      g.gaugeMul = Number((g.gaugeMul + 0.4).toFixed(3));
      g.charges = Math.min(g.maxCharges, g.charges + 1);
      g.invulnTicks = Math.max(48, g.invulnTicks - 18);
      break;
    case 'greed':
      g.lives = Math.max(1, g.lives - 1);
      g.shards += 25;
      g.shardMul = Number(((g.shardMul || 1) * 1.5).toFixed(3));
      break;
    case 'focus':
      g.grazeBonus = (g.grazeBonus || 0) + 3;
      g.graze1Mul = 0.5;
      g.slow = Math.max(g.slow, 180);
      break;
    case 'bastion':
      g.maxLives += 1;
      g.lives += 1;
      g.charges = g.maxCharges;
      g.scoreMul = Number(((g.scoreMul || 1) * 0.9).toFixed(3));
      break;
    default: return false;
  }
  return true;
}

export function summary(g) {
  return {
    score: g.score,
    stage: g.stage,
    seconds: Math.floor(g.playTicks / TPS),
    grazes: g.grazes[1] + g.grazes[2] + g.grazes[3],
    closest: g.grazes[3],
    parries: g.parries || 0,
    bestCombo: g.bestCombo,
    hits: g.hits,
    perfects: g.perfects,
    picked: g.picked,
    shards: g.shards,
    revived: g.revived,
  };
}

export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const dailySeed = (key) => hashString(`aseul:${key}`);
