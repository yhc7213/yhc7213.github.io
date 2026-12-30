// meta.js — everything that outlives one run: 조각 (the currency), upgrades, items, looks,
// missions, attendance, ranks, records and duel links. Pure logic with no DOM, so Node can test it.
import { makeRng, hashString, RULES, TPS } from './core.js';
import { tr } from './i18n.js';

export const START_SHARDS = 100;
export const BONUS = { rankUp: 100, duelWin: 30, dailyFirst: 30 };

// ---------- catalogue ----------

const secs = (ticks) => tr(`${(ticks / TPS).toFixed(1)}초`);

// Permanent upgrades. `costs[n]` is the price of level n + 1; `value(n)` is what level n gives.
export const UPGRADES = {
  shield: { name: '오래가는 방패', label: '방패 지속', costs: [60, 120, 200, 320, 480], step: 10, value: (n) => secs(RULES.shield + 10 * n) },
  gauge: { name: '빠른 충전', label: '게이지 충전', costs: [60, 120, 200, 320, 480], step: 0.12, value: (n) => (n ? `+${12 * n}%` : tr('기본')) },
  invuln: { name: '숨 고르기', label: '맞은 뒤 무적', costs: [80, 160, 280, 440], step: 12, value: (n) => secs(RULES.invuln + 12 * n) },
  start: { name: '준비된 방패', label: '시작 방패', costs: [150, 400], step: 1, value: (n) => tr(`${RULES.startCharges + n}개`) },
  pocket: { name: '방패 주머니', label: '방패 보관', costs: [250, 600], step: 1, value: (n) => tr(`${RULES.maxCharges + n}개`) },
  luck: { name: '조각 모으기', label: '조각 획득', costs: [100, 180, 300, 460, 700], step: 0.1, value: (n) => (n ? `+${10 * n}%` : tr('기본')) },
  heart: { name: '튼튼한 심장', label: '목숨', costs: [900], step: 1, value: (n) => tr(`${RULES.lives + n}개`) },
};
export const UPGRADE_IDS = Object.keys(UPGRADES);

// Things you buy one at a time and spend on a single classic run.
export const ITEMS = {
  life: { name: '덧목숨', desc: '목숨 하나 더 들고 시작', price: 50 },
  charge: { name: '방패 꾸러미', desc: '방패를 가득 채우고 시작', price: 40 },
  revive: { name: '다시 한 번', desc: '쓰러져도 한 번 일어섭니다', price: 120 },
  double: { name: '조각 두 배', desc: '이번 판 조각이 두 배', price: 80 },
};
export const ITEM_IDS = Object.keys(ITEMS);

// How the game looks. `rank` instead of `price`: not for sale, opens at that rank.
export const LOOKS = {
  piece: [
    { id: 'square', name: '네모', price: 0 },
    { id: 'round', name: '동글', price: 200 },
    { id: 'diamond', name: '마름모', price: 300 },
    { id: 'cat', name: '고양이', price: 500 },
    { id: 'ghost', name: '유령', price: 500 },
    { id: 'star', name: '별', price: 700 },
    { id: 'crown', name: '왕관', rank: 5 },
  ],
  board: [
    { id: 'base', name: '기본', price: 0 },
    { id: 'neon', name: '네온', price: 400 },
    { id: 'sea', name: '심해', price: 400 },
    { id: 'forest', name: '숲', price: 600 },
    { id: 'sunset', name: '노을', price: 600 },
    { id: 'ink', name: '먹', price: 800 },
    { id: 'candy', name: '사탕', price: 800 },
  ],
  trail: [
    { id: 'fade', name: '잔상', price: 0 },
    { id: 'spark', name: '불티', price: 300 },
    { id: 'rainbow', name: '무지개', price: 600 },
  ],
};
export const LOOK_KINDS = Object.keys(LOOKS);
export const LOOK_KIND_NAMES = { piece: '말', board: '판', trail: '꼬리' };

