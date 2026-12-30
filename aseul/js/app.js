// app.js — screens, input, saving. The rules live in core.js, the shop and missions in meta.js.
import { newGame, step, summary, continueRun, todayKey, dailySeed, RULES, TPS, DIRS, PACTS, offerPacts, applyPact } from './core.js';
import { makeBot, BOTS } from './bot.js';
import { createRenderer, drawLookPreview, readColors } from './render.js';
import { createAudio } from './audio.js';
import {
  loadWallet, UPGRADES, UPGRADE_IDS, ITEMS, ITEM_IDS, LOOKS, LOOK_KINDS, LOOK_KIND_NAMES, RANKS, ATTEND, BONUS,
  upgradeCost, buyUpgrade, buyItem, toggleEquip, loadout, takeLoadout, modsFor,
  lookState, buyLook, useLook, rankOf, attendance, claimAttendance, missionStatus,
  finishRun, encodeDuel, decodeDuel, cleanName, AD, adFreeLeft, claimAdFree, adDoubleFor, claimAdDouble,
} from './meta.js';
import { dailyBoard, RIVALS } from './rivals.js';
import { makeRecorder, decodeLog } from './replay.js';
import { online, fetchBoard, submitRun } from './online.js';
import { ads } from './ads.js';
import { ADS } from './config.js';
import { getLang, setLang, isEn, tr, applyDom } from './i18n.js';
import { portal } from './portal.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString(isEn() ? 'en-US' : 'ko-KR');
const TICK = 1000 / TPS;
const KEY = 'aseul:v1'; // the game was first called 아슬; the key stays so saved games carry over
const NAME = '간발';
const FULL_NAME = '간발 — 아슬아슬 피하기 액션'; // where there is room: the page title, the share sheet
const SWIPE_PX = 22; // how far a finger travels before it counts as a swipe
const TURN_PX = 30;  // how far it travels in a new direction, finger still down, for the next cell
const TAP_MS = 350;

const PATTERN_EN = { line: 'Line', cells: 'Scattered tiles', sweep: 'Sweeping wall', burst: 'Burst', checker: 'Checkerboard', ring: 'Closing ring', cross: 'Cross', echo: 'Aftershock' };
const PATTERN_KO = { line: '줄', cells: '점', sweep: '물결', burst: '터짐', checker: '엇박', ring: '조임', cross: '십자', echo: '여진' };
const PATTERN_TIP = {
  line: '한 줄이 통째로 터집니다',
  cells: '흩어진 칸이 터집니다',
  sweep: '벽이 밀려옵니다 · 빈 칸을 찾으세요',
  burst: '내 주변이 터집니다 · 두 칸 달아나세요',
  checker: '한 칸 건너씩 번갈아 터집니다',
  ring: '바깥과 안쪽이 차례로 터집니다',
  cross: '내 위치 십자 후 대각선이 이어집니다',
  echo: '같은 자리가 두 번 연달아 터집니다',
};
const KEYS = {
  ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R',
  KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R',
};
const ICON = {
  life: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke-width="2.4"/><path d="M12 8.6v6.8M8.6 12h6.8" fill="none" stroke-width="2.4" stroke-linecap="round"/></svg>',
  charge: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.6" fill="none" stroke-width="2.6"/><circle cx="12" cy="12" r="2.9" stroke="none"/></svg>',
  revive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.6 13.2A6.8 6.8 0 1 1 16 6.7" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M13.6 3.4l5.6 1.2-1.6 5.4z" stroke="none"/></svg>',
  double: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.6" y="7.8" width="8.4" height="8.4" rx="1.6" transform="rotate(45 8.8 12)" stroke="none"/><rect x="11" y="7.8" width="8.4" height="8.4" rx="1.6" transform="rotate(45 15.2 12)" stroke="none" opacity=".55"/></svg>',
};
const GEM = '<i class="gem"></i>';

// ---------- saved data ----------

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
const store = Object.assign(
  { best: 0, bestStage: 0, daily: { key: '', best: 0, stage: 0 }, sound: true, vibe: true, shake: true, theme: 'auto', plays: 0, name: '' },
  load(),
);
const wallet = loadWallet(store.wallet);
store.wallet = wallet;
store.name = cleanName(store.name);
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: play without saving */ }
}

// ---------- state ----------

const app = $('app');
const renderer = createRenderer($('board'));
const audio = createAudio(store);
portal.setAudioMute((muted) => audio.quiet(muted));
const coarse = window.matchMedia('(pointer: coarse)').matches;
const lightMedia = window.matchMedia('(prefers-color-scheme: light)');

let screen = 'home';
let game = null;
let running = false; // the game clock is ticking
let ended = false;
let practice = false;
let lastStrike = '';
let grazeUntil = 0;
let grazeLabel = '';
let teach = false;   // show hints under the board (first few plays)
let usedShield = false;
let acc = 0;
let last = performance.now();
let queue = [];
let tapQueued = false;
let shownScore = 0;
let lastSummary = null;
let resultAt = 0;
let countTimer = null;
let heldKey = '';
let repeatAt = 0;
function clearInput() {
  heldKey = '';
  queue.length = 0;
  tapQueued = false;
  ptr = tapPtr = null;
}
function practiceBanner() {
  banner(isEn() ? 'WARM-UP' : '첫 연습', '←  ↑  ↓  →',
    coarse ? (isEn() ? 'Swipe to start' : '밀어서 시작') : (isEn() ? 'WASD or arrow keys to start' : 'WASD 또는 방향키로 시작'), 0);
}
let bannerTimer = null;
let toastTimer = null;
let pendingClear = null;
let runItems = [];   // items spent on the run being played
let duel = null;     // { code, seed, score, name }: the friend's run being answered
let shopTab = 'up';
let rankTab = 'daily';
let recorder = null;  // writes down the inputs of a daily/duel run, for rank server and local replay
let lastReplay = null; // { mode, seed, dayKey, inputs } for watching the just-finished run
let replayState = null; // { game, inputs, idx, acc } while watching a replay
let net = null;       // the last board the rank server sent: { day, total, rows, me }
let netDown = false;  // the last try to reach it failed
let sending = false;
let continued = false;    // this run has already been picked up again by an ad
let continueTimer = null; // the offer to continue is on screen and counting down
let continueLeft = 0;     // remaining ms on the continue timer when hidden/paused
let continueAt = 0;       // timestamp when continueTimer started
let freezeUntil = 0;      // brief hitstop timestamp on Tier-3 grazes and parries
let lastOut = null;       // what the last finished run paid (finishRun's answer)
let launching = false;    // an ad between two runs is on screen

let demo = null;
let demoBot = null;
let demoAcc = 0;

// ---------- small helpers ----------

const cache = new Map();
function set(el, prop, value) {
  const k = `${el.id}.${prop}`;
  if (cache.get(k) === value) return false;
  cache.set(k, value);
  if (prop === 'text') el.textContent = value;
  else if (prop === 'width') el.style.width = value;
  else el.classList.toggle(prop, value);
  return true;
}

function flash(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}

function toast(text, ms = 1800) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function banner(top, main, sub, ms) {
  $('bannerTop').textContent = top;
  $('bannerMain').textContent = main;
  $('bannerSub').textContent = sub;
  $('banner').classList.add('show');
  clearTimeout(bannerTimer);
  if (ms) bannerTimer = setTimeout(hideBanner, ms);
}
function hideBanner() {
  clearTimeout(bannerTimer);
  $('banner').classList.remove('show');
}

