// =====================================================================
// PINK CLOUD EMPIRE — gun-store.js  (standalone market module)
// "SOUL & STEEL" gun store: walk in off the street, every gun on the
// wall, buy with game cash, carry a primary + a secondary.
//
// STUDY PATTERN (clean, no trademark / no copied assets): the generic
// open-world gun-shop loop — street door -> enclosed interior -> wall
// racks + glass counter + clerk -> browse/buy panel -> weapon + ammo
// in inventory, re-buy ammo for owned guns. Mechanics studied from
// MIT-licensed GTA-like clones in ../clones (leonida "Bullet Barn"
// shops doc, gtaclone, gta7, NEONBAY — see gun-store-soul-notes.json);
// all names, geometry, prices and code here are original Pink Cloud.
// No Rockstar name, logo, asset, map or text is used.
//
// PLAIN BROWSER JS, no imports/exports in the game path (same contract
// as prototype/modules/*.js). Core/assembler: include this file, then
//   try { initGunStore(G) } catch (e) { console.error('gun-store', e) }
// AFTER initGun + initCharacter2 + initInteriors + initWorld2 (we wrap
// G.resolveCollisions last so the interior clamp wins indoors, and we
// delegate to the previous resolver on the street). See README.md.
//
// CONTRACTS USED (inspected 2026-12-29):
//   G.THREE/scene/state{cash,ammo,mag,reserve,respect}/player{group,yaw}
//   G.playerPos()/tickers[]/colliders[{x,z,hw,hd}]/box/cyl/sphere/
//   textSprite/toast/setPrompt/addCash/playCash/playClick/spawnParticles
//   gunfx:  G.setWeapon(defObject) — unknown names merge over the Glock
//           catalog base, so a full def object carries new guns fine.
//           Reload reads G.state.reserve; fire decrements G.state.ammo.
//   character2: G.character2.setWeaponVisual(key) — only glock/gold/
//           vector/shotgun variants exist today; new guns map to the
//           nearest held silhouette until their own variant lands
//           (HandGrip metadata below is the spec for those variants).
//   economy/roster/home rack prices kept: Glock free, Vector $300,
//           Shotgun $450, Gold 1911 $1,500 (or 20 respect, home rack).
// EXPOSES: G.gunStore { catalog, ammoTypes, attachments, finishes,
//   buy, buyAmmo, buyAttachment, toggleAttachment, buyFinish,
//   setFinish, equip, swapSlot, loadout, owned, weaponDef, enter,
//   exit, inside, openPanel, closePanel, validateSockets,
//   serialize, restore, reset, tick }
// HEADLESS: with no THREE/document the shop logic (catalog, cash,
// loadout, ammo pools, attachments, finishes, socket validation)
// still runs — that is what gun-store.test.js exercises in Node.
// =====================================================================

