// SKY V19 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V18 already wired).
// Exact sky-planets-v19.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V19 limb haze + detached stratospheric haze: fresnel rim 1.020R +
// detached 1.045R, terminator reddening, north-stronger polar haze.
// Pope grade owed.
import './sky/sky-planets-v19.js';

export function installSkyV19(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV19;
  if (!mod || !mod.enhance) failed.push('v19: missing');
  else {
    try { results.v19 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v19: ' + e.message); console.warn('sky v19', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v19', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v19', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [19], results, failed, ticks }; }
  };
  window.__skyV19 = api;
  return api;
}
