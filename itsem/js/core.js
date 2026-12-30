// core.js — 잇셈 rules. Pure logic, no DOM, so it runs in the browser and in Node tests.

export const COLS = 6;
export const ROWS = 7;

export const NUM = 0;   // ordinary number tile, value 1..MAX_V
export const WILD = 1;  // star tile: counts as 0, doubles the score of its chain
export const STONE = 2; // cannot be linked; breaks when a tile next to it is cleared

export const MAX_V = 6;

// Bumped whenever a change would make an old game play out differently.
// A score is only checked by a server that runs the same rules.
export const RULES_VERSION = 4;
export const KNOT_MIN = 4; // minimum distinct tiles to close a loop ("매듭")

export const RULES = {
  startMoves: 12,
  maxMoves: 20,
  clearsPerLevel: 6,
  levelBonus: 1,
  wildAt: 6,
  minLen: 2,
  maxStones: 5,
  streakLen: 4,   // a chain this long keeps the streak going
  startSwaps: 2,
  maxSwaps: 3,
  itemCap: 3,     // each item can be used this many times in one game
  itemTurns: 3,   // turns added by the turn item
  contMoves: 5,   // turns handed out when a finished game is continued
};

const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]];
const ORTHO = DIRS.slice(0, 4);

// ---------- random ----------

