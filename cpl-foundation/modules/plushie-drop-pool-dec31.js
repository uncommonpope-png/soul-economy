// modules/plushie-drop-pool-dec31.js — Betty, Pope Dec 31 2026.
// Falling plushie drops were made fresh per kill (4 full GLB
// SkeletonUtils clones + cash/bag/heart groups in playable-game,
// 8 instanced blobs in plushie-drop-foundation, 2 pickups in
// mechanics-street, 1 box plushie in blueprint) with no live cap
// in playable/mechanics, so a fight stacked dozens of skinned
// clones sitting in the scene for 26s+ each. This pool is the
// shared fix: hard live cap, meshes reused by key after warmup
// (zero new Mesh/Material/clone per kill), caller recycles the
// oldest drop when full, expiry handled by caller life timers.
// Pure JS, no THREE/DOM — unit-testable, renderer-agnostic.
export class DropPool {
  constructor(cap = 40) {
    this.cap = cap;
    this.free = new Map(); // key -> [obj]
    this.live = 0;
    this.made = 0;    // objects ever constructed via make()
    this.reused = 0;  // acquires served from the pool
    this.recycled = 0; // caller-forced oldest-drop evictions
  }
  // Returns a pooled object, a fresh make() under cap, or null
  // when at cap with nothing free (caller evicts oldest, retries).
  acquire(key, make) {
    const a = this.free.get(key);
    if (a && a.length) { this.live++; this.reused++; return a.pop(); }
    if (this.live >= this.cap) return null;
    this.live++; this.made++;
    return make();
  }
  // Park obj for reuse. Returns false if the free list is full
  // (caller should dispose shared-asset-safe / drop reference).
  release(key, obj) {
    this.live = Math.max(0, this.live - 1);
    let a = this.free.get(key);
    if (!a) { a = []; this.free.set(key, a); }
    if (a.length >= this.cap) return false;
    a.push(obj);
    return true;
  }
  freeCount() {
    let n = 0;
    for (const a of this.free.values()) n += a.length;
    return n;
  }
  stats() {
    return { cap: this.cap, live: this.live, free: this.freeCount(),
      made: this.made, reused: this.reused, recycled: this.recycled };
  }
}
// Expiry sweep for plain drop records {born|life}: returns removed.
export function sweepExpired(list, now, ttl, onExpire) {
  let removed = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i];
    const age = typeof d.life === 'number' ? ttl - d.life
      : now - (d.born ?? now);
    if (age >= ttl) {
      list.splice(i, 1); removed++;
      if (onExpire) onExpire(d);
    }
  }
  return removed;
}
