// modules/core/block-memory.js — SoulNotes Round 2: "The Block Remembers".
// Leaves non-gore story aftermath on the street after fights & flips:
//   - Faction confetti / plush stuffing puffs where battles happened
//   - Chalk stitched-heart outlines marking fallen fighters
//   - Soft memorial 222 lanterns at major skirmish sites
//   - Persistent cap + clean fade so memory enriches the city without leaks
// Zero external downloads.

export function createBlockMemory(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'block-memory-root';
  scene.add(root);

  const traces = [];
  const MAX_TRACES = 36;
  const confettiGeo = new THREE.PlaneGeometry(0.14, 0.08);
  const ringGeo = new THREE.RingGeometry(0.42, 0.49, 14);
  const lanternGeo = new THREE.CylinderGeometry(0.12, 0.10, 0.28, 8);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc8e8, transparent: true, opacity: 0.85 });

  function prune() {
    while (traces.length >= MAX_TRACES) {
      const old = traces.shift();
      root.remove(old.group);
    }
  }

  function recordFall(x, z, factionColor = 0xff77cc, isHeroOrCaptain = false) {
    prune();
    const g = new THREE.Group();
    g.position.set(x, 0.025, z);

    // Chalk stitched-heart memory outline on asphalt (replaces plain circle!)
    const chalkMat = new THREE.MeshBasicMaterial({ color: 0xf4ecf2, transparent: true, opacity: 0.52, depthWrite: false, side: THREE.DoubleSide });
    for (const [hx, hz] of [[-0.18, -0.10], [0.18, -0.10]]) {
      const lobe = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 10), chalkMat);
      lobe.rotation.x = -Math.PI / 2; lobe.position.set(hx, 0.004, hz);
      g.add(lobe);
    }
    const stem = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.06), chalkMat);
    stem.rotation.x = -Math.PI / 2; stem.rotation.z = 0.78; stem.position.set(0.11, 0.004, 0.14);
    g.add(stem);
    const stem2 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.06), chalkMat);
    stem2.rotation.x = -Math.PI / 2; stem2.rotation.z = -0.78; stem2.position.set(-0.11, 0.004, 0.14);
    g.add(stem2);

    // 7 scattered faction confetti / plush stuffing flakes
    const cMat = new THREE.MeshBasicMaterial({ color: factionColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });
    const wMat = new THREE.MeshBasicMaterial({ color: 0xfff5fa, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 7; i++) {
      const flake = new THREE.Mesh(confettiGeo, i % 2 === 0 ? cMat : wMat);
      flake.position.set((Math.random() - 0.5) * 1.4, 0.01 + i * 0.002, (Math.random() - 0.5) * 1.4);
      flake.rotation.x = -Math.PI / 2;
      flake.rotation.z = Math.random() * Math.PI;
      g.add(flake);
    }

    // Captains / major skirmishes leave a glowing memorial 222 lantern
    if (isHeroOrCaptain) {
      const ln = new THREE.Mesh(lanternGeo, lanternMat);
      ln.position.set(0.55, 0.14, 0.35);
      g.add(ln);
    }

    root.add(g);
    traces.push({ group: g, age: 0, maxAge: isHeroOrCaptain ? 180 : 90 });
    return g;
  }

  function step(dt) {
    for (let i = traces.length - 1; i >= 0; i--) {
      const tr = traces[i];
      tr.age += dt;
      if (tr.age >= tr.maxAge) {
        root.remove(tr.group);
        traces.splice(i, 1);
      }
    }
  }

  return { traces, recordFall, step };
}