const sheets = ['pause', 'result', 'how', 'settings', 'shop', 'rank', 'missions', 'duel', 'continue', 'pact'];
const show = (id) => { $(id).hidden = false; };
const hide = (id) => { $(id).hidden = true; };
const anySheet = () => sheets.some((id) => !$(id).hidden);
const yesterdayKey = () => todayKey(new Date(Date.now() - 864e5));
const rankName = () => tr(RANKS[rankOf(store.best)].name);
const dayLabel = (key) => key.slice(5).replace('-', '.');
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

function setScreen(name) {
  screen = name;
  app.dataset.screen = name;
  renderer.resize();
}

// ---------- theme, looks and settings ----------

function applyTheme() {
  const root = document.documentElement;
  root.dataset.theme = store.theme === 'auto' ? (lightMedia.matches ? 'light' : 'dark') : store.theme;
  if (wallet.use.board === 'base') delete root.dataset.palette;
  else root.dataset.palette = wallet.use.board;
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]').content = bg;
  renderer.readPalette();
  renderer.setLook({ piece: wallet.use.piece, trail: wallet.use.trail });
  for (const b of document.querySelectorAll('[data-theme-set]')) b.classList.toggle('on', b.dataset.themeSet === store.theme);
}

function syncToggles() {
  for (const box of document.querySelectorAll('[data-set]')) box.checked = store[box.dataset.set] !== false;
  ads.sound(!!store.sound);
  renderer.setShake(store.shake !== false);
}

function syncLangSeg() {
  for (const b of document.querySelectorAll('[data-lang-set]')) b.classList.toggle('on', b.dataset.langSet === getLang());
  const btn = $('langBtn');
  if (btn) btn.textContent = isEn() ? '한국어' : 'EN';
}

function syncLangUi() {
  syncLangSeg();
  cache.clear();
  refreshHome();
  if (!$('shop').hidden) renderShop();
  if (!$('rank').hidden) renderRank();
  if (!$('missions').hidden) renderMissions();
  if (duel && !$('duel').hidden) $('duelTitle').textContent = tr(`${duel.name || '친구'}의 기록`);
  if (screen === 'game' && game) updateHud();
}

// ---------- home ----------

function resetDemo() {
  demo = newGame({ seed: (Math.random() * 2 ** 32) >>> 0 });
  demo.stage = 3; // lively enough to watch, slow enough to read
  demoBot = makeBot({ ...BOTS.fast, slip: 0, err: 0 });
  renderer.reset(demo);
}

function myDaily(today = todayKey()) {
  return store.daily.key === today && store.daily.best
    ? { score: store.daily.best, stage: store.daily.stage || 0, name: store.name || tr('나') }
    : null;
}

// The day's board: the AI rivals, the player, and the real players once the server has answered.
function boardFor(day) {
  const live = net && net.day === day ? net : null;
  const rows = dailyBoard(day, myDaily(day), live ? live.rows.filter((r) => !r.me) : []);
  const me = rows.find((r) => r.me) || null;
  let count = rows.length;
  if (live && live.total > live.rows.length) {
    // more players than the server lists: count them all, and if the player is below the
    // listed ones, their real place is the server's count plus the bots above them
    count += live.total - live.rows.length;
    const lowest = live.rows[live.rows.length - 1];
    if (me && live.me && lowest && me.score < lowest.score) {
      me.place = live.me.place + rows.filter((r) => r.bot && r.score > me.score).length;
    }
  }
  return { rows, me, count, live };
}

function renderLoadout() {
  const box = $('loadout');
  box.textContent = '';
  const going = loadout(wallet);
  for (const id of ITEM_IDS) {
    const n = wallet.inv[id];
    const b = el('button', `pack${going.includes(id) ? ' on' : ''}${n ? '' : ' none'}`);
    b.dataset.pack = id;
    b.setAttribute('aria-label', tr(`${ITEMS[id].name} ${n}개${going.includes(id) ? ', 가져감' : ''}`));
    b.innerHTML = `${ICON[id]}<b>${n ? `×${n}` : '+'}</b>`;
    box.append(b);
  }
}

function refreshWallet(bump = false) {
  const text = fmt(wallet.shards);
  const changed = $('walletNum').textContent !== text;
  $('walletNum').textContent = text;
  $('shopWallet').textContent = text;
  if (bump && changed) flash($('walletChip'), 'bump');
}

function refreshHome() {
  const today = todayKey();
  refreshWallet();
  $('rankName').textContent = rankName();
  $('homeBest').textContent = store.best
    ? tr(`최고 ${fmt(store.best)}점 · 스테이지 ${store.bestStage}`)
    : tr('첫 판을 시작해 보세요');
  const mine = myDaily(today);
  $('dailyNote').textContent = mine ? fmt(mine.score) : dayLabel(today);
  $('rankNote').textContent = mine ? tr(`${boardFor(today).me.place}위`) : '';
  const done = missionStatus(wallet, today).filter((m) => m.done).length;
  $('missionNote').textContent = `${done}/3`;
  renderLoadout();
}

function checkAttendance() {
  const got = claimAttendance(wallet, todayKey(), yesterdayKey());
  if (!got) return;
  save();
  refreshWallet(true);
  toast(tr(`출석 ${got.day}일째 · 조각 +${got.shards}${got.item ? ` · ${ITEMS[got.item].name} +1` : ''}`), 3200);
}

function goHome() {
  running = false;
  portal.gameplayStop();
  stopContinue();
  cancelCountdown();
  hideBanner();
  sheets.forEach(hide);
  resetDemo();
  checkAttendance();
  refreshHome();
  setScreen('home');
}

// ---------- shop ----------

function shopHtml() {
  if (shopTab === 'up') {
    return UPGRADE_IDS.map((id) => {
      const u = UPGRADES[id];
      const lv = wallet.up[id];
      const cost = upgradeCost(wallet, id);
      const dots = u.costs.map((_, i) => `<i${i < lv ? ' class="on"' : ''}></i>`).join('');
      const text = cost === null ? `${tr(u.label)} <b>${tr(u.value(lv))}</b>` : `${tr(u.label)} ${tr(u.value(lv))} → <b>${tr(u.value(lv + 1))}</b>`;
      const btn = cost === null
        ? `<button class="buy max" disabled>${tr('최고')}</button>`
        : `<button class="buy${wallet.shards < cost ? ' poor' : ''}" data-buy-up="${id}">${GEM}${fmt(cost)}</button>`;
      return `<div class="item"><div><h3>${tr(u.name)} <span class="dots">${dots}</span></h3><p>${text}</p></div>${btn}</div>`;
    }).join('');
  }
  if (shopTab === 'item') {
    return ITEM_IDS.map((id) => {
      const it = ITEMS[id];
      const poor = wallet.shards < it.price ? ' poor' : '';
      return `<div class="item with-icon"><span class="ico">${ICON[id]}</span>`
        + `<div><h3>${tr(it.name)} <span class="have">${tr(`보유 ${wallet.inv[id]}`)}</span></h3><p>${tr(it.desc)}</p></div>`
        + `<button class="buy${poor}" data-buy-item="${id}">${GEM}${fmt(it.price)}</button></div>`;
    }).join('');
  }
  return LOOK_KINDS.map((kind) => {
    const tiles = LOOKS[kind].map((l) => {
      const state = lookState(wallet, kind, l.id, store.best);
      const used = wallet.use[kind] === l.id;
      const pic = kind === 'board'
        ? `<span class="swatch" data-palette="${l.id}"><i></i><i class="d"></i><i></i><i class="h"></i><i class="p"></i><i></i><i></i><i class="d"></i><i class="m"></i></span>`
        : `<canvas data-prev="${kind}:${l.id}"></canvas>`;
      const note = used ? tr('사용 중')
        : state === 'own' ? tr('보유')
        : state === 'locked' ? tr(`${RANKS[l.rank].name} 등급`)
        : `${GEM}${fmt(l.price)}`;
      const cls = used ? ' used' : state === 'locked' ? ' locked' : state === 'buy' ? ' buyable' : '';
      return `<button class="tile${cls}" data-look="${kind}:${l.id}">${pic}<span>${tr(l.name)}</span><small>${note}</small></button>`;
    }).join('');
    return `<p class="group-title">${tr(LOOK_KIND_NAMES[kind])}</p><div class="tiles">${tiles}</div>`;
  }).join('');
}

