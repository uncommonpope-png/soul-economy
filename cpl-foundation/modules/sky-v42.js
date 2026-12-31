// SKY V42 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V41 already wired).
// Exact sky-planets-v42.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V42 Huygens Gap eccentric ringlet disc 1.920R-1.990R child of each
// ringed planet cap12 (gap 117500-117930km tau~0 width exaggerated
// labelled, eccentric ringlet 117806-117824km tau1-2 ae28km e exaggerated
// x30 m2 ripple, Strange ringlet 117908km, B shoulder + plateau bands,
// V13 exact tilt, renderOrder 12 over V41 Bond 11) + cloud-box tridenary
// bow sunward (cap24 largest lobes, footprint x1.709, 13 reflections
// sun-centred ~75.4deg clear of glare red-inner 73.24deg/violet-outer
// 90.83deg <=1% primary, renderOrder 19 over V41 duodenary 18).
// Pope grade owed.
import './sky/sky-planets-v42.js';

export function installSkyV42(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV42;
  if (!mod || !mod.enhance) failed.push('v42: missing');
  else {
    try { results.v42 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v42: ' + e.message); console.warn('sky v42', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v42', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v42', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [42], results, failed, ticks }; }
  };
  window.__skyV42 = api;
  return api;
}
