// modules/core/aaa-graphics.js — AAA Graphics, Lighting & Procedural PBR Engine
// Zero external downloads; runs on the single rAF tick (window.__cplRegisterTick).
// Features:
//   1. Custom Neon City PMREM environment map (rich magenta/cyan/peach reflections)
//   2. 3-point stylized neon lighting: warm key sun (2048px player-following shadows),
//      cool cyan rim backlight, and balanced indigo/pink hemisphere bounce
//   3. Procedural PBR texture sets (map + roughnessMap + bumpMap + emissiveMap):
//      - Wet asphalt roads (lane paint, grain, glossy rain puddles reflecting neon)
//      - Concrete plazas / build pads (expansion joints, aggregate micro-grit, wear)
//      - Neon glass skyscraper facades (curtain-wall mullions + lit gold/cyan/pink windows)
//      - Storefront cladding / Market Row walls (ribbed architectural metal + panels)
//   4. Character/GLB PBR tuning: recursive castShadow/receiveShadow, max anisotropy,
//      realistic matte fabric/skin vs crisp glossy metal/sneakers, soft contact shadow
//   5. Live toggle ON <-> CLASSIC persisted in localStorage['cpl-aaa-gfx-v1']

import { pickBuildingCraft } from './world-craft.js';
import { createCityAtmosphere } from './city-atmosphere.js';
import { createPinkCloudHeroBlock } from './pink-cloud-hero.js';
import { createHeroBlockLife } from './hero-block-life.js';
import { createHeroInteriors } from './hero-interiors.js';
import { createCitySoundscape } from './city-soundscape.js';
import { createBlockMemory } from './block-memory.js';
import { createFaceRigManager } from './face-rig-3d.js';
import { createDrivableCars } from './drivable-cars.js';
import { getPortraitCards } from './portrait-cards.js';
import { createHarborWater } from './harbor-water.js';
import { createProceduralPlanets } from './procedural-planets.js';
import { installMatrixSuitcaseLoader } from './matrix-suitcase-loader.js';
import { createCityRolloutVoid } from './city-rollout-void.js';
import { createOpenGameCastStreamer } from './opengame-cast-stream.js';
import { createNPCTalk } from './npc-talk.js';
import { createRigContactValidator } from './rig-contact-validator.js';
import { createSoulNotesWorld } from './soul-notes-world.js';
import { createStructuralPhysics } from './structural-physics.js';
import { createCrimeKit } from './crime-kit.js';
import { createCutsceneDirector } from './cutscene-director.js';
import { createWorldEventsDirector } from './world-events-director.js';
import { createTacticalAI } from './tactical-ai.js';
import { createLiveHudOverlay } from './live-hud-overlay.js';
import { createBrawlAction } from './brawl-action.js';
import { createTrashTalk } from './trash-talk.js';
import { createFPSViewmodel } from './fps-viewmodel.js';
import { createGTARTSHud } from './gta-rts-hud.js';
import { createRTSCommandCore } from './rts-command-core.js';
import { createRTSEconomyFog } from './rts-economy-fog.js';
import { createLivingWorkersRTS } from './living-workers-rts.js';
import { createCivRetargetIK } from './civ-retarget-ik.js';
import { createBeastsBossesLazy } from './beasts-bosses-lazy.js';
import { createBibleChecklistGate } from './bible-checklist-gate.js';
import { createHeroFacadeKit } from './hero-facade-kit.js';
import { createKatanaRetargetFX } from './katana-retarget-fx.js';
import { createCityFacadeRollout } from './city-facade-rollout.js';
import { createBibleCloudPersistence } from './bible-cloud-persistence.js';
import { createBibleGTACityLoop } from './bible-gta-city-loop.js';
import { createBibleShooterBallistics } from './bible-shooter-ballistics.js';
import { createBibleReceiptsAIDirector } from './bible-receipts-ai-director.js';
import { createBibleRTSWardrobeMarket } from './bible-rts-wardrobe-market.js';
import { createMasterScaleArtPass } from './master-scale-art-pass.js';
import * as combatFeel from './combat-feel.js';
import * as physicsWeight from './physics-weight.js';
import { createStreetPropsManager } from './street-props.js';
import * as npcNavigation from './npc-navigation.js';

