// SKY V38 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V37 already wired).
// Exact sky-planets-v38.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V38 Maxwell Gap disc 1.400R-1.510R child of each ringed planet cap12
// (gap 270km at 87491km 1.452R widest in C ring width exaggerated
// labelled, dense eccentric ringlet tau1-3 ae38.5km e exaggerated x30,
// accordion breathing width, m=2 trailing wave, faint diffuse inner
// ringlet, plateau shoulders, no moon, V13 exact tilt, renderOrder 8
// over V37 Encke 7) + cloud-box nonary bow antisolar (cap24 largest
// lobes, footprint x2.095, 9 reflections ~80deg clear sky red-outer/
// violet-inner <=1% primary, renderOrder 15 over V37 octonary 14).
// Pope grade owed.
import './sky/sky-planets-v38.js';

export function installSkyV38(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV38;
  if (!mod || !mod.enhance) failed.push('v38: missing');
  else {
    try { results.v38 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v38: ' + e.message); console.warn('sky v38', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v38', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v38', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [38], results, failed, ticks }; }
  };
  window.__skyV38 = api;
  return api;
}
