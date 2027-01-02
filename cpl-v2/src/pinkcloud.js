// Pink Cloud V2 — Signature Pink Cloud Identity Module (#13 <= 20 cap)
// Real product/character billboards, physical plushie drops, gore splatter/pools,
// factions/clan/set banners, and live street brawls with Pink Cloud set members.

export function createPinkCloud(THREE, scene, world, ASSETS, state, addReceipt, saveState, toast, onUpdateHud) {
  const TL = new THREE.TextureLoader();
  const drops = [];
  const gore = [];
  const pools = [];

  // --- 1. REAL PRODUCT & CHARACTER BILLBOARDS (using Pope's actual images in assets/pink/ & assets/avatar/) ---
  const billboards = [
    { img: 'pink/group.jpg',     x:  0,    y: 12.8, z: -32, ry: 0,           w: 14.5, h: 7.2, title: 'PINK CLOUD SET' },
    { img: 'pink/cartoon.jpg',   x: -11.5, y: 11.2, z:  16, ry: Math.PI / 2, w: 9.8,  h: 5.4, title: 'BETTY PLUSH DROPS' },
    { img: 'pink/woman.jpg',     x:  11.5, y: 11.2, z:  16, ry: -Math.PI / 2,w: 9.8,  h: 5.4, title: 'PINK CLOUD COUTURE' },
    { img: 'pink/msgcp.jpg',     x: -11.5, y: 10.6, z: -12, ry: Math.PI / 2, w: 9.4,  h: 5.0, title: 'SOUL ECONOMY' },
    { img: 'pink/poe.jpg',       x:  11.5, y: 10.6, z: -12, ry: -Math.PI / 2,w: 9.4,  h: 5.0, title: '222 ARCHIVE' },
    { img: 'avatar/avatar-02.webp', x: -34, y: 10.5, z: -10, ry: Math.PI / 2, w: 7.2, h: 7.2, title: 'CLAN DROP #02' },
    { img: 'avatar/avatar-03.webp', x:  34, y: 10.5, z: -10, ry: -Math.PI / 2,w: 7.2, h: 7.2, title: 'CLAN DROP #03' },
  ];
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x161420, roughness: 0.4, metalness: 0.85 });
  const neonPink = new THREE.MeshBasicMaterial({ color: 0xff2e9a });
  const neonCyan = new THREE.MeshBasicMaterial({ color: 0x19e6ff });

  for (let i = 0; i < billboards.length; i++) {
    const bb = billboards[i];
    const g = new THREE.Group();
    g.position.set(bb.x, bb.y, bb.z);
    g.rotation.y = bb.ry;

    // Steel backing frame + support legs
    const back = new THREE.Mesh(new THREE.BoxGeometry(bb.w + 0.55, bb.h + 0.55, 0.28), frameMat);
    g.add(back);
    const topStrip = new THREE.Mesh(new THREE.BoxGeometry(bb.w + 0.7, 0.16, 0.34), i % 2 ? neonCyan : neonPink);
    topStrip.position.y = bb.h / 2 + 0.34;
    g.add(topStrip);
    const botStrip = topStrip.clone();
    botStrip.position.y = -(bb.h / 2 + 0.34);
    g.add(botStrip);

    // Load real product/character artwork texture inside a recessed glass display frame (Grok #5)
    const tex = TL.load(ASSETS + bb.img, (t) => { t.colorSpace = THREE.SRGBColorSpace; });
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff });
    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(bb.w, bb.h), faceMat);
    faceF.position.z = 0.16;
    g.add(faceF);
    const faceB = faceF.clone();
    faceB.rotation.y = Math.PI;
    faceB.position.z = -0.16;
    g.add(faceB);
    // Front reflective glass pane over display art so street neons catch the surface
    const bbGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(bb.w + 0.08, bb.h + 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.04, side: THREE.DoubleSide })
    );
    bbGlass.position.z = 0.24;
    g.add(bbGlass);

    // Soft glowing billboard spill light
    if (i < 3) {
      const bl = new THREE.PointLight(i % 2 ? 0x19e6ff : 0xff5fa2, 1.4, 18, 2);
      bl.position.set(0, -bb.h / 2 - 1, 2.2);
      g.add(bl);
    }
    world.add(g);
  }

  // --- 2. FACTION / CLAN / SET BANNERS (PINK CLOUD vs IRON RECEIPTS vs SOUL & STEEL) ---
  const factions = [
    { name: 'PINK CLOUD',    col: 0xff2e9a, x: -5.8, z:  28 },
    { name: 'SOUL & STEEL',  col: 0x19e6ff, x:  5.8, z:  18 },
    { name: 'IRON RECEIPTS', col: 0xff3b5c, x: -5.8, z: -28 },
    { name: 'PINK CLOUD',    col: 0xff2e9a, x:  5.8, z: -40 },
  ];
  function bannerTex(name, col) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const hex = '#' + col.toString(16).padStart(6, '0');
    g.fillStyle = '#0b0814';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = hex;
    g.fillRect(0, 0, 512, 18);
    g.fillRect(0, 238, 512, 18);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = hex;
    g.shadowBlur = 18;
    g.fillStyle = '#ffffff';
    g.font = '800 54px system-ui';
    g.fillText(name, 256, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  for (const f of factions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.2, 8), frameMat);
    pole.position.set(f.x, 3.1, f.z); world.add(pole);
    const tex = bannerTex(f.name, f.col);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.08),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide })
    );
    flag.position.set(f.x + 1.12, 5.4, f.z);
    world.add(flag);
    const back = flag.clone();
    back.rotation.y = Math.PI;
    back.position.z = f.z - 0.02;
    world.add(back);
  }

  // --- 3. PHYSICAL PLUSHIE LOOT DROPS (bounce on ground, glow, magnet pickup -> +10 MAT, no cash print) ---
  const plushColors = [0xff5fa2, 0x19e6ff, 0xffd23f, 0xb79aff, 0xff85c0];
  const plushBodyGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const plushEarGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const ringGeo = new THREE.RingGeometry(0.32, 0.44, 16);

  function spawnPlushie(pos, count = 2) {
    for (let i = 0; i < count; i++) {
      const col = plushColors[Math.floor(Math.random() * plushColors.length)];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.78 });
      const g = new THREE.Group();
      const body = new THREE.Mesh(plushBodyGeo, mat); body.position.y = 0.22; g.add(body);
      const earL = new THREE.Mesh(plushEarGeo, mat); earL.position.set(-0.14, 0.42, 0); g.add(earL);
      const earR = earL.clone(); earR.position.x = 0.14; g.add(earR);
      const glow = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
      g.position.set(pos.x + (Math.random() - 0.5) * 0.8, 0.9, pos.z + (Math.random() - 0.5) * 0.8);
      scene.add(g);
      drops.push({
        mesh: g,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, 4.2 + Math.random() * 2.5, (Math.random() - 0.5) * 4.5),
        val: 25,
        age: 0,
      });
    }
  }

  // Drop 4 starter collectible plushies right down the hero street so Pope sees them immediately!
  spawnPlushie(new THREE.Vector3(-1.4, 0.4, 22), 2);
  spawnPlushie(new THREE.Vector3( 1.6, 0.4, 15), 2);

  // --- 4. GORE / BLOOD SPLATTER & GROUND POOLS ---
  const goreGeo = new THREE.BoxGeometry(0.065, 0.065, 0.065);
  const goreMat = new THREE.MeshBasicMaterial({ color: 0xaa0018 });
  const poolGeo = new THREE.CircleGeometry(0.65, 12);
  const poolMat = new THREE.MeshBasicMaterial({ color: 0x6b0010, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });

  function spawnGore(pos, heavy = false) {
    const n = heavy ? 22 : 9;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(goreGeo, goreMat);
      m.position.set(pos.x, pos.y + (Math.random() * 0.6), pos.z);
      scene.add(m);
      gore.push({
        m,
        v: new THREE.Vector3((Math.random() - 0.5) * (heavy ? 7 : 4.2), 1.8 + Math.random() * (heavy ? 4.8 : 2.8), (Math.random() - 0.5) * (heavy ? 7 : 4.2)),
        t: 0.65 + Math.random() * 0.35,
      });
    }
    if (heavy) {
      const p = new THREE.Mesh(poolGeo, poolMat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(pos.x, 0.025, pos.z);
      p.scale.setScalar(0.75 + Math.random() * 0.85);
      scene.add(p);
      pools.push(p);
      if (pools.length > 24) scene.remove(pools.shift());
    }
  }

  // --- 5. CLEAN TOP-LEFT ACTION STRIP (One-Click RTS / BUILD / CLAN / PHONE — no hunting hotkeys!) ---
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:18px;top:36px;display:flex;gap:6px;z-index:6;pointer-events:auto';
  bar.innerHTML = [
    ['rts',   'RTS'],
    ['build', 'BUILD'],
    ['clan',  'CLAN'],
    ['phone', 'PHONE'],
  ].map(([id, lbl]) => `<button data-pc="${id}" style="background:rgba(16,10,28,.82);border:1px solid rgba(255,46,154,.65);color:#fff;padding:5px 10px;border-radius:8px;font:800 11px system-ui;cursor:pointer;letter-spacing:.6px">${lbl}</button>`).join('');
  document.body.appendChild(bar);

  // --- 6. CLAN / SET MANAGEMENT OVERLAY (rename set, recruit armed crew guard!) ---
  const clanEl = document.createElement('div');
  clanEl.style.cssText = 'position:fixed;left:18px;top:72px;width:236px;background:rgba(12,8,24,.90);border:1px solid rgba(255,46,154,.65);border-radius:12px;padding:12px;color:#fff;font:600 12px system-ui;display:none;z-index:11;box-shadow:0 12px 32px rgba(0,0,0,.6)';
  let clanName = state.clanName || 'PINK CLOUD SET';
  function renderClan(crewCount = 0) {
    clanEl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="color:#ff6ec0;letter-spacing:.6px">CLAN / SET</b><button data-cc="close" style="background:none;border:none;color:#fff;cursor:pointer;font-weight:800">✕</button></div>
      <div style="margin-bottom:8px;opacity:.9">Set: <b>${clanName}</b> · Turf: <b>${state.turfPct || 15}%</b></div>
      <div style="margin-bottom:8px;opacity:.8">Active Crew: <b>${crewCount}</b> members</div>
      <button data-cc="recruit" style="width:100%;margin-bottom:6px;background:#ff2e9a;border:none;color:#fff;padding:7px;border-radius:8px;font:800 11px system-ui;cursor:pointer">RECRUIT GUARD ($60)</button>
      <button data-cc="rally" style="width:100%;margin-bottom:6px;background:rgba(25,230,255,.22);border:1px solid #19e6ff;color:#fff;padding:7px;border-radius:8px;font:800 11px system-ui;cursor:pointer">RALLY SQUAD HERE [G]</button>
      <button data-cc="drop" style="width:100%;background:rgba(255,210,63,.2);border:1px solid #ffd23f;color:#fff;padding:7px;border-radius:8px;font:800 11px system-ui;cursor:pointer">DROP PLUSHIE CRATE ($30)</button>`;
  }
  document.body.appendChild(clanEl);

  return {
    drops,
    spawnPlushie,
    spawnGore,
    bar,
    clanEl,
    toggleClan(crewCount = 0) {
      const open = clanEl.style.display === 'none';
      clanEl.style.display = open ? 'block' : 'none';
      if (open) renderClan(crewCount);
      return open;
    },
    renderClan,
    update(dt, playerPos) {
      // Animate bouncing & magnetic plushie drops
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.age += dt;
        d.vel.y -= 14 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        if (d.mesh.position.y < 0.02) {
          d.mesh.position.y = 0.02;
          d.vel.y = Math.abs(d.vel.y) > 0.8 ? -d.vel.y * 0.42 : 0;
          d.vel.x *= 0.72; d.vel.z *= 0.72;
        }
        d.mesh.rotation.y += dt * 2.4;
        const dist = d.mesh.position.distanceTo(playerPos);
        if (dist < 2.2) {
          state.mat = (state.mat || 0) + 10;
          saveState(state);
          toast('PLUSHIE COLLECTED · +10 MAT');
          if (onUpdateHud) onUpdateHud();
          scene.remove(d.mesh);
          drops.splice(i, 1);
        }
      }
      // Update flying gore particles
      for (let i = gore.length - 1; i >= 0; i--) {
        const g = gore[i]; g.t -= dt;
        g.v.y -= 13 * dt; g.m.position.addScaledVector(g.v, dt);
        if (g.m.position.y < 0.03) { g.m.position.y = 0.03; g.v.set(0, 0, 0); }
        if (g.t <= 0) { scene.remove(g.m); gore.splice(i, 1); }
      }
    },
  };
}
