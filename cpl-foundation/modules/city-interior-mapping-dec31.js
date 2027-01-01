// city-interior-mapping-dec31.js — Pope Dec31: "Will this help?"
// (wolffe/three.js-skills, Feed). Verdict: the pack is WebGPU/TSL-only on
// three 0.188 with no WebGL fallback; Pink Cloud runs WebGL three 0.160, so
// its code cannot drop in. Its PATTERN can: interior mapping (fake lit rooms
// behind flat window panes, layered parallax) + megacity massing (podium,
// tower, service core, rooftop plant, signage band, dense clusters).
// This module is original Betty code implementing that pattern in WebGL GLSL
// for the five faction void cities. No wolffe code copied (MIT pack studied
// as reference; technique is Joost van Dongen, CGI 2008).
//
// Proportion contract (proportion-normalize-dec31): story 3.20m, shop/podium
// story 3.60m, window 1.4 x 2.2m, human 1.78m. Towers are background city,
// not enterable; enterable interiors stay pink-enterable's lane.
//
// Perf: all tower bodies of a city merge into ONE vertex-colored geometry,
// all facades into ONE shader geometry => 2 draw calls per city, and a city
// only renders within 340m of the player. No rAF; 500ms cull interval.

const CITIES = [
  { id:'pink',      name:'Pink Cloud',    voidCity:'Soul Home',    x:-218,  y:0,    z:-288,  color:0xff5fa2, dark:0x2a1420 },
  { id:'receipts',  name:'Receipts',      voidCity:'Arena Core',   x:-360,  y:0,    z:-21,   color:0xe01f2e, dark:0x241014 },
  { id:'teal',      name:'Teal Kings',    voidCity:'New City',     x:313,   y:0,    z:179,   color:0x0fbfae, dark:0x0d2220 },
  { id:'police',    name:'Police',        voidCity:'Neon Citadel', x:2090,  y:39.6, z:221,   color:0x2f7bff, dark:0x101a2e },
  { id:'facets222', name:'THE 222 FACETS',voidCity:'Soul Arena',   x:-1048, y:-8.8, z:-2792, color:0xff2e88, dark:0x1c1018 },
];

