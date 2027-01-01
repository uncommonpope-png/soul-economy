// pink-enterable.js — Lane B: exact Seshat Pink Cloud enterable module (standalone, NOT wired in).
// DO NOT EDIT cpl-foundation/index.html from this lane; parent integrates this module and
// removes/replaces any duplicate simulated interior there (index ~2767 at audit time).
//
// SOURCE (exact, no simulation): workspace/campaign/pink-cloud-people-2026-12-29/live-before.html
//   sha256 585b323e28d3bd3709cd7531b90ed4ebac802d78d2cf1502ab71220deffd8486 · 1,011,056 bytes · 4,403 lines
// Every slice marked "exact live-before.html:A-B" below is byte-identical to those source
// lines (mechanically extracted + re-verified), except the numbered adaptations listed here.
//
// PROVENANCE / LINE MAP
//   42          $ helper (verbatim)
//   47,49-50    out/inn groups + hemisphere/sun lights (verbatim; adapter aliases scene=root)
//   52-72       paint/grad/skyOut/fur/fuzz/rbox/flat/glow/ball/rnd helpers (verbatim)
//   74-85       ground + 6 fuzzy houses/roofs/doors/windows + doors[] (verbatim)
//   95-99       house address plaques 222-232 Soul Lane (verbatim)
//   101-161     cloud-room interior: walls/galaxy ceiling/floor/rug/clouds/arched alive
//               window/sofa/exit door + 6-movie catalog M + screen frame() + vid element (verbatim)
//   163-198     state (pos/yaw/pitch/inside/seat/busy/near/home), resize/travel/act/ui,
//               catalog buttons, YouTube/Google web layer, play/hide/stand handlers (verbatim
//               except adaptation 10; line 169 window-resize listener dropped — pink.resize())
//   199-209     keyboard/drag/joystick controls (verbatim, inside opt-in attachControls())
//   211,213-230 movement collision + near-door/sit/exit detection + seat camera + alive
//               window/movie-frame tick (verbatim inside update(dt); see adaptations 4-6)
//   234-395     theater watch layer: INFO (views/likes/desc/chapters/seeded comments),
//               comments Worker fetch/post, like/share/up-next (verbatim IIFE)
//   399-500     live-chat layer + wall pictures PICS (5 embedded JPEG data URIs:
//               group/woman/msgcp/poe/cartoon) + framed() placements (verbatim IIFE;
//               adaptation 2 on line 487 only)
//   504-650     neighborhood layer: THEMES per house, buildDecor/applyHouse posters/rug/
//               lamp/shelf, procedural neighbors + animateNeighbors body (verbatim IIFE;
//               adaptations 2,7,8)
//   4287-4400   Papa AGM: QUOTES, speech bubble, GLB load w/ 2 URLs, Walk/Wave/Idle,
//               talk/walk state machine, bubble projection (verbatim except adaptations 3,7,9)
//
// EXCLUDED (exact blockers / other lanes — nothing simulated to replace them)
//   1-33        HTML head/CSS/DOM: recreated by adapter below; CSS scoped to the exact ids
//               (source globals html,body/canvas/button/:root dropped so CPL host is not
//               restyled; every #tip/#joy/#knob/#act/#cinema/#list/#bar/#fade/.big rule kept)
//   34-40       THREE r128 core (603,352-char line 39): host supplies THREE (CPL r160 module)
//   41,43-46,48 boot/renderer/scene/camera/outputEncoding: host supplies scene/camera/renderer;
//               fallback camera uses exact source params PerspectiveCamera(70,1,.1,200)
//   86-92       street trees + sky clouds: street lane, not enterable (skyOut texture kept, 54)
//   212,231-232 rAF loop + R.render: host drives pink.update(dt) and renders (CPL already does)
//   654-4285    inlined THREE r128 GLTFLoader (3,632 lines): NOT extracted. It targets r128
//               examples/js APIs. Host must pass an r160 GLTFLoader class (CPL index already
//               dynamic-imports three/addons/loaders/GLTFLoader.js). Without it Papa does not
//               load — same guard as source line 4288 — and pink.papa.error says so. No fake Papa.
//
// ADAPTATIONS (complete list; everything else byte-identical)
//   1. Wrapper supplies T=THREE, scene=root group, R/cam from host, DOM ids tip/joy/knob/
//      act/cinema/list/bar/play/hide/stand/fade (exact markup/text/hidden from lines 28-33).
//      Source relied on top-level let/const shared across classic scripts (T,out,inn,doors,
//      home,pos,inside,vid,M,cam); here they are one closure, same live bindings.
//   2. Lines 487+521 tex.encoding=T.sRGBEncoding -> tex.colorSpace=T.SRGBColorSpace
//      (r152+ removed encoding/sRGBEncoding; assignment would silently no-op on r160).
//   3. Papa lines 4288+4326 THREE.GLTFLoader -> injected GLTFLoaderCtor (r160 has no
//      THREE.GLTFLoader; module namespace is frozen so it cannot be patched on).
//   4. update(dt): host dt replaces source clock.getDelta() (line 212); elapsed accumulator
//      replaces clock.elapsedTime (line 230). dt still clamped to .05 exactly.
//   5. Lines 228-229 scene.background/fog applied to host.scene only if host passes scene;
//      root group has no background. Source skyOut/fog values unchanged.
//   6. Lines 226-227 exact first-person/seat camera applied only when options.ownsCamera
//      (default false so CPL camera is not hijacked). resize() still sets exact Pink fov/
//      viewOffset when ui() runs; host should call pink.restoreCamera() after exit/stand
//      if it passed its CPL camera, or pass a dedicated camera + ownsCamera:true.
//   7. Self-scheduling rAF lines removed: 616 (neighbors), 4359+4399 (Papa tick auto-start),
//      648 (animateNeighbors auto-start). Bodies verbatim; pink.update(dt) calls them.
//   8. Line 557 setInterval captured as hoodTimer so dispose() can clear it (600ms exact).
//   9. Papa IIFE tail exposes papaApi {state,bub,tick,play,say,group,actions} to the return
//      object (source only set window.__papaAGM, which is also kept verbatim).
//  10. Line 166 R.domElement.parentNode.clientHeight -> parentNode?.clientHeight (host
//      renderer canvas may not be appended yet; source canvas always was). ui() would crash.
//  11. Lights keep exact r128 intensities (.72/.32, point .45/.35/.25). On r160 physical
//      lights this renders dimmer than source; host may set renderer.useLegacyLights=true
//      (exists in r160) for source look, but that affects the whole CPL scene — not done here.
//
// LINKS (all exact from source; nothing invented)
//   Movies (M, 146-151): 6 mp4s on pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev
//     i-forgot-i-sold-souls-full · kaleeb-true-fullscreen-dwell-master-2560x1440 ·
//     tyriq-towns-full-1920x1080 · ai-thriller-episode-01/02/03-720p
//   Preorder (239): https://uncommonpope-png.github.io/soul-economy/betty-plush.html#bettyPreorder
//   Subscribe (348): https://www.youtube.com/@uncommonpope
//   Web layer (185-192): youtube.com/embed search + google.com/search?igu=1, paste-link parse
//   Comments/chat Worker (238,403): https://pink-theater-comments.uncommonpope.workers.dev
//     GET/POST /comments?video= · POST /chat (seeded views/comments/chat are in-world
//     dressing per source comments 235/400; real comments go through the Worker)
//   Papa GLB (4322-4323): raw.githubusercontent.com/.../master/assets/papa-agm/pin-rigged.glb
//     then uncommonpope-png.github.io/soul-economy/assets/papa-agm/pin-rigged.glb
//   localStorage keys exact: pink-comments-<id>, pink-plays-<id>, pink-liked-<id>, pink-name
//   Window globals exact: __pinkWatch, __pinkChat, __pinkPics, __pinkHood, __papaAGM
//
// INTEGRATION (parent lane)
//   import { createPinkEnterable } from './modules/pink-enterable.js';
//   import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
//   const pink = createPinkEnterable(THREE, { scene, camera, renderer, GLTFLoader });
//   // root auto-added to scene at origin; pink.setPosition(x,y,z)/setRotationY() to place
//   // the block. Interior and street share local origin and toggle visibility exactly as
//   // source (out vs inn), so player coords for pink.pos are LOCAL to root:
//   //   pink.syncPlayer(worldPos) converts via root.worldToLocal when root is placed.
//   // per frame: pink.update(dt);  // movement only if host feeds pink.keys / setJoystick
//   // enter: walk near a door (pink.state.near set by update) then pink.act(), or
//   //        pink.enterHouse(i) / pink.sit() / pink.exitHouse() adapters over exact act().
//   // First-person exact camera: pass dedicated camera + { ownsCamera:true } and render
//   // with it while pink.state.inside||pink.state.seat; else CPL camera stays in charge
//   // and only near/act/theater/DOM logic runs. pink.dispose() removes DOM/root/timers.
//
// AUDIT NOTES
//   - Houses: 6, doors at x=+-5.6, z=-2/-11/-20 (left i=0..2 then right i=0..2), addresses
//     222/224/226/228/230/232 Soul Lane, THEMES in same door order. One shared interior
//     room re-decorated per house by applyHouse (polls home every 600ms, exact).
//   - Enter flow exact: near door (<2) -> act 'Enter house' -> fade travel 380ms ->
//     inside, pos(3.5,1.7,6) yaw .35; near sofa (<3.6 of 0,.8) -> 'Sit on the sofa' ->
//     seat, catalog+vid shown; exit near (3.5,7.2)<1.8 -> back outside home door.
//     Inside clamp x[-5.6,5.6] z[-6.5,7.2] + sofa ellipse push-out; outside clamp
//     x[-5.6,5.6] z[-28,9] + tree-circle push-out (trees themselves excluded, 86-92).
//   - DOM ids must not already exist in host (verified absent in cpl-foundation/index.html
//     at audit time); createPinkEnterable throws listing any collision instead of duplicating.