const PREF_KEY = 'cpl-aaa-gfx-v1';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function configureTex(THREE, canvas, isSRGB, repeatX, repeatY, maxAniso) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  if (isSRGB && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  else if (!isSRGB && THREE.NoColorSpace) tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---- Procedural PBR 1: Wet Asphalt Road (albedo + roughness + bump) ----
function createAsphaltPBR(THREE, maxAniso) {
  const S = 512;
  const rng = mulberry32(101);
  const [ac, ag] = makeCanvas(S, S);
  const [rc, rg] = makeCanvas(S, S);
  const [bc, bg] = makeCanvas(S, S);

  // Base dark asphalt
  ag.fillStyle = '#1b1d26';
  ag.fillRect(0, 0, S, S);
  rg.fillStyle = '#b8b8b8'; // mostly rough dry tar
  rg.fillRect(0, 0, S, S);
  bg.fillStyle = '#7c7c7c';
  bg.fillRect(0, 0, S, S);

  // Aggregate mineral speckle
  for (let i = 0; i < 16000; i++) {
    const x = rng() * S, y = rng() * S;
    const v = 22 + Math.floor(rng() * 34);
    const sz = rng() < 0.8 ? 1 : 2;
    ag.fillStyle = `rgb(${v},${v + 1},${v + 6})`;
    ag.fillRect(x, y, sz, sz);
    const bv = 100 + Math.floor(rng() * 60);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, sz, sz);
  }

  // Tire wear lanes
  const tireGrad = ag.createLinearGradient(0, 0, S, 0);
  tireGrad.addColorStop(0, 'rgba(0,0,0,0)');
  tireGrad.addColorStop(0.24, 'rgba(8,8,12,0.34)');
  tireGrad.addColorStop(0.32, 'rgba(0,0,0,0)');
  tireGrad.addColorStop(0.68, 'rgba(0,0,0,0)');
  tireGrad.addColorStop(0.76, 'rgba(8,8,12,0.34)');
  tireGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ag.fillStyle = tireGrad;
  ag.fillRect(0, 0, S, S);

  // Rain puddles (dark glossy patches reflecting neon!)
  for (let p = 0; p < 7; p++) {
    const px = rng() * S, py = rng() * S;
    const rx = 40 + rng() * 90, ry = 35 + rng() * 75;
    const pg = rg.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    pg.addColorStop(0, 'rgba(20,20,20,0.92)');   // mirror-wet core
    pg.addColorStop(0.65, 'rgba(48,48,48,0.65)');
    pg.addColorStop(1, 'rgba(184,184,184,0)');
    rg.fillStyle = pg;
    rg.beginPath();
    rg.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    rg.fill();

    // Slightly darker wet albedo
    const ag2 = ag.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    ag2.addColorStop(0, 'rgba(6,8,16,0.48)');
    ag2.addColorStop(1, 'rgba(6,8,16,0)');
    ag.fillStyle = ag2;
    ag.beginPath();
    ag.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ag.fill();
  }

  // Painted edge curb lines & center dashed stripe
  ag.fillStyle = 'rgba(235, 225, 195, 0.42)';
  ag.fillRect(22, 0, 10, S);
  ag.fillRect(S - 32, 0, 10, S);
  ag.fillStyle = 'rgba(255, 200, 90, 0.62)';
  for (let y = 16; y < S; y += 96) {
    ag.fillRect(S / 2 - 5, y, 10, 48);
  }

  return {
    map: configureTex(THREE, ac, true, 1, 1, maxAniso),
    roughnessMap: configureTex(THREE, rc, false, 1, 1, maxAniso),
    bumpMap: configureTex(THREE, bc, false, 1, 1, maxAniso),
  };
}

// ---- Procedural PBR 2: Architectural Concrete Plaza / Sidewalk ----
function createConcretePBR(THREE, maxAniso) {
  const S = 512;
  const rng = mulberry32(202);
  const [ac, ag] = makeCanvas(S, S);
  const [rc, rg] = makeCanvas(S, S);
  const [bc, bg] = makeCanvas(S, S);

  ag.fillStyle = '#181c2b';
  ag.fillRect(0, 0, S, S);
  rg.fillStyle = '#c8c8c8';
  rg.fillRect(0, 0, S, S);
  bg.fillStyle = '#888888';
  bg.fillRect(0, 0, S, S);

  // Subtle concrete mottling
  for (let i = 0; i < 65; i++) {
    const x = rng() * S, y = rng() * S, r = 20 + rng() * 65;
    const tone = rng() < 0.5 ? 'rgba(42,48,72,0.14)' : 'rgba(8,10,18,0.18)';
    const g = ag.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ag.fillStyle = g;
    ag.beginPath(); ag.arc(x, y, r, 0, Math.PI * 2); ag.fill();

    const rg2 = rg.createRadialGradient(x, y, 2, x, y, r);
    rg2.addColorStop(0, rng() < 0.4 ? 'rgba(65,65,65,0.45)' : 'rgba(215,215,215,0.3)');
    rg2.addColorStop(1, 'rgba(200,200,200,0)');
    rg.fillStyle = rg2;
    rg.beginPath(); rg.arc(x, y, r, 0, Math.PI * 2); rg.fill();
  }

  // Micro-grit noise
  for (let i = 0; i < 10000; i++) {
    const x = rng() * S, y = rng() * S;
    const v = 26 + Math.floor(rng() * 34);
    ag.fillStyle = `rgb(${v},${v + 3},${v + 12})`;
    ag.fillRect(x, y, 1, 1);
    const bv = 110 + Math.floor(rng() * 44);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, 1, 1);
  }

  // Expansion joint grid (4×4 crisp stone slabs)
  ag.strokeStyle = 'rgba(4,5,10,0.72)';
  ag.lineWidth = 3;
  bg.strokeStyle = '#303030';
  bg.lineWidth = 4;
  for (let g = 0; g <= S; g += 128) {
    ag.beginPath(); ag.moveTo(g, 0); ag.lineTo(g, S); ag.stroke();
    ag.beginPath(); ag.moveTo(0, g); ag.lineTo(S, g); ag.stroke();
    bg.beginPath(); bg.moveTo(g, 0); bg.lineTo(g, S); bg.stroke();
    bg.beginPath(); bg.moveTo(0, g); bg.lineTo(S, g); bg.stroke();
  }
  // Subtle bevel highlight next to seams
  ag.strokeStyle = 'rgba(130,150,210,0.12)';
  ag.lineWidth = 1;
  for (let g = 2; g < S; g += 128) {
    ag.beginPath(); ag.moveTo(g, 0); ag.lineTo(g, S); ag.stroke();
    ag.beginPath(); ag.moveTo(0, g); ag.lineTo(S, g); ag.stroke();
  }

  return {
    map: configureTex(THREE, ac, true, 18, 18, maxAniso),
    roughnessMap: configureTex(THREE, rc, false, 18, 18, maxAniso),
    bumpMap: configureTex(THREE, bc, false, 18, 18, maxAniso),
  };
}

