// Sky/Planets/Cloud-Boxes V43 (Herschel Gap inclined ringlet +
// cloud-box 14-reflection bow antisolar, Pope Dec 30) additive
// on V3-V42. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR/smoothness.
// Audit: V42 WIRED by surgeon since last cycle (modules/sky-v42.js
// + exact byte-copy modules/sky/sky-planets-v42.js, cmp-verified
// this cycle; index imports sky-v42, 252,815 B; manifest v42
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes/Bond/Huygens, but the HERSCHEL GAP
// was still unmarked: gap 118,188-118,284 km tau~0, Herschel
// Ringlet 118,234-118,263 km (~29 km, tau~0.1, eccentric AND
// inclined, pericenters/nodes not aligned), inner gap edge highly
// eccentric with >=7 ILR-type normal modes, outer edge eccentric
// with 4 OLR-type modes + secondary m=1 mode near B-ring-edge
// pattern speed (PDS Rings table; Hedman et al. Cassini Division
// architecture; French et al. noncircular features III).
// V43: ONE disc 1.940R-1.985R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 13 over V42
// Huygens 12: Cassini plateau bands, dark cleared Herschel lane
// (width exaggerated, labelled) with 7-mode scalloped inner edge
// and 4-mode + m=1 outer edge, FAINT eccentric inclined ringlet
// (tau 0.1, far fainter than Huygens tau1-2; e/inclination
// exaggerated labelled, brightness varies along length at nodes).
// Cloud bows stopped at tridenary (V42): 14 internal reflections.
// Angle computed phi_k (k=14, stationary alpha 86.62deg yellow):
// ANTISOLAR ~21.57deg yellow (red 23.89deg OUTER n=1.33141,
// violet 5.03deg INNER n=1.34451 -- dispersion ~18.9deg, very
// broad/faint, inside the primary bow), <=1% primary.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), antisolar centre (no sunward shift), footprint
// x0.565 vs primary x1.10 at 42deg, ground y=0.25, renderOrder
// 20 over V42 tridenary 19. Procedural, depthWrite off, fog off.
// Moved: 0. Usage: SkyPlanetsV43.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V42
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];}
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);}
function elongate(sinEl,R,h){
 const s=Math.max(0.05,Math.min(1,sinEl));
 const cot=Math.sqrt(1-s*s)/s;
 const stretch=Math.min(3.2,1+0.32*cot*0.55);
 const penumbra=0.00465*(h/s);
 const soft=Math.min(0.85,Math.max(0.18,(penumbra+0.6)/(R*stretch)));
 const alpha=0.30*(1-Math.exp(-R/5))*Math.exp(-h/170)/Math.sqrt(stretch);
 return {stretch:stretch,soft:soft,alpha:alpha,cot:cot};}
function worldOf(o){
 let x=o.position?o.position.x:0,y=o.position?o.position.y:0,
     z=o.position?o.position.z:0;
 let sx=o.scale?o.scale.x:1,sy=o.scale?o.scale.y:1,sz=o.scale?o.scale.z:1;
 let p=o.parent;
 while(p){
  const psx=p.scale?p.scale.x:1,psy=p.scale?p.scale.y:1,psz=p.scale?p.scale.z:1;
  x=(p.position?p.position.x:0)+x*psx;
  y=(p.position?p.position.y:0)+y*psy;
  z=(p.position?p.position.z:0)+z*psz;
  sx*=psx;sy*=psy;sz*=psz;p=p.parent;}
 return {x:x,y:y,z:z,sx:sx,sy:sy,sz:sz};}


// Herschel facts (PDS Rings table; Hedman 2010; French 2016):
// gap 118,188-118,284 km tau~0, ringlet 118,234-118,263 km
// tau~0.1 eccentric+inclined, inner edge >=7 ILR modes,
// outer edge 4 OLR modes + secondary m=1.
const HERSCHEL={gapInnerKm:118188,gapOuterKm:118284,
 ringletInnerKm:118234,ringletOuterKm:118263,ringletKm:29,
 ringletCentreKm:118248.5,tau:0.1,innerModes:7,outerModes:4,
 innerR:1.940,outerR:1.985};