function initGunStore(G, opts) {
  'use strict';
  if (!G) throw new Error('initGunStore(G): G required');
  if (G.gunStore && G.gunStore._installed) return G.gunStore;
  opts = opts || {};
  var THREE = G.THREE || null;
  var scene = G.scene || null;
  G.state = G.state || {};
  if (typeof G.state.cash !== 'number') G.state.cash = 250;
  if (typeof G.state.respect !== 'number') G.state.respect = 0;
  if (!Array.isArray(G.tickers)) G.tickers = [];
  if (!Array.isArray(G.colliders)) G.colliders = [];

  // ------------------------------------------------------------------
  // CATALOG — all 11 guns. slot: primary (long) / secondary (sidearm).
  // grip metadata = HandGrip socket spec, character2 convention:
  // grip at origin, barrel -Z, up +Y, metres. foreGrip = left-hand
  // support socket (null = one-hand hold). muzzle = barrel tip.
  // visual = character2 held-variant key used until a native one lands.
  // glb = sculpted asset path when one exists in guns/<id>/ (display
  // hook only; wall display is procedural so the store never blocks
  // on a missing GLB).
  // ------------------------------------------------------------------
  function grip(hold, fore, muzzle, ads, recoil, scale, len) {
    return { hand: 'right', hold: hold, grip: [0, 0, 0],
             foreGrip: fore, muzzle: muzzle, adsOffset: ads,
             recoil: recoil, scale: scale, length: len };
  }
  var CATALOG = [
    { id: 'glock', label: 'Glock', kind: 'pistol', slot: 'secondary', price: 0,
      dmg: 34, rateMs: 220, auto: false, pellets: 1, spread: 0.004, heat: 0.04,
      magSize: 15, caliber: '9mm', tint: 0x23262d, kick: 1.0, vol: 0.9, pitch: 1.0,
      tracer: 0x39ff6a, range: 26, visual: 'glock', glb: 'guns/glock/glock.glb',
      handGrip: grip('one', null, [0, 0.038, -0.215], [0, -0.02, 0.1], 0.55, 1.0, 0.21),
      blurb: 'Starter sidearm. Free, forever yours.' },
    { id: 'beretta', label: 'Beretta', kind: 'pistol', slot: 'secondary', price: 250,
      dmg: 30, rateMs: 180, auto: false, pellets: 1, spread: 0.0035, heat: 0.035,
      magSize: 17, caliber: '9mm', tint: 0x2b2f36, kick: 0.85, vol: 0.85, pitch: 1.05,
      tracer: 0x39ff6a, range: 27, visual: 'glock', glb: null,
      handGrip: grip('one', null, [0, 0.04, -0.23], [0, -0.02, 0.1], 0.5, 1.0, 0.22),
      blurb: 'Smooth Italian-feel 9mm, bigger mag, faster follow-up.' },
    { id: 'revolver', label: '.357 Revolver', kind: 'revolver', slot: 'secondary', price: 600,
      dmg: 72, rateMs: 480, auto: false, pellets: 1, spread: 0.002, heat: 0.08,
      magSize: 6, caliber: '357', tint: 0x4a4f57, kick: 1.9, vol: 1.0, pitch: 0.8,
      tracer: 0xffd23e, range: 32, visual: 'glock', glb: null,
      handGrip: grip('one', null, [0, 0.045, -0.26], [0, -0.02, 0.1], 1.1, 1.05, 0.27),
      blurb: 'Six loud answers. One shot, one soul collected.' },
    { id: 'gold-1911', label: 'Gold 1911', kind: 'pistol', slot: 'secondary', price: 900,
      respectPrice: 20,
      dmg: 55, rateMs: 320, auto: false, pellets: 1, spread: 0.003, heat: 0.06,
      magSize: 8, caliber: '45acp', tint: 0xd4af37, kick: 1.5, vol: 1.0, pitch: 0.85,
      tracer: 0xffd23e, range: 30, visual: 'gold', glb: 'guns/gold-1911/gold-1911.glb',
      handGrip: grip('two', [0, -0.06, -0.09], [0, 0.038, -0.215], [0, -0.02, 0.1], 0.85, 1.02, 0.22),
      blurb: 'The flex. Pearl grips, two-hand hold, respect unlock.' },
    { id: 'tec9', label: 'Tec-9', kind: 'smg', slot: 'primary', price: 700,
      dmg: 20, rateMs: 95, auto: true, pellets: 1, spread: 0.03, heat: 0.025,
      magSize: 32, caliber: '9mm', tint: 0x1f2226, kick: 0.7, vol: 0.8, pitch: 1.2,
      tracer: 0x39ff6a, range: 22, visual: 'vector', glb: null,
      handGrip: grip('two', [0, -0.09, -0.16], [0, 0.04, -0.3], [0, -0.03, 0.12], 0.45, 1.0, 0.32),
      blurb: 'Cheap spray, street sweeper energy.' },
    { id: 'vector', label: 'Vector', kind: 'smg', slot: 'primary', price: 1100,
      dmg: 18, rateMs: 72, auto: true, pellets: 1, spread: 0.022, heat: 0.018,
      magSize: 33, caliber: '9mm', tint: 0x2e3a3a, kick: 0.45, vol: 0.75, pitch: 1.3,
      tracer: 0x39ff6a, range: 24, visual: 'vector', glb: 'guns/vector/vector.glb',
      handGrip: grip('two', [0, -0.105, -0.27], [0, 0.035, -0.545], [0, -0.03, 0.12], 0.3, 1.05, 0.62),
      blurb: 'Home-rack favourite. Melts up close, barely kicks.' },
    { id: 'mp5', label: 'MP5', kind: 'smg', slot: 'primary', price: 1000,
      dmg: 24, rateMs: 100, auto: true, pellets: 1, spread: 0.014, heat: 0.022,
      magSize: 30, caliber: '9mm', tint: 0x26292e, kick: 0.55, vol: 0.8, pitch: 1.15,
      tracer: 0x39ff6a, range: 28, visual: 'vector', glb: 'guns/mp5/mp5.glb',
      handGrip: grip('two', [0, -0.08, -0.24], [0, 0.04, -0.42], [0, -0.03, 0.12], 0.4, 1.02, 0.5),
      blurb: 'The professional SMG. Tight spread, honest damage.' },
    { id: 'shotgun', label: 'Shotgun', kind: 'shotgun', slot: 'primary', price: 800,
      dmg: 11, rateMs: 850, auto: false, pellets: 6, spread: 0.075, heat: 0.12,
      magSize: 6, caliber: '12ga', tint: 0x4a3421, kick: 2.6, vol: 1.0, pitch: 0.65,
      tracer: 0xffd23e, range: 15, visual: 'shotgun', glb: 'guns/shotgun/shotgun.glb',
      handGrip: grip('two', [0, -0.01, -0.34], [0, 0.045, -0.71], [0, -0.04, 0.14], 1.7, 1.22, 0.95),
      blurb: 'Pump. Six pellets. Doorway argument-ender.' },
    { id: 'scar', label: 'SCAR', kind: 'rifle', slot: 'primary', price: 1800,
      dmg: 38, rateMs: 110, auto: true, pellets: 1, spread: 0.009, heat: 0.03,
      magSize: 30, caliber: '556', tint: 0x8a6f4d, kick: 0.9, vol: 0.95, pitch: 0.95,
      tracer: 0xffd23e, range: 45, visual: 'vector', glb: 'guns/scar/scar.glb',
      handGrip: grip('two', [0, -0.07, -0.34], [0, 0.05, -0.62], [0, -0.04, 0.14], 0.7, 1.1, 0.85),
      blurb: 'Tan battle rifle. Accurate auto fire at range.' },
    { id: 'fal', label: 'FAL', kind: 'rifle', slot: 'primary', price: 1600,
      dmg: 52, rateMs: 150, auto: true, pellets: 1, spread: 0.011, heat: 0.04,
      magSize: 20, caliber: '762', tint: 0x33383a, kick: 1.3, vol: 1.0, pitch: 0.85,
      tracer: 0xffd23e, range: 52, visual: 'vector', glb: 'guns/fal/fal.glb',
      handGrip: grip('two', [0, -0.07, -0.38], [0, 0.05, -0.68], [0, -0.04, 0.14], 1.0, 1.12, 0.95),
      blurb: 'Right arm of the block. Heavy rounds, heavier kick.' },
    { id: 'lmg', label: 'LMG', kind: 'lmg', slot: 'primary', price: 2400,
      dmg: 30, rateMs: 90, auto: true, pellets: 1, spread: 0.02, heat: 0.028,
      magSize: 100, caliber: 'belt762', tint: 0x3a4038, kick: 0.8, vol: 1.0, pitch: 0.9,
      tracer: 0xffd23e, range: 42, visual: 'vector', glb: null,
      handGrip: grip('two', [0, -0.09, -0.4], [0, 0.055, -0.72], [0, -0.05, 0.16], 0.8, 1.18, 1.05),
      blurb: 'Belt-fed wall of lead. Reload is a coffee break.' }
  ];
  var byId = {};
  CATALOG.forEach(function (d) { byId[d.id] = d; });

  // Ammo: one reserve pool per caliber, shared by every gun eating it.
  // Box = one purchase. Prices scaled to the rack economy ($300 SMG).
  var AMMO = {
    '9mm':     { label: '9mm box',        rounds: 60,  price: 30 },
    '45acp':   { label: '.45 ACP box',    rounds: 40,  price: 40 },
    '357':     { label: '.357 Magnum box', rounds: 36, price: 45 },
    '12ga':    { label: '12ga shells',    rounds: 24,  price: 35 },
    '556':     { label: '5.56 box',       rounds: 60,  price: 60 },
    '762':     { label: '7.62 box',       rounds: 50,  price: 75 },
    'belt762': { label: '7.62 belt',      rounds: 100, price: 120 }
  };

  // Attachments: bought per gun, toggle on/off free once owned.
  // mods multiply the base def in weaponDef().
  var ATTACHMENTS = [
    { id: 'optic',      label: 'Red-Dot Optic',   price: 150, kinds: ['pistol','revolver','smg','rifle','lmg','shotgun'],
      mods: { spread: 0.7 }, blurb: '-30% spread' },
    { id: 'suppressor', label: 'Suppressor',      price: 200, kinds: ['pistol','smg','rifle'],
      mods: { heat: 0.55, vol: 0.55, spread: 0.9 }, blurb: 'Quieter, -45% heat' },
    { id: 'extmag',     label: 'Extended Mag',    price: 120, kinds: ['pistol','smg','rifle','lmg'],
      mods: { magSize: 1.5 }, blurb: '+50% magazine' },
    { id: 'grip',       label: 'Angled Grip',     price: 90,  kinds: ['smg','rifle','lmg','shotgun'],
      mods: { spread: 0.85, kick: 0.8 }, blurb: '-15% spread, -20% kick' },
    { id: 'laser',      label: 'Laser Sight',     price: 80,  kinds: ['pistol','revolver','smg','shotgun'],
      mods: { spread: 0.8 }, blurb: '-20% hip spread' }
  ];
  var attById = {};
  ATTACHMENTS.forEach(function (a) { attById[a.id] = a; });

  // Colour finishes: bought per gun, applied to held tint + wall gun.
  var FINISHES = [
    { id: 'factory', label: 'Factory',     price: 0,   tint: null },
    { id: 'pink',    label: 'Pink Cloud',  price: 100, tint: 0xff5fa2 },
    { id: 'teal',    label: 'Soul Teal',   price: 100, tint: 0x2ee6c8 },
    { id: 'camo',    label: 'Block Camo',  price: 150, tint: 0x5a6b46 },
    { id: 'chrome',  label: 'Chrome',      price: 250, tint: 0xc9d2da },
    { id: 'gold',    label: 'Gold Plate',  price: 400, tint: 0xd9a821 }
  ];
  var finById = {};
  FINISHES.forEach(function (f) { finById[f.id] = f; });

  // ------------------------------------------------------------------
  // STATE + PERSISTENCE
  // ------------------------------------------------------------------
  var SAVE_KEY = 'pinkCloudGunStore.v1';
  function freshState() {
    return {
      owned: { glock: true },
      loadout: { primary: null, secondary: 'glock', active: 'secondary' },
      mags: { glock: byId.glock.magSize },          // rounds in each gun
      reserve: { '9mm': 120 },                      // caliber pools
      attachments: {},                              // gunId -> {attId:{owned,on}}
      finishes: {},                                 // gunId -> {owned:{}, current}
      spent: 0
    };
  }
  var S = freshState();
  function persist() {
    try {
      if (typeof localStorage !== 'undefined')
        localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    } catch (e) { /* headless / private mode: skip */ }
  }
  function restore(data) {
    if (!data) {
      try {
        if (typeof localStorage !== 'undefined')
          data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      } catch (e) { data = null; }
    }
    if (!data || typeof data !== 'object') return false;
    var f = freshState();
    Object.keys(data.owned || {}).forEach(function (k) { if (byId[k]) f.owned[k] = true; });
    if (data.loadout) {
      ['primary', 'secondary'].forEach(function (slot) {
        var id = data.loadout[slot];
        if (id && byId[id] && byId[id].slot === slot && f.owned[id]) f.loadout[slot] = id;
      });
      if (data.loadout.active === 'primary' && f.loadout.primary) f.loadout.active = 'primary';
    }
    Object.keys(data.mags || {}).forEach(function (k) {
      if (byId[k] && typeof data.mags[k] === 'number') f.mags[k] = Math.max(0, Math.floor(data.mags[k]));
    });
    Object.keys(data.reserve || {}).forEach(function (k) {
      if (AMMO[k] && typeof data.reserve[k] === 'number') f.reserve[k] = Math.max(0, Math.floor(data.reserve[k]));
    });
    f.attachments = data.attachments || {};
    f.finishes = data.finishes || {};
    f.spent = data.spent || 0;
    S = f;
    return true;
  }
  restore(null);

  function toast(m) { if (G.toast) G.toast(m); }
  function sfx(n) { if (G[n]) { try { G[n](); } catch (e) { /* optional */ } } }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function spend(n) {
    if (n <= 0) return true;
    if ((G.state.cash || 0) < n) return false;
    var before = G.state.cash;
    if (G.addCash) G.addCash(-n); else G.state.cash -= n;
    if (G.state.cash === before) G.state.cash = Math.max(0, before - n); // addCash guard (home.js pattern)
    S.spent += n;
    return true;
  }
  function def(id) { return byId[id] || null; }
  function activeId() { return S.loadout[S.loadout.active] || S.loadout.secondary || 'glock'; }

  // ------------------------------------------------------------------
  // WEAPON DEF (base + attachments + finish) — what gunfx equips
  // ------------------------------------------------------------------
  function attState(gunId) {
    if (!S.attachments[gunId]) S.attachments[gunId] = {};
    return S.attachments[gunId];
  }
  function finState(gunId) {
    if (!S.finishes[gunId]) S.finishes[gunId] = { owned: { factory: true }, current: 'factory' };
    return S.finishes[gunId];
  }
  function weaponDef(id) {
    var d = def(id); if (!d) return null;
    var w = { name: d.label, id: d.id, kind: d.kind, slot: d.slot,
      dmg: d.dmg, rateMs: d.rateMs, auto: d.auto, pellets: d.pellets,
      spread: d.spread, heat: d.heat, magSize: d.magSize, tint: d.tint,
      kick: d.kick, vol: d.vol, pitch: d.pitch, tracer: d.tracer,
      range: d.range, caliber: d.caliber, handGrip: d.handGrip,
      muzzleZ: -d.handGrip.muzzle[2], scale: d.handGrip.scale,
      attachments: [] };
    var atts = attState(id);
    ATTACHMENTS.forEach(function (a) {
      if (atts[a.id] && atts[a.id].owned && atts[a.id].on) {
        w.attachments.push(a.id);
        Object.keys(a.mods).forEach(function (k) {
          if (k === 'magSize') w.magSize = Math.round(w.magSize * a.mods[k]);
          else w[k] = w[k] * a.mods[k];
        });
      }
    });
    var fin = finById[finState(id).current];
    if (fin && fin.tint != null) w.tint = fin.tint;
    w.finish = finState(id).current;
    return w;
  }

  // ------------------------------------------------------------------
  // EQUIP / LOADOUT — primary + secondary, Q swaps in the street
  // ------------------------------------------------------------------
  var lastSynced = null; // {id, ammo, reserve} to detect gunfx changes
  function syncFromCore() {
    // gunfx fired/reloaded: fold G.state.ammo/reserve back into our books
    if (!lastSynced) return;
    var d = def(lastSynced.id); if (!d) return;
    // roster/home rack swapped the held gun: their ammo is not ours to book
    if (G.weapon && G.weapon.name && G.weapon.name !== d.label) return;
    if (typeof G.state.ammo === 'number') S.mags[d.id] = Math.max(0, G.state.ammo);
    if (typeof G.state.reserve === 'number') S.reserve[d.caliber] = Math.max(0, G.state.reserve);
  }
  function equip(id, opts2) {
    opts2 = opts2 || {};
    var d = def(id);
    if (!d || !S.owned[id]) return false;
    syncFromCore();
    S.loadout[d.slot] = id;
    S.loadout.active = d.slot;
    var w = weaponDef(id);
    if (S.mags[id] == null) S.mags[id] = w.magSize;
    S.mags[id] = Math.min(S.mags[id], w.magSize);
    if (S.reserve[d.caliber] == null) S.reserve[d.caliber] = 0;
    G.state.ammo = S.mags[id];
    G.state.mag = w.magSize;
    G.state.reserve = S.reserve[d.caliber];
    if (G.setWeapon) { try { G.setWeapon(w); } catch (e) { G.weapon = w; } }
    else G.weapon = w;
    if (G.character2 && G.character2.setWeaponVisual) {
      try { G.character2.setWeaponVisual(d.visual); } catch (e) { /* visual optional */ }
    }
    lastSynced = { id: id, ammo: G.state.ammo, reserve: G.state.reserve };
    persist(); refreshWall(); refreshPanel();
    if (!opts2.quiet) toast('🔫 ' + d.label + ' equipped (' + d.slot + ')');
    return true;
  }
  function swapSlot() {
    var other = S.loadout.active === 'primary' ? 'secondary' : 'primary';
    if (!S.loadout[other]) { toast('No ' + other + ' equipped — hit Soul & Steel'); return false; }
    return equip(S.loadout[other]);
  }
  function loadout() {
    return { primary: S.loadout.primary, secondary: S.loadout.secondary,
             active: S.loadout.active, activeId: activeId() };
  }

  // ------------------------------------------------------------------
  // BUYING — guns, ammo, attachments, finishes (game cash only)
  // ------------------------------------------------------------------
  function buy(id) {
    var d = def(id); if (!d) return false;
    if (S.owned[id]) { equip(id); return true; }       // owned: re-equip free
    var respectUnlock = d.respectPrice && (G.state.respect || 0) >= d.respectPrice;
    if (!respectUnlock && !spend(d.price)) {
      sfx('playClick');
      toast(d.label + ' is ' + money(d.price) + ' — you have ' + money(G.state.cash || 0) +
            (d.respectPrice ? ' (or ' + d.respectPrice + ' respect)' : ''));
      return false;
    }
    S.owned[id] = true;
    S.mags[id] = weaponDef(id).magSize;                // comes loaded
    if (S.reserve[d.caliber] == null) S.reserve[d.caliber] = AMMO[d.caliber].rounds;
    sfx('playCash');
    toast('🔫 ' + d.label + ' is YOURS' + (respectUnlock ? ' — respect pays' : ' (' + money(d.price) + ')'));
    if (opts.onPurchase) { try { opts.onPurchase('gun', id, d.price); } catch (e) {} }
    equip(id, { quiet: true });
    persist(); refreshWall(); refreshPanel();
    return true;
  }
  function buyAmmo(caliberOrGunId) {
    var cal = AMMO[caliberOrGunId] ? caliberOrGunId
            : (def(caliberOrGunId) ? def(caliberOrGunId).caliber : null);
    if (!cal) return false;
    var box = AMMO[cal];
    if (!spend(box.price)) {
      sfx('playClick');
      toast(box.label + ' is ' + money(box.price) + ' — you have ' + money(G.state.cash || 0));
      return false;
    }
    syncFromCore();
    S.reserve[cal] = (S.reserve[cal] || 0) + box.rounds;
    var d = def(activeId());
    if (d && d.caliber === cal) { G.state.reserve = S.reserve[cal]; }
    sfx('playCash');
    toast('🧰 +' + box.rounds + ' ' + box.label + ' (' + money(box.price) + ') — reserve ' + S.reserve[cal]);
    if (opts.onPurchase) { try { opts.onPurchase('ammo', cal, box.price); } catch (e) {} }
    persist(); refreshPanel();
    return true;
  }
  function buyAttachment(gunId, attId) {
    var d = def(gunId), a = attById[attId];
    if (!d || !a) return false;
    if (!S.owned[gunId]) { toast('Buy the ' + d.label + ' first'); return false; }
    if (a.kinds.indexOf(d.kind) < 0) { toast(a.label + ' does not fit the ' + d.label); return false; }
    var st = attState(gunId);
    if (st[attId] && st[attId].owned) return toggleAttachment(gunId, attId);
    if (!spend(a.price)) {
      sfx('playClick');
      toast(a.label + ' is ' + money(a.price) + ' — you have ' + money(G.state.cash || 0));
      return false;
    }
    st[attId] = { owned: true, on: true };
    sfx('playCash');
    toast('🛠 ' + a.label + ' fitted on ' + d.label + ' (' + money(a.price) + ')');
    if (activeId() === gunId) equip(gunId, { quiet: true });
    persist(); refreshPanel();
    return true;
  }
  function toggleAttachment(gunId, attId) {
    var st = attState(gunId);
    if (!st[attId] || !st[attId].owned) return false;
    st[attId].on = !st[attId].on;
    toast((st[attId].on ? '🛠 ' : '🧰 ') + attById[attId].label + (st[attId].on ? ' on' : ' off'));
    if (activeId() === gunId) equip(gunId, { quiet: true });
    persist(); refreshPanel();
    return true;
  }
  function buyFinish(gunId, finId) {
    var d = def(gunId), f = finById[finId];
    if (!d || !f) return false;
    if (!S.owned[gunId]) { toast('Buy the ' + d.label + ' first'); return false; }
    var st = finState(gunId);
    if (!st.owned[finId]) {
      if (!spend(f.price)) {
        sfx('playClick');
        toast(f.label + ' finish is ' + money(f.price) + ' — you have ' + money(G.state.cash || 0));
        return false;
      }
      st.owned[finId] = true;
      sfx('playCash');
    }
    return setFinish(gunId, finId);
  }
  function setFinish(gunId, finId) {
    var st = finState(gunId);
    if (!st.owned[finId]) return false;
    st.current = finId;
    toast('🎨 ' + def(gunId).label + ' — ' + finById[finId].label);
    if (activeId() === gunId) equip(gunId, { quiet: true });
    persist(); refreshWall(); refreshPanel();
    return true;
  }

  // ------------------------------------------------------------------
  // SOCKET VALIDATION — every gun's HandGrip metadata, machine-checked
  // (also exported for the Node test; character2 variant builders use
  // these numbers as the spec for native held models).
  // ------------------------------------------------------------------
  function validateSockets() {
    var errors = [];
    function isVec(v) {
      return Array.isArray(v) && v.length === 3 &&
             v.every(function (n) { return typeof n === 'number' && isFinite(n); });
    }
    CATALOG.forEach(function (d) {
      var h = d.handGrip, tag = d.id + ': ';
      if (!h) { errors.push(tag + 'missing handGrip'); return; }
      if (h.hand !== 'right') errors.push(tag + 'hand must be right');
      if (!isVec(h.grip) || h.grip.some(function (n) { return n !== 0; }))
        errors.push(tag + 'grip socket must be origin [0,0,0]');
      if (!isVec(h.muzzle)) errors.push(tag + 'muzzle not a vec3');
      else {
        if (h.muzzle[2] >= -0.1) errors.push(tag + 'muzzle must be forward (-Z), got z=' + h.muzzle[2]);
        if (Math.abs(h.muzzle[0]) > 0.02) errors.push(tag + 'muzzle off centreline x=' + h.muzzle[0]);
        if (h.muzzle[1] < 0 || h.muzzle[1] > 0.12) errors.push(tag + 'muzzle height off bore line y=' + h.muzzle[1]);
        if (Math.abs(-h.muzzle[2] - h.length) > 0.45)
          errors.push(tag + 'muzzle depth vs length mismatch');
      }
      if (h.hold === 'two') {
        if (!isVec(h.foreGrip)) errors.push(tag + 'two-hand hold needs foreGrip socket');
        else {
          if (h.foreGrip[2] >= -0.05) errors.push(tag + 'foreGrip must be forward of grip');
          if (isVec(h.muzzle) && h.foreGrip[2] <= h.muzzle[2])
            errors.push(tag + 'foreGrip past the muzzle');
          if (h.foreGrip[1] > 0.02) errors.push(tag + 'foreGrip above bore line');
        }
      } else if (h.hold === 'one') {
        if (h.foreGrip !== null) errors.push(tag + 'one-hand hold must have foreGrip null');
      } else errors.push(tag + 'hold must be one|two');
      if (!isVec(h.adsOffset)) errors.push(tag + 'adsOffset not a vec3');
      if (!(h.recoil > 0 && h.recoil < 3)) errors.push(tag + 'recoil out of range');
      if (!(h.scale >= 0.8 && h.scale <= 1.4)) errors.push(tag + 'scale out of range');
      if (d.slot !== 'primary' && d.slot !== 'secondary') errors.push(tag + 'bad slot');
      if (!AMMO[d.caliber]) errors.push(tag + 'unknown caliber ' + d.caliber);
    });
    return { ok: errors.length === 0, count: CATALOG.length, errors: errors };
  }

  // ==================================================================
  // 3D STORE — street facade + off-map interior (interiors.js pattern:
  // rooms far off-map, walk through the glowing door, safe zone inside,
  // own collision clamp). Default door: east frontage x=12.72, z=14
  // (free slot between Soul Shop z=4.6 and the home block); override
  // with opts.door {x,z,side} / opts.origin {x,z}.
  // ==================================================================
  var DOOR = opts.door || { x: 12.72, z: 14, side: 1 };
  var ORIGIN = opts.origin || { x: 360, z: -220 };   // clear of interiors' 0..240
  var ROOM = { w: 17, d: 11, h: 4.2 };
  var inside = false, teleportCd = 0, selectedId = 'glock';
  var wallGuns = {};   // id -> {group, dot, mats:[own materials to recolour]}

  var PINK = 0xff5fa2, HOT = 0xff2e88, TEAL = 0x2ee6c8, DEEPTEAL = 0x0e8f7d,
      PLUM = 0x2a0a2a, CREAM = 0xfff3e0, GOLD = 0xffd23f, WOOD = 0x8a5a3b,
      DARKWOOD = 0x5e3d26, STEEL = 0x9aa4ae, WALL = 0x3a2438, FLOOR = 0x241426;

  function playerPos() {
    var p = null;
    try { p = G.playerPos && G.playerPos(); } catch (e) { p = null; }
    if (!p && G.player && G.player.group) p = G.player.group.position;
    return p || { x: 0, y: 0, z: 26 };
  }
  function dist2(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var root = null;
  function B(parent, x, y, z, w, h, d, color, o) {
    return G.box(parent || root, x, y, z, w, h, d, color, o || {});
  }
  function C(parent, x, y, z, rT, rB, h, color, o) {
    return G.cyl(parent || root, x, y, z, rT, rB, h, color, o || {});
  }
  function sign(text, x, y, z, color, scale, parent) {
    if (!G.textSprite) return null;
    var s = G.textSprite(text, color || '#ffffff', scale || 1);
    s.position.set(x, y, z); (parent || root).add(s); return s;
  }
  function grp(parent, x, y, z, ry) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (ry) g.rotation.y = ry;
    (parent || root).add(g); return g;
  }
  // own materials for wall guns so finish recolour never touches core cache
  function ownMat(color) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: 0.4, metalness: 0.6 });
  }

  // Procedural wall silhouette per kind, barrel +X, origin at centre.
  // Original box builds (home.js rack language, extended to 11 kinds).
  function wallGun(d) {
    var g = new THREE.Group();
    var tint = weaponDef(d.id).tint;
    var mats = [ownMat(tint)];
    function part(x, y, z, w, h, dd, rz, mat) {
      var m = B(g, x, y, z, w, h, dd, tint, { material: mat || mats[0], shadow: true });
      if (rz) m.rotation.z = rz;
      return m;
    }
    var wood = ownMat(0x6b4a2a), dark = ownMat(0x1b1e24);
    if (d.kind === 'pistol' || d.kind === 'revolver') {
      part(0.05, 0.05, 0, 0.52, 0.13, 0.11);
      part(-0.14, -0.16, 0, 0.14, 0.34, 0.11, 0.22);
      part(0.3, 0.13, 0, 0.07, 0.07, 0.05);
      if (d.kind === 'revolver') {
        var cylm = C(g, 0.02, 0.0, 0, 0.09, 0.09, 0.12, tint, { material: mats[0], seg: 10 });
        cylm.rotation.x = Math.PI / 2;
        part(0.34, 0.06, 0, 0.3, 0.07, 0.07);
      }
    } else if (d.kind === 'smg') {
      part(0, 0, 0, 0.78, 0.17, 0.14);
      part(0.52, 0.02, 0, 0.3, 0.08, 0.08, 0, dark);
      part(0.02, -0.3, 0, 0.11, 0.44, 0.11, d.id === 'mp5' ? -0.25 : 0.12);
      part(-0.3, -0.17, 0, 0.12, 0.3, 0.11, 0.3);
      part(-0.52, 0.03, 0, 0.26, 0.1, 0.1);
      part(0.1, 0.16, 0, 0.2, 0.1, 0.08, 0, ownMat(TEAL));
    } else if (d.kind === 'shotgun') {
      part(0.1, 0.03, 0, 1.15, 0.11, 0.12, 0, dark);
      part(0.25, -0.1, 0, 0.45, 0.1, 0.12, 0, wood);
      part(-0.62, -0.07, 0, 0.4, 0.2, 0.12, 0.3, wood);
      part(-0.28, -0.14, 0, 0.12, 0.26, 0.11, 0.3, wood);
    } else if (d.kind === 'lmg') {
      part(0, 0, 0, 1.0, 0.22, 0.18);
      part(0.72, 0.03, 0, 0.5, 0.09, 0.09, 0, dark);
      part(0.05, -0.28, 0, 0.34, 0.34, 0.2, 0, dark);       // belt box
      part(-0.68, -0.02, 0, 0.38, 0.16, 0.13, 0.15);
      part(0.3, -0.22, 0, 0.07, 0.3, 0.07, -0.4, dark);      // bipod legs
      part(0.3, -0.22, 0.1, 0.07, 0.3, 0.07, -0.4, dark);
      part(-0.05, 0.2, 0, 0.34, 0.07, 0.07);                 // carry handle
    } else { // rifle: scar / fal
      part(0, 0, 0, 0.92, 0.16, 0.13);
      part(0.66, 0.03, 0, 0.42, 0.07, 0.07, 0, dark);
      part(0.05, -0.27, 0, 0.11, 0.4, 0.11, -0.18);
      part(-0.34, -0.16, 0, 0.12, 0.28, 0.11, 0.3);
      part(-0.66, 0.02, 0, 0.36, 0.14, 0.11, 0.08);
      part(0.12, 0.17, 0, 0.24, 0.1, 0.08, 0, dark);         // optic block
      if (d.id === 'scar') part(0.34, -0.1, 0, 0.3, 0.09, 0.12);
    }
    g.userData.mats = mats;
    return g;
  }

  function refreshWall() {
    CATALOG.forEach(function (d) {
      var rec = wallGuns[d.id];
      if (!rec) return;
      var tint = weaponDef(d.id).tint;
      rec.mats.forEach(function (m) { if (m.color && m.color.setHex) m.color.setHex(tint); });
      if (rec.dot && rec.dot.material && rec.dot.material.color) {
        var c = S.owned[d.id] ? 0x39ff6a
              : ((G.state.cash || 0) >= d.price ? GOLD : 0xff3355);
        rec.dot.material.color.setHex(c);
        if (rec.dot.material.emissive) rec.dot.material.emissive.setHex(c);
      }
      if (rec.group) {
        var eq = activeId() === d.id;
        rec.group.scale.setScalar(eq ? 1.18 : 1.0);
      }
    });
  }

  function buildStore() {
    if (!THREE || !scene || !G.box) return;   // headless: logic only
    root = new THREE.Group(); root.name = 'pink-cloud-gun-store'; scene.add(root);

    // ---- street facade (door + sign + awning, interiors language) ----
    var face = -DOOR.side;
    var fg = grp(root, 0, 0, 0);
    B(fg, DOOR.x, 1.35, DOOR.z - 0.85, 0.22, 2.7, 0.24, HOT, { emissive: 0xcc1166 });
    B(fg, DOOR.x, 1.35, DOOR.z + 0.85, 0.22, 2.7, 0.24, HOT, { emissive: 0xcc1166 });
    B(fg, DOOR.x, 2.82, DOOR.z, 0.22, 0.26, 1.95, HOT, { emissive: 0xcc1166 });
    B(fg, DOOR.x + DOOR.side * 0.1, 1.3, DOOR.z, 0.14, 2.6, 1.45, PLUM, {});
    var knob = G.sphere ? G.sphere(fg, DOOR.x + face * 0.16, 1.3, DOOR.z + 0.5, 0.07, GOLD, {}) : null;
    var awn = B(fg, DOOR.x + face * 0.75, 3.15, DOOR.z, 1.7, 0.1, 2.6, PLUM, { shadow: true });
    awn.rotation.z = DOOR.side * 0.18;
    B(fg, DOOR.x + face * 0.85, 0.04, DOOR.z, 1.8, 0.07, 1.9, HOT, {});
    sign('SOUL & STEEL', DOOR.x + face * 0.55, 3.9, DOOR.z, '#ffd23f', 1.2, fg);
    sign('GUNS · AMMO', DOOR.x + face * 0.55, 3.35, DOOR.z, '#ffb7d5', 0.7, fg);

    // ---- interior shell ----
    var room = grp(root, ORIGIN.x, 0, ORIGIN.z);
    var hw = ROOM.w / 2, hd = ROOM.d / 2, H = ROOM.h;
    // checker floor
    for (var fx = -hw; fx < hw; fx += 1) for (var fz = -hd; fz < hd; fz += 1) {
      var odd = ((Math.round(fx + hw) + Math.round(fz + hd)) % 2) === 0;
      B(room, fx + 0.5, -0.03, fz + 0.5, 1, 0.06, 1, odd ? FLOOR : 0x33183a, {});
    }
    B(room, 0, H / 2, -hd - 0.15, ROOM.w + 0.6, H, 0.3, WALL, { shadow: true });   // back (gun wall)
    B(room, -hw - 0.15, H / 2, 0, 0.3, H, ROOM.d + 0.6, WALL, { shadow: true });   // west (ammo)
    B(room, hw + 0.15, H / 2, 0, 0.3, H, ROOM.d + 0.6, WALL, { shadow: true });    // east (attachments)
    B(room, -(hw / 2 + 0.45), H / 2, hd + 0.15, hw - 0.9, H, 0.3, WALL, {});       // south L of door
    B(room, (hw / 2 + 0.45), H / 2, hd + 0.15, hw - 0.9, H, 0.3, WALL, {});        // south R of door
    B(room, 0, H - 0.35, hd + 0.15, 1.8, 0.7, 0.3, WALL, {});                      // lintel
    B(room, 0, H + 0.1, 0, ROOM.w + 0.6, 0.2, ROOM.d + 0.6, PLUM, {});             // ceiling
    [-4, 0, 4].forEach(function (x) {                                               // glow panels
      B(room, x, H - 0.06, 0, 2.4, 0.08, 1.1, CREAM, { emissive: 0xffe9c4 });
    });
    // pink wainscot + trim
    B(room, 0, 0.55, -hd + 0.06, ROOM.w, 1.1, 0.12, HOT, {});
    B(room, -hw + 0.06, 0.55, 0, 0.12, 1.1, ROOM.d, HOT, {});
    B(room, hw - 0.06, 0.55, 0, 0.12, 1.1, ROOM.d, HOT, {});
    // exit door (south, x=0)
    B(room, -0.85, 1.35, hd - 0.05, 0.2, 2.7, 0.2, TEAL, { emissive: DEEPTEAL });
    B(room, 0.85, 1.35, hd - 0.05, 0.2, 2.7, 0.2, TEAL, { emissive: DEEPTEAL });
    B(room, 0, 2.82, hd - 0.05, 1.9, 0.26, 0.2, TEAL, { emissive: DEEPTEAL });
    B(room, 0, 1.3, hd + 0.1, 1.45, 2.6, 0.1, PLUM, {});
    sign('EXIT', 0, 3.25, hd - 0.4, '#2ee6c8', 0.7, room);
    sign('SOUL & STEEL', 0, 3.75, -hd + 0.5, '#ffd23f', 1.25, room);

    // ---- THE WALL: shelves + all 11 guns (4 / 4 / 3) ----
    var rows = [
      ['glock', 'beretta', 'revolver', 'gold-1911'],
      ['tec9', 'vector', 'mp5', 'shotgun'],
      ['scar', 'fal', 'lmg']
    ];
    var rowY = [2.95, 2.05, 1.15];
    rows.forEach(function (row, r) {
      B(room, 0, rowY[r] - 0.42, -hd + 0.42, ROOM.w - 1.6, 0.09, 0.7, DARKWOOD, { shadow: true });
      B(room, 0, rowY[r] + 0.38, -hd + 0.16, ROOM.w - 1.6, 0.06, 0.1, GOLD, { emissive: 0x664d00 });
      var n = row.length;
      row.forEach(function (id, i) {
        var d = def(id);
        var x = (i - (n - 1) / 2) * 3.9;
        var gun = wallGun(d);
        gun.position.set(x, rowY[r], -hd + 0.48);
        gun.rotation.z = -0.06;
        room.add(gun);
        // pegs
        B(room, x - 0.4, rowY[r] - 0.28, -hd + 0.35, 0.06, 0.3, 0.3, STEEL, {});
        B(room, x + 0.4, rowY[r] - 0.28, -hd + 0.35, 0.06, 0.3, 0.3, STEEL, {});
        // status dot: green owned / gold affordable / red short
        var dotMat = new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.9 });
        var dot = G.sphere ? G.sphere(room, x + 1.35, rowY[r] + 0.22, -hd + 0.5, 0.09, GOLD, { material: dotMat }) : null;
        wallGuns[id] = { group: gun, dot: dot, mats: gun.userData.mats,
                         x: ORIGIN.x + x, z: ORIGIN.z - hd + 0.48 };
        sign(d.label.toUpperCase(), x, rowY[r] + 0.52, -hd + 0.55, '#ffd7ea', 0.52, room);
        sign(d.price === 0 ? 'FREE' : money(d.price), x, rowY[r] - 0.62, -hd + 0.55,
             d.price === 0 ? '#39ff6a' : '#ffd23f', 0.5, room);
      });
    });

    // ---- counter + clerk + register (centre, facing the door) ----
    var counter = grp(room, 0, 0, 1.6);
    B(counter, 0, 0.55, 0, 5.2, 1.1, 0.9, DARKWOOD, { shadow: true });
    B(counter, 0, 1.14, 0, 5.4, 0.09, 1.05, CREAM, {});
    B(counter, 0, 0.95, 0.47, 5.2, 0.28, 0.04, HOT, { emissive: 0xcc1166 });
    B(counter, 1.9, 1.38, 0, 0.55, 0.4, 0.5, 0x222228, {});                    // register
    B(counter, 1.9, 1.66, -0.1, 0.45, 0.2, 0.05, TEAL, { emissive: DEEPTEAL });
    // glass case pistols on the counter
    ['glock', 'gold-1911'].forEach(function (id, i) {
      var mini = wallGun(def(id));
      mini.scale.setScalar(0.8);
      mini.position.set(-1.6 + i * 1.7, 1.32, 0);
      mini.rotation.y = 0.3 - i * 0.5;
      counter.add(mini);
    });
    sign('E — BROWSE', 0, 2.15, 1.6, '#ffffff', 0.62, room);
    // clerk: chunky figure behind the counter (never a stick)
    var clerk = grp(room, -0.6, 0, 2.75);
    clerk.rotation.y = Math.PI;   // face the door / customer
    B(clerk, -0.14, 0.4, 0, 0.2, 0.8, 0.24, 0x222233, {});
    B(clerk, 0.14, 0.4, 0, 0.2, 0.8, 0.24, 0x222233, {});
    B(clerk, 0, 1.12, 0, 0.58, 0.68, 0.34, PLUM, { shadow: true });
    B(clerk, 0, 1.2, -0.19, 0.4, 0.4, 0.04, GOLD, { emissive: 0x664d00 });     // chest plate
    B(clerk, -0.4, 1.05, 0, 0.16, 0.62, 0.2, PLUM, {});
    B(clerk, 0.4, 1.05, 0, 0.16, 0.62, 0.2, PLUM, {});
    if (G.sphere) G.sphere(clerk, 0, 1.72, 0, 0.27, 0x8a5a3b, { shadow: true });
    B(clerk, 0, 1.95, 0, 0.5, 0.16, 0.5, HOT, {});                              // cap
    B(clerk, 0, 1.88, -0.32, 0.44, 0.05, 0.24, HOT, {});
    sign('STEEL', -0.6, 2.45, 2.75, '#ffb7d5', 0.55, room);

    // ---- west wall: ammo shelves (one crate stack per caliber) ----
    sign('AMMO', -hw + 0.7, 3.3, 0, '#ffd23f', 0.9, room);
    Object.keys(AMMO).forEach(function (cal, i) {
      var z = -3.6 + i * 1.2;
      B(room, -hw + 0.45, 0.35, z, 0.8, 0.7, 0.95, 0x4a5d3a, { shadow: true });
      B(room, -hw + 0.45, 0.76, z, 0.88, 0.1, 1.02, 0x3a4a2e, {});
      B(room, -hw + 0.45, 1.08, z, 0.66, 0.55, 0.8, 0x55663f, {});
      B(room, -hw + 0.88, 0.45, z, 0.04, 0.3, 0.6, GOLD, { emissive: 0x664d00 });
      sign(AMMO[cal].label.toUpperCase(), -hw + 1.15, 1.62, z, '#fff3e0', 0.42, room);
      sign(money(AMMO[cal].price), -hw + 1.15, 1.3, z, '#ffd23f', 0.42, room);
    });

    // ---- east wall: attachment case + finish swatches ----
    sign('ATTACHMENTS', hw - 0.9, 3.3, -1, '#2ee6c8', 0.85, room);
    ATTACHMENTS.forEach(function (a, i) {
      var z = -3.4 + i * 1.25;
      B(room, hw - 0.45, 0.9, z, 0.7, 1.8, 1.0, 0x1e2a2a, { shadow: true });
      B(room, hw - 0.82, 1.35, z, 0.05, 0.7, 0.8, TEAL, { emissive: DEEPTEAL, opacity: 0.55 });
      B(room, hw - 0.6, 1.35, z, 0.3, 0.18, 0.5, STEEL, {});
      sign(a.label.toUpperCase(), hw - 1.25, 2.1, z, '#d9f4ee', 0.4, room);
      sign(money(a.price), hw - 1.25, 1.82, z, '#ffd23f', 0.42, room);
    });
    sign('FINISHES', hw - 0.9, 3.3, 3.4, '#ff5fa2', 0.85, room);
    FINISHES.forEach(function (f, i) {
      var z = 2.2 + i * 0.62;
      B(room, hw - 0.35, 1.5, z, 0.18, 0.5, 0.5, f.tint == null ? 0x23262d : f.tint,
        { emissive: f.tint == null ? 0x000000 : f.tint });
    });

    // floor rug + soul plushie mascot by the door (brand, not a toy gun)
    B(room, 0, 0.02, 3.4, 3.4, 0.04, 2.2, HOT, {});
    if (G.sphere) {
      var mascot = grp(room, 2.6, 0, 4.2);
      G.sphere(mascot, 0, 0.55, 0, 0.5, PINK, { shadow: true });
      G.sphere(mascot, -0.18, 0.72, -0.42, 0.09, 0x1b1b22, {});
      G.sphere(mascot, 0.18, 0.72, -0.42, 0.09, 0x1b1b22, {});
      B(mascot, -0.3, 1.05, 0, 0.16, 0.34, 0.1, PINK, { rz: 0.3 });
      B(mascot, 0.3, 1.05, 0, 0.16, 0.34, 0.1, PINK, { rz: -0.3 });
    }
    refreshWall();
  }

  // ------------------------------------------------------------------
  // ENTER / EXIT + COLLISION (wrap last, delegate on the street)
  // ------------------------------------------------------------------
  function teleport(x, z, yaw) {
    var pos = playerPos();
    pos.x = x; pos.z = z; if (typeof pos.y === 'number') pos.y = 0;
    if (G.player) G.player.yaw = yaw;
    G.bodyYaw = yaw;
    teleportCd = 1.2;
  }
  function enter() {
    if (inside) return false;
    inside = true;
    teleport(ORIGIN.x, ORIGIN.z + ROOM.d / 2 - 1.9, 0);
    sfx('playClick');
    toast('🔫 Soul & Steel — E at the counter to browse, Q swaps primary/secondary');
    return true;
  }
  function exit() {
    if (!inside) return false;
    inside = false;
    closePanel();
    teleport(DOOR.x - DOOR.side * 2.1, DOOR.z, DOOR.side > 0 ? Math.PI / 2 : -Math.PI / 2);
    sfx('playClick');
    toast('Back on the street — stay strapped ♥');
    return true;
  }
  var prevResolve = G.resolveCollisions;
  G.resolveCollisions = function (pos, r) {
    r = r || 0.42;
    if (!inside) { if (prevResolve) prevResolve(pos, r); return; }
    var relX = pos.x - ORIGIN.x, relZ = pos.z - ORIGIN.z;
    // counter block
    var blocks = [{ x: 0, z: 1.6, hw: 2.7, hd: 0.55 },
                  { x: -ROOM.w / 2 + 0.45, z: 0, hw: 0.5, hd: 4.2 },
                  { x: ROOM.w / 2 - 0.45, z: 0, hw: 0.5, hd: 4.2 },
                  { x: 0, z: -ROOM.d / 2 + 0.45, hw: ROOM.w / 2, hd: 0.5 }];
    blocks.forEach(function (c) {
      var dx = relX - c.x, dz = relZ - c.z;
      var px = c.hw + r - Math.abs(dx), pz = c.hd + r - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) relX = c.x + (dx >= 0 ? 1 : -1) * (c.hw + r);
        else relZ = c.z + (dz >= 0 ? 1 : -1) * (c.hd + r);
      }
    });
    relX = clamp(relX, -ROOM.w / 2 + r + 0.05, ROOM.w / 2 - r - 0.05);
    relZ = clamp(relZ, -ROOM.d / 2 + r + 0.05, ROOM.d / 2 - r - 0.05);
    pos.x = ORIGIN.x + relX; pos.z = ORIGIN.z + relZ;
  };

  // ------------------------------------------------------------------
  // DOM PANEL — browse / buy / equip (own UI, phone-first, big type)
  // ------------------------------------------------------------------
  var ui = null;
  function el(tag, css, text, parent) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  var BTN = 'display:block;width:100%;margin:6px 0;padding:12px 14px;border:2px solid #ff5fa2;' +
            'border-radius:12px;background:#2a0a2a;color:#fff;font:700 16px system-ui;' +
            'text-align:left;cursor:pointer;';
  function buildUI() {
    if (typeof document === 'undefined' || !document.body) return;
    var wrap = el('div', 'position:fixed;inset:0;display:none;z-index:60;' +
      'background:rgba(20,4,20,.72);align-items:center;justify-content:center;', '', document.body);
    var panel = el('div', 'width:min(560px,94vw);max-height:92vh;overflow:auto;' +
      'background:#1d0a1d;border:3px solid #ff2e88;border-radius:18px;padding:16px;' +
      'color:#fff;font-family:system-ui;', '', wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
    ui = { wrap: wrap, panel: panel, open: false };
  }
  function openPanel(gunId) {
    if (gunId && def(gunId)) selectedId = gunId;
    if (!ui) buildUI();
    if (!ui) return false;
    ui.open = true;
    ui.wrap.style.display = 'flex';
    refreshPanel();
    return true;
  }
  function closePanel() {
    if (ui) { ui.open = false; ui.wrap.style.display = 'none'; }
  }
  function refreshPanel() {
    if (!ui || !ui.open) return;
    var p = ui.panel;
    p.innerHTML = '';
    var lo = loadout();
    el('div', 'font:900 26px system-ui;color:#ffd23f;', '🔫 SOUL & STEEL', p);
    el('div', 'font:700 17px system-ui;margin:4px 0 10px;',
       'Cash ' + money(G.state.cash || 0) + ' · Primary: ' +
       (lo.primary ? def(lo.primary).label : '—') + ' · Secondary: ' +
       (lo.secondary ? def(lo.secondary).label : '—') + ' · Q swaps', p);
    var close = el('button', BTN + 'text-align:center;background:#ff2e88;', '✕ CLOSE (Esc)', p);
    close.onclick = closePanel;

    el('div', 'font:900 19px system-ui;color:#ffb7d5;margin-top:10px;', 'THE WALL — 11 GUNS', p);
    CATALOG.forEach(function (d) {
      var owned = !!S.owned[d.id];
      var equipped = activeId() === d.id;
      var afford = (G.state.cash || 0) >= d.price ||
                   (d.respectPrice && (G.state.respect || 0) >= d.respectPrice);
      var b = el('button', BTN + (equipped ? 'border-color:#39ff6a;' :
                 (!owned && !afford ? 'opacity:.55;' : '')),
        (equipped ? '▶ ' : '') + d.label + ' · ' + d.slot + ' · ' +
        (owned ? 'OWNED — tap to equip' : money(d.price) +
          (d.respectPrice ? ' / ' + d.respectPrice + ' respect' : '')) +
        '\nDMG ' + d.dmg + (d.pellets > 1 ? '×' + d.pellets : '') +
        ' · ' + (d.auto ? 'AUTO' : 'SEMI') + ' · MAG ' + weaponDef(d.id).magSize +
        ' · ' + AMMO[d.caliber].label.replace(' box', '') +
        ' reserve ' + (S.reserve[d.caliber] || 0), p);
      b.style.whiteSpace = 'pre-line';
      b.onclick = function () { selectedId = d.id; buy(d.id); refreshPanel(); };
    });

    var sel = def(selectedId);
    if (sel && S.owned[sel.id]) {
      el('div', 'font:900 19px system-ui;color:#2ee6c8;margin-top:14px;',
         'CUSTOMISE — ' + sel.label.toUpperCase(), p);
      ATTACHMENTS.forEach(function (a) {
        if (a.kinds.indexOf(sel.kind) < 0) return;
        var st = attState(sel.id)[a.id];
        var b = el('button', BTN,
          a.label + ' — ' + (st && st.owned ? (st.on ? 'ON (tap off)' : 'OFF (tap on)')
                                            : money(a.price)) + ' · ' + a.blurb, p);
        b.onclick = function () { buyAttachment(sel.id, a.id); refreshPanel(); };
      });
      FINISHES.forEach(function (f) {
        var st = finState(sel.id);
        var b = el('button', BTN + (st.current === f.id ? 'border-color:#39ff6a;' : ''),
          '🎨 ' + f.label + ' — ' + (st.owned[f.id] ? (st.current === f.id ? 'WORN' : 'tap to wear')
                                                     : money(f.price)), p);
        b.onclick = function () { buyFinish(sel.id, f.id); refreshPanel(); };
      });
    } else if (sel) {
      el('div', 'font:700 15px system-ui;margin-top:10px;color:#ffb7d5;',
         sel.blurb + ' Buy it to unlock attachments + finishes.', p);
    }

    el('div', 'font:900 19px system-ui;color:#ffd23f;margin-top:14px;', 'AMMO', p);
    Object.keys(AMMO).forEach(function (cal) {
      var box = AMMO[cal];
      var b = el('button', BTN,
        '🧰 ' + box.label + ' ×' + box.rounds + ' — ' + money(box.price) +
        ' · reserve ' + (S.reserve[cal] || 0), p);
      b.onclick = function () { buyAmmo(cal); refreshPanel(); };
    });
  }

  // ------------------------------------------------------------------
  // TICK + KEYS — walk-in door, counter prompt, Q swap
  // ------------------------------------------------------------------
  var promptShown = false;
  function nearestWallGun(pos) {
    var best = null, bd = 2.6;
    CATALOG.forEach(function (d) {
      var rec = wallGuns[d.id];
      if (!rec) return;
      var dd = dist2(pos.x, pos.z, rec.x, rec.z + 1.2);
      if (dd < bd) { bd = dd; best = d; }
    });
    return best;
  }
  function tick(dt, t) {
    dt = Math.min(dt || 0, 0.1);
    teleportCd = Math.max(0, teleportCd - dt);
    syncFromCore();
    var pos = playerPos();
    if (inside) {
      G.inSafeZone = true;                       // no war inside the store
      if (teleportCd <= 0 && dist2(pos.x, pos.z, ORIGIN.x, ORIGIN.z + ROOM.d / 2) < 0.95) {
        exit(); return;
      }
      var nearCounter = dist2(pos.x, pos.z, ORIGIN.x, ORIGIN.z + 0.6) < 2.4;
      var wall = nearestWallGun(pos);
      if (G.setPrompt) {
        if (nearCounter) { G.setPrompt('E — browse Soul & Steel'); promptShown = true; }
        else if (wall) {
          G.setPrompt('E — ' + wall.label + ' ' +
            (S.owned[wall.id] ? '(owned)' : money(wall.price)));
          promptShown = true;
        } else if (promptShown) { G.setPrompt(null); promptShown = false; }
      }
      tick._wall = wall; tick._counter = nearCounter;
    } else if (teleportCd <= 0 && G.started) {
      if (dist2(pos.x, pos.z, DOOR.x - DOOR.side * 0.55, DOOR.z) < 0.95) enter();
    }
  }
  function onKey(e) {
    if (!e || e.repeat) return;
    if (e.code === 'KeyQ') { swapSlot(); return; }
    if (!inside) return;
    if (e.code === 'KeyE') {
      if (ui && ui.open) closePanel();
      else openPanel(tick._wall ? tick._wall.id : selectedId);
    } else if (e.code === 'Escape') closePanel();
    else if (e.code === 'Digit1' && S.loadout.primary) equip(S.loadout.primary);
    else if (e.code === 'Digit2' && S.loadout.secondary) equip(S.loadout.secondary);
  }
  if (typeof window !== 'undefined' && window.addEventListener)
    window.addEventListener('keydown', onKey);

  // ------------------------------------------------------------------
  // BOOT + API
  // ------------------------------------------------------------------
  buildStore();
  buildUI();
  G.tickers.push(tick);
  equip(activeId(), { quiet: true });   // re-assert loadout into gunfx
  persist();

  var api = {
    _installed: true,
    catalog: CATALOG, ammoTypes: AMMO, attachments: ATTACHMENTS, finishes: FINISHES,
    buy: buy, buyAmmo: buyAmmo,
    buyAttachment: buyAttachment, toggleAttachment: toggleAttachment,
    buyFinish: buyFinish, setFinish: setFinish,
    equip: equip, swapSlot: swapSlot, loadout: loadout,
    owned: function (id) { return !!S.owned[id]; },
    weaponDef: weaponDef,
    reserve: function (cal) { return S.reserve[cal] || 0; },
    enter: enter, exit: exit,
    inside: function () { return inside; },
    openPanel: openPanel, closePanel: closePanel,
    validateSockets: validateSockets,
    door: DOOR, origin: ORIGIN,
    serialize: function () { syncFromCore(); return JSON.parse(JSON.stringify(S)); },
    restore: function (data) { var ok = restore(data); if (ok) equip(activeId(), { quiet: true }); return ok; },
    reset: function () {
      S = freshState();
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY); } catch (e) {}
      equip('glock', { quiet: true }); refreshWall(); refreshPanel();
    },
    tick: tick
  };
  G.gunStore = api;
  return api;
}

if (typeof window !== 'undefined') window.initGunStore = initGunStore;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initGunStore: initGunStore };
}
