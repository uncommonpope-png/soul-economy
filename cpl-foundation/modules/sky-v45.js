// SKY V45 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V44 already wired).
// Exact sky-planets-v45.js in modules/sky/ (13,847 B, sha 08e3edfe,
// own suite ALL PASS jeffreysDiscs2/sixteenBows2, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V45 Jeffreys Gap empty lane disc 1.966R-1.986R child of each ringed
// planet cap12 (gap 118930-118967km tau~0 width exaggerated labelled,
// NO ringlet, eccentric inner edge mean 118929.6km sd2.7, circular
// outer edge mean 118966.5km sd0.8, plateau bands, V13 exact tilt,
// renderOrder 15 over V44 Russell 14) + cloud-box 16-reflection bow
// sunward (cap24 largest lobes, footprint x0.807, 16 reflections
// sun-centred ~35.60deg yellow, red-outer 38.23deg / violet-inner
// 16.84deg dispersion ~21.4deg, <=1% primary, renderOrder 22 over
// V44 fifteen 21). Pope grade owed.
import './sky/sky-planets-v45.js';

export function installSkyV45(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV45;
  if (!mod || !mod.enhance) failed.push('v45: missing');
  else {
    try { results.v45 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v45: ' + e.message); console.warn('sky v45', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v45', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v45', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [45], results, failed, ticks }; }
  };
  window.__skyV45 = api;
  return api;
}