export function makeRng(seed) {
  let s = seed >>> 0;
  const rng = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.state = () => s;
  return rng;
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------- difficulty ----------

// How often each value 1..6 appears: early levels lean small, later levels lean large.
const EASY = [13, 16, 17, 15, 12, 9];
const HARD = [6, 9, 13, 17, 19, 19];

export function levelParams(level) {
  const L = Math.max(1, level);
  const t = Math.min(1, (L - 1) / 12);
  return {
    weights: EASY.map((e, i) => e + (HARD[i] - e) * t),
    stoneChance: L < 3 ? 0 : Math.min(0.1, 0.03 + (L - 3) * 0.012),
    tMin: 10 + Math.min(3, Math.floor((L - 1) / 3)),
    tMax: 14 + Math.min(4, Math.floor((L - 1) / 2)),
  };
}

export function refundFor(len, knot = false) {
  return (knot ? 1 : 0) + (len >= 7 ? 3 : len === 6 ? 2 : len === 5 ? 1 : 0);
}

export function scoreFor(len, hasWild, streak = 0, knot = false) {
  return Math.round(10 * len * len * (hasWild ? 2 : 1) * (knot ? 1.5 : 1) * streakMult(streak));
}

// streak = how many chains of streakLen or more in a row, counting the current one
export function streakMult(streak) {
  return streak <= 1 ? 1 : 1 + 0.5 * Math.min(4, streak - 1);
}

// ---------- missions ----------
// Three are always active. Finishing one pays turns and a new one takes its slot.
// tier rises by one for every three missions handed out, and goals grow with it.
const MISSION_DEFS = {
  long5: { goal: (t) => Math.min(7, 4 + t), reward: 1 },
  long6: { goal: (t) => Math.min(4, 2 + Math.floor(t / 2)), reward: 1 },
  long7: { goal: () => 1, reward: 2, minTier: 1 },
  tiles: { goal: (t) => 40 + 15 * Math.min(4, t), reward: 1 },
  six: { goal: (t) => 5 + Math.min(5, t), reward: 1 },
  stone: { goal: (t) => 3 + Math.min(3, t), reward: 1, minLevel: 3 },
  star: { goal: () => 1, reward: 2, minTier: 1 },
  streak: { goal: (t) => 5 + Math.min(3, t), reward: 2 },
  score: { goal: (t) => 2500 + 1500 * Math.min(6, t), reward: 1 },
};
export const MISSION_TYPES = Object.keys(MISSION_DEFS);

function newMission(state, rng, exclude) {
  const tier = Math.floor(state.missionSeq / 3);
  const pool = MISSION_TYPES.filter((type) => {
    const d = MISSION_DEFS[type];
    return !exclude.includes(type) && tier >= (d.minTier || 0) && state.level >= (d.minLevel || 0);
  });
  const type = pool[Math.floor(rng() * pool.length)];
  const d = MISSION_DEFS[type];
  state.missionSeq += 1;
  return { type, goal: d.goal(tier), prog: 0, reward: d.reward };
}

// ---------- stages ----------
// A stage is a short game with its own goals and a fixed number of turns.
// Stage n is the same for everyone: what it asks for comes from a seed made of its number.

// goal types and the block of five stages (tier) in which each first shows up
const STAGE_GOALS = [['score', 0], ['tiles', 0], ['long5', 1], ['six', 1], ['streak', 2], ['stone', 3], ['long6', 4], ['star', 5]];

// What a 12-turn stage asks for, as [easy, hard] amounts: `lo` at level 1, `hi` at level 12.
// Measured with tools/stages.mjs (turns handed back for long chains are part of it):
// easy is what a player who takes the first chain they see reaches about 85% of the time,
// hard is what a player who compares a few chains reaches about 40% of the time.
const STAGE_AMOUNT = {
  score: { lo: [3000, 14000], hi: [3300, 11000], step: 100 },
  tiles: { lo: [55, 125], hi: [55, 103], step: 1 },
  long5: { lo: [3, 12], hi: [3, 9], step: 1 },
  long6: { lo: [1, 4], hi: [1, 3], step: 1 },
  six: { lo: [3, 12], hi: [9, 20], step: 1 },
  stone: { lo: [5, 9], hi: [7, 17], step: 1 },
  streak: { lo: [3, 12], hi: [4, 12], step: 1 },
  star: { lo: [1, 4], hi: [1, 3], step: 1 },
};

// the first four stages are a warm-up: a fraction of the easy amount
const STAGE_INTRO = [0.5, 0.65, 0.8, 0.9];

export const STAGE_STARS = [4, 9]; // turns left for two and for three stars

// 0 at the first stage, rising toward 1 and never quite stopping
export function stagePressure(n) {
  const t = Math.max(0, n - 1);
  const ease = Math.min(1, 0.5 + t / 20); // the first ten stages climb a little more gently
  return Math.min(1, ease * 0.9 * (1 - Math.exp(-t / 28)) + t / 2000);
}

export function stageConfig(n) {
  const num = Math.max(1, Math.floor(n) || 1);
  const t = num - 1;
  const tier = Math.floor(t / 5);
  const level = Math.min(12, 1 + tier);
  const finale = num % 5 === 0; // every fifth stage asks for two things at once
  let types;
  if (num <= 4) types = [['score'], ['tiles'], ['score'], ['tiles']][num - 1];
  else {
    // each block of five shuffles the goals it may use, so a block never asks for the same thing twice in a row
    const rng = makeRng(hashString(`itsem:stages:${tier}`));
    const pool = STAGE_GOALS.filter(([, at]) => tier >= at).map(([type]) => type);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const k = t % 5;
    types = finale ? [pool[4 % pool.length], pool[5 % pool.length]] : [pool[k % pool.length]];
  }
  const turns = finale ? 14 : 12;
  const p = Math.max(0, stagePressure(num) - (types.length > 1 ? 0.18 : 0));
  const lv = (level - 1) / 11;
  const goals = types.map((type) => {
    const a = STAGE_AMOUNT[type];
    const easy = a.lo[0] + (a.hi[0] - a.lo[0]) * lv;
    const hard = a.lo[1] + (a.hi[1] - a.lo[1]) * lv;
    const raw = (easy + (hard - easy) * p) * (turns / 12) * (STAGE_INTRO[num - 1] || 1);
    return { type, goal: Math.max(a.step, Math.round(raw / a.step) * a.step) };
  });
  const stone = goals.find((g) => g.type === 'stone');
  return { n: num, level, turns, goals, stones: stone ? Math.min(RULES.maxStones, stone.goal) : 0 };
}

export function stageStars(movesLeft) {
  return movesLeft >= STAGE_STARS[1] ? 3 : movesLeft >= STAGE_STARS[0] ? 2 : 1;
}

// A stage is won the moment every goal is met.
function checkStage(state) {
  if (state.mode !== 'stage' || state.won || !state.missions.every((m) => m.done)) return false;
  state.won = true;
  state.over = true;
  state.stars = stageStars(state.moves);
  return true;
}

// ---------- helpers ----------

export const linkable = (t) => !!t && t.k !== STONE;

export function adjacent(a, b) {
  const dr = Math.abs(a[0] - b[0]);
  const dc = Math.abs(a[1] - b[1]);
  return dr <= 1 && dc <= 1 && dr + dc > 0;
}

export function isKnotPath(path) {
  return Array.isArray(path) && path.length >= KNOT_MIN + 1
    && path[0][0] === path[path.length - 1][0] && path[0][1] === path[path.length - 1][1];
}

export function distinctPath(path) {
  return isKnotPath(path) ? path.slice(0, -1) : path;
}

// Finds board cells strictly enclosed inside a closed loop using a padded 4-way outside flood fill.
export function enclosedCells(cells) {
  const H = ROWS + 2;
  const W = COLS + 2;
  const grid = new Uint8Array(H * W); // 1 = loop wall, 2 = outside air
  for (const [r, c] of cells) grid[(r + 1) * W + (c + 1)] = 1;
  const q = [0];
  grid[0] = 2;
  for (let head = 0; head < q.length; head++) {
    const idx = q[head];
    const r = Math.floor(idx / W);
    const c = idx % W;
    for (const [dr, dc] of ORTHO) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= H || nc >= W) continue;
      const ni = nr * W + nc;
      if (grid[ni] === 0) { grid[ni] = 2; q.push(ni); }
    }
  }
  const inside = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[(r + 1) * W + (c + 1)] === 0) inside.push([r, c]);
    }
  }
  return inside;
}

