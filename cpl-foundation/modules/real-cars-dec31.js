// modules/real-cars-dec31.js — Pope Dec 31: "real cars, interior view,
// drive + shoot pretty good, cars horrible". Audit: NO car GLBs existed
// in repo (guns/heroes/rigs only); fleet was procedural boxes in
// drive-system buildMesh. This slice loads real CC0 Kenney Car Kit GLBs
// (assets/cars/*.glb, ~190KB each, named wheels) and swaps them onto the
// exact drive-system cars (physics untouched), adds interior camera
// (C cycles chase -> hood -> interior dash/steering/seats/mirror),
// damage smoke/fire/dent/darken, cop lightbar flash. Drive-by kept:
// X / FIRE shoots camera-forward via playable playerShoot (unchanged);
// interior/hood camera aims it. Zoom untouched, engine tick, no rAF.
const MODELS = {
  sedan:  'spoiler-sport-sedan.glb',
  coupe:  'sport-hatchback.glb',
  suv:    'luxury-suv.glb',
  pickup: 'flatbed-hauler.glb',
  cop:    'spoiler-sport-sedan.glb',
};
export function installRealCars(THREE, scene, camera, player) {
  const api = { mode: 'chase', swapped: 0, loaded: [], audit: () => ({
    mode: api.mode, swapped: api.swapped, loaded: api.loaded.slice(),
    cars: (window.__carsApp?.drive?.cars || []).map(c => ({
      kind: c.kind, health: Math.round(c.health), real: !!c._realCar })) }) };
  window.__realCars = api;
  const templates = {};
  let loaderP = null;
  const getLoader = () => loaderP ||= import('three/addons/loaders/GLTFLoader.js')
    .then(m => new m.GLTFLoader());
  async function loadModel(file) {
    if (templates[file]) return templates[file];
    const url = new URL('../assets/cars/' + file, import.meta.url).href;
    const gltf = window.__cplLoadGLB ? await window.__cplLoadGLB(url)
      : await (await getLoader()).loadAsync(url);
    templates[file] = gltf.scene; api.loaded.push(file);
    return gltf.scene;
  }
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? .55, metalness: o.metal ?? .1,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
  function box(parent, x, y, z, w, h, d, color, o) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  // interior kit attached to car group (front = -Z): dash, wheel, seats
  function buildInterior(car) {
    const t = car.tuning, g = new THREE.Group(); g.name = 'interior-kit';
    const W = t.width;
    box(g, 0, .92, -t.length * .30, W * .92, .30, .55, 0x1a1420, { rough: .8 }); // dash
    box(g, 0, 1.09, -t.length * .30, W * .92, .05, .5, 0x2a2033, { rough: .6 }); // dash top
    box(g, 0, .78, -t.length * .08, .34, .5, .9, 0x241a2e, { rough: .8 });      // console
    box(g, 0, 1.02, -t.length * .335, .52, .3, .04, 0x0b2a33,
        { emissive: 0x0e5a6e, ei: .9 });                                        // screen
    const wheel = new THREE.Group();
    wheel.position.set(-W * .26, .98, -t.length * .20); wheel.rotation.x = -.42;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.21, .028, 10, 28),
      mat(0x14101c, { rough: .5 }));
    wheel.add(rim);
    box(wheel, 0, 0, 0, .4, .045, .03, 0x2a2033);
    box(wheel, 0, -.1, 0, .045, .22, .03, 0x2a2033);
    box(wheel, 0, 0, .01, .13, .13, .05, 0xff2e88, { emissive: 0x881144 });     // 222 hub
    g.add(wheel);
    // gauges behind wheel: two dials + speed needle
    const dial = (x) => { const d = new THREE.Mesh(
      new THREE.CylinderGeometry(.085, .085, .02, 20),
      mat(0xf2f0ea, { emissive: 0x555044 })); d.rotation.x = Math.PI / 2 - .42;
      d.position.set(x, 1.0, -t.length * .27); g.add(d); return d; };
    dial(-W * .26 - .13); dial(-W * .26 + .13);
    const needle = box(g, -W * .26 - .13, 1.03, -t.length * .285, .012, .07, .01, 0xff2e2e,
      { emissive: 0xaa0000 });
    needle.geometry.translate(0, .03, 0);
    for (const sx of [-W * .26, W * .26]) {                                      // seats
      box(g, sx, .55, t.length * .06, .58, .16, .58, 0x3a1440, { rough: .9 });
      const back = box(g, sx, .95, t.length * .20, .58, .85, .16, 0x471a52, { rough: .9 });
      back.rotation.x = .16;
      box(g, sx, 1.48, t.length * .26, .3, .22, .12, 0x3a1440, { rough: .9 });  // headrest
    }
    box(g, 0, 1.52, -t.length * .34, .62, .17, .04, 0x9fd8e8,
        { rough: .1, metal: .8 });                                               // mirror
    box(g, 0, .62, -t.length * .52, W * .9, .34, .5, car.color,
        { rough: .3, metal: .4 });                                               // hood (interior view)
    g.visible = false;
    car.group.add(g);
    return { group: g, wheel, needle };
  }
  function swapCar(car, template) {
    if (!car.group || car._realCar) return;
    const t = car.tuning;
    const model = template.clone(true);
    const bb = new THREE.Box3().setFromObject(model);
    const size = bb.getSize(new THREE.Vector3());
    const s = t.length / Math.max(size.z, .001);
    model.scale.setScalar(s);
    model.rotation.y = Math.PI; // GLB front +Z -> game front -Z
    model.position.y = -bb.min.y * s;
    const wheels = [];
    model.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.material = o.material.clone();
        if (car.kind !== 'cop') // paint tint, texture detail kept
          o.material.color.lerp(new THREE.Color(car.color), .38);
      }
      if (/^wheel-/.test(o.name)) wheels.push(o);
    });
    // clear procedural boxes, keep group transform/physics
    [...car.group.children].forEach(c => car.group.remove(c));
    car.group.add(model);
    car._realCar = { model, wheels, body: model.getObjectByName('body'),
      lastHealth: car.health, smokeAt: 0 };
    car._interior = buildInterior(car);
    if (car.kind === 'cop') {
      const bar = new THREE.Group(); bar.position.set(0, 1.62, 0);
      const red = box(bar, -.34, 0, 0, .55, .15, .34, 0xff2e2e, { emissive: 0xff0000, ei: 1.6 });
      const blue = box(bar, .34, 0, 0, .55, .15, .34, 0x2e6bff, { emissive: 0x0044ff, ei: 1.6 });
      car.group.add(bar); car._realCar.lightbar = { red, blue };
    }
    api.swapped++;
  }
  // damage FX: smoke puffs (sprite-free points), fire glow, dent/darken
  const puffs = [];
  function puff(car, color, n, up) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) {
      pos.set([car.x + (Math.random() - .5) * .8, .9, car.z + (Math.random() - .5) * .8], i * 3);
      vel.push([(Math.random() - .5) * .6, up * (0.7 + Math.random() * .6),
                (Math.random() - .5) * .6]);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color, size: .34, transparent: true, opacity: .55, depthWrite: false }));
    scene.add(pts); puffs.push({ pts, vel, life: 0 });
  }
  let camBtn = null;
  function ensureCamBtn(driving) {
    if (!camBtn) {
      camBtn = document.createElement('button');
      camBtn.textContent = '📷 CAM (C)';
      camBtn.style.cssText = 'position:fixed;right:14px;bottom:196px;z-index:60;' +
        'min-height:56px;padding:10px 16px;border-radius:14px;border:2px solid #ff2e9a;' +
        'background:rgba(20,8,28,.85);color:#fff;font:900 15px system-ui;cursor:pointer';
      camBtn.onclick = () => cycleMode();
      document.body.appendChild(camBtn);
    }
    camBtn.style.display = driving ? 'block' : 'none';
    camBtn.textContent = '📷 ' + api.mode.toUpperCase() + ' (C)';
  }
  function cycleMode() {
    api.mode = api.mode === 'chase' ? 'hood' : api.mode === 'hood' ? 'interior' : 'chase';
    if (window.__toast) window.__toast('📷 Camera: ' + api.mode +
      (api.mode === 'interior' ? ' — dash + steering, X/FIRE drive-by' : ''));
  }
  api.cycleMode = cycleMode;
  addEventListener('keydown', e => {
    if (e.code === 'KeyC' && !e.repeat && window.__carsApp?.drive?.driving()) cycleMode();
  });
  const fwd = yaw => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
  const rgt = yaw => ({ x: Math.cos(yaw), z: -Math.sin(yaw) });
  let loadTried = false;
  function step(dt, tNow) {
    if (typeof tNow !== 'number') tNow = performance.now() / 1000;
    const drive = window.__carsApp?.drive;
    if (!drive) return;
    if (!loadTried) {
      loadTried = true;
      [...new Set(Object.values(MODELS))].forEach(f =>
        loadModel(f).catch(e => console.warn('real-cars', f, e?.message)));
    }
    for (const car of drive.cars) {
      const tpl = templates[MODELS[car.kind] || MODELS.sedan];
      if (tpl && !car._realCar) { try { swapCar(car, tpl); } catch (e) { console.warn('real-cars swap', e); } }
      const rc = car._realCar; if (!rc) continue;
      // wheels spin + front steer (GLB wheel nodes)
      for (const w of rc.wheels) {
        w.rotation.x = car.wheelSpin;
        if (w.name.includes('front')) w.rotation.y = car.steerAngle;
      }
      if (rc.lightbar) {
        const ph = Math.floor(tNow * 4) % 2;
        rc.lightbar.red.material.emissiveIntensity = ph ? 2.2 : .25;
        rc.lightbar.blue.material.emissiveIntensity = ph ? .25 : 2.2;
      }
      // damage: dent + darken + smoke/fire by health
      const hr = Math.max(0, car.health / car.maxHealth);
      if (rc.body) {
        rc.body.scale.y = 1 - (1 - hr) * .16;
        rc.body.rotation.z = (1 - hr) * .03;
      }
      if (car.health < rc.lastHealth - 4) puff(car, 0xffd23f, 10, 1.6); // sparks
      rc.lastHealth = car.health;
      if (hr < .55 && tNow > rc.smokeAt) {
        rc.smokeAt = tNow + (hr < .25 ? .08 : .22);
        puff(car, hr < .25 ? 0xff6a1a : 0x555560, hr < .25 ? 7 : 5, hr < .25 ? 2.4 : 1.5);
      }
      const isActive = drive.activeCar === car;
      if (car._interior) {
        car._interior.group.visible = isActive && api.mode === 'interior';
        if (rc.body) rc.body.visible = !(isActive && api.mode === 'interior');
        car._interior.wheel.rotation.z = -car.steerAngle * 2.4;
        car._interior.needle.rotation.z =
          .9 - Math.min(1, Math.abs(car.fwdSpeed) / car.tuning.maxSpeed) * 1.8;
      }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.life += dt;
      const a = p.pts.geometry.attributes.position;
      for (let j = 0; j < p.vel.length; j++) {
        a.array[j * 3] += p.vel[j][0] * dt;
        a.array[j * 3 + 1] += p.vel[j][1] * dt;
        a.array[j * 3 + 2] += p.vel[j][2] * dt;
      }
      a.needsUpdate = true;
      p.pts.material.opacity = Math.max(0, .55 - p.life * .5);
      if (p.life > 1.1) { scene.remove(p.pts); p.pts.geometry.dispose(); puffs.splice(i, 1); }
    }
    // camera override AFTER drive chase tick (registered later)
    const car = drive.activeCar;
    ensureCamBtn(!!car);
    if (!car || api.mode === 'chase') return;
    const f = fwd(car.yaw), r = rgt(car.yaw), t = car.tuning;
    if (api.mode === 'hood') {
      camera.position.set(car.x + f.x * t.length * .34, 1.18, car.z + f.z * t.length * .34);
      camera.lookAt(car.x + f.x * 30, 1.0, car.z + f.z * 30);
    } else { // interior: driver seat, dash + wheel in frame
      const seatX = car.x - r.x * t.width * .26 + f.x * -t.length * .02;
      const seatZ = car.z - r.z * t.width * .26 + f.z * -t.length * .02;
      camera.position.set(seatX, 1.32, seatZ);
      const lookX = seatX + f.x * 24 + r.x * car.steerAngle * 6;
      const lookZ = seatZ + f.z * 24 + r.z * car.steerAngle * 6;
      camera.lookAt(lookX, 1.08, lookZ);
    }
    if (Math.abs(camera.fov - 68) > .1) { camera.fov = 68; camera.updateProjectionMatrix(); }
  }
  if (window.__cplRegisterTick) window.__cplRegisterTick('real-cars', step);
  else { let last = performance.now();
    (function loop(now) { requestAnimationFrame(loop);
      step(Math.min(.05, (now - last) / 1000), now / 1000); last = now; })(performance.now()); }
  return api;
}
