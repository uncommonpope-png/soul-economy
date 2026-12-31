// modules/core/hero-interiors.js — Seamless walk-in Hero Block storefronts.
// Three hand-crafted ground-floor interiors along Pink Cloud / Market Row:
//   1. Rosa's Gun Counter (warm amber racks, glass counter, walk-in door -> Gun Store)
//   2. Market Row Exchange (stacked plushie crates, chalk board, lantern -> Sell Supply)
//   3. Pink Cloud Café (espresso bar, round wood tables, pendant lights -> Rest / Heal)
// No loading screens — walk straight through the glowing open archway.

export const HERO_INTERIORS = [
  { id: 'gun-store', name: "Rosa's Gun Counter", x: -16, z: 26, w: 9, d: 8, h: 4.4, doorSide: 'east', accent: 0xffb366, prompt: 'Walk up: Rosa\'s Gun Counter [E]' },
  { id: 'market',    name: 'Market Row Exchange', x: 16,  z: 26, w: 10, d: 8, h: 4.2, doorSide: 'west', accent: 0x62f2d8, prompt: 'Walk up: Market Exchange [E]' },
  { id: 'cafe',      name: 'Pink Cloud Café',     x: -16, z: -2, w: 9, d: 8, h: 4.2, doorSide: 'east', accent: 0xff8ed0, prompt: 'Walk up: Pink Cloud Café — Heal [E]' },
];

export function createHeroInteriors(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'hero-interiors-root';
  scene.add(root);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a2634, roughness: 0.88, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b4358, roughness: 0.72, metalness: 0.25 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x3b312a, roughness: 0.82, metalness: 0.06 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.78, metalness: 0.06 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9cd8ff, transparent: true, opacity: 0.28, roughness: 0.15, metalness: 0.5 });

  const built = [];

  for (const s of HERO_INTERIORS) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);

    // Warm interior floor slab
    const floor = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.12, s.d), floorMat);
    floor.position.y = 0.06; floor.receiveShadow = true;
    g.add(floor);

    // Ceiling / roof overhang
    const roof = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.8, 0.28, s.d + 0.8), trimMat);
    roof.position.y = s.h; roof.castShadow = true;
    g.add(roof);

    // Back wall + side walls (leaving front/street side open as seamless archway!)
    const wallH = s.h - 0.14;
    const backX = s.doorSide === 'east' ? -s.w / 2 : s.w / 2;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH, s.d), wallMat);
    backWall.position.set(backX, wallH / 2 + 0.06, 0);
    g.add(backWall);

    for (const sz of [-s.d / 2, s.d / 2]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, 0.28), wallMat);
      side.position.set(0, wallH / 2 + 0.06, sz);
      g.add(side);
    }

    // Glowing storefront awning strip + neon sign bar above entrance
    const doorX = s.doorSide === 'east' ? s.w / 2 : -s.w / 2;
    const signBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.42, s.d * 0.72),
      new THREE.MeshBasicMaterial({ color: s.accent })
    );
    signBar.position.set(doorX + (s.doorSide === 'east' ? 0.25 : -0.25), s.h - 0.35, 0);
    g.add(signBar);

    // Warm interior pendant lamp
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 0.26, 8), trimMat);
    lampShade.position.set(0, s.h - 0.85, 0);
    g.add(lampShade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: s.accent }));
    bulb.position.set(0, s.h - 1.0, 0);
    g.add(bulb);
    if (THREE.PointLight) {
      const pl = new THREE.PointLight(s.accent, 1.4, 11);
      pl.position.set(0, s.h - 1.15, 0);
      g.add(pl);
    }

    // Unique interior furniture per storefront
    const counterX = s.doorSide === 'east' ? -s.w * 0.22 : s.w * 0.22;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.02, s.d * 0.62), woodMat);
    counter.position.set(counterX, 0.56, 0);
    counter.castShadow = true;
    g.add(counter);

    if (s.id === 'gun-store') {
      // Display glass case top + wall weapon racks
      const topGlass = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, s.d * 0.58), glassMat);
      topGlass.position.set(counterX, 1.12, 0);
      g.add(topGlass);
      for (let r = 0; r < 3; r++) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 3.2), trimMat);
        rack.position.set(backX + 0.32, 1.5 + r * 0.58, 0);
        g.add(rack);
      }
    } else if (s.id === 'market') {
      // Stacked plushie crates + chalk price board
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.88 });
      for (let i = 0; i < 4; i++) {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.85), crateMat);
        cr.position.set(backX - (s.doorSide === 'west' ? 1.1 : -1.1), 0.42 + (i > 1 ? 0.72 : 0), -1.6 + (i % 2) * 1.1);
        g.add(cr);
      }
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 2.8), new THREE.MeshStandardMaterial({ color: 0x1b2420, roughness: 0.92 }));
      board.position.set(backX - (s.doorSide === 'west' ? 0.22 : -0.22), 2.35, 0);
      g.add(board);
    } else if (s.id === 'cafe') {
      // 2 round bistro tables with warm glow tops
      for (const tz of [-1.8, 1.8]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.74, 8), trimMat);
        leg.position.set(1.2, 0.42, tz); g.add(leg);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 12), woodMat);
        top.position.set(1.2, 0.78, tz); g.add(top);
      }
    }

    root.add(g);
    built.push({ ...s, group: g });
  }

  function nearestInterior(playerPos, maxDist = 6.5) {
    if (!playerPos) return null;
    let best = null, bd = maxDist;
    for (const b of built) {
      const d = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  return { interiors: built, nearestInterior };
}