// ---- Procedural PBR 3: Neon Glass Skyscraper Facade (with lit emissive windows!) ----
function createSkyscraperPBR(THREE, maxAniso) {
  const S = 512;
  const rng = mulberry32(303);
  const [ac, ag] = makeCanvas(S, S);
  const [rc, rg] = makeCanvas(S, S);
  const [bc, bg] = makeCanvas(S, S);
  const [ec, eg] = makeCanvas(S, S);

  // Dark slate architectural cladding
  ag.fillStyle = '#171925';
  ag.fillRect(0, 0, S, S);
  rg.fillStyle = '#9a9a9a'; // mullions rougher than glass
  rg.fillRect(0, 0, S, S);
  bg.fillStyle = '#b0b0b0'; // raised mullions
  bg.fillRect(0, 0, S, S);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, S, S);

  const cols = 8, rows = 12;
  const cw = S / cols, rh = S / rows;
  const palette = ['#ffcf88', '#ffdca8', '#7ce8ff', '#ff77c8', '#b89dff', '#ffe8c2'];

  for (let r = 0; r < rows; r++) {
    // Structural floor band / spandrel
    ag.fillStyle = r % 4 === 0 ? '#24283b' : '#121420';
    ag.fillRect(0, r * rh, S, 7);
    bg.fillStyle = '#d4d4d4';
    bg.fillRect(0, r * rh, S, 6);

    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 6;
      const wy = r * rh + 9;
      const ww = cw - 12;
      const wh = rh - 14;

      // Glass pane (low roughness so neon sky reflects sharply!)
      rg.fillStyle = '#242424';
      rg.fillRect(wx, wy, ww, wh);
      bg.fillStyle = '#404040';
      bg.fillRect(wx, wy, ww, wh);

      // Lit vs dark room interior
      const litRoll = rng();
      if (litRoll < 0.46) {
        const col = palette[Math.floor(rng() * palette.length)];
        const dim = 0.45 + rng() * 0.55;
        ag.fillStyle = col;
        ag.globalAlpha = 0.65 * dim;
        ag.fillRect(wx, wy, ww, wh);
        ag.globalAlpha = 1;

        eg.fillStyle = col;
        eg.globalAlpha = dim;
        eg.fillRect(wx, wy, ww, wh);
        eg.globalAlpha = 1;

        // Subtle blinds / curtain bar
        if (rng() < 0.55) {
          const bh = wh * (0.25 + rng() * 0.4);
          eg.fillStyle = 'rgba(0,0,0,0.48)';
          eg.fillRect(wx, wy, ww, bh);
        }
      } else {
        const gr = ag.createLinearGradient(wx, wy, wx, wy + wh);
        gr.addColorStop(0, '#1c243a');
        gr.addColorStop(1, '#0b0e18');
        ag.fillStyle = gr;
        ag.fillRect(wx, wy, ww, wh);
      }

      // Vertical inner divider
      ag.fillStyle = '#0d0f18';
      ag.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      eg.fillStyle = '#000000';
      eg.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    }
  }

  return {
    map: configureTex(THREE, ac, true, 1, 2, maxAniso),
    roughnessMap: configureTex(THREE, rc, false, 1, 2, maxAniso),
    bumpMap: configureTex(THREE, bc, false, 1, 2, maxAniso),
    emissiveMap: configureTex(THREE, ec, true, 1, 2, maxAniso),
  };
}

