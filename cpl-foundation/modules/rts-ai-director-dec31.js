// rts-ai-director-dec31.js — Betty Dec 31, Lane 4/6 AI + VICTORY.
// Pope: dissect Warcraft I/II + StarCraft enemy AI + victory/defeat, build a
// playable original Pink Cloud slice. Bible: hidden_files/wc-sc-lane4-ai-victory.md
// Upgrades the Receipts rival in warcraft-build-dec31.js (house->barracks->
// workshop->tower on a flat 75s clock, ages, recruits, taunt) into a real
// director: build-order PHASES, a second-base EXPANSION, timed ATTACK WAVES
// with scaling composition + 20s warning text/call, worker HARASSMENT squads,
// difficulty tiers (incl. an "insane" resource-fed tier, StarCraft-style),
// VICTORY (destroy the Receipts Soul Home) / DEFEAT (lose yours), score/stats
// panel + restart. Original Soul names only. Additive: reads window.__warcraft,
// never edits it; engine tick (no rAF); zoom untouched; no index.html change.
// Pure logic (DIFFICULTIES/PHASES/waveComposition/advanceDirector/evaluateEnd/
// scoreStats) is exported and DOM-free so it can be stub-tested in Node.

export const DIFFICULTIES = {
  // firstWave/interval/harassEvery in seconds; scale multiplies wave size+HP.
  // income = plushies/min fed to the rival (StarCraft "Insane" trick: the
  // hardest tier is not smarter, it is periodically fed resources + expands).
  chill:  { label: 'Chill Block',    firstWave: 150, interval: 120, scale: 0.7,  rivalHomeHp: 1200, harassEvery: 190, income: 0 },
  street: { label: 'Street War',     firstWave: 105, interval: 95,  scale: 1.0,  rivalHomeHp: 1600, harassEvery: 145, income: 0 },
  empire: { label: 'Empire War',     firstWave: 80,  interval: 75,  scale: 1.35, rivalHomeHp: 2200, harassEvery: 110, income: 2 },
  insane: { label: 'Insane Receipts',firstWave: 60,  interval: 60,  scale: 1.8,  rivalHomeHp: 3000, harassEvery: 85,  income: 6 },
};
export const PLAYER_HOME_HP = 1600;
export const EXPANSION_HP = 900;
export const WARNING_LEAD = 20; // seconds of warning text/call before a wave lands

// Build-order phases (WC2 Land-Attack script + SC campaign town script, in
// Soul names). `at` = earliest match-second; a phase also needs the rival
// building count from warcraft-build to have caught up (ctx.rivalBuildings).
export const PHASES = [
  { id: 'founding',  at: 0,   name: 'Phase 1 — Founding',        builds: ['Soul Home', 'Soul House'],                 needBuildings: 1, note: 'Workers on plushies, supply first (WC1/WC2 opening).' },
  { id: 'barracks',  at: 45,  name: 'Phase 2 — Barracks Rush',   builds: ['Soul & Steel Barracks'],                   needBuildings: 2, note: 'First Runners; guard the door, patrol the war block.' },
  { id: 'workshop',  at: 120, name: 'Phase 3 — Workshop / Age II', builds: ['Plushie Workshop', 'Age II'],            needBuildings: 3, note: 'Soldiers unlock; harassment squads start hitting your workers.' },
  { id: 'expansion', at: 210, name: 'Phase 4 — Expansion',       builds: ['222 Tower', 'Second Soul Home (expansion)'], needBuildings: 4, note: 'Second base at the far plushie grove; waves alternate spawn.' },
  { id: 'empire',    at: 330, name: 'Phase 5 — Age III Empire',  builds: ['Age III', 'Audit Capos'],                  needBuildings: 5, note: 'Capo-led waves; composition keeps scaling every wave after.' },
];

