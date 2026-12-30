// population-brain.js — Eye cycle 25 (2026-12-30 03:19 CST), original.
// Audit finding: traffic passenger-exit -> eye-loop emits 'spawn-npc',
// and NOTHING consumed it. Pope's "cars pull up and people jump out"
// jumped out into the void: no identity, no faction roster, no cap,
// no despawn. Ninth straight wiring gap.
// Research grafted as pattern (no code copied):
//  - Stub-first identity: the person exists as a stable stub before any
//    body/renderer attaches; attach/detach never changes who they are,
//    so faction/quest/save references survive pooling.
//    https://traceyang.com/en/2026/07/13/living-city-crowds-population-orchestration/
//  - Three rings by distance: full AI near, reduced mid, statistical
//    far; spawn at the far edge, recycle, never allocate what you can
//    reuse (pooling). https://thita.ai/blog/system-design/gta-6-npc-ai-wanted-system
//  - Spawn is a request QUEUE with a budget, not instantaneous; overflow
//    policy is explicit (here: refuse by name, caller retries later).
// Laws: hard population cap (phone draw/AI budget), spawns throttled
// per tick (no frame hitch when 4 doors open), despawn only beyond a
// hysteresis ring (never pop out in front of Pope), duplicate spawn
// requests refused (same car+seat twice = one person), death frees the
// pool slot but the stub stays on record. Pure logic, no THREE/DOM.
// NOT wired live; Pope grade owed.

export function createPopulation(cfg = {}) {
  const cap = cfg.cap ?? 60;               // max live bodies at once
  const spawnsPerTick = cfg.spawnsPerTick ?? 2;
  const fullDist = cfg.fullDist ?? 70;     // inner ring: full AI
  const reducedDist = cfg.reducedDist ?? 160; // mid ring: route-follow
  const despawnDist = cfg.despawnDist ?? 240; // beyond: reclaim body
  const stubs = new Map();   // id -> stub (identity, survives pooling)
  const queue = [];          // pending spawn requests
  const seenSeats = new Set(); // "carId:index" idempotency
  let nextId = 1, tickCount = 0;
  const audit = { spawned: 0, refused: [], despawned: 0, deaths: 0, peak: 0 };

  const live = () => [...stubs.values()].filter(s => s.body);
  const tierFor = (d) => d <= fullDist ? 'full' : d <= reducedDist ? 'reduced' : 'statistical';

  // request({faction,x,z,carId,index,role}) -> {ok,why?|queued}
  // Stub is created NOW (identity first); body attaches when the queue
  // drains under budget. Refusals are named, never silent.
  function request(req = {}) {
    if (req.carId != null && req.index != null) {
      const seat = req.carId + ':' + req.index;
      if (seenSeats.has(seat)) { audit.refused.push({ why: 'duplicate-seat', seat }); return { ok: false, why: 'duplicate-seat' }; }
      seenSeats.add(seat);
    }
    if (live().length + queue.length >= cap) {
      audit.refused.push({ why: 'population-cap', faction: req.faction });
      return { ok: false, why: 'population-cap' };
    }
    const stub = { id: 'npc-' + (nextId++), faction: req.faction || 'civilian',
      x: req.x ?? 0, z: req.z ?? 0, role: req.role || 'pedestrian',
      body: false, alive: true, tier: 'queued', bornTick: tickCount };
    stubs.set(stub.id, stub); queue.push(stub.id);
    return { ok: true, queued: true, id: stub.id };
  }

  // tick(dt, player): drain queue throttled, retier by distance,
  // reclaim far bodies (stub remains, can reattach if demand returns).
  function tick(dt, player = { x: 0, z: 0 }) {
    tickCount++;
    const events = [];
    let budget = spawnsPerTick;
    while (queue.length && budget > 0) {
      const stub = stubs.get(queue.shift());
      if (!stub || !stub.alive) continue;
      stub.body = true; budget--; audit.spawned++;
      stub.tier = tierFor(Math.hypot(stub.x - player.x, stub.z - player.z));
      events.push({ type: 'npc-spawned', id: stub.id, faction: stub.faction,
                    x: stub.x, z: stub.z, tier: stub.tier });
    }
    for (const stub of stubs.values()) {
      if (!stub.body || !stub.alive) continue;
      const d = Math.hypot(stub.x - player.x, stub.z - player.z);
      if (d > despawnDist) { // hysteresis: despawn ring > reduced ring
        stub.body = false; stub.tier = 'statistical'; audit.despawned++;
        events.push({ type: 'npc-despawned', id: stub.id, reason: 'out-of-range' });
      } else stub.tier = tierFor(d);
    }
    audit.peak = Math.max(audit.peak, live().length);
    return events;
  }

  // Death: body freed immediately, stub kept (kill chain / saves refer
  // to the id), seat stays seen so the car cannot re-spawn the corpse.
  function kill(id) {
    const stub = stubs.get(id);
    if (!stub || !stub.alive) return { ok: false, why: 'unknown-or-dead' };
    stub.alive = false; stub.body = false; stub.tier = 'dead'; audit.deaths++;
    const qi = queue.indexOf(id); if (qi >= 0) queue.splice(qi, 1);
    return { ok: true, id };
  }

  // Move a live stub (renderer/AI reports position back for tiering).
  function move(id, x, z) { const s = stubs.get(id); if (s) { s.x = x; s.z = z; } return !!s; }

  return { request, tick, kill, move, audit,
    stub: (id) => stubs.get(id),
    roster: (faction) => [...stubs.values()].filter(s => s.alive && (!faction || s.faction === faction)),
    liveCount: () => live().length, queued: () => queue.length,
    tiers: () => live().reduce((a, s) => (a[s.tier] = (a[s.tier] || 0) + 1, a), {}) };
}

// Wiring: 'spawn-npc' (from traffic passenger-exit via eye-loop) finally
// has a consumer. Non-civilian spawns join the faction roster exactly
// once (faction.addMember itself has no duplicate guard — we guard).
// 'kill' with a victimId in our stubs frees the pool slot.
export function wirePopulation(loop, { population, faction } = {}) {
  if (!population) return loop;
  const rostered = new Set();
  loop.on('spawn-npc', (ev) => {
    const r = population.request({ faction: ev.faction, x: ev.x, z: ev.z,
                                   carId: ev.carId, index: ev.index });
    if (!r.ok) loop.emit('npc-spawn-refused', { why: r.why, carId: ev.carId, index: ev.index });
  });
  loop.on('kill', (ev) => {
    if (ev.victimId && population.stub(ev.victimId)) population.kill(ev.victimId);
  });
  loop.addSystem('world', 'population', (dt) => {
    const player = loop.blackboard.player || { x: 0, z: 0 };
    for (const e of population.tick(dt, player)) {
      loop.emit(e.type, e);
      if (e.type === 'npc-spawned' && faction && e.faction !== 'civilian'
          && !rostered.has(e.id) && faction.faction(e.faction)) {
        faction.addMember(e.faction, e.id); rostered.add(e.id);
        loop.emit('npc-joined-faction', { id: e.id, faction: e.faction });
      }
    }
    loop.blackboard.population = population.liveCount();
  });
  return loop;
}
