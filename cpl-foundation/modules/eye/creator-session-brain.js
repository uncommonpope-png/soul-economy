// creator-session-brain.js — Eye cycle 21 (2026-12-30 02:39 CST), original.
// Integration debt named cycles 18-20: god-mode (17) emits events,
// creator-ledger (18) can record them via the eye-loop (15), movement
// walks — but NOTHING pumped god.drainEvents() into the loop, synced
// walk<->god mode, or proved one whole Pope session end to end:
// walk -> god -> place -> marker -> Betty sees it -> patch -> save ->
// replay identical. This controller is that pump + session report.
// Laws: (1) every god event reaches the loop the same frame it is
// drained, none left sitting in god-mode (the (-52,-122) failure);
// (2) mode is one switch: walk ticks movement only, god/overhead tick
// god only — never both steering at once; (3) marker inbox is acked
// explicitly, unseen count is in every report; (4) save returns the
// patch Betty writes into game code AND proves replay fingerprint
// matches before calling the session clean; (5) report names
// unhandled events + ledger anomalies + loop errors — a session is
// only "clean" when all three are empty. Pure logic, injected brains.
// NOT wired live, no Pope grade.
import { wireCreatorLedger, replayLedger } from './creator-ledger-brain.js';

export function createCreatorSession({ loop, god, ledger, movement = null }) {
  if (!loop || !god || !ledger) throw new Error('session needs loop+god+ledger');
  wireCreatorLedger(loop, ledger);
  const s = { mode: 'walk', frames: 0, pumped: 0, markersSeen: [],
              modeChanges: 0, saves: 0 };
  god.setMode('walk'); god.drainEvents(); // start idle, drop boot event
  loop.on('god-mode', () => {});          // handled: mode is session state
  loop.on('marker-for-betty', (ev) =>
    s.markersSeen.push({ id: ev.id, x: ev.x, z: ev.z, note: ev.note ?? '' }));

  function setMode(mode) {
    if (!['walk', 'god', 'overhead'].includes(mode) || mode === s.mode)
      return report();
    s.mode = mode; s.modeChanges++;
    god.setMode(mode);
    pump(); // god-mode event reaches loop now, not next frame
    return report();
  }
  // Drain every pending god event into the loop, then advance one
  // frame so handlers (ledger, marker inbox) settle same-frame.
  function pump() {
    const evs = god.drainEvents();
    for (const ev of evs) { loop.emit(ev.type, ev); s.pumped++; }
    return evs.length;
  }
  function frame(realDt, input = {}) {
    s.frames++;
    if (s.mode === 'walk') movement?.tick(realDt, input.walk ?? {});
    else god.tick(realDt, input.god ?? {});
    pump();
    return loop.frame(realDt);
  }
  // Pope actions pass through, then pump so Betty's side is current
  // before the caller reads report()/blackboard.
  const act = (fn) => (...a) => { const r = fn(...a); pump(); loop.frame(1 / 60); return r; };
  const place = act(() => god.confirmPlace());
  const dropMarker = act((note) => god.dropMarker(note));
  const movePlaced = act((id, x, z) => god.movePlaced(id, x, z));
  const undo = act(() => god.undo());

  function ackMarker(id) { return ledger.ackMarker(id); }
  // Save = patch for game code + serialized ledger + replay proof.
  function save() {
    const patch = ledger.exportPatch();
    const text = ledger.save(); s.saves++;
    const replay = replayLedger(text);
    return { patch, text, dirty: ledger.isDirty(),
             replayMatch: replay.fingerprint() === ledger.fingerprint(),
             replayAnomalies: replay.anomalies };
  }
  function report() {
    const unseen = ledger.unseenMarkers();
    const unhandled = { ...loop.audit.unhandled };
    return {
      mode: s.mode, frames: s.frames, pumped: s.pumped,
      modeChanges: s.modeChanges, saves: s.saves,
      placed: ledger.snapshot().placed.length,
      markersForBetty: [...s.markersSeen], unseenMarkers: unseen,
      dirty: ledger.isDirty(), anomalies: ledger.anomalies,
      unhandled, loopErrors: [...loop.audit.errors],
      clean: !unseen.length && !ledger.anomalies.length &&
             !Object.keys(unhandled).length && !loop.audit.errors.length,
    };
  }
  return { setMode, frame, pump, place, dropMarker, movePlaced, undo,
           ackMarker, save, report, state: s };
}
