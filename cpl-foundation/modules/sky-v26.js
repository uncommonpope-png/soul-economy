// SKY V26 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V25 already wired).
// Exact sky-planets-v26.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V26 ring self-gravity wake azimuthal asymmetry (m=2 quadrupole wake
// disc 1.35R-2.35R ringed planets cap12, minima 69/249deg, A 25% /
// B 5-1% / C 0.5%, 21deg canted corduroy, V13 exact tilt) +
// cloud-box wet-ground shadow sheen (cap24 largest lobes over shadow
// layers, water Fresnel F0 0.0204 Schlick grazing mirror, never black).
// Pope grade owed.
import './sky/sky-planets-v26.js';

export function installSkyV26(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV26;
  if (!mod || !mod.enhance) failed.push('v26: missing');
  else {
    try { results.v26 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v26: ' + e.message); console.warn('sky v26', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v26', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v26', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [26], results, failed, ticks }; }
  };
  window.__skyV26 = api;
  return api;
}
