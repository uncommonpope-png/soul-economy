// modules/core/real-guns-mesh.js — Detailed multi-part real-proportioned guns
// with proper GripSocket, Foregrip & Muzzle nodes aligned +Z forward:
//   1. pcc-grandpower   — PCC w/ Picatinny rail, optic, handguard, curved ext mag, foregrip
//   2. tec-ext          — Machine pistol w/ perforated shroud, steel upper, straight 32rd ext mag
//   3. glock-suppressed — Compact pistol w/ serrated slide, stippled frame, suppressor, tall sights
//   4. glock-ext-light  — Pistol w/ 33rd extended mag + under-barrel tactical light
//   5. glock-tan-mag    — Duty pistol w/ two-tone FDE/tan extended magazine
// Guarantees EVERY character holds a crisp, proportioned gun — never a plastic box.

const GUN_ID_MAP = {
  glock: 'glock-tan-mag',
  beretta: 'glock-suppressed',
  revolver: 'glock-ext-light',
  'gold-1911': 'glock-tan-mag',
  tec9: 'tec-ext',
  uzi: 'tec-ext',
  mp5: 'pcc-grandpower',
  vector: 'pcc-grandpower',
  p90: 'pcc-grandpower',
  scar: 'pcc-grandpower',
  fal: 'pcc-grandpower',
  ak47: 'pcc-grandpower',
  m4: 'pcc-grandpower',
  hk416: 'pcc-grandpower',
  lmg: 'pcc-grandpower',
  svd: 'pcc-grandpower',
  shotgun: 'pcc-grandpower',
};

export function resolveGunArchetype(gunId) {
  return GUN_ID_MAP[gunId] || 'glock-ext-light';
}

