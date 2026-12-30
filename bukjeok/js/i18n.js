// 북적 — lightweight extensible localization engine (ko / en, pluggable for future languages).
import EN from './lang/en.js';

const STORAGE_KEY = 'bukjeok:lang';
const PACKS = { en: EN };
const SUPPORTED = new Set(['ko', ...Object.keys(PACKS)]);
const HANGUL = /[\uac00-\ud7a3\u3130-\u318f]/;

function detectLang() {
  if (typeof window === 'undefined') return 'ko';
  try {
    const q = new URLSearchParams(window.location?.search || '').get('lang')?.toLowerCase();
    if (q && SUPPORTED.has(q)) return q;
  } catch { /* ignore */ }
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY)?.toLowerCase();
    if (saved && SUPPORTED.has(saved)) return saved;
  } catch { /* storage blocked */ }
  try {
    const nav = (window.navigator?.language || '').toLowerCase();
    return nav.startsWith('ko') ? 'ko' : 'en';
  } catch { /* ignore */ }
  return 'ko';
}

let currentLang = detectLang();

export const getLang = () => currentLang;
export const isEn = () => currentLang === 'en';

export function setLang(code) {
  const next = typeof code === 'string' && SUPPORTED.has(code.toLowerCase()) ? code.toLowerCase() : 'ko';
  currentLang = next;
  if (typeof window !== 'undefined') {
    try { window.localStorage?.setItem(STORAGE_KEY, next); } catch { /* storage blocked */ }
  }
  return currentLang;
}

export function trKey(key, fallback = '') {
  if (currentLang === 'ko') return fallback;
  const pack = PACKS[currentLang];
  if (pack?.keys && Object.prototype.hasOwnProperty.call(pack.keys, key)) return pack.keys[key];
  return tr(fallback);
}

export function tr(str) {
  if (typeof str !== 'string' || !str || currentLang === 'ko') return str;
  const pack = PACKS[currentLang];
  if (!pack) return str;
  if (Object.prototype.hasOwnProperty.call(pack.exact, str)) return pack.exact[str];
  for (const [re, rep] of pack.patterns) {
    if (re.test(str)) {
      const out = typeof rep === 'function' ? str.replace(re, (...a) => rep(...a, tr)) : str.replace(re, rep);
      if (out !== str) return out;
    }
  }
  return str;
}

// Compact English number & duration formatting (used by core.js when isEn() is true).
const EN_UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];

export function fmtNum(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return '-' + fmtNum(-n);
  if (n < 1000) return Math.floor(n).toLocaleString('en-US');
  let u = Math.min(EN_UNITS.length - 1, Math.floor(Math.log10(n) / 3));
  let x = n / 1000 ** u;
  if (x >= 1000 && u < EN_UNITS.length - 1) { u++; x = n / 1000 ** u; }
  if (x < 1 && u > 0) { u--; x = n / 1000 ** u; }
  const digits = x < 10 ? 2 : x < 100 ? 1 : 0;
  const cut = Math.floor(x * 10 ** digits) / 10 ** digits;
  return cut.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + EN_UNITS[u];
}

export function fmtTimeEn(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s > 0 && m < 10 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

// Preserves original Korean DOM strings for instant, lossless live language switching.
const origText = new WeakMap();
const origAttr = new WeakMap();
const SKIP_TEXT_IDS = new Set([
  'list', 'toasts', 'sheet', 'coins', 'rate', 'rumorText',
  'goalText', 'goalReward', 'boostText', 'bustleTag', 'bustleText', 'amountBtn',
]);
const SKIP_ATTR_CONTAINERS = new Set(['list', 'toasts', 'sheet']);
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];

function shouldSkipText(node) {
  let cur = node.parentElement;
  while (cur) {
    if (cur.tagName === 'SCRIPT' || cur.tagName === 'STYLE') return true;
    if (cur.id && SKIP_TEXT_IDS.has(cur.id)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function insideDynamicContainer(el) {
  let cur = el;
  while (cur) {
    if (cur.id && SKIP_ATTR_CONTAINERS.has(cur.id)) return true;
    cur = cur.parentElement;
  }
  return false;
}

export function applyDom(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  if (doc?.documentElement) doc.documentElement.lang = currentLang;

  // Document title & meta description (when applying to whole document)
  if (root === doc) {
    const titleEl = doc.querySelector('title');
    if (titleEl) {
      if (!origText.has(titleEl)) origText.set(titleEl, titleEl.textContent);
      const koTitle = origText.get(titleEl);
      const key = titleEl.dataset?.i18nKey;
      doc.title = key ? trKey(key, koTitle) : tr(koTitle);
    }
    const metaDesc = doc.querySelector('meta[name="description"]');
    if (metaDesc) {
      let map = origAttr.get(metaDesc);
      if (!map) { map = { content: metaDesc.getAttribute('content') || '' }; origAttr.set(metaDesc, map); }
      metaDesc.setAttribute('content', tr(map.content));
    }
  }

  const container = root === doc ? doc.body : root;
  if (!container) return;

  // Walk text nodes
  const walker = doc.createTreeWalker(container, 4 /* NodeFilter.SHOW_TEXT */);
  let node;
  while ((node = walker.nextNode())) {
    if (shouldSkipText(node)) continue;
    if (!origText.has(node)) {
      if (!HANGUL.test(node.nodeValue || '') && !node.parentElement?.dataset?.i18nKey) continue;
      origText.set(node, node.nodeValue);
    }
    const raw = origText.get(node);
    const parentKey = node.parentElement?.dataset?.i18nKey;
    if (parentKey) {
      node.nodeValue = trKey(parentKey, raw);
    } else {
      const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
      node.nodeValue = m ? m[1] + tr(m[2]) + m[3] : tr(raw);
    }
  }

  // Walk attributes
  const els = container.querySelectorAll ? container.querySelectorAll('*') : [];
  for (const el of els) {
    if (insideDynamicContainer(el)) continue;
    for (const attr of ATTRS) {
      if (!el.hasAttribute(attr)) continue;
      let map = origAttr.get(el);
      if (!map) { map = {}; origAttr.set(el, map); }
      if (!(attr in map)) {
        const val = el.getAttribute(attr) || '';
        if (!HANGUL.test(val)) continue;
        map[attr] = val;
      }
      el.setAttribute(attr, tr(map[attr]));
    }
  }
}