export function pathSum(board, path) {
  let s = 0;
  for (const [r, c] of distinctPath(path)) s += board[r][c].v;
  return s;
}

function countStones(board) {
  let n = 0;
  for (const row of board) for (const t of row) if (t && t.k === STONE) n++;
  return n;
}

function randomTile(state, rng, allowStone) {
  const p = levelParams(state.level);
  const needStone = state.mode === 'stage' && state.missions.some((m) => !m.done && m.type === 'stone');
  const chance = needStone ? Math.max(p.stoneChance, 0.14) : p.stoneChance;
  if (allowStone && chance > 0 && rng() < chance && countStones(state.board) < RULES.maxStones) {
    return { id: state.nextId++, v: 0, k: STONE };
  }
  let total = 0;
  for (const w of p.weights) total += w;
  let x = rng() * total;
  let v = MAX_V;
  for (let i = 0; i < MAX_V; i++) {
    x -= p.weights[i];
    if (x < 0) { v = i + 1; break; }
  }
  return { id: state.nextId++, v, k: NUM };
}

function pickTarget(state, rng, avoid) {
  const p = levelParams(state.level);
  const span = p.tMax - p.tMin + 1;
  let t = p.tMin + Math.floor(rng() * span);
  if (t === avoid) t = p.tMin + ((t - p.tMin + 1 + Math.floor(rng() * (span - 1))) % span);
  return t;
}

// ---------- path search ----------

