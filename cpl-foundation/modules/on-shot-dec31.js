// ON-SHOT (Lane A, Jan 1): SINGLE shot dispatcher.
// playable-game stays the ONE combat/FX authority (gunSound, muzzleFlash
// flash+light+smoke+brass, tracer, sparks, recoil __recoil, damage).
// shooting-feel is the ONLY poller of state.shots and emits here once per
// shot delta; every other feel layer subscribes instead of re-polling and
// re-firing its own duplicate flash/smoke/shell/audio/recoil stack.
const bus = (typeof window !== 'undefined' && window.__cplOnShot) ||
  { subs: new Set(), emitted: 0, last: null };
if (typeof window !== 'undefined') window.__cplOnShot = bus;

// Subscribe: fn({n, shots, gunId, cls, kick, suppressed}). Returns unsub.
export function onShot(fn) {
  bus.subs.add(fn);
  return () => bus.subs.delete(fn);
}

// Emit once per shot delta (shooting-feel only). Subscriber errors isolated.
export function emitShot(evt) {
  bus.emitted += evt && evt.n ? evt.n : 1;
  bus.last = evt;
  for (const fn of [...bus.subs]) {
    try { fn(evt); } catch (e) { console.warn('onShot sub', e); }
  }
}

export function onShotStats() {
  return { subs: bus.subs.size, emitted: bus.emitted, last: bus.last };
}
