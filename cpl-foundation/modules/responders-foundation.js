// modules/responders-foundation.js — Surgeon tick 2026-12-30 11:33 CST
// (foundation only, CPL untouched): Eye faction-responders into CPL
// foundation, third consumer of perception signals (after bark, cover).
// Exact faction-responders byte-copy in modules/eye/ (cmp-verified, own
// suite 11/11 PASS). When a gang sentry at its own void-city home goes
// alert, it starts a 6s witness call at the perception last-known
// position; dropping below alert before the call completes interrupts
// it (chill moment survives, no dispatch). A completed call dispatches
// one car FROM that gang's home (colors/outfits/cities unchanged) with
// distance-based ETA — no psychic spawn near the player — occupants
// take suppress/flank slots around the LKP, search ring expands while
// unseen, give up + retire after long unseen. Spot updates only while
// the sentry is alert (seen), never omniscient player truth.
// Renderer seam (surgeon tick 2026-12-30 11:38 CST): dispatched cars +
// occupants now render in the foundation scene from sim snapshot() —
// car follows the exact traffic buildVisual pattern (body/glass/roof/
// wheels/head+tail lights, faction stripe, police lightbar, front -Z),
// occupants are gang-outfit bodies (jacket/chest panel/shoulder pads/
// bandana in faction color, colors/outfits/cities unchanged) that get
// out at the car on arrive and walk their suppress/flank slots.
// Honest limits: procedural bodies, not GLB rigs yet; occupants hidden
// in transit (no seated driver); car/occupant y = gang home pad height
// (dispatch+LKP are at that home); no nav-router (open void pads).
// Pauses in blueprint void city like perception/bark/cover. Pope
// grade owed.
import { createFactionResponders } from './eye/faction-responders.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';


