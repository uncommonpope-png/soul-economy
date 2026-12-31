// modules/plushie-drop-foundation.js — Surgeon tick 2026-12-30 12:53 CST
// (foundation only, CPL untouched): Eye plushie-drop into CPL
// foundation. Exact module byte-copied modules/eye/plushie-drop.js
// (3,443 B, cmp-verified, own suite ALL PASS). Pope law Dec 30:
// killed people burst/drop many plushies the player picks up to
// add to supply, bigger kill confirms with dollar/plushie sounds.
// Sim is exact; this adapter renders drops as ONE InstancedMesh
// (240 cap = 1 draw call, perf law) in the dead gang's own color
// (colors/outfits/cities unchanged), magnet pickup feeds supply
// AND real market-ledger plushie stock (window.__market.stock)
// so looted plushies sell at Market Row. killAt(pos, faction) is
// the seam every kill caller uses (shooting NPC bodies, rival
// plain/exploit kills, responder occupants) — no caller invents
// its own loot. Kill-confirm + pickup signal bark-director for
// the dollar/plushie soundboard hook. Pauses in blueprint.
// Honest limits: drops are colored plushie blobs, not GLB product
// pieces yet; no NPC death caller wired yet (shoot() hits world,
// bodies are their own piece) so bursts start when a caller calls
// killAt; ground is flat y=0 quote (void-city pad heights owed);
// combo HUD is feed/audit only, no on-screen kill banner yet.
// Pope grade owed.
import { PlushieDrops } from './eye/plushie-drop.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

const COLOR = Object.fromEntries(
  FACTION_VOID_CITIES.map(f => [f.id, f.color]));
const MAX = 120; // Dec31 perf: was 240

export function createPlushieDropFoundation(opts = {}) {
  const onSignal = opts.onSignal || (() => {});
  const getPlayerPos = opts.getPlayerPos || (() => null);
  const addSupply = opts.addSupply || (() => false);
  const feed = [];
  let bankedToMarket = 0;
  const note = (kind, data = {}) => {
    const entry = { kind, ...data };
    feed.unshift(entry); if (feed.length > 40) feed.pop();
    try { onSignal({ id: 'plushie:' + kind,
      bark: data.bark || ('plushie:' + kind), ...data }); } catch (e) {}
    return entry;
  };
  const drops = new PlushieDrops({ maxDrops: MAX, hooks: {
    onKillConfirm: e => note('kill-confirm', { ...e,
      bark: 'sound:kill-confirm-dollar' }),
    onPickup: e => {
      if (addSupply(1)) bankedToMarket++;
      note('pickup', { ...e, bankedToMarket,
        bark: 'sound:plushie-pickup-dollar' });
    },
  } });

  // Renderer: one InstancedMesh, per-instance gang color.
  let mesh = null, dummy = null, tmpColor = null;
  function attachRenderer(THREE, scene) {
    const geo = new THREE.IcosahedronGeometry(0.32, 1);
    geo.scale(1, 1.25, 0.9); // plushie blob, taller than wide
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.9, metalness: 0 });
    mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.name = 'plushie-drops';
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0; mesh.frustumCulled = false;
    dummy = new THREE.Object3D();
    tmpColor = new THREE.Color();
    scene.add(mesh);
    return mesh;
  }
  function syncRenderer() {
    if (!mesh) return 0;
    const list = drops.snapshot();
    const n = Math.min(list.length, MAX);
    for (let i = 0; i < n; i++) {
      const d = list[i];
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, d.spin, d.settled ? 0.4 : d.spin * 0.5);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.setHex(COLOR[d.faction] ?? 0xff5fa2));
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return n;
  }

  function killAt(pos, faction = null, o = {}) {
    if (!pos || typeof pos.x !== 'number') return { ok: false };
    const count = drops.burst(
      { x: pos.x, y: pos.y ?? 0, z: pos.z },
      { count: o.count ?? 8, faction, power: o.power ?? 5 });
    return { ok: true, count, combo: drops.combo,
      totalKills: drops.totalKills, live: drops.drops.length };
  }
  function tick(dt) {
    if (!(dt > 0)) return 0;
    const p = getPlayerPos() || { x: 0, y: 0, z: 0 };
    const picked = drops.update(dt, p, 0);
    syncRenderer();
    return picked;
  }
  const api = { drops, feed, tick, killAt, attachRenderer,
    syncRenderer,
    supply: () => drops.supply,
    audit: () => ({ live: drops.drops.length, supply: drops.supply,
      bankedToMarket, combo: drops.combo,
      totalKills: drops.totalKills,
      settled: drops.drops.filter(d => d.settled).length,
      renderCount: mesh ? mesh.count : null,
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installPlushieDropFoundation(opts = {}) {
  const player = opts.player || null;
  const api = createPlushieDropFoundation({
    getPlayerPos: () => player && player.position
      ? { x: player.position.x, y: player.position.y,
          z: player.position.z } : null,
    addSupply: n => { const m = window.__market;
      if (m && m.stock && typeof m.stock.plushie === 'number') {
        m.stock.plushie += n; return true; } return false; },
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  if (opts.THREE && opts.scene) api.attachRenderer(opts.THREE, opts.scene);
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('plushie-drop', e); else console.warn('plushie-drop', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('plushie-drop-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__plushieDrop = api;
  return api;
}
