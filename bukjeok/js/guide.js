// The guide: tap the goal memo and it points at what to press next, one step at a time.
// nextStep() decides (rules only, so it can be tested); Guide draws the line, the ring and the note.
import * as C from './core.js';
import { tr } from './i18n.js';

const TABS = { stalls: '가게', alley: '골목', move: '새 골목' };
const n0 = (x) => Math.floor(x).toLocaleString('ko-KR');

// Hangul endings: 을/를 after a word.
export function eul(word) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return `${word}${c >= 0 && c < 11172 && c % 28 ? '을' : '를'}`;
}

// A step on a page of the list: first the tab, if another page is open.
const page = (ui, tab, step, why = '') => (ui.tab === tab ? step : { at: { tab }, text: `${why}「${TABS[tab]}」 탭을 눌러요` });

// The open stall with the longest line: that is where a helping hand counts.
function busiest(g) {
  let best = -1;
  g.stalls.forEach((s, i) => { if (s.open && (best < 0 || s.q.length > g.stalls[best].q.length)) best = i; });
  return best;
}

const name = (g, i) => C.stallName(g, i);
const buyers = {
  taste: { cost: (g, i) => C.tasteCost(i, g.stalls[i].taste), up: (s) => { s.taste++; }, label: (g, i) => `${name(g, i)} 맛` },
  speed: { cost: (g, i) => C.speedCost(i, g.stalls[i].speed), up: (s) => { s.speed++; }, label: (g, i) => `${name(g, i)} 손놀림`, max: (g, i) => g.stalls[i].speed >= C.RULES.speedMax },
  seats: { cost: (g, i) => C.seatsCost(i, g.stalls[i].seats), up: (s) => { s.seats++; }, label: (g, i) => `${name(g, i)} 줄 자리`, max: (g, i) => g.stalls[i].seats >= C.RULES.seatsMax },
};

// Something affordable that earns its price back well within `wait` seconds. Keeps to the last pick while it is still good.
export function invest(g, wait, ui = {}) {
  const base = C.estimateRate(g), picks = [];
  const weigh = (act, arg, cost, after, label) => {
    if (cost > g.coins) return;
    const gain = C.estimateRate(after) - base;
    if (gain > 0 && cost / gain < wait / 2) picks.push({ act, arg, label, id: `${act}:${arg}`, score: gain / cost });
  };
  g.stalls.forEach((s, i) => {
    if (!s.open) return;
    for (const act of Object.keys(buyers)) {
      const b = buyers[act];
      if (b.max?.(g, i)) continue;
      const stalls = g.stalls.map((x, k) => (k === i ? { ...x } : x));
      b.up(stalls[i]);
      weigh(act, i, b.cost(g, i), { ...g, stalls }, b.label(g, i));
    }
  });
  for (const key of ['sign', 'mood']) if (g.ups[key] < C.UPS[key].max) weigh('up', key, C.upCost(key, g.ups[key]), { ...g, ups: { ...g.ups, [key]: g.ups[key] + 1 } }, C.UPS[key].name);
  picks.sort((a, b) => b.score - a.score);
  const kept = picks.find((p) => p.id === ui.kept);
  return kept && kept.score > picks[0].score * 0.6 ? kept : picks[0] ?? null;
}

// Pointing at a button that buys something.
function press(g, ui, act, arg, text, why) {
  if (act === 'taste' && ui.tab === 'stalls' && ui.amount > 1) {
    let cost = 0;
    for (let k = 0; k < ui.amount; k++) cost += C.tasteCost(arg, g.stalls[arg].taste + k);
    if (cost > g.coins) return { at: { id: 'amountBtn' }, text: `×${ui.amount}은 아직 비싸요. 여기를 눌러 바꿔요` };
  }
  return page(ui, act === 'up' ? 'alley' : 'stalls', { at: { act, arg }, text }, why);
}

// Buying, or what to do while the purse is short.
function buy(g, ui, act, arg, cost, text) {
  if (g.coins >= cost) return press(g, ui, act, arg, text);
  const short = cost - g.coins, rate = C.estimateRate(g), wait = rate > 0 ? short / rate : Infinity;
  if (wait > 45) {
    const p = invest(g, wait, ui);
    if (p) return { ...press(g, ui, p.act, p.arg, `${C.fmt(short)} 모자라요. 먼저 ${eul(p.label)} 올려 벌이를 키워요`, `${C.fmt(short)} 모자라요. 먼저 ${eul(p.label)} 올리게 `), kept: p.id };
  }
  const i = busiest(g);
  if (wait <= 180 && i >= 0) return { at: { stall: i }, wait: true, text: `${C.fmt(short)} 모자라요 (약 ${C.fmtTime(Math.max(1, wait))}). 가게를 톡톡 눌러 거들면 빨라져요` };
  return press(g, ui, act, arg, Number.isFinite(wait) ? `${C.fmt(short)} 더 모으면 살 수 있어요 (약 ${C.fmtTime(wait)})` : `${C.fmt(short)} 더 모으면 살 수 있어요`);
}

