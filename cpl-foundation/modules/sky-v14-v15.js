// SKY V14-V15 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V13 already wired).
// Exact sky-planets-v14.js + sky-planets-v15.js byte-copies in modules/sky/
// (cmp-verified, own test suites ALL PASS, positionsMoved 0 both).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V14 planet polar aurora ovals (magnetic dipole, both poles, night-gated)
// / V15 planet + cloud-box lightning (internal cloud illumination,
// restrike envelope, night-gated). Pope grade owed.
import './sky/sky-planets-v14.js';
import './sky/sky-planets-v15.js';

const VERSIONS = [14, 15];

export function installSkyV14V15(THREE, scene) {
  const results = {};
  const failed = [];
  for (const v of VERSIONS) {
    const mod = window['SkyPlanetsV' + v];
    if (!mod || !mod.enhance) { failed.push('v' + v + ': missing'); continue; }
    try { results['v' + v] = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v' + v + ': ' + e.message); console.warn('sky v' + v, e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V13
    for (const v of VERSIONS) {
      const mod = window['SkyPlanetsV' + v];
      if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v' + v, e); } }
    }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v14-v15', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: VERSIONS.slice(), results, failed, ticks }; }
  };
  window.__skyV14V15 = api;
  return api;
}