// Deterministic RNG so every player sees the same skyline.
function rng(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const VERT = `
attribute vec2 aGrid;      // windows across / up this facade
attribute vec2 aWinSize;   // metres per window
attribute float aSeed;
varying vec2 vUv; varying vec2 vGrid; varying vec2 vWinSize; varying float vSeed;
varying vec3 vWorldPos; varying vec3 vNormalW;
void main(){
  vUv = uv; vGrid = aGrid; vWinSize = aWinSize; vSeed = aSeed;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = `
precision highp float;
uniform float uNight;      // 0 day .. 1 night
uniform float uTime;
uniform vec3 uTrim;        // faction neon tint for lit rooms' spill
varying vec2 vUv; varying vec2 vGrid; varying vec2 vWinSize; varying float vSeed;
varying vec3 vWorldPos; varying vec3 vNormalW;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  vec2 cell = floor(vUv * vGrid);
  vec2 f = fract(vUv * vGrid);
  float h1 = hash(cell + vSeed * 17.0);
  float h2 = hash(cell + vSeed * 31.0 + 7.0);
  float h3 = hash(cell + vSeed * 47.0 + 13.0);
  float h4 = hash(cell + vSeed * 61.0 + 29.0);

  // View ray in facade tangent space -> parallax per layer depth.
  vec3 N = normalize(vNormalW);
  vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(0.0001));
  vec3 B = cross(N, T);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec2 vt = vec2(dot(V, T), dot(V, B)) / max(dot(V, N), 0.22);
  // offset in window-cell units for a layer 'depth' metres behind glass
  // (inlined per layer below: f - vt * depth / vWinSize)

  // --- back wall (2.2m) with doorway / far window ---
  vec2 pBack = f - vt * (2.2 / vWinSize);
  vec3 wall = mix(vec3(0.42, 0.38, 0.34), vec3(0.55, 0.48, 0.42), h2);
  float door = step(abs(pBack.x - (0.25 + 0.5 * h3)), 0.14) * step(pBack.y, 0.72);
  wall = mix(wall, vec3(0.16, 0.13, 0.11), door * 0.85);
  float farWin = step(abs(pBack.x - (0.7 - 0.4 * h4)), 0.16) * step(abs(pBack.y - 0.62), 0.2);
  wall = mix(wall, vec3(0.65, 0.72, 0.8), farWin * (1.0 - uNight * 0.7));
  // outside the virtual room = side wall / floor / ceiling shading
  float outside = step(pBack.x, 0.0) + step(1.0, pBack.x) + step(pBack.y, 0.0) + step(1.0, pBack.y);
  wall = mix(wall, vec3(0.3, 0.27, 0.25), clamp(outside, 0.0, 1.0) * 0.7);

  // --- furniture masses (0.9m middle plane) ---
  vec2 pMid = f - vt * (0.9 / vWinSize);
  float sofa = step(pMid.y, 0.34) * step(abs(pMid.x - (0.3 + 0.4 * h1)), 0.3);
  float shelf = step(abs(pMid.x - (0.12 + 0.76 * h4)), 0.07) * step(pMid.y, 0.85);
  vec3 room = mix(wall, vec3(0.2, 0.16, 0.15), max(sofa, shelf) * 0.8);

  // --- lit or dark ---
  float lit = step(h1, 0.55);
  float flicker = 0.96 + 0.04 * sin(uTime * 13.0 + h2 * 40.0) * step(0.93, h3);
  vec3 lamp = mix(vec3(1.0, 0.69, 0.4), vec3(0.62, 0.77, 1.0), step(0.85, h2));
  vec3 litRoom = room * lamp * 2.1 * flicker + uTrim * 0.06;
  vec3 darkRoom = room * 0.32;
  vec3 col = mix(mix(darkRoom, room * 0.85, 1.0 - uNight), litRoom, lit * uNight + lit * 0.25 * (1.0 - uNight));

  // --- dressing at the glass (0.08m): venetian / curtains / bare ---
  vec2 pDress = f - vt * (0.08 / vWinSize);
  float dressKind = floor(h4 * 3.0);
  if (dressKind < 0.5) {           // venetian blinds, lowered partway
    float drop = 0.35 + 0.65 * h3;
    float slats = 0.82 + 0.18 * sin(pDress.y * 140.0);
    float blind = step(1.0 - drop, pDress.y);
    vec3 blindCol = vec3(0.9, 0.88, 0.82) * slats * mix(0.35, 1.0, lit * uNight);
    col = mix(col, blindCol, blind * 0.92);
  } else if (dressKind < 1.5) {    // curtains at both sides
    float side = smoothstep(0.16, 0.05, min(pDress.x, 1.0 - pDress.x));
    float folds = 0.8 + 0.2 * sin(pDress.x * 90.0);
    vec3 curtCol = mix(vec3(0.45, 0.3, 0.34), vec3(0.3, 0.36, 0.42), h2) * folds * mix(0.4, 0.9, lit * uNight);
    col = mix(col, curtCol, side * 0.95);
  }

  // --- glass: fresnel reflection of a fake pink/teal sky ---
  float fres = pow(1.0 - max(dot(V, N), 0.0), 3.0);
  vec3 refl = mix(vec3(0.1, 0.12, 0.16), mix(vec3(1.0, 0.45, 0.65), vec3(0.2, 0.8, 0.75), h3), 0.35);
  col = mix(col, refl, clamp(0.08 + fres * 0.75, 0.0, 0.85) * (1.0 - lit * uNight * 0.55));

  // --- frame + mullions (sash inside the opening) ---
  float frame = step(min(min(f.x, 1.0 - f.x) * vWinSize.x, min(f.y, 1.0 - f.y) * vWinSize.y), 0.055);
  float mullion = step(abs(f.x - 0.5) * vWinSize.x, 0.02) + step(abs(f.y - 0.55) * vWinSize.y, 0.02);
  col = mix(col, vec3(0.13, 0.13, 0.15), clamp(frame + mullion, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
}`;

export function installCityInteriorMapping({ THREE, scene, player } = {}) {
  if (!THREE || !scene) return { audit: () => ({ error: 'no scene' }) };
  const group = new THREE.Group(); group.name = 'city-interior-mapping';
  const cityGroups = [];
  let towerCount = 0, windowCount = 0;

  for (let ci = 0; ci < CITIES.length; ci++) {
    const city = CITIES[ci];
    const rand = rng(222 + ci * 977);
    const bodyPos = [], bodyCol = [], bodyNor = [], bodyIdx = [];
    const facPos = [], facNor = [], facUv = [], facGrid = [], facWin = [], facSeed = [], facIdx = [];
    const trim = new THREE.Color(city.color);
    const dark = new THREE.Color(city.dark);
    const wallC = new THREE.Color(0x3a3f4a).lerp(dark, 0.45);
    const podiumC = new THREE.Color(0x2c3038).lerp(dark, 0.4);
    const roofC = new THREE.Color(0x22252c);

    function pushBox(cx, cy, cz, w, h, d, rotY, color) {
      const base = bodyPos.length / 3;
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const corners = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
      const faces = [ // [indices, normal]
        [[0,1,2,3],[0,0,-1]], [[5,4,7,6],[0,0,1]], [[4,0,3,7],[-1,0,0]],
        [[1,5,6,2],[1,0,0]], [[3,2,6,7],[0,1,0]], [[4,5,1,0],[0,-1,0]],
      ];
      for (const [idx, n] of faces) {
        const vb = bodyPos.length / 3;
        for (const i of idx) {
          const [sx, sy, sz] = corners[i];
          const lx = sx * w / 2, lz = sz * d / 2;
          bodyPos.push(cx + lx * cos + lz * sin, cy + sy * h / 2, cz - lx * sin + lz * cos);
          bodyNor.push(n[0] * cos + n[2] * sin, n[1], -n[0] * sin + n[2] * cos);
          bodyCol.push(color.r, color.g, color.b);
        }
        bodyIdx.push(vb, vb + 1, vb + 2, vb, vb + 2, vb + 3);
      }
      return base;
    }

    function pushFacade(cx, cy, cz, w, h, rotY, seed) {
      // quad facing +Z locally, rotated by rotY, set into the tower face
      const cols = Math.max(2, Math.round(w / 1.9));
      const rows = Math.max(2, Math.round(h / 3.2));
      windowCount += cols * rows;
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const vb = facPos.length / 3;
      const pts = [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
      const uvs = [[0,0],[1,0],[1,1],[0,1]];
      for (let i = 0; i < 4; i++) {
        const [lx, ly] = pts[i];
        facPos.push(cx + lx * cos, cy + ly, cz - lx * sin);
        facNor.push(sin, 0, cos);
        facUv.push(uvs[i][0], uvs[i][1]);
        facGrid.push(cols, rows);
        facWin.push(w / cols, h / rows);
        facSeed.push(seed);
      }
      facIdx.push(vb, vb + 1, vb + 2, vb, vb + 2, vb + 3);
    }

    const towers = 7;
    for (let t = 0; t < towers; t++) {
      const ang = (t / towers) * Math.PI * 2 + rand() * 0.5;
      const radius = 38 + rand() * 26;
      const tx = city.x + Math.cos(ang) * radius;
      const tz = city.z + Math.sin(ang) * radius;
      const rotY = -ang + Math.PI / 2 + (rand() - 0.5) * 0.4; // face the pad
      const w = 11 + rand() * 7, d = 11 + rand() * 6;
      const stories = 6 + Math.floor(rand() * 9);             // 6..14 stories
      const towerH = stories * 3.2;
      const podiumH = 3.6;
      const baseY = city.y;
      towerCount++;

      // podium (shop story) + tower mass + service core + rooftop plant
      pushBox(tx, baseY + podiumH / 2, tz, w + 3, podiumH, d + 3, rotY, podiumC);
      pushBox(tx, baseY + podiumH + towerH / 2, tz, w, towerH, d, rotY, wallC);
      const coreOff = (w / 2 + 1.1);
      pushBox(tx + Math.cos(rotY) * coreOff, baseY + podiumH + towerH * 0.42, tz - Math.sin(rotY) * coreOff,
              2.2, towerH * 0.84, d * 0.55, rotY, podiumC);
      pushBox(tx, baseY + podiumH + towerH + 1.1, tz, w * 0.45, 2.2, d * 0.45, rotY, roofC);
      // signage band: faction neon strip at podium top (emissive look via bright vertex color)
      pushBox(tx, baseY + podiumH + 0.28, tz, w + 3.2, 0.5, d + 3.2, rotY, trim);

      // facades on all four tower faces, inset look via frame in shader
      const fy = baseY + podiumH + towerH / 2;
      const seed = ci * 100 + t * 7 + 1;
      const faces = [
        [0, d / 2 + 0.03, rotY], [0, -d / 2 - 0.03, rotY + Math.PI],
        [w / 2 + 0.03, 0, rotY + Math.PI / 2], [-w / 2 - 0.03, 0, rotY - Math.PI / 2],
      ];
      for (const [ox, oz, fr] of faces) {
        const fw = (Math.abs(ox) > 0 ? d : w) - 1.2;
        const cos = Math.cos(rotY), sin = Math.sin(rotY);
        pushFacade(tx + ox * cos + oz * sin, fy, tz - ox * sin + oz * cos, fw, towerH - 1.0, fr, seed + ox + oz);
      }
    }

    const bodyGeo = new THREE.BufferGeometry();
    bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
    bodyGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bodyNor, 3));
    bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(bodyCol, 3));
    bodyGeo.setIndex(bodyIdx);
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1 }));

    const facGeo = new THREE.BufferGeometry();
    facGeo.setAttribute('position', new THREE.Float32BufferAttribute(facPos, 3));
    facGeo.setAttribute('normal', new THREE.Float32BufferAttribute(facNor, 3));
    facGeo.setAttribute('uv', new THREE.Float32BufferAttribute(facUv, 2));
    facGeo.setAttribute('aGrid', new THREE.Float32BufferAttribute(facGrid, 2));
    facGeo.setAttribute('aWinSize', new THREE.Float32BufferAttribute(facWin, 2));
    facGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(facSeed, 1));
    facGeo.setIndex(facIdx);
    const facMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uNight: { value: 0.85 },
        uTime: { value: 0 },
        uTrim: { value: new THREE.Color(city.color) },
      },
    });
    const facades = new THREE.Mesh(facGeo, facMat);

    const cg = new THREE.Group();
    cg.name = 'void-city-towers-' + city.id;
    cg.add(body); cg.add(facades);
    cg.visible = false;
    group.add(cg);
    cityGroups.push({ city, group: cg, mat: facMat });
  }
  scene.add(group);

  const started = Date.now();
  function cull() {
    const p = player && player.position;
    for (const { city, group: cg, mat } of cityGroups) {
      mat.uniforms.uTime.value = (Date.now() - started) / 1000;
      if (!p) { cg.visible = true; continue; }
      const dx = p.x - city.x, dz = p.z - city.z;
      cg.visible = (dx * dx + dz * dz) < 340 * 340;
    }
  }
  cull();
  const timer = setInterval(cull, 500);

  const api = {
    group,
    cities: CITIES,
    setNight(v) { for (const { mat } of cityGroups) mat.uniforms.uNight.value = Math.max(0, Math.min(1, v)); },
    audit() {
      return {
        towers: towerCount, windows: windowCount,
        drawCalls: cityGroups.length * 2,
        visibleCities: cityGroups.filter(c => c.group.visible).map(c => c.city.id),
        note: 'interior-mapping pattern in WebGL GLSL; wolffe pack is WebGPU/TSL-only, pattern studied, no code copied',
      };
    },
    dispose() { clearInterval(timer); scene.remove(group); },
  };
  return api;
}
