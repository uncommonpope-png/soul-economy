// SKY V22 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V21 already wired).
// Exact sky-planets-v22.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V22 planet ringshine on night side (ringshine shell 1.004R ringed
// planets cap12, equator minimum, sunlit hemisphere reflected / far
// hemisphere transmitted 0.22, equinox zero, V13 exact tilt) +
// cloud-box ground shadow (blob cap40 largest lobes, down-sun offset
// through parent group chain to ground y0.07, blue-enriched never
// black, penumbra softness by height).
// Pope grade owed.
import './sky/sky-planets-v22.js';

export function installSkyV22(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV22;
  if (!mod || !mod.enhance) failed.push('v22: missing');
  else {
    try { results.v22 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v22: ' + e.message); console.warn('sky v22', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V21
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [22], results, failed, ticks }; }
  };
  window.__skyV22 = api;
  return api;
}
