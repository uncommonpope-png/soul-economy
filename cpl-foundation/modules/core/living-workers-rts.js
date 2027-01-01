// modules/core/living-workers-rts.js — Visible, animated RTS Peons/Workers/Builders!
// Uses ALREADY-SHIPPED rigged GLBs from assets/rigs/ via window.__cplLoadGLB (0 Pages bloat!):
//   - 4 Resource Gatherers (walk to Supply / Scrap pile -> swing tool w/ sparks ->
//     hoist VISIBLE crate overhead -> carry back to Pink Cloud HQ -> deposit real SUP/SCR/Cash!)
//   - 2 Construction Builders (walk to active Scaffold Site -> hammer visibly ->
//     building walls PHYSICALLY RISE 0% -> 100% with sparks & dust bursts!)
//   - 2 Patrol Guards (walk brisk perimeter loops between Pink Cloud, Market & War Row)
// Real AnimationMixer playback when GLBs load + crisp procedural limb swing & carry poses!
// Zero external downloads; runs on single rAF tick via aaa-graphics.js.

export const WORKER_ROSTER = [
  { id: 'w-sup-1', name: 'Caetano', role: 'gatherer', resource: 'sup', glb: 'assets/rigs/co_driver_caetano.glb',                      x: -28, z: -22, color: 0x4b8eff },
  { id: 'w-sup-2', name: 'Fiona',   role: 'gatherer', resource: 'sup', glb: 'assets/rigs/co_driver_fiona.glb',                        x: -32, z: -18, color: 0x4dff9b },
  { id: 'w-scr-1', name: 'Rafa',    role: 'gatherer', resource: 'scr', glb: 'assets/rigs/crowd_driver_man_blue_racing_suit.glb',    x: 22,  z: -28, color: 0xffa833 },
  { id: 'w-scr-2', name: 'Ines',    role: 'gatherer', resource: 'scr', glb: 'assets/rigs/crowd_driver_woman_green_racing_suit.glb', x: 26,  z: -24, color: 0xff8844 },
  { id: 'w-bld-1', name: 'Marta',   role: 'builder',  resource: 'bld', glb: 'assets/rigs/team_director_marta.glb',                    x: -16, z: -32, color: 0xffd666 },
  { id: 'w-bld-2', name: 'Tiao',    role: 'builder',  resource: 'bld', glb: 'assets/rigs/crowd_marshal_man_red_vest.glb',             x: -12, z: -32, color: 0xf4a7c8 },
  { id: 'w-grd-1', name: 'Breno',   role: 'guard',    resource: 'grd', glb: 'assets/rigs/rival_driver_breno.glb',                     x: -24, z: -16, color: 0x62f2d8 },
  { id: 'w-grd-2', name: 'Cody',    role: 'guard',    resource: 'grd', glb: 'assets/rigs/crowd_spectator_man_gray_jacket.glb',        x: 18,  z: -18, color: 0xff5577 },
];

export const NODES = {
  hq:      { x: -24, z: -26, label: 'FOUNDRY DROP-OFF' },
  supply:  { x: -38, z: -20, label: 'SUPPLY DEPOT' },
  scrap:   { x: 28,  z: -32, label: 'SCRAP YARD' },
  build:   { x: -14, z: -34, label: 'FOUNDRY BUILD SITE' },
};

const GUARD_LOOPS = [
  [{ x: -24, z: -16 }, { x: -36, z: -34 }, { x: -12, z: -38 }],
  [{ x: 18,  z: -18 }, { x: 30,  z: -28 }, { x: 12,  z: -36 }],
];