function herschelRingletR(theta,t){
 // eccentric centreline (e exaggerated labelled) + small
 // mode ripple; inclination handled in vertex z + brightness
 const th=theta||0,tt=t||0,f=th-tt*0.04;
 return (HERSCHEL.ringletCentreKm/60268)*(1-0.004*Math.cos(f))
   +0.0005*Math.cos(7*th-tt*0.09);}
function herschelDensity(rRatio,theta,t){
 if(rRatio<HERSCHEL.innerR||rRatio>HERSCHEL.outerR)return 0;
 const th=theta||0,tt=t||0,f=th-tt*0.04;
 let d=0.12; // Cassini Division background tau 0-0.2
 d+=0.20/(1+Math.exp((rRatio-1.958)/0.002)); // inner plateau band
 d+=0.20/(1+Math.exp(-(rRatio-1.966)/0.002)); // outer plateau band
 d+=0.05*Math.max(0,Math.sin((rRatio-1.940)*850)); // plateau striping proxy
 // dark cleared Herschel lane, edges scalloped by normal modes:
 // inner edge 7 ILR modes, outer edge 4 OLR modes + m=1 secondary
 const laneIn=1.9585+0.0006*Math.cos(7*th-tt*0.09);
 const laneOut=1.9655+0.0005*Math.cos(4*th+tt*0.06)
              +0.0004*Math.cos(th-tt*0.03);
 const lane=1/(1+Math.exp(-(rRatio-laneIn)/0.0010))*
            1/(1+Math.exp((rRatio-laneOut)/0.0010));
 d*=(1-0.92*lane); d+=0.01*lane;
 // faint eccentric inclined Herschel ringlet tau~0.1
 // (amplitude exaggerated labelled, still << Huygens 1.20),
 // brightness varies along length (node crossing proxy)
 const rc=herschelRingletR(th,tt);
 const width=0.0014*(1-0.35*Math.cos(f));
 const node=0.70+0.30*Math.cos(th-tt*0.03);
 d+=0.28*node*Math.exp(-Math.pow((rRatio-rc)/width,2));
 return d;}
// 14-reflection bow: antisolar ~21.57deg yellow
// (red 23.89 outer, violet 5.03 inner), broad/faint.
const FOURTEEN={radiusDeg:21.57,redDeg:23.89,violetDeg:5.03,
 reflections:14,brightness:0.01,sunCentred:false,redInner:false,
 inSunGlare:false,footprint:1.10*21.57/42};
