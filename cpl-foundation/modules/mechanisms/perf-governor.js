/* perf-governor.js — Mechanism Hand 12: phone+desktop balance.
 * ISOLATED mechanism (mechanisms/perf/). Not wired into core/assemble.
 * Coordinator wires it INSTEAD OF the perf.js ladder, never beside it.
 *
 * POPE LAW: fantastically on BOTH. Not "squeeze the phone until the
 * graphics die", and not "cap desktop to phone". Same scene, same
 * features on both; the phone pays with WASTE removal, desktop spends
 * its headroom on resolution/shadow/view. Shed order is fixed:
 *   1. duplicate/wasted draw calls (instancing, census-driven)
 *   2. far detail LOD (windows/trim/signs past detail distance)
 *   3. shadow-map refresh cadence (every 2nd/3rd frame)
 *   4. FX density + small-prop budget
 *   5. pixel ratio, in small steps, floored (phone 1.00, desktop 1.25)
 *   6. shadow map SIZE (never off above EMERGENCY; EMERGENCY keeps 256)
 *   7. view distance / fog — last, floored, so the city never ends
 *      60m in front of Pope again (perf.js Balanced: view 60, fog 88,
 *      in a city bounded x+-124 / z[-196,60] — that IS the squeeze).
 *
 * Pieces:
 *  - classifyDevice(): phone = coarse pointer AND small screen.
 *    Core's `coarse || width<900` squeezes narrow desktop windows and
 *    tablets into the phone path; perf.js already fixed this, keep it.
 *  - TIERS: separate phone/desktop columns, phone STARTS at HIGH
 *    (PR up to 1.50, 1024 shadows ON, view 110) and earns/loses tiers
 *    by measured frame time. Desktop starts ULTRA.
 *  - Governor: p90 frame time over a ring buffer, hysteresis +
 *    cooldown, steps down fast, up slow. Target 60fps both.
 *  - Eye census: traverse once, count everything, name the waste:
 *    instancing candidates + projected draw saving, duplicate-position
 *    meshes, shadow casters, transparent, sprites, lights, tris est.
 *  - Instancer: static meshes sharing geometry+material (or geometry
 *    + material-class with per-instance colour) become ONE
 *    InstancedMesh. Reversible. NEVER touches shootables/worldMeshes
 *    (destructibles/cover must stay individual), skinned, transparent,
 *    sprites, or userData.noInstance/dynamic/keepVisible.
 *  - LOD registry: detail nodes with distance + hysteresis, updated
 *    in staggered slices so the cure never becomes a frame spike.
 *  - Duplicate guard: singleton; if G.perf (perf.js) is already
 *    driving pixelRatio/shadows, this runs census/instance/LOD only
 *    (drive:false) unless opts.forceDrive — two governors fighting
 *    over PR/shadow/fog is exactly the perf/perf2 disease.
 *
 * Plain JS, no imports. Browser: defines initPerfGovernor(G, opts).
 * Node (tests): module.exports = { initPerfGovernor, TIERS,
 * classifyDevice, censusScene }.
 */