function renderShop() {
  refreshWallet();
  refreshShopAd();
  for (const b of document.querySelectorAll('[data-shop-tab]')) b.classList.toggle('on', b.dataset.shopTab === shopTab);
  const list = $('shopList');
  const top = list.scrollTop;
  list.innerHTML = shopHtml();
  list.scrollTop = top;
  const pal = readColors();
  for (const c of list.querySelectorAll('canvas[data-prev]')) {
    const [kind, id] = c.dataset.prev.split(':');
    drawLookPreview(c, kind, id, pal);
  }
  $('shopFoot').textContent = tr(shopTab === 'up' ? '강화는 클래식에만 적용됩니다'
    : shopTab === 'item' ? '홈에서 고르면 클래식 한 판에 하나씩 씁니다'
    : '꾸미기는 모든 판에서 보입니다');
}

function openShop(tab) {
  if (tab) shopTab = tab;
  audio.wake();
  audio.ui();
  $('shopList').scrollTop = 0;
  if (ads.on && !ads.ready && adFreeLeft(wallet, todayKey()) > 0) ads.prepare('shop');
  renderShop();
  show('shop');
}

function bought(ok, btn) {
  if (ok) {
    audio.buy();
    save();
    applyTheme();
    renderShop();
    refreshHome();
    flash($('shopWallet').parentElement, 'bump');
  } else {
    audio.deny();
    flash(btn, 'deny');
    toast(tr('조각이 모자라요'));
  }
}

$('shopList').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  audio.wake();
  if (b.dataset.buyUp) bought(buyUpgrade(wallet, b.dataset.buyUp), b);
  else if (b.dataset.buyItem) bought(buyItem(wallet, b.dataset.buyItem), b);
  else if (b.dataset.look) {
    const [kind, id] = b.dataset.look.split(':');
    const state = lookState(wallet, kind, id, store.best);
    if (state === 'own') {
      if (wallet.use[kind] === id) return;
      useLook(wallet, kind, id, store.best);
      audio.ui();
      save();
      applyTheme();
      renderShop();
    } else if (state === 'locked') {
      audio.deny();
      flash(b, 'deny');
      toast(tr(`${RANKS[LOOKS[kind].find((l) => l.id === id).rank].name} 등급에서 열립니다`));
    } else {
      bought(buyLook(wallet, kind, id), b);
    }
  }
});

for (const b of document.querySelectorAll('[data-shop-tab]')) {
  b.addEventListener('click', () => { shopTab = b.dataset.shopTab; audio.ui(); $('shopList').scrollTop = 0; renderShop(); });
}

$('loadout').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pack]');
  if (!b) return;
  const id = b.dataset.pack;
  audio.wake();
  if (!wallet.inv[id]) { openShop('item'); return; }
  const on = toggleEquip(wallet, id);
  audio.ui();
  save();
  renderLoadout();
  toast(tr(`${ITEMS[id].name} · ${on ? '다음 클래식에 가져갑니다' : '두고 갑니다'}`));
});

// ---------- rank ----------

function placeRow(r) {
  const row = el('div', `place${r.me ? ' me' : ''}`);
  row.append(el('span', 'n', String(r.place)));
  const displayName = r.bot || r.name === '익명' || r.name === '나' ? tr(r.name) : r.name;
  const who = el('span', 'who', displayName);
  if (r.bot) who.append(el('small', '', 'AI'));
  row.append(who);
  const pts = el('span', 'pts', fmt(r.score));
  pts.append(el('small', '', tr(`스테이지 ${r.stage}`)));
  row.append(pts);
  return row;
}

function renderRank() {
  const today = todayKey();
  for (const b of document.querySelectorAll('[data-rank-tab]')) b.classList.toggle('on', b.dataset.rankTab === rankTab);
  $('rankSheetName').textContent = rankName();
  const list = $('rankList');
  list.textContent = '';
  if (rankTab === 'daily') {
    const board = boardFor(today);
    for (const r of board.rows) list.append(placeRow(r));
    const mine = board.me;
    list.scrollTop = 0;
    if (mine) {
      requestAnimationFrame(() => {
        const meEl = list.querySelector('.me');
        if (!meEl) return;
        const lr = list.getBoundingClientRect();
        const mr = meEl.getBoundingClientRect();
        const relBottom = mr.bottom - lr.top + list.scrollTop;
        if (lr.height > 0 && relBottom > lr.height) {
          list.scrollTop = Math.max(0, relBottom - lr.height + 4);
        }
      });
    }
    if (!mine) {
      const row = el('div', 'place ghost');
      row.append(el('span', 'n', '–'), el('span', 'who', store.name || tr('나')), el('span', 'pts', tr('아직 기록 없음')));
      list.append(row);
    }
    $('rankFoot').textContent = board.live ? tr(`플레이어 ${fmt(board.live.total)}명 · AI ${RIVALS.length}명은 같은 판을 플레이한 봇`)
      : online.on && netDown ? tr('온라인 순위를 불러오지 못해 AI만 보여 드립니다')
      : tr('AI는 오늘의 판을 실제로 플레이한 봇입니다');
  } else {
    const i = rankOf(store.best);
    const next = RANKS[i + 1];
    const ladder = el('div', 'ladder');
    const now = el('div', 'now');
    now.append(el('span', '', tr(RANKS[i].name)), el('small', '', next ? tr(`${next.name}까지 ${fmt(next.at - store.best)}점`) : tr('가장 높은 등급')));
    const bar = el('div', 'bar');
    const fill = el('b');
    fill.style.width = `${next ? Math.round(((store.best - RANKS[i].at) / (next.at - RANKS[i].at)) * 100) : 100}%`;
    bar.append(fill);
    const steps = el('div', 'steps');
    RANKS.forEach((r, k) => steps.append(el('span', k <= i ? 'on' : '', tr(r.name))));
    ladder.append(now, bar, steps);
    list.append(ladder);
    if (!wallet.records.length) {
      const row = el('div', 'place ghost');
      row.append(el('span', 'n', '–'), el('span', 'who', tr('클래식 기록')), el('span', 'pts', tr('아직 없음')));
      list.append(row);
    }
    wallet.records.forEach((r, k) => list.append(placeRow({ place: k + 1, name: r.day ? dayLabel(r.day) : tr('기록'), score: r.score, stage: r.stage })));
    $('rankFoot').textContent = tr(`등급이 오를 때마다 조각 ${BONUS.rankUp}개를 받습니다`);
  }
  $('rankPlayBtn').hidden = rankTab !== 'daily';
  $('rankPlayBtn').parentElement.classList.toggle('solo', rankTab !== 'daily');
}

function openRank(tab) {
  if (tab) rankTab = tab;
  audio.wake();
  audio.ui();
  renderRank();
  show('rank');
  loadBoard(todayKey()); // draws again when the server answers
}