// mode 'first'  : stop at the first chain that sums to target
// mode 'longest': keep the longest chain seen within nodeCap
// mode 'collect': gather up to `limit` chains
export function searchPaths(board, target, { mode = 'first', nodeCap = 40000, limit = 12, rng = null } = {}) {
  const used = new Uint8Array(ROWS * COLS);
  const path = [];
  const found = [];
  let best = null;
  let nodes = 0;
  let stop = false;

  const starts = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (linkable(board[r][c])) starts.push([r, c]);
  if (rng) {
    for (let i = starts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [starts[i], starts[j]] = [starts[j], starts[i]];
    }
  }

  // Spread the node budget evenly over start cells so one dense corner cannot starve the rest of the board.
  const perStart = mode === 'longest'
    ? Math.max(200, Math.ceil(nodeCap / Math.max(1, starts.length)))
    : mode === 'first'
      ? Math.max(1000, Math.ceil(nodeCap / Math.max(1, starts.length)))
      : nodeCap;
  let capHit = false;

  function dfs(r, c, sum) {
    if (++nodes > perStart) {
      if (mode === 'longest' || mode === 'first') capHit = true; else stop = true;
      return;
    }
    if (sum === target && path.length >= RULES.minLen) {
      if (mode === 'first') { best = path.map((p) => p.slice()); stop = true; return; }
      if (mode === 'longest') {
        if (!best || path.length > best.length) best = path.map((p) => p.slice());
      } else {
        found.push(path.map((p) => p.slice()));
        if (found.length >= limit) { stop = true; return; }
      }
    }
    for (let d = 0; d < 8; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
      const idx = nr * COLS + nc;
      if (used[idx]) continue;
      const t = board[nr][nc];
      if (!linkable(t)) continue;
      const ns = sum + t.v;
      if (ns > target) continue;
      used[idx] = 1;
      path.push([nr, nc]);
      dfs(nr, nc, ns);
      path.pop();
      used[idx] = 0;
      if (stop || capHit) return;
    }
  }

  for (const [r, c] of starts) {
    const t = board[r][c];
    if (t.v > target) continue;
    if (mode === 'longest' || mode === 'first') { nodes = 0; capHit = false; }
    used[r * COLS + c] = 1;
    path.push([r, c]);
    dfs(r, c, t.v);
    path.pop();
    used[r * COLS + c] = 0;
    if (stop) break;
  }

  if (mode === 'collect') return found;
  return best;
}

export const findPath = (board, target) => searchPaths(board, target, { mode: 'first' });

// ---------- move record ----------
// Each thing the player does is one short string: a chain is 'p' and a letter per tile,
// 'w' swaps the target, 'h' and a letter is the hammer, 's' 't' 'r' the other items, 'c' a continue.
// The rules are deterministic, so the same record played from the same seed gives the same game.

const CELLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnop'; // one letter per cell, row by row
export const MAX_LOG = 3000;

function note(state, op) {
  if (Array.isArray(state.log)) state.log.push(op);
}

function cellOf(ch) {
  const i = CELLS.indexOf(ch);
  return i < 0 ? null : [Math.floor(i / COLS), i % COLS];
}

// ---------- game ----------

function shuffleBoard(board, rng) {
  const flat = [];
  for (const row of board) for (const t of row) flat.push(t);
  for (let i = flat.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [flat[i], flat[j]] = [flat[j], flat[i]];
  }
  let k = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) board[r][c] = flat[k++];
}

// Guarantees the current target can be made. Returns null when nothing had to change.
function ensureSolvable(state, rng) {
  if (findPath(state.board, state.target)) return null;
  for (let i = 0; i < 12; i++) {
    shuffleBoard(state.board, rng);
    if (findPath(state.board, state.target)) return { shuffled: true, retargeted: false, rebuilt: false };
  }
  const p = levelParams(state.level);
  for (let t = p.tMin; t <= p.tMax; t++) {
    if (findPath(state.board, t)) {
      state.target = t;
      return { shuffled: true, retargeted: true, rebuilt: false };
    }
  }
  for (;;) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) state.board[r][c] = randomTile(state, rng, false);
    if (findPath(state.board, state.target)) return { shuffled: true, retargeted: false, rebuilt: true };
  }
}

