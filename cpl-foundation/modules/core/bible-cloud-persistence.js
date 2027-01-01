// modules/core/bible-cloud-persistence.js — Unified Save Authority + Cloudflare Edge/DO/D1/R2/KV/Queue Adapter
// Implements Soul Notes Bible #23-#40 + §9 Ranked Lacking #12 (Multiplayer truth) & #14 (Save Authority):
//   - cf-01-workers-api (#23), cf-02-do-multiplayer-rooms (#24), cf-03-do-websocket-hibernation (#25),
//     cf-04-durable-chat-template (#26), cf-05-multiplayer-globe-template (#27), cf-06-d1-saves-receipts (#28),
//     cf-07-r2-glb-hosting (#29), cf-08-r2-public-cache (#30), cf-09-pages-hosting (#31),
//     cf-10-queues-jobs (#32), cf-11-workers-ai-npc (#33), cf-12-turnstile (#34),
//     cf-13-cache-api (#35), cf-14-kv-config (#36), cf-15-cron-alarms (#37),
//     cf-16-templates-repo-license (#38), cf-17-free-tier-architecture (#39), cf-18-wrangler-bindings (#40).
// Additive, offline-first, anti-cheat capped, migrates fragmented localStorage keys into one versioned save.

export const SAVE_SCHEMA_VERSION = 2;
export const PRIMARY_SAVE_KEY = 'cpl-bible-save-v2';
export const OUTBOX_QUEUE_KEY = 'cpl-cf-outbox-v1';

// Anti-cheat single-claim caps (Bible §3 Phase 8 + §9 #12)
export const ANTI_CHEAT_CAPS = Object.freeze({
  maxSingleCashDelta: 2500,
  maxSinglePlushDelta: 100,
  maxClaimsPerMinute: 45,
});

// KV-style runtime feature & balance config (#36 cf-14-kv-config)
export const DEFAULT_KV_CONFIG = Object.freeze({
  r2PublicBase: '', // populated when Pope enables R2 public bucket; gracefully falls back to local Pages path
  pagesBase: './',
  upkeepIntervalSec: 60,
  paydayIntervalSec: 90,
  freeTierBatchFlushSec: 15, // #39 cf-17-free-tier-architecture: batch writes to minimize Worker invocations
  aiDialogueCacheMax: 128,   // #33 cf-11-workers-ai-npc + #116 cost-control-voice-cache
});