// ---------- online board ----------

function playerId() {
  if (!store.pid) {
    // a random id for this device: it tells the server which row is this player's, nothing more
    store.pid = crypto.randomUUID ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    save();
  }
  return store.pid;
}

function dailyVerdict() {
  const b = boardFor(game.dayKey);
  return b.me ? tr(`오늘 순위 ${fmt(b.me.place)}위 · ${fmt(b.count)}명 중`) : '';
}

// Whatever on screen shows the board gets drawn again.
function refreshBoards() {
  if (screen === 'home') refreshHome();
  if (!$('rank').hidden) renderRank();
  if (!$('result').hidden && game && game.mode === 'daily') $('resVerdict').textContent = dailyVerdict();
}

async function loadBoard(day) {
  if (!online.on) return;
  const b = await fetchBoard(day, playerId());
  netDown = !b;
  if (b) net = b;
  refreshBoards();
}

// A finished daily run waits here until the server has taken it, across restarts if need be.
function queueRun(day, log, score) {
  if (store.daily.key === day && score <= (store.daily.sent || 0)) return; // the server has a better one
  store.pending = { day, log, score };
  save();
  flushPending();
}

async function flushPending() {
  const p = store.pending;
  if (!online.on || !p || sending) return;
  if (p.day < yesterdayKey()) { delete store.pending; save(); return; } // that board has closed
  sending = true;
  const r = await submitRun({ day: p.day, pid: playerId(), name: store.name, log: p.log });
  sending = false;
  if (r.ok || !r.retry) {
    if (store.pending === p) delete store.pending;
    if (r.ok && store.daily.key === p.day) store.daily.sent = r.best;
    save();
  }
  if (r.ok) await loadBoard(p.day);
  else if (!r.retry) toast(tr(r.error === 'version' ? '새로고침하면 온라인 순위에 올라갑니다' : '온라인 순위에 올리지 못했어요'), 3200);
  if (store.pending && store.pending !== p) flushPending(); // another run finished meanwhile
}

for (const b of document.querySelectorAll('[data-rank-tab]')) {
  b.addEventListener('click', () => { rankTab = b.dataset.rankTab; audio.ui(); renderRank(); });
}

// ---------- missions and attendance ----------

function renderMissions() {
  const today = todayKey();
  const att = attendance(wallet, today, yesterdayKey());
  const row = $('attendRow');
  row.textContent = '';
  ATTEND.forEach((a, i) => {
    const day = i + 1;
    const d = el('div', `${day <= att.day && !att.due ? 'got' : ''}${day === att.day ? ' today' : ''}${a.item ? ' plus' : ''}`);
    d.append(el('span', '', tr(`${day}일`)), el('b', '', String(a.shards)));
    if (a.item) d.title = tr(`${ITEMS[a.item].name} +1`);
    row.append(d);
  });
  const list = $('missionList');
  list.textContent = '';
  for (const m of missionStatus(wallet, today)) {
    const box = el('div', `mission${m.done ? ' done' : ''}`);
    const line = el('div', 'line');
    const reward = el('span');
    reward.innerHTML = m.done ? tr('받음') : `${GEM}${m.reward}`;
    line.append(el('b', '', tr(m.text)), reward);
    const bar = el('div', 'bar');
    const fill = el('b');
    fill.style.width = `${Math.round((m.have / m.goal) * 100)}%`;
    bar.append(fill);
    box.append(line, bar, el('small', '', m.done ? tr('완료') : `${fmt(m.have)} / ${fmt(m.goal)}`));
    list.append(box);
  }
}

function openMissions() {
  audio.wake();
  audio.ui();
  renderMissions();
  show('missions');
}

// ---------- duel links ----------

function checkIncoming() {
  const code = new URLSearchParams(location.search).get('d');
  if (!code) return;
  try { history.replaceState(null, '', location.pathname); } catch { /* sandboxed iframe */ }
  const d = decodeDuel(code);
  if (!d) { toast(tr('도전장을 읽지 못했어요')); return; }
  duel = d;
  $('duelTitle').textContent = tr(`${d.name || '친구'}의 기록`);
  $('duelScore').textContent = fmt(d.score);
  show('duel');
}

// ---------- game flow ----------

function buildHud() {
  const lives = $('lives');
  lives.textContent = '';
  const n = Math.max(game.maxLives, game.lives);
  for (let i = 0; i < n; i++) lives.append(el('i', i >= game.maxLives ? 'extra' : ''));
  const pips = $('pips');
  pips.textContent = '';
  for (let i = 0; i < game.maxCharges; i++) pips.append(el('i'));
}

function startGame(mode) {
  if (mode === 'duel' && !duel) mode = 'classic';
  audio.wake();
  audio.ui();
  if (document.activeElement) document.activeElement.blur();
  const fair = mode !== 'classic';
  const dayKey = mode === 'daily' ? todayKey() : null;
  const seed = mode === 'daily' ? dailySeed(dayKey) : mode === 'duel' ? duel.seed : (Math.random() * 2 ** 32) >>> 0;
  runItems = fair ? [] : takeLoadout(wallet);
  continued = false;
  stopContinue();
  if (ads.on) ads.prepare('run'); // one rewarded ad per run: to go on after the last life, or to double the 조각
  recorder = fair ? makeRecorder() : null;
  lastReplay = null;
  replayState = null;
  game = newGame({ mode, seed, dayKey, mods: fair ? null : modsFor(wallet, runItems) });
  queue = [];
  tapQueued = false;
  acc = 0;
  shownScore = -1;
  usedShield = false;
  ended = false;
  pendingClear = null;
  clearInput();
  practice = mode === 'classic' && store.plays === 0;
  lastStrike = '';
  grazeUntil = 0;
  teach = store.plays < 3;
  store.plays++;
  save();
  cancelCountdown();
  sheets.forEach(hide);
  setScreen('game');
  renderer.reset(game);
  buildHud();
  updateHud();
  const top = mode === 'daily' ? tr(`오늘의 판 ${dayLabel(dayKey)} · 맨몸 승부`)
    : mode === 'duel' ? tr(`도전 · ${duel.name || '친구'}의 ${fmt(duel.score)}점`)
    : runItems.length ? runItems.map((id) => tr(ITEMS[id].name)).join(' · ') : '';
  if (practice) practiceBanner();
  else banner(top, tr('스테이지 1'), tr(PATTERN_TIP.line), 1500);
  running = true;
  portal.gameplayStart();
}

function pause() {
  if (screen !== 'game' || ended || !$('pause').hidden || !$('continue').hidden || !$('pact').hidden) return;
  cancelCountdown();
  clearInput();
  hideBanner();
  running = false;
  portal.gameplayStop();
  show('pause');
}

function openPact() {
  heldKey = '';
  const choices = offerPacts(game);
  if (!choices.length) return;
  running = false;
  portal.gameplayStop();
  hideBanner();
  const list = $('pactList');
  list.textContent = '';
  for (const id of choices) {
    const p = PACTS[id];
    const btn = el('button', 'pact-card');
    btn.innerHTML = `<strong>${tr(p.name)}</strong><span class="gain">+ ${tr(p.gain)}</span><span class="risk">− ${tr(p.risk)}</span>`;
    btn.addEventListener('click', () => {
      if (applyPact(game, id)) {
        audio.wake();
        audio.charge();
        buildHud();
        updateHud();
        toast(tr(`${p.name} 각인 적용`));
      }
      hide('pact');
      last = performance.now();
      running = true;
      portal.gameplayStart();
    });
    list.append(btn);
  }
  show('pact');
}