// ---- renderer: sim snapshot -> scene (traffic car pattern + gang bodies)
function createResponderRenderer(THREE, scene) {
  const group = new THREE.Group(); group.name = 'responders-render';
  scene.add(group);
  const geoCache = new Map(), matCache = new Map();
  const mat = (color, o = {}) => {
    const k = color + '|' + (o.rough ?? .6) + '|' + (o.metal ?? 0) +
      '|' + (o.emissive ?? 0);
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({
      color, roughness: o.rough ?? .6, metalness: o.metal ?? 0,
      emissive: o.emissive ?? 0x000000 }));
    return matCache.get(k);
  };
  const box = (parent, x, y, z, w, h, d, color, o = {}) => {
    const k = 'b' + w + ',' + h + ',' + d;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    const m = new THREE.Mesh(geoCache.get(k), mat(color, o));
    m.position.set(x, y, z); if (o.shadow) m.castShadow = true;
    parent.add(m); return m;
  };
  const cyl = (parent, x, y, z, rt, rb, h, color, o = {}) => {
    const k = 'c' + rt + ',' + rb + ',' + h + ',' + (o.seg || 12);
    if (!geoCache.has(k))
      geoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, o.seg || 12));
    const m = new THREE.Mesh(geoCache.get(k), mat(color, o));
    m.position.set(x, y, z);
    if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    parent.add(m); return m;
  };
  const byId = new Map(FACTION_VOID_CITIES.map(f => [f.id, f]));
  const cars = new Map(); // carId -> {group,wheels,lastX,lastZ,spin}
  const occs = new Map(); // occId -> {group,phase}

  function buildCar(f) {
    const g = new THREE.Group(); g.name = 'responder-car-' + f.id;
    box(g, 0, .62, 0, 1.8, .72, 4.3, 0x1b1b26,
      { metal: .35, rough: .35, shadow: true });               // body
    box(g, 0, .32, 0, 1.73, .3, 4.21, 0x17121c, { rough: .7 }); // skirt
    box(g, 0, 1.24, .15, 1.64, .56, 2.15, 0x18242e,
      { metal: .2, rough: .15, shadow: true });                 // glass
    box(g, 0, 1.57, .15, 1.5, .1, 1.95, f.color,
      { metal: .35, rough: .35, shadow: true });                // roof
    box(g, 0, .95, 0, 1.84, .22, 4.34, f.color,
      { emissive: f.color, rough: .4 });                        // stripe
    box(g, 0, .72, -2.16, 1.45, .18, .06, 0xfff2b0,
      { emissive: 0xffdf80 });                                  // head
    box(g, 0, .72, 2.16, 1.45, .16, .06, 0xaa1122,
      { emissive: 0x881122 });                                  // tail
    if (f.id === 'police') {                                    // lightbar
      box(g, -.34, 1.78, .15, .55, .18, .4, 0xff2e2e, { emissive: 0xaa0000 });
      box(g, .34, 1.78, .15, .55, .18, .4, 0x2e6bff, { emissive: 0x0033aa });
    }
    const wheels = [[-.82, -1.45], [.82, -1.45], [-.82, 1.45], [.82, 1.45]]
      .map(w => cyl(g, w[0], .34, w[1], .34, .34, .24, 0x141416,
        { seg: 12, rz: Math.PI / 2, rough: .9 }));
    group.add(g);
    return { group: g, wheels, lastX: null, lastZ: null, spin: 0 };
  }
  function buildOccupant(f, role) {
    const g = new THREE.Group(); g.name = 'responder-' + role + '-' + f.id;
    cyl(g, -.16, .42, 0, .13, .11, .84, 0x1c1c24, { seg: 10 }); // legs
    cyl(g, .16, .42, 0, .13, .11, .84, 0x1c1c24, { seg: 10 });
    box(g, -.16, .05, -.06, .24, .1, .42, f.color, { rough: .5 }); // soles
    box(g, .16, .05, -.06, .24, .1, .42, f.color, { rough: .5 });
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(.34, .55, 6, 12),
      mat(f.color, { rough: .55 }));
    torso.position.set(0, 1.18, 0); torso.castShadow = true; g.add(torso);
    box(g, 0, 1.22, -.3, .44, .55, .1, f.dark, { rough: .5 }); // chest panel
    box(g, -.42, 1.48, 0, .3, .18, .34, f.dark, { rough: .5 }); // pads
    box(g, .42, 1.48, 0, .3, .18, .34, f.dark, { rough: .5 });
    const armL = cyl(g, -.5, 1.08, 0, .1, .09, .72, f.color, { seg: 10 });
    const armR = cyl(g, .5, 1.08, 0, .1, .09, .72, f.color, { seg: 10 });
    armL.rotation.z = .18; armR.rotation.z = -.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12),
      mat(0x8a5a3b, { rough: .65 }));
    head.position.set(0, 1.82, 0); head.castShadow = true; g.add(head);
    box(g, 0, 1.94, 0, .52, .16, .52, f.color,
      { emissive: f.color, rough: .5 });                        // bandana
    box(g, 0, 1.78, .3, .16, .34, .06, f.color, { rough: .6 }); // tail
    if (role === 'suppress') g.scale.set(1, .86, 1);            // crouch
    group.add(g);
    return { group: g, phase: Math.random() * 6 };
  }

  function sync(snapshot, dt) {
    const liveCars = new Set(), liveOccs = new Set();
    for (const car of snapshot) {
      const f = byId.get(car.faction); if (!f) continue;
      liveCars.add(car.id);
      let v = cars.get(car.id);
      if (!v) { v = buildCar(f); cars.set(car.id, v); }
      if (v.lastX !== null) {
        const dx = car.pos.x - v.lastX, dz = car.pos.z - v.lastZ;
        const d = Math.hypot(dx, dz);
        if (d > .001) { // front -Z heading + wheel spin from travel
          v.group.rotation.y = Math.atan2(-dx, -dz);
          v.spin += d / .34;
          for (const w of v.wheels) w.rotation.x = v.spin;
        }
      }
      v.lastX = car.pos.x; v.lastZ = car.pos.z;
      v.group.position.set(car.pos.x, f.y, car.pos.z);
      if (!car.arrived) continue; // occupants ride inside until arrive
      for (const o of car.occupants) {
        liveOccs.add(o.id);
        let ov = occs.get(o.id);
        if (!ov) { ov = buildOccupant(f, o.role); occs.set(o.id, ov); }
        const sp = Math.hypot(o.vel.x, o.vel.z);
        ov.phase += dt * (2 + sp * 1.6);
        const bob = sp > .1 ? Math.abs(Math.sin(ov.phase)) * .09 : 0;
        ov.group.position.set(o.pos.x, f.y + bob, o.pos.z);
        if (sp > .1) ov.group.rotation.y = Math.atan2(-o.vel.x, -o.vel.z);
        else if (car.lastKnown) // hold facing the LKP
          ov.group.rotation.y = Math.atan2(
            -(car.lastKnown.x - o.pos.x), -(car.lastKnown.z - o.pos.z));
      }
    }
    for (const [id, v] of cars) if (!liveCars.has(id)) {
      group.remove(v.group); cars.delete(id); }
    for (const [id, v] of occs) if (!liveOccs.has(id)) {
      group.remove(v.group); occs.delete(id); }
  }
  return { group, sync,
    audit: () => ({ renderedCars: cars.size, renderedOccupants: occs.size,
      carMeshes: [...cars.values()].reduce(
        (n, v) => n + v.group.children.length, 0),
      occupantMeshes: [...occs.values()].reduce(
        (n, v) => n + v.group.children.length, 0) }) };
}

