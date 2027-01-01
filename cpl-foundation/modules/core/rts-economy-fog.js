// modules/core/rts-economy-fog.js — #2 Fog of War + #3 Worker Economy v2 (Scrap +
// Build Menu + Timed Queue + Pop Cap) + #4 Counters, Stances & Town Bell!
// Original Betty Plush / Soul Economy names only. Zero external deps.
// Runs on single rAF tick via aaa-graphics.js; registered w/ window.__hudRegistry.

export const FOG_GRID = 20;
export const FOG_WORLD = 200; // covers [-100..+100] on X and Z

export const BUILDINGS = [
  { id: 'house',      name: 'Crew House',    cost: { cash: 80,  sup: 20, scr: 10 }, popAdd: 4, w: 3.8, h: 3.2, d: 3.4, color: 0x6b4e68 },
  { id: 'shop',       name: 'Corner Shop',   cost: { cash: 160, sup: 40, scr: 30 }, popAdd: 0, w: 4.8, h: 3.6, d: 4.0, color: 0x3b6e68 },
  { id: 'watchtower', name: 'Watchtower',    cost: { cash: 150, sup: 0,  scr: 50 }, popAdd: 0, w: 2.4, h: 6.2, d: 2.4, color: 0x5c5346 },
  { id: 'barricade',  name: 'Barricade',     cost: { cash: 40,  sup: 0,  scr: 25 }, popAdd: 0, w: 3.0, h: 1.3, d: 0.6, color: 0x484d56 },
];

export const UNIT_COUNTERS = {
  scout:    { beats: 'siege',    mult: 1.5, cost: { cash: 75,  sup: 15, scr: 0 },  trainSec: 6 },
  enforcer: { beats: 'scout',    mult: 1.5, cost: { cash: 120, sup: 20, scr: 10 }, trainSec: 9 },
  bruiser:  { beats: 'enforcer', mult: 1.5, cost: { cash: 180, sup: 25, scr: 20 }, trainSec: 12 },
  siege:    { beats: 'building', mult: 3.0, cost: { cash: 260, sup: 20, scr: 45 }, trainSec: 15 },
};

export function counterMultiplier(attackerClass, targetClass) {
  const spec = UNIT_COUNTERS[attackerClass];
  if (!spec) return 1.0;
  return spec.beats === targetClass ? spec.mult : 1.0;
}