// Stalls open in order, so a far one starts with the first empty plot.
function openUp(g, ui, i) {
  const k = g.stalls.findIndex((s) => !s.open);
  return buy(g, ui, 'open', k, C.openCost(g, k), k === i ? `여기를 눌러 ${name(g, k)} 가게를 열어요` : `${name(g, i)}까지 가려면 ${name(g, k)}부터 열어요`);
}

// Making the alley earn more: for goals that only time and customers can finish.
function grow(g, ui, why) {
  const k = g.stalls.findIndex((s) => !s.open);
  if (k >= 0 && g.coins >= C.openCost(g, k)) return press(g, ui, 'open', k, `${why} ${name(g, k)} 가게를 열어요`, `${why} 가게를 새로 열게 `);
  const p = invest(g, 1200, ui);
  if (p) return { ...press(g, ui, p.act, p.arg, `${why} ${eul(p.label)} 올려요`, `${why} ${eul(p.label)} 올리게 `), kept: p.id };
  return null;
}

const helping = (g, text) => ({ at: { stall: Math.max(0, busiest(g)) }, wait: true, text });

// ui: { tab, amount, kept }. Returns { at, text, wait?, kept? }; `at` names what to point at:
// { goal } the memo, { tab }, { id } an element, { act, arg } a button in the list, { stall } or { bus } in the alley.
export function nextStep(g, ui) {
  const goal = C.currentGoal(g), p = C.goalProgress(g, goal), left = p.need - p.cur, i = goal.stall;
  if (p.done) return { at: { goal: true }, text: '다 했어요! 쪽지를 눌러 상금을 받아요' };
  const more = left > 1 ? ` (${n0(left)}번 남음)` : '';
  switch (goal.kind) {
    case 'open': return openUp(g, ui, i);
    case 'taste': case 'speed': case 'seats':
      if (!g.stalls[i].open) return openUp(g, ui, i);
      return buy(g, ui, goal.kind, i, buyers[goal.kind].cost(g, i), `여기를 눌러 ${eul(buyers[goal.kind].label(g, i))} 올려요${more}`);
    case 'up': return buy(g, ui, 'up', goal.key, C.upCost(goal.key, g.ups[goal.key]), `여기를 눌러 ${eul(C.UPS[goal.key].name)} 올려요${more}`);
    case 'taps': {
      const k = busiest(g);
      return g.stalls[k].q.length ? { at: { stall: k }, text: `줄 선 손님이 있을 때 가게를 톡톡 눌러요${more}` } : helping(g, '손님이 줄을 서면 이 가게를 눌러요');
    }
    case 'boosts':
      if (g.boostCd <= 0) return { at: { id: 'boostBtn' }, text: `호객 단추를 눌러요${more}` };
      return { at: { id: 'boostBtn' }, wait: true, text: `${Math.ceil(g.boostCd)}초 뒤에 다시 누를 수 있어요${more}` };
    case 'bus':
      if (g.stalls.filter((s) => s.open).length < 2) return openUp(g, ui, 1);
      if (g.bus) return { at: { bus: true }, text: '버스가 왔어요! 얼른 눌러 맞이해요' };
      return { at: { bus: true }, wait: true, text: g.busLeft > 0 ? '단체 손님이 내리는 중이에요. 버스는 또 와요' : `약 ${C.fmtTime(Math.max(1, g.busIn))} 뒤 버스가 여기 서요. 오면 눌러요` };
    case 'move': {
      if (C.canMove(g)) return page(ui, 'move', { at: { act: 'move' }, text: `여기를 눌러 새 골목으로 옮겨요${more}` });
      const open = C.openStalls(g).length, all = g.stalls.length;
      const why = open < all ? `가게 ${open}/${all}개. 모두 열어야 이사해요.` : `소문 ${n0(C.rumorGain(g))}/${C.RULES.rumorNeed}.`;
      return grow(g, ui, why) ?? helping(g, `${why} 가게를 눌러 거들며 돈을 더 벌어요`);
    }
    default: {                                                             // served, vip, more: customers have to come
      if (g.bus) return { at: { bus: true }, text: '버스를 눌러 단체 손님을 받아요' };
      if (g.boostCd <= 0) return { at: { id: 'boostBtn' }, text: '호객 단추를 누르면 손님이 몰려와요' };
      if (goal.kind === 'vip' && g.ups.vip < C.UPS.vip.max && g.coins >= C.upCost('vip', g.ups.vip)) return press(g, ui, 'up', 'vip', `${eul(C.UPS.vip.name)} 올리면 금빛 손님이 자주 와요`, `${eul(C.UPS.vip.name)} 올리게 `);
      for (const key of ['sign', 'mood']) if (g.ups[key] < C.UPS[key].max && g.coins >= C.upCost(key, g.ups[key])) return press(g, ui, 'up', key, `${eul(C.UPS[key].name)} 올리면 손님이 늘어요`, `${eul(C.UPS[key].name)} 올리게 `);
      return helping(g, `${goal.kind === 'vip' ? '금빛 손님' : '손님'} ${n0(left)}명 남았어요. 가게를 눌러 거들면 빨라져요`);
    }
  }
}

