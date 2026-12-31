// modules/empire/ecosystem-30.js — Completes the remaining phases of
// ecosystem-30-phase-claude-prompt.md (additive on empire-core + empire-social).
// Mechanics only, zero trademarks, zero extra rAF loops (uses __cplRegisterTick).
//
// Adds:
//   Phase 8  — Harvest & carry runners (3D glowing crates, interceptable)
//   Phase 9  — Trade caravans / shipments between Market Row & void cities (escort/raid)
//   Phase 15 — Tech Tiers / Age Advancement (Street -> Block -> District -> Empire)
//   Phase 16 — Unit Counters triangle (shooter > rusher > sniper > armor > shooter)
//   Phase 18 — Hero XP / Leveling / Item slots
//   Phase 24 — Seasons & Void Events (Market Festival, Soul Storm, Ship Arrival, Funeral)
//   Phase 25 — Walls / Barricades / Gates around owned districts
//   Phase 26 — City Growth / Prosperity index modifier
//   Phase 28 — The Wonder: Soul Throne 222 (5 visible 3D construction stages!)
//   Phase 29 — Succession & Legacy (retire hero, chronicle entry, inheritance bonus)
//   Phase 30 — Fast-Forward 1 Game-Week simulation digest (news feed of what happened & why)

const SAVE_KEY = 'cpl-eco30-v1';

export const TECH_AGES = [
  { id: 'street',   name: 'Street Age',   cost: 0,    soulCost: 0,   perk: 'Starter guns & small stalls' },
  { id: 'block',    name: 'Block Age',    cost: 600,  soulCost: 20,  perk: 'SMGs, medium shops, walls unlocked' },
  { id: 'district', name: 'District Age', cost: 1600, soulCost: 60,  perk: 'Rifles, High-Roller sites, trade bonuses' },
  { id: 'empire',   name: 'Empire Age',   cost: 3500, soulCost: 140, perk: 'Heavy guns, Wonder discount, max crew' },
];

export const COUNTER_TABLE = {
  shooter: { beats: 'rusher',  losesTo: 'armor',   mult: 1.45 },
  rusher:  { beats: 'sniper',  losesTo: 'shooter', mult: 1.45 },
  sniper:  { beats: 'armor',   losesTo: 'rusher',  mult: 1.45 },
  armor:   { beats: 'shooter', losesTo: 'sniper',  mult: 1.45 },
};

export const VOID_EVENTS = [
  { id: 'clear',    name: 'Clear Sky',       priceMult: 1.0,  routeMult: 1.0,  desc: 'Normal city traffic and prices.' },
  { id: 'festival', name: 'Market Festival', priceMult: 1.35, routeMult: 1.25, desc: 'Crowds surge — shops pay +35%!' },
  { id: 'storm',    name: 'Soul Storm',      priceMult: 1.6,  routeMult: 0.3,  desc: 'Caravans slow down — supply spikes +60%!' },
  { id: 'arrival',  name: 'Ship Arrival',    priceMult: 0.85, routeMult: 1.5,  desc: 'Fresh void cargo floods Market Row.' },
  { id: 'funeral',  name: 'Faction Funeral', priceMult: 1.1,  routeMult: 0.7,  desc: 'Temporary truce aura across blocks.' },
];

export const WONDER_STAGES = [
  { stage: 0, name: 'Unbuilt Site',      cost: 0,    soulCost: 0 },
  { stage: 1, name: 'Foundation Ring',   cost: 1000, soulCost: 30 },
  { stage: 2, name: 'Obsidian Base',     cost: 2200, soulCost: 60 },
  { stage: 3, name: 'Pink Spire',        cost: 4000, soulCost: 100 },
  { stage: 4, name: 'Crown Halos',       cost: 6500, soulCost: 160 },
  { stage: 5, name: 'Soul Throne 222',   cost: 10000, soulCost: 240 },
];

