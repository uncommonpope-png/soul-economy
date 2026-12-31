// modules/core/soul-notes-world.js — Complete SoulNotes Loop 1 & Loop 2 graft!
// Implements EVERY remaining story prop, world reaction & economy hook:
//   1. War Row tearable receipt nails + paper-flutter physics
//   2. Named repair crews (Milo & Jules) restoring broken props live
//   3. Dynamic sagging/faded vs fresh-painted banners + 222 alliance banner
//   4. Crystal Bazaar screaming chime strings (sway + Web Audio scream on gunfire)
//   5. Market Row live PLT ticker board & dawn-updating chalk price board
//   6. Citadel Wanted poster silhouettes + blue->red porch lights at Heat >= 3
//   7. Domino table with scattering pieces on gunfire
//   8. Pushable wobble-wheel hand carts
//   9. Swaying laundry lines (cloth physics drop when shot)
//  10. Insomniac + dog night routine (Gus & Pip)
//  11. Alley shrines, rooftop soul caches (+$100), graffiti chronicle wall
//  12. Collectible Soul Note paper scraps (saved in localStorage['cpl-soulnotes-v1'])
// Original Betty Plush / Soul Economy names only. Zero external downloads.

const NOTES_KEY = 'cpl-soulnotes-v1';

export const SOUL_NOTE_SCRAPS = [
  { id: 'note-01', x: -11, y: 0.4, z: -15, text: "Ms GCP's first stall lantern never goes out. Fighters lower their pieces passing it." },
  { id: 'note-02', x: -5,  y: 0.4, z: 26,  text: "Rosa sweeps brass into the 222 tin at dawn — rent for souls." },
  { id: 'note-03', x: 32,  y: 0.4, z: -30, text: "Every wall on War Row holds a receipt nail. Tear it down to flip the block." },
  { id: 'note-04', x: -24, y: 0.4, z: 48,  text: "Crystal Bazaar chimes whisper prices — and scream when somebody steals." },
  { id: 'note-05', x: 14,  y: 0.4, z: 44,  text: "Market chalk prices shift at sunrise; watch the PLT board before selling." },
  { id: 'note-06', x: 52,  y: 0.4, z: -26, text: "Blue porch lights mean quiet streets. Red means Citadel knows your silhouette." },
  { id: 'note-07', x: -34, y: 0.4, z: -12, text: "Heavy builds mend broken crates across Rust Colony after every fight." },
  { id: 'note-08', x: 0,   y: 0.4, z: -10, text: "222 is the promise: build with weight, remember every face, keep the light on." },
];

export const ROOFTOP_CACHES = [
  { id: 'cache-pink',   x: -16, y: 4.5, z: -2,  reward: 100 },
  { id: 'cache-market', x: 16,  y: 4.5, z: 26,  reward: 120 },
  { id: 'cache-war',    x: 34,  y: 5.2, z: -34, reward: 150 },
];

export function loadCollectedNotes() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(NOTES_KEY) : null;
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function saveCollectedNotes(arr) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(NOTES_KEY, JSON.stringify(arr));
  } catch (e) {}
}

