// online.js — talks to the rank server (server/src/rank.js). Everything here fails softly:
// with no server set, or no connection, the game simply goes on without the online board.
import { RANK_API } from './config.js';
import { RULES_VERSION } from './replay.js';

const TIMEOUT_MS = 8000;
const MAX_ROUNDS = 130; // the server plays a run back 10 seconds of game per request

// While developing, a local server can be tried without touching config.js:
//   localStorage.setItem('aseul:api', 'http://127.0.0.1:8787')
function address() {
  let api = RANK_API;
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    try { api = localStorage.getItem('aseul:api') || api; } catch { /* no storage: keep the default */ }
  }
  return api.replace(/\/+$/, '');
}
const api = address();

export const online = { on: !!api };

async function call(path, init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(api + path, { ...init, signal: ctrl.signal });
    return { status: res.status, body: await res.json().catch(() => null) };
  } catch {
    return { status: 0, body: null }; // offline, timed out, or blocked
  } finally {
    clearTimeout(timer);
  }
}

// → { day, total, rows: [{ name, score, stage, me? }], me: { place, score, ... } | null }, or null.
export async function fetchBoard(day, pid) {
  if (!api) return null;
  const { status, body } = await call(`/board?day=${encodeURIComponent(day)}&pid=${encodeURIComponent(pid)}`);
  return status === 200 && body && Array.isArray(body.rows) ? body : null;
}

// Sends one finished daily run as its inputs. The server plays it back and answers with the
// score it got. → { ok: true, score, best, place, total } or { ok: false, retry, error }.
// `retry`: the run itself was not refused, so it is worth sending again later.
export async function submitRun({ day, pid, name, log }) {
  if (!api) return { ok: false, retry: false, error: 'off' };
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ v: RULES_VERSION, day, pid, name, log }),
  };
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { status, body } = await call('/score', init);
    if (status === 202) continue; // played part of it: ask again and it carries on
    if (status === 200 && body && body.ok) return body;
    return { ok: false, retry: status === 0 || status === 429 || status >= 500, error: (body && body.error) || String(status) };
  }
  return { ok: false, retry: true, error: 'too-long' };
}