// Wave composition: WC1 scripted party -> WC2 land wave -> SC conditional
// attack force (attack_prepare until force size met, then attack_do).
// Runners from wave 1, Soldiers wave 2+, Capo wave 4+ (then +1 every 3 waves).
export function waveComposition(wave, difficulty = 'street') {
  const d = DIFFICULTIES[difficulty] || DIFFICULTIES.street;
  const n = Math.max(1, wave | 0);
  const runner = Math.min(18, Math.round((2 + n * 1.2) * d.scale)); // mesh/perf cap
  const soldier = n < 2 ? 0 : Math.min(14, Math.round((n - 1) * 1.1 * d.scale));
  const capo = n < 4 ? 0 : Math.min(4, Math.floor(1 + (n - 4) / 3));
  return {
    wave: n, runner, soldier, capo, total: runner + soldier + capo,
    hpMul: +(1 + (n - 1) * 0.12) * d.scale,
    homeDps: runner * 3 + soldier * 6 + capo * 16, // damage/sec if unopposed at your Soul Home
  };
}
export const UNIT_STATS = {
  runner:  { name: 'Receipt Runner',  hp: 55,  speed: 6.6, dps: 3,  score: 100 },
  soldier: { name: 'Stamp Soldier',   hp: 130, speed: 5.0, dps: 6,  score: 200 },
  capo:    { name: 'Audit Capo',      hp: 420, speed: 4.2, dps: 16, score: 600 },
};

export function createDirectorState(difficulty = 'street') {
  const d = DIFFICULTIES[difficulty] || DIFFICULTIES.street;
  return {
    difficulty, t: 0, phaseIdx: -1, wave: 0, warnedForWave: 0,
    nextWaveAt: d.firstWave, nextHarassAt: d.firstWave - 35,
    expansionAt: PHASES[3].at, expanded: false, expansionHp: EXPANSION_HP,
    rivalHomeHp: d.rivalHomeHp, rivalHomeMax: d.rivalHomeHp,
    playerHomeHp: PLAYER_HOME_HP, playerHomeMax: PLAYER_HOME_HP,
    kills: 0, wavesSurvived: 0, harassRepelled: 0, plushStolen: 0,
    rivalPlush: 20, result: null, endedAt: null,
  };
}

// Pure tick: mutates state, returns events [{type,...}] for the browser layer
// (or a stub) to render. ctx: { rivalBuildings } from warcraft-build state.
export function advanceDirector(S, dt, ctx = {}) {
  const events = [];
  if (S.result || !(dt > 0)) return events;
  const d = DIFFICULTIES[S.difficulty] || DIFFICULTIES.street;
  S.t += dt;
  if (d.income) S.rivalPlush += d.income * dt / 60;
  // build-order phases
  const next = PHASES[S.phaseIdx + 1];
  if (next && S.t >= next.at && (ctx.rivalBuildings ?? 99) >= next.needBuildings) {
    S.phaseIdx++;
    events.push({ type: 'phase', phase: next });
    if (next.id === 'expansion' && !S.expanded) {
      S.expanded = true;
      events.push({ type: 'expansion', at: S.t });
    }
  }
  // warning text/call WARNING_LEAD seconds before the wave (WC2/SC: the
  // "your forces are under attack" beat, moved early so it is playable)
  if (S.warnedForWave !== S.wave + 1 && S.t >= S.nextWaveAt - WARNING_LEAD) {
    S.warnedForWave = S.wave + 1;
    events.push({ type: 'warning', wave: S.wave + 1, inSeconds: Math.max(0, Math.round(S.nextWaveAt - S.t)),
      composition: waveComposition(S.wave + 1, S.difficulty) });
  }
  if (S.t >= S.nextWaveAt) {
    S.wave++;
    const composition = waveComposition(S.wave, S.difficulty);
    events.push({ type: 'wave', wave: S.wave, composition, fromExpansion: S.expanded && S.expansionHp > 0 && S.wave % 2 === 0 });
    S.nextWaveAt = S.t + d.interval;
  }
  if (S.t >= S.nextHarassAt && S.phaseIdx >= 2) { // harassment only once Age II-ish
    events.push({ type: 'harass', count: 2 + Math.floor(S.wave / 2) });
    S.nextHarassAt = S.t + d.harassEvery;
  } else if (S.t >= S.nextHarassAt) {
    S.nextHarassAt = S.t + 20; // re-check soon after Phase 3 opens
  }
  const end = evaluateEnd(S);
  if (end) { S.result = end; S.endedAt = S.t; events.push({ type: 'end', result: end }); }
  return events;
}