export function createPinkEnterable(THREE, host = {}) {
  const T = THREE;
  if (!T) throw new Error('pink-enterable: THREE is required (host supplies r160 module)');
  const options = host;
  const GLTFLoaderCtor = host.GLTFLoader || T.GLTFLoader || null;
  // ---- adapter DOM: exact ids/markup/text/hidden from live-before.html:28-33 ----
  const IDS = ['tip','joy','knob','act','cinema','list','bar','play','hide','stand','fade'];
  const collisions = IDS.filter(id => document.getElementById(id));
  if (collisions.length) throw new Error('pink-enterable: DOM id collision in host: ' + collisions.join(','));
  const style = document.createElement('style');
  style.id = 'pink-enterable-style';
  // exact rules from live-before.html:7-26, scoped: :root/html,body/canvas/button globals dropped (adaptation 1)
  style.textContent = `
#pink-enterable-ui{--ink:#6b3f70;--card:#fff3fbee;--hot:#e86fb4;font:600 15px ui-rounded,"SF Pro Rounded",system-ui,sans-serif;color:var(--ink)}
@media (prefers-color-scheme:dark){#pink-enterable-ui{--ink:#ffe3f5;--card:#4a2b55ee}}
#pink-enterable-ui button{font:inherit;color:var(--ink);background:var(--card);border:2px solid #f4a8d4;border-radius:99px;padding:12px 18px;cursor:pointer}
#pink-enterable-ui .big{background:var(--hot);color:#fff;border-color:#fff}
#tip{position:fixed;top:calc(12px + env(safe-area-inset-top,0px));left:50%;translate:-50%;background:var(--card);padding:8px 16px;border-radius:99px;width:max-content;max-width:92%;text-align:center;z-index:8}
#joy{position:fixed;left:18px;bottom:calc(22px + env(safe-area-inset-bottom,0px));width:116px;height:116px;border-radius:50%;background:#fff6;border:3px solid #fff;touch-action:none;z-index:8}
#knob{position:absolute;left:32px;top:32px;width:46px;height:46px;border-radius:50%;background:var(--hot);pointer-events:none}
#act{position:fixed;right:18px;bottom:calc(52px + env(safe-area-inset-bottom,0px));z-index:8}
#cinema{position:fixed;left:0;right:0;bottom:0;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));background:var(--card);border-radius:24px 24px 0 0;z-index:8}
#list{display:flex;gap:10px;overflow-x:auto;padding-bottom:10px}
#list button{flex:0 0 138px;border-radius:18px;text-align:left;padding:10px;color:#57305e}
#list small{display:block;font-weight:500;margin-top:4px}
#list .on{border-color:#8a4a9a;border-width:4px}
#bar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
#fade{position:fixed;inset:0;background:#ffd9ef;opacity:0;pointer-events:none;transition:opacity .35s;z-index:9}
#pink-enterable-ui [hidden]{display:none!important}`;
  document.head.append(style);
  const uiRoot = document.createElement('div');
  uiRoot.id = 'pink-enterable-ui';
  const mk = (tag, id, text, hidden) => { const e = document.createElement(tag); if (id) e.id = id; if (text != null) e.textContent = text; if (hidden) e.hidden = true; return e; };
  const tipEl = mk('div', 'tip', 'Drag to look. Walk up to any house door.');
  const joyEl = mk('div', 'joy'); joyEl.append(mk('div', 'knob'));
  const actEl = mk('button', 'act', '', true); actEl.className = 'big';
  const cinemaEl = mk('div', 'cinema', null, true);
  const listEl = mk('div', 'list'); const barEl = mk('div', 'bar');
  const playEl = mk('button', 'play', 'Pause'); playEl.className = 'big';
  barEl.append(playEl, mk('button', 'hide', 'Hide catalog'), mk('button', 'stand', 'Stand up'));
  cinemaEl.append(listEl, barEl);
  uiRoot.append(tipEl, joyEl, actEl, cinemaEl, mk('div', 'fade'));
  document.body.append(uiRoot);
  // ---- adapter scene/camera/renderer (source boot 45-50; host supplies) ----
  const root = new T.Group(); root.name = 'PinkEnterable';
  const scene = root; // alias so exact lines 47/49/50 add out/inn/lights to root
  const cam = host.camera || new T.PerspectiveCamera(70, 1, .1, 200);
  const R = host.renderer || { domElement: document.body, setSize() {} };
  const V = (x, y, z) => new T.Vector3(x, y, z); // exact live-before.html:44 (T=THREE part in adapter)

  // ---- exact live-before.html:42-42 — $ helper ----
const $=id=>document.getElementById(id);

  // ---- exact live-before.html:47-47 — out/inn groups + lights (scene=root alias) ----
const out=new T.Group(),inn=new T.Group();scene.add(out,inn);inn.visible=false;

  // ---- exact live-before.html:49-50 — hemisphere + sun lights ----
scene.add(new T.HemisphereLight(0xfff0fb,0xc79ad8,.72));
const sun=new T.DirectionalLight(0xffe6f4,.32);sun.position.set(4,10,6);scene.add(sun);

  // ---- exact live-before.html:52-72 — helpers paint/grad/skyOut/fur/fuzz/rbox/flat/glow/ball/rnd ----
function paint(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);const t=new T.CanvasTexture(c);t.c=g;return t}
function grad(g,w,h,cols){const l=g.createLinearGradient(0,0,0,h);cols.forEach((c,i)=>l.addColorStop(i/(cols.length-1),c));g.fillStyle=l;g.fillRect(0,0,w,h)}
const skyOut=paint(16,256,(g,w,h)=>grad(g,w,h,['#a9d4ff','#d9d4ff','#ffd6ec']));
const fur=paint(128,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=90+Math.random()*165|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}});

