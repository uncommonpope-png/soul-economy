// modules/cars-foundation.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building cars into CPL foundation. Exact
// cars/drive-system.js + cars/garage.js + cars/traffic.js ship byte-for-byte
// in modules/cars/ (cmp-verified, own test suites pass). This adapter builds
// the G contract from the foundation (THREE/scene/camera/player mesh),
// spawns the street fleet on exact CPL roads (spacing 14) clear of the Pink
// footprint x[-30,30] z[-37,19], runs the exact tickers (paused inside the
// blueprint void city), and puts fleet + garage in the exact blueprint phone.
// Traffic CPL-road adapter (surgeon tick 2026-12-30 03:53): the exact
// traffic module keeps its blueprint 20m spine contract (lanes x=+-2.6/+-6,
// z[-72,28]) UNCHANGED in local coords; this adapter runs it in its own G
// whose scene is an offset group at x=+56 (East Boulevard, asphalt
// x[46,66] z[-72,28], clear of Pink x[-30,30]) and transforms playerPos +
// colliders into local coords, so faction traffic drives, stops for the
// player, honks and barks on a real foundation road. 35 CC0 GLB cars lazy.
export function installCarsFoundation(THREE, scene, camera, player) {
  const geoCache = new Map(), matCache = new Map();
  const mat = (color, o = {}) => {
    const k = color + '|' + (o.rough ?? .6) + '|' + (o.metal ?? 0) + '|' + (o.emissive ?? 0);
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({
      color, roughness: o.rough ?? .6, metalness: o.metal ?? 0,
      emissive: o.emissive ?? 0x000000 }));
    return matCache.get(k);
  };
  const G = {
    THREE, scene, camera,
    state: { cash: 222, respect: 0 }, // fallback; bindProperty -> unified wallet
    player: { group: player, yaw: 0 },
    tickers: [], colliders: [], toasts: [], input: { mx: 0, mz: 0, sprint: false },
    worldBounds: { minX: -290, maxX: 290, minZ: -290, maxZ: 290 },
    started: true,
  };
  G.playerPos = () => player.position;
  G.toast = m => { G.toasts.push(m); if (window.__toast) window.__toast(m); };
  if (window.__cplWallet) window.__cplWallet.bindProperty(G.state, 'cash', 'cars');
  G.addCash = n => { if (window.__cplWallet) window.__cplWallet.add(n, 'cars'); else G.state.cash = Math.max(0, Math.round(G.state.cash + n)); };
  G.box = (parent, x, y, z, w, h, d, color, o = {}) => {
    const k = 'b' + w + ',' + h + ',' + d;
    if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
    const m = new THREE.Mesh(geoCache.get(k), mat(color, o));
    m.position.set(x, y, z); if (o.shadow) m.castShadow = true;
    parent.add(m); return m;
  };
  G.cyl = (parent, x, y, z, rt, rb, h, color, o = {}) => {
    const k = 'c' + rt + ',' + rb + ',' + h + ',' + (o.seg || 12);
    if (!geoCache.has(k)) geoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, o.seg || 12));
    const m = new THREE.Mesh(geoCache.get(k), mat(color, o));
    m.position.set(x, y, z);
    if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    parent.add(m); return m;
  };

  let drive = null, garage = null, traffic = null, page = null, msg = 'Loading exact cars…';
  const TRAFFIC_X = 56; // East Boulevard centre; lanes land x=50/53.4/58.6/62
  const api = { G, trafficX: TRAFFIC_X,
    get drive() { return drive; }, get garage() { return garage; },
    get traffic() { return traffic; },
    audit: () => drive ? { cars: drive.cars.length,
      fleet: drive.serialize(), driving: drive.driving(),
      garageCars: garage ? garage.catalog.length : 0,
      owned: garage ? garage.ownedCars().length : 0, cash: G.state.cash,
      deliveries: Object.values(deliveries),
      deliveredSpawned: spawnedUids.size,
      trafficActive: traffic ? traffic.activeCount() : 0,
      trafficWorld: traffic ? traffic.cars().map(c =>
        ({ faction: c.faction, x: c.x + TRAFFIC_X, z: c.z,
           speed: +c.speed.toFixed(1) })) : [] }
      : { loaded: false } };
  window.__cars = api;

  // fleet on exact CPL roads, clear of Pink footprint (seam law)
  const FLEET = [
    { kind: 'coupe',  x: 14,  z: 28,  yaw: -Math.PI / 2, color: 0xff2e88 },
    { kind: 'sedan',  x: -14, z: 28,  yaw: Math.PI / 2 },
    { kind: 'pickup', x: 42,  z: 14,  yaw: 0, color: 0x2ee6c8 },
    { kind: 'cop',    x: 42,  z: -28, yaw: Math.PI },
    { kind: 'suv',    x: -42, z: 0,   yaw: 0, color: 0xffd23f },
  ];

  // ---- bought-car delivery (Dec 31 audit fix): a garage buy used to be
  // an ownership record only — no car ever spawned. World-life cars listen
  // for NO car event (checked read-only), so delivery spawns a real
  // drivable car through drive-system spawnCar at the Market Row lot
  // (z=40, in front of Market Row z=49), persists a delivery record, and
  // respawns owned cars there on every load. cpl:car-bought +
  // cpl:car-delivered are dispatched for any listener (world-life etc).
  const DELIVERY_KEY = 'cpl-car-deliveries-v1';
  let deliveries = {};
  try { deliveries = JSON.parse(localStorage.getItem(DELIVERY_KEY) || '{}') || {}; } catch (e) {}
  const spawnedUids = new Set();
  const MODEL_DRIVE = { // garage model -> drive-system kind + paint
    pebble:   { kind: 'coupe',  color: 0xf2f0ea }, sedan:  { kind: 'sedan', color: 0xff5fa2 },
    pickup:   { kind: 'pickup', color: 0x14c8c0 }, lowrider:{ kind: 'coupe', color: 0x5b2a6e },
    muscle:   { kind: 'coupe',  color: 0xb01020 }, crown:  { kind: 'suv',   color: 0x14161f },
    neon:     { kind: 'coupe',  color: 0xff2e88 }, godhand:{ kind: 'coupe', color: 0xd8a820 },
  };
  const lotSpot = i => ({ x: -28 + (i % 8) * 8, z: 40, yaw: Math.PI / 2 });
  function deliverCar(record) {
    if (!record || !record.uid) return null;
    const model = garage ? garage.catalog.find(m => m.id === record.modelId) : null;
    const label = model ? model.label : record.modelId;
    let rec = deliveries[record.uid];
    if (!rec) {
      const spot = lotSpot(Object.keys(deliveries).length);
      rec = deliveries[record.uid] = { uid: record.uid, modelId: record.modelId,
        label, x: spot.x, z: spot.z, yaw: spot.yaw, drivable: true,
        lot: 'Market Row lot', deliveredAt: Date.now() };
      try { localStorage.setItem(DELIVERY_KEY, JSON.stringify(deliveries)); } catch (e) {}
    }
    if (drive && !spawnedUids.has(record.uid)) {
      const spec = MODEL_DRIVE[record.modelId] || { kind: 'sedan', color: 0xff5fa2 };
      const car = drive.spawnCar({ kind: spec.kind, label: label + ' (yours)',
        x: rec.x, z: rec.z, yaw: rec.yaw, color: spec.color });
      car.ownedUid = record.uid; car.modelId = record.modelId; car.drivable = true;
      spawnedUids.add(record.uid);
      rec.spawned = true;
    }
    try { dispatchEvent(new CustomEvent('cpl:car-delivered', { detail: { ...rec } })); } catch (e) {}
    return rec;
  }
  api.deliverCar = deliverCar;
  api.deliveries = () => Object.values(deliveries).map(d => ({ ...d }));

  function render() {
    if (!page) return;
    if (!drive) { page.innerHTML = '<div class="pce-ph-sec">🚗 CARS</div>' +
      '<div style="font:700 14px system-ui;color:#ffd7ea">' + msg + '</div>'; return; }
    const p = player.position;
    page.innerHTML =
    '<div class="pce-ph-sec">🚗 CARS — EXACT DRIVE + GARAGE</div>' +
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">💵 wallet $' + G.state.cash + ' (one money) · ' +
    ' · walk to a car, tap DRIVE pill or press E · WASD drive, E get out</div>' +
    drive.cars.map(c => '<div style="font:900 14px system-ui;color:#fff;margin:6px 0">' +
      c.label + ' · ' + Math.round(Math.hypot(c.x - p.x, c.z - p.z)) + 'm away · health ' +
      Math.round(c.health) + '</div>').join('') +
    '<div class="pce-ph-sec" style="margin-top:12px">🏁 GARAGE — BUY</div>' +
    garage.catalog.map(m => '<button data-buy="' + m.id + '" style="display:block;width:100%;' +
      'min-height:52px;margin:6px 0;border-radius:12px;border:2px solid #ff2e9a;' +
      'background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;' +
      'text-align:left;padding:8px 12px">' + m.label + ' · $' + m.price +
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">speed ' + m.speed +
      ' · handling ' + m.handling + ' · armor ' + m.armor + '</span></button>').join('') +
    '<div style="font:700 13px system-ui;color:#ffd7ea;margin-top:10px">Owned (delivered + drivable): ' +
    (garage.ownedCars().map(c => { const d = deliveries[c.uid];
        return c.modelId + (d ? ' @ Market Row lot (' + d.x + ',' + d.z + ')' : ' (delivery pending)'); })
      .join(', ') || 'none yet — buy one, it spawns at the Market Row lot') +
    ' · 🚦 traffic LIVE on East Boulevard (x=56, east of Pink): ' +
    (traffic ? traffic.activeCount() : 0) + ' faction/civilian cars driving, they stop + honk + bark · 35 CC0 GLB cars lazy</div>' +
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">' + msg + '</div>';
    page.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
      const car = garage.buy(b.dataset.buy);
      if (car) {
        const model = garage.catalog.find(m => m.id === car.modelId);
        try { dispatchEvent(new CustomEvent('cpl:car-bought', { detail: {
          uid: car.uid, modelId: car.modelId, label: model ? model.label : car.modelId,
          price: model ? model.price : null } })); } catch (e) {}
        const rec = deliverCar(car);
        msg = '🚗 Bought ' + (model ? model.label : car.modelId) +
          ' — delivered to Market Row lot (' + rec.x + ',' + rec.z +
          '), walk up + DRIVE/E to drive it. Cash $' + G.state.cash;
        if (window.__toast) window.__toast(msg);
      } else {
        msg = 'Cannot buy — cash $' + G.state.cash + ' (earn: kills, loot, Market)';
      }
      render();
    });
  }

  const load = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = new URL(src, import.meta.url).href;
    s.onload = res; s.onerror = () => rej(new Error(src + ' failed'));
    document.head.appendChild(s);
  });
  (async () => {
    try {
      await load('./cars/drive-system.js');
      await load('./cars/garage.js');
      await load('./cars/traffic.js'); // exact, spawned via adapter below
      drive = window.initDriveSystem(G);
      garage = window.initGarage(G, { door: { x: 42, z: 28, r: 5 } });
      FLEET.forEach(spec => drive.spawnCar(spec));
      // respawn every owned/bought car at its Market Row lot spot
      garage.ownedCars().forEach(c => deliverCar(c));
      // --- East Boulevard + exact traffic (adapter, header) ---
      const blvd = new THREE.Group(); blvd.position.x = TRAFFIC_X; scene.add(blvd);
      const flat = (w, d, x, z, color, y = .03) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
          new THREE.MeshStandardMaterial({ color, roughness: .95 }));
        m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); blvd.add(m); return m;
      };
      flat(20, 100, 0, -22, 0x1c1c26);                    // asphalt z[-72,28]
      flat(.28, 100, 0, -22, 0xffd23f, .045);            // centre line
      flat(.18, 100, -5, -22, 0xf2f2f2, .045);           // dividers (exact +-5)
      flat(.18, 100, 5, -22, 0xf2f2f2, .045);
      flat(.22, 100, -9.68, -22, 0xff2e9a, .045);        // edges (exact +-9.68)
      flat(.22, 100, 9.68, -22, 0xff2e9a, .045);
      const TG = { THREE, scene: blvd, camera, state: G.state,
        player: { group: player, yaw: 0 }, tickers: [], colliders: [],
        shootables: [], box: G.box, cyl: G.cyl, toast: G.toast };
      TG.playerPos = () => ({ x: player.position.x - TRAFFIC_X,
                              y: player.position.y, z: player.position.z });
      traffic = window.initTraffic(TG, { maxActive: 10,
        onBark: (car, text) => {
          const d = Math.hypot(car.x + TRAFFIC_X - player.position.x,
                               car.z - player.position.z);
          if (d < 30 && window.__toast) window.__toast('🚗 ' + text);
        } });
      api.trafficG = TG;
      msg = 'Fleet on CPL roads + traffic live on East Boulevard (x=56).';
      // exact tickers, paused in blueprint void city; colliders refreshed
      // from foundation placed pieces each frame (hw/hd exact CPL math)
      const _carsStep = (dt) => {
        const _dt = Math.min(dt, .05);
        if (window.__bp && window.__bp.active) return;
        G.colliders = (window.__colliders || []).map(b =>
          ({ x: b.x, z: b.z, hw: (b.w || 4) / 2, hd: (b.d || 4) / 2 }));
        for (const t of G.tickers) { try { t(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('cars', e); else console.warn('cars tick', e); } }
        if (api.trafficG) { // traffic colliders in boulevard-local coords
          api.trafficG.colliders = G.colliders.map(b =>
            ({ x: b.x - TRAFFIC_X, z: b.z, hw: b.hw, hd: b.hd }));
          for (const t of api.trafficG.tickers)
            { try { t(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('traffic', e); else console.warn('traffic tick', e); } }
        }
      };
      if (window.__cplRegisterTick) {
        window.__cplRegisterTick('cars-foundation', _carsStep);
      } else {
        let last = performance.now();
        (function loop(now) { requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; _carsStep(dt); })(performance.now());
      }
    } catch (e) { msg = 'Cars failed: ' + e.message; }
    render();
  })();

  let tries = 0;
  const attach = () => {
    const phone = document.getElementById('pce-phone');
    if (!phone) { if (++tries < 40) setTimeout(attach, 500); return; }
    if (phone.querySelector('[data-app="cars"]')) return;
    const btn = document.createElement('button'); btn.className = 'pce-app'; btn.dataset.app = 'cars';
    btn.innerHTML = '<i style="background:linear-gradient(145deg,#2ee6c8,#ff2e9a)">🚗</i>Cars';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page = document.createElement('div'); page.className = 'pce-ph-page'; page.dataset.page = 'cars';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