function resume() {
  if (countTimer !== null || screen !== 'game' || ended) return;
  clearInput();
  hide('pause');
  if (document.hidden) { pause(); return; }
  $('banner').classList.add('counting');
  let n = 3;
  const next = () => {
    if (n === 0) {
      countTimer = null;
      $('banner').classList.remove('counting');
      hideBanner();
      last = performance.now();
      if (practice) practiceBanner();
      queue = [];
      tapQueued = false;
      acc = 0;
      running = true;
      portal.gameplayStart();
      return;
    }
    banner(isEn() ? 'GET READY' : '준비', String(n--), '', 0);
    audio.ui();
    countTimer = setTimeout(next, 1000);
  };
  next();
}

function cancelCountdown() {
  if (!countTimer) return;
  clearTimeout(countTimer);
  $('banner').classList.remove('counting');
  countTimer = null;
  hideBanner();
}

function endGame() {
  running = false;
  portal.gameplayStop();
  ended = true;
  audio.over();
  const s = { ...summary(game), mode: game.mode };
  const before = store.best;
  const record = s.score > store.best;
  if (record) store.best = s.score;
  store.bestStage = Math.max(store.bestStage, s.stage);
  if (game.mode === 'daily') {
    if (store.daily.key !== game.dayKey) store.daily = { key: game.dayKey, best: 0, stage: 0 };
    if (s.score > store.daily.best) { store.daily.best = s.score; store.daily.stage = s.stage; }
  }
  const out = finishRun(wallet, s, {
    today: todayKey(),
    items: runItems,
    best: before,
    fair: game.mode !== 'classic',
    duel: game.mode === 'duel' ? duel : null,
  });
  save();
  ads.ranOne();
  lastOut = out;
  if (recorder) {
    if (game.mode === 'daily' && online.on) queueRun(game.dayKey, recorder.log, s.score);
    const decoded = decodeLog(recorder.log);
    if (decoded) lastReplay = { mode: game.mode, seed: game.seed, dayKey: game.dayKey, inputs: decoded };
  }
  lastSummary = s;
  setTimeout(() => showResult(s, record, out), 900);
}

function showResult(s, record, out) {
  if (screen !== 'game' || !ended) return;
  const card = $('result').querySelector('.card');
  card.classList.toggle('record', record);
  card.scrollTop = 0;
  const mode = game.mode;
  $('resMode').textContent = mode === 'daily' ? tr(`오늘의 판 · ${game.dayKey}`) : tr(mode === 'duel' ? '도전' : '클래식');
  $('resTitle').textContent = tr(record ? '최고 기록!' : '여기까지!');
  $('resCause').hidden = !lastStrike;
  $('resCause').textContent = lastStrike && (isEn() ? lastStrike + ' · Dodge before the striped tiles flash' : lastStrike + ' 공격에 맞았어요 · 빗금 칸에서 미리 벗어나세요');
  $('resBest').textContent = mode === 'daily'
    ? tr(`오늘 최고 ${fmt(store.daily.best)}점 · 전체 최고 ${fmt(store.best)}점`)
    : tr(`최고 ${fmt(store.best)}점 · ${RANKS[rankOf(store.best)].name}`);

  const verdict = $('resVerdict');
  verdict.hidden = mode === 'classic';
  verdict.classList.remove('lose');
  if (mode === 'duel') {
    const who = duel.name || '친구';
    const won = s.score > duel.score;
    verdict.classList.toggle('lose', !won);
    verdict.textContent = tr(won
      ? `승리! ${who}의 ${fmt(duel.score)}점을 넘었어요`
      : `${who}의 ${fmt(duel.score)}점까지 ${fmt(duel.score - s.score + 1)}점 모자라요`);
  } else if (mode === 'daily') {
    verdict.textContent = dailyVerdict();
  }

  $('resStage').textContent = s.stage;
  $('resTime').textContent = `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`;
  $('resGraze').textContent = tr(`${s.grazes}회`);
  const subParts = [];
  if (s.closest) subParts.push(tr(`간발 ${s.closest}`));
  if (s.parries) subParts.push(tr(`패링 ${s.parries}`));
  $('resClosest').textContent = subParts.join(' · ');
  $('resCombo').textContent = tr(`${s.bestCombo}연속`);
  const rbtn = $('replayBtn');
  if (rbtn) rbtn.hidden = !lastReplay;

  const notes = [];
  if (out.earn.luck) notes.push(tr(`조각 모으기 +${out.earn.luck}`));
  if (out.earn.doubled) notes.push(tr('두 배'));
  if (s.revived) notes.push(tr('다시 한 번 사용'));
  $('resEarnNote').textContent = notes.join(' · ');
  const gains = $('resGains');
  gains.textContent = '';
  const gain = (text, n, cls) => {
    const li = el('li', cls, text);
    li.append(el('b', '', `+${n}`));
    gains.append(li);
  };
  if (out.total !== out.earn.total) gain(tr('이번 판'), out.earn.total);
  for (const m of out.missions) gain(tr(`임무 · ${m.text}`), m.reward);
  if (out.dailyFirst) gain(tr('오늘의 판 첫 도전'), out.dailyFirst);
  if (out.duelWin) gain(tr('도전 승리'), out.duelWin);
  if (out.rankUp) gain(tr(`등급 상승 · ${RANKS[out.rankUp.to].name}`), out.rankUp.reward, 'up');
  $('shareBtn').textContent = tr(mode === 'classic' ? '공유' : '도전장 보내기');

  hideBanner();
  show('result');
  refreshAdDouble();
  resultAt = performance.now();
  if (record) portal.happytime();
  if (record || out.rankUp) audio.record();
  if (out.total) setTimeout(() => audio.coins(Math.ceil(out.total / 40)), 450);

  const t0 = performance.now();
  const count = (now) => {
    const k = Math.min(1, (now - t0) / 700);
    const e = 1 - Math.pow(1 - k, 3);
    $('resScore').textContent = fmt(Math.round(s.score * e));
    $('resEarn').textContent = `+${fmt(Math.round(out.total * e))}`;
    if (k < 1 && !$('result').hidden) requestAnimationFrame(count);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('resScore').textContent = fmt(s.score);
    $('resEarn').textContent = `+${fmt(out.total)}`;
  } else {
    $('resScore').textContent = '0';
    $('resEarn').textContent = '+0';
    requestAnimationFrame(count);
  }
}

async function share() {
  const s = lastSummary;
  if (!s) return;
  const page = (typeof window !== 'undefined' && window.AseulNative?.home) || `${location.origin}${location.pathname}`;
  let text;
  let url = page;
  let copied = tr('기록을 복사했어요');
  if (game.mode === 'classic') {
    text = tr(`${FULL_NAME}\n${fmt(s.score)}점 · 스테이지 ${s.stage} · 스치기 ${s.grazes}회`);
  } else {
    // a duel link: the same board, and this run's score to beat
    url = `${page}?d=${encodeDuel({ seed: game.seed, score: s.score, name: store.name })}`;
    text = tr(`${NAME} 도전장 · ${store.name ? `${store.name}의 ` : ''}${fmt(s.score)}점을 넘어 보세요`);
    copied = tr('도전장 링크를 복사했어요');
  }
  try {
    if (navigator.share) await navigator.share({ title: tr(FULL_NAME), text, url });
    else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast(copied);
    }
  } catch (err) {
    if (err.name !== 'AbortError') toast(tr('공유하지 못했어요'));
  }
}

// ---------- ads: every one of them is the player's choice, except the rare one between runs ----------