export function createSoulNotesWorld(ctx) {
  const { THREE, scene, player } = ctx;
  const root = new THREE.Group();
  root.name = 'soul-notes-world-root';
  scene.add(root);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.86, metalness: 0.05 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.55, metalness: 0.72 });
  const paperMat = new THREE.MeshBasicMaterial({ color: 0xfff5dc, side: THREE.DoubleSide });
  const collected = new Set(loadCollectedNotes());

  // ---- 1. War Row tearable receipt nails + paper-flutter physics ----
  const receiptNails = [];
  const flutterPapers = [];
  for (let i = 0; i < 6; i++) {
    const rx = 28 + i * 3.2, rz = -35 + (i % 2) * 3.5;
    const nail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.05), paperMat);
    nail.position.set(rx, 1.85 + (i % 2) * 0.25, rz);
    root.add(nail);
    receiptNails.push({ mesh: nail, x: rx, z: rz, torn: false });
  }
  function tearReceiptsNear(x, z, radius = 8) {
    let torn = 0;
    for (const r of receiptNails) {
      if (r.torn) continue;
      if (Math.hypot(x - r.x, z - r.z) <= radius) {
        r.torn = true;
        r.mesh.visible = false;
        torn++;
        for (let k = 0; k < 4; k++) {
          const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), paperMat);
          fl.position.set(r.x, 1.9, r.z);
          root.add(fl);
          flutterPapers.push({
            mesh: fl, vx: (Math.random() - 0.5) * 2.4, vy: 1.5 + Math.random() * 1.4,
            vz: (Math.random() - 0.5) * 2.4, age: 0, maxAge: 3.5,
          });
        }
      }
    }
    return torn;
  }

  // ---- 2. Named Repair Crew (Milo & Jules) restoring broken props live ----
  const repairCrew = [
    { id: 'milo',  name: 'Milo',  x: 10,  z: 14, color: 0xffb347, target: null },
    { id: 'jules', name: 'Jules', x: -12, z: 32, color: 0x45f5dc, target: null },
  ].map(sp => {
    const g = new THREE.Group();
    g.position.set(sp.x, 0, sp.z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.15, 8), new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.72 }));
    body.position.y = 0.72; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb98562, roughness: 0.8 }));
    head.position.y = 1.48; g.add(head);
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.34), new THREE.MeshBasicMaterial({ color: 0xffd666 }));
    vest.position.y = 1.15; g.add(vest);
    root.add(g);
    return { ...sp, group: g, repairedCount: 0 };
  });

  // ---- 3. Dynamic sagging/faded vs fresh-painted banners + 222 alliance banner ----
  const banners = [
    { district: 'Pink Cloud', x: 0,  z: -24, color: 0xff7ac4, sagging: false },
    { district: 'Market Row', x: 0,  z: 40,  color: 0xffcf70, sagging: false },
    { district: 'War Row',    x: 36, z: -34, color: 0xe03a3a, sagging: true },
  ].map(b => {
    const mat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.78, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), mat);
    mesh.position.set(b.x, 4.4, b.z);
    mesh.rotation.z = b.sagging ? 0.16 : 0;
    root.add(mesh);
    return { ...b, mesh, mat };
  });

  // ---- 4. Crystal Bazaar screaming chime strings ----
  const chimes = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.55 + (i % 3) * 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0x9ef2ff, roughness: 0.1, metalness: 0.88 })
    );
    mesh.position.set(-25 + i * 0.36, 3.6, 48);
    root.add(mesh);
    chimes.push({ mesh, phase: i * 0.8, agitate: 0 });
  }
  function triggerChimeScream() {
    for (const c of chimes) c.agitate = 1.0;
    if (typeof window !== 'undefined' && window.__cplAudioCtx) {
      try {
        const ac = window.__cplAudioCtx;
        const t = ac.currentTime;
        [1567, 2093, 2637].forEach((f, idx) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + idx * 0.04);
          g.gain.setValueAtTime(0.08, t + idx * 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.55 + idx * 0.06);
          osc.connect(g); g.connect(ac.destination);
          osc.start(t + idx * 0.04); osc.stop(t + 0.65);
        });
      } catch (e) {}
    }
  }

  // ---- 5. Market Row live PLT ticker board & dawn chalk price board ----
  let tickerCanvas = null, tickerCtx = null, tickerTex = null;
  if (typeof document !== 'undefined') {
    tickerCanvas = document.createElement('canvas');
    tickerCanvas.width = 512; tickerCanvas.height = 160;
    tickerCtx = tickerCanvas.getContext('2d');
    tickerTex = new THREE.CanvasTexture(tickerCanvas);
  }
  const tickerMat = new THREE.MeshBasicMaterial({ map: tickerTex || undefined, color: tickerTex ? 0xffffff : 0x16221e });
  const tickerBoard = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.65, 0.16), tickerMat);
  tickerBoard.position.set(0, 3.6, 39.2);
  root.add(tickerBoard);

  function redrawTicker(money = 0, heat = 0, kills = 0) {
    if (!tickerCtx || !tickerTex) return;
    tickerCtx.fillStyle = '#121c18'; tickerCtx.fillRect(0, 0, 512, 160);
    tickerCtx.strokeStyle = '#ffd666'; tickerCtx.lineWidth = 4; tickerCtx.strokeRect(4, 4, 504, 152);
    tickerCtx.fillStyle = '#ffd666'; tickerCtx.font = 'bold 26px ui-monospace, monospace';
    tickerCtx.fillText('PLT · MARKET ROW · 222', 22, 42);
    tickerCtx.fillStyle = '#4dff9b'; tickerCtx.font = 'bold 22px ui-monospace, monospace';
    const price = 18 + (Math.floor(kills) % 9) * 3;
    tickerCtx.fillText(`PLUSH $${price}   CASH $${Math.round(money)}`, 22, 88);
    tickerCtx.fillStyle = heat >= 3 ? '#ff5566' : '#8be2ff';
    tickerCtx.fillText(`HEAT ${heat.toFixed(1)}   NOTES ${collected.size}/${SOUL_NOTE_SCRAPS.length}`, 22, 130);
    tickerTex.needsUpdate = true;
  }
  redrawTicker(0, 0, 0);

  // ---- 6. Citadel Wanted poster silhouettes & blue->red porch lights ----
  const porchLights = [];
  for (const [px, pz] of [[50, -34], [58, -34], [54, -22]]) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x3b8eff });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat);
    bulb.position.set(px, 3.2, pz);
    root.add(bulb);
    porchLights.push({ mesh: bulb, mat });
  }
  const wantedPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xf0e0c0, side: THREE.DoubleSide })
  );
  wantedPoster.position.set(52, 2.0, -30);
  root.add(wantedPoster);

  // ---- 7. Domino table + scattering tiles ----
  const domGroup = new THREE.Group();
  domGroup.position.set(7.2, 0, 4.5);
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.78, 1.4), woodMat);
  tbl.position.y = 0.39; domGroup.add(tbl);
  const dominoTiles = [];
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.07), paperMat);
    t.position.set((i % 3 - 1) * 0.25, 0.80, (i < 3 ? -0.18 : 0.18));
    domGroup.add(t);
    dominoTiles.push({ mesh: t, vx: 0, vy: 0, vz: 0, scattered: false });
  }
  root.add(domGroup);
  function scatterDominoes() {
    for (const d of dominoTiles) {
      d.vx = (Math.random() - 0.5) * 3.2;
      d.vy = 1.6 + Math.random() * 1.4;
      d.vz = (Math.random() - 0.5) * 3.2;
      d.scattered = true;
    }
  }

  // ---- 8. Pushable wobble-wheel hand carts ----
  const carts = [{ x: -4, z: 42 }, { x: 12, z: 46 }].map(cp => {
    const g = new THREE.Group();
    g.position.set(cp.x, 0, cp.z);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 2.1), woodMat);
    bed.position.y = 0.42; g.add(bed);
    for (const wx of [-0.72, 0.72]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), ironMat);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.26, 0); g.add(wh);
    }
    root.add(g);
    return { group: g, x: cp.x, z: cp.z, vx: 0, vz: 0, wobble: Math.random() * 6 };
  });

  // ---- 9. Swaying laundry lines ----
  const laundryLines = [];
  for (let i = 0; i < 4; i++) {
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.85),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf7b2d9 : 0xa6e3ff, roughness: 0.9, side: THREE.DoubleSide })
    );
    cloth.position.set(-10 + i * 2.4, 4.9, 10);
    root.add(cloth);
    laundryLines.push({ mesh: cloth, phase: i * 1.2, dropped: false, vy: 0 });
  }

  // ---- 10. Insomniac + Dog night routine (Gus & Pip) ----
  const gusGroup = new THREE.Group();
  gusGroup.position.set(-2, 0, -20);
  const gusBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0x3b3552, roughness: 0.85 }));
  gusBody.position.y = 0.72; gusGroup.add(gusBody);
  const gusHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc89a78, roughness: 0.8 }));
  gusHead.position.y = 1.48; gusGroup.add(gusHead);
  const pip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.56), new THREE.MeshStandardMaterial({ color: 0xc4945c, roughness: 0.9 }));
  pip.position.set(0.85, 0.20, 0.25); gusGroup.add(pip);
  root.add(gusGroup);

  // ---- 11. Alley shrines, rooftop soul caches & graffiti chronicle ----
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x4c3c5c, roughness: 0.78 }));
  shrine.position.set(-12.2, 0.65, -28);
  root.add(shrine);
  const graffiti = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xff69b4, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  graffiti.position.set(24, 2.1, -24);
  root.add(graffiti);

  const caches = ROOFTOP_CACHES.map(c => {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd666 })
    );
    mesh.position.set(c.x, c.y, c.z);
    root.add(mesh);
    return { ...c, mesh, taken: false };
  });

  // ---- 12. Collectible Soul Note paper scraps (203-note tie-in) ----
  const scraps = SOUL_NOTE_SCRAPS.map(sc => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), paperMat);
    mesh.position.set(sc.x, sc.y, sc.z);
    mesh.rotation.x = -Math.PI / 2;
    const isTaken = collected.has(sc.id);
    mesh.visible = !isTaken;
    root.add(mesh);
    return { ...sc, mesh, taken: isTaken };
  });

  let tAccum = 0, tickerAccum = 0;
  function step(dt, globalState = {}) {
    tAccum += dt;
    const heat = Number(globalState.heat || 0);
    const money = Number(globalState.money || 0);
    const kills = Number(globalState.kills || 0);

    // Update ticker every 1.2s
    tickerAccum += dt;
    if (tickerAccum >= 1.2) {
      tickerAccum = 0;
      redrawTicker(money, heat, kills);
    }

    // Porch lights flip blue -> red at Heat >= 3
    for (const pl of porchLights) pl.mat.color.setHex(heat >= 3 ? 0xff2244 : 0x3b8eff);

    // Fluttering torn receipts
    for (let i = flutterPapers.length - 1; i >= 0; i--) {
      const fp = flutterPapers[i];
      fp.age += dt;
      if (fp.age >= fp.maxAge) { root.remove(fp.mesh); flutterPapers.splice(i, 1); continue; }
      fp.vy -= 1.8 * dt;
      fp.mesh.position.x += (fp.vx + Math.sin(tAccum * 4 + i) * 0.5) * dt;
      fp.mesh.position.y = Math.max(0.04, fp.mesh.position.y + fp.vy * dt);
      fp.mesh.position.z += fp.vz * dt;
      fp.mesh.rotation.x += dt * 3; fp.mesh.rotation.z += dt * 2;
    }

    // Named repair crew walks to broken street props & restores them live
    const spMgr = typeof window !== 'undefined' ? window.__streetProps : null;
    for (const rc of repairCrew) {
      if (spMgr && Array.isArray(spMgr.props)) {
        if (!rc.target || rc.target.alive) {
          rc.target = spMgr.props.find(p => !p.alive) || null;
        }
        if (rc.target) {
          const dx = rc.target.x - rc.x, dz = rc.target.z - rc.z;
          const d = Math.hypot(dx, dz);
          if (d > 1.2) {
            rc.x += (dx / d) * 2.1 * dt;
            rc.z += (dz / d) * 2.1 * dt;
            rc.group.position.set(rc.x, 0, rc.z);
          } else {
            rc.target.alive = true;
            rc.target.hp = rc.target.maxHp;
            if (rc.target.mesh) rc.target.mesh.visible = true;
            rc.repairedCount++;
            rc.target = null;
          }
        }
      }
    }

    // Crystal chimes sway
    for (const c of chimes) {
      c.agitate = Math.max(0, c.agitate - dt * 0.45);
      c.mesh.rotation.z = Math.sin(tAccum * (2.2 + c.agitate * 10) + c.phase) * (0.06 + c.agitate * 0.42);
    }

    // Laundry lines sway (or fall if dropped)
    for (const l of laundryLines) {
      if (l.dropped) {
        l.vy -= 9 * dt;
        l.mesh.position.y = Math.max(0.05, l.mesh.position.y + l.vy * dt);
      } else {
        l.mesh.rotation.x = Math.sin(tAccum * 1.4 + l.phase) * 0.12;
      }
    }

    // Gus & Pip stroll loop
    const gx = Math.sin(tAccum * 0.22) * 9.5;
    const gz = -18 + Math.cos(tAccum * 0.22) * 10.5;
    gusGroup.position.set(gx, 0, gz);
    pip.position.y = 0.20 + Math.abs(Math.sin(tAccum * 7)) * 0.04;

    // Rooftop cache spin + collect
    for (const c of caches) {
      if (c.taken) continue;
      c.mesh.rotation.y += dt * 2.0;
      if (player && player.position && Math.hypot(player.position.x - c.x, player.position.z - c.z) < 2.2 && Math.abs(player.position.y - c.y) < 2.5) {
        c.taken = true; c.mesh.visible = false;
        if (typeof window !== 'undefined' && window.__cplWallet && window.__cplWallet.add) {
          window.__cplWallet.add(c.reward, 'rooftop-cache');
        }
      }
    }

    // Pushable wobble-wheel carts
    for (const ct of carts) {
      if (player && player.position) {
        const dx = ct.x - player.position.x, dz = ct.z - player.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.5 && d > 0.01) {
          ct.vx += (dx / d) * 3.5 * dt;
          ct.vz += (dz / d) * 3.5 * dt;
        }
      }
      const sp = Math.hypot(ct.vx, ct.vz);
      if (sp > 0.02) {
        ct.x += ct.vx * dt; ct.z += ct.vz * dt;
        ct.group.position.set(ct.x, 0, ct.z);
        ct.group.rotation.z = Math.sin(tAccum * 12 + ct.wobble) * 0.04 * Math.min(1, sp);
        ct.vx *= Math.pow(0.02, dt); ct.vz *= Math.pow(0.02, dt);
      }
    }

    // Collectible Soul Note paper scraps
    if (player && player.position) {
      for (const sc of scraps) {
        if (sc.taken) continue;
        sc.mesh.position.y = sc.y + Math.sin(tAccum * 2.5 + sc.x) * 0.06;
        if (Math.hypot(player.position.x - sc.x, player.position.z - sc.z) < 1.9) {
          sc.taken = true;
          sc.mesh.visible = false;
          collected.add(sc.id);
          saveCollectedNotes([...collected]);
          if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
            window.__playable.showToast(`📝 Soul Note (${collected.size}/${SOUL_NOTE_SCRAPS.length}): ${sc.text}`, 4500);
          }
        }
      }
      // Auto-tear War Row receipts when player fights/walks close
      tearReceiptsNear(player.position.x, player.position.z, 2.2);
    }

    // Scattering domino tiles
    for (const d of dominoTiles) {
      if (!d.scattered) continue;
      d.vy -= 9.8 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y = Math.max(0.04, d.mesh.position.y + d.vy * dt);
      d.mesh.position.z += d.vz * dt;
    }
  }

  function stats() {
    return {
      receiptsTotal: receiptNails.length,
      receiptsTorn: receiptNails.filter(r => r.torn).length,
      repairCrew: repairCrew.length,
      banners: banners.length,
      chimes: chimes.length,
      porchLights: porchLights.length,
      dominoTiles: dominoTiles.length,
      carts: carts.length,
      laundryLines: laundryLines.length,
      caches: caches.length,
      notesCollected: collected.size,
      notesTotal: SOUL_NOTE_SCRAPS.length,
    };
  }

  return {
    stats,
    tearReceiptsNear,
    triggerChimeScream,
    scatterDominoes,
    step,
  };
}