export const RANKS = [
  { name: '새싹', at: 0 },
  { name: '걸음마', at: 2000 },
  { name: '날쌘돌이', at: 6000 },
  { name: '아슬꾼', at: 15000 },
  { name: '간발꾼', at: 35000 },
  { name: '달인', at: 70000 },
  { name: '전설', at: 130000 },
];

// Seven days in a row, then the track starts over. Missing a day starts it over too.
export const ATTEND = [
  { shards: 20 },
  { shards: 30 },
  { shards: 40, item: 'charge' },
  { shards: 50 },
  { shards: 60, item: 'life' },
  { shards: 80 },
  { shards: 150, item: 'revive' },
];

// Three of these are picked each day. `sum` ones add up over the day's runs; the others need it in one run.
export const MISSIONS = [
  { id: 'graze', goal: 30, reward: 40, sum: true, text: '스치기 30번', of: (s) => s.grazes },
  { id: 'closest', goal: 8, reward: 50, sum: true, text: '간발 판정 8번', of: (s) => s.closest },
  { id: 'perfect', goal: 2, reward: 50, sum: true, text: '안 맞고 스테이지 통과 2번', of: (s) => s.perfects },
  { id: 'pickup', goal: 6, reward: 30, sum: true, text: '판 위 아이템 6개 줍기', of: (s) => s.picked },
  { id: 'plays', goal: 3, reward: 30, sum: true, text: '3판 하기', of: () => 1 },
  { id: 'daily', goal: 1, reward: 30, sum: true, text: '오늘의 판 하기', of: (s) => (s.mode === 'daily' ? 1 : 0) },
  { id: 'stage', goal: 5, reward: 40, text: '스테이지 5 도달', of: (s) => s.stage },
  { id: 'combo', goal: 12, reward: 40, text: '12연속 스치기', of: (s) => s.bestCombo },
  { id: 'score', goal: 5000, reward: 40, text: '한 판에 5,000점', of: (s) => s.score },
];
const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

// ---------- wallet ----------

const whole = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

// What watching a rewarded ad is worth.
export const AD = {
  freeShards: 40,  // the shop's free 조각
  freePerDay: 5,
  doubleMin: 10,   // a run has to have earned this much before doubling it is offered
};

export function newWallet() {
  return {
    v: 1,
    shards: START_SHARDS,
    up: Object.fromEntries(UPGRADE_IDS.map((id) => [id, 0])),
    inv: Object.fromEntries(ITEM_IDS.map((id) => [id, 0])),
    equip: [],                                  // items to take into the next classic run
    own: { piece: ['square'], board: ['base'], trail: ['fade'] },
    use: { piece: 'square', board: 'base', trail: 'fade' },
    rank: 0,                                    // highest rank already paid for
    att: { day: null, run: 0 },
    mission: { day: null, prog: {}, done: [] },
    dailyPaid: null,                            // last day the first daily run was paid
    duels: [],                                  // duel codes already won
    records: [],                                // best classic runs: { score, stage, day }
    runs: 0,
    earned: 0,                                  // 조각 earned in total
    ad: { day: null, free: 0, seen: 0 },        // free 조각 taken today, rewarded ads watched in total
  };
}