const CONTINUE_MS = 7000;
const NO_REWARD = '끝까지 봐야 보상을 받아요';

ads.before = () => { audio.quiet(true); if (running) pause(); };
ads.after = () => { if (!portal.isMuted()) audio.quiet(false); };
ads.onReady = () => { refreshShopAd(); refreshAdDouble(); };

// The last life is gone. In classic, once per run, an ad can buy one more.
function gameOver() {
  if (game.mode === 'classic' && !continued && ads.ready && game.stage >= 2) offerContinue();
  else endGame();
}

function offerContinue() {
  running = false;
  portal.gameplayStop();
  hideBanner();
  $('contScore').textContent = tr(`${fmt(game.score)}점 · 스테이지 ${game.stage}`);
  $('contAdBtn').disabled = false;
  const bar = $('contBar');
  bar.style.animation = 'none';
  bar.style.animationPlayState = 'running';
  void bar.offsetWidth; // start the countdown bar over
  bar.style.animation = '';
  show('continue');
  continueLeft = CONTINUE_MS;
  continueAt = performance.now();
  continueTimer = setTimeout(giveUp, continueLeft);
}

function stopContinue() {
  clearTimeout(continueTimer);
  continueTimer = null;
  continueLeft = 0;
  hide('continue');
}

function giveUp() {
  if ($('continue').hidden) return;
  stopContinue();
  endGame();
}

async function watchContinue() {
  if (!continueTimer) return; // already watching, or the offer has run out
  clearTimeout(continueTimer);
  continueTimer = null;
  $('contAdBtn').disabled = true;
  const run = game;
  const seen = await ads.show();
  if (game !== run || screen !== 'game' || $('continue').hidden) return; // the player left meanwhile
  hide('continue');
  if (!seen) { toast(tr(NO_REWARD)); endGame(); return; }
  continued = true;
  wallet.ad.seen++;
  save();
  continueRun(game);
  renderer.onEvents([{ t: 'revive' }], game, performance.now());
  audio.revive();
  buildHud();
  updateHud();
  ads.prepare('run'); // another one, for the result screen
  resume();
}

// The result screen: an ad doubles the 조각 the run itself earned.
function refreshAdDouble() {
  const n = lastOut && !$('result').hidden ? adDoubleFor(lastOut) : 0;
  $('adDoubleBtn').hidden = !(n && ads.ready);
  if (n) $('adDoubleNum').textContent = `+${fmt(n)}`;
}

async function watchDouble() {
  const out = lastOut;
  const b = $('adDoubleBtn');
  if (!out || b.disabled) return;
  b.disabled = true;
  const seen = await ads.show();
  b.disabled = false;
  if (seen) {
    const n = claimAdDouble(wallet, out);
    save();
    if (n && out === lastOut && !$('result').hidden) {
      $('resEarn').textContent = `+${fmt(out.total)}`;
      const li = el('li', 'up', tr('광고 보너스 · 조각 2배'));
      li.append(el('b', '', `+${fmt(n)}`));
      $('resGains').append(li);
      flash($('resEarn'), 'pop');
      audio.coins(Math.ceil(n / 40));
    }
  } else {
    toast(tr(NO_REWARD));
    ads.prepare('run'); // let them try again
  }
  refreshAdDouble();
}

// The shop: a few free 조각 a day.
function refreshShopAd() {
  const left = adFreeLeft(wallet, todayKey());
  $('shopAd').hidden = !(ads.ready && left > 0);
  $('shopAdNote').textContent = tr(`오늘 ${left}번 남음`);
}

async function watchFree() {
  const b = $('shopAd');
  if (b.disabled) return;
  b.disabled = true;
  const seen = await ads.show();
  b.disabled = false;
  const n = seen ? claimAdFree(wallet, todayKey()) : 0;
  if (n) {
    save();
    audio.buy();
    refreshHome();
    flash($('shopWallet').parentElement, 'bump');
    toast(tr(`조각 +${n}`));
  } else if (!seen) toast(tr(NO_REWARD));
  if (adFreeLeft(wallet, todayKey()) > 0) ads.prepare('shop');
  renderShop();
}

// Starting a run from the home or result screen. Now and then (rarely: see ADS in config.js)
// a full-screen ad comes first.
async function launch(mode) {
  if (launching) return;
  if (ads.due && store.plays >= ADS.firstRuns) {
    launching = true;
    await ads.between('replay');
    launching = false;
  }
  startGame(mode);
}

// ---------- what happens on screen and in sound when the rules say so ----------

function handle(events, now) {
  if (!events.length) return;
  renderer.onEvents(events, game, now);
  let struck = false;
  let hit = false;
  const revived = events.some((e) => e.t === 'revive');
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || store.shake === false;
  for (const e of events) {
    switch (e.t) {
      case 'move': audio.move(); break;
      case 'bump': audio.bump(); break;
      case 'spawn': audio.warn(); audio.pulse(game.stage, game.lives === 1); break;
      case 'warn': audio.warn(); break;
      case 'strike': struck = true; break;
      case 'graze':
        audio.graze(e.tier, e.combo);
        grazeLabel = (isEn() ? ['','Graze','Close!','Clutch!!'] : ['','스치기!','아슬아슬!','간발의 차!'])[e.tier] + '  +' + fmt(e.gained);
        grazeUntil = now + 850;
        flash($('combo'), 'pop');
        if (e.tier === 3 && !calmMotion) freezeUntil = Math.max(freezeUntil, now + 36);
        break;
      case 'parry':
        audio.parry();
        flash($('combo'), 'pop');
        if (game.parries >= 2) portal.happytime();
        if (!calmMotion) freezeUntil = Math.max(freezeUntil, now + 52);
        break;
      case 'hit': {
        const pattern = events.find(s => s.t === 'strike' && (s.mask & (1 << game.pos)))?.name;
        lastStrike = isEn() ? (PATTERN_EN[pattern] || 'Danger tile') : (PATTERN_KO[pattern] || '위험 칸');
        hit = true; if (!revived) audio.hit(); flash(app, 'hurt'); flash($('lives'), 'hurt'); break; }
      case 'revive': audio.revive(); break;
      case 'block': audio.block(); break;
      case 'shield': audio.shield(); usedShield = true; break;
      case 'charge': audio.charge(); flash($('pips').children[e.charges - 1], 'pop'); break;
      case 'empty': audio.empty(); flash($('pips'), 'deny'); break;
      case 'drop': audio.drop(); break;
      case 'pickup': audio.pickup(e.kind); break;
      case 'clear': audio.clear(); portal.happytime(); pendingClear = e; break;
      case 'stage': {
        const c = pendingClear;
        pendingClear = null;
        const top = c ? tr(`통과 +${fmt(c.bonus)}${c.perfect ? ' · 무피격 2배' : ''}${c.healed ? ' · 목숨 +1' : ''} · 조각 +${c.shards}`) : '';
        const sub = e.fresh
          ? tr(`새 패턴 · ${PATTERN_KO[e.fresh]}`)
          : tr(e.stage === RULES.healUntil + 1 ? '이제부터 목숨이 돌아오지 않습니다' : '더 빠르게');
        banner(top, tr(`스테이지 ${e.stage}`), sub, 1500);
        if (game.mode === 'classic' && e.stage > 1 && (e.stage - 1) % 3 === 0) openPact();
        break;
      }
      case 'over': gameOver(); break;
      default: break;
    }
  }
  if (struck && !hit) audio.strike();
}

