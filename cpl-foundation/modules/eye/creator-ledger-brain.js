// creator-ledger-brain.js — Eye cycle 18 (2026-12-30 02:09 CST), original.
// Closes Pope's unseen-marker failure in code: god-mode events were
// emitted into the air (cycle 17). This is the receiving end — an
// append-only, event-sourced ledger wired into the eye-loop blackboard
// so every place/move/marker Pope makes in creator mode lands as data
// Betty can read, diff, and write into the real game code.
// Lessons grafted (journal cycle 18):
// (1) command/event-sourcing: an action is data — stored, replayed,
//     reversed; mutation-in-place forgets itself (command-pattern
//     literature). Ledger folds events, never trusts a live object.
// (2) layout file is the handoff: stable sorted JSON, one diffable
//     record per piece, fingerprint marks stale/dirty vs saved
//     (Directed Workbench lesson); exportPatch() = small reviewable
//     added/moved/removed/markers patch, not a whole-world rewrite.
// (3) markers are notes with a lifecycle (scene-notes pattern):
//     unseen -> acked by Betty, never silently dropped; a marker
//     Pope drops IS a message and stays in the inbox until read.
// (4) replay validates: occupancy clash / unknown id / undo mismatch
//     become NAMED anomalies, skipped — corrupt save never crashes
//     the game or silently overwrites a placed piece.
// Pure logic, no THREE/DOM. NOT wired live; Pope grade owed.

const MUTATING = new Set(['placed', 'moved', 'marker-placed', 'undo']);

