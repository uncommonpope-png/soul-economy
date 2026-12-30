// Mechanism hand 11 — unified player save for Pink Cloud.
// Isolated module: nothing in prototype/modules imports this yet.
//
// Grafts (patterns, rewritten — no vendored code):
//  - leonida (MIT, BridgeMind) src/core/Save.ts: registry of systems with
//    serialize()/deserialize() hooks, one versioned JSON blob per slot,
//    per-system try/catch so one bad system never kills the whole save.
//  - Chronicle-Game src/lib/saveSystem.ts (no LICENSE in clone — pattern
//    only, no code copied): fixed slots + slot metadata for a load screen,
//    defaults filled on load for fields added after the save was written.
//  - creator/save.js (ours): FNV-1a checksum, migration chain that throws on
//    newer-than-supported, offline outbox, bearer token passed in by caller.
//  - Soul Notes cloudflare.json cf-06 (D1 saves), cf-14 (KV is NOT saves),
//    cf-01 (thin Worker), cf-17 (checkpoint saves, not per-frame).
//
// NO secrets in this file. The write token is supplied by the caller at
// runtime (memory/sessionStorage) and is never persisted in a save blob.

export const SAVE_VERSION = 3;
export const APP_ID = 'pink-cloud-save';
export const KEY_PREFIX = 'pce-save-v3:';
export const MAX_SLOTS = 4;
export const MAX_BLOB_BYTES = 256 * 1024; // D1 row sanity; cf-06 write budget

/** FNV-1a — corruption check, NOT a security hash (same as creator/save.js). */
export function checksum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// ------------------------------------------------------------ migrations
// v1: scattered prototype keys, gathered by collectLegacy() below.
// v2: { version:2, savedAt, systems:{...} } (leonida shape, no checksum)
// v3: + app id, slot, rev (cloud), checksum, meta for the load screen.
export function migrateSave(raw) {
  if (!isObj(raw)) throw new Error('save: not an object');
  let v = raw.version ?? raw.schemaVersion ?? 1;
  if (v > SAVE_VERSION) {
    throw new Error(`save: version ${v} newer than supported ${SAVE_VERSION}; refusing to mangle`);
  }
  let cur = raw;
  if (v === 1) {
    cur = { version: 2, savedAt: cur.savedAt || 0, systems: isObj(cur.systems) ? cur.systems : {} };
    v = 2;
  }
  if (v === 2) {
    cur = {
      app: APP_ID, version: 3, slot: cur.slot || 'main',
      savedAt: cur.savedAt || 0, rev: cur.rev || 0,
      meta: isObj(cur.meta) ? cur.meta : {},
      systems: isObj(cur.systems) ? cur.systems : {},
    };
    v = 3;
  }
  return seal(cur);
}

/** Attach/refresh checksum over everything except the checksum itself. */
export function seal(save) {
  const { checksum: _drop, ...rest } = save;
  return { ...rest, checksum: checksum(JSON.stringify(rest)) };
}

export function verifySave(save) {
  if (!isObj(save) || save.app !== APP_ID) return { ok: false, reason: 'not a pink-cloud save' };
  const { checksum: given, ...rest } = save;
  if (!given || given !== checksum(JSON.stringify(rest))) {
    return { ok: false, reason: 'checksum mismatch (corrupt or tampered)' };
  }
  if (!isObj(save.systems)) return { ok: false, reason: 'systems missing' };
  return { ok: true };
}

// ------------------------------------------------- legacy scattered keys
// Audit finding: prototype/modules each save their own localStorage key with
// no version envelope (builder pce-builder-v1, roster pce-roster-v1,
// interiors pinkCloudInteriors.v1, creator-mode pce-creator-mode-v1,
// clearview pce-carried/pce-phones/..., hud2 pce-hud2-tutorial).
// collectLegacy gathers them into one v3 systems map without deleting the
// originals — modules keep working until they register() here.
export const LEGACY_KEYS = Object.freeze({
  builder: 'pce-builder-v1',
  roster: 'pce-roster-v1',
  interiors: 'pinkCloudInteriors.v1',
  creatorMode: 'pce-creator-mode-v1',
});

export function collectLegacy(storage) {
  const systems = {};
  for (const [name, key] of Object.entries(LEGACY_KEYS)) {
    try {
      const raw = storage?.getItem(key);
      if (raw != null) systems[name] = JSON.parse(raw);
    } catch { /* corrupt legacy key: skip it, never block the save */ }
  }
  try {
    const carried = storage?.getItem('pce-carried');
    const phones = storage?.getItem('pce-phones');
    if (carried != null || phones != null) {
      systems.phone = {
        carried: Number(carried) || 0,
        ownedPhones: phones ? JSON.parse(phones) : ['bapple'],
        equippedPhone: storage?.getItem('pce-phone-equipped') || 'bapple',
      };
    }
  } catch { /* skip */ }
  return systems;
}

