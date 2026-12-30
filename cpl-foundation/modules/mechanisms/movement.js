/*
 * Pink Cloud — mechanisms/movement (isolated, NOT wired into index.html).
 * Plain JS, no imports, no DOM, no audio, no fire wrapping.
 *
 * Owns: input shaping, look sensitivity, player velocity/state
 * (walk/sprint/aim/crouch/jump/fall/slide), bodyYaw, third-person camera.
 * Does NOT own: buttons/joystick DOM (controls.js), guns, sound, NPCs.
 *
 * Grafts (patterns reimplemented, no code copied):
 *  - Claude-of-Duty (MIT, research-clones/): interruptible movement state
 *    machine, coyote time + jump buffer, ADS-scaled look/speed, trauma shake.
 *  - Soul Note gun-06-alien-shoulder-ads (MIT): shoulder-offset ADS camera,
 *    spring follow, wall pull-in, shake = trauma^2 with decay.
 *  - Soul Note gun-01-ravok-handgrip-ads: ADS move-speed x0.6, adsT smoothstep.
 *  - GTA/CoD-Mobile conventions: sprint only in forward cone, backpedal/
 *    strafe slower than forward, radial-deadzone + expo stick curve,
 *    sprint FOV kick, slow camera auto-recenter while sprinting (opt-in).
 *
 * Perf contract (coordinate with perf.js governor — this module must not
 * fight it): zero allocation in tick(), no intervals, no extra rAF, no
 * per-frame scans. Collision reuses G.resolveCollisions; substeps only
 * when a single step would exceed maxStep (low fps / sprint), capped.
 * Camera wall pull-in reuses G.colliders with distance early-reject.
 *
 * Integration (coordinator, later): gate core.html's movement block and
 * camera2's camera ticker on G.__movementOwnsPlayer / __movementOwnsCamera
 * (same pattern as __camera2OwnsCamera), call initMovement(G) after
 * initControls, feed look via G.movement.look(dx,dy,isTouch) or pointer
 * lock deltas, buttons call queueJump()/toggleCrouch()/trySlide().
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    walkSpeed: 5.2,          // matches core p.speed
    sprintMult: 1.55,        // matches core
    aimMult: 0.6,            // gun-01 graft (core had 0.55)
    crouchMult: 0.45,
    backMult: 0.72,          // GTA/CoD: backpedal slower
    strafeMult: 0.85,
    accel: 14, friction: 18, // matches core exp rates (frame-rate indep.)
    airControl: 0.35,
    gravity: 22, jumpSpeed: 7.6, coyote: 0.10, jumpBuffer: 0.12,
    slideTime: 0.65, slideBoost: 1.35, slideCooldown: 0.9,
    deadzone: 0.12, expo: 1.6,
    lookSensTouch: 0.0042, lookSensMouse: 0.0026, // per px; mouse finer
    adsLookMult: 0.55,      // CoD: ADS look slows so crosshair doesn't skip
    pitchMin: -0.45, pitchMax: 0.72, // unified (controls said 0.6, cam2 0.72)
    turnExplore: 7.5, turnAim: 20,   // rad/s caps, from camera2 (no-spin)
    explore: { dist: 9.5, height: 3.4, shoulder: 0.8, fov: 68 },
    aim:     { dist: 4.6, height: 2.0, shoulder: 0.92, fov: 54 },
    sprintFovKick: 4,
    camFollowExplore: 13, camFollowAim: 30, // exp rates, from camera2
    pullInRate: 24, pullOutRate: 6,  // fast in (no wall clip), slow out (no pop)
    traumaDecay: 1.6,
    maxStep: 0.18, maxSubsteps: 4,
    autoRecenter: false, autoRecenterRate: 0.35, autoRecenterDelay: 2.5
  };
  // NOTE explore dist 9.5/height 3.4 (was camera2 11.5/4.2): Pope graded
  // character "too small" — closer/lower reads bigger; coordinator grades.

  function clamp(v, lo, hi) {
    v = (typeof v === 'number' && isFinite(v)) ? v : lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapPi(a) {
    a = a % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    if (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // Radial deadzone + expo curve. Writes into out {x,z,mag}; no allocation.
  function shapeInput(mx, mz, deadzone, expo, out) {
    var mag = Math.hypot(mx, mz);
    if (mag < deadzone || mag === 0) { out.x = 0; out.z = 0; out.mag = 0; return out; }
    var scaled = (Math.min(mag, 1) - deadzone) / (1 - deadzone);
    scaled = Math.pow(scaled, expo);
    out.x = (mx / mag) * scaled;
    out.z = (mz / mag) * scaled;
    out.mag = scaled;
    return out;
  }

  // Segment vs G.colliders AABBs (XZ): earliest t in (0,1], else 1.
  // Same math as camera2.collideT, kept so this module stands alone.
  function collideT(cols, x0, z0, x1, z1) {
    var best = 1;
    if (!cols) return 1;
    var dx = x1 - x0, dz = z1 - z0;
    var segLen = Math.sqrt(dx * dx + dz * dz);
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (!c || typeof c.x !== 'number') continue;
      var hw = (c.hw || 0) + 0.25, hd = (c.hd || 0) + 0.25;
      var ccx = c.x - x0, ccz = c.z - z0, reach = segLen + hw + hd;
      if (ccx * ccx + ccz * ccz > reach * reach) continue;
      var tmin = 0, tmax = 1, ok = true, axis, lo, hi, o, d, t1, t2, tmp;
      for (axis = 0; axis < 2 && ok; axis++) {
        if (axis === 0) { o = x0; d = dx; lo = c.x - hw; hi = c.x + hw; }
        else { o = z0; d = dz; lo = c.z - hd; hi = c.z + hd; }
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) ok = false; }
        else {
          t1 = (lo - o) / d; t2 = (hi - o) / d;
          if (t1 > t2) { tmp = t1; t1 = t2; t2 = tmp; }
          if (t1 > tmin) tmin = t1;
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) ok = false;
        }
      }
      if (ok && tmin > 0.02 && tmin < best) best = tmin;
    }
    return best;
  }

  function initMovement(G, opts) {
    if (!G || typeof G !== 'object') throw new Error('initMovement(G): G required');
    if (G.movement && G.movement._isMovement) return G.movement;
    var cfg = {};
    for (var k in DEFAULTS) cfg[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) cfg[k2] = opts[k2];
    if (!G.input) G.input = { mx: 0, mz: 0, sprint: false };
    if (!G.player) G.player = { yaw: 0, pitch: 0, aiming: false };

    var S = {
      _isMovement: true, cfg: cfg,
      vx: 0, vz: 0, vy: 0, speed: 0,
      state: 'idle', grounded: true, crouched: false, sprinting: false,
      bodyYaw: G.player.yaw || 0, aimBlend: 0,
      coyoteT: 0, jumpBufT: 0, slideT: 0, slideCdT: 0, slideDirX: 0, slideDirZ: 0,
      trauma: 0, shakeT: 0, timeSinceLook: 99,
      camDist: cfg.explore.dist, fov: cfg.explore.fov,
      smX: 0, smY: 0, smZ: 0, smInit: false,
      shaped: { x: 0, z: 0, mag: 0 },
      diag: { substeps: 1, cam: [0, 0, 0] }
    };
    G.__movementOwnsPlayer = true;
    G.__movementOwnsCamera = true;

    S.addTrauma = function (n) { S.trauma = clamp(S.trauma + n, 0, 1); };
    S.queueJump = function () { S.jumpBufT = cfg.jumpBuffer; };
    S.toggleCrouch = function () {
      if (S.slideT > 0) return S.crouched;
      S.crouched = !S.crouched; return S.crouched;
    };
    S.trySlide = function () {
      if (!S.grounded || S.slideT > 0 || S.slideCdT > 0) return false;
      if (S.speed < cfg.walkSpeed * 1.15) return false; // slide from sprint only
      var inv = 1 / Math.max(S.speed, 0.001);
      S.slideDirX = S.vx * inv; S.slideDirZ = S.vz * inv;
      S.slideT = cfg.slideTime; S.slideCdT = cfg.slideCooldown;
      S.crouched = false;
      return true;
    };

    // Look: dx/dy in px (drag or pointer-lock movementX/Y).
    S.look = function (dx, dy, isTouch) {
      var sens = (isTouch ? cfg.lookSensTouch : cfg.lookSensMouse) *
        lerp(1, cfg.adsLookMult, S.aimBlend);
      G.player.yaw = wrapPi((G.player.yaw || 0) - dx * sens);
      G.player.pitch = clamp((G.player.pitch || 0) - dy * sens, cfg.pitchMin, cfg.pitchMax);
      S.timeSinceLook = 0;
    };

    function groundY(pos) {
      return (typeof G.groundHeightAt === 'function') ? G.groundHeightAt(pos.x, pos.z) : 0;
    }

    S.tick = function (dt) {
      dt = clamp(dt, 0, 0.05);
      if (dt === 0) return S;
      var p = G.player, pos = (typeof G.playerPos === 'function')
        ? G.playerPos() : (p.group && p.group.position);
      if (!pos) return S;
      S.timeSinceLook += dt;
      S.slideCdT = Math.max(0, S.slideCdT - dt);
      S.jumpBufT = Math.max(0, S.jumpBufT - dt);
      if (G.input.jump) { S.queueJump(); G.input.jump = false; }
      if (G.input.crouchPressed) { S.toggleCrouch(); G.input.crouchPressed = false; }
      if (G.input.slidePressed) { S.trySlide(); G.input.slidePressed = false; }

      var aiming = !!p.aiming, firing = !!G.firing;
      // aim blend (smoothstep applied at camera/FOV use)
      S.aimBlend = clamp(S.aimBlend +
        clamp((aiming || firing ? 1 : 0) - S.aimBlend, -dt * 5.5, dt * 7), 0, 1);

      shapeInput(G.input.mx || 0, G.input.mz || 0, cfg.deadzone, cfg.expo, S.shaped);
      var mx = S.shaped.x, mz = S.shaped.z, mag = S.shaped.mag;
      var yaw = p.yaw || 0, sin = Math.sin(yaw), cos = Math.cos(yaw);
      // wish dir, camera-relative (core convention: fwd=(-sin,-cos))
      var wx = -sin * mz + cos * mx, wz = -cos * mz - sin * mx;

      // sprint: forward cone only, not aiming/crouched/sliding (GTA/CoD)
      S.sprinting = !!(G.input.sprint && S.grounded && !aiming && !S.crouched &&
        S.slideT <= 0 && mz > 0.35 && mag > 0.5);

      var dirMult = 1;
      if (mz < -0.1) dirMult = cfg.backMult;
      else if (Math.abs(mx) > Math.abs(mz)) dirMult = cfg.strafeMult;
      var top = cfg.walkSpeed * dirMult *
        (S.sprinting ? cfg.sprintMult : 1) *
        (aiming ? cfg.aimMult : 1) * (S.crouched ? cfg.crouchMult : 1);

      if (S.slideT > 0) {
        S.slideT -= dt;
        var slideSpeed = cfg.walkSpeed * cfg.sprintMult * cfg.slideBoost *
          (0.45 + 0.55 * Math.max(S.slideT, 0) / cfg.slideTime);
        var sk = 1 - Math.exp(-10 * dt);
        S.vx += (S.slideDirX * slideSpeed - S.vx) * sk;
        S.vz += (S.slideDirZ * slideSpeed - S.vz) * sk;
      } else {
        var rate = (mag > 0.01 ? cfg.accel : cfg.friction) *
          (S.grounded ? 1 : cfg.airControl);
        var kk = 1 - Math.exp(-rate * dt);
        S.vx += (wx * top - S.vx) * kk;
        S.vz += (wz * top - S.vz) * kk;
      }
      S.speed = Math.hypot(S.vx, S.vz);

      // jump / gravity / ground
      var gy = groundY(pos);
      if (S.grounded) S.coyoteT = cfg.coyote; else S.coyoteT -= dt;
      if (S.jumpBufT > 0 && (S.grounded || S.coyoteT > 0) && S.slideT <= 0) {
        S.vy = cfg.jumpSpeed; S.grounded = false; S.jumpBufT = 0; S.coyoteT = 0;
        S.crouched = false;
      }
      if (!S.grounded || pos.y > gy) {
        S.vy -= cfg.gravity * dt;
        pos.y += S.vy * dt;
        if (pos.y <= gy) {
          pos.y = gy;
          if (S.vy < -6) S.addTrauma(Math.min(0.45, -S.vy * 0.03)); // land thud
          S.vy = 0; S.grounded = true;
        }
      } else { pos.y = gy; S.vy = 0; }

      // horizontal move, substepped only when step is large (anti-tunnel)
      var stepLen = S.speed * dt;
      var sub = stepLen > cfg.maxStep
        ? Math.min(cfg.maxSubsteps, Math.ceil(stepLen / cfg.maxStep)) : 1;
      S.diag.substeps = sub;
      var sdt = dt / sub, radius = p.radius || 0.42;
      for (var i = 0; i < sub; i++) {
        pos.x += S.vx * sdt; pos.z += S.vz * sdt;
        if (typeof G.resolveCollisions === 'function') G.resolveCollisions(pos, radius);
      }

      // state label (HUD/animation; core playAnim can read this)
      S.state = !S.grounded ? (S.vy > 0 ? 'jump' : 'fall')
        : S.slideT > 0 ? 'slide' : S.crouched ? 'crouch'
        : aiming ? 'aim' : S.sprinting ? 'sprint'
        : S.speed > 0.4 ? 'walk' : 'idle';

      // bodyYaw: shortest arc, deadzone, capped rate; lock to aim (no-spin)
      var targetYaw = null, turnCap = cfg.turnExplore;
      if (aiming || firing) { targetYaw = yaw; turnCap = cfg.turnAim; }
      else if (S.speed > 0.5) targetYaw = Math.atan2(-S.vx, -S.vz);
      if (targetYaw !== null) {
        var dy = wrapPi(targetYaw - S.bodyYaw);
        if (Math.abs(dy) > 0.02) {
          var step = Math.abs(dy) < 0.35
            ? dy * Math.min(1, dt * 12)
            : clamp(dy, -turnCap * dt, turnCap * dt);
          S.bodyYaw = wrapPi(S.bodyYaw + step);
        } else if (aiming || firing) S.bodyYaw = yaw;
      }
      G.bodyYaw = S.bodyYaw;
      if (p.group) p.group.rotation.y = S.bodyYaw;

      // GTA auto-recenter: only sprinting, only after no-look delay, opt-in
      if (cfg.autoRecenter && S.sprinting && !aiming &&
          S.timeSinceLook > cfg.autoRecenterDelay && S.speed > 0.5) {
        var want = Math.atan2(-S.vx, -S.vz);
        p.yaw = wrapPi(yaw + clamp(wrapPi(want - yaw),
          -cfg.autoRecenterRate * dt, cfg.autoRecenterRate * dt));
      }

      updateCamera(dt, pos, aiming, firing);
      return S;
    };

    function updateCamera(dt, pos, aiming, firing) {
      var cam = G.camera; if (!cam || !cam.position) return;
      var p = G.player, yaw = p.yaw || 0;
      var pitch = clamp((p.pitch || 0) + (G.recoilPitch || 0), cfg.pitchMin, cfg.pitchMax + 0.0);
      var b = S.aimBlend * S.aimBlend * (3 - 2 * S.aimBlend);
      var dist = lerp(cfg.explore.dist, cfg.aim.dist, b);
      var height = lerp(cfg.explore.height, cfg.aim.height, b) -
        (S.crouched || S.slideT > 0 ? 0.55 : 0);
      var shoulder = lerp(cfg.explore.shoulder, cfg.aim.shoulder, b);
      var fov = lerp(cfg.explore.fov, cfg.aim.fov, b) +
        (S.sprinting ? cfg.sprintFovKick * (1 - b) : 0);
      S.fov += (fov - S.fov) * (1 - Math.exp(-8 * dt)); // no FOV pop
      if (Math.abs((cam.fov || 0) - S.fov) > 0.01) {
        cam.fov = S.fov;
        if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
      }
      var sin = Math.sin(yaw), cos = Math.cos(yaw);
      var tx = pos.x + cos * shoulder, ty = pos.y + height, tz = pos.z - sin * shoulder;
      var bx = sin * Math.cos(pitch), by = Math.sin(pitch), bz = cos * Math.cos(pitch);
      // wall pull-in: target dist shrinks fast, recovers slow (no pop-out)
      var t = collideT(G.colliders, tx, tz, tx + bx * dist, tz + bz * dist);
      var wantDist = Math.max(1.1, dist * t);
      var rate = wantDist < S.camDist ? cfg.pullInRate : cfg.pullOutRate;
      S.camDist += (wantDist - S.camDist) * (1 - Math.exp(-rate * dt));
      var cx = tx + bx * S.camDist, cy = ty + by * S.camDist, cz = tz + bz * S.camDist;
      if (cy < pos.y + 0.35) cy = pos.y + 0.35;
      if (!S.smInit) { S.smX = cx; S.smY = cy; S.smZ = cz; S.smInit = true; }
      else {
        var ddx = cx - S.smX, ddy = cy - S.smY, ddz = cz - S.smZ;
        if (ddx * ddx + ddy * ddy + ddz * ddz > 49) { S.smX = cx; S.smY = cy; S.smZ = cz; }
        else {
          var k = 1 - Math.exp(-dt * ((aiming || firing) ? cfg.camFollowAim : cfg.camFollowExplore));
          S.smX += ddx * k; S.smY += ddy * k; S.smZ += ddz * k;
        }
        cx = S.smX; cy = S.smY; cz = S.smZ;
        if (cy < pos.y + 0.35) cy = pos.y + 0.35;
      }
      // trauma shake: trauma^2, smooth sin noise (not per-frame random jitter)
      if (S.trauma > 0.001) {
        S.shakeT += dt;
        var amp = S.trauma * S.trauma * 0.35;
        cx += Math.sin(S.shakeT * 61.7) * amp;
        cy += Math.sin(S.shakeT * 53.3 + 1.7) * amp;
        S.trauma = Math.max(0, S.trauma - cfg.traumaDecay * dt);
        if (S.trauma <= 0.001) S.trauma = 0;
      }
      if (cam.position.set) cam.position.set(cx, cy, cz);
      else { cam.position.x = cx; cam.position.y = cy; cam.position.z = cz; }
      if (cam.lookAt) cam.lookAt(
        tx - sin * Math.cos(pitch) * 8,
        ty - Math.sin(pitch) * 8 - 0.12,
        tz - cos * Math.cos(pitch) * 8);
      S.diag.cam[0] = cx; S.diag.cam[1] = cy; S.diag.cam[2] = cz;
    }

    S.cleanup = function () {
      var i = G.tickers ? G.tickers.indexOf(S.tick) : -1;
      if (i >= 0) G.tickers.splice(i, 1);
      if (G.movement === S) delete G.movement;
      G.__movementOwnsPlayer = false; G.__movementOwnsCamera = false;
    };
    G.tickers = G.tickers || [];
    G.tickers.push(S.tick);
    G.movement = S;
    return S;
  }

  global.initMovement = initMovement;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { initMovement: initMovement, shapeInput: shapeInput,
      collideT: collideT, wrapPi: wrapPi, DEFAULTS: DEFAULTS };
  }
})(typeof window !== 'undefined' ? window : this);
