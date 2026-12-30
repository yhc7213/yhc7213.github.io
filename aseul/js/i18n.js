// i18n.js — lightweight, extensible Korean/English localization with live DOM toggling.
// Defaults cleanly to 'ko' in Node (where window is undefined) so all core/meta tests stay intact.
import { en } from './lang/en.js';

const STORAGE_KEY = 'aseul:lang';
const PACKS = { en };

export function registerLang(code, pack) {
  if (code && pack) PACKS[String(code).toLowerCase()] = pack;
}

function normalize(code) {
  if (!code || typeof code !== 'string') return null;
  const c = code.trim().toLowerCase().slice(0, 2);
  if (c === 'ko' || PACKS[c]) return c;
  return null;
}

function detectLang() {
  // Node / worker runtime without a browser window defaults to Korean.
  if (typeof window === 'undefined') return 'ko';
  // 1) Explicit ?lang=en|ko query parameter
  try {
    const q = new URLSearchParams(window.location?.search || '').get('lang');
    const fromQuery = normalize(q);
    if (fromQuery) return fromQuery;
  } catch { /* ignore invalid location */ }
  // 2) Saved preference (incognito / sandbox safe)
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY);
    const fromStorage = normalize(saved);
    if (fromStorage) return fromStorage;
  } catch { /* private mode / blocked storage */ }
  // 3) Browser language
  try {
    const nav = (typeof navigator !== 'undefined' && navigator.language) || '';
    return nav.toLowerCase().startsWith('ko') ? 'ko' : 'en';
  } catch {
    return 'ko';
  }
}

let currentLang = detectLang();

export const getLang = () => currentLang;
export const isEn = () => currentLang === 'en';

// Translate a Korean UI string into the active language (exact lookup -> regex rules -> ' · ' split).
export function tr(text) {
  if (text == null) return '';
  const raw = String(text);
  if (currentLang === 'ko' || !raw) return raw;
  const pack = PACKS[currentLang];
  if (!pack) return raw;

  if (Object.prototype.hasOwnProperty.call(pack.exact, raw)) return pack.exact[raw];

  const lead = raw.match(/^\s*/)[0];
  const trail = raw.match(/\s*$/)[0];
  const core = raw.slice(lead.length, raw.length - trail.length);
  if (!core) return raw;

  if (Object.prototype.hasOwnProperty.call(pack.exact, core)) {
    return `${lead}${pack.exact[core]}${trail}`;
  }

  for (const [re, fn] of pack.rules) {
    const m = core.match(re);
    if (m) {
      const out = fn(m, tr);
      if (out !== null && out !== undefined) return `${lead}${out}${trail}`;
    }
  }

  if (core.includes(' · ')) {
    const parts = core.split(' · ');
    const mapped = parts.map((p) => tr(p));
    if (mapped.some((p, i) => p !== parts[i])) {
      return `${lead}${mapped.join(' · ')}${trail}`;
    }
  }

  return raw;
}

// Live DOM translation memory (WeakMaps remember original Korean strings for lossless ko <-> en toggles).
const origText = new WeakMap();
const origHtml = new WeakMap();
const origAttrs = new WeakMap();
const ATTRS = ['aria-label', 'placeholder', 'title'];

let origTitle = null;
let origDesc = null;

function isSkipped(node) {
  let cur = node.nodeType === 1 ? node : node.parentElement;
  while (cur) {
    if (cur.tagName === 'SCRIPT' || cur.tagName === 'STYLE') return true;
    if (cur.hasAttribute && (cur.hasAttribute('data-no-i18n') || cur.hasAttribute('data-i18n-html'))) return true;
    cur = cur.parentElement;
  }
  return false;
}

export function applyDom(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  const pack = PACKS[currentLang] || null;

  if (typeof document !== 'undefined' && root === document) {
    if (document.documentElement) document.documentElement.lang = currentLang;
    if (origTitle === null) origTitle = document.title;
    document.title = currentLang === 'ko' ? origTitle : (pack?.title || tr(origTitle));
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      if (origDesc === null) origDesc = metaDesc.getAttribute('content') || '';
      metaDesc.setAttribute('content', currentLang === 'ko' ? origDesc : (pack?.description || tr(origDesc)));
    }
  }

  // 1) Rich inline-HTML blocks (e.g. <ol class="rules"><li>...</li></ol>)
  if (typeof root.querySelectorAll === 'function') {
    for (const el of root.querySelectorAll('[data-i18n-html]')) {
      if (!origHtml.has(el)) origHtml.set(el, el.innerHTML.trim());
      const src = origHtml.get(el);
      el.innerHTML = currentLang === 'ko' ? src : tr(src);
    }

    // 2) Translatable attributes (aria-label, placeholder, title)
    for (const el of root.querySelectorAll('[aria-label], [placeholder], [title]')) {
      if (el.closest && el.closest('[data-no-i18n]')) continue;
      let saved = origAttrs.get(el);
      if (!saved) { saved = {}; origAttrs.set(el, saved); }
      for (const attr of ATTRS) {
        if (!el.hasAttribute(attr)) continue;
        if (!(attr in saved)) saved[attr] = el.getAttribute(attr);
        const src = saved[attr];
        el.setAttribute(attr, currentLang === 'ko' ? src : tr(src));
      }
    }
  }

  // 3) Text nodes
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  const scope = root.nodeType === 9 ? (root.body || root.documentElement) : root;
  if (doc && scope && typeof doc.createTreeWalker === 'function') {
    const walker = doc.createTreeWalker(scope, 4 /* NodeFilter.SHOW_TEXT */);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (isSkipped(node)) continue;
      if (!origText.has(node)) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        origText.set(node, node.nodeValue);
      }
      const src = origText.get(node);
      const next = currentLang === 'ko' ? src : tr(src);
      if (node.nodeValue !== next) node.nodeValue = next;
    }
  }
}

export function setLang(code) {
  const next = normalize(code);
  if (!next) return currentLang;
  currentLang = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  } catch { /* incognito / storage disabled */ }
  if (typeof document !== 'undefined') applyDom(document);
  return currentLang;
}
