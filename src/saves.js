// One save, kept in this browser. A blocked, full or damaged store never stops the game.
import { MAX } from './matter.js';
import { ROOMS } from './level.js';
const KEY = 'borrowed-body', VERSION = 1, whole = n => Number.isInteger(n) && n >= 0;
export function valid(s) {
  if (!s || s.version !== VERSION || !Number.isInteger(s.room) || !ROOMS[s.room]) return false; const L = s.ledger, S = s.story;
  if (!L || !whole(L.body) || L.body < 1 || L.body > MAX || ![L.given, L.lost, L.reserve, L.minted].every(whole) || !Array.isArray(L.pieces) || L.pieces.length || !L.sockets || !L.sources || !S || !Array.isArray(S.rescued)) return false;
  return L.body + L.given + L.lost + L.reserve === L.minted && Object.values(L.sockets).every(k => k.held === 0) && !!s.stats?.forms && Number.isFinite(s.stats.time);
}
export function makeSaves(store) {
  const safe = (f, or) => { try { return f(); } catch { return or; } };
  return {
    read: () => safe(() => { const s = JSON.parse(store().getItem(KEY)); return valid(s) ? s : null; }, null),
    write: s => safe(() => { store().setItem(KEY, JSON.stringify({ ...s, version: VERSION })); return true; }, false),
    clear: () => safe(() => { store().removeItem(KEY); return true; }, false),
    settings: () => safe(() => { const s = JSON.parse(store().getItem(`${KEY}-settings`)); return s && typeof s === 'object' ? s : {}; }, {}),
    keep: s => safe(() => { store().setItem(`${KEY}-settings`, JSON.stringify(s)); return true; }, false),
  };
}