function hintFor(g) {
  if (ended) return '';
  if (practice) return coarse ? (isEn() ? 'Swipe to dodge · Tap to shield' : '밀어서 회피 · 탭으로 방패') : (isEn() ? 'Hold a key to keep moving · Space to shield' : '꾹 눌러 연속 이동 · 스페이스로 방패');
  if (performance.now() < grazeUntil) return grazeLabel;
  if (teach) {
    if (g.moves < 3) return tr(coarse ? '화면을 밀어서 한 칸씩 움직이세요' : 'WASD 또는 방향키로 한 칸씩 이동하세요');
    if (g.grazes[1] + g.grazes[2] + g.grazes[3] < 2) return tr('빨간 칸이 다 차기 직전에 피하면 점수가 큽니다');
    if (!usedShield && g.charges > 0 && g.stage >= 2) return tr(coarse ? '위험할 땐 화면을 톡 — 방패' : '위험할 땐 스페이스 — 방패');
  }
  if (g.mode === 'duel') {
    const who = duel.name || '친구';
    return tr(g.score > duel.score ? `${who}의 기록을 넘었어요!` : `${who}의 기록까지 ${fmt(duel.score - g.score + 1)}점`);
  }
  if (g.slow > 0) return tr('느리게 — 지금이 기회');
  return '';
}

function updateHud() {
  const g = game;
  if (shownScore !== g.score) {
    shownScore = shownScore < 0 ? g.score : shownScore + Math.ceil((g.score - shownScore) * 0.3);
    set($('score'), 'text', fmt(shownScore));
  }
  set($('stagePill'), 'text', tr(`스테이지 ${g.stage}`));
  const stPct = g.phase === 'rest' ? 0 : g.phase === 'drain' ? 100 : Math.min(100, Math.round((g.stageTick / RULES.stageTicks) * 100));
  set($('stageFill'), 'width', `${stPct}%`);
  const mult = 1 + Math.min(g.combo, RULES.comboCap) * 0.1;
  set($('combo'), 'text', g.combo >= 2 ? tr(`${g.combo}연속 · 다음 ×${mult.toFixed(1)}`) : '');
  const lives = $('lives').children;
  for (let i = 0; i < lives.length; i++) lives[i].classList.toggle('off', i >= g.lives);
  const pips = $('pips').children;
  for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < g.charges);
  set($('gaugeFill'), 'width', `${g.charges >= g.maxCharges ? 100 : Math.min(100, g.gauge)}%`);
  if (!coarse) set($('shieldHint'), 'text', 'SPACE');
  set($('shieldHint'), 'on', g.charges > 0 && g.shield === 0);
  if (set($('runShards'), 'text', fmt(g.shards)) && g.shards) flash($('runShards').parentElement, 'pop');
  set($('hint'), 'text', hintFor(g));
}

// ---------- main loop ----------

function startReplay() {
  if (!lastReplay) return;
  audio.wake();
  audio.ui();
  hide('result');
  const g = newGame({ mode: lastReplay.mode, seed: lastReplay.seed, dayKey: lastReplay.dayKey });
  replayState = { game: g, inputs: lastReplay.inputs, idx: 0, acc: 0 };
  renderer.reset(g);
  shownScore = -1;
  set($('hint'), 'text', tr('리플레이 재생 중 (1.5×) · 화면을 누르면 결과로 돌아갑니다'));
  last = performance.now();
}

function stopReplay() {
  if (!replayState) return;
  replayState = null;
  renderer.reset(game);
  updateHud();
  show('result');
}

// Moves the game (or the home screen demo) forward to `now` and draws it.
function advance(now) {
  if (now < last) return; // a stale frame: the clock has already moved past it
  const dt = Math.min(100, now - last);
  last = now;

  if (screen === 'game' && replayState) {
    const rs = replayState;
    rs.acc += dt * 1.5; // crisp 1.5x replay playback
    while (rs.acc >= TICK && !rs.game.over) {
      rs.acc -= TICK;
      let inp = undefined;
      if (rs.idx < rs.inputs.length && rs.inputs[rs.idx].tick === rs.game.tick) inp = rs.inputs[rs.idx++];
      renderer.onEvents(step(rs.game, inp), rs.game, now, false);
    }
    const prevGame = game;
    game = rs.game;
    updateHud();
    set($('hint'), 'text', tr('리플레이 재생 중 (1.5×) · 화면을 누르면 결과로 돌아갑니다'));
    game = prevGame;
    renderer.draw(rs.game, now, rs.acc / TICK);
    if (rs.game.over) stopReplay();
  } else if (screen === 'game') {
    if (running && !practice && now >= freezeUntil) {
      acc += dt;
      while (acc >= TICK && running && now >= freezeUntil) {
        acc -= TICK;
        if (heldKey && game.tick >= repeatAt && !queue.length && game.moveCd === 0) {
          queue.push(KEYS[heldKey]);
          repeatAt = game.tick + Math.round(TPS * .15);
        }
        const move = game.moveCd === 0 && queue.length ? queue.shift() : null;
        if (recorder) recorder.add(game.tick, move, tapQueued);
        handle(step(game, { move, tap: tapQueued }), now);
        tapQueued = false;
      }
      updateHud();
    }
    renderer.draw(game, now, running && now >= freezeUntil ? acc / TICK : 0);
  } else {
    demoAcc += dt;
    while (demoAcc >= TICK) {
      demoAcc -= TICK;
      renderer.onEvents(step(demo, demoBot(demo)), demo, now, true);
      if (demo.over || demo.stage > 6) resetDemo();
    }
    renderer.draw(demo, now, demoAcc / TICK);
  }
}

function frame(now) {
  advance(now);
  requestAnimationFrame(frame);
}

// ---------- input ----------

function pushMove(dir) {
  if (!running) return;
  audio.wake();
  if (practice) {
    practice = false;
    last = performance.now();
    banner('', tr('스테이지 1'), tr(PATTERN_TIP.line), 850);
  }
  if (queue.length < 2) queue.push(dir);
}

function doTap() {
  if (!running) return;
  audio.wake();
  if (practice) {
    banner(isEn() ? 'Practice shield · No charge used' : '방패 연습 · 횟수는 그대로예요', '◇',
      coarse ? (isEn() ? 'Now swipe to move' : '이제 밀어서 이동하세요') : (isEn() ? 'Now use WASD or arrows' : 'WASD 또는 방향키로 이동하세요'), 0);
    flash($('pips'), 'pop');
    return;
  }
  tapQueued = true;
}

