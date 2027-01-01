// modules/core/hero-facade-kit.js — Real City Facade Kit (Bible city-references + aaa-references)
// Turns bare boxes on the Pink Cloud hero block into layered architectural storefronts:
//   - Vertical neon blade signs (original names only: SOUL & STEEL, MARKET ROW, PINK CLOUD, 222)
//   - Storefront fabric awnings + window trim glow bands
//   - Rooftop HVAC/AC units + parapet lip + antenna masts (kills flat cube rooftops)
//   - Wet asphalt neon reflection streaks (ground decals matching practical signs)
// Additive, zero external downloads, single rAF tick via aaa-graphics.js.

export const HERO_FACADE_SPECS = [
  { id: 'f-soul-steel',  label: 'SOUL & STEEL', x: -12, z:  -4, w: 8, h: 11, color: 0xff3b9a, accent: 0x3ef0ff },
  { id: 'f-pink-cloud',  label: 'PINK CLOUD',   x:  12, z:  -4, w: 8, h: 13, color: 0xff6ec7, accent: 0xffd23f },
  { id: 'f-market-row',  label: 'MARKET ROW',   x: -14, z:  18, w: 9, h: 10, color: 0x3ef0ff, accent: 0xff5fa2 },
  { id: 'f-222-pawn',    label: '222 PAWN',     x:  14, z:  18, w: 8, h: 12, color: 0xffd23f, accent: 0xff3b9a },
];

function makeBladeTexture(THREE, text, hexColor) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 384;
  const g = cv.getContext('2d');
  g.fillStyle = '#0c0814';
  g.fillRect(0, 0, 128, 384);
  const css = '#' + hexColor.toString(16).padStart(6, '0');
  g.strokeStyle = css;
  g.lineWidth = 8;
  g.strokeRect(8, 8, 112, 368);
  g.fillStyle = css;
  g.font = '900 32px system-ui, sans-serif';
  g.textAlign = 'center';
  const chars = text.split('');
  const step = Math.min(34, 300 / Math.max(1, chars.length));
  const startY = 192 - ((chars.length - 1) * step) / 2;
  chars.forEach((ch, i) => g.fillText(ch, 64, startY + i * step + 10));
  const tex = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHeroFacadeKit({ THREE, scene }) {
  const root = new THREE.Group();
  root.name = 'hero-facade-kit';
  scene.add(root);

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2029, roughness: 0.72, metalness: 0.35 });
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x525866, roughness: 0.65, metalness: 0.55 });
  const antennaMat = new THREE.MeshStandardMaterial({ color: 0x8b92a0, roughness: 0.45, metalness: 0.78 });

  const signs = [];
  let addedAwnings = 0, addedBlades = 0, addedRoofUnits = 0, addedPuddles = 0;

  for (let i = 0; i < HERO_FACADE_SPECS.length; i++) {
    const sp = HERO_FACADE_SPECS[i];
    const g = new THREE.Group();
    g.position.set(sp.x, 0, sp.z);
    const faceSign = sp.x < 0 ? 1 : -1; // face inward toward the hero street

    // 1. Storefront awning (sloped fabric canopy)
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.14, sp.w * 0.78),
      new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.88, metalness: 0.05 })
    );
    awning.position.set(faceSign * 0.6, 3.15, 0);
    awning.rotation.z = faceSign * -0.28;
    awning.castShadow = true;
    g.add(awning);
    addedAwnings++;

    // 2. Horizontal illuminated storefront fascia bar
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, sp.w * 0.84),
      new THREE.MeshStandardMaterial({ color: sp.accent, emissive: sp.accent, emissiveIntensity: 0.9, roughness: 0.3 })
    );
    fascia.position.set(faceSign * 0.14, 3.65, 0);
    g.add(fascia);

    // 3. Vertical neon blade sign projecting out into the street
    const tex = makeBladeTexture(THREE, sp.label, sp.color);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex || undefined,
      emissive: sp.color,
      emissiveMap: tex || undefined,
      emissiveIntensity: 1.05,
      roughness: 0.28,
      metalness: 0.2,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.4, 0.18), bladeMat);
    blade.position.set(faceSign * 1.15, 6.2, sp.w * 0.34);
    blade.castShadow = true;
    g.add(blade);
    signs.push({ mat: bladeMat, base: 1.05, phase: i * 1.7 });
    addedBlades++;

    // 4. Rooftop parapet lip + HVAC box + antenna mast (kills bare cube roofs)
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.45, 0.45, sp.w), trimMat);
    parapet.position.set(-faceSign * 1.6, sp.h + 0.22, 0);
    g.add(parapet);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 2.2), hvacMat);
    hvac.position.set(-faceSign * 1.5, sp.h + 0.9, -1.2);
    hvac.castShadow = true;
    g.add(hvac);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 3.2, 6), antennaMat);
    ant.position.set(-faceSign * 1.8, sp.h + 2.0, 1.6);
    g.add(ant);
    addedRoofUnits += 2;

    // 5. Wet asphalt neon reflection streak in front of each storefront
    const puddle = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, sp.w * 0.72),
      new THREE.MeshBasicMaterial({ color: sp.color, transparent: true, opacity: 0.16, depthWrite: false })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(faceSign * 2.8, 0.045, 0);
    g.add(puddle);
    addedPuddles++;

    root.add(g);
  }

  let t = 0;
  function step(dt) {
    if (dt <= 0) return;
    t += dt;
    // Subtle practical sign hum/flicker (never strobing)
    for (const s of signs) {
      const dip = Math.sin(t * 7.3 + s.phase) > 0.96 ? 0.55 : 1.0;
      s.mat.emissiveIntensity = s.base * dip;
    }
  }

  const api = {
    specs: HERO_FACADE_SPECS,
    step,
    audit: () => ({
      facades: HERO_FACADE_SPECS.length,
      awnings: addedAwnings,
      bladeSigns: addedBlades,
      roofUnits: addedRoofUnits,
      wetNeonStreaks: addedPuddles,
    }),
  };
  if (typeof window !== 'undefined') window.__heroFacadeKit = api;
  return api;
}

export default createHeroFacadeKit;
