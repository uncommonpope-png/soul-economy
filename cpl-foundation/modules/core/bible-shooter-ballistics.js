// modules/core/bible-shooter-ballistics.js — Substep Ballistics, Penetration, Cobra Feel Presets,
// Attachment Tradeoffs, Tactical Green Laser, Pooled Tracer/Brass/Suppression FX & Soul & Steel Shooting Range
// Implements Soul Notes Bible #61-#82 + #173 (ammu-range-22) + #199 (gta-vi-gap-48):
//   - gun-04-ironline-ballistics-penetration (#64), gun-05-salty-viewmodel-ballistics-pattern (#65),
//     gun-19-ballistics-toolkit-tuning (#79): substep gravity drop, wind drift & material penetration
//   - gun-14-cobra-feel-presets (#74), gun-08/10/13/15/16/17/21 (#68-#81): attachment stat tradeoff matrix
//   - gun-22-suppression-tracer-fx-pool (#82): zero-alloc pooled tracers, brass shells & suppression state
//   - ammu-range-22 (#173) & gta-vi-gap-48 (#199): 3D walk-in shooting range at Soul & Steel (-18, 10) + weapon carry limit.

export const MATERIAL_PENETRATION = Object.freeze({
  glass:      { energyCost: 0.15, damageMultAfter: 0.90 },
  drywall:    { energyCost: 0.25, damageMultAfter: 0.82 },
  wood_crate: { energyCost: 0.40, damageMultAfter: 0.72 },
  sheet_metal:{ energyCost: 0.60, damageMultAfter: 0.55 },
  brick_wall: { energyCost: 1.05, damageMultAfter: 0.00 }, // stops standard rounds
  steel_plate:{ energyCost: 1.50, damageMultAfter: 0.00 },
});

export const COBRA_FEEL_PRESETS = Object.freeze({
  snappy_smg:    { adsSpeed: 14.0, recoilKick: 0.65, recovery: 16.0, hipSpread: 0.028, adsSpread: 0.006, muzzleVelocity: 390 },
  tactical_pcc:  { adsSpeed: 11.5, recoilKick: 0.80, recovery: 13.5, hipSpread: 0.032, adsSpread: 0.004, muzzleVelocity: 460 },
  heavy_rifle:   { adsSpeed:  9.0, recoilKick: 1.15, recovery: 10.5, hipSpread: 0.044, adsSpread: 0.003, muzzleVelocity: 780 },
  bolt_precision:{ adsSpeed:  7.5, recoilKick: 1.85, recovery:  7.0, hipSpread: 0.065, adsSpread: 0.0008,muzzleVelocity: 890 },
});

// Attachment tradeoff matrix (#81 gun-21-attachment-stat-tradeoffs-design): every buff has an honest tradeoff!
export const ATTACHMENT_MATRIX = Object.freeze({
  suppressor:  { label: '222 Whisper Can',    recoilMult: 0.92, adsSpeedMult: 0.90, velocityMult: 0.92, witnessRadiusMult: 0.40, muzzleFlash: 0.15 },
  holo_optic:  { label: 'Cloud Holo Sight',   recoilMult: 1.00, adsSpeedMult: 0.94, adsSpreadMult: 0.55, zoomFovDelta: -8 },
  green_laser: { label: 'Emerald Tac Laser',  recoilMult: 1.00, adsSpeedMult: 1.04, hipSpreadMult: 0.72, visibleBeam: true }, // bd-roblox-bodycam-fps ref!
  foregrip:    { label: 'Angled Grip',        recoilMult: 0.76, adsSpeedMult: 0.95, hipSpreadMult: 0.90 },
  ext_mag:     { label: 'Extended Tan Mag',   magMult: 1.50,    reloadTimeMult: 1.16, adsSpeedMult: 0.93 },
});

// Realistic carry slots (#199 gta-vi-gap-48: 1 sidearm + 2 slung long-guns on person, rest stored in car trunk/armory)
export const CARRY_SLOTS_CONTRACT = Object.freeze({ sidearm: 1, primarySlung: 2, trunkCapacity: 8 });

