// Pink Cloud V2 — Hybrid Warcraft/AoE + GTA RTS Engine
// Act VIII (Phases 71-80): Tab overhead toggle, B ghost build placement, living gather-carry-drop-build workers, turf %.

const BUILD_TYPES = [
  { id: 'stall',    name: 'MARKET STALL', costCash: 80,  costMat: 20, w: 3.2, h: 2.6, d: 2.2, col: 0xff8fc7, turf: 12 },
  { id: 'depot',    name: 'SUPPLY DEPOT', costCash: 120, costMat: 40, w: 4.4, h: 3.0, d: 3.4, col: 0xffc94d, turf: 18 },
  { id: 'barracks', name: 'CREW BARRACKS',costCash: 200, costMat: 60, w: 5.2, h: 3.6, d: 4.2, col: 0x19e6ff, turf: 25 },
  { id: 'tower',    name: 'WATCHTOWER',   costCash: 150, costMat: 45, w: 2.4, h: 6.2, d: 2.4, col: 0xb79aff, turf: 20 },
];

export function createRTS(THREE, scene, world, loadRig, ASSETS, state, addReceipt, saveState, toast) {
  let active = false;          // Tab toggles street <-> overhead RTS camera
  let buildMode = false;       // B toggles ghost building placement
  let buildIdx = 0;
  let rtsTarget = new THREE.Vector3(0, 0, 12);
  let rtsZoom = 34;

  const buildings = [];
  const workers = [];
  const raiders = [];
  const rallyPos = new THREE.Vector3(-16, 0, 12);

  // Resource crate pile on Civic Plaza
  const pilePos = new THREE.Vector3(-22, 0, 5);
  const depotPos = new THREE.Vector3(-13, 0, 12);
  const pileG = new THREE.Group(); pileG.position.copy(pilePos);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb5864c, roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), crateMat);
    c.position.set((i % 3) * 0.7 - 0.7, Math.floor(i / 3) * 0.56 + 0.28, (i % 2) * 0.4 - 0.2);
    c.castShadow = c.receiveShadow = true; pileG.add(c);
  }
  world.add(pileG);

  // Ghost building preview mesh
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x2bff88, transparent: true, opacity: 0.45, wireframe: false });
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.2), ghostMat);
  ghost.visible = false;
  scene.add(ghost);

  // Spawn Rival Base HQ tower on north strip (z = -58) — shooting/taking it flips turf!
  const rivalHQ = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 5.2, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x3b1220, emissive: 0xff2244, emissiveIntensity: 0.28, roughness: 0.6 })
  );
  rivalHQ.position.set(0, 2.6, -60); rivalHQ.castShadow = rivalHQ.receiveShadow = true;
  world.add(rivalHQ);
  const rivalBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
  rivalBeacon.position.set(0, 6.2, -60); world.add(rivalBeacon);

  // Spawn 2 rival faction scouts at the north cross-street who probe toward player turf
  let raidTimer = 14;
  ['rival_team_owner_augusto', 'crowd_marshal_man_red_vest'].forEach((id, i) => {
    loadRig(`rigs/${id}.glb`, 1.78).then((rr) => {
      rr.holder.position.set(i === 0 ? -4 : 4, 0, -52 - i * 4);
      const rring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.18, 24), new THREE.MeshBasicMaterial({ color: 0xff3355, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }));
      rring.rotation.x = -Math.PI / 2; rring.position.y = 0.04; rr.holder.add(rring);
      world.add(rr.holder);
      if (rr.act.andar) rr.act.andar.play();
      raiders.push({ id, mesh: rr.holder, mixer: rr.mixer, hp: 90, dir: 1, zMin: -58, zMax: -22, speed: 1.8 });
    }).catch(() => {});
  });
  ['crowd_worker_man_light_blue_shirt', 'crowd_mechanic_woman_orange_overalls', 'crowd_marshal_man_orange_vest'].forEach((id, i) => {
    loadRig(`rigs/${id}.glb`, 1.74).then((r) => {
      const start = new THREE.Vector3(-16 + i * 2.2, 0, 10 + i * 1.4);
      r.holder.position.copy(start);
      // Bright pulsing RTS selection ring (readable even at high Tab zoom-out!)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.38, 24),
        new THREE.MeshBasicMaterial({ color: 0x2bff88, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; r.holder.add(ring);
      // Carried material box (shown while hauling back to depot!)
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), crateMat);
      box.position.set(0, 1.15, 0.42); box.visible = false; r.holder.add(box);

      world.add(r.holder);
      workers.push({
        id,
        mesh: r.holder,
        mixer: r.mixer,
        act: r.act,
        carryBox: box,
        job: 'gather',       // 'gather' | 'return' | 'build' | 'move'
        timer: 0,
        target: pilePos.clone(),
        buildRef: null,
        speed: 2.3 + i * 0.2,
      });
      if (r.act.andar) r.act.andar.play();
    }).catch(() => {});
  });

  function setBuildSpec(i) {
    buildIdx = (i + BUILD_TYPES.length) % BUILD_TYPES.length;
    const bt = BUILD_TYPES[buildIdx];
    ghost.geometry.dispose();
    ghost.geometry = new THREE.BoxGeometry(bt.w, bt.h, bt.d);
    ghostMat.color.setHex(bt.col);
    toast(`BUILD: ${bt.name} ($${bt.costCash} / ${bt.costMat} MAT)`);
  }

  function placeBuilding(pos) {
    const bt = BUILD_TYPES[buildIdx];
    if (state.cash < bt.costCash || state.mat < bt.costMat) {
      toast(`Need $${bt.costCash} & ${bt.costMat} MAT`);
      return false;
    }
    addReceipt(state, -bt.costCash, `build:${bt.id}`);
    state.mat = Math.max(0, state.mat - bt.costMat);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bt.w, bt.h, bt.d),
      new THREE.MeshStandardMaterial({ color: bt.col, roughness: 0.55, metalness: 0.25 })
    );
    mesh.position.set(pos.x, bt.h * 0.1, pos.z);
    mesh.scale.y = 0.2;
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    const b = { id: bt.id, name: bt.name, mesh, targetH: bt.h, progress: 0.2, turf: bt.turf, x: pos.x, z: pos.z };
    buildings.push(b);
    // Assign first available worker to construct it!
    if (workers.length > 0) {
      const w = workers[buildings.length % workers.length];
      w.job = 'build'; w.buildRef = b; w.target.set(pos.x + bt.w * 0.55, 0, pos.z);
    }
    state.turfPct = Math.min(100, (state.turfPct || 15) + bt.turf);
    if (state.turfPct >= 100 && !state._turfBonus) {
      state._turfBonus = true;
      addReceipt(state, 500, 'turf-claimed');
      toast('100% TURF CLAIMED! +$500 EMPIRE BONUS');
    }
    saveState(state);
    toast(`Constructing ${bt.name} — worker dispatched!`);
    buildMode = false; ghost.visible = false;
    return true;
  }

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPt = new THREE.Vector3();

  return {
    workers,
    buildings,
    raiders,
    BUILD_TYPES,
    get active() { return active; },
    get buildMode() { return buildMode; },
    toggleView(playerPos) {
      active = !active;
      if (active) {
        rtsTarget.set(playerPos.x, 0, playerPos.z);
        toast('RTS VIEW (WASD pan · Wheel zoom · B build · RMB command · Tab street)');
      } else {
        buildMode = false; ghost.visible = false;
        toast('STREET VIEW');
      }
      return active;
    },
    toggleBuild() {
      buildMode = !buildMode;
      ghost.visible = buildMode;
      if (buildMode) setBuildSpec(buildIdx);
      return buildMode;
    },
    cycleBuild() { setBuildSpec(buildIdx + 1); },
    zoom(delta) { rtsZoom = Math.max(14, Math.min(72, rtsZoom + delta * 0.04)); },
    handlePointerMove(nx, ny, camera) {
      if (!buildMode) return;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      if (raycaster.ray.intersectPlane(plane, hitPt)) {
        const bt = BUILD_TYPES[buildIdx];
        ghost.position.set(Math.round(hitPt.x), bt.h / 2, Math.round(hitPt.z));
      }
    },
    handleClick(nx, ny, camera, button = 0) {
      if (!active && !buildMode) return false;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      if (!raycaster.ray.intersectPlane(plane, hitPt)) return false;
      if (buildMode && button === 0) {
        return placeBuilding(new THREE.Vector3(Math.round(hitPt.x), 0, Math.round(hitPt.z)));
      }
      if (active && button === 2) {
        rallyPos.copy(hitPt);
        for (const w of workers) {
          if (w.job !== 'build') { w.job = 'move'; w.target.copy(hitPt); }
        }
        toast('Workers moving to rally point');
        return true;
      }
      return false;
    },
    updateCamera(dt, keys, camera) {
      const panSp = 22 * (rtsZoom / 32);
      if (keys.KeyW) rtsTarget.z -= panSp * dt;
      if (keys.KeyS) rtsTarget.z += panSp * dt;
      if (keys.KeyA) rtsTarget.x -= panSp * dt;
      if (keys.KeyD) rtsTarget.x += panSp * dt;
      rtsTarget.x = Math.max(-45, Math.min(45, rtsTarget.x));
      rtsTarget.z = Math.max(-68, Math.min(68, rtsTarget.z));
      const desired = new THREE.Vector3(rtsTarget.x, rtsZoom, rtsTarget.z + rtsZoom * 0.58);
      camera.position.lerp(desired, 1 - Math.exp(-dt * 8));
      camera.lookAt(rtsTarget);
      camera.fov += (52 - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    },
    rallyAll(targetPos) {
      rallyPos.copy(targetPos);
      let moved = 0;
      for (const w of workers) {
        if (w.job !== 'build') { w.job = 'move'; w.target.copy(targetPos); moved++; }
      }
      toast(`Squad (${moved}) rallied to command point!`);
      return moved;
    },
    recruitGuard(nearPos) {
      if (state.cash < 60) { toast('Need $60 to recruit a guard'); return false; }
      addReceipt(state, -60, 'recruit-guard');
      loadRig('rigs/crowd_spectator_man_green_jacket_jeans.glb', 1.78).then((gr) => {
        gr.holder.position.set(nearPos.x + 1.8, 0, nearPos.z + 1.2);
        const gring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.15, 24), new THREE.MeshBasicMaterial({ color: 0x19e6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false }));
        gring.rotation.x = -Math.PI / 2; gring.position.y = 0.04; gr.holder.add(gring);
        world.add(gr.holder);
        if (gr.act.parado) gr.act.parado.play();
        workers.push({ id: 'crew-guard', mesh: gr.holder, mixer: gr.mixer, act: gr.act, carryBox: { visible: false }, job: 'move', timer: 0, target: nearPos.clone(), buildRef: null, speed: 2.8 });
        toast('New Pink Cloud Set guard recruited!');
      }).catch(() => {});
      return true;
    },
    update(dt, onTracer) {
      raidTimer -= dt;
      if (raidTimer <= 0) {
        raidTimer = 28;
        if (raiders.length > 0) toast('Rival scouts spotted on the north strip!');
      }
      for (const rd of raiders) {
        rd.mixer.update(dt);
        rd.mesh.position.z += rd.dir * rd.speed * dt;
        if (rd.mesh.position.z > rd.zMax) rd.dir = -1;
        if (rd.mesh.position.z < rd.zMin) rd.dir = 1;
        rd.mesh.rotation.y = rd.dir > 0 ? 0 : Math.PI;
      }
      // Friendly crew guards automatically fire on nearby rival scouts!
      for (const w of workers) {
        if (w.id === 'crew-guard') {
          w.fireCd = (w.fireCd || 1.2) - dt;
          if (w.fireCd <= 0) {
            for (const rd of raiders) {
              const d = w.mesh.position.distanceTo(rd.mesh.position);
              if (d < 22) {
                w.fireCd = 1.4;
                if (onTracer) onTracer(w.mesh.position.clone().add(new THREE.Vector3(0, 1.35, 0)), rd.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0)));
                rd.hp -= 18;
                if (rd.hp <= 0) {
                  rd.hp = 90; rd.mesh.position.z = -56;
                  addReceipt(state, 40, 'raider-repelled');
                  toast('Crew guard repelled a rival scout! +$40');
                }
                break;
              }
            }
          }
        }
      }
      for (const w of workers) {
        w.mixer.update(dt);
        const dir = new THREE.Vector3().subVectors(w.target, w.mesh.position);
        dir.y = 0;
        const dist = dir.length();
        if (dist > 0.75) {
          dir.normalize();
          w.mesh.position.addScaledVector(dir, w.speed * dt);
          w.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        } else if (w.job === 'gather') {
          w.timer += dt;
          if (w.timer >= 1.8) {
            w.timer = 0; w.job = 'return'; w.carryBox.visible = true; w.target.copy(depotPos);
          }
        } else if (w.job === 'return') {
          w.carryBox.visible = false;
          state.mat = (state.mat || 0) + 5;
          w.job = 'gather'; w.target.copy(pilePos);
        } else if (w.job === 'build' && w.buildRef) {
          w.buildRef.progress = Math.min(1, w.buildRef.progress + dt * 0.28);
          w.buildRef.mesh.scale.y = w.buildRef.progress;
          w.buildRef.mesh.position.y = (w.buildRef.targetH * w.buildRef.progress) / 2;
          if (w.buildRef.progress >= 1) {
            const done = w.buildRef;
            toast(`${done.name} COMPLETE!`);
            // Completing a Barracks spawns a visible friendly crew guard!
            if (done.id === 'barracks') {
              loadRig('rigs/crowd_spectator_man_green_jacket_jeans.glb', 1.78).then((gr) => {
                gr.holder.position.set(done.x + 2.8, 0, done.z + 2.5);
                const gring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.15, 24), new THREE.MeshBasicMaterial({ color: 0x19e6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false }));
                gring.rotation.x = -Math.PI / 2; gring.position.y = 0.04; gr.holder.add(gring);
                world.add(gr.holder);
                if (gr.act.parado) gr.act.parado.play();
                workers.push({ id: 'crew-guard', mesh: gr.holder, mixer: gr.mixer, act: gr.act, carryBox: { visible: false }, job: 'move', timer: 0, target: new THREE.Vector3(0, 0, 18), buildRef: null, speed: 2.6 });
                toast('CREW GUARD DEPLOYED FROM BARRACKS!');
              }).catch(() => {});
            }
            w.buildRef = null; w.job = 'gather'; w.target.copy(pilePos);
          }
        } else if (w.job === 'move') {
          w.timer += dt;
          if (w.timer > 2.5) { w.timer = 0; w.job = 'gather'; w.target.copy(pilePos); }
        }
      }
    },
  };
}
