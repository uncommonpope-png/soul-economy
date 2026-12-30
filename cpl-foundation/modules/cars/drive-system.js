// =====================================================================
// PINK CLOUD EMPIRE — cars/drive-system.js  (Cars hand 2: drivable)
// Real cars you walk up to, get in, and DRIVE: arcade physics
// (accel / brake / reverse / steer / handbrake drift), circle-vs-solid
// collision with slide + impact damage, chase camera, enter/exit by
// proximity. Additive module — touches nothing in prototype/.
//
// PLAIN BROWSER JS, no imports/exports in the game path (same contract
// as prototype/modules/*.js and guns/gun-store.js). Core/assembler:
// include this file, then
//   try { initDriveSystem(G) } catch (e) { console.error('drive', e) }
// AFTER initControls + initCamera2 + initClearView + world modules:
// tickers run in push order after core movement, so this ticker must
// be pushed last to own the camera + pin the player while driving,
// and G.colliders / G.worldBounds must already exist (read live).
//
// HEADING LAW (core convention, inspected core.html): forward(yaw) =
// (-sin yaw, -cos yaw); bodyYaw = atan2(-vx, -vz). Car mesh front is
// -Z (headlights at -Z), group.rotation.y = yaw. Steer +1 = right
// (D / ▶): facing -Z, right is +X, so yaw DEcreases turning right.
//
// CONTRACTS USED: G.THREE/scene/camera/player{group,yaw}/input{mx,mz}/
// tickers[]/colliders[{x,z,hw,hd}]/worldBounds/playerPos()/box/cyl/
// setPrompt?/toast?/shake?/spawnParticles?  (all optional-chained)
// EXPOSES: G.drive { spawnCar, cars, nearest, enter, exit, driving,
//   activeCar, input, setTouchInput, phoneSpec, serialize, restore,
//   reset, tick, pure:{createCar,stepCar,chaseCamera,...} }
// HEADLESS: no THREE/document => pure physics + registry + enter/exit
// still run; that is what drive-system.test.js exercises in Node.
//
// PHONE UI LAW (Pope, Dec 29): screen clean, everything in the in-game
// phone except thumb essentials. Driving thumb essentials are GAS,
// BRAKE/REV and ◀ ▶ steer — and they exist ONLY while driving
// (PHONE_CONTROLS_SPEC.visibleWhen === 'driving'). No popups: enter is
// one tiny contextual pill by the car door, messages go through
// G.toast (clearview routes it into the phone). While driving the
// on-foot FIRE/AIM/move-zone are hidden (body.pce-driving) so thumbs
// never fight two control schemes; drive-by shooting is a later hand.
// =====================================================================

'use strict';

