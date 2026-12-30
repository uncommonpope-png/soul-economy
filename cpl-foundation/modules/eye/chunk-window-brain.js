// chunk-window-brain.js — Eye cycle 10 original module (not wired, not live).
// Bigger street without choking: world is a grid of seeded chunks, only a
// window around the player exists (Pope Dec 29-30: world/street too small,
// choppy; Seshat's Pink Cloud Street is the safe origin you walk out of
// seamlessly, additive only). Pure logic, no renderer: caller asks which
// chunks to build/drop and at what detail; caller builds geometry.
// Grafts studied (ideas, no code copied): zombie-road-trip wiki — 100m
// chunks from (seed,cx,cz), nearest-first load on a time budget, unload
// with hysteresis; nomio — circular window, nearest-first GPU budget,
// fog/far scale with view distance; Terrakiln — LOD rings by distance.
// Eye better-version: origin chunk PINNED (Pink Cloud safe street never
// unloads), fade-in ring so far chunks never pop (Pope: pop-in far/faded),
// and a hard per-tick build budget so streaming can never cause the chop.

export function createChunkWindowBrain(cfg = {}) {
  const chunkSize = cfg.chunkSize ?? 96;     // world units per chunk side
  const loadRadius = cfg.loadRadius ?? 2;    // chunks kept around player (5x5)
  const unloadRadius = cfg.unloadRadius ?? loadRadius + 1; // hysteresis ring
  const buildBudget = cfg.buildBudget ?? 2;  // max chunk builds per tick
  const seed = cfg.seed ?? 222;
  const pinned = new Set(cfg.pinned ?? ['0,0']); // Pink Cloud origin street
  const loaded = new Map(); // "cx,cz" -> {cx,cz,lod,seed}
  const events = [];
  let tickCount = 0;

  const key = (cx, cz) => cx + ',' + cz;
  // Deterministic per-chunk seed: same chunk rebuilds identical every visit,
  // so unloaded chunks cost zero storage (delta-only persistence later).
  function chunkSeed(cx, cz) {
    let h = seed ^ (cx * 374761393) ^ (cz * 668265263);
    h = (h ^ (h >> 13)) * 1274126177;
    return (h ^ (h >> 16)) >>> 0;
  }
  const chunkAt = (x, z) => [Math.floor(x / chunkSize), Math.floor(z / chunkSize)];
  // Detail by ring distance: 0 full (player chunk + neighbours), 1 mid,
  // 2 far/faded silhouette. Fog far should sit just past the far ring.
  function lodFor(dist) { return dist <= 1 ? 0 : dist <= loadRadius ? 1 : 2; }

  // One streaming tick at player position. Returns {build, drop, lodChanges}
  // for the caller to apply to the scene; build is nearest-first and capped
  // at buildBudget, the rest stay queued for later ticks (no frame spike).
  function tick(px, pz) {
    tickCount++;
    const [pcx, pcz] = chunkAt(px, pz);
    const wanted = [];
    for (let cx = pcx - loadRadius; cx <= pcx + loadRadius; cx++)
      for (let cz = pcz - loadRadius; cz <= pcz + loadRadius; cz++) {
        const dist = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)); // square window
        wanted.push({ cx, cz, dist });
      }
    const missing = wanted
      .filter(w => !loaded.has(key(w.cx, w.cz)))
      .sort((a, b) => a.dist - b.dist || a.cx - b.cx || a.cz - b.cz);
    const build = [];
    for (const w of missing.slice(0, buildBudget)) {
      const rec = { cx: w.cx, cz: w.cz, lod: lodFor(w.dist), seed: chunkSeed(w.cx, w.cz), fade: 0 };
      loaded.set(key(w.cx, w.cz), rec);
      build.push(rec);
      events.push({ tick: tickCount, type: 'build', cx: w.cx, cz: w.cz, lod: rec.lod });
    }
    // LOD follows the player: chunks upgrade as you approach, downgrade
    // behind you, instead of rebuilding. Fade ramps 0->1 on new chunks.
    const lodChanges = [];
    for (const w of wanted) {
      const rec = loaded.get(key(w.cx, w.cz));
      if (!rec) continue;
      const lod = lodFor(w.dist);
      if (rec.lod !== lod) { lodChanges.push({ cx: w.cx, cz: w.cz, from: rec.lod, to: lod }); rec.lod = lod; }
      if (rec.fade < 1) rec.fade = Math.min(1, rec.fade + 0.25);
    }
    // Drop only past the hysteresis ring (crossing a border back and forth
    // never thrashes build/drop), and never drop a pinned chunk.
    const drop = [];
    for (const [k, rec] of loaded) {
      const dist = Math.max(Math.abs(rec.cx - pcx), Math.abs(rec.cz - pcz));
      if (dist > unloadRadius && !pinned.has(k)) {
        loaded.delete(k);
        drop.push({ cx: rec.cx, cz: rec.cz });
        events.push({ tick: tickCount, type: 'drop', cx: rec.cx, cz: rec.cz });
      }
    }
    return { build, drop, lodChanges, queued: missing.length - build.length };
  }

  return {
    tick, chunkAt, chunkSeed,
    loaded: () => [...loaded.values()],
    isLoaded: (cx, cz) => loaded.has(key(cx, cz)),
    fogFar: () => (loadRadius + 1.5) * chunkSize, // fog hides the window edge
    events: () => [...events],
  };
}
