// ads.js — the one place where ads plug in. The game only ever asks three things:
//   ads.prepare(name)   get a rewarded ad ready (call it from a click: ad networks want that)
//   ads.show()          show the one that is ready → true only if it was watched to the end
//   ads.between(name)   a full-screen ad between two runs → resolves when the game may go on
//
// With no ad network set in config.js, nothing is ever ready and every ad button stays hidden.
// Opening the game with ?ads=test turns on a stand-in that shows a labelled card instead of an
// ad, which is how the flows are tried out; ?ads=off turns it back off.
import { ADS } from './config.js';
import { tr } from './i18n.js';
import { portal } from './portal.js';

const KEY = 'aseul:adtest';
const noop = () => {};

// ---------- the stand-in: not an ad, earns nothing ----------

function testProvider() {
  let box = null;
  function card(title, seconds, reward) {
    return new Promise((resolve) => {
      if (!box) {
        box = document.createElement('div');
        box.className = 'adtest';
        box.innerHTML = '<div><small></small><b></b><p></p><button class="btn"></button></div>';
        document.body.append(box);
      }
      const [badge, head, note, close] = box.firstChild.children;
      let left = seconds;
      badge.textContent = tr('테스트 화면 · 실제 광고가 아닙니다');
      head.textContent = tr(title);
      const paint = () => {
        note.textContent = left > 0 ? tr(`${left}초`) : tr(reward ? '끝까지 봤어요 · 보상을 받습니다' : '닫을 수 있어요');
        close.textContent = tr(left > 0 ? (reward ? '그만 보기 (보상 없음)' : '잠시만요') : '닫기');
        close.disabled = left > 0 && !reward;
      };
      const timer = setInterval(() => { left--; paint(); if (left <= 0) clearInterval(timer); }, 1000);
      close.onclick = () => {
        clearInterval(timer);
        box.hidden = true;
        resolve(left <= 0);
      };
      paint();
      box.hidden = false;
    });
  }
  return {
    name: 'test',
    prepare: (name, hooks) => Promise.resolve(async () => {
      hooks.before();
      const seen = await card('보상형 광고 자리', 4, true);
      hooks.after();
      return seen;
    }),
    async between(name, hooks) {
      hooks.before();
      await card('판 사이 광고 자리', 2, false);
      hooks.after();
      return true;
    },
    sound: noop,
  };
}

// ---------- Google AdSense for games (H5 Games Ads, the Ad Placement API) ----------
// https://developers.google.com/ad-placement — the account has to be approved for it first.