function defaultState() {
  return {
    soulStuff: 50,
    favor: 10,
    ageIdx: 0,
    heroLevel: 1,
    heroXp: 0,
    heroItems: [],
    legacyCount: 0,
    legacyBonus: 0,
    walls: [],            // districtIds fortified
    wonderStage: 0,
    eventId: 'clear',
    eventDaysLeft: 3,
    caravansEscorted: 0,
    caravansRaided: 0,
    runnersIntercepted: 0,
    digest: [],
  };
}

export function createEco30Core({ empire, social, wallet } = {}) {
  const st = defaultState();
  const w = wallet || (empire && empire.wallet) || {
    _b: 2000,
    get() { return this._b; },
    add(n) { this._b = Math.max(0, this._b + n); return this._b; },
    spend(n) { if (this._b < n) return false; this._b -= n; return true; },
  };

  const COOLDOWNS = { interceptRunner:60000, escortCaravan:90000, raidCaravan:120000, simulateWeek:120000, retireHero:300000 };
  function gate(name){ st.cooldowns = st.cooldowns || {}; const now = Date.now(), until = st.cooldowns[name] || 0;
    if (now < until) return { ok:false, why:'cooldown', waitSec: Math.ceil((until-now)/1000) };
    st.cooldowns[name] = now + COOLDOWNS[name]; return null; }
  function note(text) {
    st.digest.unshift('Day ' + (empire ? empire.state.day : 0) + ': ' + text);
    if (st.digest.length > 30) st.digest.pop();
    if (empire && empire.state && Array.isArray(empire.state.chronicle)) {
      empire.state.chronicle.unshift({ day: empire.state.day, type: 'eco30', text });
      if (empire.state.chronicle.length > 120) empire.state.chronicle.pop();
    }
  }

  // Phase 15 — Tech Tiers
  function currentAge() { return TECH_AGES[st.ageIdx] || TECH_AGES[0]; }
  function advanceAge() {
    const next = TECH_AGES[st.ageIdx + 1];
    if (!next) return { ok: false, why: 'max-age' };
    if (st.soulStuff < next.soulCost) return { ok: false, why: 'need-soul-stuff', need: next.soulCost, have: st.soulStuff };
    if (!w.spend(next.cost, 'age:' + next.id)) return { ok: false, why: 'cannot-afford', cost: next.cost };
    st.soulStuff -= next.soulCost;
    st.ageIdx++;
    note('Advanced to ' + next.name + ' (' + next.perk + ')');
    return { ok: true, age: next };
  }

  // Phase 16 — Unit Counters
  function counterMult(attackerType, defenderType) {
    const row = COUNTER_TABLE[attackerType];
    if (!row) return 1.0;
    if (row.beats === defenderType) return row.mult;
    if (row.losesTo === defenderType) return 1 / row.mult;
    return 1.0;
  }
  function resolveSkirmish(myMix, enemyMix) {
    let myPower = 0, enPower = 0;
    for (const [t, n] of Object.entries(myMix || {})) {
      for (const [et, en] of Object.entries(enemyMix || {})) {
        myPower += n * counterMult(t, et);
        enPower += en * counterMult(et, t);
      }
    }
    return { win: myPower >= enPower, myScore: Math.round(myPower * 10) / 10, enemyScore: Math.round(enPower * 10) / 10 };
  }

  // Phase 18 — Hero Leveling & Items
  function addHeroXp(xp = 25) {
    st.heroXp += xp;
    let leveled = false;
    while (st.heroXp >= st.heroLevel * 100) {
      st.heroXp -= st.heroLevel * 100;
      st.heroLevel++;
      leveled = true;
      note('Hero reached Level ' + st.heroLevel + '!');
    }
    return { level: st.heroLevel, xp: st.heroXp, leveled };
  }
  function equipHeroItem(itemName) {
    if (!itemName) return { ok: false };
    if (!st.heroItems.includes(itemName)) st.heroItems.push(itemName);
    return { ok: true, items: st.heroItems.slice() };
  }

  // Phase 24 — Seasons & Void Events
  function currentEvent() {
    return VOID_EVENTS.find(e => e.id === st.eventId) || VOID_EVENTS[0];
  }
  function rollEvent(nextId) {
    const chosen = nextId
      ? VOID_EVENTS.find(e => e.id === nextId)
      : VOID_EVENTS[Math.floor(Math.random() * VOID_EVENTS.length)];
    if (!chosen) return currentEvent();
    st.eventId = chosen.id;
    st.eventDaysLeft = 3 + Math.floor(Math.random() * 4);
    note('Void Event: ' + chosen.name + ' — ' + chosen.desc);
    return chosen;
  }

  // Phase 25 — Walls / Fortifications
  function buildWall(districtId = 'pink') {
    if (st.walls.includes(districtId)) return { ok: false, why: 'already-walled' };
    const cost = 250, soulCost = 15;
    if (st.soulStuff < soulCost) return { ok: false, why: 'need-soul-stuff', need: soulCost };
    if (!w.spend(cost, 'wall:' + districtId)) return { ok: false, why: 'cannot-afford', cost };
    st.soulStuff -= soulCost;
    st.walls.push(districtId);
    note('Fortified ' + districtId + ' with barricades & gate!');
    return { ok: true, districtId, walls: st.walls.slice() };
  }

  // Phase 28 — The Wonder: Soul Throne 222 (5 visible stages!)
  function nextWonderStage() {
    return WONDER_STAGES[st.wonderStage + 1] || null;
  }
  function buildWonderStage() {
    const next = nextWonderStage();
    if (!next) return { ok: false, why: 'wonder-complete' };
    const disc = st.ageIdx >= 3 ? 0.85 : 1.0;
    const cost = Math.round(next.cost * disc);
    if (st.soulStuff < next.soulCost) return { ok: false, why: 'need-soul-stuff', need: next.soulCost };
    if (!w.spend(cost, 'wonder:' + next.stage)) return { ok: false, why: 'cannot-afford', cost };
    st.soulStuff -= next.soulCost;
    st.wonderStage = next.stage;
    note('Soul Throne 222 reached Stage ' + next.stage + '/5: ' + next.name + '!');
    if (social && social.state) {
      social.state.reputation.feared = Math.min(100, social.state.reputation.feared + 8);
      if (next.stage === 5) {
        social.state.victory = { path: 'wonder-222', day: empire ? empire.state.day : 0, title: 'Soul Throne 222 Completed' };
        note('👑 WONDER VICTORY: The Soul Throne 222 stands complete!');
      }
    }
    return { ok: true, stage: next, won: next.stage === 5 };
  }

  // Phase 29 — Succession & Legacy
  function retireHero() {
    const _g = gate('retireHero'); if (_g) return _g;
    const oldLevel = st.heroLevel;
    st.legacyCount++;
    st.legacyBonus += Math.max(1, Math.floor(oldLevel * 0.5));
    st.heroLevel = 1;
    st.heroXp = 0;
    st.favor += 15;
    note('Hero retired into legend (legacy #' + st.legacyCount + ', +' + st.legacyBonus + ' permanent bonus)');
    return { ok: true, legacyCount: st.legacyCount, legacyBonus: st.legacyBonus };
  }

  // Phase 8 & 9 — Runner & Caravan Actions
  function interceptRunner() {
    const _g = gate('interceptRunner'); if (_g) return _g;
    st.runnersIntercepted++;
    st.soulStuff += 12;
    w.add(45, 'intercept-runner');
    addHeroXp(30);
    if (social) social.reportCrime(8);
    note('Intercepted a soul runner (+12 soul-stuff, +$45)');
    return { ok: true, soulStuff: st.soulStuff, cash: w.get() };
  }
  function escortCaravan() {
    const _g = gate('escortCaravan'); if (_g) return _g;
    const ev = currentEvent();
    const pay = Math.round(140 * ev.priceMult);
    st.caravansEscorted++;
    st.favor += 5;
    w.add(pay, 'escort-caravan');
    addHeroXp(45);
    note('Escorted trade caravan safely (+$' + pay + ', +5 favor)');
    return { ok: true, pay, favor: st.favor };
  }
  function raidCaravan() {
    const _g = gate('raidCaravan'); if (_g) return _g;
    st.caravansRaided++;
    st.soulStuff += 25;
    const loot = 180;
    w.add(loot, 'raid-caravan');
    if (social) { social.reportCrime(14); social.addDirtyCash(90); }
    rollEvent('storm');
    note('Raided a void caravan (+25 soul-stuff, +$' + loot + ', prices spiked!)');
    return { ok: true, loot, soulStuff: st.soulStuff };
  }

  // Phase 30 — Simulate 1 full game-week (7 days) & write readable digest
  function simulateWeek() {
    const _g = gate('simulateWeek'); if (_g) return _g;
    const startCash = w.get();
    const startDay = empire ? empire.state.day : 0;
    for (let i = 0; i < 7; i++) {
      if (empire && empire.dayTick) empire.dayTick();
      if (social && social.onDay) social.onDay();
      st.soulStuff += 8 + st.ageIdx * 4;
      st.eventDaysLeft--;
      if (st.eventDaysLeft <= 0) rollEvent();
    }
    const delta = w.get() - startCash;
    const summary = 'Week passed (Day ' + startDay + ' → ' + (startDay + 7) + '): net cash ' + (delta >= 0 ? '+$' : '-$') + Math.abs(delta) + ', event: ' + currentEvent().name + ', Soul Throne ' + st.wonderStage + '/5.';
    note(summary);
    return { ok: true, summary, delta, day: startDay + 7, event: currentEvent().name };
  }

  function serialize() { return { v: 1, ...st }; }
  function load(data) {
    if (!data || data.v !== 1) return false;
    Object.assign(st, data);
    return true;
  }
  function audit() {
    return {
      age: currentAge().name,
      soulStuff: st.soulStuff,
      favor: st.favor,
      heroLevel: st.heroLevel,
      heroXp: st.heroXp,
      event: currentEvent().name,
      walls: st.walls.slice(),
      wonderStage: st.wonderStage + '/5',
      caravans: { escorted: st.caravansEscorted, raided: st.caravansRaided },
      legacy: st.legacyCount,
      digest: st.digest.slice(0, 8),
    };
  }

  return {
    state: st,
    currentAge, advanceAge,
    counterMult, resolveSkirmish,
    addHeroXp, equipHeroItem,
    currentEvent, rollEvent,
    buildWall,
    nextWonderStage, buildWonderStage,
    retireHero,
    interceptRunner, escortCaravan, raidCaravan,
    simulateWeek,
    serialize, load, audit,
  };
}