let ptr = null;
let tapPtr = null;
app.addEventListener('pointerdown', (e) => {
  if (replayState) { stopReplay(); return; }
  if (screen !== 'game' || e.target.closest('button, .sheet')) return;
  if (ptr) {
    // Allow a second-finger quick tap to trigger Shield without breaking an active swipe.
    if (!tapPtr) tapPtr = { id: e.pointerId, at: performance.now(), x: e.clientX, y: e.clientY };
    return;
  }
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), dir: null };
  try { app.setPointerCapture(e.pointerId); } catch { /* not all pointers can be captured */ }
});
app.addEventListener('pointermove', (e) => {
  if (tapPtr && e.pointerId === tapPtr.id) {
    if (Math.hypot(e.clientX - tapPtr.x, e.clientY - tapPtr.y) > SWIPE_PX) tapPtr = null;
    return;
  }
  if (!ptr || e.pointerId !== ptr.id) return;
  // One swipe is one cell, however long it is: going on in the same direction only drags the
  // starting point along. Turning (or coming back) with the finger still down is the next cell.
  if (ptr.dir) {
    const [ax, ay] = DIRS[ptr.dir];
    if (ax && (e.clientX - ptr.x) * ax > 0) ptr.x = e.clientX;
    if (ay && (e.clientY - ptr.y) * ay > 0) ptr.y = e.clientY;
  }
  const dx = e.clientX - ptr.x;
  const dy = e.clientY - ptr.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < (ptr.dir ? TURN_PX : SWIPE_PX)) return;
  ptr.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
  pushMove(ptr.dir);
  ptr.x = e.clientX;
  ptr.y = e.clientY;
});
app.addEventListener('pointerup', (e) => {
  if (tapPtr && e.pointerId === tapPtr.id) {
    if (performance.now() - tapPtr.at < TAP_MS) doTap();
    tapPtr = null;
    return;
  }
  if (!ptr || e.pointerId !== ptr.id) return;
  if (!ptr.dir && performance.now() - ptr.at < TAP_MS) doTap();
  ptr = null;
});
app.addEventListener('pointercancel', (e) => {
  if (tapPtr && e.pointerId === tapPtr.id) { tapPtr = null; return; }
  if (ptr && e.pointerId === ptr.id) ptr = null;
});
app.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keyup', e => {
  if (e.code === heldKey) heldKey = '';
});
window.addEventListener('blur', () => {
  clearInput();
  if (running || countTimer !== null) pause();
});
window.addEventListener('keydown', (e) => {
  if (e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement && e.target.type === 'text') {
    if (e.code === 'Enter' || e.code === 'Escape') e.target.blur();
    return; // typing a name
  }
  const act = e.code === 'Space' || e.code === 'Enter';
  if (replayState) {
    if (e.code === 'Escape' || act) { stopReplay(); e.preventDefault(); }
    return;
  }
  if (screen === 'game' && !anySheet()) {
    if (KEYS[e.code]) {
      if (!e.repeat && running) {
        heldKey = e.code;
        repeatAt = game.tick + Math.round(TPS * .3);
        pushMove(KEYS[e.code]);
      }
      e.preventDefault();
    }
    else if (act) { if (!e.repeat) doTap(); e.preventDefault(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') pause();
  } else if (!$('pause').hidden) {
    if (e.code === 'Escape' || e.code === 'KeyP' || act) { resume(); e.preventDefault(); }
  } else if (!$('result').hidden) {
    if (act && !e.repeat && performance.now() - resultAt > 600) { launch(game.mode); e.preventDefault(); }
  } else if (screen === 'home' && !anySheet() && act && !e.repeat) {
    launch('classic');
    e.preventDefault();
  } else if (e.code === 'Escape') {
    for (const id of ['how', 'settings', 'shop', 'rank', 'missions', 'duel']) hide(id);
  }
});

$('playBtn').addEventListener('click', () => launch('classic'));
$('dailyBtn').addEventListener('click', () => launch('daily'));
$('rankPlayBtn').addEventListener('click', () => startGame('daily'));
$('duelGoBtn').addEventListener('click', () => startGame('duel'));
$('rankBtn').addEventListener('click', () => openRank('daily'));
$('rankChip').addEventListener('click', () => openRank('mine'));
$('walletChip').addEventListener('click', () => openShop());
$('shopBtn').addEventListener('click', () => openShop());
$('missionBtn').addEventListener('click', openMissions);
$('howBtn').addEventListener('click', () => { audio.wake(); audio.ui(); show('how'); });
$('settingsBtn').addEventListener('click', () => { audio.wake(); audio.ui(); $('nameInput').value = store.name; show('settings'); });
$('pauseBtn').addEventListener('click', pause);
$('resumeBtn').addEventListener('click', resume);
$('restartBtn').addEventListener('click', () => startGame(game.mode));
$('quitBtn').addEventListener('click', goHome);
$('againBtn').addEventListener('click', () => launch(game.mode));
$('contAdBtn').addEventListener('click', watchContinue);
$('contNoBtn').addEventListener('click', giveUp);
$('pactSkipBtn').addEventListener('click', () => { audio.ui(); hide('pact'); last = performance.now(); running = true; portal.gameplayStart(); });
$('adDoubleBtn').addEventListener('click', watchDouble);
$('shopAd').addEventListener('click', watchFree);
$('homeBtn').addEventListener('click', goHome);
$('shareBtn').addEventListener('click', share);
$('replayBtn').addEventListener('click', startReplay);
$('nameInput').addEventListener('input', (e) => { store.name = cleanName(e.target.value); save(); });
$('nameInput').addEventListener('blur', (e) => { e.target.value = store.name; });

for (const b of document.querySelectorAll('[data-close]')) {
  b.addEventListener('click', () => { audio.ui(); b.closest('.sheet').hidden = true; });
}
for (const box of document.querySelectorAll('[data-set]')) {
  box.addEventListener('change', () => {
    store[box.dataset.set] = box.checked;
    save();
    syncToggles();
    audio.wake();
    audio.ui();
    if (box.dataset.set === 'vibe' && box.checked) audio.buzz([16, 24, 20]);
  });
}
for (const b of document.querySelectorAll('[data-theme-set]')) {
  b.addEventListener('click', () => {
    store.theme = b.dataset.themeSet;
    save();
    applyTheme();
    audio.wake();
    audio.ui();
  });
}
for (const b of document.querySelectorAll('[data-lang-set]')) {
  b.addEventListener('click', () => {
    const next = b.dataset.langSet;
    if (next === getLang()) return;
    setLang(next);
    syncLangUi();
    audio.wake();
    audio.ui();
  });
}
if ($('langBtn')) {
  $('langBtn').addEventListener('click', () => {
    setLang(isEn() ? 'ko' : 'en');
    syncLangUi();
    audio.wake();
    audio.ui();
  });
}

lightMedia.addEventListener('change', applyTheme);
window.addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    if (continueTimer) {
      clearTimeout(continueTimer);
      continueTimer = null;
      continueLeft = Math.max(0, continueLeft - (performance.now() - continueAt));
      $('contBar').style.animationPlayState = 'paused';
    }
  } else {
    if (!$('continue').hidden && !continueTimer && continueLeft > 0) {
      continueAt = performance.now();
      $('contBar').style.animationPlayState = 'running';
      continueTimer = setTimeout(giveUp, continueLeft);
    }
    if (screen === 'home') { checkAttendance(); refreshHome(); } // a new day may have started
  }
});

// ---------- start ----------

applyDom(document);
syncLangSeg();
applyTheme();
syncToggles();
resetDemo();
checkAttendance();
refreshHome();
setScreen('home');
checkIncoming();
requestAnimationFrame(frame);
portal.init().then(() => portal.loadingFinished());
flushPending();          // a run that could not be sent last time
loadBoard(todayKey());

window.addEventListener('aseul:back', () => {
  for (const id of ['how', 'settings', 'shop', 'rank', 'missions', 'duel']) {
    if (!$(id).hidden) { hide(id); return; }
  }
  if (!$('pact').hidden || !$('continue').hidden) return;
  if (!$('pause').hidden) { resume(); return; }
  if (!$('result').hidden) { hide('result'); setScreen('home'); refreshHome(); return; }
  if (screen === 'game' && (running || countTimer !== null) && !ended) { pause(); return; }
});

if ('serviceWorker' in navigator && !window.AseulNative && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => {});

// A handle for checking things from the browser console while developing.
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.__aseul = {
    get game() { return game; }, get running() { return running; }, store, wallet,
    startGame, pushMove, doTap, advance, save, refreshHome, openShop, openRank, openMissions, applyTheme, ads,
    portal, getLang, setLang: (code) => { setLang(code); syncLangUi(); },
  };
}