const SVG = 'http://www.w3.org/2000/svg';
const node = (tag, cls) => { const e = document.createElementNS(SVG, tag); e.setAttribute('class', cls); return e; };
const IDLE = 40;                      // seconds on one step before the guide folds itself away

export class Guide {
  // find(at) gives the element or the screen rectangle that a step points at.
  constructor(app, memo, find) {
    Object.assign(this, { app, memo, find, on: false, step: null, key: '', age: 0, lost: 0 });
    this.box = document.createElement('div'); this.box.className = 'guide'; this.box.hidden = true;
    this.svg = node('svg', '');
    this.under = node('path', 'g-under'); this.line = node('path', 'g-line'); this.ring = node('rect', 'g-ring'); this.tip = node('path', 'g-tip');
    this.svg.append(this.under, this.line, this.ring, this.tip);
    this.note = document.createElement('div'); this.note.className = 'g-note'; this.note.setAttribute('role', 'status');
    this.box.append(this.svg, this.note);
    app.append(this.box);
  }

  start() { this.on = true; this.step = null; this.key = ''; this.age = 0; this.memo.classList.add('guiding'); }
  stop() { this.on = false; this.box.hidden = true; this.memo.classList.remove('guiding'); }

  // Decides the step again; called whenever the screen's numbers are refreshed.
  update(g, tab, amount) {
    if (!this.on) return;
    this.step = nextStep(g, { tab, amount, kept: this.step?.kept });
    const key = JSON.stringify(this.step.at);
    if (key !== this.key) { this.key = key; this.age = 0; this.lost = 9; }
    const text = tr(this.step.text);
    if (this.note.textContent !== text) this.note.textContent = text;
    this.box.classList.toggle('waiting', !!this.step.wait);
  }

  // Follows the target every frame: lists scroll and the alley's camera moves.
  draw(dt) {
    if (!this.on || !this.step) return;
    this.age += dt;
    if (this.age > IDLE) { this.stop(); return; }
    const to = this.find(this.step.at);
    if (!to) { this.box.hidden = true; return; }
    this.box.hidden = false;
    const A = this.app.getBoundingClientRect(), list = to instanceof Element && to.closest('.list');
    let r = to instanceof Element ? to.getBoundingClientRect() : to;
    if (list) {
      const L = list.getBoundingClientRect(), mid = r.top + r.height / 2;
      if (mid < L.top + 12 || mid > L.bottom - 12) {
        this.lost += dt;
        if (this.lost > 1.5) { this.lost = 0; to.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        r = { left: r.left, width: r.width, top: Math.max(L.top + 4, Math.min(L.bottom - 14, r.top)), height: 10 };
      }
    }
    const x = r.left - A.left, y = r.top - A.top, w = r.width, h = r.height, cx = x + w / 2, M = this.memo.getBoundingClientRect();
    const mx = M.left - A.left + M.width * 0.3, my = M.bottom - A.top + 3;
    const nw = this.note.offsetWidth, nh = this.note.offsetHeight, above = y - nh - 26 > my + 6;
    const nx = Math.max(8, Math.min(A.width - nw - 8, cx - nw / 2)), ny = above ? y - nh - 24 : y + h + 24;
    this.note.style.transform = `translate(${nx.toFixed(1)}px, ${ny.toFixed(1)}px)`;
    const set = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); };
    set(this.ring, { x: x - 5, y: y - 5, width: w + 10, height: h + 10, rx: 7 });
    const tx = Math.max(nx + 14, Math.min(nx + nw - 14, cx));
    set(this.tip, { d: above ? `M${tx - 8} ${y - 24}h16l-8 15z` : `M${tx - 8} ${y + h + 24}h16l-8 -15z` });
    const d = above ? `M${mx} ${my}C${mx} ${my + (ny - my) * 0.5} ${tx} ${my + (ny - my) * 0.4} ${tx} ${ny}` : '';
    set(this.under, { d }); set(this.line, { d });
  }
}
