// SKY V43 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V42 already wired).
// Exact sky-planets-v43.js in modules/sky/ (14,871 B, sha 778ee9a3,
// node --check OK, positionsMoved 0 by construction).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V43 Herschel Gap inclined ringlet disc 1.940R-1.985R child of each
// ringed planet cap12 (gap 118188-118284km tau~0 width exaggerated
// labelled, faint eccentric inclined ringlet 118234-118263km tau0.1,
// inner edge 7 ILR modes, outer edge 4 OLR modes + m1 secondary,
// V13 exact tilt, renderOrder 13 over V42 Huygens 12) + cloud-box
// 14-reflection bow antisolar (cap24 largest lobes, footprint x0.565,
// 14 reflections ~21.57deg inside primary, red-outer 23.89deg /
// violet-inner 5.03deg <=1% primary, renderOrder 20 over V42
// tridenary 19). Pope grade owed.
import './sky/sky-planets-v43.js';

export function installSkyV43(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV43;
  if (!mod || !mod.enhance) failed.push('v43: missing');
  else {
    try { results.v43 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v43: ' + e.message); console.warn('sky v43', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v43', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v43', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [43], results, failed, ticks }; }
  };
  window.__skyV43 = api;
  return api;
}