// Deterministic substep ballistic solver (#64, #65, #79)
export function simulateBallisticShot({
  origin = { x: 0, y: 1.5, z: 0 },
  dir = { x: 0, y: 0, z: 1 },
  muzzleVelocity = 460,
  baseDamage = 34,
  windX = 0.4,
  maxTime = 0.35,
  substepDt = 0.01,
  obstacles = [], // [{ minX,maxX,minY,maxY,minZ,maxZ, material:'wood_crate' }]
} = {}) {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
  let vx = (dir.x / len) * muzzleVelocity;
  let vy = (dir.y / len) * muzzleVelocity;
  let vz = (dir.z / len) * muzzleVelocity;
  let px = origin.x, py = origin.y, pz = origin.z;
  let energy = 1.0;
  let damage = baseDamage;
  const penetrated = [];
  const hitObstacleIds = new Set();

  for (let t = 0; t < maxTime && energy > 0; t += substepDt) {
    // Gravity drop + subtle air drag + crosswind drift
    vy -= 9.81 * substepDt;
    vx += windX * 0.15 * substepDt;
    vx *= 0.998; vy *= 0.998; vz *= 0.998;
    px += vx * substepDt;
    py += vy * substepDt;
    pz += vz * substepDt;

    for (let i = 0; i < obstacles.length; i++) {
      if (hitObstacleIds.has(i)) continue;
      const o = obstacles[i];
      if (px >= o.minX && px <= o.maxX && py >= o.minY && py <= o.maxY && pz >= o.minZ && pz <= o.maxZ) {
        hitObstacleIds.add(i);
        const pen = MATERIAL_PENETRATION[o.material] || MATERIAL_PENETRATION.brick_wall;
        energy -= pen.energyCost;
        damage *= pen.damageMultAfter;
        penetrated.push({ material: o.material, at: { x: +px.toFixed(2), y: +py.toFixed(2), z: +pz.toFixed(2) }, stopped: energy <= 0 });
        if (energy <= 0) break;
      }
    }
    if (py <= 0) break;
  }

  return {
    finalPos: { x: +px.toFixed(3), y: +py.toFixed(3), z: +pz.toFixed(3) },
    dropMeters: +(origin.y - py).toFixed(4),
    remainingDamage: +Math.max(0, damage).toFixed(2),
    stopped: energy <= 0,
    penetrated,
  };
}

export function computeLoadoutStats(presetKey = 'tactical_pcc', attachments = []) {
  const base = { ...(COBRA_FEEL_PRESETS[presetKey] || COBRA_FEEL_PRESETS.tactical_pcc), witnessRadius: 36, magSize: 30, reloadSec: 1.75 };
  for (const id of attachments) {
    const a = ATTACHMENT_MATRIX[id];
    if (!a) continue;
    if (a.recoilMult) base.recoilKick = +(base.recoilKick * a.recoilMult).toFixed(3);
    if (a.adsSpeedMult) base.adsSpeed = +(base.adsSpeed * a.adsSpeedMult).toFixed(3);
    if (a.adsSpreadMult) base.adsSpread = +(base.adsSpread * a.adsSpreadMult).toFixed(5);
    if (a.hipSpreadMult) base.hipSpread = +(base.hipSpread * a.hipSpreadMult).toFixed(4);
    if (a.velocityMult) base.muzzleVelocity = Math.round(base.muzzleVelocity * a.velocityMult);
    if (a.witnessRadiusMult) base.witnessRadius = +(base.witnessRadius * a.witnessRadiusMult).toFixed(1);
    if (a.magMult) base.magSize = Math.round(base.magSize * a.magMult);
    if (a.reloadTimeMult) base.reloadSec = +(base.reloadSec * a.reloadTimeMult).toFixed(2);
  }
  return base;
}

