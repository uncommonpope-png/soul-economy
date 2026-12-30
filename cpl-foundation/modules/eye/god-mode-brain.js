// god-mode-brain.js — Eye cycle 17 (2026-12-30 01:59 CST), original.
// Pope Dec 30: god mode = simple tap up/down + directional pad/diagonals,
// fly to skybox and every grid/square/block, place/move things; editor
// currently horrible; marker (-52,-122) placed but Betty could not see it.
// Lessons grafted (journal cycle 17):
// (1) goal pose vs shown pose, shown eases to goal 1-exp(-rate*dt),
//     zoom/altitude ease in log space (littlecity MIT camera.ts study) —
//     no snap, identical at any fps;
// (2) clamp every pose: pitch, bounds, altitude floor..skybox — editor
//     cameras never go under the world (Crown/Arma editor docs);
// (3) placement = ghost + grid snap + occupancy refusal + rotate snap,
//     camera locks while dragging a piece (TransformControls pattern:
//     dragging-changed disables camera, else both move at once);
// (4) traverse speed scales with altitude — street level precise,
//     skybox level crosses the city (RTS overhead pan lesson);
// (5) a marker is an EVENT with coordinates, not a mesh only Pope sees —
//     Betty reads marker-placed {x,z,note} off the loop blackboard.
// Pure data out, no THREE/DOM. NOT wired live, no Pope grade.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const snapTo = (v, step) => step > 0 ? Math.round(v / step) * step : v;

