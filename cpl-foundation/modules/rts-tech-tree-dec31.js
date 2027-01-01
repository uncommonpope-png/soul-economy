// rts-tech-tree-dec31.js — Betty Dec 31: tech-tree depth slice (Lane 2).
// Adds on top of warcraft-build-dec31 (Soul Home/House/Barracks/Workshop/
// 222 Tower, Ages I-III) WITHOUT editing it: three upgrade tracks
// (weapon/armor at the Workshop, speed at the Barracks), tier gating by
// Age, prereq/locked reasons visible in the palette, and one new building
// — the Soul Radio Tower (scout/intel building; unlocks Speed III and
// periodic rival intel). Original Soul names only. ONE wallet
// (__cplWallet) for cash; plushies stay owned by the build module (it
// exposes no plush-spend seam, so research is cash+time+prereq, not faked).
// Effects are published as multipliers for combat/movement lanes to read:
// window.__rtsTechTree.multipliers() and window.__techMultipliers.
// Engine tick pattern, no rAF, zoom untouched. Persisted cpl-tech-tree-v1.
export const TRACKS = {
  weapon: { name: 'Soul Steel — Weapon', icon: '⚔️', at: 'workshop', atName: 'Plushie Workshop',
    desc: '+15% crew damage per tier',
    tiers: [ { cash: 150, time: 10, age: 1 }, { cash: 300, time: 16, age: 2 }, { cash: 600, time: 24, age: 3 } ] },
  armor: { name: 'Plush Plate — Armor', icon: '🛡️', at: 'workshop', atName: 'Plushie Workshop',
    desc: '-12% damage taken per tier',
    tiers: [ { cash: 120, time: 10, age: 1 }, { cash: 240, time: 16, age: 2 }, { cash: 480, time: 24, age: 3 } ] },
  speed: { name: 'Runner Legs — Speed', icon: '👟', at: 'barracks', atName: 'Soul & Steel Barracks',
    desc: '+10% crew speed per tier (III needs Soul Radio Tower)',
    tiers: [ { cash: 100, time: 8, age: 1 }, { cash: 200, time: 14, age: 2 },
             { cash: 400, time: 20, age: 3, needsRadio: true } ] },
};
export const RADIO = { name: 'Soul Radio Tower', icon: '📡', cash: 350, time: 12, age: 2,
  needs: 'workshop', needsName: 'Plushie Workshop', w: 5, h: 13, color: 0x2ee6c8,
  desc: 'Age II + Workshop. Unlocks Speed III. Pings rival intel.' };

export function computeMultipliers(levels = {}) {
  const w = levels.weapon || 0, a = levels.armor || 0, s = levels.speed || 0;
  return { damage: +(1 + 0.15 * w).toFixed(3),
           damageTaken: +(1 - 0.12 * a).toFixed(3),
           speed: +(1 + 0.10 * s).toFixed(3),
           weapon: w, armor: a, speedTier: s };
}
// Pure locked-reason check. ctx: {age, cash, built:Set|array of done types,
// levels, queue:[{track}], radioDone}
export function lockedReason(track, ctx = {}) {
  const t = TRACKS[track]; if (!t) return 'unknown track';
  const lvl = (ctx.levels || {})[track] || 0;
  if (lvl >= t.tiers.length) return 'MAX tier reached';
  const tier = t.tiers[lvl];
  const built = ctx.built instanceof Set ? ctx.built : new Set(ctx.built || []);
  if (!built.has(t.at)) return 'build ' + t.atName + ' first';
  if ((ctx.age || 1) < tier.age) return 'needs Age ' + tier.age + ' (tier ' + (lvl + 1) + ')';
  if (tier.needsRadio && !ctx.radioDone) return 'build Soul Radio Tower first';
  if ((ctx.queue || []).some(q => TRACKS[q.track] && TRACKS[q.track].at === t.at))
    return t.atName + ' is already researching';
  if ((ctx.cash || 0) < tier.cash) return 'need $' + tier.cash + ' (have $' + (ctx.cash || 0) + ')';
  return '';
}
export function radioLockedReason(ctx = {}) {
  if (ctx.radio) return 'already built / building';
  const built = ctx.built instanceof Set ? ctx.built : new Set(ctx.built || []);
  if (!built.has(RADIO.needs)) return 'build ' + RADIO.needsName + ' first';
  if ((ctx.age || 1) < RADIO.age) return 'needs Age ' + RADIO.age;
  if ((ctx.cash || 0) < RADIO.cash) return 'need $' + RADIO.cash + ' (have $' + (ctx.cash || 0) + ')';
  return '';
}