// `config` replaces the stage's own definition; the tuning tool and the tests use it.
export function newGame({ mode = 'classic', seed, dayKey = null, stage = 0, config = null }) {
  const cfg = mode === 'stage' ? (config || stageConfig(stage)) : null;
  const state = {
    v: 2,
    mode,
    dayKey,
    seed: seed >>> 0,
    rngState: seed >>> 0,
    board: Array.from({ length: ROWS }, () => new Array(COLS).fill(null)),
    target: 0,
    next: 0,
    moves: RULES.startMoves,
    score: 0,
    level: 1,
    clears: 0,
    knots: 0,
    bestChain: 0,
    streak: 0,
    bestStreak: 0,
    swaps: RULES.startSwaps,
    missions: [],
    missionSeq: 0,
    missionsDone: 0,
    nextId: 1,
    over: false,
    used: { hammer: 0, shuffle: 0, turns: 0, swap: 0, hint: 0 },
    cont: 0,
    log: [], // every move since the start, so the game can be played back and checked
  };
  if (cfg) {
    state.stage = cfg.n;
    state.level = cfg.level;
    state.moves = cfg.turns;
    state.won = false;
    state.stars = 0;
  }
  const rng = makeRng(state.rngState);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) state.board[r][c] = randomTile(state, rng, false);
  if (cfg) {
    for (let placed = 0; placed < cfg.stones;) {
      const r = Math.floor(rng() * ROWS);
      const c = Math.floor(rng() * COLS);
      if (state.board[r][c].k === STONE) continue;
      state.board[r][c] = { id: state.nextId++, v: 0, k: STONE };
      placed += 1;
    }
  }
  state.target = pickTarget(state, rng, 0);
  state.next = pickTarget(state, rng, state.target);
  if (cfg) state.missions = cfg.goals.map((g) => ({ type: g.type, goal: g.goal, prog: 0, reward: 0, done: false }));
  else for (let i = 0; i < 3; i++) state.missions.push(newMission(state, rng, state.missions.map((m) => m.type)));
  ensureSolvable(state, rng);
  state.rngState = rng.state();
  return state;
}

// Brings a game saved by the first version up to date; anything unknown comes back as null.
export function migrate(state) {
  if (!state || typeof state !== 'object') return null;
  // games saved before items existed
  if (!state.used || typeof state.used !== 'object') state.used = { hammer: 0, shuffle: 0, turns: 0 };
  if (typeof state.used.swap !== 'number') state.used.swap = 0;
  if (typeof state.used.hint !== 'number') state.used.hint = 0;
  if (typeof state.cont !== 'number') state.cont = 0;
  // a game that was under way before moves were recorded cannot be played back
  if (!Array.isArray(state.log)) state.log = null;
  if (state.v === 2) return state;
  if (state.v !== 1) return null;
  const rng = makeRng(state.rngState);
  state.v = 2;
  state.streak = 0;
  state.bestStreak = 0;
  state.swaps = RULES.startSwaps;
  state.missions = [];
  state.missionSeq = 0;
  state.missionsDone = 0;
  for (let i = 0; i < 3; i++) state.missions.push(newMission(state, rng, state.missions.map((m) => m.type)));
  state.rngState = rng.state();
  return state;
}

// Spends one swap to trade the current target with the next one.
export function swapTarget(state) {
  if (state.over || state.swaps <= 0) return null;
  const rng = makeRng(state.rngState);
  [state.target, state.next] = [state.next, state.target];
  state.swaps -= 1;
  note(state, 'w');
  const fix = ensureSolvable(state, rng);
  if (fix && fix.retargeted && state.next === state.target) state.next = pickTarget(state, rng, state.target);
  state.rngState = rng.state();
  return { target: state.target, next: state.next, swaps: state.swaps, fix };
}

export function validatePath(state, path) {
  if (!Array.isArray(path) || path.length < RULES.minLen) return false;
  const knot = isKnotPath(path);
  const cells = distinctPath(path);
  if (cells.length < (knot ? KNOT_MIN : RULES.minLen)) return false;
  const seen = new Set();
  for (let i = 0; i < cells.length; i++) {
    const [r, c] = cells[i];
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return false;
    if (!linkable(state.board[r][c])) return false;
    const key = r * COLS + c;
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0 && !adjacent(cells[i - 1], cells[i])) return false;
  }
  if (knot && !adjacent(cells[cells.length - 1], cells[0])) return false;
  return pathSum(state.board, path) === state.target;
}