// ------------------------------------------------------------ save core
export class SaveMechanism {
  /**
   * @param {object} opts
   * @param {Storage-like} [opts.storage] injectable for tests; defaults to localStorage
   * @param {() => number} [opts.now]
   */
  constructor({ storage, now = () => Date.now() } = {}) {
    this.storage = storage
      ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    this.now = now;
    this.registry = new Map(); // id -> {serialize, deserialize, defaults}
  }

  /** leonida pattern: a system opts in by exposing serialize/deserialize. */
  register(id, target, { defaults } = {}) {
    if (!target?.serialize && !target?.deserialize) return false;
    this.registry.set(id, { ...target, defaults });
    return true;
  }
  unregister(id) { this.registry.delete(id); }

  _key(slot) { return KEY_PREFIX + slot; }

  /** Build a sealed v3 blob from every registered system (+ legacy gather). */
  snapshot(slot = 'main', { rev = 0, includeLegacy = true, meta = {} } = {}) {
    const systems = includeLegacy ? collectLegacy(this.storage) : {};
    const errors = [];
    for (const [id, sys] of this.registry) {
      if (!sys.serialize) continue;
      try { systems[id] = sys.serialize(); }
      catch (e) { errors.push({ id, message: String(e?.message || e) }); }
    }
    const save = seal({
      app: APP_ID, version: SAVE_VERSION, slot,
      savedAt: this.now(), rev, meta, systems,
    });
    const bytes = new TextEncoder().encode(JSON.stringify(save)).length;
    if (bytes > MAX_BLOB_BYTES) {
      throw new Error(`save: blob ${bytes}B exceeds ${MAX_BLOB_BYTES}B cap — split big state to IndexedDB/R2 (cf-07), keep D1 row small (cf-06)`);
    }
    return { save, errors };
  }

  saveLocal(slot = 'main', opts = {}) {
    if (!this.storage) return { ok: false, reason: 'no storage' };
    const { save, errors } = this.snapshot(slot, opts);
    try {
      this.storage.setItem(this._key(slot), JSON.stringify(save));
    } catch (e) {
      return { ok: false, reason: `storage write failed: ${e?.message || e}`, errors };
    }
    return { ok: true, save, errors };
  }

  /** Parse + migrate + verify. Returns null on missing/corrupt — never throws on bad data. */
  readLocal(slot = 'main') {
    let raw;
    try { raw = this.storage?.getItem(this._key(slot)); } catch { return null; }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      // Verify BEFORE migrating: migrate reseals, which would launder a
      // tampered current-version blob. Older versions carry no checksum.
      if ((parsed.version ?? 1) >= SAVE_VERSION && !verifySave(parsed).ok) return null;
      const save = migrateSave(parsed);
      return verifySave(save).ok ? save : null;
    } catch { return null; }
  }

  /**
   * Apply a save blob to registered systems. Chronicle pattern: missing
   * fields get the system's registered defaults instead of crashing.
   * Per-system isolation: one deserialize throw is reported, rest still load.
   */
  apply(save) {
    const check = verifySave(save);
    if (!check.ok) return { ok: false, reason: check.reason, applied: [], errors: [] };
    const applied = [], errors = [];
    for (const [id, sys] of this.registry) {
      if (!sys.deserialize) continue;
      const data = save.systems[id] ?? (sys.defaults ? structuredClone(sys.defaults) : undefined);
      if (data === undefined) continue;
      try { sys.deserialize(data); applied.push(id); }
      catch (e) { errors.push({ id, message: String(e?.message || e) }); }
    }
    return { ok: errors.length === 0, applied, errors };
  }

  loadLocal(slot = 'main') {
    const save = this.readLocal(slot);
    if (!save) return { ok: false, reason: 'no valid save in slot', applied: [], errors: [] };
    return { ...this.apply(save), save };
  }

  /** Chronicle pattern: cheap slot metadata for a load screen, no full apply. */
  listSlots() {
    const out = [];
    for (let i = 0; i < MAX_SLOTS; i++) {
      const slot = i === 0 ? 'main' : `slot-${i}`;
      const save = this.readLocal(slot);
      out.push(save
        ? { slot, exists: true, savedAt: save.savedAt, rev: save.rev,
            systems: Object.keys(save.systems), meta: save.meta }
        : { slot, exists: false, savedAt: 0, rev: 0, systems: [], meta: {} });
    }
    return out;
  }

  exportJSON(slot = 'main') {
    const save = this.readLocal(slot);
    return save ? JSON.stringify(save, null, 2) : null;
  }

  importJSON(text, slot = 'main') {
    let save;
    try {
      const parsed = JSON.parse(text);
      if ((parsed.version ?? 1) >= SAVE_VERSION && !verifySave(parsed).ok) {
        return { ok: false, reason: 'checksum mismatch (corrupt or tampered)' };
      }
      save = migrateSave(parsed);
    }
    catch (e) { return { ok: false, reason: String(e?.message || e) }; }
    const check = verifySave(save);
    if (!check.ok) return { ok: false, reason: check.reason };
    save = seal({ ...save, slot });
    this.storage?.setItem(this._key(slot), JSON.stringify(save));
    return { ok: true, save };
  }
}

