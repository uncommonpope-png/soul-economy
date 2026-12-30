// =====================================================================
// PINK CLOUD EMPIRE — cars/traffic.js  (HAND 3: traffic NPCs, isolated)
// Real traffic on the 20m Pink Cloud spine road: lane following, far /
// faded spawn + despawn (no visible pop-in), stop for player/obstacles,
// honk, gangster driver barks, faction cars, hard perf cap, LOD tiers.
//
// ADDITIVE / ISOLATED: not wired into prototype/assemble.py yet. When
// wired, add AFTER world.js and retire world.js's built-in 2-car loop
// (taxi/sedan at x=+-4.5, wrap z 27<->-66 in plain sight) — running
// both doubles traffic and the old wrap pops. Nothing else changes.
//
// ROAD CONTRACT (world.js HAND 3 scale pass, inspected 2026-12-30):
//   road x[-10,10] = 20m wide, centre line x=0, lane dividers x=+-5,
//   edge lines x=+-9.68, parked cars x=+-8.2 (body 1.8 wide, inner
//   edge 7.3), sidewalks to +-16, war block z[31,-61], asphalt runs
//   to z=-76 cross street, home gate z=31 (cars never drive home).
//   => 4 driving lanes, right-hand traffic, clear of parked cars:
//      northbound (dir -1, east side): x= 2.6 inner, x= 6.0 outer
//      southbound (dir +1, west side): x=-2.6 inner, x=-6.0 outer
//   Car half-width 0.9: outer edge 6.9 clears parked inner edge 7.3;
//   inner edge 1.7 clears centre line; divider x=5 sits in the gap
//   between inner (max 3.5) and outer (min 5.1) car edges. No lane
//   ever puts a car on a sidewalk, in oncoming traffic, or in a
//   parked car. Lane changes only to the same-direction neighbour.
//
// SPAWN / DESPAWN — no pop-in visible (Pope Dec 30: pop-in far/faded):
//   A car may only spawn >=42m from the player AND (behind the camera
//   view cone OR >=55m away), at a road end (cross street / gate veil),
//   with opacity 0 fading in over the first 12m travelled. On a ~100m
//   street that far+faded entry is the no-pop rule (Pope Dec 30). If no legal
//   spawn point exists (player camping the gate watching both ends),
//   spawning DEFERS — density yields to the no-pop rule, always.
//   Despawn mirrors it: fade out over the last 12m before the road
//   end, removal only at opacity ~0 or >=110m from the player. An
//   opaque car is never deleted in view.
//
// STOPPING: perception corridor ahead (lateral |dx| < 1.35m). Sources:
//   player, G.enemies/G.soldiers bodies, other traffic (car-following
//   queue), dead traffic (wreck blocks the lane), G.colliders AABBs
//   intruding into the lane, plus api.setObstacles()/opts.obstacles()
//   for other hands (minions, builder props, market stalls...).
//   Braking is distance-based (v = sqrt(2*a*gap)) with a hard
//   anti-tunnel clamp: the bumper can never cross the stop point,
//   even at low fps. Blocked >1.2s honks, >2.5s driver barks,
//   blocked >6s by a STATIC obstacle lane-changes around it if the
//   neighbour lane is clear. Cars never lane-change around the
//   player (readable, safe) — they stop, honk, and talk trash.
//
// FACTION CARS (factions.js colours): Receipts red / Teal Kings teal /
//   Police blue+white lightbar / Pink Cloud pink, mixed with civilian
//   paint + taxis. Faction drivers cruise faster, tailgate closer,
//   bark threats; Pink Cloud stops gentler and barks friendly; Police
//   patrol share rises with heat and a police car stops + barks at a
//   hot player instead of cruising past. Rival faction cars passing
//   in the oncoming lane honk/bark (stare-down, no shooting — guns
//   hand owns gunfire).
//
// PERF: pooled cars (preallocated, reused), hard cap active
//   (default 12, max 16 — game proper first, phone later per Pope Dec 30), zero allocation in tick,
//   staggered perception (each car senses every 3rd frame), global
//   honk/bark rate caps, bounded event ring. LOD by distance:
//   near <35m full detail + speech bubble, mid 35-70m detail frozen,
//   far >70m body+glass only. Instancing migration plan: see
//   README-traffic.md (per-instance alpha fade is why pooled groups
//   with shared geometry/materials come first).
//
// PLAIN BROWSER JS, no imports. Wire: include file, then
//   try { initTraffic(G) } catch (e) { console.error('traffic', e) }
// HEADLESS: with no THREE/document the whole sim (lanes, spawn rules,
// braking, honk/bark events, faction mix, cap, LOD) still runs —
// that is what traffic.test.js exercises in Node.
// EXPOSES: G.trafficSystem + G.trafficCars (live refs for other hands;
// does NOT clobber world.js's traffic array).
// =====================================================================