function adsenseProvider(cfg) {
  let loaded = false;
  let failed = false;
  window.adsbygoogle = window.adsbygoogle || [];
  const push = (o) => window.adsbygoogle.push(o);
  const tag = document.createElement('script');
  tag.async = true;
  tag.crossOrigin = 'anonymous';
  tag.dataset.adClient = cfg.client;
  tag.dataset.adFrequencyHint = `${cfg.gapSeconds}s`;
  if (cfg.test) tag.dataset.adbreakTest = 'on'; // Google's mock ads: for trying it on a real account
  const readyWait = new Promise((res) => {
    tag.onload = () => { loaded = true; res(true); };
    tag.onerror = () => { failed = true; res(false); };
  });
  tag.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.client)}`;
  document.head.append(tag);
  push({ preloadAdBreaks: 'on', sound: 'on' });

  return {
    name: 'adsense',
    // Resolves to a function that shows the ad, or to null when there is none to show.
    prepare(name, hooks) {
      return new Promise((resolve) => {
        if (failed) { resolve(null); return; }
        if (!loaded && !window.adsbygoogle.loaded) {
          readyWait.then((ok) => resolve(ok ? this.prepare(name, hooks) : null));
          return;
        }
        let offered = false;
        let viewed = false;
        let settle = null;
        push({
          type: 'reward',
          name,
          beforeAd: () => hooks.before(),
          afterAd: () => hooks.after(),
          beforeReward(showAdFn) {
            offered = true;
            resolve(() => new Promise((done) => { settle = done; showAdFn(); }));
          },
          adViewed() { viewed = true; },
          adDismissed() { viewed = false; },
          adBreakDone() {
            if (!offered) resolve(null); // no ad, capped, or dropped for a newer placement
            if (settle) settle(viewed);
          },
        });
      });
    },
    between(name, hooks) {
      return new Promise((resolve) => {
        if (!loaded && !window.adsbygoogle.loaded) { resolve(false); return; } // blocked or still loading: just play
        let began = false;
        // If the network never answers, the player must not be left waiting.
        const giveUp = setTimeout(() => { if (!began) resolve(false); }, 2500);
        push({
          type: 'next',
          name,
          beforeAd() { began = true; hooks.before(); },
          afterAd: () => hooks.after(),
          adBreakDone() { clearTimeout(giveUp); resolve(began); },
        });
      });
    },
    sound(on) { push({ sound: on ? 'on' : 'off' }); },
  };
}

// ---------- native AdMob bridge (Capacitor Android app) ----------

function nativeProvider(raw) {
  return {
    name: raw.name || 'admob',
    prepare(_name, hooks) {
      return Promise.resolve(async () => {
        hooks.before();
        try { return (await raw.rewarded()) === 'viewed'; }
        catch { return false; }
        finally { hooks.after(); }
      });
    },
    async between(_name, hooks) {
      hooks.before();
      try { return (await raw.between()) !== 'none'; }
      catch { return false; }
      finally { hooks.after(); }
    },
    sound(on) { if (raw.sound) raw.sound(on); },
  };
}

// ---------- what the game talks to ----------

function pick() {
  if (typeof window !== 'undefined' && window.AseulNative && typeof window.AseulNative.ads === 'function') {
    try {
      const raw = window.AseulNative.ads({ sound: true });
      if (raw) return nativeProvider(raw);
    } catch { /* fall through */ }
  }
  const portalRaw = portal.createAdProvider();
  if (portalRaw) return nativeProvider(portalRaw);
  let flag = null;
  try {
    const q = new URLSearchParams(location.search).get('ads');
    if (q === 'test') localStorage.setItem(KEY, '1');
    if (q === 'off') localStorage.removeItem(KEY);
    flag = localStorage.getItem(KEY);
  } catch { /* no storage: no test mode */ }
  if (flag === '1') return testProvider();
  if (ADS.client) return adsenseProvider(ADS);
  return null;
}

const provider = pick();
let slot = null;   // the rewarded ad that is ready to be shown
let round = 0;     // goes up with every placement, so an answer that comes late is dropped
let lastAt = -Infinity;
let runs = 0;      // runs finished since the last full-screen ad

export const ads = {
  on: !!provider,
  test: !!provider && provider.name === 'test',
  before: noop,    // the game sets these: quiet down while an ad is up, come back after
  after: noop,
  onReady: noop,   // a rewarded ad has just become ready

  get ready() { return !!slot; },

  prepare(name) {
    if (!provider) return;
    const mine = ++round;
    slot = null;
    provider.prepare(name, this).then((show) => {
      if (mine !== round || !show) return;
      slot = show;
      this.onReady();
    }).catch(noop);
  },

  async show() {
    const show = slot;
    if (!show) return false;
    slot = null;
    round++;
    let seen = false;
    try { seen = !!(await show()); } catch { seen = false; }
    lastAt = performance.now();
    return seen;
  },

  // Counts finished runs; a full-screen ad is due after ADS.everyRuns of them, and never
  // sooner than ADS.gapSeconds after any other ad.
  ranOne() { runs++; },
  get due() {
    return !!provider && runs >= ADS.everyRuns && performance.now() - lastAt >= ADS.gapSeconds * 1000;
  },
  async between(name) {
    if (!this.due) return false;
    round++;
    slot = null;
    runs = 0;
    let shown = false;
    try { shown = !!(await provider.between(name, this)); } catch { shown = false; }
    if (shown) lastAt = performance.now();
    return shown;
  },

  sound(on) { if (provider) provider.sound(on); },
};
