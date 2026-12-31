// SKY V44 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V43 already wired).
// Exact sky-planets-v44.js in modules/sky/ (13,588 B, sha 703d9859,
// own suite ALL PASS, positionsMoved 0 by construction).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V44 Russell Gap empty lane disc 1.958R-1.978R child of each ringed
// planet cap12 (gap 118590-118628km tau~0 width exaggerated labelled,
// NO ringlet, eccentric inner edge ~8km amp, circular outer edge within
// 1km, plateau bands, V13 exact tilt, renderOrder 14 over V43 Herschel
// 13) + cloud-box 15-reflection bow antisolar (cap24 largest lobes,
// footprint x1.609, 15 reflections ~61.43deg outside secondary,
// red-inner 58.95deg / violet-outer 79.08deg <=1% primary,
// renderOrder 21 over V43 fourteen 20). Pope grade owed.
import './sky/sky-planets-v44.js';

export function installSkyV44(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV44;
  if (!mod || !mod.enhance) failed.push('v44: missing');
  else {
    try { results.v44 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v44: ' + e.message); console.warn('sky v44', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v44', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v44', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [44], results, failed, ticks }; }
  };
  window.__skyV44 = api;
  return api;
}