function initTraffic(G, opts) {
  'use strict';
  if (!G) throw new Error('initTraffic(G): G required');
  if (G.trafficSystem && G.trafficSystem._installed) return G.trafficSystem;
  opts = opts || {};
  var THREE = G.THREE || null;
  var scene = G.scene || null;
  if (!Array.isArray(G.tickers)) G.tickers = [];
  if (!Array.isArray(G.colliders)) G.colliders = [];
  if (!Array.isArray(G.shootables)) G.shootables = [];

  // ---------------- constants (the contract, exported for tests) ----
  var ROAD_HALF = 10, ROAD_WIDTH = 20;
  var Z_NORTH_END = -72;          // cross street, past war block -61
  var Z_SOUTH_END = 28;           // before home gate z=31, never home
  var LANES = [
    { id: 'nb-inner', x:  2.6, dir: -1 },
    { id: 'nb-outer', x:  6.0, dir: -1 },
    { id: 'sb-inner', x: -2.6, dir:  1 },
    { id: 'sb-outer', x: -6.0, dir:  1 }
  ];
  var CAR_HW = 0.9, CAR_HL = 2.15;         // half width / half length
  var SPAWN_MIN_DIST = 42;                 // never spawn closer
  var SPAWN_VIEW_DIST = 55;                // in view needs this far
  var DESPAWN_DIST = 110;
  var FADE_M = 12, FADE_OUT_M = 9;                         // fade in/out travel metres
  var HARD_CAP = 16;
  var maxActive = Math.max(1, Math.min(HARD_CAP,
    (typeof opts.maxActive === 'number') ? opts.maxActive
      : (opts.phone ? 8 : 12)));
  var SENSE_EVERY = 3;                     // frames between perceptions
  var HONK_AFTER = 1.2, BARK_AFTER = 2.5, LANECHANGE_AFTER = 6;
  var HONK_COOLDOWN = 2.8, BARK_COOLDOWN = 6;
  var GLOBAL_HONK_GAP = 0.25, GLOBAL_BARK_GAP = 1.8;
  var MAX_HONK_VOICES = 3;

  // ---------------- deterministic rng (seedable for tests) ----------
  var seed = (typeof opts.seed === 'number') ? opts.seed : 222030;
  function rng() {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function R(a, b) { return a + rng() * (b - a); }
  function pick(arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // ---------------- factions + paint + barks ------------------------
  var FACTIONS = {
    civilian: { name: 'Civilian',    color: null,     css: '#ffffff' },
    receipts: { name: 'Receipts',    color: 0xe01f2e, css: '#ff3344' },
    teal:     { name: 'Teal Kings',  color: 0x0fbfae, css: '#2ee6c8' },
    police:   { name: 'Police',      color: 0x2f7bff, css: '#5aa2ff' },
    pink:     { name: 'Pink Cloud',  color: 0xff5fa2, css: '#ff5fa2' }
  };
  var CIVILIAN_PAINT = [0xd8d3c8, 0x3a3f4a, 0x2e5a8a, 0x8a2432, 0x2e7a5e,
                        0x5e3a7a, 0x9a958c, 0x1e8a8a, 0x704214];
  // Gangster driver barks — original lines, by faction + trigger.
  // blocked = stuck behind you/obstacle, nearMiss = you cut it close,
  // rival = enemy faction car passing, cruise = ambient street talk.
  var BARKS = {
    civilian: {
      blocked:  ['Move, fool! This MY street!', 'You standin in the road like you own it?!',
                 'Get yo ass out the lane!', 'I got places to be, move!'],
      nearMiss: ['Watch it! You tryna die today?!', 'Fool almost got flattened!'],
      rival:    ['...'], cruise: ['Pink Cloud run this block now.', 'Keep it movin, keep it movin.']
    },
    receipts: {
      blocked:  ['Receipts comin through — MOVE!', 'You blockin Receipts? Bad idea, homie.',
                 'Shift it or get shifted!'],
      nearMiss: ['You lucky I braked, fool!'],
      rival:    ['Teal Kings? On OUR block?!', 'We see you, teal!'],
      cruise:   ['Receipts collect. Always.', 'This corner pays us.']
    },
    teal: {
      blocked:  ['Teal Kings rollin — clear out!', 'Move or get moved, simple.',
                 'You in the Kings lane, fool!'],
      nearMiss: ['Next time I dont brake!'],
      rival:    ['Receipts?! Wrong street, red!', 'Kings see everything.'],
      cruise:   ['Teal run the north side.', 'Kings dont stop for nobody.']
    },
    police: {
      blocked:  ['Clear the roadway! NOW!', 'Step out of the street, citizen!',
                 'Move along or get cited!'],
      nearMiss: ['Thats reckless endangerment!'],
      rival:    ['All units, gang vehicle spotted.'],
      cruise:   ['Patrolling Pink Cloud district.', 'Keep this street clean.']
    },
    pink: {
      blocked:  ['Ayy, family — lemme through!', 'Pink Cloud comin through, love!',
                 'Move sweetie, souls to collect!'],
      nearMiss: ['Careful baby, we need you alive!'],
      rival:    ['Wrong block, rival. Ours is pink.'],
      cruise:   ['We collect souls, now we sell souls.', '222 forever, baby.']
    }
  };

  // ---------------- state -------------------------------------------
  var elapsed = 0, frame = 0;
  var cars = [];                 // pool, length == HARD_CAP, reused
  var extraObstacles = [];       // api.setObstacles([{x,z,r,kind}])
  var events = [];               // bounded ring: spawn/despawn/honk/bark/stop
  var lastHonkAt = -99, lastBarkAt = -99, honkVoices = 0;
  var spawnTimer = 0, stats = { spawned: 0, despawned: 0, deferred: 0,
                                honks: 0, barks: 0, stops: 0, laneChanges: 0 };
  function logEvent(type, car, extra) {
    events.push({ t: elapsed, type: type, car: car ? car.id : null,
                  faction: car ? car.faction : null, extra: extra || null });
    if (events.length > 256) events.splice(0, events.length - 256);
  }
  function playerPos() {
    if (typeof G.playerPos === 'function') {
      try { var p = G.playerPos(); if (p) return p; } catch (e) {}
    }
    if (G.player && G.player.group && G.player.group.position)
      return G.player.group.position;
    return { x: 0, y: 0, z: 36 };
  }
  function heat() {
    return (G.state && typeof G.state.heat === 'number') ? G.state.heat : 0;
  }
  // Camera forward on XZ if the host provides it; else player yaw.
  function viewDir() {
    if (typeof opts.viewDir === 'function') return opts.viewDir();
    if (G.camera && G.camera.getWorldDirection && THREE) {
      var v = new THREE.Vector3(); G.camera.getWorldDirection(v);
      var l = Math.sqrt(v.x * v.x + v.z * v.z) || 1;
      return { x: v.x / l, z: v.z / l };
    }
    var yaw = (G.player && typeof G.player.yaw === 'number') ? G.player.yaw : 0;
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }
  function inView(px, pz, x, z) {
    var dx = x - px, dz = z - pz, d = Math.sqrt(dx * dx + dz * dz) || 1;
    var vd = viewDir();
    return (dx / d) * vd.x + (dz / d) * vd.z > 0.25;   // ~75deg half-cone
  }

  // ---------------- car pool ----------------------------------------
  function makePoolCar(i) {
    return {
      id: i, active: false, dead: false, faction: 'civilian', taxi: false,
      lane: LANES[0], laneFromX: 0, laneTo: null, laneChangeT: 1,
      x: 0, z: 0, y: 0, yaw: 0, speed: 0, cruise: 9, opacity: 0,
      travelled: 0, blockedFor: 0, clearFor: 0, wasStopped: false,
      honkCd: 0, barkCd: 0, rivalCd: 0, senseGap: 1e9, senseKind: null,
      senseSpeed: 0, lod: 'far', group: null, parts: null, bubble: null,
      bubbleT: 0, color: 0xd8d3c8, hp: 120, wheelSpin: 0
    };
  }
  for (var pi = 0; pi < HARD_CAP; pi++) cars.push(makePoolCar(pi));
  function activeCount() {
    var n = 0; for (var i = 0; i < cars.length; i++) if (cars[i].active) n++;
    return n;
  }

  // ---------------- visuals (optional, shared geo/mat via G.box) ----
  function buildVisual(car) {
    if (!THREE || !scene || !G.box || !G.cyl) return;
    var group = new THREE.Group();
    group.position.set(car.x, 0, car.z);
    scene.add(group);
    var body = G.box(group, 0, 0.62, 0, 1.8, 0.72, 4.3, car.color,
      { metal: 0.35, rough: 0.35, shadow: true });
    var glass = G.box(group, 0, 1.24, 0.15, 1.64, 0.56, 2.15, 0x18242e,
      { metal: 0.2, rough: 0.15, shadow: true });
    var roof = G.box(group, 0, 1.57, 0.15, 1.5, 0.1, 1.95, car.color,
      { metal: 0.35, rough: 0.35, shadow: true });
    var wheels = [];
    [[-0.82, -1.45], [0.82, -1.45], [-0.82, 1.45], [0.82, 1.45]].forEach(function (w) {
      wheels.push(G.cyl(group, w[0], 0.34, w[1], 0.34, 0.34, 0.24, 0x141416,
        { seg: 12, rz: Math.PI / 2, rough: 0.9 }));
    });
    var head = G.box(group, 0, 0.72, -2.16, 1.45, 0.18, 0.06, 0xfff2b0,
      { emissive: 0xffdf80 });
    var tail = G.box(group, 0, 0.72, 2.16, 1.45, 0.16, 0.06, 0xaa1122,
      { emissive: 0x881122 });
    // faction stripe + driver silhouette (near LOD detail)
    var f = FACTIONS[car.faction];
    var stripe = null, sign = null, lightbar = null, driver = null;
    if (car.faction !== 'civilian') {
      stripe = G.box(group, 0, 0.95, 0, 1.84, 0.22, 4.34, f.color,
        { emissive: f.color, rough: 0.4 });
    }
    if (car.taxi)
      sign = G.box(group, 0, 1.78, 0.15, 0.7, 0.3, 0.34, 0xffffff,
        { emissive: 0xcccc99 });
    if (car.faction === 'police')
      lightbar = G.box(group, 0, 1.78, 0.15, 1.2, 0.18, 0.4, 0x2f7bff,
        { emissive: 0xff2244 });
    driver = G.box(group, -0.38, 1.28, -0.25, 0.42, 0.55, 0.3, 0x2a2a30,
      { rough: 0.9 });
    car.group = group;
    car.parts = { body: body, glass: glass, roof: roof, wheels: wheels,
                  head: head, tail: tail, stripe: stripe, sign: sign,
                  lightbar: lightbar, driver: driver };
    // shootable like world.js cars: wreck stops and blocks its lane
    var shoot = { hp: 120, kind: 'car', headY: 1.1,
      onHit: function () { if (shoot.hp <= 0) shoot.onDie(); },
      onDie: function () {
        if (car.dead) return;
        car.dead = true; car.speed = 0; shoot._dead = true;
        if (typeof G.explodeAt === 'function' && THREE)
          G.explodeAt(new THREE.Vector3(car.x, 0.8, car.z), 4.6, 55);
        logEvent('wreck', car);
      } };
    body.userData.shoot = shoot; car.shoot = shoot;
    G.shootables.push(body);
    applyOpacity(car);
  }
  function applyOpacity(car) {
    if (!car.parts) return;
    var o = clamp(car.opacity, 0, 1);
    for (var k in car.parts) {
      var p = car.parts[k]; if (!p) continue;
      var list = Array.isArray(p) ? p : [p];
      for (var i = 0; i < list.length; i++) {
        var m = list[i].material; if (!m) continue;
        // shared cached materials must not be faded globally: clone once
        if (!list[i].userData._ownMat && m.clone) {
          list[i].material = m = m.clone(); list[i].userData._ownMat = true;
        }
        m.transparent = o < 0.999; m.opacity = o;
      }
    }
    if (car.group) car.group.visible = car.active && o > 0.01;
  }
  function teardownVisual(car) {
    if (car.parts && car.parts.body) {
      var i = G.shootables.indexOf(car.parts.body);
      if (i >= 0) G.shootables.splice(i, 1);
    }
    if (car.group && car.group.parent) car.group.parent.remove(car.group);
    car.group = null; car.parts = null; car.bubble = null;
  }

  // ---------------- spawning ----------------------------------------
  function chooseFaction() {
    var h = heat(), roll = rng();
    var policeShare = h >= 2 ? 0.30 : (h >= 1 ? 0.18 : 0.07);
    if (roll < 0.52) return 'civilian';
    roll -= 0.52;
    if (roll < policeShare) return 'police';
    roll -= policeShare;
    var rest = 1 - 0.52 - policeShare;
    if (roll < rest * 0.36) return 'receipts';
    if (roll < rest * 0.72) return 'teal';
    return 'pink';
  }
  // Legal spawn point for a lane, or null (defer). Cars enter from the
  // far ring behind their travel direction, clamped to road ends.
  function spawnPoint(lane, pp) {
    var wantZ = pp.z - lane.dir * R(88, 102);   // upstream of player
    var z = clamp(wantZ, Z_NORTH_END, Z_SOUTH_END);
    var dx = lane.x - pp.x, dz = z - pp.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < SPAWN_MIN_DIST) return null;
    if (dist < SPAWN_VIEW_DIST && inView(pp.x, pp.z, lane.x, z)) return null;
    // no spawning on top of another car in the same lane
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.active && c.lane === lane && Math.abs(c.z - z) < 14) return null;
    }
    return { x: lane.x, z: z, dist: dist };
  }
  function trySpawn(forceFaction) {
    if (activeCount() >= maxActive) return null;
    var pp = playerPos();
    // shuffle lane order so both directions / inner+outer fill evenly
    var order = [0, 1, 2, 3];
    for (var s = order.length - 1; s > 0; s--) {
      var j = Math.floor(rng() * (s + 1)), tmp = order[s];
      order[s] = order[j]; order[j] = tmp;
    }
    for (var oi = 0; oi < order.length; oi++) {
      var lane = LANES[order[oi]];
      var pt = spawnPoint(lane, pp);
      if (!pt) continue;
      var car = null;
      for (var i = 0; i < cars.length; i++)
        if (!cars[i].active) { car = cars[i]; break; }
      if (!car) return null;
      car.active = true; car.dead = false; car.hp = 120;
      car.faction = forceFaction || chooseFaction();
      car.taxi = car.faction === 'civilian' && rng() < 0.18;
      car.color = car.taxi ? 0xf2c230
        : (FACTIONS[car.faction].color !== null
            ? FACTIONS[car.faction].color : pick(CIVILIAN_PAINT));
      car.lane = lane; car.laneTo = null; car.laneChangeT = 1;
      car.x = pt.x; car.z = pt.z;
      car.yaw = lane.dir < 0 ? 0 : Math.PI;
      var base = car.faction === 'civilian' ? R(7.5, 9.5)
        : car.faction === 'pink' ? R(8.5, 10) : R(10, 12.5);
      car.cruise = base; car.speed = base * 0.85;
      car.opacity = 0; car.travelled = 0;
      car.blockedFor = 0; car.clearFor = 0; car.wasStopped = false;
      car.honkCd = 0; car.barkCd = R(0, 3); car.rivalCd = R(2, 8);
      car.senseGap = 1e9; car.senseKind = null; car.senseSpeed = 0;
      car.spawnDist = pt.dist;
      buildVisual(car);
      stats.spawned++;
      logEvent('spawn', car, { lane: lane.id, dist: Math.round(pt.dist) });
      return car;
    }
    stats.deferred++;
    return null;
  }
  function despawn(car, why) {
    teardownVisual(car);
    car.active = false; car.opacity = 0; car.speed = 0;
    stats.despawned++;
    logEvent('despawn', car, { why: why });
  }

  // ---------------- honk + barks ------------------------------------
  function honk(car, why) {
    if (car.honkCd > 0 || elapsed - lastHonkAt < GLOBAL_HONK_GAP) return false;
    var pp = playerPos();
    var dist = Math.sqrt((car.x - pp.x) * (car.x - pp.x) +
                         (car.z - pp.z) * (car.z - pp.z));
    car.honkCd = HONK_COOLDOWN; lastHonkAt = elapsed; stats.honks++;
    logEvent('honk', car, { why: why || 'blocked', dist: Math.round(dist) });
    if (typeof G.playHonk === 'function') {
      try { G.playHonk(car, dist); } catch (e) {}
      return true;
    }
    // synth dual-tone horn, distance gain, voice-capped (audio.js law:
    // shared ctx from core, unlock on first gesture is core's job)
    if (typeof G.audioCtx === 'function' && honkVoices < MAX_HONK_VOICES) {
      try {
        var ctx = G.audioCtx(); if (!ctx) return true;
        honkVoices++;
        var t0 = ctx.currentTime, dur = why === 'rival' ? 0.22 : 0.38;
        var gain = ctx.createGain();
        var vol = clamp(14 / Math.max(6, dist), 0.04, 0.5);
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
        gain.gain.setValueAtTime(vol, t0 + dur - 0.05);
        gain.gain.linearRampToValueAtTime(0, t0 + dur);
        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = clamp(3200 - dist * 30, 700, 3200);
        gain.connect(lp); lp.connect(ctx.destination);
        [370, 466].forEach(function (fq) {
          var o = ctx.createOscillator();
          o.type = 'square'; o.frequency.value = fq * (car.taxi ? 1.12 : 1);
          o.connect(gain); o.start(t0); o.stop(t0 + dur + 0.02);
        });
        setTimeout(function () { honkVoices--; }, (dur + 0.1) * 1000);
      } catch (e) { honkVoices = Math.max(0, honkVoices - 1); }
    }
    return true;
  }
  function bark(car, kind) {
    if (car.barkCd > 0 || elapsed - lastBarkAt < GLOBAL_BARK_GAP) return null;
    var pp = playerPos();
    var dist = Math.sqrt((car.x - pp.x) * (car.x - pp.x) +
                         (car.z - pp.z) * (car.z - pp.z));
    if (dist > 38) return null;              // nobody hears it, skip
    var lines = (BARKS[car.faction] || BARKS.civilian)[kind] ||
                BARKS[car.faction].blocked;
    var text = pick(lines);
    car.barkCd = BARK_COOLDOWN; lastBarkAt = elapsed; stats.barks++;
    logEvent('bark', car, { kind: kind, text: text });
    if (typeof opts.onBark === 'function') {
      try { opts.onBark(car, text, kind); } catch (e) {}
    }
    if (typeof G.bark === 'function') {
      try { G.bark(text, { x: car.x, y: 2.2, z: car.z }, FACTIONS[car.faction].css); }
      catch (e) {}
    } else if (THREE && car.group && G.textSprite) {
      if (car.bubble) car.group.remove(car.bubble);
      car.bubble = G.textSprite(text, FACTIONS[car.faction].css, 0.85);
      car.bubble.position.set(0, 2.35, 0);
      car.group.add(car.bubble); car.bubbleT = 2.4;
    }
    return text;
  }

  // ---------------- perception --------------------------------------
  // Nearest thing in the corridor ahead. Returns via car.sense*.
  // gap = bumper-to-obstacle metres; kind drives stop gap + behaviour.
  function sense(car) {
    var dir = car.lane.dir, best = 1e9, kind = null, speed = 0;
    function consider(ox, oz, halfDepth, k, oSpeed, latTol) {
      if (Math.abs(ox - car.x) > (latTol || 1.35)) return;
      var ahead = (oz - car.z) * dir - CAR_HL - halfDepth;
      if (ahead > -0.5 && ahead < best) { best = ahead; kind = k; speed = oSpeed || 0; }
    }
    var pp = playerPos();
    consider(pp.x, pp.z, 0.35, 'player', 0);
    for (var bi = 0; bi < 2; bi++) {
      var bodies = bi === 0 ? G.enemies : G.soldiers;
      if (!Array.isArray(bodies)) continue;
      for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (!b || b.dead) continue;
      var bp = (b.group && b.group.position) || b.position || b;
      if (typeof bp.x === 'number') consider(bp.x, bp.z, 0.35, 'person', 0);
      }
    }
    for (var j = 0; j < cars.length; j++) {
      var o = cars[j];
      if (!o.active || o === car) continue;
      if (o.lane.dir === dir)
        consider(o.x, o.z, CAR_HL, o.dead ? 'wreck' : 'car', o.speed, 1.5);
    }
    for (var k = 0; k < G.colliders.length; k++) {
      var c = G.colliders[k];
      if (!c || typeof c.x !== 'number') continue;
      // only colliders intruding into the road can block a lane
      if (Math.abs(c.x) > ROAD_HALF) continue;
      consider(c.x, c.z, c.hd || 0.5, 'obstacle', 0,
               CAR_HW + (c.hw || 0.5));
    }
    for (var ei = 0; ei < 2; ei++) {
      var extra = extraObstacles;
      if (ei === 1) {
        if (typeof opts.obstacles !== 'function') break;
        try { extra = opts.obstacles() || []; } catch (e) { break; }
      }
      for (var m = 0; m < extra.length; m++) {
        var e = extra[m]; if (!e) continue;
        consider(e.x, e.z, e.r || 0.4, e.kind || 'obstacle', e.speed || 0,
                 CAR_HW + (e.r || 0.4));
      }
    }
    car.senseGap = best; car.senseKind = kind; car.senseSpeed = speed;
  }
  function stopGapFor(car) {
    if (car.senseKind === 'player')
      return car.faction === 'pink' ? 4.2 : 3.2;
    if (car.senseKind === 'car') return car.faction === 'civilian' ? 2.6 : 2.0;
    if (car.senseKind === 'person') return 3.0;
    return 2.2;   // obstacle / wreck
  }
  function neighbourLane(car) {
    for (var i = 0; i < LANES.length; i++)
      if (LANES[i].dir === car.lane.dir && LANES[i] !== car.lane) return LANES[i];
    return null;
  }
  function laneClearFor(car, lane) {
    // no car/obstacle beside or just ahead in the target lane
    for (var i = 0; i < cars.length; i++) {
      var o = cars[i];
      if (!o.active || o === car) continue;
      if (Math.abs(o.x - lane.x) < 1.6 && Math.abs(o.z - car.z) < 9) return false;
    }
    for (var k = 0; k < G.colliders.length; k++) {
      var c = G.colliders[k];
      if (c && Math.abs(c.x) <= ROAD_HALF &&
          Math.abs(c.x - lane.x) < CAR_HW + (c.hw || 0.5) &&
          Math.abs(c.z - car.z) < 9) return false;
    }
    var pp = playerPos();
    if (Math.abs(pp.x - lane.x) < 1.6 && Math.abs(pp.z - car.z) < 9) return false;
    return true;
  }

  // ---------------- per-car tick ------------------------------------
  function tickCar(car, dt) {
    var pp = playerPos();
    var distP = Math.sqrt((car.x - pp.x) * (car.x - pp.x) +
                          (car.z - pp.z) * (car.z - pp.z));
    car.lod = distP < 35 ? 'near' : (distP < 70 ? 'mid' : 'far');
    car.honkCd = Math.max(0, car.honkCd - dt);
    car.barkCd = Math.max(0, car.barkCd - dt);
    car.rivalCd = Math.max(0, car.rivalCd - dt);
    if (car.bubbleT > 0) {
      car.bubbleT -= dt;
      if (car.bubbleT <= 0 && car.bubble && car.group) {
        car.group.remove(car.bubble); car.bubble = null;
      }
    }
    if (car.dead) { car.speed = 0; syncVisual(car, dt); return; }

    // staggered perception; far cars sense at half rate again
    var every = car.lod === 'far' ? SENSE_EVERY * 2 : SENSE_EVERY;
    if ((frame + car.id) % every === 0) sense(car);

    // desired speed from braking curve
    var target = car.cruise;
    var gap = car.senseGap, stopGap = stopGapFor(car);
    var blocked = false;
    if (gap < 26) {
      var usable = Math.max(0, gap - stopGap);
      var brakeV = Math.sqrt(2 * 6.5 * usable) + car.senseSpeed;
      if (brakeV < target) target = brakeV;
      if (gap < stopGap + 6 && car.speed < 0.6) blocked = true;
      if (gap <= stopGap + 0.05) { target = 0; blocked = true; }
    }
    // police + hot player nearby: stop and bark instead of cruising by
    if (car.faction === 'police' && heat() >= 2 && distP < 16 &&
        Math.abs(pp.x - car.x) < 4) {
      target = 0; blocked = true;
      if (car.speed < 0.6) bark(car, 'blocked');
    }
    // driver reaction delay before pulling away again
    if (target > car.speed + 0.1 && car.wasStopped) {
      car.clearFor += dt;
      if (car.clearFor < 0.45) target = car.speed;
    } else car.clearFor = 0;

    var accel = target > car.speed ? 3.2
      : (gap < 4 && car.speed > 4 ? -14 : -9);   // emergency brake
    car.speed = target > car.speed
      ? Math.min(target, car.speed + 3.2 * dt)
      : Math.max(target, car.speed + accel * dt);
    car.speed = clamp(car.speed, 0, 14);
    if (target === 0 && car.speed < 0.08) car.speed = 0;

    // blocked behaviour: honk, bark, eventually lane-change (static only)
    if (blocked && car.speed < 0.6) {
      if (!car.wasStopped) { stats.stops++; logEvent('stop', car,
        { kind: car.senseKind }); }
      car.wasStopped = true; car.blockedFor += dt;
      if (car.blockedFor > HONK_AFTER) honk(car, 'blocked');
      if (car.blockedFor > BARK_AFTER &&
          (car.senseKind === 'player' || car.senseKind === 'person' ||
           car.senseKind === 'car'))
        bark(car, 'blocked');
      if (car.blockedFor > LANECHANGE_AFTER &&
          (car.senseKind === 'obstacle' || car.senseKind === 'wreck') &&
          !car.laneTo) {
        var nl = neighbourLane(car);
        if (nl && laneClearFor(car, nl)) {
          car.laneFromX = car.x; car.laneTo = nl; car.laneChangeT = 0;
          car.blockedFor = 0; stats.laneChanges++;
          logEvent('lanechange', car, { to: nl.id });
          honk(car, 'lanechange');
        }
      }
    } else {
      if (car.speed > 1) { car.wasStopped = false; car.blockedFor = 0; }
    }
    // near-miss: hard brake for the player at speed = screaming driver
    if (car.senseKind === 'player' && gap > 0 && gap < 5 &&
        car.speed > 5 && accel < -9) {
      honk(car, 'nearmiss'); bark(car, 'nearMiss');
    }

    // rival stare-down: enemy faction car in oncoming lane, close pass
    if (car.rivalCd <= 0 && car.faction !== 'civilian' &&
        car.faction !== 'police') {
      for (var i = 0; i < cars.length; i++) {
        var o = cars[i];
        if (!o.active || o === car || o.lane.dir === car.lane.dir) continue;
        if (o.faction === 'civilian' || o.faction === 'police' ||
            o.faction === car.faction) continue;
        if (Math.abs(o.z - car.z) < 7 && Math.abs(o.x - car.x) < 9) {
          car.rivalCd = R(9, 16);
          honk(car, 'rival'); bark(car, 'rival');
          break;
        }
      }
    }
    // rare ambient cruise bark, near only
    if (car.lod === 'near' && car.speed > 4 && rng() < dt * 0.008)
      bark(car, 'cruise');

    // move: lane following with lateral spring + tiny wander
    var laneX = car.lane.x;
    if (car.laneTo) {
      car.laneChangeT = Math.min(1, car.laneChangeT + dt / 2.5);
      var s = car.laneChangeT;
      var smooth = s * s * (3 - 2 * s);
      laneX = car.laneFromX + (car.laneTo.x - car.laneFromX) * smooth;
      if (s >= 1) { car.lane = car.laneTo; car.laneTo = null; }
      if (car.speed < 2 && gap > 6) car.speed = Math.min(car.cruise * 0.5, car.speed + 3 * dt);
    }
    var wander = Math.sin(elapsed * 0.7 + car.id * 2.3) * 0.12;
    var prevX = car.x;
    car.x += clamp((laneX + wander) - car.x, -1.6 * dt, 1.6 * dt);
    car.x = clamp(car.x, -ROAD_HALF + CAR_HW, ROAD_HALF - CAR_HW);

    var dz = car.lane.dir * car.speed * dt;
    // anti-tunnel: bumper never crosses the stop point
    if (gap < 26 && car.senseKind) {
      var maxDz = Math.max(0, gap - stopGap) ;
      if (Math.abs(dz) > maxDz && car.senseSpeed === 0)
        dz = car.lane.dir * maxDz;
    }
    car.z += dz;
    car.travelled += Math.abs(dz);
    var latV = dt > 0 ? (car.x - prevX) / dt : 0;
    car.yaw = (car.lane.dir < 0 ? 0 : Math.PI) +
      clamp(latV * 0.06 * (car.lane.dir < 0 ? 1 : -1), -0.18, 0.18);

    // fade in over first FADE_M, fade out over last FADE_M to road end
    var toEnd = car.lane.dir < 0 ? car.z - Z_NORTH_END
                                 : Z_SOUTH_END - car.z;
    var fadeIn = clamp(car.travelled / FADE_M, 0, 1);
    // stopped cars stay solid (no ghost car honking at you); fade-out
    // only while actually rolling out through gate veil / cross street
    var fadeOut = (car.speed > 0.8 || toEnd < 2)
      ? clamp(toEnd / FADE_OUT_M, 0, 1) : 1;
    var wantOpacity = Math.min(fadeIn, fadeOut);
    car.opacity += clamp(wantOpacity - car.opacity, -2.5 * dt, 2.5 * dt);

    syncVisual(car, dt);

    // despawn: only faded out at the end, or far from player
    if (toEnd <= 0.2 && car.opacity <= 0.08) despawn(car, 'road-end');
    else if (distP >= DESPAWN_DIST) despawn(car, 'far');
    else if (toEnd < -4) despawn(car, 'past-end');  // z>32 / z<-76 hard stop
  }
  function syncVisual(car, dt) {
    if (!car.group) return;
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.yaw;
    applyOpacity(car);
    if (!car.parts) return;
    var near = car.lod === 'near', far = car.lod === 'far';
    // LOD: far = body+glass+roof only; mid adds wheels/lights/stripe
    car.parts.wheels.forEach(function (w) { w.visible = !far; });
    car.parts.head.visible = !far; car.parts.tail.visible = !far;
    if (car.parts.stripe) car.parts.stripe.visible = !far;
    if (car.parts.driver) car.parts.driver.visible = near;
    if (car.parts.sign) car.parts.sign.visible = !far;
    if (car.parts.lightbar) {
      car.parts.lightbar.visible = !far;
      if (car.parts.lightbar.material && car.parts.lightbar.material.emissive)
        car.parts.lightbar.material.emissive.setHex(
          Math.sin(elapsed * 14 + car.id) > 0 ? 0xff2244 : 0x2244ff);
    }
    if (!far && car.speed > 0) {
      car.wheelSpin += car.speed * dt / 0.34;
      car.parts.wheels.forEach(function (w) { w.rotation.x = car.wheelSpin; });
    }
    // brake lights flare while stopping
    if (car.parts.tail.material && car.parts.tail.material.emissiveIntensity !== undefined)
      car.parts.tail.material.emissiveIntensity =
        (car.wasStopped || car.speed < car.cruise * 0.5) ? 2.2 : 0.7;
  }

  // ---------------- main tick ---------------------------------------
  function tick(dt) {
    dt = Math.min(dt || 0.016, 0.05);
    elapsed += dt; frame++;
    // maintain density up to cap, one spawn attempt per 0.7s
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTimer = 0.7;
      for (var a = 0; a < 2 && activeCount() < maxActive; a++) trySpawn();
    }
    for (var i = 0; i < cars.length; i++)
      if (cars[i].active) tickCar(cars[i], dt);
  }

  // ---------------- API ---------------------------------------------
  var api = {
    _installed: true,
    tick: tick,
    cars: function () { return cars.filter(function (c) { return c.active; }); },
    pool: cars,
    activeCount: activeCount,
    maxActive: function () { return maxActive; },
    setMaxActive: function (n) {
      maxActive = Math.max(1, Math.min(HARD_CAP, n | 0));
      // over cap: retire farthest faded/far cars first, never pop near ones
      var pp = playerPos();
      var act = api.cars().sort(function (a, b) {
        var da = (a.x - pp.x) * (a.x - pp.x) + (a.z - pp.z) * (a.z - pp.z);
        var db = (b.x - pp.x) * (b.x - pp.x) + (b.z - pp.z) * (b.z - pp.z);
        return db - da;
      });
      for (var i = 0; i < act.length && activeCount() > maxActive; i++) {
        var c = act[i];
        var d = Math.sqrt((c.x - pp.x) * (c.x - pp.x) +
                          (c.z - pp.z) * (c.z - pp.z));
        if (d >= SPAWN_MIN_DIST) despawn(c, 'cap');
      }
      return maxActive;
    },
    spawnNow: function (faction) { return trySpawn(faction); },
    setObstacles: function (list) { extraObstacles = list || []; },
    honk: honk, bark: bark,
    events: events, stats: stats,
    lanes: LANES, factions: FACTIONS, barks: BARKS,
    constants: {
      ROAD_WIDTH: ROAD_WIDTH, ROAD_HALF: ROAD_HALF,
      Z_NORTH_END: Z_NORTH_END, Z_SOUTH_END: Z_SOUTH_END,
      SPAWN_MIN_DIST: SPAWN_MIN_DIST, SPAWN_VIEW_DIST: SPAWN_VIEW_DIST,
      DESPAWN_DIST: DESPAWN_DIST, FADE_M: FADE_M, FADE_OUT_M: FADE_OUT_M, HARD_CAP: HARD_CAP,
      CAR_HW: CAR_HW, CAR_HL: CAR_HL
    },
    lodPlan: {
      near: '<35m full detail, driver, bubble, wheel spin, brake flare',
      mid: '35-70m no driver/bubble updates, wheels+lights+stripe',
      far: '>70m body+glass+roof only (3 meshes), perception half rate',
      cap: 'active <= ' + maxActive + ' default, hard ' + HARD_CAP +
           '; pooled, zero alloc in tick, staggered perception',
      instancing: 'GLB era: one InstancedMesh per part per model ' +
        '(body/glass/roof/wheels), instanceColor for paint/faction, ' +
        'matrix writes only for active cars; pooled groups now because ' +
        'per-car alpha fade + shootable body need per-car material/mesh'
    },
    dispose: function () {
      cars.forEach(function (c) { if (c.active) despawn(c, 'dispose'); });
      var i = G.tickers.indexOf(tick);
      if (i >= 0) G.tickers.splice(i, 1);
      G.trafficSystem = null; G.trafficCars = [];
    }
  };
  G.trafficSystem = api;
  G.trafficCars = cars;      // live pool refs; check .active
  G.tickers.push(tick);
  return api;
}

if (typeof window !== 'undefined') window.initTraffic = initTraffic;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initTraffic: initTraffic };
}