// ---------------------------------------------------------------- pure
var clamp = function (v, lo, hi) {
  v = (typeof v === 'number' && isFinite(v)) ? v : lo;
  return v < lo ? lo : (v > hi ? hi : v);
};
function wrapPi(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function forwardOf(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
function rightOf(yaw) { return { x: Math.cos(yaw), z: -Math.sin(yaw) }; }

var TUNING = {
  sedan:  { label: 'Sedan',  length: 4.4, width: 1.9, wheelbase: 2.7,
            maxSpeed: 27, accel: 13.5, brake: 24, reverseMax: 8.5,
            reverseAccel: 8, maxSteer: 0.62, grip: 11, driftGrip: 1.6,
            health: 100, color: 0xff2e88 },
  coupe:  { label: 'Coupe',  length: 4.2, width: 1.85, wheelbase: 2.6,
            maxSpeed: 33, accel: 17, brake: 27, reverseMax: 9,
            reverseAccel: 9, maxSteer: 0.66, grip: 12, driftGrip: 1.4,
            health: 80, color: 0x2ee6c8 },
  suv:    { label: 'SUV',    length: 4.8, width: 2.05, wheelbase: 2.9,
            maxSpeed: 24, accel: 11, brake: 21, reverseMax: 8,
            reverseAccel: 7.5, maxSteer: 0.55, grip: 11.5, driftGrip: 1.9,
            health: 150, color: 0x8a5cff },
  pickup: { label: 'Pickup', length: 5.1, width: 2.0, wheelbase: 3.1,
            maxSpeed: 25, accel: 11.5, brake: 22, reverseMax: 8,
            reverseAccel: 8, maxSteer: 0.56, grip: 10.5, driftGrip: 1.8,
            health: 140, color: 0xffd23f },
  cop:    { label: 'Police', length: 4.5, width: 1.92, wheelbase: 2.75,
            maxSpeed: 31, accel: 16, brake: 26, reverseMax: 9.5,
            reverseAccel: 9, maxSteer: 0.63, grip: 11.5, driftGrip: 1.5,
            health: 120, color: 0xf2f2f8 }
};

var _carSeq = 0;
function createCar(spec) {
  spec = spec || {};
  var kind = TUNING[spec.kind] ? spec.kind : 'sedan';
  var t = TUNING[kind];
  var car = {
    id: spec.id || ('car-' + (++_carSeq)),
    kind: kind, label: spec.label || t.label,
    x: spec.x || 0, z: spec.z || 0, yaw: spec.yaw || 0,
    vx: 0, vz: 0, steerAngle: 0,
    health: (typeof spec.health === 'number') ? spec.health : t.health,
    maxHealth: t.health, color: (spec.color != null) ? spec.color : t.color,
    occupied: false, drifting: false, driftScore: 0,
    fwdSpeed: 0, latSpeed: 0, speed: 0, wheelSpin: 0,
    tuning: t, group: null, wheels: null, _deadToasted: false
  };
  // collision circles: front + rear, radius ~ half width
  car.radius = t.width / 2;
  car.circleOffset = Math.max(0.6, t.length / 2 - car.radius);
  return car;
}

function carCircles(car) {
  var f = forwardOf(car.yaw), o = car.circleOffset;
  return [
    { x: car.x + f.x * o, z: car.z + f.z * o, r: car.radius },
    { x: car.x - f.x * o, z: car.z - f.z * o, r: car.radius }
  ];
}

// One arcade step. input {throttle:-1..1, steer:-1..1 (+ = right),
// handbrake:bool}. solids: [{x,z,hw,hd} AABB | {x,z,r} circle].
// bounds: {minX,maxX,minZ,maxZ} | null. Returns events[] (impact etc).
function stepCar(car, input, dt, solids, bounds) {
  var events = [];
  dt = clamp(dt, 0, 0.05);
  if (dt <= 0) return events;
  input = input || {};
  var throttle = clamp(input.throttle || 0, -1, 1);
  var steerIn = clamp(input.steer || 0, -1, 1);
  var handbrake = !!input.handbrake;
  var steps = Math.max(1, Math.ceil(dt / (1 / 60)));
  var h = dt / steps;
  for (var s = 0; s < steps; s++) stepOnce(car, throttle, steerIn, handbrake, h, solids, bounds, events);
  if (Math.abs(car.vx) < 1e-9) car.vx = 0;
  if (Math.abs(car.vz) < 1e-9) car.vz = 0;
  var f = forwardOf(car.yaw), r = rightOf(car.yaw);
  car.fwdSpeed = (car.vx * f.x + car.vz * f.z) || 0; // ||0 kills -0
  car.latSpeed = (car.vx * r.x + car.vz * r.z) || 0;
  car.speed = Math.hypot(car.vx, car.vz);
  car.drifting = Math.abs(car.latSpeed) > 2.4 && Math.abs(car.fwdSpeed) > 4;
  if (car.drifting) car.driftScore += Math.abs(car.latSpeed) * dt;
  car.wheelSpin += (car.fwdSpeed / 0.34) * dt;
  return events;
}

function stepOnce(car, throttle, steerIn, handbrake, dt, solids, bounds, events) {
  var t = car.tuning;
  var f = forwardOf(car.yaw), r = rightOf(car.yaw);
  var vf = car.vx * f.x + car.vz * f.z;   // forward speed
  var dead = car.health <= 0;

  // --- engine / brake / reverse (one pedal each way, GTA feel).
  // Work out the target forward speed, then apply the delta along the
  // CURRENT nose; world velocity itself is never rotated by steering.
  var targetVf = vf;
  if (!dead && throttle > 0) {
    var head = clamp(1 - vf / t.maxSpeed, 0, 1); // taper near top speed
    targetVf = Math.min(t.maxSpeed,
      vf + t.accel * (0.35 + 0.65 * head) * throttle * dt);
  } else if (!dead && throttle < 0) {
    if (vf > 0.6) targetVf = vf - t.brake * (-throttle) * dt;   // braking
    else targetVf = Math.max(-t.reverseMax,
      vf - t.reverseAccel * (-throttle) * dt);                   // reverse
  }
  if (handbrake) { // rear wheels lock: scrub forward speed hard
    var scrub = 11 * dt;
    targetVf -= clamp(targetVf, -scrub, scrub);
  }
  targetVf -= targetVf * 0.22 * dt;                 // drag
  if (throttle === 0 && !handbrake) {               // rolling resistance
    var roll = 1.6 * dt;
    targetVf -= clamp(targetVf, -roll, roll);
  }
  if (Math.abs(targetVf) < 0.04 && throttle === 0) targetVf = 0;
  car.vx += f.x * (targetVf - vf);
  car.vz += f.z * (targetVf - vf);
  vf = targetVf;

  // --- steering: angle eases to target, less lock at speed ---
  var speedFrac = clamp(Math.abs(vf) / t.maxSpeed, 0, 1);
  var maxSteerNow = t.maxSteer * (1 - 0.55 * speedFrac);
  var target = steerIn * maxSteerNow;
  var rate = (steerIn !== 0 ? 5.2 : 7.5) * dt; // snap back faster
  car.steerAngle += clamp(target - car.steerAngle, -rate * t.maxSteer, rate * t.maxSteer);
  if (steerIn === 0 && Math.abs(car.steerAngle) < 0.005) car.steerAngle = 0;

  // bicycle yaw: steer right (+) => yaw decreases (heading law above).
  // vf sign flips it in reverse, like a real car. Handbrake + steer
  // whips the rear around (drift initiation), capped so no spin-out.
  var yawRate = (vf / t.wheelbase) * Math.tan(car.steerAngle);
  if (handbrake && Math.abs(vf) > 3) yawRate *= 1.55;
  yawRate = clamp(yawRate, -1.7, 1.7);
  car.yaw = wrapPi(car.yaw - yawRate * dt);

  // --- grip: the nose rotated but world velocity did not, so the car
  // now has a lateral slide component. Grip kills it (velocity aligns
  // to the nose); handbrake grip is weak, so the slide LIVES = drift.
  var nf = forwardOf(car.yaw), nr = rightOf(car.yaw);
  var nvf = car.vx * nf.x + car.vz * nf.z;
  var nvl = car.vx * nr.x + car.vz * nr.z;
  var grip = handbrake ? t.driftGrip : t.grip;
  nvl *= Math.exp(-grip * dt);
  if (!handbrake && Math.abs(nvl) < 0.03) nvl = 0;
  car.vx = nf.x * nvf + nr.x * nvl;
  car.vz = nf.z * nvf + nr.z * nvl;
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  collide(car, solids, bounds, events);
}

// Circle(s) vs solids: push out along the shallowest normal, kill the
// velocity INTO the solid (slide along walls), report hard impacts.
function collide(car, solids, bounds, events) {
  var i, c, circles;
  for (var pass = 0; pass < 2; pass++) {
    circles = carCircles(car);
    for (i = 0; i < circles.length; i++) {
      c = circles[i];
      if (solids) for (var j = 0; j < solids.length; j++) {
        var s = solids[j];
        if (!s) continue;
        // broadphase: skip solids that cannot touch this circle
        var reach = c.r + Math.max(s.hw || 0, s.hd || 0, s.r || 0) + 0.01;
        var bdx = c.x - s.x, bdz = c.z - s.z;
        if (bdx * bdx + bdz * bdz > reach * reach * 2) continue;
        var hit = (typeof s.r === 'number')
          ? circleVsCircle(c, s) : circleVsAabb(c, s);
        if (hit) resolveHit(car, hit, events);
      }
      if (bounds) {
        var b = bounds, m = c.r;
        if (c.x < b.minX + m) resolveHit(car, { nx: 1, nz: 0, pen: b.minX + m - c.x }, events);
        if (c.x > b.maxX - m) resolveHit(car, { nx: -1, nz: 0, pen: c.x - (b.maxX - m) }, events);
        if (c.z < b.minZ + m) resolveHit(car, { nx: 0, nz: 1, pen: b.minZ + m - c.z }, events);
        if (c.z > b.maxZ - m) resolveHit(car, { nx: 0, nz: -1, pen: c.z - (b.maxZ - m) }, events);
      }
    }
  }
}
function circleVsCircle(c, s) {
  var dx = c.x - s.x, dz = c.z - s.z, rr = c.r + s.r;
  var d2 = dx * dx + dz * dz;
  if (d2 >= rr * rr) return null;
  var d = Math.sqrt(d2);
  if (d < 1e-6) return { nx: 1, nz: 0, pen: rr };
  return { nx: dx / d, nz: dz / d, pen: rr - d };
}
function circleVsAabb(c, s) {
  var hw = s.hw || 0, hd = s.hd || 0;
  var qx = clamp(c.x, s.x - hw, s.x + hw);
  var qz = clamp(c.z, s.z - hd, s.z + hd);
  var dx = c.x - qx, dz = c.z - qz, d2 = dx * dx + dz * dz;
  if (d2 > c.r * c.r) return null;
  if (d2 > 1e-9) {
    var d = Math.sqrt(d2);
    return { nx: dx / d, nz: dz / d, pen: c.r - d };
  }
  // centre inside the box: exit by shallowest face
  var px = hw + c.r - Math.abs(c.x - s.x), pz = hd + c.r - Math.abs(c.z - s.z);
  if (px < pz) return { nx: (c.x >= s.x ? 1 : -1), nz: 0, pen: px };
  return { nx: 0, nz: (c.z >= s.z ? 1 : -1), pen: pz };
}
function resolveHit(car, hit, events) {
  if (!(hit.pen > 0)) return;
  car.x += hit.nx * hit.pen;
  car.z += hit.nz * hit.pen;
  var vn = car.vx * hit.nx + car.vz * hit.nz; // <0 = moving into solid
  if (vn < 0) {
    var impact = -vn;
    var rest = impact > 6 ? 0.16 : 0;          // hard hits bounce a touch
    car.vx -= (1 + rest) * vn * hit.nx;
    car.vz -= (1 + rest) * vn * hit.nz;
    // scrape friction along the wall so grinding slows you
    car.vx *= 0.985; car.vz *= 0.985;
    if (impact > 2.2) {
      var dmg = Math.round((impact - 2.2) * 2.4);
      car.health = Math.max(0, car.health - dmg);
      events.push({ type: 'impact', speed: impact, damage: dmg,
                    nx: hit.nx, nz: hit.nz, x: car.x, z: car.z,
                    health: car.health });
    }
  }
}

// ------------------------------------------------------- enter / exit
var ENTER_RADIUS = 3.4; // metres from car centre (door reach)
function nearestCar(cars, pos, maxDist) {
  var best = null, bestD = (maxDist || ENTER_RADIUS);
  for (var i = 0; i < cars.length; i++) {
    var c = cars[i];
    if (c.occupied) continue;
    var d = Math.hypot(c.x - pos.x, c.z - pos.z);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best ? { car: best, dist: bestD } : null;
}
function doorPosition(car, side) { // side -1 left, +1 right (driver = left)
  var r = rightOf(car.yaw);
  var off = car.tuning.width / 2 + 0.55;
  return { x: car.x + r.x * off * side, z: car.z + r.z * off * side };
}
function spotFree(x, z, radius, solids, bounds) {
  if (bounds && (x < bounds.minX + radius || x > bounds.maxX - radius ||
                 z < bounds.minZ + radius || z > bounds.maxZ - radius)) return false;
  if (!solids) return true;
  var c = { x: x, z: z, r: radius };
  for (var i = 0; i < solids.length; i++) {
    var s = solids[i];
    if (!s) continue;
    if ((typeof s.r === 'number') ? circleVsCircle(c, s) : circleVsAabb(c, s)) return false;
  }
  return true;
}
// Where the player steps out: driver door first, then passenger, rear,
// front, then widening rings — never inside a wall.
function exitPosition(car, solids, bounds) {
  var f = forwardOf(car.yaw);
  var tries = [doorPosition(car, -1), doorPosition(car, 1),
    { x: car.x - f.x * (car.tuning.length / 2 + 0.7), z: car.z - f.z * (car.tuning.length / 2 + 0.7) },
    { x: car.x + f.x * (car.tuning.length / 2 + 0.7), z: car.z + f.z * (car.tuning.length / 2 + 0.7) }];
  for (var i = 0; i < tries.length; i++)
    if (spotFree(tries[i].x, tries[i].z, 0.42, solids, bounds)) return tries[i];
  for (var ring = 2.6; ring <= 5.2; ring += 0.9)
    for (var a = 0; a < 8; a++) {
      var p = { x: car.x + Math.cos(a * Math.PI / 4) * ring,
                z: car.z + Math.sin(a * Math.PI / 4) * ring };
      if (spotFree(p.x, p.z, 0.42, solids, bounds)) return p;
    }
  return doorPosition(car, -1); // boxed in: driver door, core resolver sorts it
}

// -------------------------------------------------------- chase camera
// Pure: state {yaw,x,y,z,init} carried between frames. Camera yaw lags
// the car (swing on turns/drifts), distance + FOV grow with speed,
// look point leads the car. Returns {pos, look, fov}.
function chaseCamera(car, state, dt, opts) {
  opts = opts || {};
  var speedFrac = clamp(Math.abs(car.fwdSpeed || 0) / car.tuning.maxSpeed, 0, 1);
  var dist = (opts.dist || 9.5) + speedFrac * 3.2;
  var height = (opts.height || 3.6) + speedFrac * 0.7;
  if (!state.init) { state.yaw = car.yaw; state.init = true; state.snap = true; }
  // yaw follow: firm at speed, lazy when parked so it doesn't whip
  var k = 1 - Math.exp(-(1.6 + 2.6 * speedFrac) * clamp(dt, 0, 0.05));
  state.yaw = wrapPi(state.yaw + wrapPi(car.yaw - state.yaw) * k);
  var back = forwardOf(state.yaw); // camera sits at -forward * dist
  var tx = car.x - back.x * dist, tz = car.z - back.z * dist, ty = height;
  if (state.snap || Math.hypot(tx - state.x, tz - state.z) > 26) {
    state.x = tx; state.y = ty; state.z = tz; state.snap = false;
  } else {
    var kp = 1 - Math.exp(-7 * clamp(dt, 0, 0.05));
    state.x += (tx - state.x) * kp;
    state.y += (ty - state.y) * kp;
    state.z += (tz - state.z) * kp;
  }
  var f = forwardOf(car.yaw);
  var lead = 3.5 + speedFrac * 4;
  return {
    pos: { x: state.x, y: state.y, z: state.z },
    look: { x: car.x + f.x * lead, y: 1.15, z: car.z + f.z * lead },
    fov: 62 + speedFrac * 11
  };
}

// ------------------------------------------------------------- inputs
// Desktop WASD (+ arrows). Space / Shift = handbrake while driving
// (Space is aim on foot; the adapter captures it only in the car).
function inputFromKeys(keys) {
  keys = keys || {};
  var has = function (c) { return !!keys[c]; };
  return {
    throttle: (has('KeyW') || has('ArrowUp') ? 1 : 0) -
              (has('KeyS') || has('ArrowDown') ? 1 : 0),
    steer: (has('KeyD') || has('ArrowRight') ? 1 : 0) -
           (has('KeyA') || has('ArrowLeft') ? 1 : 0),
    handbrake: has('Space') || has('ShiftLeft') || has('ShiftRight')
  };
}

// Phone control spec — the law, as data. Buttons render ONLY while
// driving; nothing here is a popup; enter pill is the one contextual
// exception and it lives by the car, not over the world.
var PHONE_CONTROLS_SPEC = Object.freeze({
  visibleWhen: 'driving',
  layout: 'landscape-thumbs',
  buttons: Object.freeze([
    Object.freeze({ id: 'steer-left',  label: '◀', action: 'steer', value: -1,
      side: 'left',  sizePx: 76, hold: true }),
    Object.freeze({ id: 'steer-right', label: '▶', action: 'steer', value: 1,
      side: 'left',  sizePx: 76, hold: true }),
    Object.freeze({ id: 'brake', label: 'BRAKE', sub: 'hold = reverse',
      action: 'throttle', value: -1, side: 'right', sizePx: 84, hold: true }),
    Object.freeze({ id: 'gas', label: 'GAS', action: 'throttle', value: 1,
      side: 'right', sizePx: 96, hold: true }),
    Object.freeze({ id: 'exit', label: 'EXIT', action: 'exit',
      side: 'right-top', sizePx: 56, hold: false })
  ]),
  // no extra drift button cluttering the screen: tap BRAKE while
  // steering at speed and the handbrake bites for a beat (drift in),
  // then GAS pulls you out of the slide.
  driftGesture: 'brake-tap-while-steering',
  enterPrompt: Object.freeze({ kind: 'contextual-pill', nearCarOnly: true,
    label: '🚗 DRIVE', desktopKey: 'KeyE' }),
  hidesWhileDriving: Object.freeze(['#pce-fire', '#pce-aim', '#pce-reload',
    '#pce-sprint', '#pce-movezone', '#pce-joy']),
  popups: 'none — messages route to the in-game phone (G.toast)'
});

// ---------------------------------------------------- three.js adapter
function initDriveSystem(G, opts) {
  if (!G || typeof G !== 'object') throw new Error('initDriveSystem(G): G required');
  if (G.drive && G.drive._installed) return G.drive;
  opts = opts || {};
  var THREE = G.THREE || null;
  var hasDom = (typeof document !== 'undefined' && document.body);
  if (!Array.isArray(G.tickers)) G.tickers = [];
  if (!Array.isArray(G.colliders)) G.colliders = [];
  if (!G.input) G.input = { mx: 0, mz: 0, sprint: false };

  var cars = [];
  var active = null;              // car being driven, or null on foot
  var near = null;                // {car,dist} enter candidate
  var keys = {};
  var touch = { gas: false, brake: false, left: false, right: false,
                handbrakeUntil: 0 };
  var camState = { yaw: 0, x: 0, y: 0, z: 0, init: false, snap: true };
  var nowMs = function () {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now() : Date.now();
  };

  function solidsFor(car) {
    // live world colliders + every OTHER car as a circle solid
    var out = G.colliders.slice();
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c === car) continue;
      var cs = carCircles(c);
      out.push(cs[0]); out.push(cs[1]);
    }
    return out;
  }

  // ---- mesh: procedural body on G.box/G.cyl cached helpers, front -Z.
  // Real GLB cars (hand 1) can replace group children via attachMesh;
  // physics never depends on the mesh.
  function buildMesh(car) {
    if (!THREE || !G.scene || typeof G.box !== 'function') return null;
    var t = car.tuning, g = new THREE.Group();
    var L = t.length, W = t.width;
    G.box(g, 0, 0.52, 0, W, 0.55, L, car.color, { shadow: true, rough: 0.32, metal: 0.35 });
    G.box(g, 0, 0.32, 0, W * 0.96, 0.3, L * 0.98, 0x17121c, { rough: 0.7 }); // skirt
    var cabinZ = (car.kind === 'pickup') ? -L * 0.18 : L * 0.04;
    var cabinL = (car.kind === 'pickup') ? L * 0.34 : L * 0.46;
    G.box(g, 0, 1.02, cabinZ, W * 0.86, 0.52, cabinL, 0x14101e,
          { shadow: true, rough: 0.15, metal: 0.4 });                     // glasshouse
    G.box(g, 0, 1.3, cabinZ, W * 0.8, 0.07, cabinL * 0.92, car.color,
          { rough: 0.32, metal: 0.35 });                                  // roof
    if (car.kind === 'pickup')
      G.box(g, 0, 0.72, L * 0.32, W * 0.9, 0.34, L * 0.3, 0x241a2e, { rough: 0.8 }); // bed
    if (car.kind === 'cop') {
      G.box(g, 0, 0.62, 0, W + 0.02, 0.34, L * 0.55, 0x1b1b26, { rough: 0.4 });
      G.box(g, -0.34, 1.42, cabinZ, 0.55, 0.14, 0.34, 0xff2e2e, { emissive: 0xaa0000 });
      G.box(g, 0.34, 1.42, cabinZ, 0.55, 0.14, 0.34, 0x2e6bff, { emissive: 0x0033aa });
    }
    // headlights front (-Z), taillights rear (+Z)
    G.box(g, -W * 0.32, 0.62, -L / 2 - 0.01, 0.42, 0.16, 0.06, 0xffe6b0, { emissive: 0xcc8833 });
    G.box(g, W * 0.32, 0.62, -L / 2 - 0.01, 0.42, 0.16, 0.06, 0xffe6b0, { emissive: 0xcc8833 });
    G.box(g, -W * 0.32, 0.66, L / 2 + 0.01, 0.44, 0.14, 0.06, 0xff2e2e, { emissive: 0x880000 });
    G.box(g, W * 0.32, 0.66, L / 2 + 0.01, 0.44, 0.14, 0.06, 0xff2e2e, { emissive: 0x880000 });
    G.box(g, 0, 0.86, L / 2 + 0.02, W * 0.7, 0.05, 0.04, 0xff5fa2, { emissive: 0xaa2266 }); // 222 strip
    var wheels = [];
    var wx = W / 2 - 0.08, wz = t.wheelbase / 2;
    [[-wx, -wz, true], [wx, -wz, true], [-wx, wz, false], [wx, wz, false]]
      .forEach(function (p) {
        var steerG = new THREE.Group();
        steerG.position.set(p[0], 0.34, p[1]);
        var spinG = new THREE.Group();
        steerG.add(spinG);
        if (typeof G.cyl === 'function') {
          G.cyl(spinG, 0, 0, 0, 0.34, 0.34, 0.26, 0x121216, { rz: Math.PI / 2, seg: 14 });
          G.cyl(spinG, 0, 0, 0, 0.16, 0.16, 0.28, 0xff5fa2, { rz: Math.PI / 2, seg: 10 });
        }
        g.add(steerG);
        wheels.push({ steerG: steerG, spinG: spinG, front: p[2] });
      });
    car.wheels = wheels;
    g.position.set(car.x, 0, car.z);
    g.rotation.y = car.yaw;
    G.scene.add(g);
    return g;
  }
  function syncMesh(car) {
    if (!car.group) return;
    car.group.position.set(car.x, 0, car.z);
    // body roll/pitch from slide + accel: cheap life, no physics cost
    car.group.rotation.set(
      clamp(-(car._lastVfDelta || 0) * 0.004, -0.05, 0.05),
      car.yaw,
      clamp(car.latSpeed * 0.012, -0.07, 0.07));
    if (car.wheels) car.wheels.forEach(function (w) {
      if (w.front) w.steerG.rotation.y = -car.steerAngle; // +steer = right
      w.spinG.rotation.x = -car.wheelSpin;
    });
  }

  function spawnCar(spec) {
    var car = createCar(spec);
    car.group = buildMesh(car);
    cars.push(car);
    return car;
  }
  function removeCar(car) {
    var i = cars.indexOf(car);
    if (i < 0) return false;
    if (active === car) exitCar();
    if (car.group && car.group.parent) car.group.parent.remove(car.group);
    cars.splice(i, 1);
    return true;
  }

  // ---- enter / exit
  function playerPos() {
    if (typeof G.playerPos === 'function') return G.playerPos();
    return (G.player && G.player.group && G.player.group.position) || { x: 0, z: 0 };
  }
  function enterCar(car) {
    if (active || !car || car.occupied) return false;
    var p = playerPos();
    if (Math.hypot(car.x - p.x, car.z - p.z) > ENTER_RADIUS + 0.6) return false;
    active = car; car.occupied = true;
    camState.init = false; camState.snap = true;
    keys = {}; touch.gas = touch.brake = touch.left = touch.right = false;
    if (G.player && G.player.group) G.player.group.visible = false;
    G.input.mx = 0; G.input.mz = 0; G.input.sprint = false;
    G.driving = true; G.activeCar = car;
    setDrivingUi(true);
    if (typeof G.toast === 'function')
      G.toast('🚗 ' + car.label + ' — WASD / GAS+BRAKE to drive, E to get out');
    return true;
  }
  function exitCar() {
    if (!active) return false;
    var car = active;
    var spot = exitPosition(car, solidsFor(car), G.worldBounds || null);
    active = null; car.occupied = false;
    car.vx = car.vz = 0; car.steerAngle = 0;
    var p = playerPos();
    p.x = spot.x; p.z = spot.z; if (typeof p.y === 'number') p.y = 0;
    if (G.player) {
      G.player.yaw = Math.atan2(-(spot.x - car.x), -(spot.z - car.z));
      if (G.player.group) G.player.group.visible = true;
    }
    G.bodyYaw = G.player ? G.player.yaw : G.bodyYaw;
    G.input.mx = 0; G.input.mz = 0; G.input.sprint = false;
    keys = {};
    G.driving = false; G.activeCar = null;
    setDrivingUi(false);
    return true;
  }

  function currentInput() {
    var kb = inputFromKeys(keys);
    var throttle = kb.throttle + (touch.gas ? 1 : 0) - (touch.brake ? 1 : 0);
    var steer = kb.steer + (touch.right ? 1 : 0) - (touch.left ? 1 : 0);
    return {
      throttle: clamp(throttle, -1, 1),
      steer: clamp(steer, -1, 1),
      handbrake: kb.handbrake || nowMs() < touch.handbrakeUntil
    };
  }

  // ---- per-frame tick (pushed last: after core move + camera2)
  function tick(dt) {
    dt = clamp(dt, 0, 0.05);
    if (!active) {
      near = (G.started === false) ? null : nearestCar(cars, playerPos());
      updateEnterPill();
      // parked cars settle (slide to stop after a shove)
      for (var i = 0; i < cars.length; i++)
        if (Math.abs(cars[i].vx) + Math.abs(cars[i].vz) > 0.01) {
          stepCar(cars[i], null, dt, solidsFor(cars[i]), G.worldBounds || null);
          syncMesh(cars[i]);
        }
      return;
    }
    near = null; updateEnterPill();
    var car = active;
    var prevVf = car.fwdSpeed;
    var events = stepCar(car, currentInput(), dt, solidsFor(car),
                         G.worldBounds || null);
    car._lastVfDelta = (car.fwdSpeed - prevVf) / Math.max(dt, 1e-4);
    syncMesh(car);
    for (var e = 0; e < events.length; e++) {
      var ev = events[e];
      if (ev.type !== 'impact') continue;
      if (typeof G.shake === 'function') G.shake(clamp(ev.speed * 0.02, 0.05, 0.4));
      if (typeof G.spawnParticles === 'function' && THREE)
        G.spawnParticles(new THREE.Vector3(ev.x, 0.6, ev.z), 0xffd23f,
                         Math.min(26, 6 + ev.speed | 0), 3.2, 0.5, 1, 7);
      if (typeof opts.onImpact === 'function') opts.onImpact(car, ev);
      if (ev.speed > 9 && typeof G.toast === 'function')
        G.toast('💥 Hard hit — ' + car.label + ' at ' + Math.round(car.health) + ' health');
      if (car.health <= 0 && !car._deadToasted) {
        car._deadToasted = true;
        if (typeof G.toast === 'function')
          G.toast('🔥 ' + car.label + ' is wrecked — engine dead. E to get out');
      }
    }
    // pin the player to the car: minimap, sun, enemies, safe-zone all
    // track playerPos; core on-foot movement is starved of input.
    var p = playerPos();
    p.x = car.x; p.z = car.z; if (typeof p.y === 'number') p.y = 0;
    G.input.mx = 0; G.input.mz = 0; G.input.sprint = false;
    if (G.player) { G.player.yaw = car.yaw; G.bodyYaw = car.yaw; }
    // chase camera owns the frame while driving
    if (G.camera) {
      var cam = chaseCamera(car, camState, dt, opts.camera);
      G.camera.position.set(cam.pos.x, Math.max(cam.pos.y, 0.7), cam.pos.z);
      G.camera.lookAt(cam.look.x, cam.look.y, cam.look.z);
      if (Math.abs((G.camera.fov || 62) - cam.fov) > 0.05) {
        G.camera.fov = cam.fov;
        if (G.camera.updateProjectionMatrix) G.camera.updateProjectionMatrix();
      }
    }
  }

  // ---- DOM: enter pill + driving buttons (only while driving)
  var ui = null, enterPill = null;
  function setDrivingUi(on) {
    if (!hasDom) return;
    if (!ui) buildUi();
    ui.root.style.display = on ? 'block' : 'none';
    document.body.classList.toggle('pce-driving', !!on);
    if (!on) touch.gas = touch.brake = touch.left = touch.right = false;
  }
  function updateEnterPill() {
    if (!hasDom) return;
    if (!enterPill) buildUi();
    var show = !active && !!near;
    enterPill.style.display = show ? 'block' : 'none';
    if (show) {
      var label = '🚗 DRIVE ' + near.car.label.toUpperCase() + '  (E)';
      if (enterPill.textContent !== label) enterPill.textContent = label;
    }
  }
  function buildUi() {
    if (ui || !hasDom) return;
    var style = document.createElement('style');
    style.id = 'pce-drive-style';
    style.textContent = [
      '#pce-drive{position:fixed;inset:0;z-index:10002;pointer-events:none;',
      ' font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none;',
      ' touch-action:none;display:none}',
      '.pce-dbtn{position:absolute;pointer-events:auto;touch-action:none;cursor:pointer;',
      ' border-radius:999px;border:2px solid rgba(25,227,210,.8);color:#fff;',
      ' font-weight:900;letter-spacing:.05em;text-shadow:0 1px 3px rgba(0,0,0,.65);',
      ' background:rgba(255,79,163,.4);backdrop-filter:blur(4px);',
      ' display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}',
      '.pce-dbtn small{font-size:9px;font-weight:700;opacity:.85}',
      '.pce-dbtn.pce-on{background:rgba(25,227,210,.6);transform:scale(.94)}',
      '#pce-d-gas{width:96px;height:96px;font-size:19px;',
      ' right:calc(20px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));',
      ' background:radial-gradient(circle at 35% 30%,rgba(255,143,196,.9),rgba(255,47,140,.6) 70%)}',
      '#pce-d-brake{width:84px;height:84px;font-size:14px;',
      ' right:calc(130px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom))}',
      '#pce-d-left{width:76px;height:76px;font-size:30px;',
      ' left:calc(18px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom))}',
      '#pce-d-right{width:76px;height:76px;font-size:30px;',
      ' left:calc(108px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom))}',
      '#pce-d-exit{width:56px;height:56px;font-size:12px;',
      ' right:calc(20px + env(safe-area-inset-right));bottom:calc(132px + env(safe-area-inset-bottom))}',
      '#pce-enter-pill{position:fixed;left:50%;transform:translateX(-50%);',
      ' bottom:calc(118px + env(safe-area-inset-bottom));z-index:10002;display:none;',
      ' pointer-events:auto;touch-action:none;cursor:pointer;border-radius:999px;',
      ' border:2px solid rgba(255,255,255,.85);color:#fff;font:900 16px system-ui;',
      ' padding:12px 22px;background:rgba(255,47,140,.75);',
      ' box-shadow:0 4px 18px rgba(0,0,0,.45)}',
      /* phone UI law: on-foot thumb controls yield while driving */
      'body.pce-driving #pce-fire,body.pce-driving #pce-aim,',
      'body.pce-driving #pce-reload,body.pce-driving #pce-sprint,',
      'body.pce-driving #pce-movezone,body.pce-driving #pce-joy{display:none!important}'
    ].join('\n');
    document.head.appendChild(style);

    var root = document.createElement('div');
    root.id = 'pce-drive';
    root.setAttribute('aria-label', 'Driving controls');
    document.body.appendChild(root);

    function holdButton(id, label, sub, onDown, onUp) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = id; b.className = 'pce-dbtn';
      b.innerHTML = label + (sub ? '<small>' + sub + '</small>' : '');
      var pointers = {};
      b.addEventListener('pointerdown', function (e) {
        pointers[e.pointerId] = true;
        b.classList.add('pce-on');
        try { b.setPointerCapture(e.pointerId); } catch (err) {}
        onDown();
        e.preventDefault(); e.stopPropagation();
      });
      var release = function (e) {
        delete pointers[e.pointerId];
        if (!Object.keys(pointers).length) { b.classList.remove('pce-on'); onUp(); }
        e.preventDefault(); e.stopPropagation();
      };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      root.appendChild(b);
      return b;
    }
    holdButton('pce-d-gas', 'GAS', '', function () { touch.gas = true; },
               function () { touch.gas = false; });
    holdButton('pce-d-brake', 'BRAKE', 'hold = reverse', function () {
      touch.brake = true;
      // drift gesture: brake tap while steering at speed = handbrake bite
      if (active && (touch.left || touch.right) && Math.abs(active.fwdSpeed) > 8)
        touch.handbrakeUntil = nowMs() + 380;
    }, function () { touch.brake = false; });
    holdButton('pce-d-left', '◀', '', function () { touch.left = true; },
               function () { touch.left = false; });
    holdButton('pce-d-right', '▶', '', function () { touch.right = true; },
               function () { touch.right = false; });
    var exitBtn = document.createElement('button');
    exitBtn.type = 'button'; exitBtn.id = 'pce-d-exit'; exitBtn.className = 'pce-dbtn';
    exitBtn.textContent = 'EXIT';
    exitBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); exitCar();
    });
    root.appendChild(exitBtn);

    enterPill = document.createElement('button');
    enterPill.type = 'button'; enterPill.id = 'pce-enter-pill';
    enterPill.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (near) enterCar(near.car);
    });
    document.body.appendChild(enterPill);
    ui = { root: root };
  }

  // ---- desktop keys: capture phase so on-foot controls never see
  // WASD/Space while driving; E enters/exits (F also exits).
  var DRIVE_CODES = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1,
    ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1,
    ShiftLeft: 1, ShiftRight: 1 };
  function onKeyDown(e) {
    if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) {
      if (active) { exitCar(); e.preventDefault(); e.stopPropagation(); return; }
      if (e.code === 'KeyE' && near) {
        enterCar(near.car); e.preventDefault(); e.stopPropagation(); return;
      }
    }
    if (!active || !DRIVE_CODES[e.code]) return;
    keys[e.code] = true;
    e.preventDefault(); e.stopPropagation();
  }
  function onKeyUp(e) {
    if (keys[e.code]) delete keys[e.code];
    if (active && DRIVE_CODES[e.code]) { e.preventDefault(); e.stopPropagation(); }
  }
  function onBlur() { keys = {}; touch.gas = touch.brake = touch.left = touch.right = false; }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
  }

  G.tickers.push(tick);
  G.driving = false; G.activeCar = null;

  var api = {
    _installed: true,
    spawnCar: spawnCar, removeCar: removeCar,
    cars: cars,
    nearest: function () { return near; },
    enter: enterCar, exit: exitCar,
    driving: function () { return !!active; },
    activeCar: function () { return active; },
    input: currentInput,
    setTouchInput: function (patch) { Object.assign(touch, patch || {}); },
    phoneSpec: PHONE_CONTROLS_SPEC,
    tuning: TUNING,
    tick: tick,
    serialize: function () {
      return cars.map(function (c) {
        return { id: c.id, kind: c.kind, label: c.label, x: c.x, z: c.z,
                 yaw: c.yaw, health: c.health, color: c.color };
      });
    },
    restore: function (data) {
      if (!Array.isArray(data)) return false;
      while (cars.length) removeCar(cars[0]);
      data.forEach(function (d) { spawnCar(d); });
      return true;
    },
    reset: function () { while (cars.length) removeCar(cars[0]); },
    pure: { createCar: createCar, stepCar: stepCar, carCircles: carCircles,
            nearestCar: nearestCar, doorPosition: doorPosition,
            exitPosition: exitPosition, chaseCamera: chaseCamera,
            inputFromKeys: inputFromKeys, forwardOf: forwardOf,
            ENTER_RADIUS: ENTER_RADIUS, TUNING: TUNING,
            PHONE_CONTROLS_SPEC: PHONE_CONTROLS_SPEC }
  };
  G.drive = api;
  return api;
}

if (typeof window !== 'undefined') window.initDriveSystem = initDriveSystem;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initDriveSystem: initDriveSystem, createCar: createCar,
    stepCar: stepCar, carCircles: carCircles, nearestCar: nearestCar,
    doorPosition: doorPosition, exitPosition: exitPosition,
    chaseCamera: chaseCamera, inputFromKeys: inputFromKeys,
    forwardOf: forwardOf, TUNING: TUNING, ENTER_RADIUS: ENTER_RADIUS,
    PHONE_CONTROLS_SPEC: PHONE_CONTROLS_SPEC };
}
