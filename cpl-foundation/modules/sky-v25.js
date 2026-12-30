// SKY V25 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V24 already wired).
// Exact sky-planets-v25.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V25 ring opposition surge (Hapke SHOE broad + CBOE narrow spike surge
// disc 1.35R-2.35R ringed planets cap12, per-fragment phase angle,
// density-mirrored Cassini/Encke dark, V13 exact tilt) +
// cloud-box golden-hour shadow colour (golden wash cap24 largest lobes
// under V24 halo, Kasten-Young air mass + Rayleigh beam warmth,
// blue-violet skylight core + amber sunward fringe).
// Pope grade owed.
import './sky/sky-planets-v25.js';

export function installSkyV25(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV25;
  if (!mod || !mod.enhance) failed.push('v25: missing');
  else {
    try { results.v25 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v25: ' + e.message); console.warn('sky v25', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V24
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [25], results, failed, ticks }; }
  };
  window.__skyV25 = api;
  return api;
}
