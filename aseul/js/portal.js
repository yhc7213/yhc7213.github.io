// portal.js — CrazyGames SDK v3 & Poki SDK v2 auto-bridge.
// Zero errors when neither SDK is loaded (standard web / Capacitor Android).
// Never blocks boot under AdBlock, and strictly deduplicates gameplayStart/gameplayStop.

const INIT_TIMEOUT_MS = 3500;
const CG_AD_START_TIMEOUT_MS = 5000;

let initPromise = null;
let ready = false;
let loadedSent = false;
let gameplayActive = false;
let sentActive = false;
let muteHook = null;
let portalMuted = false;

function isPortal() {
  if (typeof window === 'undefined') return null;
  if (window.CrazyGames && window.CrazyGames.SDK) return 'crazygames';
  if (window.PokiSDK) return 'poki';
  return null;
}

function setMuted(on) {
  if (typeof muteHook === 'function') {
    try { muteHook(!!on || portalMuted); } catch { /* ignore */ }
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; clearTimeout(t); resolve(v); } };
    const t = setTimeout(() => finish(false), ms);
    Promise.resolve(promise).then(() => finish(true), () => finish(false));
  });
}

function syncGameplay() {
  if (!ready || gameplayActive === sentActive) return;
  sentActive = gameplayActive;
  const p = isPortal();
  try {
    if (p === 'poki') {
      if (sentActive) window.PokiSDK?.gameplayStart?.();
      else window.PokiSDK?.gameplayStop?.();
    } else if (p === 'crazygames') {
      if (sentActive) window.CrazyGames?.SDK?.game?.gameplayStart?.();
      else window.CrazyGames?.SDK?.game?.gameplayStop?.();
    }
  } catch { /* ignore SDK errors */ }
}

function init() {
  if (initPromise) return initPromise;
  const p = isPortal();
  if (!p) {
    ready = true;
    initPromise = Promise.resolve(false);
    return initPromise;
  }

  let raw = null;
  try {
    if (p === 'poki' && typeof window.PokiSDK.init === 'function') {
      raw = window.PokiSDK.init();
    } else if (p === 'crazygames' && typeof window.CrazyGames.SDK.init === 'function') {
      raw = window.CrazyGames.SDK.init();
    }
  } catch {
    raw = null;
  }

  initPromise = withTimeout(raw, INIT_TIMEOUT_MS).then((ok) => {
    ready = true;
    // Sync CrazyGames mute setting if available
    if (p === 'crazygames') {
      try {
        const game = window.CrazyGames?.SDK?.game;
        if (game?.settings && typeof game.settings.muteAudio === 'boolean') {
          portalMuted = game.settings.muteAudio;
          if (portalMuted) setMuted(true);
        }
        if (typeof game?.addSettingsChangeListener === 'function') {
          game.addSettingsChangeListener((s) => {
            if (s && typeof s.muteAudio === 'boolean') {
              portalMuted = s.muteAudio;
              setMuted(portalMuted);
            }
          });
        }
      } catch { /* ignore */ }
    }
    syncGameplay();
    return ok;
  });
  return initPromise;
}

function loadingFinished() {
  if (loadedSent) return;
  const p = isPortal();
  if (p !== 'poki') return;
  loadedSent = true;
  try {
    window.PokiSDK?.gameLoadingFinished?.();
  } catch { /* ignore */ }
}

function gameplayStart() {
  if (gameplayActive) return;
  gameplayActive = true;
  if (!initPromise && isPortal()) init();
  syncGameplay();
}

function gameplayStop() {
  if (!gameplayActive) return;
  gameplayActive = false;
  syncGameplay();
}

function happytime() {
  if (isPortal() !== 'crazygames') return;
  try {
    window.CrazyGames?.SDK?.game?.happytime?.();
  } catch { /* ignore */ }
}

function requestCrazyAd(type) {
  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    const finish = (status) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      setMuted(false);
      resolve(status);
    };
    const guard = setTimeout(() => { if (!started) finish('none'); }, CG_AD_START_TIMEOUT_MS);

    try {
      const ad = window.CrazyGames?.SDK?.ad;
      if (!ad || typeof ad.requestAd !== 'function') { finish('none'); return; }
      const ret = ad.requestAd(type, {
        adStarted() {
          started = true;
          clearTimeout(guard);
          setMuted(true);
        },
        adFinished() {
          finish('viewed');
        },
        adError() {
          finish(started ? 'dismissed' : 'none');
        },
      });
      if (ret && typeof ret.catch === 'function') {
        ret.catch(() => finish(started ? 'dismissed' : 'none'));
      }
    } catch {
      finish(started ? 'dismissed' : 'none');
    }
  });
}

function createAdProvider() {
  const p = isPortal();
  if (!p) return null;

  if (p === 'crazygames') {
    return {
      name: 'crazygames',
      async rewarded() {
        gameplayStop();
        if (!ready) await init();
        return requestCrazyAd('rewarded');
      },
      async between() {
        gameplayStop();
        if (!ready) await init();
        return requestCrazyAd('midgame');
      },
      sound() {},
    };
  }

  // Poki SDK v2
  return {
    name: 'poki',
    async rewarded() {
      gameplayStop();
      if (!ready) await init();
      if (typeof window.PokiSDK?.rewardedBreak !== 'function') return 'none';
      setMuted(true);
      try {
        const ok = await window.PokiSDK.rewardedBreak(() => setMuted(true));
        return ok ? 'viewed' : 'dismissed';
      } catch {
        return 'none';
      } finally {
        setMuted(false);
      }
    },
    async between() {
      gameplayStop();
      if (!ready) await init();
      if (typeof window.PokiSDK?.commercialBreak !== 'function') return 'none';
      setMuted(true);
      try {
        await window.PokiSDK.commercialBreak(() => setMuted(true));
        return 'viewed';
      } catch {
        return 'none';
      } finally {
        setMuted(false);
      }
    },
    sound() {},
  };
}

export const portal = {
  init,
  loadingFinished,
  gameplayStart,
  gameplayStop,
  happytime,
  isPortal,
  createAdProvider,
  isMuted: () => portalMuted,
  setAudioMute(fn) { muteHook = typeof fn === 'function' ? fn : null; },
};
