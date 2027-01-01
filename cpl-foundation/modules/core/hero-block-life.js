// modules/core/hero-block-life.js — Hand-named locals living on Pink Cloud Hero Block.
// Original Betty Plush / Soul Economy lore (from SoulNotes Loop 1 & 2):
//   - Rosa sweeping brass shells into her tin labeled "222"
//   - Seated locals on the slatted wood/iron benches under the cherry-blossom trees
//   - Shoppers carrying hand-colored tote bags along the promenade
//   - Conversational duo sharing gossip (block memory & Fame/Heat rumors)
// Zero external downloads; staged locally for the Hero Block polish pass.

export const HERO_LOCALS = [
  { id: 'rosa', name: 'Rosa', role: 'sweeper', x: -5.5, z: 24.5, coat: 0x7b3e5c, accent: 0xf4a7c8, glb: 'assets/rigs/team_boss_rosa.glb', line: 'Sweeping brass into the 222 tin before dawn.' },
  { id: 'mira', name: 'Mira', role: 'bench',   x: -10.5, z: -16.0, rotY: Math.PI / 2, coat: 0x3b4d6e, accent: 0xf2c98a, glb: 'assets/rigs/mentor_zelia.glb', line: 'Pink lantern never goes out. Keep your piece down here.' },
  { id: 'dev',  name: 'Dev',  role: 'bench',   x: 10.5,  z: -1.0,  rotY: -Math.PI / 2, coat: 0x4b5d44, accent: 0xd9a77e, glb: 'assets/rigs/farmer_bento.glb', line: 'Shade under these blossoms beats every block in the city.' },
  { id: 'saya', name: 'Saya', role: 'shopper', x: -4.2, z: -10.0, pat: [[-4.2, -10], [-4.2, 8]], coat: 0x8e4c68, bag: 0xe8b95c, glb: 'assets/rigs/crowd_spectator_woman_pink_tshirt.glb', line: 'Market Row chalk changed prices at sunrise.' },
  { id: 'kofi', name: 'Kofi', role: 'shopper', x: 4.8,  z: 6.0,   pat: [[4.8, 6], [4.8, -14]], coat: 0x2d5c62, bag: 0xff8ec4, glb: 'assets/rigs/crowd_spectator_man_blue_tshirt.glb', line: 'Heard someone flipped War Row and tore the receipt nails.' },
  { id: 'lin',  name: 'Lin',  role: 'chat',    x: -6.8, z: -4.5,  rotY: 0.6, coat: 0x5c3e6b, accent: 0x8be2ff, glb: 'assets/rigs/radio_host_lu.glb', line: 'You hear the chimes scream over at Crystal Bazaar?' },
  { id: 'tomas',name: 'Tomas',role: 'chat',    x: -5.6, z: -3.6,  rotY: -2.4, coat: 0x4e463c, accent: 0xffcc88, glb: 'assets/rigs/crowd_worker_man_light_blue_shirt.glb', line: 'Yeah — whole block remembers who started that.' },
];

