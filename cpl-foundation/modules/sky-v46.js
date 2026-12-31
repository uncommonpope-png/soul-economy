// SKY V46 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V45 already wired).
// Exact sky-planets-v46.js in modules/sky/ (13,888 B, sha 73dab6d8,
// own suite ALL PASS kuiperDiscs2/seventeenBows2, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V46 Kuiper Gap empty lane disc 1.975R-1.988R child of each ringed
// planet cap12 (gap 119402-119406km tau~0 width exaggerated labelled,
// NO ringlet, eccentric inner edge mean 119401.7km sd1.0, circular
// outer edge mean 119406.1km sd0.7, plateau bands, V13 exact tilt,
// renderOrder 16 over V45 Jeffreys 15) + cloud-box 17-reflection bow
// sunward (cap24 largest lobes, footprint x1.073, 17 reflections
// sun-centred ~47.35deg yellow, red-inner 44.56deg / violet-outer
// 67.22deg dispersion ~22.7deg, <=1% primary, renderOrder 23 over
// V45 sixteen 22). Pope grade owed.
import './sky/sky-planets-v46.js';

export function installSkyV46(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV46;
  if (!mod || !mod.enhance) failed.push('v46: missing');
  else {
    try { results.v46 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v46: ' + e.message); console.warn('sky v46', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v46', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v46', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [46], results, failed, ticks }; }
  };
  window.__skyV46 = api;
  return api;
}
