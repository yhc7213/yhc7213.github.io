// js/portal.js — CrazyGames SDK v3 & Poki SDK v2 auto-bridge.
// Safe no-op when neither SDK is loaded (normal web, Capacitor Android, or Node tests).

const START_TIMEOUT_MS = 8000;

function detectKind() {
  if (typeof window === 'undefined') return null;
  const cg = window.CrazyGames && window.CrazyGames.SDK;
  if (cg && cg.environment !== 'disabled') return 'crazygames';
  if (window.PokiSDK) return 'poki';
  return null;
}

let kind = detectKind();
let initPromise = null;
let sdkReady = false;
let wantLoadingDone = false;
let sentLoadingDone = false;
let wantPlaying = false;
let sentPlaying = false;
let adActive = false;
let muteListener = null;
let cgSettingsBound = false;

function flushLoading() {
  if (!sdkReady || !wantLoadingDone || sentLoadingDone) return;
  sentLoadingDone = true;
  try {
    if (kind === 'crazygames' && window.CrazyGames?.SDK?.game?.loadingStop) {
      window.CrazyGames.SDK.game.loadingStop();
    } else if (kind === 'poki' && typeof window.PokiSDK?.gameLoadingFinished === 'function') {
      window.PokiSDK.gameLoadingFinished();
    }
  } catch { /* ignore SDK errors */ }
}

function flushGameplay() {
  if (!sdkReady) return;
  const target = wantPlaying && !adActive;
  if (target === sentPlaying) return;
  sentPlaying = target;
  try {
    if (kind === 'crazygames' && window.CrazyGames?.SDK?.game) {
      if (sentPlaying) window.CrazyGames.SDK.game.gameplayStart?.();
      else window.CrazyGames.SDK.game.gameplayStop?.();
    } else if (kind === 'poki' && window.PokiSDK) {
      if (sentPlaying) window.PokiSDK.gameplayStart?.();
      else window.PokiSDK.gameplayStop?.();
    }
  } catch { /* ignore SDK errors */ }
}

function bindCrazyGamesSettings() {
  if (cgSettingsBound || kind !== 'crazygames') return;
  const game = window.CrazyGames?.SDK?.game;
  if (!game) return;
  cgSettingsBound = true;
  try {
    if (typeof game.settings?.muteAudio === 'boolean' && muteListener) {
      muteListener(game.settings.muteAudio);
    }
    if (typeof game.addSettingsChangeListener === 'function') {
      game.addSettingsChangeListener((s) => {
        if (muteListener && s && typeof s.muteAudio === 'boolean') muteListener(s.muteAudio);
      });
    }
  } catch { /* ignore */ }
}

async function runCrazyGamesAd(type, onMute) {
  const ad = window.CrazyGames?.SDK?.ad;
  if (!ad || typeof ad.requestAd !== 'function') return 'none';
  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (started && onMute) { try { onMute(false); } catch { /* ignore */ } }
      resolve(result);
    };
    const timer = setTimeout(() => done('none'), START_TIMEOUT_MS);
    try {
      ad.requestAd(type, {
        adStarted() {
          started = true;
          clearTimeout(timer);
          if (onMute) { try { onMute(true); } catch { /* ignore */ } }
        },
        adFinished() {
          done('viewed');
        },
        adError() {
          done(type === 'rewarded' && started ? 'dismissed' : 'none');
        },
      });
    } catch {
      done('none');
    }
  });
}

async function runPokiAd(type, onMute) {
  const sdk = window.PokiSDK;
  if (!sdk) return 'none';
  let started = false;
  const before = () => {
    started = true;
    if (onMute) { try { onMute(true); } catch { /* ignore */ } }
  };
  try {
    if (type === 'rewarded') {
      if (typeof sdk.rewardedBreak !== 'function') return 'none';
      const ok = await sdk.rewardedBreak(before);
      return ok ? 'viewed' : (started ? 'dismissed' : 'none');
    }
    if (typeof sdk.commercialBreak !== 'function') return 'none';
    await sdk.commercialBreak(before);
    return 'viewed';
  } catch {
    return 'none';
  } finally {
    if (started && onMute) { try { onMute(false); } catch { /* ignore */ } }
  }
}

export const portal = {
  get name() {
    kind = detectKind();
    return kind;
  },

  isPortal() {
    kind = detectKind();
    return kind !== null;
  },

  init() {
    kind = detectKind();
    if (!kind) {
      sdkReady = false;
      return Promise.resolve(false);
    }
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        if (kind === 'crazygames' && typeof window.CrazyGames?.SDK?.init === 'function') {
          await window.CrazyGames.SDK.init();
        } else if (kind === 'poki' && typeof window.PokiSDK?.init === 'function') {
          await window.PokiSDK.init();
        }
      } catch {
        // Poki rejects init() when an adblocker is enabled; gameplay must still run.
      }
      sdkReady = true;
      bindCrazyGamesSettings();
      flushLoading();
      flushGameplay();
      return true;
    })();
    return initPromise;
  },

  loadingFinished() {
    wantLoadingDone = true;
    if (!this.isPortal()) return;
    if (!sdkReady) { this.init(); return; }
    flushLoading();
  },

  gameplayStart() {
    wantPlaying = true;
    if (!this.isPortal()) return;
    if (!sdkReady) { this.init(); return; }
    flushGameplay();
  },

  gameplayStop() {
    wantPlaying = false;
    if (!this.isPortal()) return;
    flushGameplay();
  },

  happytime() {
    if (!this.isPortal()) return;
    if (kind !== 'crazygames') return;
    try {
      window.CrazyGames?.SDK?.game?.happytime?.();
    } catch { /* ignore */ }
  },

  onMuteChange(fn) {
    muteListener = typeof fn === 'function' ? fn : null;
    if (sdkReady && kind === 'crazygames') {
      try {
        const muted = window.CrazyGames?.SDK?.game?.settings?.muteAudio;
        if (typeof muted === 'boolean' && muteListener) muteListener(muted);
      } catch { /* ignore */ }
    }
  },

  createAdProvider({ sound = true, onMute = null } = {}) {
    if (!this.isPortal()) return null;
    const providerKind = kind;
    let soundOn = !!sound;
    const notifyMute = (muted) => {
      if (onMute) { try { onMute(muted); } catch { /* ignore */ } }
    };

    const runAd = async (type) => {
      await this.init();
      adActive = true;
      flushGameplay();
      try {
        if (providerKind === 'crazygames') return await runCrazyGamesAd(type, notifyMute);
        if (providerKind === 'poki') return await runPokiAd(type, notifyMute);
        return 'none';
      } finally {
        adActive = false;
        flushGameplay();
      }
    };

    return {
      name: providerKind,
      rewarded() { return runAd('rewarded'); },
      between() { return runAd('midgame'); },
      sound(on) { soundOn = !!on; void soundOn; },
    };
  },
};