export function createGodMode(opts = {}) {
  const cfg = {
    bounds: 290,          // foundation +-290 (surgeon log 01:55)
    floorY: 1.6, skyY: 600, // CPL fly clamp floorY..+600
    tapStep: 6,           // one tap up/down = this many units of goal alt
    baseSpeed: 14,        // d-pad speed at street level
    maxSpeedFactor: 9,    // at skybox, traverse 9x faster
    easeRate: 7,          // shown->goal damping
    snap: 7,              // CPL plot spacing sp=7 (surgeon 01:43)
    rotateSnapDeg: 15,
    pitchMin: -80, pitchMax: 85,
    overheadPitch: 72, overheadAlt: 160,
    ...opts,
  };
  const goal = { x: 0, y: 12, z: 24, yaw: 0, pitch: 35 };
  const shown = { ...goal };
  const s = {
    mode: 'god', // 'god' | 'overhead' | 'walk' (walk = brain idle)
    dragging: false, ghost: null, // {itemId,x,z,rotY,color,valid,reason}
    placed: new Map(), // id -> {itemId,x,z,rotY,color}
    occupied: new Set(), // "x,z" snapped cells
    markers: [], undoStack: [], nextId: 1, time: 0,
  };
  const events = [];
  const cellKey = (x, z) => `${x},${z}`;

  function setMode(mode) {
    if (!['god', 'overhead', 'walk'].includes(mode) || mode === s.mode) return snapshot();
    s.mode = mode;
    if (mode === 'overhead') { goal.pitch = cfg.overheadPitch; goal.y = Math.max(goal.y, cfg.overheadAlt); }
    events.push({ type: 'god-mode', mode });
    return snapshot();
  }
  // Pope's tap: discrete, countable, no hold-to-fly fumbling on phone.
  function tapUp(n = 1) { goal.y = clamp(goal.y + cfg.tapStep * n, cfg.floorY, cfg.skyY); return snapshot(); }
  function tapDown(n = 1) { goal.y = clamp(goal.y - cfg.tapStep * n, cfg.floorY, cfg.skyY); return snapshot(); }
  function flyTo(x, z, y) {
    goal.x = clamp(x, -cfg.bounds, cfg.bounds);
    goal.z = clamp(z, -cfg.bounds, cfg.bounds);
    if (y !== undefined) goal.y = clamp(y, cfg.floorY, cfg.skyY);
    return snapshot();
  }
  // The marker Pope drops IS the message to Betty: coords + note as event.
  function dropMarker(note = '') {
    const m = { id: s.nextId++, x: Math.round(shown.x), z: Math.round(shown.z),
                y: Math.round(shown.y), note, at: s.time };
    s.markers.push(m);
    events.push({ type: 'marker-placed', ...m });
    return m;
  }
  function beginGhost(itemId, color = null) {
    s.ghost = { itemId, x: snapTo(goal.x, cfg.snap), z: snapTo(goal.z, cfg.snap),
                rotY: 0, color, valid: true, reason: null };
    validateGhost();
    return snapshot();
  }
  function validateGhost() {
    if (!s.ghost) return;
    const g = s.ghost;
    g.x = clamp(snapTo(g.x, cfg.snap), -cfg.bounds, cfg.bounds);
    g.z = clamp(snapTo(g.z, cfg.snap), -cfg.bounds, cfg.bounds);
    g.valid = !s.occupied.has(cellKey(g.x, g.z));
    g.reason = g.valid ? null : 'occupied';
  }
  function moveGhost(x, z) { if (s.ghost) { s.ghost.x = x; s.ghost.z = z; validateGhost(); } return snapshot(); }
  function rotateGhost(steps = 1) {
    if (s.ghost) s.ghost.rotY = (s.ghost.rotY + steps * cfg.rotateSnapDeg) % 360;
    return snapshot();
  }
  function recolorGhost(color) { if (s.ghost) s.ghost.color = color; return snapshot(); }
  function setDragging(on) { s.dragging = !!on; return snapshot(); } // locks camera
  function confirmPlace() {
    if (!s.ghost) return null;
    validateGhost();
    if (!s.ghost.valid) { events.push({ type: 'place-refused', reason: s.ghost.reason, x: s.ghost.x, z: s.ghost.z }); return null; }
    const p = { id: s.nextId++, ...s.ghost }; delete p.valid; delete p.reason;
    s.placed.set(p.id, p); s.occupied.add(cellKey(p.x, p.z));
    s.undoStack.push({ op: 'place', id: p.id });
    events.push({ type: 'placed', ...p }); // Betty writes this into game code
    s.ghost = null;
    return p;
  }
  function movePlaced(id, x, z) {
    const p = s.placed.get(id); if (!p) return null;
    const nx = clamp(snapTo(x, cfg.snap), -cfg.bounds, cfg.bounds);
    const nz = clamp(snapTo(z, cfg.snap), -cfg.bounds, cfg.bounds);
    if (s.occupied.has(cellKey(nx, nz)) && cellKey(nx, nz) !== cellKey(p.x, p.z)) {
      events.push({ type: 'place-refused', reason: 'occupied', x: nx, z: nz }); return null;
    }
    s.undoStack.push({ op: 'move', id, from: { x: p.x, z: p.z } });
    s.occupied.delete(cellKey(p.x, p.z)); p.x = nx; p.z = nz; s.occupied.add(cellKey(nx, nz));
    events.push({ type: 'moved', ...p });
    return p;
  }
  function undo() {
    const u = s.undoStack.pop(); if (!u) return snapshot();
    if (u.op === 'place') { const p = s.placed.get(u.id); if (p) { s.occupied.delete(cellKey(p.x, p.z)); s.placed.delete(u.id); } }
    if (u.op === 'move') { const p = s.placed.get(u.id); if (p) { s.occupied.delete(cellKey(p.x, p.z)); p.x = u.from.x; p.z = u.from.z; s.occupied.add(cellKey(p.x, p.z)); } }
    events.push({ type: 'undo', op: u.op, id: u.id });
    return snapshot();
  }

  // input: {dpadX,dpadZ} each -1..1 (diagonals allowed), yawDelta,
  // pitchDelta, holdUp/holdDown bools (continuous alt, tap is primary)
  function tick(dt, input = {}) {
    if (!(dt > 0) || s.mode === 'walk') return snapshot();
    s.time += dt;
    if (!s.dragging) { // camera locked while dragging a piece
      let dx = clamp(input.dpadX ?? 0, -1, 1), dz = clamp(input.dpadZ ?? 0, -1, 1);
      const mag = Math.hypot(dx, dz);
      if (mag > 1) { dx /= mag; dz /= mag; } // diagonal never faster
      // speed scales with altitude (log): precise low, fast high
      const altT = clamp(Math.log(Math.max(goal.y, 1)) / Math.log(cfg.skyY), 0, 1);
      const speed = cfg.baseSpeed * (1 + (cfg.maxSpeedFactor - 1) * altT);
      const sin = Math.sin(goal.yaw), cos = Math.cos(goal.yaw);
      goal.x = clamp(goal.x + (sin * dz + cos * dx) * speed * dt, -cfg.bounds, cfg.bounds);
      goal.z = clamp(goal.z + (cos * dz - sin * dx) * speed * dt, -cfg.bounds, cfg.bounds);
      if (input.holdUp) goal.y = clamp(goal.y + cfg.tapStep * 4 * dt, cfg.floorY, cfg.skyY);
      if (input.holdDown) goal.y = clamp(goal.y - cfg.tapStep * 4 * dt, cfg.floorY, cfg.skyY);
      goal.yaw += input.yawDelta ?? 0;
      goal.pitch = clamp(goal.pitch + (input.pitchDelta ?? 0), cfg.pitchMin, cfg.pitchMax);
    }
    // ghost rides the goal target until explicitly moved
    if (s.ghost && input.ghostFollows !== false && !s.dragging) {
      s.ghost.x = goal.x; s.ghost.z = goal.z; validateGhost();
    }
    // shown eases to goal; altitude in log space (zoom lesson)
    const k = 1 - Math.exp(-cfg.easeRate * dt);
    for (const f of ['x', 'z', 'yaw', 'pitch']) shown[f] += (goal[f] - shown[f]) * k;
    shown.y = Math.exp(Math.log(shown.y) + (Math.log(goal.y) - Math.log(shown.y)) * k);
    return snapshot();
  }
  function snapshot() {
    return {
      mode: s.mode, goal: { ...goal }, shown: { ...shown },
      dragging: s.dragging, ghost: s.ghost ? { ...s.ghost } : null,
      placed: [...s.placed.values()], markers: [...s.markers],
      canUndo: s.undoStack.length > 0,
      // peek, NOT drain: snapshot() is called by every method, so a
      // destructive read ate 'placed' events before the loop saw them
      // (caught cycle 18 ledger test). Consumers call drainEvents().
      events: [...events],
    };
  }
  return { tick, snapshot, drainEvents: () => events.splice(0), setMode, tapUp, tapDown, flyTo, dropMarker,
           beginGhost, moveGhost, rotateGhost, recolorGhost, setDragging,
           confirmPlace, movePlaced, undo, cfg, state: s };
}
