// replay.js — a run written down as its inputs, and played back from them.
// The same seed and the same inputs always give the same game, so a server that is sent the
// inputs can work the score out for itself instead of believing the number it is told.
// Pure logic: the game records with it, the rank server and the tests replay with it.
import { newGame, step, summary, dailySeed, TPS } from './core.js';

// Bump this whenever a change to core.js changes how any game plays out. A log recorded
// under one version cannot be replayed under another, so the server turns those away.
export const RULES_VERSION = 4;

export const MAX_TICKS = 20 * 60 * TPS; // no run is longer than 20 minutes (that would be past stage 60)
export const MAX_LOG = 80000;           // characters

// The log is "<ticks since the last input><what was pressed>" over and over, e.g. "100U12L3T".
// U D L R: a move. T: a tap. u d l r: that move and a tap in the same tick.
const LOG_RE = /^(?:\d{1,6}[UDLRTudlr])*$/;
const STEP_RE = /(\d{1,6})([UDLRTudlr])/g;

export function makeRecorder() {
  const parts = [];
  let last = 0;
  return {
    // Call once per tick, before step(), with what step() is about to be given.
    add(tick, move, tap) {
      if (!move && !tap) return;
      parts.push(`${tick - last}${move ? (tap ? move.toLowerCase() : move) : 'T'}`);
      last = tick;
    },
    get log() { return parts.join(''); },
  };
}

// → [{ tick, move, tap }] in order, or null if the text is not a log.
export function decodeLog(log) {
  if (typeof log !== 'string' || log.length > MAX_LOG || !LOG_RE.test(log)) return null;
  const out = [];
  let tick = 0;
  STEP_RE.lastIndex = 0;
  for (let m = STEP_RE.exec(log); m; m = STEP_RE.exec(log)) {
    const dt = Number(m[1]);
    if (dt === 0 && out.length) return null; // two inputs cannot share a tick
    tick += dt;
    if (tick >= MAX_TICKS) return null;
    const c = m[2];
    const tap = c === 'T' || c !== c.toUpperCase();
    out.push({ tick, move: c === 'T' ? null : c.toUpperCase(), tap });
  }
  return out;
}

// Plays a game on from where it stands, for at most `budget` ticks, using the inputs from its
// current tick onwards. The game object is plain data, so between two calls it can be turned into
// JSON and back: that is how the rank server spreads a long run over several short requests.
//   { ok: false, why }                    not a finished run
//   { ok: true, done: false }             the budget ran out first: call again
//   { ok: true, done: true, score, ... }  the run ended by itself (the last life lost)
export function runReplay(g, inputs, budget = Infinity) {
  const ev = []; // what happened each tick is of no interest here: one list, emptied and reused
  let i = 0;
  while (i < inputs.length && inputs[i].tick < g.tick) i++;
  const end = Math.min(MAX_TICKS, g.tick + budget);
  while (!g.over && g.tick < end) {
    ev.length = 0;
    if (i < inputs.length && inputs[i].tick === g.tick) step(g, inputs[i++], ev);
    else step(g, undefined, ev);
  }
  if (g.over) {
    // every input has to be used: a log that goes on after the end is not this game's log
    return i < inputs.length ? { ok: false, why: 'inputs-after-end' } : { ok: true, done: true, ...summary(g), ticks: g.tick };
  }
  return g.tick >= MAX_TICKS ? { ok: false, why: 'unfinished' } : { ok: true, done: false };
}

// The daily board: everyone plays the seed of the day with no upgrades and no items.
export const newDaily = (day) => newGame({ mode: 'daily', seed: dailySeed(day), dayKey: day });

// A whole daily run in one go (tests, tools).
export function replayDaily(day, log) {
  const inputs = decodeLog(log);
  if (!inputs) return { ok: false, why: 'bad-log' };
  return runReplay(newDaily(day), inputs);
}