(function (global) {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------------- device ---------------- */
  function classifyDevice(env) {
    env = env || {};
    var coarse = !!env.coarse;
    var minDim = (typeof env.minDim === 'number') ? env.minDim : 9999;
    var dpr = env.dpr || 1;
    if (coarse && minDim < 900) return { kind: 'phone', dpr: dpr };
    if (coarse) return { kind: 'tablet', dpr: dpr };   // desktop-lite, not squeezed
    return { kind: 'desktop', dpr: dpr };              // narrow window stays desktop
  }
  function detectDevice() {
    var env = { coarse: false, minDim: 9999, dpr: 1 };
    try {
      env.coarse = !!(global.matchMedia &&
        global.matchMedia('(pointer: coarse)').matches);
      env.minDim = Math.min(global.innerWidth || 9999, global.innerHeight || 9999);
      env.dpr = global.devicePixelRatio || 1;
    } catch (e) { /* desktop defaults */ }
    return classifyDevice(env);
  }

  /* ---------------- quality tiers ----------------
   * pr: pixel-ratio cap (min with devicePR). shadow: map size, never 0
   * above EMERGENCY and 256 even there. shadowEvery: refresh cadence.
   * shadowBox: half-extent m. view/detail/small/sprite: LOD distances.
   * fogNear/fogFar follow view but stay generous. fx: particle scale.
   * smallBudget: max visible small props (farthest shed first). */
  var TIERS = [
    { name: 'ULTRA',       prP: 1.50, prD: 2.00, shadowP: 1024, shadowD: 2048, shadowEvery: 1, shadowBox: 36, view: 170, detail: 80, small: 70, sprite: 80, fogNear: 85, fogFar: 280, fx: 1.00, smallBudget: 320 },
    { name: 'HIGH',        prP: 1.50, prD: 1.75, shadowP: 1024, shadowD: 1024, shadowEvery: 2, shadowBox: 30, view: 130, detail: 62, small: 56, sprite: 64, fogNear: 65, fogFar: 215, fx: 0.90, smallBudget: 260 },
    { name: 'BALANCED',    prP: 1.35, prD: 1.50, shadowP: 1024, shadowD: 1024, shadowEvery: 2, shadowBox: 28, view: 110, detail: 52, small: 48, sprite: 56, fogNear: 55, fogFar: 185, fx: 0.75, smallBudget: 210 },
    { name: 'PERFORMANCE', prP: 1.20, prD: 1.35, shadowP: 512,  shadowD: 1024, shadowEvery: 3, shadowBox: 26, view: 95,  detail: 44, small: 40, sprite: 48, fogNear: 48, fogFar: 160, fx: 0.55, smallBudget: 165 },
    { name: 'LOW',         prP: 1.10, prD: 1.25, shadowP: 512,  shadowD: 512,  shadowEvery: 3, shadowBox: 24, view: 82,  detail: 36, small: 34, sprite: 40, fogNear: 42, fogFar: 140, fx: 0.40, smallBudget: 130 },
    { name: 'EMERGENCY',   prP: 1.00, prD: 1.25, shadowP: 256,  shadowD: 512,  shadowEvery: 4, shadowBox: 22, view: 72,  detail: 30, small: 28, sprite: 34, fogNear: 38, fogFar: 122, fx: 0.28, smallBudget: 100 }
  ];
  var START_TIER = { phone: 1, tablet: 1, desktop: 0 }; // HIGH / HIGH / ULTRA
  var PR_FLOOR = { phone: 1.00, tablet: 1.10, desktop: 1.25 };

  function tierFor(tierIdx, kind, dpr) {
    var t = TIERS[clamp(tierIdx, 0, TIERS.length - 1)];
    var phone = kind === 'phone';
    return {
      name: t.name, index: clamp(tierIdx, 0, TIERS.length - 1),
      pixelRatio: Math.max(PR_FLOOR[kind] || 1,
        Math.min(dpr || 1, phone ? t.prP : t.prD)),
      shadowSize: phone ? t.shadowP : t.shadowD,
      shadowEvery: t.shadowEvery, shadowBox: t.shadowBox,
      view: t.view, detail: t.detail, small: t.small, sprite: t.sprite,
      fogNear: t.fogNear, fogFar: t.fogFar, fx: t.fx,
      smallBudget: t.smallBudget, shadowsOn: true // law: never shed to off
    };
  }

  /* ---------------- Eye census ---------------- */
  function geoTris(geo) {
    if (!geo) return 0;
    if (geo.index) return Math.floor(geo.index.count / 3);
    var pos = geo.attributes && geo.attributes.position;
    return pos ? Math.floor(pos.count / 3) : 0;
  }
  function isExcluded(o, exclude) {
    if (exclude && exclude.has(o)) return true;
    var u = o.userData || {};
    return !!(u.noInstance || u.dynamic || u.keepVisible || u.noLod);
  }
  function censusScene(THREE, scene, opts) {
    opts = opts || {};
    var exclude = opts.exclude || null;
    var c = {
      nodes: 0, meshes: 0, instancedMeshes: 0, instancedInstances: 0,
      sprites: 0, skinned: 0, lights: 0, shadowCasters: 0,
      shadowReceivers: 0, transparent: 0, visibleChainMeshes: 0,
      trisEstimate: 0, uniqueGeometries: 0, uniqueMaterials: 0,
      duplicatePositionMeshes: 0, instancingCandidates: 0,
      instancingGroups: 0, projectedDrawSaving: 0, byMaterialType: {}
    };
    var geos = {}, mats = {}, groups = {}, seenPos = {}, matKeyCache = {};
    /* NOT forced: render already updated matrixWorld; forcing a full
     * recompose measured ~190ms/1.7k meshes in the test VM. Respect
     * dirty flags only. One-shot/Eye-periodic, never per-frame. */
    if (scene.updateMatrixWorld) scene.updateMatrixWorld(false);
    scene.traverse(function (o) {
      c.nodes++;
      if (o.isLight) c.lights++;
      if (o.isSprite) c.sprites++;
      if (o.isSkinnedMesh) c.skinned++;
      if (!o.isMesh) return;
      c.meshes++;
      var vis = true, p = o;
      while (p) { if (p.visible === false) { vis = false; break; } p = p.parent; }
      if (vis) c.visibleChainMeshes++;
      if (o.castShadow) c.shadowCasters++;
      if (o.receiveShadow) c.shadowReceivers++;
      var mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat) {
        if (mat.transparent) c.transparent++;
        var mt = mat.type || 'unknown';
        c.byMaterialType[mt] = (c.byMaterialType[mt] || 0) + 1;
        if (!mats[mat.uuid]) { mats[mat.uuid] = 1; c.uniqueMaterials++; }
      }
      if (o.geometry && !geos[o.geometry.uuid]) {
        geos[o.geometry.uuid] = 1; c.uniqueGeometries++;
      }
      var inst = o.isInstancedMesh ? (o.count || 0) : 1;
      if (o.isInstancedMesh) { c.instancedMeshes++; c.instancedInstances += inst; }
      c.trisEstimate += geoTris(o.geometry) * inst;
      /* duplicate-position: same geometry at (nearly) same world spot —
       * the world/world2 overlap smell (skyline/clouds built twice). */
      if (o.geometry) {
        /* matrixWorld elements directly: zero allocation per mesh
         * (getWorldPosition(new Vector3) per mesh measured 208ms/1.7k). */
        var e = o.matrixWorld ? o.matrixWorld.elements : null;
        var wx = e ? e[12] : o.position.x, wy = e ? e[13] : o.position.y,
            wz = e ? e[14] : o.position.z;
        var pk = o.geometry.uuid + '@' + Math.round(wx * 2) + ',' +
                 Math.round(wy * 2) + ',' + Math.round(wz * 2);
        if (seenPos[pk]) c.duplicatePositionMeshes++;
        else seenPos[pk] = 1;
      }
      if (instanceable(o, exclude)) {
        var mk = matKeyCache[o.material.uuid];
        if (mk === undefined) mk = matKeyCache[o.material.uuid] =
          materialKey(o.material, opts.colorMerge);
        var k = o.geometry.uuid + '::' + mk + '::' +
          (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
        groups[k] = (groups[k] || 0) + 1;
      }
    });
    var minGroup = opts.minGroup || 4;
    for (var k in groups) {
      if (groups[k] >= minGroup) {
        c.instancingGroups++;
        c.instancingCandidates += groups[k];
        c.projectedDrawSaving += groups[k] - 1; // N draws -> 1
      }
    }
    c.drawCallEstimate = c.visibleChainMeshes + c.sprites;
    c.drawCallEstimateAfterInstancing =
      c.drawCallEstimate - c.projectedDrawSaving;
    return c;
  }
  function instanceable(o, exclude) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return false;
    if (!o.geometry || !o.material || Array.isArray(o.material)) return false;
    if (o.material.transparent) return false;
    if (isExcluded(o, exclude)) return false;
    return true;
  }
  function materialKey(m, colorMerge) {
    return colorMerge
      ? [m.type, m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : 0,
         m.map ? m.map.uuid : '-'].join('|')
      : m.uuid;
  }
  function groupKey(o, colorMerge) {
    return o.geometry.uuid + '::' + materialKey(o.material, colorMerge) + '::' +
      (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
  }

  /* ---------------- instancer ---------------- */
  function instanceScene(THREE, scene, opts) {
    opts = opts || {};
    var minGroup = opts.minGroup || 4;
    var groups = {};
    scene.updateMatrixWorld(true);
    scene.traverse(function (o) {
      if (!instanceable(o, opts.exclude)) return;
      var k = groupKey(o, opts.colorMerge);
      (groups[k] = groups[k] || []).push(o);
    });
    var root = new THREE.Group();
    root.name = 'perf-governor-instances';
    var records = [], converted = 0;
    Object.keys(groups).forEach(function (k) {
      var list = groups[k];
      if (list.length < minGroup) return;
      var first = list[0];
      var mat = first.material;
      if (opts.colorMerge) {
        mat = mat.clone();
        if (mat.color) mat.color.setHex(0xffffff); // instance colour carries tint
      }
      var im = new THREE.InstancedMesh(first.geometry, mat, list.length);
      im.castShadow = !!first.castShadow;
      im.receiveShadow = !!first.receiveShadow;
      im.frustumCulled = false; // instances span the city; LOD/cull is governor's job
      im.userData.__perfInstance = true;
      var col = opts.colorMerge && THREE.Color ? new THREE.Color() : null;
      list.forEach(function (o, i) {
        o.updateWorldMatrix(true, false);
        im.setMatrixAt(i, o.matrixWorld);
        if (col && o.material.color) {
          col.copy(o.material.color);
          im.setColorAt(i, col);
        }
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      root.add(im);
      list.forEach(function (o) {
        records.push({ obj: o, wasVisible: o.visible });
        o.visible = false;
        o.userData.__perfInstanced = true;
      });
      converted += list.length;
    });
    if (converted) scene.add(root);
    return {
      root: converted ? root : null,
      converted: converted,
      instancedMeshes: root.children.length,
      drawSaving: converted - root.children.length,
      dispose: function () {
        records.forEach(function (r) {
          r.obj.visible = r.wasVisible;
          delete r.obj.userData.__perfInstanced;
        });
        if (root.parent) root.parent.remove(root);
        root.children.forEach(function (im) {
          if (im.dispose) im.dispose();
          if (opts.colorMerge && im.material && im.material.dispose) {
            im.material.dispose();
          }
        });
        records = [];
      }
    };
  }

  /* ---------------- governor + LOD ---------------- */
  function initPerfGovernor(G, opts) {
    opts = opts || {};
    if (!G || typeof G !== 'object') return null;
    if (G.__perfGovernor) return G.__perfGovernor; // singleton: ONE governor
    var THREE = G.THREE, scene = G.scene, renderer = G.renderer || null;
    var device = opts.device || detectDevice();
    var kind = device.kind;
    /* Duplicate guard: perf.js already driving? Census/instance/LOD
     * only — do not fight it for PR/shadow/fog. */
    var drive = opts.drive !== undefined ? !!opts.drive
      : !(G.perf && !opts.forceDrive);
    var tierIdx = (typeof opts.startTier === 'number')
      ? clamp(opts.startTier, 0, TIERS.length - 1) : START_TIER[kind];
    var auto = opts.auto !== false;
    var lodNodes = [];       // {obj, dist, hidden, wasVisible}
    var lodCursor = 0;
    var frameRing = new Float32Array(120), ringN = 0, ringI = 0;
    var lowTime = 0, highTime = 0, sinceChange = 999, elapsed = 0;
    var frame = 0, instanceResult = null;
    var exclude = new Set();
    (G.shootables || []).forEach(function (o) { exclude.add(o); });
    (G.worldMeshes || []).forEach(function (o) { exclude.add(o); });
    if (opts.exclude) opts.exclude.forEach(function (o) { exclude.add(o); });

    var api = {
      kind: kind, drive: drive, auto: auto,
      tier: null, fps: 0, frameP90: 0, census: null,
      instanced: null, lodHidden: 0,
      setTier: setTier, setAuto: function (v) { auto = !!v; api.auto = auto; },
      tick: tick, censusNow: censusNow, instanceNow: instanceNow,
      registerLod: registerLod, updateLod: updateLod,
      dispose: dispose
    };

    function applyTier() {
      var t = tierFor(tierIdx, kind, device.dpr);
      api.tier = t;
      if (!drive) return t;
      try {
        if (renderer && renderer.setPixelRatio) renderer.setPixelRatio(t.pixelRatio);
        var sun = G.sun;
        if (sun) {
          sun.castShadow = true; // shadows shed by size/cadence, never off
          if (sun.shadow) {
            if (sun.shadow.mapSize && sun.shadow.mapSize.x !== t.shadowSize) {
              sun.shadow.mapSize.set(t.shadowSize, t.shadowSize);
              if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
            }
            var cam = sun.shadow.camera;
            if (cam) {
              cam.left = -t.shadowBox; cam.right = t.shadowBox;
              cam.top = t.shadowBox; cam.bottom = -t.shadowBox;
              if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
            }
          }
        }
        if (renderer && renderer.shadowMap) {
          renderer.shadowMap.autoUpdate = t.shadowEvery <= 1;
          renderer.shadowMap.needsUpdate = true;
        }
        if (scene && scene.fog) {
          scene.fog.near = t.fogNear; scene.fog.far = t.fogFar;
        }
      } catch (e) { /* governor must never break the game */ }
      return t;
    }
    function setTier(n) {
      var next = clamp(Math.round(n) || 0, 0, TIERS.length - 1);
      if (next === tierIdx && api.tier) return api.tier;
      tierIdx = next; sinceChange = 0; lowTime = 0; highTime = 0;
      return applyTier();
    }
    function p90() {
      if (!ringN) return 0;
      var a = Array.prototype.slice.call(frameRing, 0, ringN).sort(function (x, y) { return x - y; });
      return a[Math.min(a.length - 1, Math.floor(a.length * 0.9))];
    }
    /* tick(dtSeconds, frameMsOverride) — frameMs from wall clock in
     * game (core clamps dt), override exists for tests. */
    function tick(dt, frameMs) {
      frame++;
      var ms = (typeof frameMs === 'number') ? frameMs : dt * 1000;
      if (!(ms > 0) || ms > 250) return api.tier; // load/tab gaps excluded
      frameRing[ringI] = ms; ringI = (ringI + 1) % frameRing.length;
      if (ringN < frameRing.length) ringN++;
      var s = Math.min(ms / 1000, 0.1);
      elapsed += s; sinceChange += s;
      api.frameP90 = Math.round(p90() * 10) / 10;
      api.fps = api.frameP90 ? Math.round(10000 / api.frameP90) / 10 : 0;
      if (drive && renderer && renderer.shadowMap && api.tier &&
          api.tier.shadowEvery > 1 && frame % api.tier.shadowEvery === 0) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (auto && elapsed > 1.0 && ringN >= 30) {
        if (api.frameP90 > 40 && tierIdx < TIERS.length - 1) {
          lowTime += s; highTime = 0;               // severe (<25fps): double-step
          if (lowTime >= 0.4 && sinceChange >= 0.8) setTier(tierIdx + 2);
        } else if (api.frameP90 > 19 && tierIdx < TIERS.length - 1) {
          lowTime += s; highTime = 0;               // below ~52fps p90: single step
          if (lowTime >= 0.6 && sinceChange >= 1.0) setTier(tierIdx + 1);
        } else if (api.frameP90 < 13.5 && tierIdx > 0) {
          highTime += s; lowTime = 0;               // headroom: earn back, don't
          if (highTime >= 2.5 && sinceChange >= 3)  // stay squeezed after a spike
            setTier(tierIdx - (api.frameP90 < 10 ? 2 : 1));
        } else { lowTime = 0; highTime = 0; }
      }
      return api.tier;
    }
    function censusNow(o) {
      o = o || {};
      if (!o.exclude) o.exclude = exclude;
      api.census = censusScene(THREE, scene, o);
      return api.census;
    }
    function instanceNow(o) {
      o = o || {};
      if (!o.exclude) o.exclude = exclude;
      if (instanceResult) instanceResult.dispose();
      instanceResult = instanceScene(THREE, scene, o);
      api.instanced = instanceResult;
      return instanceResult;
    }
    function registerLod(obj, dist) {
      if (!obj) return null;
      var rec = { obj: obj, dist: dist || 50, hidden: false };
      lodNodes.push(rec);
      return rec;
    }
    /* Staggered: at most `slice` nodes checked per call. Hysteresis
     * 15% so detail never flickers on the boundary. Scale comes from
     * the tier's detail distance relative to HIGH (62m). */
    function updateLod(camPos, slice) {
      if (!camPos || !lodNodes.length) return api.lodHidden;
      var scale = (api.tier ? api.tier.detail : 62) / 62;
      var n = Math.min(slice || 64, lodNodes.length);
      for (var i = 0; i < n; i++) {
        var rec = lodNodes[(lodCursor + i) % lodNodes.length];
        var o = rec.obj;
        if (!o.parent) { rec.hidden = false; continue; }
        var wp = o.getWorldPosition
          ? o.getWorldPosition(new THREE.Vector3()) : o.position;
        var dx = wp.x - camPos.x, dz = wp.z - camPos.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        var limit = rec.dist * scale;
        if (!rec.hidden && d > limit) { o.visible = false; rec.hidden = true; }
        else if (rec.hidden && d < limit * 0.85) { o.visible = true; rec.hidden = false; }
      }
      lodCursor = (lodCursor + n) % lodNodes.length;
      var hidden = 0;
      for (var j = 0; j < lodNodes.length; j++) if (lodNodes[j].hidden) hidden++;
      api.lodHidden = hidden;
      return hidden;
    }
    function dispose() {
      if (instanceResult) instanceResult.dispose();
      lodNodes.forEach(function (r) {
        if (r.hidden && r.obj.parent) r.obj.visible = true;
      });
      lodNodes = [];
      if (G.__perfGovernor === api) delete G.__perfGovernor;
    }

    applyTier();
    G.__perfGovernor = api;
    return api;
  }

  global.initPerfGovernor = initPerfGovernor;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      initPerfGovernor: initPerfGovernor, TIERS: TIERS,
      classifyDevice: classifyDevice, tierFor: tierFor,
      censusScene: censusScene, instanceScene: instanceScene
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