function fnv(str) { // small stable fingerprint, not crypto
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
const cellKey = (x, z) => `${x},${z}`;
const piece = p => ({ id: p.id, itemId: p.itemId, x: p.x, z: p.z,
                      rotY: p.rotY ?? 0, color: p.color ?? null });
const mark = m => ({ id: m.id, x: m.x, z: m.z, y: m.y ?? 0,
                     note: m.note ?? '', seen: !!m.seen });

export function createCreatorLedger({ version = 1 } = {}) {
  const placed = new Map();       // id -> piece
  const occupied = new Map();     // "x,z" -> id
  const markers = new Map();      // id -> marker
  const log = [];                 // append-only mutating events, seq'd
  const undoMirror = [];          // mirrors god-mode undo stack for fold
  const anomalies = [];
  let seq = 0, refusals = 0;
  let savedFingerprint = null, savedSnapshot = null;

  const anomaly = (kind, ev) => anomalies.push({ kind, seq: ev.seq ?? null, id: ev.id ?? null });

  function applyPlaced(ev) {
    if (placed.has(ev.id)) return anomaly('duplicate-place', ev);
    const cell = cellKey(ev.x, ev.z);
    if (occupied.has(cell)) return anomaly('occupied-on-replay', ev);
    placed.set(ev.id, piece(ev)); occupied.set(cell, ev.id);
    undoMirror.push({ op: 'place', id: ev.id });
  }
  function applyMoved(ev) {
    const p = placed.get(ev.id);
    if (!p) return anomaly('move-unknown-id', ev);
    const cell = cellKey(ev.x, ev.z);
    if (occupied.has(cell) && occupied.get(cell) !== ev.id)
      return anomaly('occupied-on-replay', ev);
    undoMirror.push({ op: 'move', id: ev.id, from: { x: p.x, z: p.z } });
    occupied.delete(cellKey(p.x, p.z));
    Object.assign(p, piece({ ...p, ...ev })); occupied.set(cell, ev.id);
  }
  function applyUndo(ev) {
    const top = undoMirror[undoMirror.length - 1];
    if (!top || top.op !== ev.op || top.id !== ev.id)
      return anomaly('undo-mismatch', ev);
    undoMirror.pop();
    const p = placed.get(ev.id);
    if (!p) return anomaly('undo-unknown-id', ev);
    occupied.delete(cellKey(p.x, p.z));
    if (ev.op === 'place') placed.delete(ev.id);
    else { p.x = top.from.x; p.z = top.from.z; occupied.set(cellKey(p.x, p.z), ev.id); }
  }

  // record(ev): every god-mode event. Mutating ones enter the log with
  // a sequence number; refusals are counted (Pope felt them) but are
  // not commands — replaying a refusal would change nothing.
  function record(ev) {
    if (!ev?.type) return null;
    if (ev.type === 'place-refused') { refusals++; return null; }
    if (!MUTATING.has(ev.type)) return null;
    const entry = { ...ev, seq: ++seq };
    log.push(entry);
    if (ev.type === 'placed') applyPlaced(entry);
    else if (ev.type === 'moved') applyMoved(entry);
    else if (ev.type === 'undo') applyUndo(entry);
    else if (ev.type === 'marker-placed') {
      if (markers.has(ev.id)) anomaly('duplicate-marker', entry);
      else markers.set(ev.id, mark(ev));
    }
    return entry;
  }

  const snapshot = () => ({
    version,
    placed: [...placed.values()].sort((a, b) => a.id - b.id).map(piece),
    markers: [...markers.values()].sort((a, b) => a.id - b.id).map(mark),
  });
  // Stable serialization: fixed key order + sorted records, so a save
  // that changes nothing produces no diff (level-file lesson).
  const serialize = () => JSON.stringify({ ...snapshot(), log }, null, 1);
  const fingerprint = () => fnv(JSON.stringify(snapshot()));
  const isDirty = () => savedFingerprint !== fingerprint();

  function save() { // returns the file text Betty persists; marks clean
    savedSnapshot = snapshot(); savedFingerprint = fingerprint();
    return serialize();
  }

  // The handoff patch vs last save: what Betty writes into game code.
  function exportPatch() {
    const cur = snapshot(), old = savedSnapshot ?? { placed: [], markers: [] };
    const oldById = new Map(old.placed.map(p => [p.id, p]));
    const curById = new Map(cur.placed.map(p => [p.id, p]));
    const added = cur.placed.filter(p => !oldById.has(p.id));
    const removed = old.placed.filter(p => !curById.has(p.id));
    const moved = cur.placed.filter(p => {
      const o = oldById.get(p.id);
      return o && (o.x !== p.x || o.z !== p.z || o.rotY !== p.rotY || o.color !== p.color);
    }).map(p => ({ ...p, from: { x: oldById.get(p.id).x, z: oldById.get(p.id).z } }));
    const oldMarkers = new Set(old.markers.map(m => m.id));
    const newMarkers = cur.markers.filter(m => !oldMarkers.has(m.id));
    return { added, removed, moved, newMarkers,
             empty: !added.length && !removed.length && !moved.length && !newMarkers.length };
  }

  const unseenMarkers = () => [...markers.values()].filter(m => !m.seen).map(mark);
  function ackMarker(id) { const m = markers.get(id); if (m) m.seen = true; return !!m; }

  return { record, snapshot, serialize, fingerprint, isDirty, save,
           exportPatch, unseenMarkers, ackMarker,
           get seq() { return seq; }, get refusals() { return refusals; },
           get anomalies() { return [...anomalies]; },
           get log() { return [...log]; } };
}

// Replay a serialized ledger from scratch (event sourcing rebuild).
// Returns a fresh ledger folded from the log; anomalies named, not thrown.
export function replayLedger(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const ledger = createCreatorLedger({ version: data.version ?? 1 });
  for (const ev of data.log ?? []) ledger.record(ev);
  // Marker seen-state is inbox state, not a world command: restore it.
  for (const m of data.markers ?? []) if (m.seen) ledger.ackMarker(m.id);
  return ledger;
}

// --- Wiring into the eye-loop (cycle 15 connector) -------------------
// god-mode events -> ledger -> blackboard.creator; a fresh marker also
// raises 'marker-for-betty' so Betty's side is notified the same step,
// with coordinates — the exact thing missing at (-52,-122).
export function wireCreatorLedger(loop, ledger) {
  const publish = () => {
    loop.blackboard.creator = {
      placed: ledger.snapshot().placed.length,
      unseenMarkers: ledger.unseenMarkers(),
      dirty: ledger.isDirty(), seq: ledger.seq,
      anomalies: ledger.anomalies.length,
    };
  };
  for (const type of [...MUTATING, 'place-refused']) {
    loop.on(type, (ev) => {
      ledger.record(ev);
      if (type === 'marker-placed')
        loop.emit('marker-for-betty', { id: ev.id, x: ev.x, z: ev.z, note: ev.note ?? '' });
      publish();
    });
  }
  publish();
  return loop;
}