export function createRespondersFoundation(opts = {}) {
  const getPerception = opts.getPerception ||
    (() => (typeof window !== 'undefined' ? window.__perception : null));
  const getPlayerPos = opts.getPlayerPos || (() => {
    const p = opts.player && opts.player.position;
    return p ? { x: p.x, z: p.z } : null;
  });
  const feed = [];
  const responders = createFactionResponders({
    onEvent: e => feed.unshift({ ...e }) });
  for (const f of FACTION_VOID_CITIES)
    responders.setHome(f.id, { x: f.x, z: f.z });
  const calling = new Set(); // gangs with a witness call in progress
  let ticks = 0;
  const renderer = (opts.THREE && opts.scene)
    ? createResponderRenderer(opts.THREE, opts.scene) : null;

  function tick(dt) {
    ticks++;
    const perc = getPerception();
    const sentries = (perc && Array.isArray(perc.sentries))
      ? perc.sentries : [];
    const byGang = new Map(sentries.map(s => [s.gang, s]));
    for (const s of sentries) {
      const state = s.perception.state;
      if (state === 'alert' && !calling.has(s.gang)
          && responders.state(s.gang).cars === 0) {
        const lkp = s.perception.investigatePoint?.()
          || getPlayerPos() || { x: s.x, z: s.z };
        if (responders.startCall(s.gang, lkp)) calling.add(s.gang);
      } else if (state !== 'alert' && calling.has(s.gang)) {
        // Sentry lost the player mid-call: call interrupted, no car.
        // (If the call already completed, interruptCall returns false
        // and the dispatched car keeps searching the LKP.)
        if (responders.interruptCall(s.gang)) calling.delete(s.gang);
        else if (!responders.state(s.gang).pendingCall)
          calling.delete(s.gang);
      }
    }
    const pos = getPlayerPos() || { x: 0, z: 0 };
    const levels = {};
    for (const f of FACTION_VOID_CITIES) levels[f.id] = 1;
    const events = responders.step(dt, {
      pos,
      visibleTo: id => byGang.get(id)?.perception.state === 'alert',
    }, levels);
    if (renderer) renderer.sync(responders.snapshot(), dt);
    return events;
  }

  const api = { responders, feed, tick, calling, renderer,
    audit: () => ({ ticks,
      gangs: FACTION_VOID_CITIES.map(f => ({
        gang: f.id, city: f.voidCity, ...responders.state(f.id) })),
      occupants: responders.occupantCount(),
      render: renderer ? renderer.audit() : null,
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installRespondersFoundation(opts = {}) {
  const api = createRespondersFoundation(opts);
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('responders', e); else console.warn('responders', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('responders-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__responders = api;
  return api;
}
