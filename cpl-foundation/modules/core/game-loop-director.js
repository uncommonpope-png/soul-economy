// modules/core/game-loop-director.js — Phase 1 Core Loop & Objective Director
// Connects playable-game.js + eye brains + turf capture + dynamic plushie selling
// + real 3D objective sky beacon + 3D turf flags + hired 3D allies + top-center HUD pill.
// Runs on the unified single rAF loop (window.__cplRegisterTick) — zero extra rAFs.

const SAVE_KEY = 'cpl-empire-v1';

// Main-city capturable turf blocks (match playable-game.js district names exactly)
export const TURF_BLOCKS = [
  { id: 'war-row',  district: 'War Row',             x: 38,  z: -32, color: 0xe01f2e, css: '#ff3344', income: 40, neededKills: 3, radius: 22 },
  { id: 'rust',     district: 'Rust Colony',         x: -78, z: -72, color: 0xff5a1f, css: '#ff5a1f', income: 45, neededKills: 3, radius: 20 },
  { id: 'crystal',  district: 'Crystal Bazaar',      x: 78,  z: -72, color: 0x19c8ff, css: '#19c8ff', income: 45, neededKills: 3, radius: 20 },
  { id: 'garden',   district: 'Garden Dome',         x: -78, z: 72,  color: 0x33ff73, css: '#33ff73', income: 45, neededKills: 3, radius: 20 },
  { id: 'matrix',   district: 'Pink Matrix Quarter', x: 78,  z: 72,  color: 0xff1493, css: '#ff1493', income: 50, neededKills: 3, radius: 20 },
];

const MARKET_CENTER = { x: 0, z: 49, radius: 26 };
const PINK_COLOR = 0xff2e88;
const CREW_HIRE_COST = 100;
const INCOME_INTERVAL = 30; // seconds per passive turf payout

function defaultState() {
  return {
    enteredMarket: false,
    kills: 0,
    soldUnits: 0,
    soldCash: 0,
    crewHired: 0,
    captured: [],       // array of TURF_BLOCKS ids
    blockKills: {},     // id -> count
  };
}

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') {
      return { ...defaultState(), ...s, captured: Array.isArray(s.captured) ? s.captured : [], blockKills: s.blockKills || {} };
    }
  } catch (e) {
    if (window.__cplLogError) window.__cplLogError('director.load', e);
  }
  return defaultState();
}

function saveState(st) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...st, updatedAt: Date.now() }));
  } catch (e) {
    if (window.__cplLogError) window.__cplLogError('director.save', e);
  }
}

