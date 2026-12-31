// modules/core/world-events-director.js — Dynamic living city events:
//   1. Armored Cash Convoy (Police Block -> Market Row; intercept for $260)
//   2. Rival Turf Ambush (War Row flare + payout $180)
//   3. Contested Supply Drop (glowing smoke column + crate reward $200)
//   4. Dusk Lantern Ceremony (Pink Cloud peace bonus +$120)
//   5. Police Roadblock (triggers dynamically when Heat >= 3)
//   6. Faction Sit-Down (broker truce +$150)
// Zero external deps; runs on single rAF tick via aaa-graphics.js.

export const EVENT_CATALOG = [
  { id: 'cash-convoy',      name: 'Armored Cash Convoy',     x: 42, z: -26, endX: 0, endZ: 44, dur: 55, reward: 260, color: 0xffd666 },
  { id: 'turf-ambush',      name: 'Rival Turf Ambush',       x: 34, z: -30, dur: 45, reward: 180, color: 0xff4455 },
  { id: 'supply-drop',      name: 'Contested Supply Drop',   x: -26, z: 18, dur: 50, reward: 200, color: 0x45f5dc },
  { id: 'lantern-ceremony', name: 'Dusk Lantern Ceremony',   x: 0,   z: -8, dur: 40, reward: 120, color: 0xff8ed0 },
  { id: 'police-roadblock', name: 'Citadel Roadblock',       x: 24,  z: 22, dur: 50, reward: 160, color: 0x4b8eff },
  { id: 'faction-sitdown',  name: 'Faction Sit-Down Truce',  x: 14,  z: -24, dur: 45, reward: 150, color: 0xc09bff },
];

export function createWorldEventsDirector(ctx) {
  const { THREE, scene, player } = ctx;
  const root = new THREE.Group();
  root.name = 'world-events-root';
  scene.add(root);

  let active = null; // { ...spec, timeLeft, beacon, x, z }
  let cooldown = 18;
  let seq = 0;
  const history = [];

  function clearVisual() {
    if (active && active.beacon) {
      root.remove(active.beacon);
      active.beacon = null;
    }
  }

  function triggerEvent(id, globalState = {}) {
    clearVisual();
    let spec = id ? EVENT_CATALOG.find(e => e.id === id) : null;
    if (!spec) {
      if ((globalState.heat || 0) >= 3) spec = EVENT_CATALOG.find(e => e.id === 'police-roadblock');
      else spec = EVENT_CATALOG[seq++ % EVENT_CATALOG.length];
    }
    const beacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.85, 28, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.position.y = 14;
    beacon.add(beam);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.3, 18),
      new THREE.MeshBasicMaterial({ color: spec.color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    beacon.add(ring);
    beacon.position.set(spec.x, 0, spec.z);
    root.add(beacon);

    active = { ...spec, x: spec.x, z: spec.z, timeLeft: spec.dur, beacon };
    history.push({ id: spec.id, name: spec.name, startedAt: Date.now() });
    if (history.length > 20) history.shift();

    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(`⚡ EVENT: ${spec.name} — reach the beacon for +$${spec.reward}!`, 4500);
    }
    return active;
  }

  function completeActive() {
    if (!active) return null;
    const ev = active;
    if (typeof window !== 'undefined' && window.__cplWallet && window.__cplWallet.add) {
      window.__cplWallet.add(ev.reward, 'event:' + ev.id);
    }
    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(`✅ ${ev.name} CLEARED! +$${ev.reward}`, 3500);
    }
    clearVisual();
    active = null;
    cooldown = 32;
    return ev;
  }

  function step(dt, globalState = {}) {
    if (dt <= 0) return;
    if (!active) {
      cooldown -= dt;
      if (cooldown <= 0) triggerEvent(null, globalState);
      return;
    }
    active.timeLeft -= dt;

    // Moving Armored Cash Convoy travels from Police Block toward Market Row
    if (active.id === 'cash-convoy' && active.endX !== undefined) {
      const p = Math.max(0, Math.min(1, 1 - active.timeLeft / active.dur));
      active.x = EVENT_CATALOG[0].x + (active.endX - EVENT_CATALOG[0].x) * p;
      active.z = EVENT_CATALOG[0].z + (active.endZ - EVENT_CATALOG[0].z) * p;
      if (active.beacon) active.beacon.position.set(active.x, 0, active.z);
    }
    if (active.beacon) {
      active.beacon.rotation.y += dt * 1.4;
    }

    if (player && player.position) {
      if (Math.hypot(player.position.x - active.x, player.position.z - active.z) < 5.2) {
        completeActive();
        return;
      }
    }
    if (active.timeLeft <= 0) {
      clearVisual();
      active = null;
      cooldown = 24;
    }
  }

  return {
    catalog: EVENT_CATALOG,
    get activeEvent() { return active; },
    history,
    triggerEvent,
    completeActive,
    step,
  };
}