function fourteenRadiusDeg(){return FOURTEEN.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function fourteenColour(r){
 // r=1 at yellow centre; broad band, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.38,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-1.108)/0.09,2)); // red OUTER 23.89/21.57
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-0.233)/0.10,2)); // violet INNER 5.03/21.57
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' float th=atan(position.y,position.x);',
 ' float rr0=length(position.xy)/uR;',
 ' float wave=exp(-pow((rr0-1.962)/0.003,2.0));',   // Herschel ringlet zone
 ' vec3 p=position;',
 ' p.z+=sin(th-uTime*0.03)*0.004*uR*wave;',          // inclined ringlet plane, exaggerated labelled
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}'].join('\n');
const HERSCHEL_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.940||rr>1.985)discard;',                // Herschel zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float f=theta-uTime*0.04;',
 ' float dens=0.12;',                               // Cassini Division background
 ' dens+=0.20/(1.0+exp((rr-1.958)/0.002));',       // inner plateau band
 ' dens+=0.20/(1.0+exp(-(rr-1.966)/0.002));',      // outer plateau band
 ' dens+=0.05*max(0.0,sin((rr-1.940)*850.0));',    // plateau striping proxy
 ' float laneIn=1.9585+0.0006*cos(7.0*theta-uTime*0.09);',   // 7 ILR modes inner edge
 ' float laneOut=1.9655+0.0005*cos(4.0*theta+uTime*0.06)+0.0004*cos(theta-uTime*0.03);', // 4 OLR + m1
 ' float lane=1.0/(1.0+exp(-(rr-laneIn)/0.0010))*1.0/(1.0+exp((rr-laneOut)/0.0010));',
 ' dens*=(1.0-0.92*lane);dens+=0.01*lane;',         // cleared Herschel lane, tau~0
 ' float rc=1.9620*(1.0-0.004*cos(f))+0.0005*cos(7.0*theta-uTime*0.09);', // eccentric, e exaggerated labelled
 ' float width=0.0014*(1.0-0.35*cos(f));',          // breathing width
 ' float node=0.70+0.30*cos(theta-uTime*0.03);',    // inclined brightness along length
 ' dens+=0.28*node*exp(-pow((rr-rc)/width,2.0));',  // faint Herschel ringlet tau0.1
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.88,0.89,0.95),tint,0.08);',
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FOURTEEN_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.38,2.0));',      // 14-reflection ~21.57deg antisolar, broad
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-1.108)/0.09,2.0));',     // red OUTER edge 23.89deg
 ' col.b+=0.05*exp(-pow((r-0.233)/0.10,2.0));',     // violet INNER edge 5.03deg
 ' col=mix(col,col*tint*1.6,0.05);',
 ' float alpha=clamp(uAlpha*edge*max(col.r,max(col.g,col.b))*2.2,0.0,0.70);',
 ' if(alpha<0.004)discard;',
 ' gl_FragColor=vec4(col*2.6,alpha);}'].join('\n');
function hasSkyTag(o){
 if(!o||!o.userData)return false;
 return Object.keys(o.userData).some(k=>/^skyV\d+$/.test(k));}
function isRingedPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=8&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false;
 if(o.material&&o.material.transparent)return false;
 if(hasSkyTag(o))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV43 Herschel Gap ringlet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,herschelDiscs:0,cloudLobes:0,fourteenBows:0,positionsMoved:0};
 let herschelDiscs=0,fourteenBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:HERSCHEL_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*HERSCHEL.innerR,R*HERSCHEL.outerR,220,1),mat);
  disc.name='SkyV43 Herschel Gap ringlet';disc.frustumCulled=false;
  disc.renderOrder=13; // above V42 Huygens 12
  if(disc.userData)disc.userData.skyV43=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});herschelDiscs++;});
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.worldR>=1.2&&s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const sinEl=sunSinEl(),az=downSunAzimuth();
 if(THREE.PlaneGeometry)sized.slice(0,24).forEach((s,ci)=>{
  const g=elongate(sinEl,s.worldR,s.w.y);
  const off=shadowOffset(s.w.y);
  const extra=(g.stretch-1)*s.worldR*0.5;
  // 14-reflection bow is ANTISOLAR ~21.57deg, inside primary:
  // centre stays on cloud shadow (no sunward shift, labelled)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+43.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:FOURTEEN_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-17;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV43 fourteen bow antisolar';bow.frustumCulled=false;
  bow.renderOrder=20; // above V42 tridenary 19
  if(bow.userData)bow.userData.skyV43=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*FOURTEEN.footprint;
  const minor=s.worldR*1.25*FOURTEEN.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.25-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});fourteenBows++;});
 return {planets:Math.min(planets.length,12),herschelDiscs:herschelDiscs,
  cloudLobes:sized.length,fourteenBows:fourteenBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV43={enhance:enhance,tick:tick,HERSCHEL:HERSCHEL,
 herschelDensity:herschelDensity,herschelRingletR:herschelRingletR,
 FOURTEEN:FOURTEEN,fourteenRadiusDeg:fourteenRadiusDeg,
 dropletRadius:dropletRadius,fourteenColour:fourteenColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},HERSCHEL_FRAG:HERSCHEL_FRAG,
 FOURTEEN_FRAG:FOURTEEN_FRAG};
})(typeof window!=='undefined'?window:globalThis);