// ---- Procedural PBR 4: Architectural Cladding / Market Row Storefront ----
function createCladdingPBR(THREE, maxAniso) {
  const S = 256;
  const rng = mulberry32(404);
  const [ac, ag] = makeCanvas(S, S);
  const [rc, rg] = makeCanvas(S, S);
  const [bc, bg] = makeCanvas(S, S);

  ag.fillStyle = '#252638';
  ag.fillRect(0, 0, S, S);
  rg.fillStyle = '#a0a0a0';
  rg.fillRect(0, 0, S, S);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, S, S);

  // Clean horizontal masonry / facade panels
  for (let y = 0; y < S; y += 32) {
    const shade = 32 + Math.floor(rng() * 14);
    ag.fillStyle = `rgb(${shade},${shade + 2},${shade + 14})`;
    ag.fillRect(0, y, S, 30);
    ag.fillStyle = 'rgba(0,0,0,0.5)';
    ag.fillRect(0, y + 30, S, 2);
    bg.fillStyle = '#383838';
    bg.fillRect(0, y + 30, S, 2);
    const ox = ((y / 32) % 2) * 32;
    for (let x = ox; x < S; x += 64) {
      ag.fillRect(x, y, 2, 32);
      bg.fillRect(x, y, 2, 32);
    }
  }
  for (let i = 0; i < 4000; i++) {
    const x = rng() * S, y = rng() * S;
    ag.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ag.fillRect(x, y, 1, 1);
  }

  return {
    map: configureTex(THREE, ac, true, 2, 2, maxAniso),
    roughnessMap: configureTex(THREE, rc, false, 2, 2, maxAniso),
    bumpMap: configureTex(THREE, bc, false, 2, 2, maxAniso),
  };
}

// ---- Custom Neon City PMREM Environment (replaces sterile white RoomEnvironment) ----
function createNeonEnv(THREE, renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0618);

  const panel = (w, h, color, x, y, z, rx, ry) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    envScene.add(m);
  };
  // Sunset peach/pink overhead bounce
  panel(30, 30, 0xffb3c8, 0, 14, 0, Math.PI / 2, 0);
  // Deep indigo/violet ground bounce
  panel(30, 30, 0x160a2e, 0, -10, 0, -Math.PI / 2, 0);
  // Hot magenta & electric cyan city walls for crisp specular reflections
  panel(24, 10, 0xff2e88, -14, 3, 0, 0, Math.PI / 2);
  panel(24, 10, 0x22e8ff, 14, 3, 0, 0, -Math.PI / 2);
  panel(24, 8, 0xffd08a, 0, 5, -14, 0, 0);
  panel(24, 8, 0x7b4dff, 0, 2, 14, 0, Math.PI);
  // Crisp highlight strips (give guns & chrome real specular streaks!)
  panel(14, 1.4, 0xffffff, -8, 9, -8, 0.35, 0.78);
  panel(14, 1.2, 0x8ef5ff, 9, 8, 6, 0.3, -2.2);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return target;
}