// Victory = destroy the rival Soul Home (SC melee: destroy all buildings,
// narrowed to the Soul Home so a street match can actually finish).
// Defeat = lose yours. Defeat is checked first: if both fall in one tick
// you did not protect home — documented, deliberate.
export function evaluateEnd(S) {
  if (S.playerHomeHp <= 0) return 'defeat';
  if (S.rivalHomeHp <= 0) return 'victory';
  return null;
}

export function scoreStats(S, extra = {}) {
  const mins = Math.max(0, (S.endedAt ?? S.t) / 60);
  const timeBonus = S.result === 'victory' ? Math.max(0, Math.round(3000 - mins * 180)) : 0;
  const score = S.kills * 100 + S.wavesSurvived * 250 + S.harassRepelled * 150
    + Math.round(Math.max(0, S.playerHomeHp) / 4) + timeBonus
    + (S.expanded && S.expansionHp <= 0 ? 750 : 0);
  const grade = S.result !== 'victory' ? '—'
    : score >= 6000 ? 'S — Soul Collector' : score >= 4500 ? 'A — Block Boss'
    : score >= 3000 ? 'B — Street Captain' : 'C — Still Standing';
  return {
    result: S.result, score, grade, minutes: +mins.toFixed(1),
    waves: S.wave, wavesSurvived: S.wavesSurvived, kills: S.kills,
    harassRepelled: S.harassRepelled, plushStolen: S.plushStolen,
    playerHomeHp: Math.max(0, Math.round(S.playerHomeHp)),
    rivalHomeHp: Math.max(0, Math.round(S.rivalHomeHp)),
    expansionDestroyed: !!(S.expanded && S.expansionHp <= 0),
    difficulty: DIFFICULTIES[S.difficulty]?.label || S.difficulty, ...extra,
  };
}