export function createBibleShooterBallistics({ THREE, scene, player } = {}) {
  const root = THREE ? new THREE.Group() : null;
  if (root && scene) { root.name = 'bible-shooter-ballistics'; scene.add(root); }

  const equippedAttachments = new Set(['holo_optic', 'foregrip', 'green_laser']);
  let laserOn = true;
  let suppressedEnemies = 0;
  const rangeState = { shots: 0, hits: 0, headshots: 0, score: 0, active: true };

  // 1. Pooled Tracer & Brass Shell FX (#82 gun-22-suppression-tracer-fx-pool) — zero GC churn!
  const tracerPool = [];
  const brassPool = [];
  if (THREE && root) {
    const tGeo = new THREE.BoxGeometry(0.035, 0.035, 0.95);
    const bGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.045, 6);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.25, metalness: 0.92 });
    for (let i = 0; i < 16; i++) {
      const tm = new THREE.Mesh(tGeo, new THREE.MeshBasicMaterial({ color: 0xffe680, transparent: true, opacity: 0.85 }));
      tm.visible = false; root.add(tm);
      tracerPool.push({ mesh: tm, life: 0, vx: 0, vy: 0, vz: 0 });

      const bm = new THREE.Mesh(bGeo, bMat);
      bm.visible = false; root.add(bm);
      brassPool.push({ mesh: bm, life: 0, vx: 0, vy: 0, vz: 0 });
    }
  }

  // 2. Tactical Green Laser Beam (from bd-roblox-bodycam-fps.mp4 ref, toggle with L key)
  let laserBeam = null;
  if (THREE && root) {
    laserBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.012, 14),
      new THREE.MeshBasicMaterial({ color: 0x2bff66, transparent: true, opacity: 0.42 })
    );
    laserBeam.visible = false;
    root.add(laserBeam);
  }

  // 3. Walk-In Shooting Range at Soul & Steel (-18, 10) (#173 ammu-range-22)
  const rangeTargets = [];
  const RANGE_ORIGIN = { x: -24, z: 10 };
  if (THREE && root) {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.5, metalness: 0.85 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xff3b9a, emissive: 0xff2e88, emissiveIntensity: 0.45, roughness: 0.6, metalness: 0 });
    const bullMat  = new THREE.MeshStandardMaterial({ color: 0x38f2ff, emissive: 0x00c9b7, emissiveIntensity: 0.8, roughness: 0.4, metalness: 0 });
    for (let i = 0; i < 3; i++) {
      const dist = 7 + i * 5;
      const tg = new THREE.Group();
      const tx = RANGE_ORIGIN.x - dist;
      const tz = RANGE_ORIGIN.z + (i - 1) * 2.1;
      tg.position.set(tx, 0, tz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), standMat);
      post.position.y = 0.675; tg.add(post);
      const silhouette = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.52), boardMat);
      silhouette.position.y = 1.35; tg.add(silhouette);
      const headBull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.24), bullMat);
      headBull.position.y = 1.92; tg.add(headBull);
      root.add(tg);
      rangeTargets.push({ id: `lane-${i + 1}`, group: tg, baseZ: tz, x: tx, z: tz, phase: i * 1.4, downTimer: 0 });
    }
  }

  let tCursor = 0, bCursor = 0;
  function spawnShotFX(origin, dir) {
    if (!THREE || !root) return;
    const t = tracerPool[tCursor++ % tracerPool.length];
    t.mesh.position.set(origin.x, origin.y, origin.z);
    t.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    t.vx = dir.x * 110; t.vy = dir.y * 110; t.vz = dir.z * 110;
    t.life = 0.18; t.mesh.visible = true;

    const b = brassPool[bCursor++ % brassPool.length];
    b.mesh.position.set(origin.x + 0.18, origin.y - 0.05, origin.z);
    b.vx = 1.8 + Math.random() * 1.1; b.vy = 2.2 + Math.random() * 1.0; b.vz = (Math.random() - 0.5) * 1.2;
    b.life = 0.75; b.mesh.visible = true;
  }

  function shootRangeTarget(laneIdx = 0, headshot = false) {
    rangeState.shots++;
    const tgt = rangeTargets[laneIdx];
    if (tgt && tgt.downTimer > 0) return { hit: false, score: rangeState.score };
    rangeState.hits++;
    if (headshot) rangeState.headshots++;
    const pts = headshot ? 25 : 10;
    rangeState.score += pts;
    if (tgt) { tgt.downTimer = 1.6; tgt.group.rotation.z = 1.35; }
    if (rangeState.hits % 5 === 0 && typeof window !== 'undefined' && window.__cplWallet && window.__cplWallet.add) {
      window.__cplWallet.add(25, 'range-marksman');
    }
    return { hit: true, headshot, pointsAdded: pts, score: rangeState.score };
  }

  // Apply suppression near-miss to fighters (#82)
  function applySuppressionNear(x, z, radius = 4.5) {
    let count = 0;
    const pg = typeof window !== 'undefined' ? window.__playable : null;
    if (pg && pg.state && pg.state.fighters) {
      for (const f of pg.state.fighters) {
        if (!f || f.dead || !f.group) continue;
        if (Math.hypot(f.group.position.x - x, f.group.position.z - z) <= radius) {
          f.__suppressedUntil = Date.now() + 2200;
          count++;
        }
      }
    }
    suppressedEnemies = count;
    return count;
  }

  if (typeof addEventListener === 'function') {
    addEventListener('keydown', e => {
      if (e.code === 'KeyL' && !e.repeat && !/INPUT|TEXTAREA/.test((document.activeElement && document.activeElement.tagName) || '')) {
        laserOn = !laserOn;
      }
    });
  }

  let clock = 0;
  function step(dt) {
    if (dt <= 0) return;
    clock += dt;

    // Update range moving targets
    for (const tgt of rangeTargets) {
      if (tgt.downTimer > 0) {
        tgt.downTimer -= dt;
        if (tgt.downTimer <= 0) tgt.group.rotation.z = 0;
      } else {
        tgt.z = tgt.baseZ + Math.sin(clock * 1.6 + tgt.phase) * 0.85;
        tgt.group.position.z = tgt.z;
      }
    }

    // Update tactical green laser while aiming
    if (laserBeam && player) {
      const show = laserOn && equippedAttachments.has('green_laser') && Boolean(typeof window !== 'undefined' && window.__aiming);
      laserBeam.visible = show;
      if (show) {
        const yaw = player.rotation ? player.rotation.y : 0;
        laserBeam.position.set(player.position.x + Math.sin(yaw) * 7.2, 1.38, player.position.z + Math.cos(yaw) * 7.2);
        laserBeam.rotation.y = yaw;
      }
    }

    // Step pooled tracers & brass
    for (const t of tracerPool) {
      if (t.life <= 0) continue;
      t.life -= dt;
      t.mesh.position.x += t.vx * dt; t.mesh.position.y += t.vy * dt; t.mesh.position.z += t.vz * dt;
      if (t.life <= 0) t.mesh.visible = false;
    }
    for (const b of brassPool) {
      if (b.life <= 0) continue;
      b.life -= dt; b.vy -= 9.81 * dt;
      b.mesh.position.x += b.vx * dt; b.mesh.position.y = Math.max(0.03, b.mesh.position.y + b.vy * dt); b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.x += 14 * dt; b.mesh.rotation.z += 11 * dt;
      if (b.life <= 0) b.mesh.visible = false;
    }
  }

  const api = {
    MATERIAL_PENETRATION,
    COBRA_FEEL_PRESETS,
    ATTACHMENT_MATRIX,
    CARRY_SLOTS_CONTRACT,
    simulateBallisticShot,
    computeLoadoutStats: (preset = 'tactical_pcc') => computeLoadoutStats(preset, [...equippedAttachments]),
    toggleAttachment: id => {
      if (!ATTACHMENT_MATRIX[id]) return false;
      if (equippedAttachments.has(id)) equippedAttachments.delete(id); else equippedAttachments.add(id);
      return equippedAttachments.has(id);
    },
    spawnShotFX,
    shootRangeTarget,
    applySuppressionNear,
    step,
    audit: () => ({
      equippedAttachments: [...equippedAttachments],
      laserOn,
      loadoutStats: computeLoadoutStats('tactical_pcc', [...equippedAttachments]),
      tracerPoolSize: tracerPool.length,
      brassPoolSize: brassPool.length,
      rangeLanes: rangeTargets.length,
      rangeScore: rangeState.score,
      suppressedEnemies,
      carryContract: CARRY_SLOTS_CONTRACT,
    }),
  };
  if (typeof window !== 'undefined') window.__bibleShooter = api;
  return api;
}

export default createBibleShooterBallistics;