export function installRtsTechTree(opts = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (window.__rtsTechTree) return window.__rtsTechTree;
  const THREE = opts.THREE || window.THREE, scene = opts.scene || window.__scene, player = opts.player;
  let S = { levels: { weapon: 0, armor: 0, speed: 0 }, queue: [], radio: null };
  try { const s = JSON.parse(localStorage.getItem('cpl-tech-tree-v1') || 'null');
        if (s) S = Object.assign(S, s); } catch (e) {}
  const save = () => { try { localStorage.setItem('cpl-tech-tree-v1', JSON.stringify(S)); } catch (e) {} };
  const cash = () => window.__cplWallet ? window.__cplWallet.get() : 0;
  const spend = n => { if (!window.__cplWallet) return false;
    return window.__cplWallet.spend ? window.__cplWallet.spend(n, 'techTree') !== false
                                     : (window.__cplWallet.add(-n, 'techTree'), true); };
  const notify = t => { if (window.__pinkNotify) window.__pinkNotify(t, 'build', 'Tech'); };
  const wcState = () => window.__warcraft ? window.__warcraft.state() : { age: 1, buildings: [] };
  const ctx = () => { const w = wcState();
    return { age: w.age, cash: cash(), levels: S.levels, queue: S.queue,
             built: w.buildings.filter(b => b.done).map(b => b.type),
             radio: S.radio, radioDone: !!(S.radio && S.radio.done) }; };
  const publish = () => { window.__techMultipliers = computeMultipliers(S.levels); };
  publish();

  // ---- Soul Radio Tower mesh (own building; build module dict is closed) ----
  let radioMesh = null, dish = null, beacon = null;
  function buildRadioMesh() {
    if (!THREE || !scene || !S.radio || radioMesh) return;
    const g = new THREE.Group();
    const mat = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .3, emissive: c, emissiveIntensity: e });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.35, .8, RADIO.h, 8), mat(0x2a2a3a, .15));
    mast.position.y = RADIO.h / 2; mast.castShadow = true; g.add(mast);
    const hut = new THREE.Mesh(new THREE.BoxGeometry(RADIO.w, 3.4, RADIO.w), mat(RADIO.color, .25));
    hut.position.y = 1.7; hut.castShadow = hut.receiveShadow = true; g.add(hut);
    dish = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), mat(0xff3df0, .6));
    dish.position.y = RADIO.h + .6; dish.rotation.x = Math.PI / 3; g.add(dish);
    beacon = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3355 }));
    beacon.position.y = RADIO.h + 2.2; g.add(beacon);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RADIO.w * .8, .12, 8, 40),
      new THREE.MeshBasicMaterial({ color: RADIO.color }));
    ring.rotation.x = Math.PI / 2; ring.position.y = .25; g.add(ring);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const c2 = cv.getContext('2d'); c2.fillStyle = 'rgba(10,4,18,.85)'; c2.fillRect(0, 0, 512, 96);
    c2.font = '900 42px system-ui'; c2.textAlign = 'center'; c2.fillStyle = '#a7fff2';
    c2.fillText('📡 SOUL RADIO TOWER', 256, 62);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    sp.scale.set(10, 1.9, 1); sp.position.y = RADIO.h + 4; g.add(sp);
    g.position.set(S.radio.x, 0, S.radio.z);
    if (!S.radio.done) g.scale.y = .15;
    scene.add(g); radioMesh = g;
  }
  function placeRadio(px, pz) {
    const r = radioLockedReason(ctx()); if (r) return { ok: false, why: r };
    const p = player ? player.position : { x: 0, z: 6 }, ry = player ? player.rotation.y : 0;
    const x = Math.round((px !== undefined ? px : p.x - Math.sin(ry) * 13) / 2) * 2;
    const z = Math.round((pz !== undefined ? pz : p.z - Math.cos(ry) * 13) / 2) * 2;
    const near = wcState().buildings.some(b => Math.hypot(b.x - x, b.z - z) < 11);
    if (near) return { ok: false, why: 'too close to another building — pick another plot' };
    if (!spend(RADIO.cash)) return { ok: false, why: 'need $' + RADIO.cash };
    S.radio = { x, z, done: false, progress: 0 }; save(); buildRadioMesh(); render();
    notify('📡 Building Soul Radio Tower at (' + x + ',' + z + ') — ' + RADIO.time + 's');
    return { ok: true, radio: S.radio };
  }
  function research(track) {
    const r = lockedReason(track, ctx()); if (r) return { ok: false, why: r };
    const lvl = S.levels[track], tier = TRACKS[track].tiers[lvl];
    if (!spend(tier.cash)) return { ok: false, why: 'need $' + tier.cash };
    S.queue.push({ track, tier: lvl + 1, t: tier.time }); save(); render();
    notify(TRACKS[track].icon + ' Researching ' + TRACKS[track].name + ' ' +
           'I'.repeat(lvl + 1) + ' at ' + TRACKS[track].atName + ' (' + tier.time + 's)');
    return { ok: true };
  }

  // ---- palette: TECH button + panel (locked reasons always visible) ----
  const css = document.createElement('style'); css.textContent =
    'body.pink-prestart #rts-tech-btn,body.pink-prestart #rts-tech-panel{display:none!important}' +
    '#rts-tech-btn{position:fixed;right:16px;bottom:290px;z-index:72;width:84px;height:64px;border-radius:20px;' +
    'border:3px solid #fff;background:linear-gradient(145deg,#2ee6c8,#14524a);color:#fff;cursor:pointer;' +
    'font:900 16px/1.15 system-ui;box-shadow:0 8px 24px rgba(46,230,200,.45)}' +
    '#rts-tech-panel{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:73;display:none;' +
    'max-width:min(96vw,860px);background:rgba(6,18,16,.94);border:2px solid #2ee6c8;border-radius:20px;' +
    'padding:12px;color:#fff;font:800 15px system-ui}' +
    '#rts-tech-panel .cards{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
    '#rts-tech-panel button.card{min-width:180px;min-height:88px;border-radius:16px;border:2px solid #fff;' +
    'cursor:pointer;background:linear-gradient(145deg,#0d3330,#071a18);color:#fff;font:900 15px/1.35 system-ui;padding:9px}' +
    '#rts-tech-panel button.card:disabled{opacity:.45;cursor:not-allowed}' +
    '#rts-tech-panel .head{text-align:center;font:900 17px system-ui;margin-bottom:8px}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'rts-tech-btn';
  btn.innerHTML = '🔬<br>TECH<small>press T</small>'; document.body.appendChild(btn);
  const panel = document.createElement('div'); panel.id = 'rts-tech-panel'; document.body.appendChild(panel);
  let open = false;
  function card(label, sub, fn, dis) {
    return '<button class="card" ' + (dis ? 'disabled' : '') + ' onclick="window.__rtsTechTree._ui(\'' + fn + '\')">' +
      label + '<br><small>' + sub + '</small></button>';
  }
  function renderPage(el) {
    const c = ctx(), m = computeMultipliers(S.levels);
    el.innerHTML = '<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">' +
      '<h2 style="margin:4px 0;font:900 26px system-ui">🔬 Tech Tree — Age ' + c.age + '</h2>' +
      '<p>💵 $' + c.cash + ' · Damage ×' + m.damage + ' · Damage taken ×' + m.damageTaken +
      ' · Speed ×' + m.speed +
      (S.queue.length ? ' · ⏳ ' + S.queue.map(q => TRACKS[q.track].name + ' ' + Math.ceil(q.t) + 's').join(', ') : '') + '</p>' +
      '<div class="cards" style="display:flex;gap:8px;flex-wrap:wrap">' +
      Object.entries(TRACKS).map(([k, t]) => {
        const lvl = S.levels[k], r = lockedReason(k, c), tier = t.tiers[Math.min(lvl, 2)];
        const pips = '●'.repeat(lvl) + '○'.repeat(3 - lvl);
        return card(t.icon + ' ' + t.name + ' ' + pips,
          (lvl >= 3 ? 'MAX · ' : 'Next $' + tier.cash + ' · ' + tier.time + 's · ') + t.desc +
          '<br>' + (r ? '🔒 ' + r : '✅ at ' + t.atName), 'research:' + k, !!r);
      }).join('') +
      (() => { const r = radioLockedReason(c);
        return card(RADIO.icon + ' ' + RADIO.name + (S.radio && S.radio.done ? ' ●' : ''),
          '$' + RADIO.cash + ' · ' + RADIO.time + 's · ' + RADIO.desc + '<br>' +
          (r ? '🔒 ' + r : '✅ place in front of you'), 'radio', !!r); })() +
      '</div><p>Weapon/Armor research at the Plushie Workshop, Speed at the Barracks. ' +
      'Tier II needs Age II, tier III needs Age III — tech is gated, not just bought.</p></div>';
  }
  function render() {
    btn.innerHTML = '🔬<br>TECH<small>W' + S.levels.weapon + ' A' + S.levels.armor +
                    ' S' + S.levels.speed + ' · T</small>';
    if (open) { panel.innerHTML = '<div class="head">🔬 TECH TREE</div>'; const d = document.createElement('div');
      panel.appendChild(d); renderPage(d); }
    const el = document.getElementById('tech-page'); if (el) renderPage(el);
  }
  btn.onclick = () => { open = !open; panel.style.display = open ? 'block' : 'none'; render(); };
  addEventListener('keydown', ev => {
    if (ev.repeat) return;
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || ev.target.isContentEditable) return;
    if (ev.code === 'KeyT') btn.onclick();
    else if (ev.code === 'Escape' && open) btn.onclick();
  });
  const register = () => { if (window.__pinkPhone && window.__pinkPhone.registerApp) {
    window.__pinkPhone.registerApp({ id: 'techtree', name: 'Tech', icon: '🔬',
      render: el => { el.id = 'tech-page'; renderPage(el); } }); return true; } return false; };
  if (!register()) { const iv = setInterval(() => { if (register()) clearInterval(iv); }, 800);
                     setTimeout(() => clearInterval(iv), 30000); }

  let intelTimer = 45, acc = 0;
  function tick(dt) {
    if (!dt || dt > 0.5) dt = 0.016; acc += dt;
    // research queues: one active per building (workshop / barracks)
    const activeAt = new Set();
    S.queue = S.queue.filter(q => {
      const at = TRACKS[q.track].at;
      if (activeAt.has(at)) return true;           // waiting its turn
      activeAt.add(at); q.t -= dt;
      if (q.t > 0) return true;
      S.levels[q.track] = q.tier; publish();
      notify(TRACKS[q.track].icon + ' ' + TRACKS[q.track].name + ' ' + 'I'.repeat(q.tier) +
             ' done! Damage ×' + computeMultipliers(S.levels).damage +
             ' · taken ×' + computeMultipliers(S.levels).damageTaken +
             ' · speed ×' + computeMultipliers(S.levels).speed);
      save(); render(); return false;
    });
    // radio construction + dish/beacon life + rival intel pings
    if (S.radio) {
      buildRadioMesh();
      if (!S.radio.done) { S.radio.progress += dt / RADIO.time;
        if (radioMesh) radioMesh.scale.y = Math.min(1, .15 + .85 * S.radio.progress);
        if (S.radio.progress >= 1) { S.radio.done = true;
          if (radioMesh) radioMesh.scale.y = 1;
          notify('📡 Soul Radio Tower live! Speed III unlocked. Rival intel pings on.');
          save(); render(); } }
      else { const now = performance.now() / 1000;
        if (dish) dish.rotation.y = now * .7;
        if (beacon) beacon.material.color.setHex(Math.sin(now * 4) > 0 ? 0xff3355 : 0x551122);
        intelTimer -= dt;
        if (intelTimer <= 0) { intelTimer = 60;
          const w = wcState(), r = w.rival || {};
          notify('📡 Radio intel: Receipts — ' + (r.buildings || '?') + ' buildings, ' +
                 (r.units || '?') + ' units, Age ' + (r.age || '?') +
                 (window.__warcraft ? ', strength ' + window.__warcraft.rivalStrength() : '') + '.'); } }
    }
    if (acc > 1) { acc = 0; if (open) render(); }
  }
  if (window.__cplEngine && window.__cplEngine.loop) window.__cplEngine.loop.register('rts-tech-tree', tick);
  else setInterval(() => tick(0.1), 100);

  const api = { tracks: TRACKS, radioSpec: RADIO, research, placeRadio, lockedReason,
    radioLockedReason, multipliers: () => computeMultipliers(S.levels),
    state: () => JSON.parse(JSON.stringify(S)),
    toggle: () => btn.onclick(),
    _ui: a => { let r;
      if (a.startsWith('research:')) r = research(a.slice(9));
      else if (a === 'radio') r = placeRadio();
      if (r && !r.ok && r.why) notify('⚠️ ' + r.why);
      render(); } };
  window.__rtsTechTree = api;
  buildRadioMesh(); render();
  return api;
}
