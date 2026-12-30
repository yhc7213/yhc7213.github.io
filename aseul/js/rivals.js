// rivals.js — the daily board has no server behind it, so the other names on it are bots.
// Each one really plays today's board (same seed, same fair rules) and the score it gets is its score.
import { newGame, step, summary, makeRng, hashString, dailySeed, TPS } from './core.js';
import { makeBot } from './bot.js';
import { tr } from './i18n.js';

export const RIVALS = [
  { name: '느긋이', cfg: { react: 26, period: 16, jitter: 10, load: 0.5, foresight: 0.3, slip: 0.1, err: 0.08, greed: 0 } },
  { name: '차분이', cfg: { react: 22, period: 13, jitter: 9, load: 0.4, foresight: 0.5, slip: 0.07, err: 0.06, greed: 0 } },
  { name: '날쌘이', cfg: { react: 19, period: 11, jitter: 8, load: 0.3, foresight: 0.7, slip: 0.05, err: 0.04, greed: 0 } },
  { name: '번개손', cfg: { react: 16, period: 10, jitter: 6, load: 0.25, foresight: 0.85, slip: 0.04, err: 0.03, greed: 12 } },
  { name: '귀신손', cfg: { react: 15, period: 9, jitter: 6, load: 0.2, foresight: 0.9, slip: 0.03, err: 0.02, greed: 10 } },
];

const CAP = 15 * 60 * TPS;
const cache = new Map();

export function rivalScores(dayKey) {
  let raw = cache.get(dayKey);
  if (!raw) {
    raw = RIVALS.map((r) => {
      const g = newGame({ mode: 'daily', seed: dailySeed(dayKey), dayKey });
      const bot = makeBot(r.cfg, makeRng(hashString(`${r.name}:${dayKey}`)));
      while (!g.over && g.tick < CAP) step(g, bot(g));
      const s = summary(g);
      return { key: r.name, score: s.score, stage: s.stage };
    });
    cache.clear(); // only today's is ever asked for
    cache.set(dayKey, raw);
  }
  return raw.map((r) => ({ name: tr(r.key), score: r.score, stage: r.stage, bot: true }));
}

// The board for one day: the bots, the real players the rank server knows of (`others`) and,
// if they have played, the player. Highest first.
export function dailyBoard(dayKey, me, others = []) {
  const rows = rivalScores(dayKey).concat(others.map((r) => ({ name: r.name, score: r.score, stage: r.stage })));
  if (me && me.score > 0) rows.push({ name: me.name || tr('나'), score: me.score, stage: me.stage || 0, me: true });
  rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
  return rows.map((r, i) => ({ ...r, place: i + 1 }));
}