// Tiles drop into the gaps and new ones fill each column from the top.
function collapse(state, rng) {
  const board = state.board;
  const falls = [];
  const spawns = [];
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const t = board[r][c];
      if (!t) continue;
      if (r !== write) {
        board[write][c] = t;
        board[r][c] = null;
        falls.push({ id: t.id, c, fromR: r, toR: write });
      }
      write--;
    }
    const n = write + 1;
    for (let r = write; r >= 0; r--) {
      const tile = randomTile(state, rng, true);
      board[r][c] = tile;
      spawns.push({ tile, c, fromR: r - n, toR: r });
    }
  }
  return { falls, spawns };
}

// Applies a valid chain and returns everything the screen needs to animate it.
export function applyPath(state, path) {
  if (state.over || !validatePath(state, path)) return null;
  const rng = makeRng(state.rngState);
  const board = state.board;
  const knot = isKnotPath(path);
  const cells = distinctPath(path);
  const len = cells.length;
  note(state, `p${path.map(([r, c]) => CELLS[r * COLS + c]).join('')}`);
  const hasWild = cells.some(([r, c]) => board[r][c].k === WILD);
  state.streak = len >= RULES.streakLen ? state.streak + 1 : 0;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const mult = streakMult(state.streak);
  const gained = scoreFor(len, hasWild, state.streak, knot);
  const refund = refundFor(len, knot);
  const movesBefore = state.moves;

  const removed = [];
  for (const [r, c] of cells) {
    removed.push({ r, c, tile: board[r][c] });
    board[r][c] = null;
  }

  const broken = [];
  const breakAt = (nr, nc) => {
    const t = board[nr][nc];
    if (t && t.k === STONE) {
      broken.push({ r: nr, c: nc, tile: t });
      board[nr][nc] = null;
    }
  };
  for (const [r, c] of cells) {
    for (const [dr, dc] of ORTHO) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
      breakAt(nr, nc);
    }
  }

  // 매듭 (Knot): enclosed stones shatter and large numbers trim down into small-digit fuel.
  const sculpted = [];
  if (knot) {
    state.knots = (state.knots || 0) + 1;
    const inside = enclosedCells(cells);
    if (inside.length) {
      for (const [r, c] of inside) {
        const t = board[r][c];
        if (!t) continue;
        if (t.k === STONE) breakAt(r, c);
        else if (t.k === NUM && t.v >= 4) {
          const from = t.v;
          t.v = Math.max(1, t.v - 2);
          sculpted.push({ r, c, tile: { ...t }, from, to: t.v });
        }
      }
    } else {
      const touched = new Set();
      for (const [r, c] of cells) {
        for (const [dr, dc] of ORTHO) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
          const key = nr * COLS + nc;
          if (touched.has(key)) continue;
          const t = board[nr][nc];
          if (t && t.k === NUM && t.v >= 5) {
            touched.add(key);
            const from = t.v;
            t.v -= 1;
            sculpted.push({ r: nr, c: nc, tile: { ...t }, from, to: t.v });
          }
        }
      }
    }
  }

  let wild = null;
  if (len >= RULES.wildAt || (knot && len >= 5)) {
    const [r, c] = knot ? cells[0] : cells[len - 1];
    const tile = { id: state.nextId++, v: 0, k: WILD };
    board[r][c] = tile;
    wild = { r, c, tile };
  }

  state.score += gained;
  state.clears += 1;
  state.bestChain = Math.max(state.bestChain, len);
  const staged = state.mode === 'stage'; // a stage keeps its level, and its goals are not replaced
  const newLevel = staged ? state.level : 1 + Math.floor(state.clears / RULES.clearsPerLevel);
  const levelUp = newLevel > state.level;
  state.level = newLevel;
  if (levelUp) state.swaps = Math.min(RULES.maxSwaps, state.swaps + 1);

  const { falls, spawns } = collapse(state, rng);

  state.target = state.next;
  state.next = pickTarget(state, rng, state.target);

  // missions: count this move, pay out finished ones, refill their slots
  const sixes = removed.filter((it) => it.tile.k === NUM && it.tile.v === MAX_V).length;
  const stars = removed.filter((it) => it.tile.k === WILD).length;
  const completed = [];
  let reward = 0;
  state.missions.forEach((m, slot) => {
    if (m.done) return;
    if (m.type === 'long5') m.prog += len >= 5 ? 1 : 0;
    else if (m.type === 'long6') m.prog += len >= 6 ? 1 : 0;
    else if (m.type === 'long7') m.prog += len >= 7 ? 1 : 0;
    else if (m.type === 'tiles') m.prog += len;
    else if (m.type === 'six') m.prog += sixes;
    else if (m.type === 'stone') m.prog += broken.length;
    else if (m.type === 'star') m.prog += stars;
    else if (m.type === 'streak') m.prog = len >= RULES.streakLen ? m.prog + 1 : 0;
    else if (m.type === 'score') m.prog += gained;
    if (m.prog >= m.goal) {
      if (staged) { m.done = true; m.prog = m.goal; }
      completed.push({ slot, mission: { ...m, prog: m.goal } });
    }
  });
  for (const c of completed) {
    if (staged) continue;
    reward += c.mission.reward;
    state.missionsDone += 1;
    c.next = newMission(state, rng, state.missions.map((m) => m.type));
    state.missions[c.slot] = c.next;
  }

  const bonus = levelUp ? RULES.levelBonus : 0;
  state.moves = Math.min(RULES.maxMoves, state.moves - 1 + refund + bonus + reward);
  state.over = state.moves <= 0;
  const won = checkStage(state);
  const fix = state.over ? null : ensureSolvable(state, rng);
  if (fix && fix.retargeted && state.next === state.target) state.next = pickTarget(state, rng, state.target);
  state.rngState = rng.state();

  return {
    path, cells, len, knot, hasWild, gained, refund, bonus, reward, movesBefore,
    mult, streak: state.streak, swaps: state.swaps, completed,
    moves: state.moves, score: state.score,
    removed, broken, sculpted, wild, falls, spawns,
    levelUp, level: state.level, target: state.target, next: state.next,
    fix, over: state.over, won, stars: won ? state.stars : 0,
  };
}

