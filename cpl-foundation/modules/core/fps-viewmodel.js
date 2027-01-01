// modules/core/fps-viewmodel.js — First-Person Viewmodel & Camera Rig.
// Toggle anytime with T (or window.__fpsView.toggle()) — 3rd-person & zoom untouched!
// Features:
//   - Dedicated drop-in attachArmsGLB(urlOrGltf) slot for photorealistic rigged FPS arms
//     (zero code rewrite! Auto-hides procedural fallback arms on load)
//   - Articulated fallback arms + hands (sleeves, forearms, wrists, palms, wrapped grip fingers)
//     holding our 5 real proportioned guns (real-guns-mesh.js)
//   - Hip-fire -> ADS iron-sight snap (right-click or aiming), FOV pull-in (70 -> 50)
//   - Mouse-look weapon sway, breath idle, figure-8 walk/sprint bob & sprint cant
//   - Snappy recoil kickback + muzzle climb, physical reload dip/left-hand swap, melee punch!
// Zero external dependencies; runs on single rAF tick via aaa-graphics.js.

import { buildRealGunMesh } from './real-guns-mesh.js';

export function createFPSViewmodel(ctx) {
  const { THREE, scene, camera, player } = ctx;
  let active = false;
  let currentGunId = 'glock-ext-light';
  let armsGLBLoaded = false;

  // Camera-space viewmodel root (never clips inside world walls or lags!)
  const vmRoot = new THREE.Group();
  vmRoot.name = 'fps-viewmodel-root';
  vmRoot.visible = false;
  if (camera && camera.add) camera.add(vmRoot);
  if (scene && camera && scene.children && !scene.children.includes(camera)) {
    scene.add(camera);
  }

  // Dedicated drop-in slot for a photorealistic textured skin/gloves FPS arms GLB
  const glbArmsSlot = new THREE.Group();
  glbArmsSlot.name = 'fps-arms-glb-slot';
  vmRoot.add(glbArmsSlot);

  // Gun pivot inside viewmodel
  const gunPivot = new THREE.Group();
  gunPivot.name = 'fps-gun-pivot';
  vmRoot.add(gunPivot);

  let gunMesh = null;
  function setGun(gunId) {
    currentGunId = gunId || 'glock-ext-light';
    if (gunMesh) {
      gunPivot.remove(gunMesh);
      gunMesh = null;
    }
    gunMesh = buildRealGunMesh(THREE, currentGunId);
    // Align barrel pointing straight away from camera (-Z in Three.js camera space)
    gunMesh.rotation.y = Math.PI;
    gunPivot.add(gunMesh);
    return gunMesh;
  }

  // Articulated procedural fallback arms/hands (replaced automatically when attachArmsGLB loads)
  const procArms = new THREE.Group();
  procArms.name = 'fps-procedural-arms';
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x22202a, roughness: 0.88, metalness: 0.06 });
  const skinMat   = new THREE.MeshStandardMaterial({ color: 0xc28e6b, roughness: 0.78, metalness: 0.03 });
  const gloveMat  = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.82, metalness: 0.12 });

  // Right arm (trigger hand wrapped on grip)
  const rightArm = new THREE.Group();
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.34), sleeveMat);
  rSleeve.position.set(0.09, -0.11, 0.19); rSleeve.rotation.set(-0.22, -0.18, 0);
  rightArm.add(rSleeve);
  const rWrist = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.08), skinMat);
  rWrist.position.set(0.04, -0.055, 0.045); rightArm.add(rWrist);
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.076, 0.074), gloveMat);
  rPalm.position.set(0.0, -0.04, 0.005); rightArm.add(rPalm);
  // 4 wrapped fingers gripping front of pistol grip
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.015, 0.032), gloveMat);
    f.position.set(0.0, -0.02 - i * 0.018, -0.026);
    rightArm.add(f);
  }
  const rThumb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.048), skinMat);
  rThumb.position.set(-0.032, -0.012, -0.01); rThumb.rotation.y = 0.25;
  rightArm.add(rThumb);
  procArms.add(rightArm);

  // Left arm (support hand cradling foregrip / under-barrel)
  const leftArm = new THREE.Group();
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.36), sleeveMat);
  lSleeve.position.set(-0.18, -0.13, 0.14); lSleeve.rotation.set(-0.28, 0.42, 0.12);
  leftArm.add(lSleeve);
  const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.058, 0.082), gloveMat);
  lPalm.position.set(-0.02, -0.052, -0.16);
  leftArm.add(lPalm);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.024), gloveMat);
    f.position.set(0.01, -0.034, -0.14 - i * 0.02);
    leftArm.add(f);
  }
  procArms.add(leftArm);
  gunPivot.add(procArms);

  setGun(currentGunId);

  /**
   * Drop-in photorealistic textured skin/gloves FPS arms GLB slot!
   * Accepts either a URL string (loaded via window.__cplLoadGLB) or an already-loaded gltf/Object3D.
   */
  async function attachArmsGLB(urlOrObj) {
    let model = null;
    if (typeof urlOrObj === 'string') {
      const loader = typeof window !== 'undefined' && window.__cplLoadGLB;
      if (!loader) return false;
      try {
        const gltf = await loader(urlOrObj);
        model = gltf && gltf.scene ? gltf.scene : gltf;
      } catch (e) { return false; }
    } else if (urlOrObj) {
      model = urlOrObj.scene ? urlOrObj.scene : urlOrObj;
    }
    if (!model) return false;
    while (glbArmsSlot.children.length) glbArmsSlot.remove(glbArmsSlot.children[0]);
    glbArmsSlot.add(model);
    procArms.visible = false; // cleanly swap procedural hands out with zero code rewrite!
    armsGLBLoaded = true;
    return true;
  }

  // Motion & camera state
  const st = {
    ads: 0,
    bobT: 0,
    swayX: 0, swayY: 0,
    recoilZ: 0, recoilPitch: 0,
    reloadProg: 0,
    punchT: 0,
    yaw: 0, pitch: 0,
    baseFov: 70,
    savedPos: null, savedRot: null,
  };

  function kickRecoil(power = 1) {
    st.recoilZ = Math.min(0.11, st.recoilZ + 0.048 * power);
    st.recoilPitch = Math.min(0.28, st.recoilPitch + 0.11 * power);
  }

  function triggerReload() {
    st.reloadProg = 1.0;
  }

  function triggerPunch() {
    st.punchT = 0.28;
  }

  let _bodyHidden=[];
  function setEnabled(on) {
    on = !!on;
    if (on === active) return active;
    active = on;
    vmRoot.visible = active;
    if (typeof window !== 'undefined') {
      window.__fpsActive = active;
      const b=document.getElementById('fpsEyeBtn'); if(b){b.textContent=active?'👁 FPS ON — T to exit':'👁 FIRST PERSON (T)';b.style.background=active?'#ff2e88':'rgba(20,10,30,.85)';}
      const c=document.getElementById('fpsCrosshair'); if(c) c.style.display=active?'block':'none';
      if (active && window.__pinkNotify) window.__pinkNotify('👁 FIRST PERSON — drag mouse look · click shoot · right-click aim · T exit','fps');
    }
    // hide own body in FPS, restore after
    if (active && player && player.traverse) { _bodyHidden=[]; player.traverse(o=>{ if(o.isMesh){_bodyHidden.push(o); o.visible=false;} }); }
    else if (!active) { _bodyHidden.forEach(o=>o.visible=true); _bodyHidden=[]; }
    if (active && camera) {
      st.savedPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
      st.savedRot = { x: camera.rotation.x, y: camera.rotation.y, z: camera.rotation.z };
      if (typeof camera.fov === 'number') st.baseFov = camera.fov;
    } else if (!active && camera && st.savedPos) {
      camera.position.set(st.savedPos.x, st.savedPos.y, st.savedPos.z);
      camera.rotation.set(st.savedRot.x, st.savedRot.y, st.savedRot.z);
      if (typeof camera.fov === 'number' && camera.updateProjectionMatrix) {
        camera.fov = st.baseFov;
        camera.updateProjectionMatrix();
      }
    }
    return active;
  }

  function toggle() { return setEnabled(!active); }

  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', e => {
      if (e.code === 'KeyT' && !e.repeat) toggle();
      if (active && e.code === 'KeyR' && !e.repeat) triggerReload();
      if (active && (e.code === 'KeyV' || e.code === 'KeyQ') && !e.repeat) triggerPunch();
    });
    addEventListener('mousemove', e => {
      if (!active) return;
      st.swayX = Math.max(-0.045, Math.min(0.045, st.swayX - (e.movementX || 0) * 0.00045));
      st.swayY = Math.max(-0.035, Math.min(0.035, st.swayY + (e.movementY || 0) * 0.00045));
    });
  }

  let tAccum = 0;
  function step(dt, opts = {}) {
    if (!active || dt <= 0) return;
    tAccum += dt;

    // Sync gun selection if player swapped guns in game
    if (opts.gunId && opts.gunId !== currentGunId) setGun(opts.gunId);

    const speed = opts.speed || 0;
    const isADS = !!opts.aiming;
    const sprinting = speed > 8.5 && !isADS;

    st.ads += ((isADS ? 1 : 0) - st.ads) * Math.min(1, dt * 13);
    st.swayX *= Math.pow(0.001, dt * 2.2);
    st.swayY *= Math.pow(0.001, dt * 2.2);
    st.recoilZ *= Math.pow(0.0004, dt * 2.8);
    st.recoilPitch *= Math.pow(0.0004, dt * 2.8);
    if (st.reloadProg > 0) st.reloadProg = Math.max(0, st.reloadProg - dt * 1.15);
    if (st.punchT > 0) st.punchT = Math.max(0, st.punchT - dt);

    // Figure-8 walk/sprint bob
    const bobRate = sprinting ? 11.5 : speed > 0.5 ? 7.8 : 1.6;
    const bobAmp = sprinting ? 0.022 : speed > 0.5 ? 0.011 : 0.003;
    st.bobT += dt * bobRate;
    const bobX = Math.cos(st.bobT) * bobAmp * (1 - st.ads * 0.72);
    const bobY = Math.abs(Math.sin(st.bobT)) * bobAmp * (1 - st.ads * 0.72);

    // Hip-fire -> exact ADS iron-sight alignment
    const baseX = 0.22 * (1 - st.ads);
    const baseY = -0.175 + 0.095 * st.ads;
    const baseZ = -0.44 + 0.08 * st.ads;

    // Reload dip & tilt + left hand drops toward mag well
    const relSin = st.reloadProg > 0 ? Math.sin(st.reloadProg * Math.PI) : 0;
    const sprintCant = sprinting ? 0.34 : 0;

    gunPivot.position.set(
      baseX + st.swayX + bobX,
      baseY + st.swayY - bobY - relSin * 0.14,
      baseZ + st.recoilZ
    );
    gunPivot.rotation.set(
      st.recoilPitch - relSin * 0.38,
      st.swayX * 1.4 - sprintCant * 0.65,
      sprintCant + relSin * 0.52
    );

    // Left support hand drops down during reload OR punches forward on V/Q!
    const punchCurve = st.punchT > 0 ? Math.sin((st.punchT / 0.28) * Math.PI) : 0;
    leftArm.position.set(
      punchCurve * 0.08,
      -relSin * 0.16 + punchCurve * 0.06,
      -punchCurve * 0.28
    );

    // Move camera cleanly to player eye height when in First-Person
    if (camera && player && player.position) {
      camera.position.set(player.position.x, player.position.y + 1.6 + bobY * 0.6, player.position.z);
      if (typeof camera.fov === 'number' && camera.updateProjectionMatrix) {
        const targetFov = isADS ? Math.max(46, st.baseFov - 18) : st.baseFov;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
          camera.updateProjectionMatrix();
        }
      }
    }
  }

  // Obvious eye button + center crosshair + true crosshair shooting (Pope Dec31)
  if (typeof document !== 'undefined') {
    const btn=document.createElement('button'); btn.id='fpsEyeBtn';
    btn.textContent='👁 FIRST PERSON (T)';
    btn.style.cssText='position:fixed;right:14px;top:110px;z-index:9999;padding:14px 18px;font-size:17px;font-weight:900;color:#fff;background:rgba(20,10,30,.85);border:3px solid #ff2e88;border-radius:16px;cursor:pointer';
    btn.onclick=e=>{e.stopPropagation();toggle();};
    document.body.appendChild(btn);
    const ch=document.createElement('div'); ch.id='fpsCrosshair'; ch.textContent='+';
    ch.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9998;font-size:34px;font-weight:900;color:#fff;text-shadow:0 0 6px #ff2e88;display:none;pointer-events:none';
    document.body.appendChild(ch);
    // click in FPS = shoot from camera crosshair (no point => camera-forward authority)
    addEventListener('pointerdown',e=>{
      if(!active) return;
      if(e.target && (e.target.id==='fpsEyeBtn' || e.target.closest && e.target.closest('button'))) return;
      if(e.button===2){ window.__aiming=1; return; }
      if(e.button!==0) return;
      if(window.__playable && window.__playable.shoot){ if(window.__playable.shoot({})) kickRecoil(1); }
    },true);
    addEventListener('pointerup',e=>{ if(active && e.button===2) window.__aiming=0; });
    addEventListener('contextmenu',e=>{ if(active) e.preventDefault(); });
  }

  return {
    get active() { return active; },
    get armsGLBLoaded() { return armsGLBLoaded; },
    get currentGunId() { return currentGunId; },
    vmRoot,
    glbArmsSlot,
    setGun,
    attachArmsGLB,
    kickRecoil,
    triggerReload,
    triggerPunch,
    setEnabled,
    toggle,
    step,
  };
}