// ---- Soft radial contact shadow decal under characters ----
function createContactShadowTex(THREE) {
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function installAAAGraphics({ THREE, scene, renderer, sun, hemi, composer, player, camera }) {
  const cam = camera || window.__cplCamera || null;
  if (window.__aaaGfx) return window.__aaaGfx;

  let enabled = true;
  try {
    const saved = localStorage.getItem(PREF_KEY);
    if (saved === '0') enabled = false;
  } catch (e) { /* ignore storage error */ }

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);
  const classicEnv = scene.environment;
  const neonEnvTarget = createNeonEnv(THREE, renderer);

  // Build shared procedural PBR packs once (0 network bytes)
  const asphalt = createAsphaltPBR(THREE, maxAniso);
  const concrete = createConcretePBR(THREE, maxAniso);
  const skyscraper = createSkyscraperPBR(THREE, maxAniso);
  const cladding = createCladdingPBR(THREE, maxAniso);
  const shadowTex = createContactShadowTex(THREE);

  // Cool cyan rim light for character silhouette pop
  const rimLight = new THREE.DirectionalLight(0x45d8ff, 0.95);
  rimLight.position.set(-45, 32, -55);
  scene.add(rimLight);
  scene.add(sun.target);

  // Upgrade key sun shadow map resolution to crisp 2048x2048
  const classicSun = {
    intensity: sun.intensity,
    color: sun.color.getHex(),
    left: sun.shadow.camera.left,
    right: sun.shadow.camera.right,
    top: sun.shadow.camera.top,
    bottom: sun.shadow.camera.bottom,
  };
  const classicHemi = hemi ? { sky: hemi.color.getHex(), ground: hemi.groundColor.getHex(), intensity: hemi.intensity } : null;
  const classicFogDensity = scene.fog ? scene.fog.density : 0.0015;
  const classicFogColor = scene.fog ? scene.fog.color.getHex() : 0x010008;

  // Player contact shadow decal
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.78 })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  contactShadow.name = 'aaa-contact-shadow';
  scene.add(contactShadow);

  const stats = { texturedMeshes: 0, tunedChars: 0, upgradedLights: true };
  const originals = new WeakMap();

  function rememberMat(mesh) {
    if (!originals.has(mesh)) originals.set(mesh, mesh.material);
  }

  // Apply PBR textures to roads, plazas, buildings & Market Row walls
  function upgradeWorldMaterials() {
    scene.traverse(obj => {
      if (!obj.isMesh || !obj.geometry || !obj.material) return;
      const mat = obj.material;
      if (mat.userData && mat.userData.__aaaDone) return;
      if (obj.name === 'aaa-contact-shadow' || obj.name === 'objective-beacon') return;
      if (Array.isArray(mat)) return;

      // 1. Roads -> Wet asphalt with puddles & lane paint
      if (obj.name === 'CPL road seam segment') {
        rememberMat(obj);
        const geoP = obj.geometry.parameters || {};
        const horiz = (geoP.width || 1) > (geoP.depth || 1);
        const len = Math.max(geoP.width || 2.6, geoP.depth || 2.6);
        const rm = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: asphalt.map.clone(),
          roughnessMap: asphalt.roughnessMap.clone(),
          bumpMap: asphalt.bumpMap.clone(),
          bumpScale: 0.04,
          roughness: 0.65,
          metalness: 0.12,
          envMapIntensity: 1.5,
        });
        [rm.map, rm.roughnessMap, rm.bumpMap].forEach(t => {
          t.needsUpdate = true;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(horiz ? 1 : 1, Math.max(1, Math.round(len / 14)));
          if (horiz) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
        });
        rm.userData.__aaaDone = true;
        obj.material = rm;
        obj.receiveShadow = true;
        stats.texturedMeshes++;
        return;
      }

      // 2. Large flat city ground plane -> Crisp ~1.15m Paver Stone UV Scale (matches the circle detail scale Pope approved!)
      if (obj.geometry.type === 'PlaneGeometry' && (obj.geometry.parameters?.width || 0) >= 180 && obj.position.y <= 0.05) {
        if (mat.name && mat.name.startsWith('pbr-citywide-')) return;
        rememberMat(obj);
        const gw = obj.geometry.parameters?.width || 400;
        const gh = obj.geometry.parameters?.height || gw;
        const repX = Math.max(40, Math.round(gw / 2.4));
        const repY = Math.max(40, Math.round(gh / 2.4));
        const cMap = concrete.map.clone(), cRough = concrete.roughnessMap.clone(), cBump = concrete.bumpMap.clone();
        [cMap, cRough, cBump].forEach(t => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(repX, repY);
          t.anisotropy = maxAniso;
          t.needsUpdate = true;
        });
        const gm = new THREE.MeshStandardMaterial({
          color: 0x262434,
          map: cMap,
          roughnessMap: cRough,
          bumpMap: cBump,
          bumpScale: 0.028,
          roughness: 0.44,
          metalness: 0.0,
          envMapIntensity: 1.3,
        });
        gm.userData.__aaaDone = true;
        obj.material = gm;
        obj.receiveShadow = true;
        stats.texturedMeshes++;
        return;
      }

      // 3. Tall untextured BoxGeometry -> Hand-crafted district facade families
      // (glass curtain, art-deco masonry, brutalist concrete, boutique neon)
      // with deterministic per-building UV repeat, weathering & tint.
      if (
        obj.geometry.type === 'BoxGeometry' &&
        mat.isMeshStandardMaterial &&
        !mat.map &&
        !mat.transparent
      ) {
        const gp = obj.geometry.parameters || {};
        const w = gp.width || 0, h = gp.height || 0, d = gp.depth || 0;
        if (h >= 7 && Math.max(w, d) >= 2 && Math.max(w, d) <= 45) {
          rememberMat(obj);
          const wp = obj.position || { x: 0, z: 0 };
          const craft = pickBuildingCraft(wp.x || 0, wp.z || 0, w, h, d);
          const baseSet = craft.style === 'deco' ? cladding : skyscraper;
          const baseColor = mat.color
            ? mat.color.clone().lerp(new THREE.Color(craft.districtTint), 0.38).multiplyScalar(craft.shade)
            : new THREE.Color(craft.districtTint).multiplyScalar(craft.shade);
          const mapClone = baseSet.map.clone();
          const roughClone = baseSet.roughnessMap.clone();
          const bumpClone = baseSet.bumpMap.clone();
          const texList = [mapClone, roughClone, bumpClone];
          let emClone = null;
          if (baseSet.emissiveMap) {
            emClone = baseSet.emissiveMap.clone();
            texList.push(emClone);
          }
          texList.forEach(t => {
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(craft.repeatX, craft.repeatY);
            t.offset.set((craft.seed % 7) * 0.14, ((craft.seed >> 3) % 5) * 0.2);
            t.needsUpdate = true;
          });
          const bm = new THREE.MeshStandardMaterial({
            color: baseColor,
            map: mapClone,
            roughnessMap: roughClone,
            bumpMap: bumpClone,
            bumpScale: craft.style === 'brutalist' ? 0.085 : 0.055,
            emissive: emClone ? 0xffffff : 0x161422,
            emissiveMap: emClone,
            emissiveIntensity: emClone ? craft.emissiveIntensity : craft.emissiveIntensity * 0.18,
            roughness: craft.roughness,
            metalness: craft.metalness,
            envMapIntensity: craft.style === 'glass' ? 1.55 : 1.15,
          });
          bm.userData.__aaaDone = true;
          bm.userData.__facadeStyle = craft.style;
          obj.material = bm;
          obj.castShadow = true;
          obj.receiveShadow = true;
          stats.texturedMeshes++;
          return;
        }
        if (h >= 2.2 && h < 7 && Math.max(w, d) >= 3 && Math.max(w, d) <= 22 && !obj.name.startsWith('god-')) {
          rememberMat(obj);
          const wp = obj.position || { x: 0, z: 0 };
          const craft = pickBuildingCraft(wp.x || 0, wp.z || 0, w, h, d);
          const cm = mat.clone();
          cm.map = cladding.map.clone();
          cm.roughnessMap = cladding.roughnessMap.clone();
          cm.bumpMap = cladding.bumpMap.clone();
          [cm.map, cm.roughnessMap, cm.bumpMap].forEach(t => {
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 6)), Math.max(1, Math.round(h / 4)));
            t.needsUpdate = true;
          });
          if (cm.color) cm.color.lerp(new THREE.Color(craft.districtTint), 0.25).multiplyScalar(craft.shade);
          cm.bumpScale = 0.035;
          cm.roughness = Math.max(0.55, craft.roughness);
          cm.envMapIntensity = 1.1;
          cm.userData.__aaaDone = true;
          obj.material = cm;
          obj.castShadow = true;
          obj.receiveShadow = true;
          stats.texturedMeshes++;
          return;
        }
      }

      // 4. General textures -> max anisotropy for razor-sharp angled viewing
      if (mat.map && mat.map.anisotropy < maxAniso) {
        mat.map.anisotropy = maxAniso;
        mat.map.needsUpdate = true;
      }
    });
  }

  // Tune GLB characters/fighters/cars: shadows + crisp PBR roughness + max anisotropy
  function tuneCharacterHierarchy(obj) {
    if (!obj || obj.userData.__aaaCharTuned) return;
    obj.userData.__aaaCharTuned = true;
    obj.traverse(ch => {
      if (!ch.isMesh) return;
      ch.castShadow = true;
      ch.receiveShadow = true;
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      for (const m of mats) {
        if (!m || !m.isMeshStandardMaterial) continue;
        if (m.map) { m.map.anisotropy = maxAniso; m.map.needsUpdate = true; }
        // Heuristic PBR: metallic guns/jewelry shine sharply; puffy cloth/skin stays matte
        if (m.metalness >= 0.5) {
          m.roughness = Math.min(m.roughness, 0.34);
          m.envMapIntensity = 1.5;
        } else {
          m.roughness = Math.max(m.roughness, 0.68);
          m.envMapIntensity = 1.05;
        }
      }
    });
    stats.tunedChars++;
  }

  function applyMode(on) {
    enabled = !!on;
    try { localStorage.setItem(PREF_KEY, enabled ? '1' : '0'); } catch (e) {}

    if (enabled) {
      scene.environment = neonEnvTarget.texture;
      renderer.toneMappingExposure = 0.92;
      if (composer && composer.bloomPass) {
        composer.bloomPass.threshold = 0.78;
        composer.bloomPass.strength = 0.24;
        composer.bloomPass.radius = 0.38;
      }
      sun.color.setHex(0xffdfc2);
      sun.intensity = 2.4;
      sun.shadow.mapSize.set(2048, 2048);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      sun.shadow.camera.left = -38;
      sun.shadow.camera.right = 38;
      sun.shadow.camera.top = 38;
      sun.shadow.camera.bottom = -38;
      sun.shadow.camera.updateProjectionMatrix();
      rimLight.visible = true;
      if (hemi) { hemi.color.setHex(0xffb8d4); hemi.groundColor.setHex(0x0f2d38); hemi.intensity = 1.18; }
      if (scene.fog) { scene.fog.color.setHex(0x1b0e28); scene.fog.density = 0.00145; }
      contactShadow.visible = true;
      upgradeWorldMaterials();
    } else {
      scene.environment = classicEnv;
      renderer.toneMappingExposure = 0.62;
      if (composer && composer.bloomPass) {
        composer.bloomPass.threshold = 0.65;
        composer.bloomPass.strength = 0.22;
        composer.bloomPass.radius = 0.35;
      }
      sun.color.setHex(classicSun.color);
      sun.intensity = classicSun.intensity;
      sun.shadow.camera.left = classicSun.left;
      sun.shadow.camera.right = classicSun.right;
      sun.shadow.camera.top = classicSun.top;
      sun.shadow.camera.bottom = classicSun.bottom;
      sun.shadow.camera.updateProjectionMatrix();
      rimLight.visible = false;
      if (hemi && classicHemi) {
        hemi.color.setHex(classicHemi.sky);
        hemi.groundColor.setHex(classicHemi.ground);
        hemi.intensity = classicHemi.intensity;
      }
      if (scene.fog) { scene.fog.color.setHex(classicFogColor); scene.fog.density = classicFogDensity; }
      contactShadow.visible = false;
      // Restore swapped materials cleanly
      scene.traverse(obj => {
        if (originals.has(obj)) obj.material = originals.get(obj);
      });
    }
  }

  const atmosphere = createCityAtmosphere({ THREE, scene, player });
  window.__cityAtmosphere = atmosphere;
  const heroBlock = createPinkCloudHeroBlock({ THREE, scene });
  window.__pinkCloudHero = heroBlock;
  const heroLife = createHeroBlockLife({ THREE, scene });
  window.__heroBlockLife = heroLife;
  const heroInteriors = createHeroInteriors({ THREE, scene });
  window.__heroInteriors = heroInteriors;
  const citySound = createCitySoundscape({});
  window.__citySound = citySound;
  const blockMemory = createBlockMemory({ THREE, scene });
  window.__blockMemory = blockMemory;
  const faceRig3D = createFaceRigManager();
  window.__faceRig3D = faceRig3D;
  const drivableCars = createDrivableCars({ THREE, scene, player });
  window.__drivableCars = drivableCars;
  window.__portraitCards = getPortraitCards;
  const harborWater = createHarborWater({ THREE, scene, player });
  window.__harborWater = harborWater;
  const proceduralPlanets = createProceduralPlanets({ THREE, scene });
  window.__proceduralPlanets = proceduralPlanets;
  installMatrixSuitcaseLoader();
  const cityRollout = createCityRolloutVoid({ THREE, scene, player });
  window.__cityRollout = cityRollout;
  const openGameCast = createOpenGameCastStreamer({
    THREE, scene, player,
    loadGLB: url => (window.__cplLoadGLB ? window.__cplLoadGLB(url) : Promise.reject(new Error('no loader'))),
  });
  window.__openGameCast = openGameCast;
  const npcTalk = createNPCTalk({
    getWorldState: () => (window.__playable && window.__playable.getState ? window.__playable.getState() : {}),
  });
  window.__npcTalk = npcTalk;
  const rigValidator = createRigContactValidator(THREE);
  window.__rigValidator = rigValidator;
  const soulNotesWorld = createSoulNotesWorld({ THREE, scene, player });
  window.__soulNotesWorld = soulNotesWorld;
  const structuralPhysics = createStructuralPhysics({ THREE, scene });
  window.__structuralPhysics = structuralPhysics;
  const crimeKit = createCrimeKit({});
  window.__crimeKit = crimeKit;
  const streetProps = createStreetPropsManager({ THREE, scene });
  window.__streetProps = streetProps;
  window.__combatFeel = combatFeel;
  window.__physicsWeight = physicsWeight;
  window.__npcNavigation = npcNavigation;
  const cutsceneDirector = createCutsceneDirector({ camera: cam });
  window.__cutsceneDirector = cutsceneDirector;
  const worldEvents = createWorldEventsDirector({ THREE, scene, player });
  window.__worldEvents = worldEvents;
  const tacticalAI = createTacticalAI();
  window.__tacticalAI = tacticalAI;
  const liveHud = createLiveHudOverlay({ player });
  window.__liveHud = liveHud;
  const brawlAction = createBrawlAction({ player, camera: cam });
  window.__brawlAction = brawlAction;
  const trashTalk = createTrashTalk({ THREE, camera: cam });
  window.__trashTalk = trashTalk;
  const fpsView = createFPSViewmodel({ THREE, scene, camera: cam, player });
  window.__fpsView = fpsView;
  const gtaRtsHud = createGTARTSHud({ THREE, scene, player, camera: cam });
  window.__gtaRtsHud = gtaRtsHud;
  const rtsCommand = createRTSCommandCore({ THREE, camera: cam, player });
  window.__rtsCommand = rtsCommand;
  const rtsEconomy = createRTSEconomyFog({ THREE, scene, player, camera: cam });
  window.__rtsEconomy = rtsEconomy;
  const livingWorkers = createLivingWorkersRTS({ THREE, scene });
  window.__livingWorkersRTS = livingWorkers;
  const civRetargetIK = createCivRetargetIK({ THREE });
  window.__civRetargetIK = civRetargetIK;
  const beastsBosses = createBeastsBossesLazy({ THREE, scene });
  window.__beastsBosses = beastsBosses;
  const bibleGate = createBibleChecklistGate();
  window.__bibleGate = bibleGate;
  const heroFacadeKit = createHeroFacadeKit({ THREE, scene });
  window.__heroFacadeKit = heroFacadeKit;
  const katanaRetargetFX = createKatanaRetargetFX({ THREE, scene, player });
  window.__katanaRetargetFX = katanaRetargetFX;
  const cityFacadeRollout = createCityFacadeRollout({ THREE, scene });
  window.__cityFacadeRollout = cityFacadeRollout;
  const bibleCloud = createBibleCloudPersistence();
  window.__bibleCloud = bibleCloud;
  const bibleGTACity = createBibleGTACityLoop();
  window.__bibleGTACity = bibleGTACity;
  const bibleShooter = createBibleShooterBallistics({ THREE, scene, player });
  window.__bibleShooter = bibleShooter;
  const bibleReceiptsAI = createBibleReceiptsAIDirector();
  window.__bibleReceiptsAI = bibleReceiptsAI;
  const bibleWardrobeMarket = createBibleRTSWardrobeMarket({ THREE, player });
  window.__bibleWardrobeMarket = bibleWardrobeMarket;
  const masterScaleArtPass = createMasterScaleArtPass({ THREE, scene, renderer, sun });
  window.__masterArtScale = masterScaleArtPass;
  bibleCloud.onCronAlarm(kind => {
    if (kind === 'payday') bibleGTACity.collectPropertyPaydays();
  });

  let _lastPX = player.position.x, _lastPZ = player.position.z;
  let scanTimer = 0;
  function tick(dt) {
    if (!enabled) return;
    if (window.__bp && window.__bp.active) return;
    const pspd = Math.hypot(player.position.x - _lastPX, player.position.z - _lastPZ) / Math.max(dt, 0.001);
    _lastPX = player.position.x; _lastPZ = player.position.z;
    atmosphere.step(dt);
    heroBlock.step(dt);
    heroLife.step(dt);
    blockMemory.step(dt);
    drivableCars.step(dt);
    harborWater.step(dt);
    proceduralPlanets.step(dt);
    cityRollout.step(dt);
    openGameCast.step(dt);
    const pgState = window.__playable && window.__playable.getState ? window.__playable.getState() : {};
    faceRig3D.step(dt, { aiming: !!window.__aiming, heat: pgState.heat || 0 });
    soulNotesWorld.step(dt, pgState);
    structuralPhysics.step(dt);
    streetProps.step(dt);
    crimeKit.step(dt, player.position, !!window.__safeZone);
    cutsceneDirector.step(dt);
    worldEvents.step(dt, pgState);
    brawlAction.step(dt);
    trashTalk.step(dt);
    liveHud.step(dt);
    fpsView.step(dt, { speed: pspd, aiming: !!window.__aiming, gunId: pgState.gun });
    gtaRtsHud.step(dt);
    rtsCommand.step(dt);
    rtsEconomy.step(dt);
    livingWorkers.step(dt);
    civRetargetIK.step(dt);
    heroFacadeKit.step(dt);
    katanaRetargetFX.step(dt);
    bibleCloud.step(dt);
    bibleGTACity.step(dt);
    bibleShooter.step(dt);
    bibleReceiptsAI.step(dt, player.position);
    bibleWardrobeMarket.step(dt);
    masterScaleArtPass.step(dt);
    citySound.step(dt, player.position, pspd, 1.0);

    // Player-following tight shadow frustum for razor-sharp shadows everywhere!
    const px = player.position.x, pz = player.position.z;
    sun.position.set(px + 42, 68, pz + 32);
    sun.target.position.set(px, 0, pz);
    sun.target.updateMatrixWorld();

    // Soft contact shadow directly under player feet
    contactShadow.position.set(px, 0.05, pz);
    const heightFade = Math.max(0.15, 1 - Math.max(0, player.position.y - 0.9) * 0.2);
    contactShadow.material.opacity = 0.78 * heightFade;
    const sc = 1 + Math.max(0, player.position.y - 0.9) * 0.14;
    contactShadow.scale.set(sc, sc, 1);

    // Periodic lightweight scan to catch late-loading GLB characters & buildings
    scanTimer += dt;
    if (scanTimer >= 1.5) {
      scanTimer = 0;
      (window.__walkers || []).forEach((w, idx) => {
        if (w && w.m) {
          tuneCharacterHierarchy(w.m);
          rigValidator.validateRig(w.m, 0, w.asPlayer ? pspd : 1.5, null);
          const fid = w.asPlayer ? 'player' : 'walker-' + idx;
          if (!faceRig3D.heads.has(fid)) faceRig3D.attachShapeKeyHead(w.m, fid);
        }
      });
      const pg = window.__playable;
      if (pg && pg.state && pg.state.fighters) {
        for (const f of pg.state.fighters) if (f.group) tuneCharacterHierarchy(f.group);
      }
      if (stats.texturedMeshes < 40) upgradeWorldMaterials();
    }
  }

  applyMode(enabled);

  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('aaa-graphics', tick);
  }

  const api = {
    get enabled() { return enabled; },
    setEnabled: applyMode,
    toggle: () => { applyMode(!enabled); return enabled; },
    rescan: () => { upgradeWorldMaterials(); },
    stats: () => ({ ...stats, enabled, maxAniso }),
  };
  window.__aaaGfx = api;
  return api;
}