// ---------- items ----------
// Items work in stages and in endless games; the daily puzzle and challenges stay a level field.

export const ITEM_KINDS = ['hammer', 'shuffle', 'turns', 'swap'];

export const itemsAllowed = (state) => state.mode === 'classic' || state.mode === 'stage';

export function canUse(state, kind) {
  if (!state || state.over || !itemsAllowed(state) || !ITEM_KINDS.includes(kind)) return false;
  if (state.used[kind] >= RULES.itemCap) return false;
  if (kind === 'turns' && state.moves >= RULES.maxMoves) return false;
  if (kind === 'swap' && state.swaps >= RULES.maxSwaps) return false;
  return true;
}

// true once an item, paid hint or continue has touched this game: its score no longer compares with clean ones
export const usedAny = (state) => state.cont + (state.used.hint || 0) + ITEM_KINDS.reduce((n, k) => n + (state.used[k] || 0), 0) > 0;

// Marks that a paid/ad hint was used so Endless scores and challenges stay clean.
export function markHint(state) {
  if (!state || state.over || !itemsAllowed(state)) return false;
  if (!state.used) state.used = { hammer: 0, shuffle: 0, turns: 0, swap: 0, hint: 0 };
  state.used.hint = (state.used.hint || 0) + 1;
  return true;
}

function afterItem(state, rng) {
  const fix = ensureSolvable(state, rng);
  if (fix && fix.retargeted && state.next === state.target) state.next = pickTarget(state, rng, state.target);
  state.rngState = rng.state();
  return fix;
}

