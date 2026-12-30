// js/i18n.js — lightweight, extensible localization engine for Itsem (잇셈).
// Default language in Node tests (no window) is 'ko' so existing test suites stay untouched.
// Adding a new language only requires adding a pack in js/lang/<code>.js and registering it.

import en from './lang/en.js';

const STORAGE_KEY = 'itsem:lang';
const PACKS = { en };
const ATTRS = ['aria-label', 'placeholder', 'title'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);

const textMeta = new WeakMap(); // Text node -> { ko, last }
const attrMeta = new WeakMap(); // Element -> Map<attrName, { ko, last }>
const listeners = new Set();

function normalize(code) {
  if (typeof code !== 'string') return null;
  const c = code.trim().toLowerCase().slice(0, 2);
  if (c === 'ko' || Object.prototype.hasOwnProperty.call(PACKS, c)) return c;
  return null;
}

function detectLang() {
  if (typeof window === 'undefined') return 'ko';
  try {
    const q = new URLSearchParams((window.location && window.location.search) || '').get('lang');
    const fromQuery = normalize(q);
    if (fromQuery) return fromQuery;
  } catch { /* ignore */ }
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    const fromStore = normalize(saved);
    if (fromStore) return fromStore;
  } catch { /* storage unavailable (e.g. incognito / Poki sandbox) */ }
  try {
    const raw = (typeof navigator !== 'undefined' && (navigator.language || (Array.isArray(navigator.languages) && navigator.languages[0]))) || '';
    return raw.toLowerCase().startsWith('ko') ? 'ko' : 'en';
  } catch {
    return 'en';
  }
}

let currentLang = detectLang();

export function registerPack(pack) {
  if (!pack || typeof pack.code !== 'string' || !pack.code) return;
  PACKS[pack.code.toLowerCase().slice(0, 2)] = pack;
}

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === 'en';
}

export function getLocale() {
  const pack = PACKS[currentLang];
  return (pack && pack.locale) || 'ko-KR';
}

function translateCore(text, pack) {
  if (Object.prototype.hasOwnProperty.call(pack.exact, text)) return pack.exact[text];
  const sub = (s) => translateString(s, pack);
  for (const [re, fn] of pack.patterns) {
    const m = re.exec(text);
    if (m) return typeof fn === 'function' ? fn(...m, sub) : text.replace(re, fn);
  }
  return text;
}

function translateString(text, pack) {
  if (typeof text !== 'string' || !text || !pack) return text;
  if (Object.prototype.hasOwnProperty.call(pack.exact, text)) return pack.exact[text];
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!m || !m[2]) return text;
  const [, lead, core, trail] = m;
  const out = translateCore(core, pack);
  if (out === '') return '';
  if (out === core) return text;
  return `${lead}${out}${trail}`;
}

export function tr(text) {
  if (typeof text !== 'string' || !text || currentLang === 'ko') return text;
  const pack = PACKS[currentLang];
  if (!pack) return text;
  return translateString(text, pack);
}

function syncHead(doc) {
  if (!doc) return;
  const pack = PACKS[currentLang];
  if (doc.documentElement) doc.documentElement.lang = currentLang;
  doc.title = pack ? pack.title : '잇셈 — 숫자 잇기 퍼즐';
  const desc = doc.querySelector && doc.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', pack ? pack.metaDescription : '숫자를 이어 목표 합을 맞추는 미니멀 퍼즐');
  const appTitle = doc.querySelector && doc.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appTitle) appTitle.setAttribute('content', pack ? pack.appTitle : '잇셈');
}

function shouldSkip(el) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute && cur.hasAttribute('data-i18n-skip')) return true;
    cur = cur.parentNode;
  }
  return false;
}

function applyTextNode(node) {
  if (!node) return;
  let meta = textMeta.get(node);
  if (!meta && (!node.nodeValue || !node.nodeValue.trim())) return;
  if (shouldSkip(node.parentNode)) return;
  if (!meta || node.nodeValue !== meta.last) {
    if (!node.nodeValue || !node.nodeValue.trim()) return;
    meta = { ko: node.nodeValue, last: node.nodeValue };
    textMeta.set(node, meta);
  }
  const next = currentLang === 'ko' ? meta.ko : tr(meta.ko);
  if (node.nodeValue !== next) node.nodeValue = next;
  meta.last = next;
}

function applyAttrs(el) {
  if (!el || el.nodeType !== 1 || SKIP_TAGS.has(el.tagName)) return;
  if (el.hasAttribute && el.hasAttribute('data-i18n-skip')) return;
  let map = attrMeta.get(el);
  for (const attr of ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const val = el.getAttribute(attr);
    let meta = map && map.get(attr);
    if (!meta && (!val || !val.trim())) continue;
    if (!map) { map = new Map(); attrMeta.set(el, map); }
    if (!meta || val !== meta.last) {
      if (!val || !val.trim()) continue;
      meta = { ko: val, last: val };
      map.set(attr, meta);
    }
    const next = currentLang === 'ko' ? meta.ko : tr(meta.ko);
    if (val !== next) el.setAttribute(attr, next);
    meta.last = next;
  }
}

export function applyDom(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  const isDoc = root.nodeType === 9;
  if (isDoc) syncHead(root);
  const start = isDoc ? (root.body || root.documentElement) : root;
  if (!start) return;

  const stack = [start];
  while (stack.length) {
    const node = stack.pop();
    if (node.nodeType === 3) {
      applyTextNode(node);
    } else if (node.nodeType === 1) {
      if (SKIP_TAGS.has(node.tagName)) continue;
      applyAttrs(node);
      if (node.hasAttribute && node.hasAttribute('data-i18n-skip')) continue;
      const kids = node.childNodes;
      for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
    }
  }
}

export function setLang(code, { persist = true } = {}) {
  const next = normalize(code);
  if (!next) return currentLang;
  currentLang = next;
  if (persist) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, currentLang);
    } catch { /* storage unavailable */ }
  }
  if (typeof document !== 'undefined') applyDom(document);
  for (const fn of listeners) {
    try { fn(currentLang); } catch { /* ignore listener errors */ }
  }
  return currentLang;
}

export function onLangChange(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Ensure <html lang> and <title> match the detected language immediately on module load.
if (typeof document !== 'undefined') syncHead(document);