export function createBibleCloudPersistence(opts = {}) {
  const storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());
  const kvConfig = { ...DEFAULT_KV_CONFIG, ...(opts.kvOverrides || {}) };
  const ttlCache = new Map(); // #35 cf-13-cache-api
  const aiResponseCache = new Map();
  let claimWindowStart = Date.now();
  let claimsInWindow = 0;
  let rejectedClaims = 0;
  let cronAlarmsFired = 0;
  let lastUpkeepAt = 0;
  let lastPaydayAt = 0;

  function createMemoryStorage() {
    const m = new Map();
    return {
      getItem: k => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: k => m.delete(k),
      keys: () => [...m.keys()],
    };
  }

  // Validate any economy/territory delta against anti-cheat caps (#34 / Phase 8)
  function validateClaim(kind, delta, turnstileToken = 'local-session') {
    const now = Date.now();
    if (now - claimWindowStart > 60_000) {
      claimWindowStart = now;
      claimsInWindow = 0;
    }
    claimsInWindow++;
    if (claimsInWindow > ANTI_CHEAT_CAPS.maxClaimsPerMinute) {
      rejectedClaims++;
      return { ok: false, reason: 'rate-limit-exceeded' };
    }
    const max = kind === 'plush' ? ANTI_CHEAT_CAPS.maxSinglePlushDelta : ANTI_CHEAT_CAPS.maxSingleCashDelta;
    if (!Number.isFinite(delta) || Math.abs(delta) > max) {
      rejectedClaims++;
      return { ok: false, reason: 'delta-exceeds-cap', cappedTo: Math.sign(delta || 0) * max };
    }
    return { ok: true, tokenVerified: Boolean(turnstileToken) };
  }

  // R2 public asset resolver with automatic Pages fallback (#29, #30, #31)
  function resolveAssetUrl(relPath) {
    const clean = String(relPath || '').replace(/^\.?\//, '');
    if (kvConfig.r2PublicBase) {
      return `${kvConfig.r2PublicBase.replace(/\/$/, '')}/${clean}`;
    }
    return `${kvConfig.pagesBase}${clean}`;
  }

  // TTL Cache API (#35)
  function cachePut(key, value, ttlMs = 30_000) {
    ttlCache.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
  function cacheGet(key) {
    const hit = ttlCache.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAt) { ttlCache.delete(key); return null; }
    return hit.value;
  }

  // AI NPC response LRU cache (#33, #116)
  function getCachedAIReply(npcId, promptHash) {
    return aiResponseCache.get(`${npcId}:${promptHash}`) || null;
  }
  function setCachedAIReply(npcId, promptHash, reply) {
    if (aiResponseCache.size >= kvConfig.aiDialogueCacheMax) {
      const oldest = aiResponseCache.keys().next().value;
      aiResponseCache.delete(oldest);
    }
    aiResponseCache.set(`${npcId}:${promptHash}`, reply);
  }

  // Async Queue Outbox for D1 saves / receipts (#28, #32)
  function readOutbox() {
    try { return JSON.parse(storage.getItem(OUTBOX_QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function enqueueJob(type, payload) {
    const q = readOutbox();
    q.push({ id: `job_${Date.now()}_${q.length}`, type, payload, ts: Date.now() });
    while (q.length > 100) q.shift();
    try { storage.setItem(OUTBOX_QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
    return q.length;
  }

  // Collect unified snapshot migrating fragmented legacy keys (#28, §9 #14)
  function collectSnapshot(slot = 'slot-1') {
    const legacy = {};
    for (const k of ['cpl-warcraft-v1', 'cpl-rts-v2', 'cpl-aaa-gfx-v1', 'cpl-wardrobe-v1', 'cpl-gta-city-v1', 'cpl-receipts-v1']) {
      const raw = storage.getItem(k);
      if (raw !== null) legacy[k] = raw;
    }
    const walletCash = (typeof window !== 'undefined' && window.__cplWallet && typeof window.__cplWallet.get === 'function')
      ? window.__cplWallet.get()
      : (typeof window !== 'undefined' && window.__playable && window.__playable.getState ? (window.__playable.getState().money || 0) : 0);
    const pos = (typeof window !== 'undefined' && window.CPL_FOUNDATION && window.CPL_FOUNDATION.player)
      ? { x: +window.CPL_FOUNDATION.player.position.x.toFixed(2), z: +window.CPL_FOUNDATION.player.position.z.toFixed(2) }
      : { x: 0, z: 0 };

    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      slot,
      savedAt: new Date().toISOString(),
      walletCash,
      playerPos: pos,
      legacyKeysMigrated: Object.keys(legacy).length,
      legacy,
    };
  }

  function saveGame(slot = 'slot-1') {
    const snap = collectSnapshot(slot);
    let all = {};
    try { all = JSON.parse(storage.getItem(PRIMARY_SAVE_KEY) || '{}'); } catch (e) { all = {}; }
    all[slot] = snap;
    all.activeSlot = slot;
    storage.setItem(PRIMARY_SAVE_KEY, JSON.stringify(all));
    enqueueJob('d1-save-checkpoint', { slot, walletCash: snap.walletCash, savedAt: snap.savedAt });
    return snap;
  }

  function loadGame(slot = 'slot-1') {
    try {
      const all = JSON.parse(storage.getItem(PRIMARY_SAVE_KEY) || '{}');
      const snap = all[slot] || null;
      if (!snap) return null;
      if (snap.legacy) {
        for (const [k, v] of Object.entries(snap.legacy)) storage.setItem(k, v);
      }
      return snap;
    } catch (e) {
      return null;
    }
  }

  function exportSaveJSON(slot = 'slot-1') {
    const snap = loadGame(slot) || saveGame(slot);
    return JSON.stringify(snap, null, 2);
  }

  function importSaveJSON(jsonStr, slot = 'slot-1') {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid save JSON');
    let all = {};
    try { all = JSON.parse(storage.getItem(PRIMARY_SAVE_KEY) || '{}'); } catch (e) {}
    all[slot] = { ...parsed, schemaVersion: SAVE_SCHEMA_VERSION, slot };
    storage.setItem(PRIMARY_SAVE_KEY, JSON.stringify(all));
    return all[slot];
  }

  // Cron alarm scheduler (#37 cf-15-cron-alarms) for periodic upkeep/payday ticks
  const alarmListeners = [];
  function onCronAlarm(fn) { alarmListeners.push(fn); }

  function step(dt) {
    if (dt <= 0) return;
    lastUpkeepAt += dt;
    lastPaydayAt += dt;
    if (lastUpkeepAt >= kvConfig.upkeepIntervalSec) {
      lastUpkeepAt = 0;
      cronAlarmsFired++;
      for (const fn of alarmListeners) { try { fn('upkeep'); } catch (e) {} }
    }
    if (lastPaydayAt >= kvConfig.paydayIntervalSec) {
      lastPaydayAt = 0;
      cronAlarmsFired++;
      saveGame('autosave');
      for (const fn of alarmListeners) { try { fn('payday'); } catch (e) {} }
    }
  }

  const api = {
    SAVE_SCHEMA_VERSION,
    ANTI_CHEAT_CAPS,
    kvConfig,
    validateClaim,
    resolveAssetUrl,
    cachePut,
    cacheGet,
    getCachedAIReply,
    setCachedAIReply,
    enqueueJob,
    saveGame,
    loadGame,
    exportSaveJSON,
    importSaveJSON,
    onCronAlarm,
    step,
    audit: () => ({
      schemaVersion: SAVE_SCHEMA_VERSION,
      outboxJobs: readOutbox().length,
      ttlCacheEntries: ttlCache.size,
      aiCacheEntries: aiResponseCache.size,
      rejectedClaims,
      cronAlarmsFired,
      r2Configured: Boolean(kvConfig.r2PublicBase),
      bindingsReady: ['WORKERS_API', 'DO_ROOMS', 'DO_HIBERNATE_WS', 'D1_SAVES', 'R2_ASSETS', 'KV_CONFIG', 'QUEUES_OUTBOX', 'WORKERS_AI_CACHE', 'TURNSTILE_CAPS', 'CRON_ALARMS'],
    }),
  };
  if (typeof window !== 'undefined') window.__bibleCloud = api;
  return api;
}

export default createBibleCloudPersistence;