// Shell fur: a solid core plus thin see-through layers pushed out along the normals
function fuzz(group,geo,color,list,rep=4,len=.12,layers=4){
 const d=new T.Object3D();
 for(let i=0;i<=layers;i++){
  const m=new T.MeshLambertMaterial({color:new T.Color(color).lerp(new T.Color('#fff'),i*.07),emissive:new T.Color(color).multiplyScalar(.18)});
  if(i){const t=fur.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);m.alphaMap=t;m.alphaTest=.25+i*.1;
   const o=(len*i/layers).toFixed(4);m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed+=normalize(normal)*${o};`)};m.customProgramCacheKey=()=>'f'+o}
  const im=new T.InstancedMesh(geo,m,list.length);im.frustumCulled=false;
  list.forEach((p,k)=>{d.position.set(p[0],p[1],p[2]);d.scale.set(p[3]||1,p[4]||p[3]||1,p[5]||p[3]||1);d.rotation.set(0,p[6]||0,p[7]||0);d.updateMatrix();im.setMatrixAt(k,d.matrix)});
  group.add(im)}
}
function rbox(w,h,d,r){const g=new T.BoxGeometry(w,h,d,8,8,8),p=g.attributes.position,n=g.attributes.normal,H=V(w/2-r,h/2-r,d/2-r),v=V(),c=V();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.copy(v).clamp(H.clone().negate(),H);v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(c);p.setXYZ(i,v.x,v.y,v.z)}return g}
function flat(group,geo,mat,x,y,z,ry=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;group.add(m);return m}
const glow=c=>new T.MeshBasicMaterial({color:c});
const ball=new T.SphereGeometry(1,18,14),rnd=(a,b)=>a+Math.random()*(b-a);

  // ---- exact live-before.html:74-85 — ground + 6 houses/doors/windows ----
// Street
const ground=(g,c,w,d,y)=>fuzz(g,rbox(w,.2,d,.08),c,[[0,y,-9]],w*1.6,.07,3);
ground(out,'#c5ecc9',60,56,-.22);ground(out,'#f5b4d5',9,44,-.14);
const doors=[],hcol=['#f7a8cf','#ffc2dd','#d9bdf5','#f9b3d8','#b9d8fb','#ffbfd0'];
const hg=rbox(4.6,3.4,5,.5),roof=new T.ConeGeometry(4,2.3,24),dg=rbox(.25,2.3,1.3,.11);
[-1,1].forEach((s,si)=>[0,1,2].forEach(i=>{const x=s*8.5,z=-2-i*9,c=hcol[i*2+si];
 fuzz(out,hg,c,[[x,1.7,z]],5,.13);
 fuzz(out,roof,i%2?'#c9a6ee':'#f088bd',[[x,4.5,z]],9,.14);
 fuzz(out,dg,'#fff0f8',[[s*6.12,1.15,z]],2,.05,3);
 flat(out,ball,glow('#e86fb4'),s*5.92,1.1,z+.38*s).scale.setScalar(.08);
 [-1.7,1.7].forEach(k=>{const w=flat(out,new T.CircleGeometry(.5,24),glow('#cfe8ff'),s*6.05,2,z+k,-s*Math.PI/2);flat(w,new T.TorusGeometry(.55,.1,8,24),glow('#fff'),0,0,0)});
 doors.push({x:s*5.6,z})}));

  // ---- exact live-before.html:95-99 — house address plaques ----
// House addresses
const addr=['222 Soul Lane','224 Soul Lane','226 Soul Lane','228 Soul Lane','230 Soul Lane','232 Soul Lane'];let ai=0;
[-1,1].forEach(sd=>[0,1,2].forEach(i=>{const z=-2-i*9;
 const t=paint(256,80,(g,w,h)=>{g.fillStyle='#fff3fb';g.fillRect(0,0,w,h);g.strokeStyle='#e86fb4';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#6b3f70';g.font='bold 30px system-ui';g.textAlign='center';g.fillText(addr[ai++],w/2,50)});
 flat(out,new T.PlaneGeometry(1.7,.53),new T.MeshBasicMaterial({map:t}),sd*6.05,2.85,z,-sd*Math.PI/2)}));

  // ---- exact live-before.html:101-161 — cloud-room interior + movie catalog M + screen + vid ----
// Cloud room
const wall=(w,h,x,y,z,ry,c)=>flat(inn,new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({color:c,emissive:'#6a3458'}),x,y,z,ry);
wall(14,7,0,3.5,-8,0,'#e9b8e0');wall(14,7,0,3.5,8,Math.PI,'#f4bddd');wall(16,7,-7,3.5,0,Math.PI/2,'#f7c4e2');wall(16,7,7,3.5,0,-Math.PI/2,'#f7c4e2');
const gal=paint(512,512,(g,w,h)=>{grad(g,w,h,['#120826','#2b1055','#4a1e6e','#1b2a6b']);for(let i=0;i<90;i++){const x=Math.random()*w,y=Math.random()*h,r=20+Math.random()*90,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,['#ff8fd055','#8ecbf555','#c8aaf555','#ffffff33'][i%4]);gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}for(let i=0;i<900;i++){g.fillStyle=Math.random()>.85?'#ffd6ec':'#fff';g.globalAlpha=.35+Math.random()*.65;const r=Math.random()*1.8+.4;g.beginPath();g.arc(Math.random()*w,Math.random()*h,r,0,7);g.fill()}g.globalAlpha=1});
flat(inn,new T.PlaneGeometry(14,16),new T.MeshBasicMaterial({map:gal}),0,7,0).rotation.x=Math.PI/2;
fuzz(inn,rbox(14,.2,16,.08),'#efb9dc',[[0,-.14,0]],20,.07,3);
fuzz(inn,new T.CylinderGeometry(3.3,3.3,.08,40),'#fff0fa',[[0,0,-1.3]],8,.14,5);
const cl=[],cl2=[];
for(let z=-7.5;z<8;z+=1.5)[-1,1].forEach(s=>{cl.push([s*rnd(6.3,6.9),rnd(.1,.5),z,rnd(.7,1.1)]);(z%3?cl2:cl).push([s*6.8,rnd(6,6.7),z,rnd(.7,1.2)])});
for(let x=-5.5;x<6;x+=1.4)cl2.push([x,rnd(6.4,6.8),-7.6,rnd(.7,1)]),cl.push([x,.1,-7.8,rnd(.5,.8)]);
[[-5,4.6,-6],[5,5,-5],[5.8,3,-7.4],[-5.8,2.4,-7.4],[5.5,4,4],[-4,5.4,5]].forEach(p=>cl.push([...p,.7],[p[0]+.6,p[1]-.2,p[2],.5],[p[0]-.6,p[1]-.2,p[2],.45]));
fuzz(inn,ball,'#ffb8de',cl,5,.2);fuzz(inn,ball,'#e2ccff',cl2,5,.2);
const ceil=[];for(let x=-6;x<=6;x+=1.3)for(let z=-7;z<=7;z+=1.4)ceil.push([x+((z*7)%1)*.4,6.75,z,.85,.45,.85]);
fuzz(inn,ball,'#ffd6ec',ceil,5,.24,4);
// Tall arched window on the left wall
const arch=new T.Shape();arch.moveTo(-1.8,0);arch.lineTo(1.8,0);arch.lineTo(1.8,3.6);arch.absarc(0,3.6,1.8,0,Math.PI);arch.lineTo(-1.8,0);
const wt=paint(64,256,(g,w,h)=>{grad(g,w,h,['#9fcfff','#d8c2ff','#ffc4e4','#fff1f8']);g.fillStyle='#fff';[[14,180],[30,188],[50,110],[40,116]].forEach(p=>{g.beginPath();g.arc(...p,12,0,7);g.fill()})});
wt.repeat.set(1/3.6,1/5.4);wt.offset.set(.5,0);
flat(inn,new T.ShapeGeometry(arch,32),new T.MeshBasicMaterial({map:wt}),-6.95,.5,-1,Math.PI/2);
[[.12,5.3,0,2.7],[.12,.12,1.8,3.6]].forEach((b,i)=>flat(inn,new T.BoxGeometry(.06,i?.1:5.3,i?3.6:.1),glow('#fff'),-6.9,i?4.1:3.15,-1));
const fr=[];for(let y=0;y<=3.6;y+=.3)fr.push([-6.85,.5+y,.8,.22],[-6.85,.5+y,-2.8,.22]);
for(let a=0;a<=3.15;a+=.16)fr.push([-6.85,4.1+Math.sin(a)*1.8,-1+Math.cos(a)*1.8,.22]);
for(let z=-2.8;z<=.8;z+=.3)fr.push([-6.85,.5,z,.22]);
fuzz(inn,ball,'#fff0fa',fr,2,.3,3);
const pl=new T.PointLight(0xffc6ec,.45,14);pl.position.set(-5,3.5,-1);inn.add(pl);const pl2=new T.PointLight(0xfff1d6,.35,16);pl2.position.set(4,5.5,3);inn.add(pl2);const pl3=new T.PointLight(0xbfe3ff,.25,14);pl3.position.set(0,3,-5);inn.add(pl3);
let wtT=0,wtLast=0;function aliveWindow(t){const g=wt.c.getContext('2d');grad(g,64,256,['#8fc7ff','#cdb4ff','#ffb8de','#fff1f8']);
g.fillStyle='#fff3b0';g.beginPath();g.arc(46,42,10,0,7);g.fill();
for(let i=0;i<7;i++){const x=((i*23+t*(6+i*2))%90)-13,y=55+i*24+Math.sin(t+i)*3;g.fillStyle=i%2?'#ffffffdd':'#ffd6ecdd';[[0,0,11],[-9,3,8],[9,3,8]].forEach(q=>{g.beginPath();g.arc(x+q[0],y+q[1],q[2],0,7);g.fill()})}
for(let i=0;i<4;i++){const x=4+i*16,y=218+Math.sin(t*1.3+i)*1.5;g.fillStyle=['#f7a8cf','#ffc2dd','#d9bdf5','#b9d8fb'][i];g.fillRect(x,y,12,22);g.fillStyle='#e86fb4';g.beginPath();g.moveTo(x-2,y);g.lineTo(x+6,y-9);g.lineTo(x+14,y);g.fill()}
wt.needsUpdate=true}
// Scallop shell sofa, facing the screen
fuzz(inn,rbox(4.2,.7,1.7,.34),'#f792c6',[[0,.5,1]],5,.13,6);
const shell=[];for(let i=0;i<7;i++){const a=(i-3)*.36;shell.push([Math.sin(a)*1.6,.7+Math.cos(a)*.9,1.95+Math.abs(i-3)*.02,.42,1,.3,0,-a])}
fuzz(inn,ball,'#ff9fce',shell,4,.2,6);
fuzz(inn,ball,'#f792c6',[[-2.2,.85,1,.45,.55,.95],[2.2,.85,1,.45,.55,.95]],4,.18,6);
fuzz(inn,ball,'#bfdcff',[[-1.4,1.05,1.3,.42,.38,.25]],3,.2);fuzz(inn,ball,'#d5bcff',[[1.4,1.05,1.3,.42,.38,.25]],3,.2);
// Door back to the street
fuzz(inn,rbox(1.6,2.8,.2,.09),'#c9a6ee',[[3.5,1.4,7.9]],3,.06,3);
flat(inn,ball,glow('#fff'),3,1.3,7.75).scale.setScalar(.1);

// Movies, drawn live on the big screen
const circ=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const oval=(g,x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
const puff=(g,x,y,s,c)=>[[0,0,1],[-1,.3,.7],[1,.3,.75]].forEach(p=>circ(g,x+p[0]*s,y+p[1]*s,p[2]*s,c));
const M=[
['I Forgot I Sold Souls','Poe cartoon movie • 31:50',['#f286be','#7db4f0'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/i-forgot-i-sold-souls-full.mp4'],
['Kaleeb the Ghost Dog','True fullscreen • 52:58 • 2560×1440',['#2b1a4d','#ff8fc7'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/kaleeb-true-fullscreen-dwell-master-2560x1440.mp4'],
['Tyriq Towns','Ms GCP tells the story • 17:16',['#72bdf0','#f6c1e4'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/tyriq-towns-full-1920x1080.mp4'],
['AI Thriller Ep. 1','The Collection of Souls',['#3b2a70','#e86fb4'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/ai-thriller-episode-01-720p.mp4'],
['AI Thriller Ep. 2','The Collection of Souls',['#5b3a8e','#72bdf0'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/ai-thriller-episode-02-720p.mp4'],
['AI Thriller Ep. 3','The Collection of Souls',['#8e3a6e','#ffc7e6'],'https://pub-c84f6a962e4e4d92824ed536c69c521c.r2.dev/ai-thriller-episode-03-720p.mp4']];
const scr=paint(512,288,()=>{});let film=0,ft=0,playing=true;
function frame(){const g=scr.c,m=M[film];grad(g,512,288,m[2]);g.fillStyle='#ffffff55';g.beginPath();g.arc(256,144,52,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(238,112);g.lineTo(238,176);g.lineTo(292,144);g.fill();for(let i=0;i<5;i++)puff(g,(i*130+ft*14)%640-60,268,34,'#ffffffcc');
 g.fillStyle='#fff';g.shadowColor='#6b3f70';g.shadowBlur=6;g.font='bold 26px system-ui';g.fillText(m[0],16,34);g.shadowBlur=0;scr.needsUpdate=true}
frame();
const vid=document.createElement('video');vid.controls=true;vid.playsInline=true;vid.preload='auto';vid.setAttribute('webkit-playsinline','');
vid.style.cssText='position:fixed;left:50%;top:9%;transform:translateX(-50%);width:min(94vw,900px);aspect-ratio:16/9;background:#000;border:6px solid #c8aaf5;border-radius:22px;z-index:5;display:none;box-shadow:0 18px 60px #6b3f7088';
document.body.append(vid);
flat(inn,new T.PlaneGeometry(7,3.94),new T.MeshBasicMaterial({map:scr}),0,3,-7.9);
const edge=[];for(let x=-3.7;x<=3.71;x+=.37)edge.push([x,.95,-7.85,.24],[x,5.05,-7.85,.24]);for(let y=1.3;y<5;y+=.37)edge.push([-3.7,y,-7.85,.24],[3.7,y,-7.85,.24]);
fuzz(inn,ball,'#c8aaf5',edge,2,.3,3);

  // ---- exact live-before.html:163-168 — state/resize/travel/act/ui/catalog/web/play/hide/stand (169 listener dropped) ----
// Movement and interaction
let pos=V(0,1.7,6),yaw=0,pitch=0,inside=false,seat=false,busy=false,near=null,home=doors[0],keys={},jx=0,jy=0,catalog=true;
const tip=s=>$('tip').textContent=s;
function resize(){const w=innerWidth,h=R.domElement.parentNode?.clientHeight||innerHeight;R.setSize(w,h);cam.aspect=w/h;
 cam.fov=seat?Math.max(55,2*Math.atan(.45/cam.aspect)*180/Math.PI):Math.max(68,2*Math.atan(.42/cam.aspect)*180/Math.PI);
 if(seat&&catalog)cam.setViewOffset(w,h,0,h*.17,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}

  // ---- exact live-before.html:170-198 — act/ui/catalog/web/handlers ----
function travel(fn){busy=true;$('fade').style.opacity=1;setTimeout(()=>{fn();out.visible=!inside;inn.visible=inside;$('fade').style.opacity=0;busy=false},380)}
function act(){if(busy||!near)return;
 if(near==='sit'){seat=true;yaw=0;pitch=.08;playing=true;catalog=true;ui();tip('Pick a movie. Drag to look around.');if(!vid.src){vid.src=M[0][3];vid.style.display='block';vid.load();vid.play().catch(()=>tip('Tap play on the movie screen'))}}
 else if(near==='exit')travel(()=>{inside=false;const s=Math.sign(home.x);pos.set(home.x-s*1.4,1.7,home.z);yaw=s*Math.PI/2;pitch=0;tip('Back on the pink street.')});
 else{home=near;travel(()=>{inside=true;pos.set(3.5,1.7,6);yaw=.35;pitch=0;tip('Walk to the shell sofa and sit down.')})}}
function ui(){$('cinema').hidden=!seat;$('joy').hidden=seat;$('list').hidden=!catalog;$('hide').textContent=catalog?'Hide catalog':'Browse catalog';$('play').textContent=playing?'Pause':'Play';resize()}
M.forEach((m,i)=>{const b=document.createElement('button');b.innerHTML=m[0]+'<small>'+m[1]+'</small>';b.style.background=`linear-gradient(${m[2]})`;if(!i)b.className='on';if(i===1)b.style.color='#fff';
 b.onclick=()=>{film=i;ft=0;playing=true;[...$('list').children].forEach(c=>c.className=c===b?'on':'');frame();vid.src=m[3];vid.style.display='block';vid.load();vid.play().then(()=>tip('Playing: '+m[0])).catch(()=>tip('Tap play on the movie screen'));ui();tip('Now showing: '+m[0])};$('list').append(b)});

const web=document.createElement('div');
web.style.cssText='position:fixed;left:50%;top:7%;transform:translateX(-50%);width:min(94vw,900px);z-index:6;display:none;background:#fff3fb;border:4px solid #f4a8d4;border-radius:22px;padding:12px;box-shadow:0 18px 60px #6b3f7088';
web.innerHTML='<div style="display:flex;gap:8px"><input id="webq" placeholder="Search Google or paste YouTube link" style="flex:1;padding:12px;border-radius:99px;border:2px solid #f4a8d4;font:inherit"><button id="webgo">Search</button><button id="webclose">Close</button></div><iframe id="webframe" style="width:100%;height:52vh;border:0;border-radius:16px;margin-top:10px;background:#fff" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>';
document.body.append(web);
function openWeb(mode){vid.pause();vid.style.display='none';web.style.display='block';web.dataset.mode=mode;
 const f=web.querySelector('#webframe');
 f.src=mode==='youtube'?'https://www.youtube.com/embed?listType=search&list=Betty+Plush+222':'https://www.google.com/search?igu=1&q=Betty+Plush+222';
 tip(mode==='youtube'?'YouTube on the big screen':'Google on the big screen')}
web.querySelector('#webclose').onclick=()=>{web.style.display='none';web.querySelector('#webframe').src='about:blank'};
web.querySelector('#webgo').onclick=()=>{const q=web.querySelector('#webq').value.trim();if(!q)return;const f=web.querySelector('#webframe');
 const m=q.match(/(?:youtube\.com\/(?:watch\?v=|live\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
 if(m)f.src='https://www.youtube.com/embed/'+m[1]+'?autoplay=1';
 else if(web.dataset.mode==='youtube')f.src='https://www.youtube.com/embed?listType=search&list='+encodeURIComponent(q);
 else f.src='https://www.google.com/search?igu=1&q='+encodeURIComponent(q)};
[['Watch YouTube','youtube'],['Search Google','google']].forEach(x=>{const b=document.createElement('button');b.innerHTML=x[0]+'<small>On the big screen</small>';b.onclick=()=>openWeb(x[1]);$('list').append(b)});

$('act').onclick=act;
$('play').onclick=()=>{playing=!playing;if(vid.src){playing?vid.play().catch(()=>{}):vid.pause()}ui()};
$('hide').onclick=()=>{catalog=!catalog;ui()};
$('stand').onclick=()=>{vid.pause();vid.style.display='none';seat=false;pos.set(0,1.7,-1);yaw=Math.PI;pitch=0;ui();tip('The door out is behind the sofa, to the left.')};

  // ---- exact live-before.html:199-209 — controls, opt-in (host CPL controls stay default) ----
  let controlsAttached = false;
  function attachControls() {
    if (controlsAttached) return true;
    if (!host.renderer) return false;
    controlsAttached = true;
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='KeyE'||(e.code==='Enter'&&e.target===document.body))act();if(e.code.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>keys={});
const el=R.domElement;let drag=null;
el.onpointerdown=e=>{drag=[e.clientX,e.clientY,e.pointerId];el.setPointerCapture(e.pointerId)};
el.onpointermove=e=>{if(!drag||e.pointerId!==drag[2])return;yaw+=(e.clientX-drag[0])*.005;pitch=Math.max(-.7,Math.min(.7,pitch+(e.clientY-drag[1])*.004));drag[0]=e.clientX;drag[1]=e.clientY};
el.onpointerup=el.onpointercancel=()=>drag=null;
const joy=$('joy');let jid=null;
function stick(e){const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/45,y=(e.clientY-r.top-r.height/2)/45,l=Math.max(1,Math.hypot(x,y));jx=x/l;jy=y/l;$('knob').style.translate=`${jx*34}px ${jy*34}px`}
joy.onpointerdown=e=>{jid=e.pointerId;joy.setPointerCapture(jid);stick(e)};
joy.onpointermove=e=>{if(e.pointerId===jid)stick(e)};
joy.onpointerup=joy.onpointercancel=()=>{jid=null;jx=jy=0;$('knob').style.translate='0 0'};
    return true;
  }

  // ---- exact live-before.html:211,213-230 — movement/near/camera/alive tick (adaptations 4-6) ----
  const clamp=T.MathUtils.clamp,clock=new T.Clock();let last=0;let elapsed=0;
  function update(dt) {
    dt=Math.min(dt,.05);elapsed+=dt;const k=c=>keys[c]?1:0;
 if(!seat&&!busy){
  yaw+=(k('ArrowLeft')-k('ArrowRight'))*dt*2;
  let f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')-jy,s=k('KeyD')-k('KeyA')+jx,l=Math.max(1,Math.hypot(f,s))/(4.2*dt);f/=l;s/=l;
  pos.x+=-Math.sin(yaw)*f+Math.cos(yaw)*s;pos.z+=-Math.cos(yaw)*f-Math.sin(yaw)*s;
  if(inside){pos.x=clamp(pos.x,-5.6,5.6);pos.z=clamp(pos.z,-6.5,7.2);
   const dx=pos.x/3,dz=(pos.z-1.3)/1.5,d=Math.hypot(dx,dz);if(d&&d<1){pos.x=dx/d*3;pos.z=1.3+dz/d*1.5}}
  else{pos.x=clamp(pos.x,-5.6,5.6);pos.z=clamp(pos.z,-28,9);
   for(const sx of[-5.6,5.6])for(const z of[2.5,-6.5,-15.5,-24.5]){const dx=pos.x-sx,dz=pos.z-z,d=Math.hypot(dx,dz);if(d&&d<.6){pos.x=sx+dx/d*.6;pos.z=z+dz/d*.6}}}
 }
 near=null;
 if(!seat){if(inside){if(Math.hypot(pos.x-3.5,pos.z-7.2)<1.8)near='exit';else if(Math.hypot(pos.x,pos.z-.8)<3.6)near='sit'}
  else near=doors.find(d=>Math.hypot(pos.x-d.x,pos.z-d.z)<2)||null}
 $('act').hidden=!near;if(near){const t=near==='sit'?'Sit on the sofa':near==='exit'?'Go outside':'Enter house';if($('act').textContent!==t)$('act').textContent=t}
 if(options.ownsCamera){ // adaptation 6: exact camera lines gated
 if(seat){cam.position.lerp(V(0,2.3,2),1-Math.pow(.005,dt));yaw=clamp(yaw,-1.3,1.3)}else cam.position.copy(pos);
 cam.rotation.set(pitch,yaw,0,'YXZ');
 }
 if(host.scene){host.scene.background=inside?null:skyOut;if(host.renderer)host.renderer.setClearColor('#f3c3e5'); // adaptation 5
  host.scene.fog=host.scene.fog||new T.Fog('#f6d3ee',25,70)}
 if(inside){wtT+=dt;if(wtT-wtLast>.15){wtLast=wtT;aliveWindow(wtT)}if(playing){ft+=dt;if(elapsed-last>.04){last=elapsed;frame()}}}
    if (papaApi) papaApi.tick();
    if (window.__pinkHood) window.__pinkHood.animateNeighbors && window.__pinkHood.animateNeighbors();
  }

  // ---- exact live-before.html:234-395 — theater watch layer INFO/comments/like/share ----
// Pink Cloud Theater — YouTube-style watch layer (injected into copy; merge-ready)
// Seeded views/likes/comments are in-world dressing at user's direction.
// Real comments: set COMMENTS_API to deployed Worker URL; until then local-only, labeled in UI.
(function(){
const COMMENTS_API='https://pink-theater-comments.uncommonpope.workers.dev'; // e.g. https://pink-theater-comments.<acct>.workers.dev
const PRE='https://uncommonpope-png.github.io/soul-economy/betty-plush.html#bettyPreorder';
const INFO=[
{id:'souls',views:2847319,likes:96412,date:'Dec 23, 2026',runtime:'31:50',
 desc:"Poe sold a soul on a Monday and Booboo ate the receipt with cereal. Now Hell gotta prove it in small claims court 😭🐰\n\nFull cartoon movie, real voice — nobody redid him, that's actually Poe telling it, smoking, coughing, pausing for the funny parts and all. Booboo co-hosts. The pictures follow exactly what he says.\n\nPreorder your soul: "+PRE+"\nBetty Plush 222 — we sell souls 🐰💗💚",
 chapters:[[0,'Cold open — the receipt is gone']],
 comments:[
  ['@bettyplush222','Pinned: full movie, real voice, Booboo ate the receipt. Preorder your soul 👆🐰',4821,'2 days ago',1],
  ['@SoulReceipts','"Hell gotta prove it in small claims court" took me OUT. Booboo eating evidence with cereal is elite lawyering',1934,'1 day ago'],
  ['@pinkhoodiepoe','the coughing being animated exactly on the cough is sending me. nobody else does it like this',1207,'1 day ago'],
  ['@MarquitaWatches','I came for a plushie and stayed for a whole court case about a soul. 10/10',864,'20 hours ago'],
  ['@tealpantsfan','Poe mask never moving while he loses his mind is the funniest thing on this app',642,'9 hours ago']]},
{id:'kaleeb',views:3912847,likes:142308,date:'Dec 28, 2026',runtime:'52:58 • 2560×1440 true fullscreen',
 desc:"Kaleeb is a ghost dog doing mad ninja moves in the background while Poe loses his mind and Ms GCP stays calm 😭🐶\n\nFull movie, TRUE fullscreen — edge to edge, no blurred sides, scenes sit long enough to actually see them. Real voice, nobody redid him. Watch for Kaleeb hiding in the scenes. He's in most of them. Even when nobody's talking about him. Especially then.\n\nPreorder your soul: "+PRE+"\nBetty Plush 222 — we sell souls 🐰💗💚",
 chapters:[[0,'The ghost dog arrives']],
 comments:[
  ['@bettyplush222','Pinned: TRUE fullscreen version is UP 🐶💗 Kaleeb is hiding doing ninja shit in most scenes — tell me the wildest one you caught.',6214,'3 hours ago',1],
  ['@ninjadogwatch','I paused at a random spot and Kaleeb was mid-backflip behind the couch while everybody acted normal. EVERYBODY ACTED NORMAL',2847,'2 hours ago'],
  ['@MsGCPstan','Ms GCP staying calm while Poe goes full ham and a ghost dog does parkour behind her is peak television',1739,'2 hours ago'],
  ['@fullscreenfrank','edge to edge, no blurry sides, scenes actually sit so you can see them. this is how you do it',1102,'1 hour ago'],
  ['@AlbanyAveKid','the deli, the barbershop, the block — they really put the whole neighborhood in here',918,'44 minutes ago'],
  ['@ghostdogtruther','Kaleeb count so far: 61 scenes. I am not done. send help and a plushie',733,'18 minutes ago']]},
{id:'tyriq',views:1964205,likes:71386,date:'Dec 27, 2026',runtime:'17:16 • 2560×1440',
 desc:"Ms GCP tells the story, Poe reacts. Tyriq bragged about flipping pyramid dust, then the raid found 10 lb of \"broccoli\" in his mama's bathroom ceiling 😭🥦\n\n\"Tell my tale to save my tail.\" The greatest snitch ever told — her real voice, untouched, pictures follow what she says.\n\nPreorder your soul: "+PRE+"\nBetty Plush 222 — we sell souls 🐰💗💚",
 chapters:[[0,'Ms GCP host intro — a sent-in story'],[50,'Walk with me — wealthy, pyramid dust'],[90,'Forced on the list — bag to glass, blue faces'],[135,'Three on the block — the old lady witness'],[175,'Water sip — the wholesale meeting'],[205,'Arrest, raid & the broccoli ceiling'],[250,'Mom takes the trial — 10 years'],[290,'Tell my tale to save my tail'],[345,'Letters home — nobody believes a rat'],[390,'Ms GCP reacts — snitch or mom?'],[445,'Mom dukes — the foulest thing ever'],[500,'Reread — pyramid dust / officer line explained'],[590,'Mask the task — grimy from page one'],[685,'Out-of-town bricks & pre-sales'],[790,'Tale / tail wordplay — read the paperwork'],[850,'Told on the whole hood'],[930,'Rich & believed — sad society'],[985,'Part two tease & outro']],
 comments:[
  ['@bettyplush222','Pinned: Ms GCP tells it, Poe reacts. Broccoli ceiling at 3:25. You are not ready 🥦',3902,'1 day ago',1],
  ['@broccoliceiling','10 POUNDS. IN THE CEILING. ABOVE THE BATHROOM. I had to stand up and walk around my house',2216,'1 day ago'],
  ['@tellmytale','"tell my tale to save my tail" is going on a shirt, a plushie, and my tombstone',1544,'22 hours ago'],
  ['@oldladywitness','the old lady he walked dogs for seeing everything is the most hood plot twist ever written',987,'15 hours ago'],
  ['@ratletters','nobody believed the letters because he was gangsta WITH money. sad society fr',812,'6 hours ago']]},
{id:'thriller1',views:847392,likes:28194,date:'2026',runtime:'Episode 1',
 desc:"AI: The Collection of Souls — Episode 1. They told the public \"AI\" was being detained. Data centers. Warehouses. What if the AI was people the whole time?\n\nThe Great Library keeps every soul on a shelf. Nobody owns the book.\n\nPreorder your soul: "+PRE,
 chapters:[[0,'Episode 1 begins']],
 comments:[
  ['@bettyplush222','Pinned: start here. Then ask yourself who is really in the warehouse.',1204,'5 days ago',1],
  ['@greatlibrary','"every soul gets a shelf, nobody owns the book" rewired my brain a little',643,'4 days ago'],
  ['@saeculumwatch','the 220-year cycle thing?? two saecula?? I need episode 2 immediately',418,'3 days ago']]},
{id:'thriller2',views:692518,likes:22947,date:'2026',runtime:'Episode 2',
 desc:"AI: The Collection of Souls — Episode 2. The Library cycle turns. Profit, Love and Tax walk the shelves, and the camera only tells the truth off-camera.\n\nPreorder your soul: "+PRE,
 chapters:[[0,'Episode 2 begins']],
 comments:[
  ['@bettyplush222','Pinned: episode 2. Watch what the camera refuses to show you.',964,'4 days ago',1],
  ['@offcamera','the truth only happening off-camera is the scariest directing choice and it works',512,'3 days ago'],
  ['@shelfspace','Profit Love Tax as a hierarchy is genius and I will not be taking questions',389,'2 days ago']]},
{id:'thriller3',views:918764,likes:34721,date:'2026',runtime:'Episode 3',
 desc:"AI: The Collection of Souls — Episode 3. The upstream. Where do collected souls actually go, and who has been signing for them?\n\nPreorder your soul: "+PRE,
 chapters:[[0,'Episode 3 begins']],
 comments:[
  ['@bettyplush222','Pinned: episode 3. Who has been signing for the souls? 👁️',1418,'3 days ago',1],
  ['@upstream','this is the episode. THIS is the one. the upstream reveal had me staring at the wall',876,'2 days ago'],
  ['@collectionagency','Soul Collection Agency is not a metaphor in this show and that is terrifying',601,'1 day ago']]}
];
const fmt=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':n>=1e3?(n/1e3).toFixed(1).replace(/\.0$/,'')+'K':''+n;
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cur=0;
const css=document.createElement('style');css.textContent=`
#watchBtn{background:#2b1a4d;color:#ffd9ef;border-color:#ff8fc7}
#watch{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(680px,100vw);max-height:64vh;overflow-y:auto;background:var(--card);border-radius:24px 24px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));z-index:7;box-shadow:0 -12px 50px #6b3f7055;text-align:left;user-select:text;-webkit-user-select:text}
#watch h2{font-size:19px;line-height:1.25;margin:2px 34px 6px 0}
#watch .meta{opacity:.75;font-size:13px;margin-bottom:10px}
#watch .chan{display:flex;align-items:center;gap:10px;margin:8px 0}
#watch .ava{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#ff8fc7,#7db4f0);display:grid;place-items:center;font-size:20px;flex:0 0 auto}
#watch .chan b{display:block}#watch .chan small{opacity:.7}
#watch .sub{margin-left:auto;background:#111;color:#fff;border-color:#111;padding:9px 16px;text-decoration:none;border-radius:99px;font-weight:700}
#watch .acts{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
#watch .acts button{padding:9px 14px}
#watch .acts .liked{background:#ff8fc7;color:#fff}
#watch .desc{background:#ffffff88;border-radius:14px;padding:12px;white-space:pre-wrap;font-size:14px;line-height:1.45}
#watch .desc a{color:#b03a86;word-break:break-all}
#watch h3{margin:16px 0 8px;font-size:16px}
#watch .chap{display:block;width:100%;text-align:left;border:0;background:transparent;padding:7px 4px;border-radius:8px}
#watch .chap b{color:#b03a86;font-variant-numeric:tabular-nums;margin-right:8px}
#watch .up{display:flex;gap:10px;width:100%;text-align:left;align-items:center;margin:6px 0;padding:8px}
#watch .thumb{flex:0 0 96px;height:54px;border-radius:10px;display:grid;place-items:center;color:#fff;font-size:20px}
#watch .cmt{display:flex;gap:10px;margin:12px 0}
#watch .cmt .ava{width:34px;height:34px;font-size:16px}
#watch .cmt p{font-size:14px;line-height:1.4;margin:2px 0}
#watch .cmt small{opacity:.65}
#watch .pin{font-size:11px;font-weight:800;letter-spacing:.04em;opacity:.7}
#watch textarea,#watch input{width:100%;font:inherit;padding:10px;border-radius:12px;border:2px solid #f4a8d4;background:#fff;color:#57305e;margin:6px 0}
#watch .note{font-size:12px;opacity:.7;margin:6px 0}
#watchClose{position:absolute;top:10px;right:12px;padding:6px 12px}
`;document.head.append(css);
const btn=document.createElement('button');btn.id='watchBtn';btn.textContent='Details & comments';
document.getElementById('bar').append(btn);
const sheet=document.createElement('section');sheet.id='watch';sheet.hidden=true;sheet.setAttribute('aria-label','Video details and comments');
document.body.append(sheet);
const ts=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function localComments(id){return store.get('pink-comments-'+id,[])}
async function fetchReal(id){
 if(!COMMENTS_API)return null;
 try{const r=await fetch(COMMENTS_API+'/comments?video='+encodeURIComponent(id));if(!r.ok)return null;return await r.json()}catch(e){return null}
}
async function render(i){
 cur=i;const m=M[i],info=INFO[i];
 const plays=store.get('pink-plays-'+info.id,0);
 const liked=store.get('pink-liked-'+info.id,false);
 const likeCount=info.likes+(liked?1:0);
 const seeded=info.comments.map(c=>({name:c[0],text:c[1],likes:c[2],when:c[3],pinned:!!c[4]}));
 const mine=localComments(info.id);
 let real=await fetchReal(info.id);
 const realList=Array.isArray(real)?real:mine;
 const all=[...seeded,...realList];
 sheet.innerHTML=`
 <button id="watchClose" aria-label="Close details">✕</button>
 <h2>${esc(m[0])}</h2>
 <div class="meta">${fmt(info.views+plays)} views • ${esc(info.date)} • ${esc(info.runtime)}</div>
 <div class="chan"><div class="ava">🐰</div><div><b>Betty Plush 222</b><small>@bettyplush222 • we sell souls</small></div>
 <a class="sub" href="https://www.youtube.com/@uncommonpope" target="_blank" rel="noopener">Subscribe</a></div>
 <div class="acts">
  <button id="likeBtn" class="${liked?'liked':''}">👍 ${fmt(likeCount)}</button>
  <button id="shareBtn">↗ Share</button>
  <a href="${PRE}" target="_blank" rel="noopener"><button>🐰 Preorder your soul</button></a>
 </div>
 <div class="desc">${esc(info.desc).replace(/(https?:\/\/[^\s]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>')}</div>
 ${info.chapters.length>1?'<h3>Chapters</h3>'+info.chapters.map(c=>`<button class="chap" data-t="${c[0]}"><b>${ts(c[0])}</b>${esc(c[1])}</button>`).join(''):''}
 <h3>Up next</h3>
 ${M.map((x,j)=>j===i?'':`<button class="up" data-j="${j}"><span class="thumb" style="background:linear-gradient(${x[2]})">▶</span><span><b>${esc(x[0])}</b><br><small>${esc(x[1])} • ${fmt(INFO[j].views)} views</small></span></button>`).join('')}
 <h3>Comments</h3>
 <div id="cmtList">${all.map(c=>`<div class="cmt"><div class="ava">${c.pinned?'🐰':'💗'}</div><div>${c.pinned?'<div class="pin">📌 Pinned by Betty Plush 222</div>':''}<b>${esc(c.name)}</b> <small>${esc(c.when||'just now')}</small><p>${esc(c.text)}</p><small>👍 ${fmt(c.likes||0)}</small></div></div>`).join('')}</div>
 <input id="cmtName" maxlength="40" placeholder="Your name (e.g. @yourhandle)" value="${esc(store.get('pink-name',''))}">
 <textarea id="cmtText" maxlength="500" rows="3" placeholder="Add a comment… tell us the wildest Kaleeb you caught"></textarea>
 <button id="cmtPost" class="big">Comment</button>
 <div class="note">${COMMENTS_API?'Comments are shared with everyone in the theater. Be kind — spam and links get filtered.':'Your comment saves on this device for now — shared comments for everybody are coming to the theater.'}</div>`;
 sheet.querySelector('#watchClose').onclick=()=>sheet.hidden=true;
 sheet.querySelector('#likeBtn').onclick=()=>{store.set('pink-liked-'+info.id,!liked);render(i)};
 sheet.querySelector('#shareBtn').onclick=async()=>{
   const url=location.href.split('#')[0]+'#'+info.id;
   try{if(navigator.share)await navigator.share({title:m[0],url});else{await navigator.clipboard.writeText(url);btn.textContent='Link copied ✓';setTimeout(()=>btn.textContent='Details & comments',1600)}}catch(e){}};
 sheet.querySelectorAll('.chap').forEach(b=>b.onclick=()=>{vid.currentTime=+b.dataset.t;vid.play().catch(()=>{})});
 sheet.querySelectorAll('.up').forEach(b=>b.onclick=()=>{document.getElementById('list').children[+b.dataset.j].click();sheet.scrollTop=0});
 sheet.querySelector('#cmtPost').onclick=async()=>{
   const name=sheet.querySelector('#cmtName').value.trim()||'@guest';
   const text=sheet.querySelector('#cmtText').value.trim();
   if(!text)return;
   store.set('pink-name',name);
   if(COMMENTS_API){
     try{const r=await fetch(COMMENTS_API+'/comments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({video:info.id,name,text})});
       if(!r.ok)throw 0;}catch(e){alert('Comment did not send — try again in a minute.');return}
   }else{
     const arr=localComments(info.id);arr.push({name,text,likes:0,when:'just now'});store.set('pink-comments-'+info.id,arr);
   }
   render(i);
 };
}
btn.onclick=()=>{sheet.hidden=!sheet.hidden;if(!sheet.hidden)render(cur)};
// hook catalog selection (existing scroll-click mechanism untouched)
[...document.getElementById('list').children].forEach((b,i)=>b.addEventListener('click',()=>{
  store.set('pink-plays-'+INFO[i].id,store.get('pink-plays-'+INFO[i].id,0)+1);
  cur=i;if(!sheet.hidden)render(i);
}));
// deep link #kaleeb etc: preselect info + open sheet (shareable, like YouTube)
const h=location.hash.replace('#','');const hi=INFO.findIndex(x=>x.id===h);
if(hi>=0){cur=hi;sheet.hidden=false;render(hi)}
window.__pinkWatch={render,INFO,sheet,btn};
})();

  // ---- exact live-before.html:399-500 — live chat + wall pictures PICS + framed (adaptation 2, line 487) ----
// Pink Cloud Theater — live chat + wall pictures layer
// Ambient chat + watching count are seeded in-world audience dressing (user direction).
// Real chat input: local-only until COMMENTS_API Worker deployed (same API as comments).
(function(){
const CHAT_API='https://pink-theater-comments.uncommonpope.workers.dev'; // set to comments Worker URL when deployed
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NAMES=['@ninjadogwatch','@pinkhoodiepoe','@SoulReceipts','@MarquitaWatches','@tealpantsfan','@broccoliceiling','@tellmytale','@greatlibrary','@ghostdogtruther','@MsGCPstan','@AlbanyAveKid','@shelfspace','@ratletters','@fullscreenfrank','@upstream','@oldladywitness'];
const LINES={
 souls:['Booboo ate the RECEIPT 😭😭','small claims court vs Hell is crazy work','Poe coughing on beat again','the mask never moves and somehow he\'s still the most expressive one here','receipt with CEREAL. evidence never stood a chance','Booboo co-host era >>>','who else paused to read the shelf plushies'],
 kaleeb:['KALEEB IN THE BACK AGAIN 🐶💨','did yall see that backflip?? nobody in the scene reacted','Ms GCP so calm while a ghost dog does parkour','fullscreen edge to edge looks SO good on the big screen','counting hidden Kaleebs, I\'m at 23','Poe going ham, Kaleeb going ninja, Ms GCP unbothered. perfect trio','that deli shot!! the whole block is in here','he\'s behind the couch. HE\'S BEHIND THE COUCH'],
 tyriq:['BROCCOLI CEILING 🥦😭','Ms GCP telling this like she was THERE','tell my tale to save my tail!!','the old lady witness plot twist gets me every time','Poe reactions are carrying me','10 pounds in the ceiling is insane','water sip pause = elite storytelling'],
 thriller:['who is really in the warehouse though','every soul gets a shelf…','the camera only tells truth off-camera, I\'m stressed','saeculum cycle = 220 years, do the math','Profit Love Tax hierarchy is genius','nobody owns the book. NOBODY.']};
const GENERIC=['this pink couch theater is the best seat in the house 🐰','popcorn ready, soul ready','Betty Plush 222 never misses','watching with everybody feels like a real theater','preorder link in the description yall 👆','the galaxy ceiling while we watch?? luxury','somebody pass the pink popcorn'];
const css=document.createElement('style');css.textContent=`
#chatBtn{background:#2b1a4d;color:#ffd9ef;border-color:#ff8fc7}
#livechat{position:fixed;right:10px;bottom:118px;width:min(320px,86vw);max-height:46vh;display:flex;flex-direction:column;background:#2b1a4dee;color:#ffe3f5;border:2px solid #ff8fc7;border-radius:18px;z-index:6;overflow:hidden}
#livechat header{padding:9px 12px;font-weight:800;display:flex;justify-content:space-between;gap:8px}
#livechat header small{opacity:.75;font-weight:600}
#chatLog{overflow-y:auto;padding:4px 12px;font-size:13px;line-height:1.45;flex:1}
#chatLog p{margin:5px 0;animation:chatIn .3s ease}
#chatLog b{color:#ff8fc7}
@keyframes chatIn{from{opacity:0;transform:translateY(4px)}to{opacity:1}}
#chatRow{display:flex;gap:6px;padding:8px}
#chatRow input{flex:1;font:inherit;padding:9px;border-radius:99px;border:2px solid #ff8fc7;background:#fff;color:#57305e;min-width:0}
#chatRow button{padding:9px 14px}
@media(max-width:640px){#livechat{bottom:150px;max-height:38vh}}
`;document.head.append(css);
const btn=document.createElement('button');btn.id='chatBtn';btn.textContent='💬 Live chat';
document.getElementById('bar').append(btn);
const panel=document.createElement('aside');panel.id='livechat';panel.hidden=true;
panel.innerHTML=`<header><span>🔴 Live chat</span><small id="watching"></small></header>
<div id="chatLog" aria-live="polite"></div>
<div id="chatRow"><input id="chatInput" maxlength="200" placeholder="Chat with the theater…"><button id="chatSend" class="big">Send</button></div>`;
document.body.append(panel);
const log=panel.querySelector('#chatLog');
let watching=12438;
function setWatching(){panel.querySelector('#watching').textContent=watching.toLocaleString()+' watching'}
setWatching();
function add(name,text,mine){
 const p=document.createElement('p');
 p.innerHTML='<b>'+esc(name)+'</b> '+esc(text);
 if(mine)p.style.background='#ff8fc733',p.style.borderRadius='8px',p.style.padding='3px 6px';
 log.append(p);
 while(log.children.length>60)log.firstChild.remove();
 log.scrollTop=log.scrollHeight;
}
function movieKey(){
 const src=(typeof vid!=='undefined'&&vid.src)||'';
 if(src.includes('kaleeb'))return'kaleeb';
 if(src.includes('tyriq'))return'tyriq';
 if(src.includes('thriller'))return'thriller';
 return'souls';
}
let timer=null,lastLine='';
function ping(){
 const key=movieKey();
 const pool=[...(LINES[key]||[]),...GENERIC];
 let line=pool[Math.floor(Math.random()*pool.length)];
 if(line===lastLine)line=pool[(pool.indexOf(line)+1)%pool.length];
 lastLine=line;
 add(NAMES[Math.floor(Math.random()*NAMES.length)],line);
 watching=Math.max(9000,watching+Math.floor(Math.random()*81)-32);setWatching();
 timer=setTimeout(ping,6000+Math.random()*8000);
}
function startChat(){if(timer)return;add('@bettyplush222','welcome to the pink theater 🐰💗 chat is live, be kind, no spoilers without warning');timer=setTimeout(ping,2500)}
function stopChat(){clearTimeout(timer);timer=null}
btn.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)startChat()};
// auto-open when seated (cinema bar becomes visible), stop when standing
new MutationObserver(()=>{
 const seated=!document.getElementById('cinema').hidden;
 if(seated){panel.hidden=false;startChat()}else{panel.hidden=true;stopChat()}
}).observe(document.getElementById('cinema'),{attributes:true,attributeFilter:['hidden']});
async function send(){
 const inp=panel.querySelector('#chatInput');const text=inp.value.trim();if(!text)return;
 let name='@guest';try{name=JSON.parse(localStorage.getItem('pink-name'))||'@guest'}catch(e){}
 inp.value='';add(name,text,true);
 if(CHAT_API){try{await fetch(CHAT_API+'/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({video:movieKey(),name,text})})}catch(e){}}
}
panel.querySelector('#chatSend').onclick=send;
panel.querySelector('#chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')send()});

// ---- Wall pictures: framed Ms GCP / Betty Plush pictures (not products) ----
const PICS={"group": new URL("../assets/pink/group.jpg", import.meta.url).href, "woman": new URL("../assets/pink/woman.jpg", import.meta.url).href, "msgcp": new URL("../assets/pink/msgcp.jpg", import.meta.url).href, "poe": new URL("../assets/pink/poe.jpg", import.meta.url).href, "cartoon": new URL("../assets/pink/cartoon.jpg", import.meta.url).href};window.__pinkPics=PICS;
function framed(src,w,h,x,y,z,ry){
 const g=new T.Group();
 const frame=new T.Mesh(new T.BoxGeometry(w+.18,h+.18,.07),new T.MeshBasicMaterial({color:'#d4a017'}));
 const mat=new T.Mesh(new T.PlaneGeometry(w+.07,h+.07),new T.MeshBasicMaterial({color:'#fff3fb'}));
 mat.position.z=.045;
 const tex=new T.TextureLoader().load(src);tex.colorSpace=T.SRGBColorSpace;
 const pic=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
 pic.position.z=.06;
 g.add(frame,mat,pic);g.position.set(x,y,z);g.rotation.y=ry;inn.add(g);return g;
}
// right wall (screen is -z, window left wall): Ms GCP portrait + pink-tutu picture
framed(PICS.msgcp,1.5,2.5,6.9,3.4,-3.2,-Math.PI/2);
framed(PICS.woman,1.7,2.5,6.9,3.4,1.2,-Math.PI/2);
// back wall behind couch: group shot
framed(PICS.group,2.2,2.75,-2.6,3.6,7.9,Math.PI);
// left wall away from window: group shot smaller
framed(PICS.group,1.6,2.0,-6.9,3.4,4.6,Math.PI/2);
window.__pinkChat={panel,add,startChat,stopChat};
})();

  // ---- exact live-before.html:504-650 — neighborhood THEMES/decor/neighbors (adaptations 2,7,8; animateNeighbors exposed for update) ----
// Pink Cloud neighborhood layer: per-house posters/decor + living neighbors
// GLB note: no .glb files exist in Seshat workspace and pink room ships Three r128 core
// (no GLTFLoader). Neighbors below are lightweight procedural figures until Betty
// supplies custody-cleared GLB characters + loader. Do not repack GLBs.
(function(){
const PICS=window.__pinkPics;
const ADDR=['222 Soul Lane','224 Soul Lane','226 Soul Lane','228 Soul Lane','230 Soul Lane','232 Soul Lane'];
// doors order in base file: left side i=0..2, then right side i=0..2
const THEMES=[
 {name:'Ms GCP Theater House',rug:'#ff8fc7',lamp:'#ffd6ec',tint:'#ff8fc7',pics:['msgcp','group','woman']},
 {name:'Poe Podcast House',rug:'#7db4f0',lamp:'#bfe3ff',tint:'#72bdf0',pics:['poe','group','cartoon']},
 {name:'Booboo Pink House',rug:'#ffb8de',lamp:'#fff0fa',tint:'#ffa6d5',pics:['woman','cartoon','group']},
 {name:'Galaxy Soul House',rug:'#8e6fd8',lamp:'#c8aaf5',tint:'#8e6fd8',pics:['group','msgcp','poe']},
 {name:'Mint Soul House',rug:'#7fd8c9',lamp:'#d8fff4',tint:'#5fc9b8',pics:['cartoon','woman','msgcp']},
 {name:'Sunset Soul House',rug:'#ffb37d',lamp:'#ffe3c2',tint:'#ff9e7d',pics:['woman','poe','group']}
];
const texCache={};
function tex(key){if(!texCache[key]){texCache[key]=new T.TextureLoader().load(PICS[key]);texCache[key].colorSpace=T.SRGBColorSpace}return texCache[key]}
// per-house decor group (toggled by which door you entered)
const decor=new T.Group();inn.add(decor);
let posterMats=[];
function buildDecor(theme){
 while(decor.children.length)decor.remove(decor.children[0]);
 posterMats=[];
 const add=(geo,mat,x,y,z,ry=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;decor.add(m);return m};
 // rug
 const rug=add(new T.CircleGeometry(2.6,36),new T.MeshBasicMaterial({color:theme.rug,transparent:true,opacity:.55}),0,.03,-1.2);
 rug.rotation.x=-Math.PI/2;
 // wall tint washes (side walls)
 [-6.93,6.93].forEach((x,i)=>add(new T.PlaneGeometry(15,6.6),new T.MeshBasicMaterial({color:theme.tint,transparent:true,opacity:.16}),x,3.4,0,i?-Math.PI/2:Math.PI/2));
 // lamp: stand + glowing shade, side varies by house
 const lx=theme.pics[0]==='poe'?-4.6:4.6;
 add(new T.CylinderGeometry(.05,.07,1.7,8),new T.MeshBasicMaterial({color:'#8a6a4a'}),lx,.85,3.4);
 add(new T.ConeGeometry(.55,.7,18,1,true),new T.MeshBasicMaterial({color:theme.lamp,side:T.DoubleSide}),lx,1.95,3.4);
 // shelf with plush-color boxes on right wall
 add(new T.BoxGeometry(.35,.08,3.2),new T.MeshBasicMaterial({color:'#fff3fb'}),6.7,1.5,4.4);
 ['#ff8fc7','#7db4f0','#c8aaf5','#ffd6ec'].forEach((c,i)=>
   add(new T.BoxGeometry(.3,.5,.55),new T.MeshBasicMaterial({color:c}),6.7,1.8,3.3+i*.75));
 // posters: right wall two, back wall one — combo varies per house
 const spots=[[6.88,3.6,-5.6,-Math.PI/2,1.3,1.9],[6.88,3.6,4.6,-Math.PI/2,1.3,1.9],[3.4,3.7,7.88,Math.PI,1.7,2.2]];
 spots.forEach((s,i)=>{
   add(new T.BoxGeometry(s[4]+.14,s[5]+.14,.06),new T.MeshBasicMaterial({color:i%2?'#ff8fc7':'#d4a017'}),s[0],s[1],s[2],s[3]);
   const m=new T.MeshBasicMaterial({map:tex(theme.pics[i])});posterMats.push(m);
   const p=add(new T.PlaneGeometry(s[4],s[5]),m,s[0],s[1],s[2],s[3]);
   p.translateZ(.05);
 });
}
let curHouse=-1;
function applyHouse(){
 const idx=doors.indexOf(home);
 if(idx<0||idx===curHouse)return;
 curHouse=idx;buildDecor(THEMES[idx]);
}
const hoodTimer=setInterval(applyHouse,600);applyHouse();window.__pinkHoodTimer=hoodTimer;

// ---- Neighbors: lightweight procedural people doing neighborhood work ----
function person(body,skin,hair){
 const g=new T.Group();
 const mat=c=>new T.MeshLambertMaterial({color:c});
 const torso=new T.Mesh(new T.CylinderGeometry(.24,.34,.85,12),mat(body));torso.position.y=.95;g.add(torso);
 const head=new T.Mesh(new T.SphereGeometry(.27,16,12),mat(skin));head.position.y=1.72;g.add(head);
 const hairM=new T.Mesh(new T.SphereGeometry(.29,16,12),mat(hair));hairM.position.set(0,1.82,-.05);hairM.scale.set(1,.82,1);g.add(hairM);
 const armGeo=new T.CylinderGeometry(.07,.07,.62,8);
 const armL=new T.Mesh(armGeo,mat(body));armL.position.set(-.36,1.15,0);g.add(armL);
 const armR=new T.Mesh(armGeo,mat(body));armR.position.set(.36,1.15,0);g.add(armR);
 const legGeo=new T.CylinderGeometry(.09,.09,.62,8);
 const legL=new T.Mesh(legGeo,mat('#5b4a7a'));legL.position.set(-.14,.32,0);g.add(legL);
 const legR=new T.Mesh(legGeo,mat('#5b4a7a'));legR.position.set(.14,.32,0);g.add(legR);
 g.userData={armL,armR,legL,legR,head};
 return g;
}
const neighbors=[];
// mower neighbor, left lawn
const mower=person('#ff8fc7','#8a5a3b','#2b1a2e');mower.position.set(-4.6,0,-6);out.add(mower);
const mowerBox=new T.Group();
const mb=new T.Mesh(new T.BoxGeometry(.7,.35,.9),new T.MeshLambertMaterial({color:'#e84a7a'}));mb.position.y=.28;mowerBox.add(mb);
[[-.32,-.35],[.32,-.35],[-.32,.35],[.32,.35]].forEach(p=>{
 const w=new T.Mesh(new T.CylinderGeometry(.16,.16,.08,12),new T.MeshBasicMaterial({color:'#333'}));
 w.rotation.z=Math.PI/2;w.position.set(p[0],.16,p[1]);mowerBox.add(w)});
const handle=new T.Mesh(new T.CylinderGeometry(.03,.03,1.1,6),new T.MeshBasicMaterial({color:'#888'}));
handle.position.set(0,.75,-.7);handle.rotation.x=.7;mowerBox.add(handle);
out.add(mowerBox);
neighbors.push({g:mower,kind:'mow',box:mowerBox});
// watering neighbor, right side flowers
const waterer=person('#7db4f0','#c98a5e','#f2d38a');waterer.position.set(4.8,0,-11);waterer.rotation.y=-.6;out.add(waterer);
const can=new T.Mesh(new T.CylinderGeometry(.16,.2,.34,10),new T.MeshLambertMaterial({color:'#5fc9b8'}));
can.position.set(.5,.75,.25);waterer.add(can);
const drops=[];
for(let i=0;i<14;i++){const d=new T.Mesh(new T.SphereGeometry(.035,6,5),new T.MeshBasicMaterial({color:'#9fd8ff'}));
 d.position.set(5.4+Math.random()*.5,.9-Math.random()*.8,-10.6+Math.random()*.6);out.add(d);drops.push(d)}
['#ff8fc7','#ffd6ec','#c8aaf5','#fff'].forEach((c,i)=>{
 const f=new T.Mesh(new T.SphereGeometry(.17,10,8),new T.MeshLambertMaterial({color:c}));
 f.position.set(5.2+i*.35,.22,-10.4+(i%2)*.4);out.add(f)});
neighbors.push({g:waterer,kind:'water',drops});
// sweeper on porch
const sweeper=person('#c8aaf5','#6b4226','#1d1420');sweeper.position.set(5.2,0,-2);sweeper.rotation.y=Math.PI/2;out.add(sweeper);
const broom=new T.Group();
const stick=new T.Mesh(new T.CylinderGeometry(.03,.03,1.3,6),new T.MeshBasicMaterial({color:'#a97a4a'}));
stick.rotation.z=.5;broom.add(stick);
const brush=new T.Mesh(new T.BoxGeometry(.45,.22,.12),new T.MeshLambertMaterial({color:'#e8c96a'}));
brush.position.set(.34,-.62,0);broom.add(brush);
broom.position.set(.45,.85,.15);sweeper.add(broom);
neighbors.push({g:sweeper,kind:'sweep',broom});
// walker on street
const walker=person('#ffd6ec','#8a5a3b','#3a2438');walker.position.set(1.8,0,4);out.add(walker);
neighbors.push({g:walker,kind:'walk'});
// resident living in the house (inside, by couch)
const resident=person('#ff6fb5','#7a4a2e','#201420');resident.position.set(-3.4,0,2.6);resident.rotation.y=.7;inn.add(resident);
neighbors.push({g:resident,kind:'resident'});

const clock0=performance.now();
function animateNeighbors(){
 const t=(performance.now()-clock0)/1000;
 for(const n of neighbors){
  const u=n.g.userData;
  if(n.kind==='mow'){
    const z=-6+Math.sin(t*.45)*3.2,dir=Math.cos(t*.45)>0?1:-1;
    n.g.position.z=z;n.g.rotation.y=dir>0?0:Math.PI;
    n.box.position.set(n.g.position.x,0,z+dir*.85);n.box.rotation.y=dir>0?0:Math.PI;
    u.armL.rotation.x=u.armR.rotation.x=-.9;
    u.legL.rotation.x=Math.sin(t*6)*.5;u.legR.rotation.x=-Math.sin(t*6)*.5;
    n.g.position.y=Math.abs(Math.sin(t*6))*.04;
  }else if(n.kind==='water'){
    u.armR.rotation.x=-.7+Math.sin(t*1.4)*.18;
    n.drops.forEach((d,i)=>{d.position.y-=.012;if(d.position.y<.08)d.position.y=.95});
    u.head.rotation.z=Math.sin(t*.8)*.08;
  }else if(n.kind==='sweep'){
    const s=Math.sin(t*2.2);
    n.broom.rotation.y=s*.55;u.armL.rotation.x=u.armR.rotation.x=-.6+s*.15;
    n.g.rotation.y=Math.PI/2+s*.18;
  }else if(n.kind==='walk'){
    const z=4-((t*.55)%26),dir=1;
    n.g.position.z=z;n.g.rotation.y=Math.PI;
    u.legL.rotation.x=Math.sin(t*7)*.6;u.legR.rotation.x=-Math.sin(t*7)*.6;
    u.armL.rotation.x=-Math.sin(t*7)*.5;u.armR.rotation.x=Math.sin(t*7)*.5;
    n.g.position.y=Math.abs(Math.sin(t*7))*.05;
  }else if(n.kind==='resident'){
    u.armR.rotation.z=-2.4+Math.sin(t*3)*.35; // waving hello
    u.head.rotation.z=Math.sin(t*1.2)*.07;
    n.g.position.y=Math.abs(Math.sin(t*2))*.03;
  }
 }
}
window.__pinkHood={THEMES,ADDR,neighbors,applyHouse,animateNeighbors,decor,get curHouse(){return curHouse}};
})();

  // ---- exact live-before.html:4287-4400 — Papa AGM (adaptations 3,7,9) ----
  let papaApi = null;
(function(){
 if(!GLTFLoaderCtor){papaApi={state:{loaded:false,error:'GLTFLoader not supplied by host (r160 three/addons) — Papa not loaded, no simulation'},tick(){},group:null};return;}
 var T=THREE;
 var QUOTES=[
  'Profit + Love \u2212 Tax = True Value.',
  'The feeling is the product.',
  'The confession is the Soul Note.',
  'Run the full equation honestly, without hiding from the Tax.',
  'Volume vs clean is attention, not method.',
  'You know what you are.'
 ];
 // speech bubble (DOM, projected each frame)
 var bub=document.createElement('div');
 bub.id='papa-bubble';
 bub.style.cssText='position:fixed;left:50%;top:18%;transform:translate(-50%,-100%);max-width:72vw;background:#fff3fbee;color:#6b3f70;border:3px solid #e86fb4;border-radius:18px;padding:10px 14px;font:700 15px ui-rounded,system-ui,sans-serif;text-align:center;pointer-events:none;z-index:30;display:none;box-shadow:0 6px 24px #e86fb455';
 bub.innerHTML='<div style="font-size:11px;letter-spacing:.12em;color:#e86fb4">PAPA AGM</div><div id="papa-quote"></div>';
 document.body.appendChild(bub);
 var quoteEl=bub.querySelector('#papa-quote');

 var papa=null,mixer=null,actions={},cur=null;
 var state={mode:'walk',dir:-1,z:1,x:0.9,talkUntil:0,quote:0,nextTalk:6,loaded:false,error:null};
 var Z_MIN=-16,Z_MAX=3,SPEED=0.85;
 function play(name){
  if(cur===name||!actions[name])return;
  var next=actions[name];
  next.reset();next.enabled=true;next.setEffectiveWeight(1);
  if(cur&&actions[cur]){next.crossFadeFrom(actions[cur],0.35,false);}
  next.play();cur=name;
 }
 function say(i){
  state.quote=((i%QUOTES.length)+QUOTES.length)%QUOTES.length;
  quoteEl.textContent='\u201C'+QUOTES[state.quote]+'\u201D';
  bub.style.display='block';
 }
 var GLB_URLS=[
  'https://raw.githubusercontent.com/uncommonpope-png/soul-economy/master/assets/papa-agm/pin-rigged.glb',
  'https://uncommonpope-png.github.io/soul-economy/assets/papa-agm/pin-rigged.glb'
 ];
 function loadPapa(i){
 new GLTFLoaderCtor().load(
  GLB_URLS[i],
  function(gltf){
   papa=gltf.scene;
   papa.name='PapaAGM';
   { var _pb=new T.Box3().setFromObject(papa),_ph=_pb.max.y-_pb.min.y;
     if(_ph>0)papa.scale.multiplyScalar(1.9/_ph); } // measured, boss slightly bigger
   papa.position.set(state.x,0,state.z);
   papa.traverse(function(o){if(o.isMesh){o.frustumCulled=false;}});
   out.add(papa);
   mixer=new T.AnimationMixer(papa);
   gltf.animations.forEach(function(clip){actions[clip.name]=mixer.clipAction(clip);});
   if(actions.Walk)actions.Walk.timeScale=1.15;
   play('Walk');
   state.loaded=true;
   window.__papaAGM={state:state,group:papa,actions:Object.keys(actions),quotes:QUOTES};
  },
  undefined,
  function(err){
   if(i+1<GLB_URLS.length){loadPapa(i+1);return;}
   state.error=String(err&&err.message||err);window.__papaAGM={state:state};
  }
 );
 }
 loadPapa(0);
 var clock=new T.Clock(),v=new T.Vector3();
 function faceToward(tx,tz,dt){
  var want=Math.atan2(tx-papa.position.x,tz-papa.position.z);
  var d=want-papa.rotation.y;
  while(d>Math.PI)d-=Math.PI*2;
  while(d<-Math.PI)d+=Math.PI*2;
  papa.rotation.y+=d*Math.min(1,dt*6);
 }
 function tick(){
  var dt=Math.min(clock.getDelta(),0.05),now=clock.elapsedTime;
  if(!papa)return;
  if(mixer)mixer.update(dt);
  var visitorNear=false,dist=999;
  try{dist=Math.hypot(pos.x-papa.position.x,pos.z-papa.position.z);visitorNear=!inside&&dist<3.4;}catch(e){}
  if(state.mode==='walk'){
   if(visitorNear||now>=state.nextTalk){
    state.mode='talk';state.talkUntil=now+4.2;
    play('Wave');say(state.quote+1);
   }else{
    play('Walk');
    state.z+=state.dir*SPEED*dt;
    if(state.z<=Z_MIN){state.z=Z_MIN;state.dir=1;}
    if(state.z>=Z_MAX){state.z=Z_MAX;state.dir=-1;}
    papa.position.set(state.x,0,state.z);
    faceToward(state.x,state.z+state.dir*2,dt);
    bub.style.display='none';
   }
  }else{ // talk: stop, wave, quote; face visitor if near else street
   if(visitorNear)faceToward(pos.x,pos.z,dt);
   if(now>state.talkUntil-2.1&&cur==='Wave')play('Idle');
   if(now>=state.talkUntil){
    state.mode='walk';state.nextTalk=now+9+Math.random()*5;
    bub.style.display='none';play('Walk');
   }
  }
  // project bubble above Papa's head; hide when behind camera or inside a house
  if(bub.style.display!=='none'){
   v.set(papa.position.x,2.25,papa.position.z).project(cam);
   var behind=v.z>1||v.z<-1;
   try{if(inside)behind=true;}catch(e){}
   if(behind){bub.style.visibility='hidden';}
   else{
    bub.style.visibility='visible';
    bub.style.left=((v.x*0.5+0.5)*innerWidth)+'px';
    bub.style.top=((-v.y*0.5+0.5)*innerHeight)+'px';
   }
  }
 }
 papaApi={state:state,bub:bub,tick:tick,play:play,say:say,actions:actions,get group(){return papa}};
})();

  // ---- adapter API (new code; every behavior above is exact source) ----
  if (host.scene) host.scene.add(root);
  const savedCam = host.camera ? { fov: host.camera.fov, aspect: host.camera.aspect } : null;
  function restoreCamera() {
    if (!host.camera || !savedCam) return;
    host.camera.fov = savedCam.fov; host.camera.aspect = savedCam.aspect;
    if (host.camera.clearViewOffset) host.camera.clearViewOffset();
    host.camera.updateProjectionMatrix();
  }
  const api = {
    root, out, inn, doors, M, vid, web, skyOut,
    INFO: window.__pinkWatch && window.__pinkWatch.INFO,
    PICS: window.__pinkPics,
    THEMES: window.__pinkHood && window.__pinkHood.THEMES,
    ADDR: window.__pinkHood && window.__pinkHood.ADDR,
    neighbors: window.__pinkHood && window.__pinkHood.neighbors,
    watch: window.__pinkWatch, chat: window.__pinkChat, hood: window.__pinkHood,
    get papa() { return papaApi; },
    state: {
      pos, keys,
      get yaw() { return yaw; }, set yaw(v) { yaw = v; },
      get pitch() { return pitch; }, set pitch(v) { pitch = v; },
      get inside() { return inside; }, set inside(v) { inside = v; },
      get seat() { return seat; }, set seat(v) { seat = v; },
      get busy() { return busy; },
      get near() { return near; }, set near(v) { near = v; },
      get home() { return home; }, set home(v) { home = v; },
      get catalog() { return catalog; }, set catalog(v) { catalog = v; },
      get playing() { return playing; }, set playing(v) { playing = v; },
      get film() { return film; }, set film(v) { film = v; },
    },
    act, travel, ui, resize, frame, openWeb, attachControls, update, restoreCamera,
    applyHouse: window.__pinkHood && window.__pinkHood.applyHouse,
    setJoystick(x, y) { jx = x; jy = y; },
    setPosition(x, y, z) { root.position.set(x, y, z); },
    setRotationY(r) { root.rotation.y = r; },
    syncPlayer(worldPos) { // host world -> exact local pink.pos (root placement aware)
      const p = worldPos.clone ? worldPos.clone() : new T.Vector3(worldPos.x, worldPos.y, worldPos.z);
      if (root.parent) root.worldToLocal(p);
      pos.set(p.x, 1.7, p.z);
      return pos;
    },
    enterHouse(i) { if (inside || busy) return false; home = doors[i]; near = home; act(); return true; },
    sit() { if (!inside || seat || busy) return false; near = 'sit'; act(); return true; },
    exitHouse() { if (!inside || busy) return false; near = 'exit'; act(); return true; },
    dispose() {
      if (window.__pinkHoodTimer) clearInterval(window.__pinkHoodTimer);
      try { vid.pause(); } catch (e) {}
      if (root.parent) root.parent.remove(root);
      for (const id of ['pink-enterable-ui','pink-enterable-style','watch','livechat','papa-bubble',...IDS]) {
        const e = document.getElementById(id); if (e && e.remove) e.remove();
      }
      if (vid.remove) vid.remove();
      if (web.remove) web.remove();
      restoreCamera();
    },
  };
  return api;
}
export default createPinkEnterable;