export function buildRealGunMesh(THREE, gunId = 'glock-ext-light', accentColor = 0x22252a) {
  const arch = resolveGunArchetype(gunId);
  const g = new THREE.Group();
  g.name = 'real-gun-' + arch;

  // Realistic PBR firearm finishes (no glossy plastic!)
  const nitride = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.36, metalness: 0.82 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.86, metalness: 0.08 });
  const gripTex = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.94, metalness: 0.04 });
  const tanMag  = new THREE.MeshStandardMaterial({ color: 0x9c8259, roughness: 0.72, metalness: 0.12 });
  const steel   = new THREE.MeshStandardMaterial({ color: 0x5c626c, roughness: 0.28, metalness: 0.90 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.44, metalness: 0.76 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });

  const addBox = (w, h, d, mat, x, y, z, rx = 0, name = '') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (name) m.name = name;
    g.add(m);
    return m;
  };
  const addCyl = (rt, rb, len, mat, x, y, z, name = '', seg = 10) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, seg), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    if (name) m.name = name;
    g.add(m);
    return m;
  };

  // Standard sockets (adjusted per archetype below)
  const gripSock = new THREE.Group();
  gripSock.name = 'GripSocket';
  gripSock.position.set(0, 0, 0);
  g.add(gripSock);

  const foreSock = new THREE.Group();
  foreSock.name = 'Foregrip';
  g.add(foreSock);

  const muzzleSock = new THREE.Group();
  muzzleSock.name = 'Muzzle';
  g.add(muzzleSock);

  if (arch === 'pcc-grandpower') {
    // Upper + lower receiver
    addBox(0.056, 0.068, 0.30, nitride, 0, 0.065, 0.08);
    addBox(0.050, 0.048, 0.24, polymer, 0, 0.022, 0.05);
    // Top Picatinny rail + compact optic
    addBox(0.032, 0.012, 0.34, railMat, 0, 0.104, 0.11);
    for (let i = 0; i < 6; i++) addBox(0.036, 0.006, 0.018, steel, 0, 0.111, -0.02 + i * 0.055);
    addBox(0.042, 0.040, 0.072, nitride, 0, 0.132, 0.06); // red-dot optic
    // M-LOK handguard + shrouded barrel + muzzle brake
    addBox(0.054, 0.062, 0.22, railMat, 0, 0.062, 0.33);
    addCyl(0.014, 0.014, 0.30, steel, 0, 0.064, 0.35);
    addCyl(0.020, 0.018, 0.055, nitride, 0, 0.064, 0.49);
    // Angled foregrip
    addBox(0.032, 0.088, 0.042, gripTex, 0, -0.005, 0.32, -0.22);
    // Folding brace / stock
    addBox(0.028, 0.034, 0.20, polymer, 0, 0.062, -0.17);
    addBox(0.036, 0.115, 0.032, polymer, 0, 0.035, -0.27);
    // Pistol grip + trigger guard + curved 30rd extended mag
    addBox(0.036, 0.112, 0.048, gripTex, 0, -0.048, -0.015, 0.28);
    addBox(0.018, 0.008, 0.065, polymer, 0, -0.018, 0.045); // trigger guard
    addBox(0.026, 0.215, 0.046, nitride, 0, -0.095, 0.115, -0.18); // extended mag
    addBox(0.030, 0.016, 0.052, tanMag, 0, -0.200, 0.132, -0.18); // baseplate
    foreSock.position.set(0, -0.01, 0.32);
    muzzleSock.position.set(0, 0.064, 0.52);
  } else if (arch === 'tec-ext') {
    // Classic TEC-style upper tube + perforated barrel shroud
    addCyl(0.028, 0.028, 0.22, nitride, 0, 0.062, 0.06);
    addCyl(0.022, 0.022, 0.19, steel, 0, 0.062, 0.25);
    addBox(0.044, 0.042, 0.21, polymer, 0, 0.025, 0.06);
    // Iron sights
    addBox(0.012, 0.022, 0.018, nitride, 0, 0.092, 0.32);
    addBox(0.028, 0.018, 0.016, nitride, 0, 0.090, -0.03);
    // Textured grip + trigger guard
    addBox(0.034, 0.105, 0.046, gripTex, 0, -0.042, -0.01, 0.20);
    addBox(0.016, 0.008, 0.058, polymer, 0, -0.014, 0.045);
    // Long straight 32rd extended magazine forward of trigger guard
    addBox(0.028, 0.24, 0.042, nitride, 0, -0.11, 0.13, 0);
    addBox(0.032, 0.016, 0.048, steel, 0, -0.23, 0.13);
    foreSock.position.set(0, -0.05, 0.16);
    muzzleSock.position.set(0, 0.062, 0.36);
  } else {
    // Glock-family frame: beveled slide, stippled grip, trigger guard, iron sights
    const slideMat = arch === 'glock-tan-mag' ? steel : nitride;
    addBox(0.036, 0.042, 0.215, slideMat, 0, 0.064, 0.055); // slide
    addBox(0.032, 0.030, 0.195, polymer, 0, 0.032, 0.048);  // lower frame
    // Slide serrations (back + front)
    for (let i = 0; i < 4; i++) addBox(0.039, 0.030, 0.006, polymer, 0, 0.064, -0.035 + i * 0.013);
    // Trigger guard + textured grip
    addBox(0.014, 0.007, 0.058, polymer, 0, -0.006, 0.050);
    addBox(0.032, 0.118, 0.048, gripTex, 0, -0.038, -0.012, 0.28);
    // Sights
    addBox(0.012, 0.015, 0.012, nitride, 0, 0.090, 0.152);
    addBox(0.024, 0.014, 0.012, nitride, 0, 0.090, -0.042);

    if (arch === 'glock-suppressed') {
      addCyl(0.020, 0.020, 0.185, nitride, 0, 0.062, 0.255, 'Suppressor', 12);
      addBox(0.028, 0.088, 0.038, nitride, 0, -0.058, -0.020, 0.28); // seated mag
      foreSock.position.set(0, -0.03, 0.08);
      muzzleSock.position.set(0, 0.062, 0.355);
    } else if (arch === 'glock-tan-mag') {
      addBox(0.028, 0.165, 0.040, tanMag, 0, -0.082, -0.026, 0.28); // tan extended mag
      addBox(0.032, 0.014, 0.046, polymer, 0, -0.162, -0.048, 0.28);
      foreSock.position.set(0, -0.03, 0.07);
      muzzleSock.position.set(0, 0.062, 0.175);
    } else {
      // glock-ext-light: 33rd extended mag + under-barrel tactical light
      addBox(0.028, 0.195, 0.042, nitride, 0, -0.098, -0.030, 0.28);
      addBox(0.032, 0.014, 0.048, polymer, 0, -0.192, -0.056, 0.28);
      addBox(0.030, 0.030, 0.086, nitride, 0, 0.002, 0.132); // tactical weapon light
      addCyl(0.012, 0.012, 0.008, lensMat, 0, 0.002, 0.176); // light bezel
      foreSock.position.set(0, -0.03, 0.08);
      muzzleSock.position.set(0, 0.062, 0.175);
    }
  }

  g.userData.gunArchetype = arch;
  g.userData.realProportioned = true;
  return g;
}