export function createHeroBlockLife(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'hero-block-life';
  scene.add(root);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98562, roughness: 0.82, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.9, metalness: 0.04 });
  const tinMat = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, roughness: 0.42, metalness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.86, metalness: 0.04 });

  const actors = [];

  for (const spec of HERO_LOCALS) {
    const g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);
    if (spec.rotY) g.rotation.y = spec.rotY;

    const coatMat = new THREE.MeshStandardMaterial({ color: spec.coat, roughness: 0.82, metalness: 0.06 });
    const accMat = new THREE.MeshStandardMaterial({ color: spec.accent || 0xf4a7c8, roughness: 0.75, metalness: 0.08 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.28), coatMat);
    const seated = spec.role === 'bench';
    torso.position.y = seated ? 0.82 : 1.15;
    torso.castShadow = true;
    g.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
    head.position.y = seated ? 1.32 : 1.64;
    head.castShadow = true;
    g.add(head);

    // Scarf / collar accent
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.30), accMat);
    scarf.position.y = seated ? 1.12 : 1.44;
    g.add(scarf);

    // Legs (bent forward when seated on bench!)
    const legGeo = new THREE.BoxGeometry(0.16, seated ? 0.44 : 0.68, 0.18);
    for (const lx of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(legGeo, pantsMat);
      if (seated) {
        leg.position.set(lx, 0.42, 0.22);
        leg.rotation.x = Math.PI / 2.2;
      } else {
        leg.position.set(lx, 0.36, 0);
      }
      g.add(leg);
    }

    // Role props
    let prop = null;
    if (spec.role === 'sweeper') {
      // Rosa's broom + "222" brass tin
      prop = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), woodMat);
      handle.position.set(0.32, 0.72, 0.25);
      handle.rotation.z = -0.25;
      prop.add(handle);
      const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.10), new THREE.MeshStandardMaterial({ color: 0xc9a86b, roughness: 0.92 }));
      bristle.position.set(0.48, 0.10, 0.25);
      prop.add(bristle);
      g.add(prop);

      const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.24, 10), tinMat);
      tin.position.set(0.85, 0.12, 0.45);
      g.add(tin);
    } else if (spec.role === 'shopper') {
      const bagMat = new THREE.MeshStandardMaterial({ color: spec.bag || 0xe8b95c, roughness: 0.78 });
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), bagMat);
      bag.position.set(0.34, 0.76, 0.08);
      g.add(bag);
    }

    root.add(g);
    actors.push({ spec, group: g, head, prop, patIdx: 0, phase: Math.random() * 6.28, glbLoaded: false });
  }

  // Upgrade placeholder bodies onto their real already-shipped GLBs when loader is available
  async function hydrateGLBs(loadGLB) {
    if (typeof loadGLB !== 'function') return 0;
    let count = 0;
    for (const a of actors) {
      if (a.glbLoaded || !a.spec.glb) continue;
      try {
        const gltf = await loadGLB(a.spec.glb);
        const body = gltf && gltf.scene ? gltf.scene : gltf;
        if (body) {
          a.group.children.forEach(ch => { if (ch !== a.prop) ch.visible = false; });
          body.position && body.position.set && body.position.set(0, 0, 0);
          if (THREE.Box3 && THREE.Vector3) {
            body.updateMatrixWorld && body.updateMatrixWorld(true);
            const bx = new THREE.Box3().setFromObject(body), sz = new THREE.Vector3();
            bx.getSize(sz);
            const targetH = a.spec.role === 'bench' ? 1.42 : 1.72;
            if (sz.y > 0.05 && isFinite(sz.y)) {
              body.scale.multiplyScalar(targetH / sz.y);
              const bx2 = new THREE.Box3().setFromObject(body);
              body.position.y -= bx2.min.y;
            }
          }
          a.group.add(body);
          a.glbLoaded = true;
          count++;
        }
      } catch (e) {}
    }
    return count;
  }

  let _hydrated = false;
  let tAccum = 0;
  function step(dt) {
    if (!_hydrated && typeof window !== 'undefined' && typeof window.__cplLoadGLB === 'function') {
      _hydrated = true;
      hydrateGLBs(window.__cplLoadGLB);
    }
    tAccum += dt;
    for (const a of actors) {
      const s = a.spec;
      if (s.role === 'sweeper' && a.prop) {
        a.prop.rotation.y = Math.sin(tAccum * 2.2) * 0.45;
        a.head.rotation.y = Math.sin(tAccum * 0.9) * 0.18;
      } else if (s.role === 'bench') {
        a.head.rotation.y = Math.sin(tAccum * 0.65 + a.phase) * 0.35;
      } else if (s.role === 'chat') {
        a.head.rotation.x = Math.sin(tAccum * 2.4 + a.phase) * 0.08;
        a.group.position.y = Math.abs(Math.sin(tAccum * 1.4 + a.phase)) * 0.018;
      } else if (s.role === 'shopper' && s.pat && s.pat.length >= 2) {
        const tgt = s.pat[a.patIdx];
        const dx = tgt[0] - a.group.position.x;
        const dz = tgt[1] - a.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.35) a.patIdx = (a.patIdx + 1) % s.pat.length;
        else {
          const sp = 1.25 * dt;
          a.group.position.x += (dx / d) * sp;
          a.group.position.z += (dz / d) * sp;
          a.group.rotation.y = Math.atan2(dx, dz);
          a.group.position.y = Math.abs(Math.sin(tAccum * 5.2 + a.phase)) * 0.035;
        }
      }
    }
  }

  return { actors, hydrateGLBs, step };
}