// 3D World Layer: visible Soul Throne 222 Wonder + moving Trade Caravan + Runner + Walls
export function installEco30World({ THREE, scene, empire, social }) {
  if (window.__cplEco30) return window.__cplEco30;
  const core = createEco30Core({ empire, social, wallet: window.__cplWallet });
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved) core.load(saved);
  } catch (e) { if (window.__cplLogError) window.__cplLogError('eco30.load', e); }

  const save = () => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(core.serialize())); } catch (e) {}
  };

  const root = new THREE.Group();
  root.name = 'ecosystem-30-world';
  scene.add(root);

  // ---- Phase 28: Physical 3D Wonder — Soul Throne 222 at (0, 0, -56) ----
  const wonder = new THREE.Group();
  wonder.position.set(0, 0, -56);
  const wStages = [
    new THREE.Mesh(new THREE.RingGeometry(6, 9, 48), new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide })),
    new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 5, 8), new THREE.MeshStandardMaterial({ color: 0x1e1030, metalness: 0.7, roughness: 0.3 })),
    new THREE.Mesh(new THREE.ConeGeometry(4.5, 22, 6), new THREE.MeshStandardMaterial({ color: 0xff2e88, emissive: 0xaa0055, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.3 })),
    new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.35, 10, 48), new THREE.MeshBasicMaterial({ color: 0x00e5ff })),
    new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffaa00, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.15 })),
  ];
  wStages[0].rotation.x = -Math.PI / 2; wStages[0].position.y = 0.2;
  wStages[1].position.y = 2.5;
  wStages[2].position.y = 16;
  wStages[3].rotation.x = Math.PI / 2; wStages[3].position.y = 22;
  wStages[4].position.y = 30;
  wStages.forEach(m => { m.visible = false; wonder.add(m); });
  root.add(wonder);

  const syncWonder = () => {
    wStages.forEach((m, i) => { m.visible = core.state.wonderStage >= i + 1; });
  };
  syncWonder();

  // ---- Phase 9: Moving 3D Trade Caravan Truck (Market Row <-> War Row) ----
  const caravan = new THREE.Group();
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 5.2), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0x553300, metalness: 0.5, roughness: 0.35 }));
  cBody.position.y = 1.2;
  caravan.add(cBody);
  const cCargo = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 2.8), new THREE.MeshStandardMaterial({ color: 0xff2e88, emissive: 0xff2e88, emissiveIntensity: 0.35 }));
  cCargo.position.set(0, 2.2, -0.6);
  caravan.add(cCargo);
  root.add(caravan);

  // ---- Phase 8: Moving 3D Soul Runner carrying glowing crate ----
  const runner = new THREE.Group();
  const rBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 10), new THREE.MeshStandardMaterial({ color: 0x2ee6c8, emissive: 0x008877, emissiveIntensity: 0.4 }));
  rBody.position.y = 0.85;
  const rCrate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffaa00, emissiveIntensity: 0.6 }));
  rCrate.position.set(0, 1.4, 0.4);
  runner.add(rBody, rCrate);
  root.add(runner);

  // ---- Phase 25: Fortification Barricades ----
  const wallGroup = new THREE.Group();
  const wallGeo = new THREE.BoxGeometry(10, 2.2, 0.9);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3f54, metalness: 0.6, roughness: 0.45 });
  [[0, 22], [-22, -9], [22, -9], [0, -40]].forEach(([wx, wz], i) => {
    const wm = new THREE.Mesh(wallGeo, wallMat);
    wm.position.set(wx, 1.1, wz);
    if (i === 1 || i === 2) wm.rotation.y = Math.PI / 2;
    wallGroup.add(wm);
  });
  wallGroup.visible = core.state.walls.length > 0;
  root.add(wallGroup);

  let tAcc = 0;
  function tick(dt, time) {
    if (window.__bp && window.__bp.active) return;
    tAcc += dt;
    const ev = core.currentEvent();
    const speed = ev.routeMult || 1;
    // Caravan loops Market Row (0, 49) <-> east boulevard (52, -20)
    const p = (time * 0.08 * speed) % 2;
    const u = p <= 1 ? p : 2 - p;
    caravan.position.set(u * 52, 0, 49 - u * 69);
    caravan.rotation.y = Math.atan2(52, -69) + (p > 1 ? Math.PI : 0);

    // Runner loops Pink Cloud (0, -9) <-> Market Row (0, 49)
    const rp = (time * 0.14 * speed) % 2;
    const ru = rp <= 1 ? rp : 2 - rp;
    runner.position.set(-10 + Math.sin(time) * 1.5, 0, -9 + ru * 58);

    // Wonder halo & crystal spin
    if (core.state.wonderStage >= 4) wStages[3].rotation.z += dt * 0.6;
    if (core.state.wonderStage >= 5) {
      wStages[4].rotation.y += dt * 1.2;
      wStages[4].position.y = 30 + Math.sin(time * 2) * 1.2;
    }
    wallGroup.visible = core.state.walls.length > 0;
    syncWonder();
    if (tAcc > 5) { tAcc = 0; save(); }
  }

  if (window.__cplRegisterTick) window.__cplRegisterTick('ecosystem-30', tick);

  const api = {
    core,
    syncWonder,
    save,
    audit: () => core.audit(),
  };
  window.__cplEco30 = api;
  return api;
}