export function createLivingWorkersRTS(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'living-workers-rts-root';
  scene.add(root);

  // Visible Resource Piles & HQ Drop-off marker
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5634, roughness: 0.88, metalness: 0.06 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x565d68, roughness: 0.52, metalness: 0.72 });
  const crateMatSup = new THREE.MeshStandardMaterial({ color: 0xff8ec4, roughness: 0.72, metalness: 0.08 });
  const crateMatScr = new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.55, metalness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28e6b, roughness: 0.82 });

  // Plushie Supply node
  const supGroup = new THREE.Group(); supGroup.position.set(NODES.supply.x, 0, NODES.supply.z);
  for (let i = 0; i < 6; i++) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), i % 2 === 0 ? crateMatSup : woodMat);
    cr.position.set((i % 3 - 1) * 1.0, 0.38 + (i >= 3 ? 0.75 : 0), (i % 2 - 0.5) * 0.9);
    cr.castShadow = true; supGroup.add(cr);
  }
  root.add(supGroup);

  // Scrap Yard node
  const scrGroup = new THREE.Group(); scrGroup.position.set(NODES.scrap.x, 0, NODES.scrap.z);
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 0.55), steelMat);
    beam.position.set((i % 3 - 1) * 0.9, 0.24 + (i >= 3 ? 0.48 : 0), (i % 2 - 0.5) * 0.8);
    beam.rotation.y = i * 0.5;
    beam.castShadow = true; scrGroup.add(beam);
  }
  root.add(scrGroup);

  // Active Construction Site (physically rises 0% -> 100% as builders hammer!)
  const siteGroup = new THREE.Group(); siteGroup.position.set(NODES.build.x, 0, NODES.build.z);
  const siteBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 4.4), new THREE.MeshStandardMaterial({ color: 0x3b3d44, roughness: 0.92 }));
  siteBase.position.y = 0.1; siteGroup.add(siteBase);
  // 4 corner scaffold poles
  for (const [sx, sz] of [[-2.3, -1.9], [2.3, -1.9], [-2.3, 1.9], [2.3, 1.9]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 6), woodMat);
    pole.position.set(sx, 1.9, sz); siteGroup.add(pole);
  }
  // Rising building walls scaled smoothly by buildProgress (0.08 -> 1.0)
  const risingWalls = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.2, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x6b5046, roughness: 0.82, metalness: 0.15 })
  );
  risingWalls.position.y = 0.2;
  risingWalls.scale.y = 0.1;
  risingWalls.castShadow = true;
  siteGroup.add(risingWalls);
  root.add(siteGroup);

  // Sparks/dust burst pool when workers swing hammers
  const sparks = [];
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  function burstSparks(x, y, z, col = 0xffd666) {
    for (let i = 0; i < 4; i++) {
      if (sparks.length > 36) { const old = sparks.shift(); root.remove(old.mesh); }
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(x, y, z);
      root.add(m);
      sparks.push({ mesh: m, vx: (Math.random() - 0.5) * 3.8, vy: 1.8 + Math.random() * 2.4, vz: (Math.random() - 0.5) * 3.8, life: 0.45 });
    }
  }

  let buildProgress = 0.08;
  let completedBuilds = 0;
  let deposits = 0;

  // Build visible worker actors (articulated fallback immediately + real GLB upgrade!)
  const workers = WORKER_ROSTER.map((spec, idx) => {
    const g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);

    const bodyGroup = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.66, 0.30), new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.78 }));
    coat.position.y = 1.08; coat.castShadow = true; bodyGroup.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
    head.position.y = 1.60; head.castShadow = true; bodyGroup.add(head);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.18), new THREE.MeshStandardMaterial({ color: 0x22252e, roughness: 0.88 }));
    legL.position.set(-0.14, 0.38, 0); bodyGroup.add(legL);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.18), new THREE.MeshStandardMaterial({ color: 0x22252e, roughness: 0.88 }));
    legR.position.set(0.14, 0.38, 0); bodyGroup.add(legR);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.14), new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.8 }));
    armL.position.set(-0.34, 1.08, 0); bodyGroup.add(armL);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.14), new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.8 }));
    armR.position.set(0.34, 1.08, 0); bodyGroup.add(armR);

    // Hammer / tool in right hand
    const tool = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), woodMat);
    tool.position.set(0.34, 0.82, 0.25); tool.rotation.x = 0.6;
    tool.visible = spec.role !== 'guard';
    bodyGroup.add(tool);

    // Carried resource crate (only visible during CARRYING state!)
    const carryCrate = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.38, 0.42),
      spec.resource === 'scr' ? crateMatScr : crateMatSup
    );
    carryCrate.position.set(0, 1.98, 0.12);
    carryCrate.visible = false;
    g.add(carryCrate);

    g.add(bodyGroup);
    root.add(g);

    return {
      ...spec,
      group: g, bodyGroup, legL, legR, armL, armR, tool, carryCrate,
      x: spec.x, z: spec.z,
      state: spec.role === 'builder' ? 'TO_BUILD' : spec.role === 'guard' ? 'PATROL' : 'TO_RESOURCE',
      workT: 0, sparkT: 0, phase: idx * 1.1,
      patIdx: 0, patLoop: GUARD_LOOPS[idx % GUARD_LOOPS.length],
      mixer: null, glbLoaded: false,
    };
  });

  async function hydrateGLBs(loadGLB) {
    if (typeof loadGLB !== 'function') return 0;
    let count = 0;
    for (const w of workers) {
      if (w.glbLoaded || !w.glb) continue;
      try {
        const gltf = await loadGLB(w.glb);
        const model = gltf && gltf.scene ? gltf.scene : gltf;
        if (model) {
          w.bodyGroup.visible = false;
          model.position && model.position.set && model.position.set(0, 0, 0);
          w.group.add(model);
          if (THREE.AnimationMixer && gltf.animations && gltf.animations.length) {
            w.mixer = new THREE.AnimationMixer(model);
            const clip = gltf.animations.find(a => /walk|run|move/i.test(a.name)) || gltf.animations[0];
            if (clip) w.mixer.clipAction(clip).play();
          }
          w.glbLoaded = true;
          count++;
        }
      } catch (e) {}
    }
    return count;
  }

  let _hydrated = false;
  let tAccum = 0;

  function moveToward(w, tx, tz, speed, dt) {
    const dx = tx - w.x, dz = tz - w.z;
    const d = Math.hypot(dx, dz);
    if (d <= 1.2) return true;
    const mv = Math.min(d, speed * dt);
    w.x += (dx / d) * mv;
    w.z += (dz / d) * mv;
    w.group.position.set(w.x, 0, w.z);
    w.group.rotation.y = Math.atan2(dx, dz);
    // Visible leg & arm walking swing!
    const swing = Math.sin(tAccum * 8.5 + w.phase) * 0.58;
    w.legL.rotation.x = swing;
    w.legR.rotation.x = -swing;
    if (!w.carryCrate.visible) {
      w.armL.rotation.x = -swing * 0.7;
      w.armR.rotation.x = swing * 0.7;
    } else {
      w.armL.rotation.x = -2.2;
      w.armR.rotation.x = -2.2;
    }
    return false;
  }

  function step(dt) {
    if (dt <= 0) return;
    tAccum += dt;
    if (!_hydrated && typeof window !== 'undefined' && typeof window.__cplLoadGLB === 'function') {
      _hydrated = true;
      hydrateGLBs(window.__cplLoadGLB);
    }

    for (const w of workers) {
      if (w.mixer) w.mixer.update(dt);

      if (w.role === 'gatherer') {
        const resNode = w.resource === 'scr' ? NODES.scrap : NODES.supply;
        if (w.state === 'TO_RESOURCE') {
          w.carryCrate.visible = false;
          if (moveToward(w, resNode.x, resNode.z, 3.6, dt)) { w.state = 'GATHERING'; w.workT = 2.2; w.sparkT = 0; }
        } else if (w.state === 'GATHERING') {
          w.workT -= dt;
          w.sparkT -= dt;
          // Visible overhead tool swing!
          w.armR.rotation.x = -1.6 + Math.sin(tAccum * 12 + w.phase) * 1.1;
          w.tool.rotation.x = 0.6 + Math.sin(tAccum * 12 + w.phase) * 1.0;
          if (w.sparkT <= 0) { w.sparkT = 0.45; burstSparks(w.x, 1.0, w.z, w.resource === 'scr' ? 0xffaa33 : 0xff9ad8); }
          if (w.workT <= 0) { w.state = 'CARRYING'; w.carryCrate.visible = true; }
        } else if (w.state === 'CARRYING') {
          if (moveToward(w, NODES.hq.x, NODES.hq.z, 2.9, dt)) {
            w.carryCrate.visible = false;
            deposits++;
            const eco = typeof window !== 'undefined' ? window.__rtsEconomy : null;
            if (eco && eco.state) {
              if (w.resource === 'scr') eco.addScrap(10);
              else eco.state.supply += 12;
            }
            const wal = typeof window !== 'undefined' ? window.__cplWallet : null;
            if (wal && wal.add) wal.add(8, 'worker-haul');
            burstSparks(w.x, 1.4, w.z, 0x4dff9b);
            w.state = 'TO_RESOURCE';
          }
        }
      } else if (w.role === 'builder') {
        if (w.state === 'TO_BUILD') {
          if (moveToward(w, NODES.build.x + (w.id === 'w-bld-1' ? -2.2 : 2.2), NODES.build.z - 2.0, 3.4, dt)) {
            w.state = 'BUILDING'; w.sparkT = 0;
          }
        } else if (w.state === 'BUILDING') {
          w.group.rotation.y = Math.atan2(NODES.build.x - w.x, NODES.build.z - w.z);
          w.armR.rotation.x = -1.7 + Math.sin(tAccum * 13 + w.phase) * 1.2;
          w.sparkT -= dt;
          if (w.sparkT <= 0) { w.sparkT = 0.42; burstSparks(NODES.build.x + (Math.random() - 0.5) * 2.4, 0.8 + buildProgress * 2.2, NODES.build.z - 1.5, 0xffd666); }
          buildProgress += dt * 0.045;
          if (buildProgress >= 1.0) {
            buildProgress = 0.08;
            completedBuilds++;
            const eco = typeof window !== 'undefined' ? window.__rtsEconomy : null;
            if (eco && eco.state) eco.state.popCap += 2;
          }
          risingWalls.scale.y = Math.max(0.08, buildProgress);
          risingWalls.position.y = 0.2 + (3.2 * risingWalls.scale.y) / 2;
        }
      } else if (w.role === 'guard') {
        const tgt = w.patLoop[w.patIdx];
        if (moveToward(w, tgt.x, tgt.z, 3.2, dt)) {
          w.patIdx = (w.patIdx + 1) % w.patLoop.length;
        }
      }
    }

    // Step sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { root.remove(s.mesh); sparks.splice(i, 1); continue; }
      s.vy -= 11 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
    }
  }

  return {
    workers,
    hydrateGLBs,
    step,
    stats: () => ({
      workers: workers.length,
      hydratedGLBs: workers.filter(w => w.glbLoaded).length,
      deposits,
      buildProgress: +buildProgress.toFixed(2),
      completedBuilds,
    }),
  };
}