export function createRTSEconomyFog(ctx = {}) {
  const { THREE, scene, player, camera } = ctx;
  const fog = new Uint8Array(FOG_GRID * FOG_GRID); // 0=unexplored, 1=explored, 2=visible

  const state = {
    scrap: 60,
    supply: 80,
    popUsed: 2,
    popCap: 8,
    stance: 'AGGRESSIVE', // AGGRESSIVE | DEFENSIVE | STAND
    townBellActive: false,
    buildMenuOpen: false,
    buildings: [], // { id, spec, x, z, hp, maxHp, mesh, fireT }
    trainQueue: [], // { unitType, timeLeft, totalSec }
  };

  function worldToCell(x, z) {
    const cx = Math.max(0, Math.min(FOG_GRID - 1, Math.floor(((x + FOG_WORLD / 2) / FOG_WORLD) * FOG_GRID)));
    const cz = Math.max(0, Math.min(FOG_GRID - 1, Math.floor(((z + FOG_WORLD / 2) / FOG_WORLD) * FOG_GRID)));
    return [cx, cz];
  }

  function revealCircle(x, z, radiusMeters = 28) {
    const rCells = Math.ceil((radiusMeters / FOG_WORLD) * FOG_GRID);
    const [cx, cz] = worldToCell(x, z);
    for (let dz = -rCells; dz <= rCells; dz++) {
      for (let dx = -rCells; dx <= rCells; dx++) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= FOG_GRID || nz >= FOG_GRID) continue;
        if (Math.hypot(dx, dz) <= rCells + 0.3) {
          fog[nz * FOG_GRID + nx] = 2;
        }
      }
    }
  }

  function fogAt(x, z) {
    const [cx, cz] = worldToCell(x, z);
    return fog[cz * FOG_GRID + cx];
  }

  function addScrap(amount = 10) {
    state.scrap = Math.max(0, state.scrap + Math.round(amount));
    return state.scrap;
  }

  function placeBuilding(buildingId, bx, bz) {
    const spec = BUILDINGS.find(b => b.id === buildingId);
    if (!spec) return { ok: false, reason: 'unknown' };
    if (state.supply < spec.cost.sup || state.scrap < spec.cost.scr) {
      return { ok: false, reason: 'resources' };
    }
    const w = typeof window !== 'undefined' ? window.__cplWallet : null;
    if (w && w.balance && w.balance() < spec.cost.cash) return { ok: false, reason: 'cash' };
    if (w && w.spend) w.spend(spec.cost.cash, 'build:' + spec.id);
    state.supply -= spec.cost.sup;
    state.scrap -= spec.cost.scr;
    state.popCap += spec.popAdd;

    let mesh = null;
    if (THREE && scene && THREE.Mesh) {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, spec.h, spec.d),
        new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.78, metalness: 0.2 })
      );
      mesh.position.set(bx, spec.h / 2, bz);
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.name = 'rts-bldg-' + spec.id;
      scene.add(mesh);
    }
    const rec = { id: spec.id, name: spec.name, x: bx, z: bz, hp: 200, maxHp: 200, mesh, fireT: 0 };
    state.buildings.push(rec);
    revealCircle(bx, bz, spec.id === 'watchtower' ? 38 : 26);
    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(`BUILT ${spec.name}${spec.popAdd ? ` (+${spec.popAdd} POP)` : ''}`, 2200);
    }
    return { ok: true, building: rec };
  }

  function queueUnit(unitType) {
    const spec = UNIT_COUNTERS[unitType];
    if (!spec) return { ok: false, reason: 'unknown' };
    if (state.popUsed >= state.popCap) return { ok: false, reason: 'pop-cap' };
    if (state.supply < spec.cost.sup || state.scrap < spec.cost.scr) return { ok: false, reason: 'resources' };
    if (state.trainQueue.length >= 5) return { ok: false, reason: 'queue-full' };
    const w = typeof window !== 'undefined' ? window.__cplWallet : null;
    if (w && w.balance && w.balance() < spec.cost.cash) return { ok: false, reason: 'cash' };
    if (w && w.spend) w.spend(spec.cost.cash, 'train:' + unitType);
    state.supply -= spec.cost.sup;
    state.scrap -= spec.cost.scr;
    state.popUsed++;
    state.trainQueue.push({ unitType, timeLeft: spec.trainSec, totalSec: spec.trainSec });
    return { ok: true, queueLen: state.trainQueue.length };
  }

  function ringTownBell() {
    state.townBellActive = !state.townBellActive;
    const pg = typeof window !== 'undefined' ? window.__playable : null;
    if (state.townBellActive && pg && pg.state && Array.isArray(pg.state.fighters)) {
      for (const f of pg.state.fighters) {
        if (f.alive && f.kind === 'civ') {
          f.rtsOrder = 'MOVE';
          f.rtsTarget = { x: 0, z: -8 }; // Pink Cloud safe block!
        }
      }
    }
    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(state.townBellActive ? 'TOWN BELL — Civilians to Pink Cloud!' : 'ALL CLEAR — Streets reopened', 2200);
    }
    return state.townBellActive;
  }

  function cycleStance() {
    const order = ['AGGRESSIVE', 'DEFENSIVE', 'STAND'];
    state.stance = order[(order.indexOf(state.stance) + 1) % order.length];
    return state.stance;
  }

  // Optional Build Menu DOM ([B] key)
  let menuEl = null;
  if (typeof document !== 'undefined') {
    menuEl = document.createElement('div');
    menuEl.id = 'rts-build-menu';
    menuEl.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9952;display:none;flex-direction:column;gap:6px;background:rgba(10,12,18,.92);border:1.5px solid rgba(245,208,97,.55);padding:10px 12px;color:#fff;font:700 11px ui-monospace,monospace;min-width:340px;box-shadow:0 10px 28px rgba(0,0,0,.65);';
    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;color:#f5d061;font-size:10px;letter-spacing:.08em;';
    header.textContent = 'BUILD [B]  ·  TRAIN  ·  STANCE [N]  ·  BELL';
    menuEl.appendChild(header);

    const bRow = document.createElement('div');
    bRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
    for (const b of BUILDINGS) {
      const btn = document.createElement('button');
      btn.textContent = `${b.name.split(' ')[0]} $${b.cost.cash}`;
      btn.style.cssText = 'background:#1c222e;color:#fff;border:1px solid rgba(255,255,255,.25);padding:6px 4px;font:700 9px ui-monospace,monospace;cursor:pointer;';
      btn.onclick = () => {
        const px = player && player.position ? player.position.x : 0;
        const pz = player && player.position ? player.position.z - 5 : -5;
        placeBuilding(b.id, px, pz);
      };
      bRow.appendChild(btn);
    }
    menuEl.appendChild(bRow);

    const uRow = document.createElement('div');
    uRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
    for (const [uid, spec] of Object.entries(UNIT_COUNTERS)) {
      const btn = document.createElement('button');
      btn.textContent = `${uid.toUpperCase()} $${spec.cost.cash}`;
      btn.style.cssText = 'background:#16262a;color:#4dff9b;border:1px solid rgba(77,255,155,.35);padding:5px 4px;font:700 9px ui-monospace,monospace;cursor:pointer;';
      btn.onclick = () => queueUnit(uid);
      uRow.appendChild(btn);
    }
    menuEl.appendChild(uRow);
    document.body.appendChild(menuEl);

    if (window.__hudRegistry && window.__hudRegistry.register) {
      window.__hudRegistry.register('rts-build-menu', menuEl, 'contextual');
    }

    addEventListener('keydown', e => {
      if (e.code === 'KeyB' && !e.repeat) {
        state.buildMenuOpen = !state.buildMenuOpen;
        menuEl.style.display = state.buildMenuOpen ? 'flex' : 'none';
      } else if (e.code === 'KeyN' && !e.repeat) {
        cycleStance();
      }
    });
  }

  let scrapTick = 0;
  function step(dt) {
    if (dt <= 0) return;
    // Downgrade visible cells -> explored before updating current sightlines
    for (let i = 0; i < fog.length; i++) if (fog[i] === 2) fog[i] = 1;

    // Reveal around player + Pink Cloud home block + player-built structures + allies
    if (player && player.position) revealCircle(player.position.x, player.position.z, 32);
    revealCircle(0, -8, 22);
    for (const b of state.buildings) revealCircle(b.x, b.z, b.id === 'watchtower' ? 38 : 24);
    const pg = typeof window !== 'undefined' ? window.__playable : null;
    if (pg && pg.state && Array.isArray(pg.state.fighters)) {
      for (const f of pg.state.fighters) {
        if (f.alive && f.kind === 'ally') revealCircle(f.x, f.z, 22);
      }
    }

    // Timed production queue
    if (state.trainQueue.length > 0) {
      state.trainQueue[0].timeLeft -= dt;
      if (state.trainQueue[0].timeLeft <= 0) {
        const done = state.trainQueue.shift();
        if (pg && pg.spawnAlly) pg.spawnAlly();
        if (pg && pg.showToast) pg.showToast(`TRAINED: ${done.unitType.toUpperCase()} ready!`, 2000);
      }
    }

    // Passive salvage Scrap income from built structures / turf
    scrapTick += dt;
    if (scrapTick >= 10) {
      scrapTick = 0;
      state.scrap += 4 + state.buildings.length * 2;
      state.supply += 6;
    }

    // Watchtowers auto-engage nearby hostile fighters
    if (pg && pg.state && Array.isArray(pg.state.fighters)) {
      for (const b of state.buildings) {
        if (b.id !== 'watchtower') continue;
        b.fireT = Math.max(0, b.fireT - dt);
        if (b.fireT <= 0) {
          const target = pg.state.fighters.find(f => f.alive && f.kind !== 'civ' && f.kind !== 'ally' && f.faction && f.faction.id !== 'pink' && Math.hypot(f.x - b.x, f.z - b.z) < 28);
          if (target) {
            target.hp -= 18;
            b.fireT = 1.1;
          }
        }
      }
    }
  }

  return {
    fog,
    state,
    fogAt,
    revealCircle,
    addScrap,
    placeBuilding,
    queueUnit,
    ringTownBell,
    cycleStance,
    counterMultiplier,
    step,
  };
}