// ---------------- browser layer ----------------
export function installRtsAiDirector(opts = {}) {
  if (typeof document === 'undefined') return { DIFFICULTIES, PHASES, waveComposition, createDirectorState, advanceDirector, evaluateEnd, scoreStats };
  if (window.__rtsAiDirector) return window.__rtsAiDirector;
  const THREE = opts.THREE || window.THREE, scene = opts.scene || window.__scene, player = opts.player;
  const notify = (t) => { if (window.__pinkNotify) window.__pinkNotify(t, 'build', 'War Room'); };
  let best = 0; try { best = +(localStorage.getItem('cpl-rts-ai-best') || 0); } catch (e) {}
  let S = createDirectorState(opts.difficulty || 'street');
  const RIVAL_HOME = { x: -14, z: -60 };        // warcraft-build Receipts Soul Home
  const EXPANSION = { x: 46, z: -86 };          // second base, far plushie grove
  const HARASS_SPOTS = [[-16, 20], [16, 22], [-20, 44], [20, 46]]; // warcraft plushie nodes
  const playerHome = () => {
    const w = window.__warcraft;
    if (w && w.state) { const b = w.state().buildings.find(b => b.type === 'townhall'); if (b) return { x: b.x, z: b.z }; }
    return { x: 0, z: 14 };
  };
  const group = THREE && scene ? new THREE.Group() : null;
  if (group) { group.name = 'rts-ai-director'; scene.add(group); }
  const mat = (c, e = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .25, emissive: c, emissiveIntensity: e });
  function sign(text, color) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 96;
    const g = cv.getContext('2d'); g.fillStyle = 'rgba(10,4,18,.88)'; g.fillRect(0, 0, 640, 96);
    g.font = '900 40px system-ui'; g.textAlign = 'center'; g.fillStyle = color; g.fillText(text, 320, 62);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    sp.scale.set(11, 1.65, 1); return sp;
  }
  // expansion base visuals (built when Phase 4 fires)
  let expansionMesh = null;
  function buildExpansion() {
    if (!group || expansionMesh) return;
    expansionMesh = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 9), mat(0x333a44, .18));
    hall.position.y = 3.5; hall.castShadow = hall.receiveShadow = true; expansionMesh.add(hall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7, 3.8, 4), mat(0x111111, .5));
    roof.position.y = 8.9; roof.rotation.y = Math.PI / 4; expansionMesh.add(roof);
    const house = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 5), mat(0x3d4654, .18));
    house.position.set(9, 2, 3); expansionMesh.add(house);
    const s = sign('RECEIPTS · EXPANSION SOUL HOME', '#ddd'); s.position.y = 12.4; expansionMesh.add(s);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7, .14, 8, 40), new THREE.MeshBasicMaterial({ color: 0xcccccc }));
    ring.rotation.x = Math.PI / 2; ring.position.y = .25; expansionMesh.add(ring);
    expansionMesh.position.set(EXPANSION.x, 0, EXPANSION.z); group.add(expansionMesh);
  }
  // wave / harassment units
  const units = [];
  function unitMesh(kind) {
    if (!group) return null;
    const g = new THREE.Group();
    const big = kind === 'capo' ? 1.7 : kind === 'soldier' ? 1.25 : 1;
    const body = new THREE.Mesh(new THREE.SphereGeometry(.62 * big, 12, 10), mat(kind === 'capo' ? 0xffd23f : 0xd8dde6, .75));
    body.position.y = 1.35 * big; body.castShadow = true; g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(.5 * big, 1.2 * big, 10), mat(0x555f6e, .6));
    tail.position.y = .6 * big; tail.rotation.x = Math.PI; g.add(tail);
    const stamp = new THREE.Mesh(new THREE.BoxGeometry(.8 * big, .28, .8 * big), mat(0xff3355, .9));
    stamp.position.y = 2.15 * big; g.add(stamp);
    if (kind === 'capo') { const s = sign('👑 AUDIT CAPO', '#ffd23f'); s.scale.set(6, .9, 1); s.position.y = 4.6; g.add(s); }
    group.add(g); return g;
  }
  function spawnUnit(kind, from, mission) {
    const st = UNIT_STATS[kind];
    const u = { kind, mission, x: from.x + (Math.random() * 8 - 4), z: from.z + (Math.random() * 8 - 4),
      hp: st.hp * (mission === 'wave' ? waveComposition(Math.max(1, S.wave), S.difficulty).hpMul : 1),
      speed: st.speed, dps: st.dps, mesh: unitMesh(kind), state: 'march', stole: false };
    u.maxHp = u.hp; units.push(u); return u;
  }
  function spawnWave(comp, fromExpansion) {
    const from = fromExpansion ? EXPANSION : RIVAL_HOME;
    for (let i = 0; i < comp.runner; i++) spawnUnit('runner', from, 'wave');
    for (let i = 0; i < comp.soldier; i++) spawnUnit('soldier', from, 'wave');
    for (let i = 0; i < comp.capo; i++) spawnUnit('capo', from, 'wave');
  }
  // warning banner (screen-clear law: one slim banner, rest lives in phone)
  const banner = document.createElement('div');
  banner.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:70;display:none;' +
    'background:rgba(40,2,16,.92);border:2px solid #ff3355;border-radius:14px;color:#fff;' +
    'font:900 17px system-ui;padding:10px 18px;text-align:center;pointer-events:none;max-width:92vw';
  document.body.appendChild(banner);
  let bannerUntil = 0;
  function showBanner(text, secs = 6) { banner.textContent = text; banner.style.display = 'block'; bannerUntil = performance.now() + secs * 1000; }
  // end screen + score panel
  const endEl = document.createElement('div');
  endEl.style.cssText = 'position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;background:rgba(8,2,14,.78)';
  document.body.appendChild(endEl);
  function showEnd() {
    const st = scoreStats(S);
    if (st.score > best) { best = st.score; try { localStorage.setItem('cpl-rts-ai-best', String(best)); } catch (e) {} }
    const win = S.result === 'victory';
    endEl.innerHTML = '<div style="background:linear-gradient(160deg,#2a0a2e,#12041c);border:3px solid ' + (win ? '#ff3df0' : '#ff3355') +
      ';border-radius:24px;color:#fff;font:700 17px/1.55 system-ui;padding:28px 32px;max-width:min(520px,92vw);text-align:center">' +
      '<div style="font:900 40px system-ui">' + (win ? '👑 VICTORY' : '🧾 DEFEAT') + '</div>' +
      '<p>' + (win ? 'The Receipts Soul Home is rubble. Pink Cloud holds the block.'
                   : 'Your Soul Home fell to the Receipts. The block remembers — run it back.') + '</p>' +
      '<p style="text-align:left">🏆 Score <b>' + st.score + '</b> · Grade <b>' + st.grade + '</b> · Best ' + best + '<br>' +
      '⏱️ ' + st.minutes + ' min · ' + st.difficulty + '<br>' +
      '🌊 Waves faced ' + st.waves + ' · survived ' + st.wavesSurvived + '<br>' +
      '⚔️ Receipts dropped ' + st.kills + ' · 🛡️ Harassments repelled ' + st.harassRepelled + '<br>' +
      '🏛️ Your Soul Home ' + st.playerHomeHp + '/' + S.playerHomeMax + ' HP · Receipts ' + st.rivalHomeHp + '/' + S.rivalHomeMax + ' HP' +
      (st.expansionDestroyed ? '<br>💥 Expansion Soul Home destroyed (+750)' : '') +
      (st.plushStolen ? '<br>🧸 Plushies stolen by harassers: ' + st.plushStolen : '') + '</p>' +
      '<button onclick="window.__rtsAiDirector.restart()" style="display:block;width:100%;padding:16px;border-radius:16px;' +
      'border:2px solid #fff;color:#fff;background:linear-gradient(145deg,#ff3df0,#7f1d5d);font:900 19px system-ui;min-height:58px">↻ Restart match</button>' +
      '<button onclick="window.__rtsAiDirector.hideEnd()" style="display:block;width:100%;margin-top:10px;padding:13px;border-radius:16px;' +
      'border:2px solid #888;color:#fff;background:#241430;font:900 16px system-ui;min-height:52px">Keep walking the city</button></div>';
    endEl.style.display = 'flex';
    notify(win ? '👑 VICTORY — Receipts Soul Home destroyed! Score ' + st.score : '🧾 DEFEAT — your Soul Home fell. Score ' + st.score);
  }
  function onEvent(ev) {
    if (ev.type === 'phase') notify('🧾 ' + ev.phase.name + ': Receipts building ' + ev.phase.builds.join(' + ') + '.');
    else if (ev.type === 'expansion') {
      buildExpansion();
      showBanner('🧾 RECEIPTS EXPANSION — second Soul Home at the far plushie grove (46,-86)!');
      notify('📞 Receipts text: "Second Soul Home up. Two doors now. Come knock."');
    } else if (ev.type === 'warning') {
      const c = ev.composition;
      showBanner('⚠️ Wave ' + ev.wave + ' in ~' + ev.inSeconds + 's — ' + c.runner + ' Runners' +
        (c.soldier ? ' · ' + c.soldier + ' Soldiers' : '') + (c.capo ? ' · ' + c.capo + ' CAPO' : '') + ' marching on your Soul Home!');
      notify('📞 Unknown number: "Receipts rolling in ' + ev.inSeconds + ' seconds. ' + c.total + ' deep. Protect the Soul Home."');
    } else if (ev.type === 'wave') {
      spawnWave(ev.composition, ev.fromExpansion);
      showBanner('🌊 WAVE ' + ev.wave + ' — ' + ev.composition.total + ' Receipts' + (ev.fromExpansion ? ' from the EXPANSION base' : '') + '!');
    } else if (ev.type === 'harass') {
      for (let i = 0; i < ev.count; i++) spawnUnit('runner', RIVAL_HOME, 'harass');
      notify('🏃 Harassment squad — Receipt Runners sprinting for your soul workers / plushie groves. Intercept them!');
    } else if (ev.type === 'end') showEnd();
  }
  function damageUnit(u, amt) {
    u.hp -= amt;
    if (u.hp <= 0 && !u.dead) {
      u.dead = true; S.kills++;
      if (u.mission === 'harass' && !u.stole) S.harassRepelled++;
      if (u.mesh && group) group.remove(u.mesh);
      const w = window.__cplWallet; if (w && w.add) w.add(UNIT_STATS[u.kind].score / 10); // loot: $10/$20/$60
      notify('⚔️ ' + UNIT_STATS[u.kind].name + ' dropped (+$' + (UNIT_STATS[u.kind].score / 10) + '). Kills ' + S.kills + '.');
    }
  }
  function tick(dt) {
    if (!dt || dt > 0.5) dt = 0.016;
    if (bannerUntil && performance.now() > bannerUntil) { banner.style.display = 'none'; bannerUntil = 0; }
    if (S.result) return;
    const w = window.__warcraft;
    const rivalBuildings = w && w.state ? w.state().rival.buildings : 99;
    advanceDirector(S, dt, { rivalBuildings }).forEach(onEvent);
    if (S.result) return;
    const home = playerHome();
    const pp = player && player.position ? player.position : null;
    // units march / harass / flee; player proximity = fighting them off
    let waveAlive = 0;
    for (const u of units) {
      if (u.dead) continue;
      if (u.mission === 'wave') waveAlive++;
      let tx, tz;
      if (u.mission === 'harass' && u.state === 'march') {
        const spot = HARASS_SPOTS[units.indexOf(u) % HARASS_SPOTS.length]; tx = spot[0]; tz = spot[1];
        if (Math.hypot(tx - u.x, tz - u.z) < 3) {
          u.state = 'flee'; u.stole = true; S.plushStolen += 3; S.rivalPlush += 3;
          notify('🧸 Harassers grabbed 3 plushies and are running home — cut them off!');
        }
      } else if (u.state === 'flee') {
        tx = RIVAL_HOME.x; tz = RIVAL_HOME.z;
        if (Math.hypot(tx - u.x, tz - u.z) < 4) { u.dead = true; if (u.mesh && group) group.remove(u.mesh); continue; }
      } else { tx = home.x; tz = home.z; }
      const dx = tx - u.x, dz = tz - u.z, dist = Math.hypot(dx, dz);
      const atHome = u.mission === 'wave' && dist < 7;
      if (atHome) S.playerHomeHp -= u.dps * dt;               // siege your Soul Home
      else if (dist > 0.1) { u.x += dx / dist * u.speed * dt; u.z += dz / dist * u.speed * dt; }
      if (pp && Math.hypot(pp.x - u.x, pp.z - u.z) < 9) damageUnit(u, 36 * dt); // you fight what's near you
      if (u.mesh) { u.mesh.position.set(u.x, Math.sin(performance.now() / 280 + u.x) * .16, u.z); u.mesh.rotation.y = Math.atan2(dx, dz); }
    }
    if (S.wave > 0 && waveAlive === 0 && S.wavesSurvived < S.wave && S.t < S.nextWaveAt - 5) {
      S.wavesSurvived = S.wave; notify('🛡️ Wave ' + S.wave + ' broken. Soul Home ' + Math.max(0, Math.round(S.playerHomeHp)) + ' HP. Next wave ~' + Math.round(S.nextWaveAt - S.t) + 's.');
    }
    // you + crew tear down rival homes by holding ground at them (gun systems
    // can also call damageRivalHome/damageExpansion directly)
    if (pp && Math.hypot(pp.x - RIVAL_HOME.x, pp.z - RIVAL_HOME.z) < 15) {
      S.rivalHomeHp -= 30 * dt;
      if ((S.t * 2 | 0) !== ((S.t - dt) * 2 | 0)) notify('💥 Receipts Soul Home ' + Math.max(0, Math.round(S.rivalHomeHp)) + '/' + S.rivalHomeMax + ' HP — keep hitting it!');
    }
    if (pp && S.expanded && S.expansionHp > 0 && Math.hypot(pp.x - EXPANSION.x, pp.z - EXPANSION.z) < 15) {
      S.expansionHp -= 30 * dt;
      if (S.expansionHp <= 0) {
        if (expansionMesh) expansionMesh.scale.y = .18;
        notify('💥 Expansion Soul Home destroyed! Waves now only come from the war block. (+750 score)');
      }
    }
    const end = evaluateEnd(S);
    if (end && !S.result) { S.result = end; S.endedAt = S.t; showEnd(); }
    refreshPage();
  }
  // phone app: War Room
  function btn(label, sub, fn) {
    return '<button onclick="window.__rtsAiDirector._ui(\'' + fn + '\')" style="display:block;width:100%;text-align:left;' +
      'margin:8px 0;padding:14px;border-radius:16px;border:2px solid #fff;color:#fff;min-height:56px;' +
      'background:linear-gradient(145deg,#ff3355,#5d1d2e);font:900 17px system-ui">' + label +
      '<div style="font:700 14px system-ui;opacity:.92">' + sub + '</div></button>';
  }
  function renderPage(el) {
    const c = waveComposition(S.wave + 1, S.difficulty);
    const phase = PHASES[Math.max(0, S.phaseIdx)];
    el.innerHTML = '<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">' +
      '<h2 style="margin:4px 0;font:900 26px system-ui">🧾 War Room — Receipts Director</h2>' +
      '<p><b>' + DIFFICULTIES[S.difficulty].label + '</b> · ⏱️ ' + Math.floor(S.t / 60) + ':' + String(Math.floor(S.t % 60)).padStart(2, '0') +
      ' · ' + (phase ? phase.name : 'Opening') + '<br>' +
      '🏛️ Your Soul Home <b>' + Math.max(0, Math.round(S.playerHomeHp)) + '/' + S.playerHomeMax + '</b> HP<br>' +
      '🧾 Receipts Soul Home <b>' + Math.max(0, Math.round(S.rivalHomeHp)) + '/' + S.rivalHomeMax + '</b> HP (war block -14,-60 — hold ground there to tear it down)' +
      (S.expanded ? '<br>🏠 Expansion Soul Home <b>' + Math.max(0, Math.round(S.expansionHp)) + '/' + EXPANSION_HP + '</b> HP (46,-86)' : '<br>🏠 No expansion yet — Phase 4, ~3:30') +
      '<br>🌊 Next: Wave ' + (S.wave + 1) + ' in ~' + Math.max(0, Math.round(S.nextWaveAt - S.t)) + 's — ' +
      c.runner + ' Runners' + (c.soldier ? ' · ' + c.soldier + ' Soldiers' : '') + (c.capo ? ' · ' + c.capo + ' Capo' : '') +
      '<br>⚔️ Kills ' + S.kills + ' · Waves survived ' + S.wavesSurvived + ' · 🏆 Best score ' + best + '</p>' +
      '<p>Win: destroy the Receipts Soul Home. Lose: yours falls. Fight waves by standing in their path; ' +
      'harassers sprint for your workers between waves.</p>' +
      Object.entries(DIFFICULTIES).map(([k, d]) => btn((k === S.difficulty ? '● ' : '') + d.label,
        'First wave ' + d.firstWave + 's · every ' + d.interval + 's · rival home ' + d.rivalHomeHp + ' HP' +
        (d.income ? ' · rival fed +' + d.income + '🧸/min' : ''), 'diff:' + k)).join('') +
      btn('📞 Call co-op crew', 'Crew pull up — defend home, hit theirs', 'call') +
      btn('↻ Restart match', 'Reset homes, waves, phases (keeps best score)', 'restart') +
      '</div>';
  }
  let pageEl = null, pageAcc = 0;
  function refreshPage() { pageAcc++; if (pageEl && pageAcc % 30 === 0) renderPage(pageEl); }
  const api = {
    state: () => JSON.parse(JSON.stringify(S)), score: () => scoreStats(S),
    nextWave: () => waveComposition(S.wave + 1, S.difficulty),
    setDifficulty: (k) => { if (DIFFICULTIES[k]) { api.restart(k); } return S.difficulty; },
    damageRivalHome: (amt) => { S.rivalHomeHp -= amt; return S.rivalHomeHp; },
    damagePlayerHome: (amt) => { S.playerHomeHp -= amt; return S.playerHomeHp; },
    damageExpansion: (amt) => { S.expansionHp -= amt; return S.expansionHp; },
    hitNearest: (amt = 60) => { // gun-system hook: hit closest live wave unit to player
      const pp = player && player.position; if (!pp) return false;
      let bestU = null, bd = 1e9;
      for (const u of units) { if (u.dead) continue; const d = Math.hypot(pp.x - u.x, pp.z - u.z); if (d < bd) { bd = d; bestU = u; } }
      if (bestU) { damageUnit(bestU, amt); return true; } return false;
    },
    hideEnd: () => { endEl.style.display = 'none'; },
    restart: (difficulty) => {
      S = createDirectorState(difficulty || S.difficulty);
      for (const u of units) if (u.mesh && group) group.remove(u.mesh);
      units.length = 0;
      if (expansionMesh && group) { group.remove(expansionMesh); expansionMesh = null; }
      endEl.style.display = 'none'; banner.style.display = 'none';
      notify('🧾 New match — ' + DIFFICULTIES[S.difficulty].label + '. First wave in ' + DIFFICULTIES[S.difficulty].firstWave + 's. Protect the Soul Home, destroy theirs.');
      if (pageEl) renderPage(pageEl);
      return S;
    },
    _ui: (a) => {
      if (a.startsWith('diff:')) api.setDifficulty(a.slice(5));
      else if (a === 'restart') api.restart();
      else if (a === 'call') {
        notify('📞 Crew called — Receipts waves incoming, defend the Soul Home!');
        if (window.__multiplayer && window.__multiplayer.sendChat)
          window.__multiplayer.sendChat('📞 Pull up — Receipts wave coming for the Soul Home, need crew hands.');
      }
      if (pageEl) renderPage(pageEl);
    },
  };
  window.__rtsAiDirector = api;
  const register = () => {
    if (window.__pinkPhone && window.__pinkPhone.registerApp) {
      window.__pinkPhone.registerApp({ id: 'war-room', name: 'War Room', icon: '🧾',
        render: (el) => { pageEl = el; renderPage(el); } });
      return true;
    } return false;
  };
  if (!register()) { const iv = setInterval(() => { if (register()) clearInterval(iv); }, 800); setTimeout(() => clearInterval(iv), 30000); }
  if (window.__cplEngine && window.__cplEngine.loop) window.__cplEngine.loop.register('rts-ai-director', tick);
  else setInterval(() => tick(0.1), 100);
  notify('🧾 War Room live — Receipts director running (' + DIFFICULTIES[S.difficulty].label + '). First wave in ' +
    DIFFICULTIES[S.difficulty].firstWave + 's; warning call 20s before. Win: destroy their Soul Home.');
  return api;
}