export function installCoreLoopDirector({ THREE, scene, camera, player }) {
  if (window.__cplDirector) return window.__cplDirector;

  const st = loadState();
  const root = new THREE.Group();
  root.name = 'core-loop-director';
  scene.add(root);

  // Dynamic economy demand (same pattern as eye/economy-brain.js)
  const eco = { basePrice: 12, demand: 1.0, floor: 0.4, perUnit: 0.015, recoverPerSec: 0.008, farBonus: 0.5 };
  let incomeTimer = 0;
  let captureProgress = 0;
  let activeCapId = null;

  function inMarketRow() {
    return Math.abs(player.position.x) < 76 && Math.abs(player.position.z - MARKET_CENTER.z) < 16;
  }

  function quoteSupply(units) {
    const n = Math.max(0, Math.floor(units));
    const bonus = inMarketRow() ? eco.farBonus : 0;
    let d = eco.demand, total = 0;
    for (let i = 0; i < n; i++) {
      total += eco.basePrice * d * (1 + bonus);
      d = Math.max(eco.floor, d - eco.perUnit);
    }
    return { units: n, total: Math.round(total), atMarket: bonus > 0, demand: eco.demand, demandAfter: d, perUnit: n ? Math.round((total / n) * 10) / 10 : Math.round(eco.basePrice * eco.demand * (1 + bonus) * 10) / 10 };
  }

  function sellSupply(units) {
    const pg = window.__playable;
    const have = pg ? (pg.supply || 0) : 0;
    const n = Math.min(have, units == null ? have : Math.floor(units));
    if (n <= 0) return { ok: false, why: 'no-supply', have };
    const q = quoteSupply(n);
    if (pg && pg.consumeSupply && !pg.consumeSupply(n)) return { ok: false, why: 'consume-failed' };
    eco.demand = q.demandAfter;
    if (window.__cplWallet) window.__cplWallet.add(q.total, q.atMarket ? 'market-row-sale' : 'supply-sale');
    else if (pg && pg.state) pg.state.money += q.total;
    st.soldUnits += n;
    st.soldCash += q.total;
    saveState(st);
    flashMsg('💵 Sold ' + n + ' plushie' + (n === 1 ? '' : 's') + ' for $' + q.total + (q.atMarket ? ' (Market +50%!)' : ''));
    try {
      if (window.__eye && window.__eye.loop) {
        window.__eye.loop.emit('sale-complete', { units: n, total: q.total, atMarket: q.atMarket });
      }
    } catch (e) { if (window.__cplLogError) window.__cplLogError('director.eyeSale', e); }
    return { ok: true, ...q };
  }

  function hireCrew() {
    const w = window.__cplWallet;
    const pg = window.__playable;
    if (w && !w.spend(CREW_HIRE_COST, 'crew-hire')) {
      flashMsg('Need $' + CREW_HIRE_COST + ' to hire crew (sell plushies!)');
      return { ok: false, why: 'insufficient-funds', cost: CREW_HIRE_COST };
    }
    if (!w && pg && pg.state) {
      if (pg.state.money < CREW_HIRE_COST) return { ok: false, why: 'insufficient-funds' };
      pg.state.money -= CREW_HIRE_COST;
    }
    st.crewHired++;
    saveState(st);
    // Sync into crew-foundation ledger when available (best effort, never blocks spawn)
    try {
      const crew = window.__crewApp || window.__crew;
      if (crew && crew.hire) crew.hire('ally-' + st.crewHired, { skill: 30 });
    } catch (e) { if (window.__cplLogError) window.__cplLogError('director.crewLedger', e); }
    if (pg && pg.spawnAlly) pg.spawnAlly('Ally #' + st.crewHired);
    flashMsg('🪖 Hired Crew Ally #' + st.crewHired + ' — following & fighting beside you!');
    return { ok: true, crewHired: st.crewHired };
  }

  function isBlockCaptured(districtOrId) {
    if (!districtOrId) return false;
    const b = TURF_BLOCKS.find(x => x.id === districtOrId || x.district === districtOrId);
    return b ? st.captured.includes(b.id) : false;
  }

  function captureBlock(b) {
    if (!b || st.captured.includes(b.id)) return false;
    st.captured.push(b.id);
    saveState(st);
    updateFlagVisual(b.id, true);
    if (window.__cplWallet) window.__cplWallet.add(150, 'capture:' + b.id);
    try {
      if (window.__eye && window.__eye.faction) window.__eye.faction.captureTurf('pink', b.district);
    } catch (e) { if (window.__cplLogError) window.__cplLogError('director.eyeCapture', e); }
    flashMsg('🏴 CAPTURED ' + b.district + '! +$150 bonus · +$' + b.income + '/30s · enemies cleared!');
    return true;
  }

  // ---- 3D Objective Sky Beacon ----
  const beacon = new THREE.Group();
  beacon.name = 'objective-beacon';
  const beamGeo = new THREE.CylinderGeometry(0.45, 1.3, 68, 12, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 34;
  beacon.add(beam);
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.5, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd700, wireframe: false })
  );
  diamond.position.y = 7;
  beacon.add(diamond);
  const bRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.18, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff })
  );
  bRing.rotation.x = Math.PI / 2;
  bRing.position.y = 0.2;
  beacon.add(bRing);
  root.add(beacon);

  // ---- 3D Turf Flags & Ground Rings for all 5 main-city blocks ----
  const flagVisuals = new Map();
  const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 11, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6, roughness: 0.3 });
  const bannerGeo = new THREE.BoxGeometry(4.2, 2.2, 0.12);
  for (const b of TURF_BLOCKS) {
    const fg = new THREE.Group();
    fg.position.set(b.x, 0, b.z);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 5.5;
    fg.add(pole);
    const isCap = st.captured.includes(b.id);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: isCap ? PINK_COLOR : b.color,
      emissive: isCap ? PINK_COLOR : b.color,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(2.1, 9.6, 0);
    fg.add(banner);
    const ringGeo = new THREE.TorusGeometry(b.radius * 0.55, 0.22, 8, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: isCap ? PINK_COLOR : b.color, transparent: true, opacity: 0.65 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    fg.add(ring);
    root.add(fg);
    flagVisuals.set(b.id, { group: fg, banner, bannerMat, ringMat, baseColor: b.color });
  }

  function updateFlagVisual(id, captured) {
    const v = flagVisuals.get(id);
    if (!v) return;
    const c = captured ? PINK_COLOR : v.baseColor;
    v.bannerMat.color.setHex(c);
    v.bannerMat.emissive.setHex(c);
    v.ringMat.color.setHex(c);
  }

  // ---- On-screen Top Objective Pill (minimal, non-blocking) ----
  const pill = document.createElement('div');
  pill.id = 'cpl-obj-pill';
  pill.style.cssText =
    'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:10001;' +
    'background:rgba(10,6,26,.88);border:2px solid #2ee6c8;border-radius:16px;' +
    'padding:7px 12px;color:#fff;font:800 13px system-ui;display:flex;align-items:center;' +
    'gap:10px;max-width:92vw;box-shadow:0 4px 18px rgba(0,0,0,.45);backdrop-filter:blur(4px);' +
    'pointer-events:auto;flex-wrap:wrap;justify-content:center';
  const pillText = document.createElement('span');
  const pillDist = document.createElement('span');
  pillDist.style.cssText = 'color:#ffd700;font-weight:900;white-space:nowrap';
  const pillBtn = document.createElement('button');
  pillBtn.style.cssText =
    'display:none;padding:5px 10px;border-radius:10px;border:1.5px solid #ffd700;' +
    'background:rgba(255,46,136,.85);color:#fff;font:900 12px system-ui;cursor:pointer;white-space:nowrap';
  const pillToast = document.createElement('div');
  pillToast.style.cssText =
    'width:100%;text-align:center;color:#2ee6c8;font:700 11px system-ui;display:none';
  pill.appendChild(pillText);
  pill.appendChild(pillDist);
  pill.appendChild(pillBtn);
  pill.appendChild(pillToast);
  document.body.appendChild(pill);

  let msgTimer = 0;
  function flashMsg(txt) {
    pillToast.textContent = txt;
    pillToast.style.display = 'block';
    msgTimer = 4.2;
  }

  function currentObjective() {
    const pg = window.__playable;
    const supply = pg ? (pg.supply || 0) : 0;
    const nextBlock = TURF_BLOCKS.find(b => !st.captured.includes(b.id));

    if (!st.enteredMarket) {
      return { step: '1/5', title: 'Walk to Market Row', x: MARKET_CENTER.x, z: MARKET_CENTER.z, color: 0x00e5ff };
    }
    if (st.kills < 3) {
      return { step: '2/5', title: 'Defeat enemies (' + st.kills + '/3) & grab plushies', x: 38, z: -32, color: 0xff5a1f };
    }
    if (st.soldUnits < 1) {
      return {
        step: '3/5',
        title: supply > 0 ? ('Sell plushies at Market Row (' + supply + ' ready)') : 'Grab a plushie drop, then sell it',
        x: MARKET_CENTER.x, z: MARKET_CENTER.z, color: 0xffd700,
        action: supply > 0 ? { label: '💵 Sell ' + supply + ' (+$' + quoteSupply(supply).total + ')', fn: () => sellSupply(supply) } : null,
      };
    }
    if (st.captured.length < 1 && nextBlock) {
      const k = st.blockKills[nextBlock.id] || 0;
      const ready = k >= nextBlock.neededKills;
      return {
        step: '4/5',
        title: ready ? ('Stand in ' + nextBlock.district + ' ring to capture!') : ('Clear ' + nextBlock.district + ' (' + k + '/' + nextBlock.neededKills + ')'),
        x: nextBlock.x, z: nextBlock.z, color: ready ? PINK_COLOR : nextBlock.color,
      };
    }
    if (st.crewHired < 1) {
      const w = window.__cplWallet;
      const canBuy = w ? w.canAfford(CREW_HIRE_COST) : true;
      return {
        step: '5/5',
        title: 'Hire your first Crew Ally ($' + CREW_HIRE_COST + ')',
        x: 0, z: 6, color: 0x2ee6c8,
        action: canBuy ? { label: '🪖 Hire Crew ($' + CREW_HIRE_COST + ')', fn: () => hireCrew() } : null,
      };
    }
    if (nextBlock) {
      const k = st.blockKills[nextBlock.id] || 0;
      const extra = supply > 0 ? { label: '💵 Sell ' + supply + ' (+$' + quoteSupply(supply).total + ')', fn: () => sellSupply(supply) } : null;
      return {
        step: 'EMPIRE ' + st.captured.length + '/' + TURF_BLOCKS.length,
        title: (k >= nextBlock.neededKills ? 'Capture ' : 'Take ') + nextBlock.district + ' (' + k + '/' + nextBlock.neededKills + ')',
        x: nextBlock.x, z: nextBlock.z, color: PINK_COLOR,
        action: extra,
      };
    }
    return {
      step: '👑 EMPIRE WON',
      title: 'All ' + TURF_BLOCKS.length + ' blocks Pink · Crew ' + st.crewHired,
      x: 0, z: 6, color: 0xffd700,
      action: supply > 0 ? { label: '💵 Sell ' + supply + ' (+$' + quoteSupply(supply).total + ')', fn: () => sellSupply(supply) } : null,
    };
  }

  function arrowTo(tx, tz) {
    const dx = tx - player.position.x, dz = tz - player.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 4) return { dist: Math.round(dist), arrow: '●' };
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    const fAng = Math.atan2(fwd.x, fwd.z);
    const tAng = Math.atan2(dx, dz);
    let rel = tAng - fAng;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    // Screen-relative arrow: rel > 0 is left in right-handed Y-up when looking along fwd
    const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'];
    const idx = Math.round(((rel + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
    return { dist: Math.round(dist), arrow: arrows[idx] };
  }

  function onKill(f, byPlayer) {
    if (!f) return;
    // Bridge real kills straight into Eye brains event bus
    try {
      if (window.__eye && window.__eye.loop) {
        window.__eye.loop.emit('kill', {
          victimId: 'pg-' + f.seq + '-' + Math.floor(performance.now()),
          shooterId: byPlayer ? 'player' : 'npc',
          shooterFaction: byPlayer ? 'pink' : 'rival',
          victimFaction: (f.faction && f.faction.id) || 'receipts',
          x: f.x, z: f.z, lootCount: 4,
        });
      }
    } catch (e) { if (window.__cplLogError) window.__cplLogError('director.eyeKill', e); }

    if (byPlayer && f.kind !== 'civ' && f.kind !== 'ally') {
      st.kills++;
      // Credit kill to whichever turf block contains this fighter (or matches district)
      const b = TURF_BLOCKS.find(x => x.district === f.district || Math.hypot(f.x - x.x, f.z - x.z) < x.radius + 14);
      if (b && !st.captured.includes(b.id)) {
        st.blockKills[b.id] = (st.blockKills[b.id] || 0) + 1;
        if (st.blockKills[b.id] === b.neededKills) {
          flashMsg('✨ ' + b.district + ' cleared! Stand inside its glowing ring to capture!');
        }
      }
      saveState(st);
    }
  }

  function onSupplyPickup(n = 1) {
    try {
      if (window.__eye && window.__eye.loop) {
        window.__eye.loop.emit('loot-collect', { supply: n });
      }
    } catch (e) { if (window.__cplLogError) window.__cplLogError('director.eyeLoot', e); }
  }

  function reset() {
    Object.assign(st, defaultState());
    captureProgress = 0;
    activeCapId = null;
    eco.demand = 1.0;
    for (const b of TURF_BLOCKS) updateFlagVisual(b.id, false);
    saveState(st);
    flashMsg('♻ Empire objectives reset');
  }

  let uiAcc = 0;
  function tick(dt, time) {
    if (window.__bp && window.__bp.active) { pill.style.display = 'none'; return; }
    pill.style.display = 'flex';

    // Demand recovery
    eco.demand = Math.min(1, eco.demand + eco.recoverPerSec * dt);

    // Passive turf income payout
    if (st.captured.length > 0) {
      incomeTimer += dt;
      if (incomeTimer >= INCOME_INTERVAL) {
        incomeTimer = 0;
        const pay = TURF_BLOCKS.filter(b => st.captured.includes(b.id)).reduce((s, b) => s + b.income, 0);
        if (pay > 0 && window.__cplWallet) {
          window.__cplWallet.add(pay, 'turf-income');
          flashMsg('💰 Turf income +$' + pay + ' (' + st.captured.length + ' block' + (st.captured.length === 1 ? '' : 's') + ')');
        }
      }
    }

    // Track Market Row entry
    if (!st.enteredMarket && inMarketRow()) {
      st.enteredMarket = true;
      saveState(st);
      flashMsg('🛍 Market Row reached! Sell plushies here for +50%!');
    }

    // Check capture ring stand-in
    let capturing = null;
    for (const b of TURF_BLOCKS) {
      if (st.captured.includes(b.id)) continue;
      const dist = Math.hypot(player.position.x - b.x, player.position.z - b.z);
      const cleared = (st.blockKills[b.id] || 0) >= b.neededKills;
      if (cleared && dist <= b.radius) { capturing = b; break; }
    }
    if (capturing) {
      if (activeCapId !== capturing.id) { activeCapId = capturing.id; captureProgress = 0; }
      captureProgress += dt;
      if (captureProgress >= 2.5) {
        captureBlock(capturing);
        captureProgress = 0;
        activeCapId = null;
      }
    } else {
      captureProgress = Math.max(0, captureProgress - dt);
      if (captureProgress === 0) activeCapId = null;
    }

    // Animate beacon & flags
    const obj = currentObjective();
    beacon.position.set(obj.x, 0, obj.z);
    beamMat.color.setHex(obj.color);
    bRing.material.color.setHex(obj.color);
    beamMat.opacity = 0.16 + Math.sin(time * 2.5) * 0.08;
    diamond.rotation.y += dt * 1.8;
    diamond.position.y = 7 + Math.sin(time * 2.2) * 1.1;
    const rs = 1 + Math.sin(time * 2.5) * 0.12;
    bRing.scale.set(rs, rs, 1);

    for (const v of flagVisuals.values()) {
      v.banner.rotation.y = Math.sin(time * 2.1) * 0.12;
    }

    if (msgTimer > 0) {
      msgTimer -= dt;
      if (msgTimer <= 0) pillToast.style.display = 'none';
    }

    // Refresh HUD pill ~6x/sec (keeps DOM cheap)
    uiAcc += dt;
    if (uiAcc >= 0.16) {
      uiAcc = 0;
      const nav = arrowTo(obj.x, obj.z);
      if (capturing) {
        const pct = Math.min(100, Math.round((captureProgress / 2.5) * 100));
        pillText.textContent = '🏴 Capturing ' + capturing.district + ' ' + pct + '%';
        pillDist.textContent = 'HOLD';
        pillBtn.style.display = 'none';
      } else {
        pillText.textContent = obj.step + ' · ' + obj.title;
        pillDist.textContent = nav.arrow + ' ' + nav.dist + 'm';
        if (obj.action) {
          pillBtn.textContent = obj.action.label;
          pillBtn.style.display = 'inline-block';
          pillBtn.onclick = obj.action.fn;
        } else {
          pillBtn.style.display = 'none';
        }
      }
    }
  }

  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('core-loop-director', tick);
  }

  const api = {
    blocks: TURF_BLOCKS,
    state: st,
    eco,
    inMarketRow,
    quoteSupply,
    sellSupply,
    hireCrew,
    isBlockCaptured,
    onKill,
    onSupplyPickup,
    reset,
    currentObjective,
    audit: () => ({
      step: currentObjective().step,
      objective: currentObjective().title,
      kills: st.kills,
      soldUnits: st.soldUnits,
      soldCash: st.soldCash,
      crewHired: st.crewHired,
      captured: st.captured.slice(),
      demand: +eco.demand.toFixed(2),
      inMarketRow: inMarketRow(),
    }),
  };
  window.__cplDirector = api;
  return api;
}
