// Pink Cloud V2 — Drivable Vehicles (All 5 Real GLBs), Ambient Traffic, Police Chase & 5-Star Heat
// Act VII (Phases 61-70) — clean zero-legacy module.

export function createVehicles(THREE, world, gltf, ASSETS, SC, track, addContactShadow) {
  const cars = [];       // parked/drivable
  const traffic = [];    // moving ambient cars
  const police = [];     // active chase units
  const CAR_IDS = ['spoiler-sport-sedan', 'luxury-suv', 'sport-hatchback', 'flatbed-hauler', 'futuristic-track-car'];
  const ROAD_HALF = SC.lane;

  let active = null;
  let wanted = 0;        // 0..5 stars
  let heatTimer = 0;     // decays when calm

  function makeLightCones(group, isPolice = false) {
    const hl = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    hl.rotation.x = -Math.PI / 2;
    hl.position.set(0, 0.04, 4.9);
    group.add(hl);
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xff2233 })
    );
    tl.position.set(0, 0.68, -2.32);
    group.add(tl);
    let siren = null;
    if (isPolice) {
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0x2277ff }));
      sL.position.set(-0.3, 1.55, 0.2); group.add(sL);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
      sR.position.set(0.3, 1.55, 0.2); group.add(sR);
      const pL = new THREE.PointLight(0x2277ff, 2.2, 12, 2);
      pL.position.set(0, 2.1, 0.2); group.add(pL);
      siren = { sL, sR, pL };
    }
    return siren;
  }

  function loadCar(id, targetLen = 4.6) {
    return track(gltf.loadAsync(ASSETS + `cars/${id}.glb`).then((g) => {
      const o = g.scene.clone(true);
      const b = new THREE.Box3().setFromObject(o);
      const s = b.getSize(new THREE.Vector3());
      const L = Math.max(s.x, s.z);
      o.scale.multiplyScalar(targetLen / L);
      const b2 = new THREE.Box3().setFromObject(o);
      o.position.y -= b2.min.y;
      o.traverse((m) => {
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = true;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          mat.envMapIntensity = 1.2;
          if (mat.metalness !== undefined) mat.metalness = Math.max(mat.metalness || 0, 0.28);
          if (mat.roughness !== undefined) mat.roughness = Math.min(mat.roughness ?? 0.62, 0.46);
          mat.needsUpdate = true;
        }
      });
      const wide = (b2.max.x - b2.min.x) > (b2.max.z - b2.min.z);
      if (wide) o.rotation.y = Math.PI / 2;
      const h = new THREE.Group();
      h.add(o);
      if (addContactShadow) addContactShadow(h, 2.3, targetLen * 1.05);
      return h;
    }));
  }

  // Load 5 drivable parked cars along the street (w/ damage smoke pool)
  const smokeGeo = new THREE.SphereGeometry(0.28, 6, 6);
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x3b3d46, transparent: true, opacity: 0.55 });
  const smokes = [];
  CAR_IDS.forEach((id, i) => {
    const len = id === 'flatbed-hauler' ? 5.6 : 4.6;
    loadCar(id, len).then((h) => {
      const side = i % 2 ? 1 : -1;
      const x = side * (ROAD_HALF - 1.25);
      const z = -34 + i * 15;
      h.position.set(x, 0.0, z);
      h.rotation.y = side > 0 ? Math.PI : 0;
      const siren = makeLightCones(h, false);
      world.add(h);
      cars.push({ id, mesh: h, speed: 0, steer: 0, hp: 100, siren, isParked: true });
    }).catch((err) => { console.error('parked car failed', id, err); });
  });

  // Load 2 moving ambient traffic cars cruising opposite lanes
  ['sport-hatchback', 'luxury-suv'].forEach((id, i) => {
    loadCar(id, 4.6).then((h) => {
      const dir = i === 0 ? 1 : -1;
      h.position.set(dir * 1.75, 0, i === 0 ? -55 : 55);
      h.rotation.y = dir > 0 ? 0 : Math.PI;
      makeLightCones(h, false);
      world.add(h);
      traffic.push({ id, mesh: h, dir, speed: 5.5 + i * 1.2 });
    }).catch((err) => { console.error('traffic car failed', id, err); });
  });

  // Spawn 1 police unit on demand when wanted >= 1
  let policeLoading = false;
  function ensurePolice() {
    if (wanted < 1 || police.length >= Math.min(2, wanted) || policeLoading) return;
    policeLoading = true;
    loadCar('spoiler-sport-sedan', 4.6).then((h) => {
      h.position.set(0, 0, -58 - police.length * 10);
      const siren = makeLightCones(h, true);
      world.add(h);
      police.push({ mesh: h, siren, speed: 0 });
    }).catch((err) => { console.error('police car failed', err); }).finally(() => { policeLoading = false; });
  }

  return {
    cars,
    traffic,
    police,
    get active() { return active; },
    get wanted() { return wanted; },
    addHeat(amt = 1) {
      wanted = Math.min(5, Math.max(wanted, wanted + amt));
      heatTimer = 18;
      ensurePolice();
    },
    clearHeat() {
      wanted = 0;
      heatTimer = 0;
      for (const p of police) world.remove(p.mesh);
      police.length = 0;
    },
    toggleEnter(playerPos) {
      if (active) {
        // Exit vehicle cleanly beside left door
        const left = new THREE.Vector3(Math.cos(active.mesh.rotation.y), 0, -Math.sin(active.mesh.rotation.y));
        playerPos.copy(active.mesh.position).addScaledVector(left, -1.9);
        playerPos.y = 0;
        const exited = active;
        active = null;
        return { entered: false, car: exited };
      }
      let best = null, bd = 6.6;
      for (const c of cars) {
        const d = c.mesh.position.distanceTo(playerPos);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) {
        active = best;
        return { entered: true, car: best };
      }
      return null;
    },
    nearestCar(playerPos) {
      let best = null, bd = Infinity;
      for (const c of cars) {
        const d = c.mesh.position.distanceTo(playerPos);
        if (d < bd) { bd = d; best = c; }
      }
      return best ? { id: best.id, dist: bd } : null;
    },
    update(dt, keys, playerPos, playerYawRef, t) {
      // Drive active car
      if (active) {
        if (active.hp <= 0) { active.speed = 0; }
        else {
          const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
          const turn = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
          const brake = !!keys.Space;
          const maxSp = keys.ShiftLeft || keys.ShiftRight ? 22 : 14;
          if (fwd !== 0) active.speed += fwd * dt * 16;
          else active.speed *= Math.exp(-dt * (brake ? 7 : 2.2));
          if (brake) active.speed *= Math.exp(-dt * 9);
          active.speed = Math.max(-8, Math.min(maxSp, active.speed));
          if (Math.abs(active.speed) > 0.2) {
            const dirSign = active.speed >= 0 ? 1 : -1;
            active.mesh.rotation.y += turn * dirSign * dt * Math.min(2.1, Math.abs(active.speed) * 0.22);
          }
          const ry = active.mesh.rotation.y;
          active.mesh.position.x += Math.sin(ry) * active.speed * dt;
          active.mesh.position.z += Math.cos(ry) * active.speed * dt;
          if (Math.abs(active.mesh.position.x) > 33.8 || Math.abs(active.mesh.position.z) > 71.8) {
            active.hp = Math.max(0, active.hp - 12);
            active.speed *= -0.35;
          }
          active.mesh.position.x = Math.max(-34, Math.min(34, active.mesh.position.x));
          active.mesh.position.z = Math.max(-72, Math.min(72, active.mesh.position.z));
        }
        playerPos.copy(active.mesh.position);
        playerPos.y = 0;
        if (playerYawRef) playerYawRef(active.mesh.rotation.y + Math.PI);
      }
      // Rising engine smoke on damaged cars
      for (const c of cars) {
        if (c.hp < 55 && Math.random() < dt * 8) {
          const sp = new THREE.Mesh(smokeGeo, smokeMat);
          sp.position.copy(c.mesh.position).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.0, (Math.random() - 0.5) * 0.5));
          world.add(sp);
          smokes.push({ m: sp, t: 1.1 });
        }
      }
      for (let i = smokes.length - 1; i >= 0; i--) {
        const s = smokes[i]; s.t -= dt; s.m.position.y += dt * 1.9; s.m.scale.addScalar(dt * 0.8);
        if (s.t <= 0) { world.remove(s.m); smokes.splice(i, 1); }
      }

      // Ambient traffic cruising lanes
      for (const tc of traffic) {
        tc.mesh.position.z += tc.dir * tc.speed * dt;
        if (tc.mesh.position.z > 68) tc.mesh.position.z = -68;
        if (tc.mesh.position.z < -68) tc.mesh.position.z = 68;
      }

      // Police heat decay & pursuit
      if (wanted > 0) {
        heatTimer -= dt;
        if (heatTimer <= 0) {
          wanted = Math.max(0, wanted - 1);
          heatTimer = 14;
          if (wanted === 0) this.clearHeat();
        }
        for (const p of police) {
          const toP = new THREE.Vector3().subVectors(playerPos, p.mesh.position);
          toP.y = 0;
          const dist = toP.length();
          if (dist > 7.5) {
            toP.normalize();
            p.mesh.position.addScaledVector(toP, Math.min(11, 5 + wanted * 1.4) * dt);
            p.mesh.rotation.y = Math.atan2(toP.x, toP.z);
          }
          if (p.siren) {
            const flip = Math.sin(t * 14) > 0;
            p.siren.sL.material.color.setHex(flip ? 0x2299ff : 0x0a1c44);
            p.siren.sR.material.color.setHex(!flip ? 0xff2244 : 0x440a14);
            p.siren.pL.color.setHex(flip ? 0x2299ff : 0xff2244);
          }
        }
      }
    },
  };
}
