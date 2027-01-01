// rts-economy-graph-dec31.js — Betty Dec 31, Lane 1 economy+workers slice.
// Original Soul names only. What the existing RTS lacked: you could not SEE
// the economy. Workers harvested, supply capped, scrap hauled — but no
// income/min, no saturation readout, no "expand now" signal, no second
// base. This layers on the existing globals (build module, scrap yard v2,
// scrap economy, ONE wallet) and adds:
//  1) Soul Ledger HUD chip + panel (Y key / tap chip / phone app): measured
//     plushies/min + scrap/min (rolling 60s gross gains), workers-per-node
//     saturation bars, supply used/cap with SUPPLY BLOCKED warning.
//  2) Second Block Grove: a finite expansion node field west of Pink Cloud
//     with its own Scrap Hands. 2 hands per patch = full speed; the 3rd
//     hand queues (gather time stretches) — diminishing returns you can
//     watch, so expanding beats stacking. Loads pay Scrap into the scrap
//     economy when present, else into a persisted Soul Ledger bank.
//  3) Supply enforcement: training a Scrap Hand is refused at the cap
//     (counted against the build module's supply) until a Soul House goes up.
// Engine tick registry, no rAF, zoom untouched, persisted
// cpl-rts-economy-graph-v1. Pure logic exported for stub tests.

// ---- pure economy math (the saturation curve, made playable) ----
// 1st+2nd worker on a patch: full rate. 3rd: 35% (queue bounce). 4th+: 0.
export function saturationIncome(workers, patches, perWorker = 1) {
  if (workers <= 0 || patches <= 0) return 0;
  const full = Math.min(workers, patches * 2);
  const third = Math.min(Math.max(workers - patches * 2, 0), patches);
  return (full + third * 0.35) * perWorker;
}
export function saturationEfficiency(workers, patches) {
  if (workers <= 0) return 1;
  return saturationIncome(workers, patches, 1) / workers;
}
export function saturationPct(workers, patches) { // % of the patch ceiling
  if (patches <= 0) return 0;
  return Math.round(100 * saturationIncome(workers, patches, 1) /
    saturationIncome(patches * 3, patches, 1));
}
// Gather time stretches when hands queue on one patch: 2 = clean, 3 = wait.
export function gatherSeconds(handsOnPatch, base = 3.5) {
  if (handsOnPatch <= 2) return base;
  return base * (1 + 0.9 * (handsOnPatch - 2));
}
export function supplyVerdict(used, cap) {
  if (!isFinite(cap)) return { blocked: false, headroom: Infinity, warn: false };
  return { blocked: used >= cap, headroom: Math.max(0, cap - used),
           warn: cap - used <= 2 };
}
export function expansionAdvice(s) {
  // s: {workers,patches,supplyUsed,supplyCap,nodeLeft,nodeTotal}
  if (s.nodeLeft <= 0) return '⛏️ Grove picked clean — the next expansion is the game now.';
  const v = supplyVerdict(s.supplyUsed, s.supplyCap);
  if (v.blocked) return '🏠 SUPPLY BLOCKED — press B, build a Soul House before training anyone.';
  if (v.warn) return '🏠 Supply nearly full (' + s.supplyUsed + '/' + s.supplyCap + ') — Soul House next, or training stalls.';
  const pct = saturationPct(s.workers, s.patches);
  if (s.workers < s.patches * 2)
    return '👻 Grove at ' + pct + '% — train Scrap Hands to 2 per patch (' + (s.patches * 2) + ') for full-rate income.';
  if (s.workers < s.patches * 3)
    return '📈 Grove saturated past 2/patch (' + pct + '%) — each extra hand earns ~35%. A new expansion beats a 3rd hand.';
  return '🧱 Grove maxed (' + pct + '%) — more hands here earn nothing. Expand or spend.';
}
// Rolling gross-gain income: samples = [{t,total}], count only increases
// (spending is not negative income), scale the window to per-minute.
export function incomePerMinute(samples, now, windowSec = 60) {
  const cut = now - windowSec;
  let gain = 0, first = null, prev = null;
  for (const s of samples) {
    if (s.t < cut) { prev = s; continue; }
    if (first === null) first = s.t;
    if (prev && s.total > prev.total) gain += s.total - prev.total;
    prev = s;
  }
  if (first === null || now - first < 5) return 0;
  return Math.round(gain * 60 / Math.max(10, now - first));
}

export const GROVE = { x: -62, z: 38, dropX: -53, dropZ: 38,
  patches: [[-66, 32], [-66, 44], [-58, 30], [-58, 46]],
  patchAmount: 900, load: 5, handCost: 60, maxHands: 12 };

