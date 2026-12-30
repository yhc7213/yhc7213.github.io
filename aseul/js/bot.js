// bot.js — a stand-in player. Used by the difficulty simulator, the tests and the demo on the home screen.
import { N, DIRS, survivable } from './core.js';

const MOVES = Object.keys(DIRS);

// react     : ticks before the bot notices a warning that has just appeared
// period    : ticks between two of its moves
// jitter    : random extra ticks added to `react`
// load      : how much slower it notices things for each other pattern already on screen (0.3 = +30%)
// foresight : chance (per new warning) that it thinks several moves ahead instead of just fleeing
//             to the neighbouring cell that looks safest
// slip      : chance of freezing for a moment when it should move
// err       : chance that a swipe goes in a random direction
// greed     : if > 0, it stays on a warned cell until about this many ticks before the strike (to graze)
export function makeBot(
  { react = 18, period = 10, jitter = 0, load = 0, foresight = 1, slip = 0, err = 0, greed = 0 } = {},
  rng = Math.random,
) {
  const noticeAt = new Map(); // hazard id → tick at which the bot becomes aware of it
  const counted = new Set();
  let lastMove = -999;
  let frozenUntil = 0;
  let smart = true;

  return function decide(g) {
    const known = [];
    const onScreen = new Set();
    for (const h of g.hazards) if (h.left <= h.warn) onScreen.add(h.group);
    const busy = 1 + load * Math.max(0, onScreen.size - 1);
    for (const h of g.hazards) {
      if (h.left > h.warn) continue; // not on screen yet
      let at = noticeAt.get(h.id);
      if (at === undefined) {
        at = g.tick + Math.round(react * busy) + (jitter ? Math.floor(rng() * jitter) : 0);
        noticeAt.set(h.id, at);
      }
      if (g.tick < at) continue;
      known.push(h);
      if (!counted.has(h.id)) {
        counted.add(h.id);
        smart = foresight >= 1 || rng() < foresight;
      }
    }
    if (noticeAt.size > 200) {
      const live = new Set(g.hazards.map((h) => h.id));
      for (const id of noticeAt.keys()) if (!live.has(id)) { noticeAt.delete(id); counted.delete(id); }
    }

    const input = { move: null, tap: false };
    const strikeIn = (cell) => {
      let t = Infinity;
      for (const h of known) if (h.mask & (1 << cell)) t = Math.min(t, h.left);
      return t;
    };
    const soon = strikeIn(g.pos); // ticks until my own cell blows up, as far as I know
    const panic = () => {
      if (soon <= 3 && g.charges > 0 && g.shield === 0 && g.invuln === 0) input.tap = true;
      return input;
    };

    const wait = Math.max(g.moveCd, period - (g.tick - lastMove), frozenUntil - g.tick, 0);
    if (wait > 0) return panic();
    if (soon === Infinity && !smart) return input;

    // Standing still is fine as long as I could still get away by moving next tick.
    const stayOk = survivable(g.pos, known, 2, period);
    if (smart) {
      if (stayOk && soon === Infinity) return input;
      if (stayOk && greed > 0 && soon > greed && survivable(g.pos, known, soon - greed + 1, period)) return input;
    }

    if (slip && rng() < slip) {
      frozenUntil = g.tick + 6 + Math.floor(rng() * 12);
      return panic();
    }

    const px = g.pos % N;
    const py = (g.pos / N) | 0;
    const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    let best = null;
    let bestScore = -Infinity;
    for (const m of MOVES) {
      const x = px + DIRS[m][0];
      const y = py + DIRS[m][1];
      if (!inside(x, y)) continue;
      const to = y * N + x;
      const next = Math.min(999, strikeIn(to));
      let score = next * 4 - (Math.abs(x - 2) + Math.abs(y - 2));
      if (smart) {
        if (survivable(to, known, period + 1, period)) score += 10000;
      } else {
        // just fleeing: like a cell that has quiet cells next to it
        for (const k of MOVES) {
          const ax = x + DIRS[k][0];
          const ay = y + DIRS[k][1];
          if (inside(ax, ay) && strikeIn(ay * N + ax) === Infinity) score += 3;
        }
      }
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (smart && bestScore < 10000) {
      if (stayOk) return input; // no good move yet, but no need to move yet either
      panic();                  // nothing works: take the least bad move and shield if there is one
    }
    if (best) {
      input.move = err && rng() < err ? MOVES[Math.floor(rng() * 4)] : best;
      lastMove = g.tick;
    }
    return input;
  };
}

// Three kinds of player for the simulator. 60 ticks = 1 second.
export const BOTS = {
  slow: { react: 26, period: 16, jitter: 10, load: 0.5, foresight: 0.3, slip: 0.1, err: 0.08, greed: 0 },
  normal: { react: 19, period: 11, jitter: 8, load: 0.3, foresight: 0.7, slip: 0.05, err: 0.04, greed: 0 },
  fast: { react: 15, period: 9, jitter: 6, load: 0.2, foresight: 0.9, slip: 0.03, err: 0.02, greed: 10 },
};