// ------------------------------------------------------------ cloud sync
// Talks to worker-save.js (additive routes on the EXISTING pink-cloud-city
// Worker contract). Checkpoint saves only — cf-06/cf-17: D1 free tier is
// 100k rows written/day shared with placements/receipts; never per-frame,
// never KV (cf-14: 1k writes/day + eventual consistency).
export class CloudSaveClient {
  constructor({ baseUrl, worldId = 'pink-cloud-main', playerId,
                writeToken = '', fetchFn = globalThis.fetch?.bind(globalThis),
                storage } = {}) {
    if (!baseUrl) throw new Error('CloudSaveClient: baseUrl required');
    if (!playerId) throw new Error('CloudSaveClient: playerId required');
    Object.assign(this, {
      baseUrl: baseUrl.replace(/\/$/, ''), worldId, playerId,
      writeToken, fetchFn, storage,
    });
    this._memOutbox = [];
  }

  _path(slot) {
    return `/api/worlds/${encodeURIComponent(this.worldId)}`
      + `/players/${encodeURIComponent(this.playerId)}`
      + `/saves/${encodeURIComponent(slot)}`;
  }
  _headers(write) {
    const h = { 'content-type': 'application/json' };
    if (write && this.writeToken) h.authorization = `Bearer ${this.writeToken}`;
    return h;
  }
  async _req(path, { method = 'GET', body, write = false, headers = {} } = {}) {
    const res = await this.fetchFn(this.baseUrl + path, {
      method, headers: { ...this._headers(write), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(
      new Error(data.error || `HTTP ${res.status}`), { status: res.status, data });
    return data;
  }

  _outbox() {
    try { return JSON.parse(this.storage?.getItem(KEY_PREFIX + 'outbox') || '[]'); }
    catch { return this._memOutbox; }
  }
  _setOutbox(q) {
    this._memOutbox = q;
    try { this.storage?.setItem(KEY_PREFIX + 'outbox', JSON.stringify(q)); } catch { /* memory */ }
  }

  /**
   * Push a sealed save. Optimistic concurrency: If-Match carries the rev the
   * client based this save on; server 409s if another device saved first —
   * caller then pulls, merges, retries. Offline (non-auth) failure queues
   * to the outbox, same contract as creator SharedWorldClient.
   */
  async push(save, { clientMutationId } = {}) {
    const check = verifySave(save);
    if (!check.ok) throw new Error(`push: ${check.reason}`);
    const mut = clientMutationId
      || `mut_${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
    try {
      const data = await this._req(this._path(save.slot || 'main'), {
        method: 'PUT', write: true,
        headers: { 'if-match': String(save.rev || 0) },
        body: { save, clientMutationId: mut },
      });
      return { rev: data.rev, queued: false, deduped: !!data.deduped };
    } catch (e) {
      if (e.status === 401 || e.status === 403 || e.status === 409) throw e;
      const q = this._outbox();
      q.push({ save, clientMutationId: mut });
      this._setOutbox(q);
      return { rev: save.rev || 0, queued: true };
    }
  }

  async flushOutbox() {
    const q = this._outbox(); const left = []; let sent = 0;
    for (const item of q) {
      try {
        await this._req(this._path(item.save.slot || 'main'), {
          method: 'PUT', write: true,
          headers: { 'if-match': String(item.save.rev || 0) },
          body: item, // idempotent via clientMutationId
        });
        sent++;
      } catch (e) { if (e.status !== 409) left.push(item); }
    }
    this._setOutbox(left);
    return { sent, remaining: left.length };
  }

  /** Pull cloud save; returns sealed blob or null when none exists yet. */
  async pull(slot = 'main') {
    try {
      const data = await this._req(this._path(slot));
      // Verify the blob as stored before trusting it; server rev (column)
      // is authoritative and gets folded in + resealed only after verify.
      if ((data.save?.version ?? 1) >= SAVE_VERSION && !verifySave(data.save).ok) return null;
      const save = migrateSave(data.save);
      if (!verifySave(save).ok) return null;
      return seal({ ...save, rev: data.rev ?? save.rev });
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }
}

/**
 * Newer-wins merge decision, pure: which side should the player keep?
 * rev (server-ordered) beats savedAt (device clocks lie).
 */
export function pickNewer(local, cloud) {
  if (!local) return { keep: 'cloud', save: cloud };
  if (!cloud) return { keep: 'local', save: local };
  if ((cloud.rev || 0) !== (local.rev || 0)) {
    return (cloud.rev || 0) > (local.rev || 0)
      ? { keep: 'cloud', save: cloud } : { keep: 'local', save: local };
  }
  return (cloud.savedAt || 0) > (local.savedAt || 0)
    ? { keep: 'cloud', save: cloud } : { keep: 'local', save: local };
}
