// SKY V21 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V20 already wired).
// Exact sky-planets-v21.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V21 planet ring shadow on disc (analytic ring-plane intersection
// shell 1.006R on ringed planets cap12, V13 exact tilt/density,
// Cassini bright lane, penumbra taps) + cloud-box self-shadow
// underside (1.028R cap40 chord-thickness transmission, blue-grey
// floor never black).
// Pope grade owed.
import './sky/sky-planets-v21.js';

export function installSkyV21(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV21;
  if (!mod || !mod.enhance) failed.push('v21: missing');
  else {
    try { results.v21 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v21: ' + e.message); console.warn('sky v21', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v21', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v21', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [21], results, failed, ticks }; }
  };
  window.__skyV21 = api;
  return api;
}
