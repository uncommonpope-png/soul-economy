// Sky/Planets/Cloud-Boxes V6 (horizon planets cycle, Pope Dec 30) — additive on top of V3+V4+V5.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit this cycle: the two horizon bodies V3 excluded are still flat MeshBasicMaterial discs —
// 'Left Horizon Crown Planet' r32 (-92,48,-155) 0x3355ff + ring, 'Right Distant Rose Moon' r18
// (92,58,-210) 0xff77cc. No texture, no light response, no pulse: dead discs on a living sky.
// V6 keeps exact name/position/radius/color identity and gives each a procedural PBR surface
// (banded gas giant / cratered rose moon, bump+roughness from the same field), a fresnel
// atmosphere shell child at 1.09R, and a slow emissive/aura/ring pulse in tick().
// The crown ring is a separate scene torus at the planet's exact position; it is matched by
// position+geometry, never moved, and gets banded alpha + opacity pulse.
// Usage: SkyPlanetsV6.enhance(THREE, scene); SkyPlanetsV6.tick(time) in the animate loop.
(function(global){
'use strict';
const TARGETS={'Left Horizon Crown Planet':{bands:true,seed:6101},
               'Right Distant Rose Moon':{bands:false,seed:6202}};
let pulsing=[]; // {mat,base,amp,phase,kind}
function seeded(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function hexCss(THREE,c){return '#'+new THREE.Color(c).getHexString? '#'+new THREE.Color(c).getHexString():'#88ddff';}
function surfaceTex(THREE,seed,baseCss,bands){
 if(typeof document==='undefined')return null;
 const S=512,c=document.createElement('canvas');c.width=S;c.height=S/2;
 const x=c.getContext('2d'),r=seeded(seed);
 x.fillStyle=baseCss;x.fillRect(0,0,S,S/2);
 if(bands){ // gas-giant latitude belts, wobbled so they storm instead of ruler-straight
  for(let i=0;i<30;i++){const y=(i/30)*S/2,h=3+r()*14;
   x.globalAlpha=.12+r()*.30;x.fillStyle=r()>.45?'#ffffff':'#0a1030';
   x.beginPath();for(let px=0;px<=S;px+=16)x.lineTo(px,y+Math.sin(px*.018+i*1.7)*5);
   x.lineTo(S,y+h);x.lineTo(0,y+h);x.fill();}
  // great-spot storm oval
  x.globalAlpha=.5;x.fillStyle='#ffd7f2';x.beginPath();
  x.ellipse(S*.68,S*.34,34,13,0,0,7);x.fill();
 }else{ // cratered rose moon: soft mottling + crater rims
  for(let i=0;i<900;i++){x.globalAlpha=.05+r()*.16;
   x.fillStyle=r()>.5?'#ffffff':'#7a1f4d';
   const px=r()*S,py=r()*S/2,rad=2+r()*22;
   x.beginPath();x.ellipse(px,py,rad*1.6,rad*.7,r()*.6-.3,0,7);x.fill();}
  for(let i=0;i<90;i++){const px=r()*S,py=r()*S/2,rad=3+r()*11;
   x.globalAlpha=.35;x.strokeStyle='#fff0f8';x.lineWidth=1.4;
   x.beginPath();x.arc(px,py,rad,0,7);x.stroke();
   x.globalAlpha=.22;x.fillStyle='#5c1438';x.beginPath();x.arc(px,py,rad*.8,0,7);x.fill();}
 }
 // wrap seam: copy left strip to right
 x.globalAlpha=1;x.drawImage(c,0,0,32,S/2,S-32,0,32,S/2);
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=8;return t;}
function roughTex(THREE,seed){
 if(typeof document==='undefined')return null;
 const S=256,c=document.createElement('canvas');c.width=S;c.height=S/2;
 const x=c.getContext('2d'),r=seeded(seed);
 x.fillStyle='#b4b4b4';x.fillRect(0,0,S,S/2);
 for(let i=0;i<1400;i++){const v=90+r()*140|0;x.globalAlpha=.25;
  x.fillStyle='rgb('+v+','+v+','+v+')';
  x.beginPath();x.ellipse(r()*S,r()*S/2,3+r()*28,2+r()*8,0,0,7);x.fill();}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t;}
function ringTex(THREE,seed){
 if(typeof document==='undefined')return null;
 const S=256,c=document.createElement('canvas');c.width=S;c.height=16;
 const x=c.getContext('2d'),r=seeded(seed);
 for(let px=0;px<S;px++){const u=px/S;
  let a=.55+.45*Math.sin(u*40+r()*.4);           // fine grooves
  if(u>.58&&u<.66)a*=.12;                        // Cassini-like gap
  a*=Math.min(1,Math.min(u,1-u)*8);             // fade both edges
  x.fillStyle='rgba(255,255,255,'+Math.max(0,a).toFixed(3)+')';
  x.fillRect(px,0,1,16);}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t;}
function atmoMat(THREE,colorHex){
 const u={uColor:{value:new THREE.Color(colorHex)},uPulse:{value:1}};
 pulsing.push({mat:{uniforms:u},base:1,amp:.18,phase:0,kind:'uniform'});
 return new THREE.ShaderMaterial({uniforms:u,transparent:true,
  blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide,fog:false,
  vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);'+
   'vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform vec3 uColor;uniform float uPulse;varying vec3 vN;varying vec3 vW;'+
   'void main(){vec3 V=normalize(cameraPosition-vW);'+
   'float fr=pow(1.0-abs(dot(V,normalize(vN))),3.0);'+
   'gl_FragColor=vec4(uColor,fr*0.85*uPulse);}' });}
function enhance(THREE,scene){
 let planets=0,rings=0,auras=0;
 const targets=[];scene.traverse(o=>{if(o&&o.isMesh)targets.push(o);});
 const crownPos=[];
 targets.forEach(o=>{
  const spec=TARGETS[o.name];
  if(!spec||(o.userData&&o.userData.skyV6))return;
  if(o.userData)o.userData.skyV6=1;
  const R=o.geometry&&o.geometry.parameters&&o.geometry.parameters.radius;
  const color=o.material&&o.material.color!=null?o.material.color:0x88ddff;
  const map=surfaceTex(THREE,spec.seed,hexCss(THREE,color),spec.bands);
  o.material=new THREE.MeshStandardMaterial({map:map,
   bumpMap:map,bumpScale:spec.bands?0.6:1.4,
   roughnessMap:roughTex(THREE,spec.seed+9),
   roughness:spec.bands?0.62:0.88,metalness:0,
   emissive:new THREE.Color(color),emissiveMap:map,emissiveIntensity:0.42,fog:false});
  pulsing.push({mat:o.material,base:0.42,amp:0.13,phase:planets*1.9,kind:'emissive'});
  if(R&&THREE.SphereGeometry)o.geometry=new THREE.SphereGeometry(R,96,64); // same radius, smoother
  // existing aura child: keep exact size/color, pulse its opacity in sync
  (o.children||[]).forEach(k=>{
   if(k&&k.isMesh&&k.material&&k.material.transparent&&k.material.opacity!=null){
    if(k.userData)k.userData.skyV6=1;
    pulsing.push({mat:k.material,base:k.material.opacity,amp:k.material.opacity*0.45,
                  phase:planets*1.9,kind:'opacity'});auras++;}});
  // fresnel atmosphere shell child (follows the body's existing spin, moves nothing)
  if(R){const auraColor=(o.children&&o.children[0]&&o.children[0].material&&
        o.children[0].material.color!=null)?o.children[0].material.color:color;
   const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.09,64,48),atmoMat(THREE,auraColor));
   shell.name=o.name+' atmosphere';if(shell.userData)shell.userData.skyV6=1;
   o.add(shell);}
  if(spec.bands)crownPos.push(o.position);
  planets++;});
 // crown ring: unnamed torus at the crown planet's exact position — band + pulse, never moved
 targets.forEach(o=>{
  if(o.userData&&o.userData.skyV6)return;
  if(!o.geometry||o.geometry.type!=='TorusGeometry')return;
  const atCrown=crownPos.some(p=>Math.abs(o.position.x-p.x)<0.01&&
   Math.abs(o.position.y-p.y)<0.01&&Math.abs(o.position.z-p.z)<0.01);
  if(!atCrown)return;
  if(o.userData)o.userData.skyV6=1;
  const alpha=ringTex(THREE,6303);
  if(alpha&&o.material){o.material.alphaMap=alpha;o.material.transparent=true;
   o.material.needsUpdate=true;}
  if(o.material&&o.material.opacity!=null)
   pulsing.push({mat:o.material,base:o.material.opacity,amp:o.material.opacity*0.35,
                 phase:0,kind:'opacity'});
  rings++;});
 return {planets,rings,auras,positionsMoved:0};}
function tick(t){pulsing.forEach(p=>{
 const v=p.base+p.amp*Math.sin(t*0.55+p.phase);
 if(p.kind==='emissive')p.mat.emissiveIntensity=v;
 else if(p.kind==='opacity')p.mat.opacity=Math.max(0.02,v);
 else if(p.kind==='uniform')p.mat.uniforms.uPulse.value=v;});}
global.SkyPlanetsV6={enhance,tick};
})(typeof window!=='undefined'?window:globalThis);