// Breaks one tile of any kind. Costs no turn and leaves the streak alone.
export function useHammer(state, r, c) {
  if (!canUse(state, 'hammer')) return null;
  if (!(r >= 0 && c >= 0 && r < ROWS && c < COLS)) return null;
  const tile = state.board[r][c];
  if (!tile) return null;
  const rng = makeRng(state.rngState);
  state.board[r][c] = null;
  state.used.hammer += 1;
  note(state, `h${CELLS[r * COLS + c]}`);
  const { falls, spawns } = collapse(state, rng);
  // in a stage the broken tile counts toward the goals it fits
  const completed = [];
  if (state.mode === 'stage') {
    state.missions.forEach((m, slot) => {
      if (m.done) return;
      if (m.type === 'tiles') m.prog += 1;
      else if (m.type === 'six' && tile.k === NUM && tile.v === MAX_V) m.prog += 1;
      else if (m.type === 'stone' && tile.k === STONE) m.prog += 1;
      if (m.prog >= m.goal) { m.done = true; m.prog = m.goal; completed.push({ slot, mission: { ...m } }); }
    });
  }
  const won = checkStage(state);
  const fix = won ? null : afterItem(state, rng);
  if (won) state.rngState = rng.state();
  return {
    removed: [{ r, c, tile }], falls, spawns, fix, completed, won, stars: won ? state.stars : 0,
    target: state.target, next: state.next,
  };
}

export function useShuffle(state) {
  if (!canUse(state, 'shuffle')) return null;
  const rng = makeRng(state.rngState);
  shuffleBoard(state.board, rng);
  state.used.shuffle += 1;
  note(state, 's');
  const fix = afterItem(state, rng);
  return { fix, target: state.target, next: state.next };
}

export function useTurns(state) {
  if (!canUse(state, 'turns')) return null;
  const before = state.moves;
  state.moves = Math.min(RULES.maxMoves, state.moves + RULES.itemTurns);
  state.used.turns += 1;
  note(state, 't');
  return { moves: state.moves, gain: state.moves - before };
}

// Hands back one target swap.
export function useSwap(state) {
  if (!canUse(state, 'swap')) return null;
  state.swaps += 1;
  state.used.swap += 1;
  note(state, 'r');
  return { swaps: state.swaps };
}

// One second wind per game, once the turns have run out.
export function canContinue(state) {
  return !!state && state.over && !state.won && itemsAllowed(state) && !state.cont;
}

export function continueGame(state) {
  if (!canContinue(state)) return null;
  const rng = makeRng(state.rngState);
  state.over = false;
  state.cont = 1;
  state.moves = RULES.contMoves;
  note(state, 'c');
  const fix = afterItem(state, rng);
  return { moves: state.moves, fix, target: state.target, next: state.next };
}

export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const dailySeed = (key) => hashString(`itsem:${key}`);

// ---------- playing a record back ----------

const MODES = ['classic', 'daily', 'duel', 'stage'];

// Starts the game again from its seed and applies every recorded move.
// Returns the game as it stands after the last one, or null when any move is not allowed.
export function replay({ mode, seed, dayKey = null, stage = 0 }, log) {
  if (!MODES.includes(mode) || !Array.isArray(log) || log.length > MAX_LOG) return null;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF) return null;
  if (mode === 'stage' && !(Number.isInteger(stage) && stage >= 1)) return null;
  const state = newGame({ mode, seed, dayKey, stage });
  for (const op of log) {
    if (typeof op !== 'string' || op.length < 1 || op.length > 2 + ROWS * COLS) return null;
    let done = null;
    if (op[0] === 'p') {
      const path = [];
      for (let i = 1; i < op.length; i++) {
        const cell = cellOf(op[i]);
        if (!cell) return null;
        path.push(cell);
      }
      done = applyPath(state, path);
    } else if (op[0] === 'h' && op.length === 2) {
      const cell = cellOf(op[1]);
      done = cell && useHammer(state, cell[0], cell[1]);
    } else if (op === 'w') done = swapTarget(state);
    else if (op === 's') done = useShuffle(state);
    else if (op === 't') done = useTurns(state);
    else if (op === 'r') done = useSwap(state);
    else if (op === 'c') done = continueGame(state);
    if (!done) return null;
  }
  return state;
}
