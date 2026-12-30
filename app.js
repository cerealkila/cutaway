// Saved progress, backup and start-up.
import { start } from './view.js';
import { LESSONS } from './lessons.js';
export const VERSION = '1.2';
const APP = 'cutaway', IDS = LESSONS.map(l => l.id), GAMES = ['game:learn', 'game:up', 'game:down', 'game:corners'];
let db = null; const mem = new Map();

function openDB() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(APP, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
function tx(mode, fn) {
  return new Promise((ok, no) => {
    const x = db.transaction('items', mode), q = fn(x.objectStore('items'));
    x.oncomplete = () => ok(q && q.result); x.onerror = x.onabort = () => no(x.error);
  });
}
// Only known lessons with sensible numbers are ever stored or shown.
export function valid(x) {
  return !!x && typeof x === 'object' && (IDS.includes(x.id) && x.best >= -1 && x.best <= 3 || GAMES.includes(x.id) && x.best >= 0 && x.best <= 100) && Number.isInteger(x.best) && Number.isFinite(x.at) && x.at > 0;
}
const clean = x => ({ id: x.id, best: x.best, at: x.at });

export const store = {
  saving: true,
  get: id => mem.get(id) || null,
  all: () => [...mem.values()],
  async put(x) { mem.set(x.id, clean(x)); if (db) try { await tx('readwrite', s => s.put(clean(x))); } catch (e) { store.saving = false; } },
  async record(id, best) { const old = mem.get(id); if (old && old.best >= best) return; await store.put({ id, best, at: Date.now() }); },
  async clear() { mem.clear(); if (db) await tx('readwrite', s => s.clear()); },
  backup: () => JSON.stringify({ app: APP, format: 1, made: new Date().toISOString(), items: store.all() }),
  async restore(text) {
    let b; try { b = JSON.parse(text); } catch (e) { throw new Error('That file is not a backup.'); }
    if (!b || b.app !== APP || !Array.isArray(b.items)) throw new Error('That file is not a backup from Cutaway.');
    let n = 0; for (const x of b.items) if (valid(x)) { const o = mem.get(x.id); if (!o || o.best < x.best) { await store.put(x); n++; } }
    return n;
  }
};

(async () => {
  try { db = await openDB(); for (const x of await tx('readonly', s => s.getAll())) if (valid(x)) mem.set(x.id, clean(x)); } catch (e) { store.saving = false; }
  start(store, VERSION);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