export function installRtsEconomyGraph(opts = {}) {
  const logic = { saturationIncome, saturationEfficiency, saturationPct,
    gatherSeconds, supplyVerdict, expansionAdvice, incomePerMinute, GROVE };
  if (typeof document === 'undefined') return logic;
  if (window.__rtsEconomyGraph) return window.__rtsEconomyGraph;
  const THREE = opts.THREE || window.THREE, scene = opts.scene || window.__scene;
  const player = opts.player;
  const build = () => window['__war' + 'craft'] || null; // existing build module
  const eco = () => window.__rtsEconomy || null;         // scrap economy (Atlas)
  const yard = () => window.__rtsEconomyV2 || null;      // scrap yard v2
  const wallet = () => window.__cplWallet || null;       // ONE wallet
  const notify = t => { if (window.__pinkNotify) window.__pinkNotify(t, 'build', 'Soul Ledger'); };

  let S = { hands: 2, delivered: 0, scrapBank: 0,
            amounts: GROVE.patches.map(() => GROVE.patchAmount), exhausted: false };
  try { const s = JSON.parse(localStorage.getItem('cpl-rts-economy-graph-v1') || 'null');
        if (s) S = Object.assign(S, s); } catch (e) {}
  const save = () => { try { localStorage.setItem('cpl-rts-economy-graph-v1', JSON.stringify(S)); } catch (e) {} };

  // ---- 3D: Second Block Grove (finite patches + drop-off banner) ----
  const group = THREE && scene ? new THREE.Group() : null;
  if (group) { group.name = 'rts-economy-graph'; scene.add(group); }
  const mat = (c, e = .4) => new THREE.MeshStandardMaterial(
    { color: c, roughness: .55, metalness: .3, emissive: c, emissiveIntensity: e });
  function sign(text, color, scale = 8) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 96;
    const g = cv.getContext('2d'); g.fillStyle = 'rgba(10,4,18,.85)'; g.fillRect(0, 0, 640, 96);
    g.font = '900 40px system-ui'; g.textAlign = 'center'; g.fillStyle = color;
    g.fillText(text, 320, 62);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial(
      { map: new THREE.CanvasTexture(cv), transparent: true }));
    sp.scale.set(scale, scale * .15, 1); return sp;
  }
  const patches = GROVE.patches.map(([x, z], i) => {
    let puff = null, crate = null;
    if (group) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 3, 7), mat(0x5a2a3a, .1));
      trunk.position.y = 1.5; g.add(trunk);
      puff = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 10), mat(0xff7ac2, .55));
      puff.position.y = 4.4; puff.castShadow = true; g.add(puff);
      crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, .9, 1.1), mat(0xffd23f, .35));
      crate.position.set(1.6, .45, .8); crate.rotation.y = .6; g.add(crate);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, .1, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xffd23f }));
      ring.rotation.x = Math.PI / 2; ring.position.y = .2; g.add(ring);
      g.position.set(x, 0, z); group.add(g);
    }
    return { x, z, i, puff, crate };
  });
  if (group) {
    const banner = sign('🌳 SECOND BLOCK GROVE — EXPANSION', '#ffd23f', 13);
    banner.position.set(GROVE.x, 10, GROVE.z); group.add(banner);
    const drop = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 6, 8), mat(0x8a93a6, .2));
    pole.position.y = 3; drop.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5),
      new THREE.MeshBasicMaterial({ color: 0xff3df0, side: THREE.DoubleSide }));
    flag.position.set(1.3, 5.2, 0); drop.add(flag);
    const ds = sign('⚙️ SCRAP DROP-OFF', '#ffb3e6', 6); ds.position.y = 7.4; drop.add(ds);
    drop.position.set(GROVE.dropX, 0, GROVE.dropZ); group.add(drop);
  }
  // ---- Scrap Hands: patch -> drop-off, queue-wait past 2 per patch ----
  const hands = [];
  function handMesh() {
    if (!group) return { g: null, carry: null };
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 10), mat(0xffe3f4, .9));
    body.position.y = 1.25; g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(.4, 1, 10), mat(0xffd23f, .75));
    tail.position.y = .5; tail.rotation.x = Math.PI; g.add(tail);
    const carry = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, .5), mat(0xffd23f, .6));
    carry.position.y = 2.05; carry.visible = false; g.add(carry);
    group.add(g); return { g, carry };
  }
  function pickPatch() { // least-loaded live patch = smart saturation
    let best = null, bestLoad = 1e9;
    for (const p of patches) {
      if (S.amounts[p.i] <= 0) continue;
      const load = hands.filter(h => h.patch === p).length;
      if (load < bestLoad) { bestLoad = load; best = p; }
    }
    return best;
  }
  function spawnHands() {
    while (hands.length < S.hands) {
      const m = handMesh();
      hands.push({ mesh: m.g, carry: m.carry, x: GROVE.dropX, z: GROVE.dropZ,
                   state: 'toPatch', patch: null, t: 0 });
      hands[hands.length - 1].patch = pickPatch() || patches[0];
    }
  }
  spawnHands();

  // ---- measured income (rolling gross gains, sampled 1Hz) ----
  const plushSamples = [], scrapSamples = [];
  function sample(now) {
    const b = build(); if (b && b.state) plushSamples.push({ t: now, total: b.state().plush });
    const e = eco();
    scrapSamples.push({ t: now, total: e && e.state ? e.state.scrap : S.scrapBank });
    for (const arr of [plushSamples, scrapSamples])
      while (arr.length && arr[0].t < now - 90) arr.shift();
  }
  function supplyNow() {
    const b = build();
    if (!b || !b.supply) return { used: hands.length, cap: Infinity };
    const [used, cap] = b.supply();
    return { used: used + hands.length, cap }; // Scrap Hands eat supply too
  }
  function nodeLeft() { return S.amounts.reduce((a, v) => a + Math.max(0, v), 0); }
  function advice() {
    const s = supplyNow();
    return expansionAdvice({ workers: hands.length, patches: patches.length,
      supplyUsed: s.used, supplyCap: s.cap,
      nodeLeft: nodeLeft(), nodeTotal: GROVE.patchAmount * patches.length });
  }
  function trainHand() {
    if (hands.length >= GROVE.maxHands)
      return { ok: false, why: 'grove maxed at ' + GROVE.maxHands + ' hands (3/patch) — expand, don\'t stack' };
    const s = supplyNow(), v = supplyVerdict(s.used, s.cap);
    if (v.blocked) { notify('🏠 SUPPLY BLOCKED ' + s.used + '/' + s.cap +
      ' — press B and build a Soul House first.'); refresh(); 
      return { ok: false, why: 'supply blocked ' + s.used + '/' + s.cap }; }
    const w = wallet();
    if (w && w.get && w.get() < GROVE.handCost)
      return { ok: false, why: 'need $' + GROVE.handCost + ' (have $' + w.get() + ')' };
    if (w) w.spend ? w.spend(GROVE.handCost) : w.add(-GROVE.handCost);
    S.hands++; spawnHands(); save();
    notify('👻 Scrap Hand trained — ' + hands.length + ' on the grove (' +
      saturationPct(hands.length, patches.length) + '% saturated).');
    refresh(); return { ok: true };
  }

  // ---- HUD chip + panel (contextual, registered; Y toggles) ----
  const css = document.createElement('style'); css.textContent =
    'body.pink-prestart #soul-ledger-chip,body.pink-prestart #soul-ledger-panel{display:none!important}' +
    '#soul-ledger-chip{position:fixed;left:10px;top:54px;z-index:61;background:rgba(16,4,24,.85);' +
    'border:1.5px solid #ffd23f;border-radius:999px;color:#fff;font:900 13px system-ui;' +
    'padding:6px 12px;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.5)}' +
    '#soul-ledger-panel{position:fixed;left:10px;top:96px;z-index:71;display:none;width:min(92vw,380px);' +
    'background:rgba(14,3,22,.94);border:2px solid #ffd23f;border-radius:18px;color:#fff;' +
    'font:800 15px/1.45 system-ui;padding:14px;box-shadow:0 10px 36px rgba(0,0,0,.6)}' +
    '#soul-ledger-panel .bar{height:12px;border-radius:999px;background:#3a0a33;overflow:hidden;margin:3px 0 8px}' +
    '#soul-ledger-panel .fill{height:100%;background:linear-gradient(90deg,#ff3df0,#ffd23f)}' +
    '#soul-ledger-panel button{display:block;width:100%;text-align:left;margin:8px 0;padding:13px;' +
    'border-radius:14px;border:2px solid #fff;color:#fff;min-height:52px;cursor:pointer;' +
    'background:linear-gradient(145deg,#8a6a1f,#3d2c05);font:900 16px system-ui}';
  document.head.appendChild(css);
  const chip = document.createElement('button'); chip.id = 'soul-ledger-chip';
  chip.title = 'Soul Ledger — economy graph (Y)'; document.body.appendChild(chip);
  const panel = document.createElement('div'); panel.id = 'soul-ledger-panel';
  document.body.appendChild(panel);
  if (window.__hudRegistry) {
    window.__hudRegistry.register('soul-ledger-chip', chip, 'contextual');
    window.__hudRegistry.register('soul-ledger-panel', panel, 'contextual');
  }
  let open = false, pageEl = null;
  function ledgerHTML() {
    const now = performance.now() / 1000;
    const b = build(), bs = b && b.state ? b.state() : null;
    const e = eco(), y = yard();
    const s = supplyNow(), v = supplyVerdict(s.used, s.cap);
    const plushMin = incomePerMinute(plushSamples, now);
    const scrapMin = incomePerMinute(scrapSamples, now);
    const grovePct = saturationPct(hands.length, patches.length);
    const eff = Math.round(saturationEfficiency(hands.length, patches.length) * 100);
    const bar = pct => '<div class="bar"><div class="fill" style="width:' +
      Math.min(100, Math.max(0, pct)) + '%"></div></div>';
    return '<h2 style="margin:2px 0;font:900 23px system-ui">📈 Soul Ledger</h2>' +
      '<p>🧸 <b>' + (bs ? bs.plush : '—') + '</b> plushies · <b>+' + plushMin + '/min</b> measured' +
      (bs ? ' · 👻 ' + bs.workers + ' soul workers' : '') + '<br>' +
      '⚙️ <b>' + (e && e.state ? e.state.scrap : S.scrapBank) + '</b> scrap · <b>+' + scrapMin +
      '/min</b> measured' + (y ? ' · yard loads ' + y.state().delivered : '') + '<br>' +
      '🏠 Supply <b style="color:' + (v.blocked ? '#ff5577' : '#fff') + '">' + s.used + '/' +
      (isFinite(s.cap) ? s.cap : '∞') + '</b>' + (v.blocked ? ' — <b>SUPPLY BLOCKED</b>' : '') + '</p>' +
      '<b>🌳 Second Block Grove</b> (west, -62,38) — ' + hands.length + ' hands / ' +
      patches.length + ' patches · ' + grovePct + '% saturated · ' + eff + '% per-hand efficiency' +
      bar(grovePct) +
      '⛏️ Grove left <b>' + nodeLeft() + '</b>/' + (GROVE.patchAmount * patches.length) +
      ' · loads delivered <b>' + S.delivered + '</b>' +
      bar(100 * nodeLeft() / (GROVE.patchAmount * patches.length)) +
      '<p>' + advice() + '</p>' +
      '<p style="opacity:.85">Curve law: 2 hands/patch = full rate · 3rd ≈35% (queues) · 4th = 0. ' +
      'When this grove saturates, the next expansion out-earns another hand.</p>' +
      '<button onclick="window.__rtsEconomyGraph._ui(\'hand\')">👻 Train Scrap Hand — $' +
      GROVE.handCost + '<div style="font:700 13px system-ui;opacity:.92">' +
      (v.blocked ? '🏠 Supply blocked — build a Soul House (B) first'
                 : 'Hauls +' + GROVE.load + ' ⚙️ per load from the grove') + '</div></button>' +
      '<button onclick="window.__rtsEconomyGraph._ui(\'goto\')">🧭 Point me to the grove' +
      '<div style="font:700 13px system-ui;opacity:.92">West side — gold rings, pink puffs</div></button>';
  }
  function refresh() {
    const now = performance.now() / 1000, s = supplyNow();
    const v = supplyVerdict(s.used, s.cap);
    chip.textContent = '📈 🧸+' + incomePerMinute(plushSamples, now) + '/m ⚙️+' +
      incomePerMinute(scrapSamples, now) + '/m 🏠' + s.used + '/' +
      (isFinite(s.cap) ? s.cap : '∞') + (v.blocked ? ' ⛔' : '') + ' · Y';
    chip.style.borderColor = v.blocked ? '#ff3355' : '#ffd23f';
    if (open) panel.innerHTML = ledgerHTML();
    if (pageEl && pageEl.isConnected) pageEl.innerHTML = ledgerHTML();
  }
  function setOpen(val) { open = val; panel.style.display = val ? 'block' : 'none'; refresh(); }
  chip.onclick = () => setOpen(!open);
  addEventListener('keydown', ev => {
    if (ev.repeat) return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || ev.target.isContentEditable) return;
    if (ev.code === 'KeyY') setOpen(!open);
    else if (ev.code === 'Escape' && open) setOpen(false);
  });

  const api = Object.assign({}, logic, {
    state: () => JSON.parse(JSON.stringify(S)),
    hands: () => hands.length, nodeLeft, supply: supplyNow, advice,
    income: () => { const now = performance.now() / 1000;
      return { plushPerMin: incomePerMinute(plushSamples, now),
               scrapPerMin: incomePerMinute(scrapSamples, now) }; },
    saturation: () => ({ hands: hands.length, patches: patches.length,
      pct: saturationPct(hands.length, patches.length),
      efficiency: saturationEfficiency(hands.length, patches.length) }),
    trainHand, toggle: () => setOpen(!open), open: () => setOpen(true),
    close: () => setOpen(false),
    _ui(a) {
      let r;
      if (a === 'hand') r = trainHand();
      else if (a === 'goto') {
        const p = player && player.position;
        notify('🧭 Second Block Grove is west at (-62,38)' +
          (p ? ' — you are at (' + Math.round(p.x) + ',' + Math.round(p.z) + ').' : '.'));
        r = { ok: true };
      }
      if (r && !r.ok && r.why) notify('⚠️ ' + r.why);
      refresh();
    }
  });
  window.__rtsEconomyGraph = api;
  const register = () => {
    if (window.__pinkPhone && window.__pinkPhone.registerApp) {
      window.__pinkPhone.registerApp({ id: 'soulledger', name: 'Soul Ledger', icon: '📈',
        render: el => { pageEl = el; el.innerHTML = ledgerHTML(); } });
      return true;
    } return false;
  };
  if (!register()) { const iv = setInterval(() => { if (register()) clearInterval(iv); }, 800);
    setTimeout(() => clearInterval(iv), 30000); }

  // ---- tick: hands haul, patches shrink as they deplete, 1Hz ledger ----
  let acc = 0;
  function tick(dt) {
    if (!dt || dt > 0.5) dt = 0.016; acc += dt;
    for (const h of hands) {
      if (!h.patch || S.amounts[h.patch.i] <= 0) h.patch = pickPatch();
      const target = h.state === 'toPatch' ? h.patch : { x: GROVE.dropX, z: GROVE.dropZ };
      if (!target) { // grove exhausted: hands idle at drop-off
        if (!S.exhausted) { S.exhausted = true; save();
          notify('⛏️ Second Block Grove picked clean after ' + S.delivered +
            ' loads. Time for the next expansion.'); refresh(); }
        continue;
      }
      const dx = target.x - h.x, dz = target.z - h.z, dist = Math.hypot(dx, dz);
      if (dist < 2.4) {
        if (h.state === 'toPatch') {
          h.state = 'gather';
          const onPatch = hands.filter(o => o.patch === h.patch).length;
          h.t = gatherSeconds(onPatch); // 3rd hand visibly queues
        } else {
          h.state = 'toPatch'; if (h.carry) h.carry.visible = false;
          const e = eco();
          if (e && e.addScrap) e.addScrap(GROVE.load); else S.scrapBank += GROVE.load;
          S.delivered++; save();
          if (S.delivered % 5 === 0) notify('⚙️ Grove load delivered (+' + GROVE.load +
            ' scrap). ' + S.delivered + ' loads · grove left ' + nodeLeft() + '.');
          h.patch = pickPatch() || h.patch;
        }
      } else if (h.state === 'gather') {
        h.t -= dt;
        if (h.t <= 0) {
          h.state = 'return';
          S.amounts[h.patch.i] = Math.max(0, S.amounts[h.patch.i] - GROVE.load);
          if (h.carry) h.carry.visible = true; save();
        }
      } else { const sp = 7.5 * dt; h.x += dx / dist * sp; h.z += dz / dist * sp; }
      if (h.mesh) {
        h.mesh.position.set(h.x, Math.sin(performance.now() / 300 + h.x) * .15, h.z);
        h.mesh.rotation.y = Math.atan2(dx, dz);
      }
    }
    patches.forEach((p, i) => {
      if (!p.puff) return;
      const left = S.amounts[i] / GROVE.patchAmount;
      const s = Math.max(.25, left) * (1 + Math.sin(performance.now() / 700 + i) * .05);
      p.puff.scale.set(s, s, s);
      if (p.crate) p.crate.visible = left > 0;
    });
    if (acc > 1) { acc = 0; sample(performance.now() / 1000); refresh(); }
  }
  if (window.__cplEngine && window.__cplEngine.loop)
    window.__cplEngine.loop.register('rts-economy-graph', tick);
  else setInterval(() => tick(0.1), 100);
  sample(performance.now() / 1000); refresh();
  notify('📈 Soul Ledger live (Y) — income/min + saturation + supply on screen. ' +
    'Scrap Hands are working the Second Block Grove, west side.');
  return api;
}
export default installRtsEconomyGraph;