// Whatever is in storage becomes a wallet with every field in range.
export function loadWallet(raw) {
  const w = newWallet();
  if (!raw || typeof raw !== 'object') return w;
  w.shards = whole(raw.shards);
  for (const id of UPGRADE_IDS) w.up[id] = Math.min(UPGRADES[id].costs.length, whole(raw.up && raw.up[id]));
  for (const id of ITEM_IDS) w.inv[id] = Math.min(99, whole(raw.inv && raw.inv[id]));
  if (Array.isArray(raw.equip)) w.equip = ITEM_IDS.filter((id) => raw.equip.includes(id));
  for (const kind of LOOK_KINDS) {
    const had = raw.own && Array.isArray(raw.own[kind]) ? raw.own[kind] : [];
    w.own[kind] = LOOKS[kind].filter((l, i) => i === 0 || had.includes(l.id)).map((l) => l.id);
    const used = raw.use && raw.use[kind];
    w.use[kind] = w.own[kind].includes(used) ? used : LOOKS[kind][0].id;
  }
  w.rank = Math.min(RANKS.length - 1, whole(raw.rank));
  if (raw.att && typeof raw.att.day === 'string') w.att = { day: raw.att.day, run: Math.min(ATTEND.length, whole(raw.att.run)) };
  if (raw.mission && typeof raw.mission.day === 'string') {
    const prog = {};
    for (const m of MISSIONS) prog[m.id] = whole(raw.mission.prog && raw.mission.prog[m.id]);
    const done = Array.isArray(raw.mission.done) ? raw.mission.done.filter((id) => MISSION_BY_ID[id]) : [];
    w.mission = { day: raw.mission.day, prog, done };
  }
  w.dailyPaid = typeof raw.dailyPaid === 'string' ? raw.dailyPaid : null;
  if (Array.isArray(raw.duels)) w.duels = raw.duels.filter((x) => typeof x === 'string').slice(-30);
  if (Array.isArray(raw.records)) {
    w.records = raw.records
      .filter((r) => r && typeof r === 'object')
      .map((r) => ({ score: whole(r.score), stage: whole(r.stage), day: typeof r.day === 'string' ? r.day : '' }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }
  if (raw.ad && typeof raw.ad === 'object') {
    w.ad = { day: typeof raw.ad.day === 'string' ? raw.ad.day : null, free: Math.min(AD.freePerDay, whole(raw.ad.free)), seen: whole(raw.ad.seen) };
  }
  w.runs = whole(raw.runs);
  w.earned = whole(raw.earned);
  return w;
}

function pay(w, n) {
  w.shards += n;
  w.earned += n;
}

export function spend(w, n) {
  if (!(n >= 0) || w.shards < n) return false;
  w.shards -= n;
  return true;
}

// ---------- upgrades ----------

export function upgradeCost(w, id) {
  const u = UPGRADES[id];
  return u && w.up[id] < u.costs.length ? u.costs[w.up[id]] : null; // null: unknown or already at the top
}

export function buyUpgrade(w, id) {
  const cost = upgradeCost(w, id);
  if (cost === null || !spend(w, cost)) return false;
  w.up[id]++;
  return true;
}

// ---------- items ----------

export function buyItem(w, id) {
  const it = ITEMS[id];
  if (!it || w.inv[id] >= 99 || !spend(w, it.price)) return false;
  w.inv[id]++;
  if (!w.equip.includes(id)) w.equip.push(id); // a freshly bought item is taken along by default
  return true;
}

export function toggleEquip(w, id) {
  if (!ITEMS[id]) return false;
  const i = w.equip.indexOf(id);
  if (i >= 0) w.equip.splice(i, 1);
  else w.equip.push(id);
  return i < 0;
}

// The items that will really go into the next run: marked and in stock.
export const loadout = (w) => ITEM_IDS.filter((id) => w.equip.includes(id) && w.inv[id] > 0);

// Takes one of each marked item out of the bag and says which.
export function takeLoadout(w) {
  const taken = loadout(w);
  for (const id of taken) w.inv[id]--;
  return taken;
}

// What core.newGame should be given for a classic run.
export function modsFor(w, items = []) {
  return {
    shield: UPGRADES.shield.step * w.up.shield,
    gauge: UPGRADES.gauge.step * w.up.gauge,
    invuln: UPGRADES.invuln.step * w.up.invuln,
    startCharges: w.up.start,
    maxCharges: w.up.pocket,
    maxLives: w.up.heart,
    bonusLives: items.includes('life') ? 1 : 0,
    fullCharges: items.includes('charge') ? 1 : 0,
    revives: items.includes('revive') ? 1 : 0,
  };
}

// ---------- looks ----------

export const rankOf = (best) => {
  let i = 0;
  while (i + 1 < RANKS.length && best >= RANKS[i + 1].at) i++;
  return i;
};

const findLook = (kind, id) => (LOOKS[kind] || []).find((l) => l.id === id) || null;

// 'own' | 'buy' | 'poor' | 'locked'
export function lookState(w, kind, id, best = 0) {
  const l = findLook(kind, id);
  if (!l) return 'locked';
  if (w.own[kind].includes(id)) return 'own';
  if (l.rank !== undefined) return rankOf(best) >= l.rank ? 'own' : 'locked';
  return w.shards >= l.price ? 'buy' : 'poor';
}

export function buyLook(w, kind, id) {
  const l = findLook(kind, id);
  if (!l || l.rank !== undefined || w.own[kind].includes(id) || !spend(w, l.price)) return false;
  w.own[kind].push(id);
  w.use[kind] = id;
  return true;
}

export function useLook(w, kind, id, best = 0) {
  const l = findLook(kind, id);
  if (!l || lookState(w, kind, id, best) !== 'own') return false;
  if (!w.own[kind].includes(id)) w.own[kind].push(id); // a rank reward: now it is kept
  w.use[kind] = id;
  return true;
}

// ---------- attendance ----------

export function attendance(w, today, yesterday) {
  if (w.att.day === today) return { due: false, day: Math.max(1, w.att.run) };
  const run = w.att.day === yesterday ? (w.att.run % ATTEND.length) + 1 : 1;
  return { due: true, day: run };
}

export function claimAttendance(w, today, yesterday) {
  const a = attendance(w, today, yesterday);
  if (!a.due) return null;
  const prize = ATTEND[a.day - 1];
  w.att = { day: today, run: a.day };
  pay(w, prize.shards);
  if (prize.item) w.inv[prize.item] = Math.min(99, w.inv[prize.item] + 1);
  return { day: a.day, ...prize };
}

// ---------- missions ----------

export function missionsFor(day) {
  const rng = makeRng(hashString(`mission:${day}`));
  const pool = MISSIONS.slice();
  const out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

function syncMissions(w, today) {
  if (w.mission.day !== today) w.mission = { day: today, prog: {}, done: [] };
}

// Today's three missions with how far along each is.
export function missionStatus(w, today) {
  const fresh = w.mission.day === today;
  return missionsFor(today).map((m) => ({
    id: m.id,
    text: tr(m.text),
    goal: m.goal,
    reward: m.reward,
    have: Math.min(m.goal, fresh ? whole(w.mission.prog[m.id]) : 0),
    done: fresh && w.mission.done.includes(m.id),
  }));
}

// ---------- the end of a run ----------

// 조각 for one run: what the rules counted, plus the 'luck' upgrade, times two with the item.
export function earnFor(w, s, items = []) {
  const base = whole(s.shards);
  const luck = Math.round(base * UPGRADES.luck.step * w.up.luck);
  const doubled = items.includes('double');
  return { base, luck, doubled, total: (base + luck) * (doubled ? 2 : 1) };
}

// ---------- rewarded ads ----------

// How many of today's free 조각 are still to be had.
export function adFreeLeft(w, today) {
  return AD.freePerDay - (w.ad.day === today ? w.ad.free : 0);
}

// An ad was watched in the shop. Returns the 조각 paid (0 when today's are used up).
export function claimAdFree(w, today) {
  if (adFreeLeft(w, today) <= 0) return 0;
  if (w.ad.day !== today) { w.ad.day = today; w.ad.free = 0; }
  w.ad.free++;
  w.ad.seen++;
  pay(w, AD.freeShards);
  return AD.freeShards;
}

// What doubling a finished run would add: the run's own 조각 again (not missions or bonuses).
export function adDoubleFor(out) {
  return !out.adBonus && out.earn.total >= AD.doubleMin ? out.earn.total : 0;
}

// An ad was watched on the result screen. `out` is what finishRun returned; once per run.
export function claimAdDouble(w, out) {
  const n = adDoubleFor(out);
  if (!n) return 0;
  out.adBonus = n;
  out.total += n;
  w.ad.seen++;
  pay(w, n);
  return n;
}

// Books a finished run: 조각, missions, rank, records. `s` is core.summary plus { mode }.
// Returns everything the result screen wants to show.
export function finishRun(w, s, { today, items = [], best = 0, fair = false, duel = null } = {}) {
  const out = { earn: earnFor(w, s, fair ? [] : items), missions: [], rankUp: null, dailyFirst: 0, duelWin: 0, total: 0 };
  if (fair) out.earn = { ...out.earn, luck: 0, doubled: false, total: out.earn.base };
  let total = out.earn.total;

  syncMissions(w, today);
  for (const m of missionsFor(today)) {
    if (w.mission.done.includes(m.id)) continue;
    const v = whole(m.of(s));
    const have = m.sum ? whole(w.mission.prog[m.id]) + v : Math.max(whole(w.mission.prog[m.id]), v);
    w.mission.prog[m.id] = Math.min(m.goal, have);
    if (have >= m.goal) {
      w.mission.done.push(m.id);
      out.missions.push({ id: m.id, text: tr(m.text), reward: m.reward });
      total += m.reward;
    }
  }

  if (s.mode === 'daily' && w.dailyPaid !== today) {
    w.dailyPaid = today;
    out.dailyFirst = BONUS.dailyFirst;
    total += BONUS.dailyFirst;
  }

  if (duel && s.score > duel.score && !w.duels.includes(duel.code)) {
    w.duels.push(duel.code);
    if (w.duels.length > 30) w.duels.shift();
    out.duelWin = BONUS.duelWin;
    total += BONUS.duelWin;
  }

  const rank = rankOf(Math.max(best, s.score));
  if (rank > w.rank) {
    out.rankUp = { from: w.rank, to: rank, reward: BONUS.rankUp * (rank - w.rank) };
    total += out.rankUp.reward;
    w.rank = rank;
  }

  if (s.mode === 'classic' && s.score > 0) {
    w.records.push({ score: s.score, stage: s.stage, day: today });
    w.records.sort((a, b) => b.score - a.score);
    w.records.length = Math.min(5, w.records.length);
  }

  w.runs++;
  pay(w, total);
  out.total = total;
  return out;
}

// ---------- duel links ----------

const NAME_LEN = 8;
const MAX_SCORE = 9999999;

export function cleanName(name) {
  return String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f<>.]/g, '').trim().slice(0, NAME_LEN);
}

// "seed.score[.name]" in base 36: short enough to sit in a link.
export function encodeDuel({ seed, score, name }) {
  const parts = [(seed >>> 0).toString(36), Math.min(MAX_SCORE, whole(score)).toString(36)];
  const n = cleanName(name);
  if (n) parts.push(encodeURIComponent(n));
  return parts.join('.');
}

export function decodeDuel(code) {
  if (typeof code !== 'string' || code.length > 120) return null;
  const parts = code.split('.');
  if (parts.length < 2 || parts.length > 3) return null;
  if (!/^[0-9a-z]{1,7}$/.test(parts[0]) || !/^[0-9a-z]{1,5}$/.test(parts[1])) return null;
  const seed = parseInt(parts[0], 36);
  const score = parseInt(parts[1], 36);
  if (!(seed >= 0 && seed <= 0xFFFFFFFF) || !(score >= 0 && score <= MAX_SCORE)) return null;
  let name = '';
  if (parts[2]) {
    try { name = cleanName(decodeURIComponent(parts[2])); } catch { return null; }
  }
  return { code: `${parts[0]}.${parts[1]}`, seed, score, name };
}
