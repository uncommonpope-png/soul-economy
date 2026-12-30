// Sky/Planets/Cloud-Boxes V47 (Laplace Gap complex lane +
// cloud-box 18-reflection bow antisolar, Pope Dec 30) additive
// on V3-V46. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR/smoothness.
// Audit: V46 WIRED by surgeon since last cycle (modules/sky-v46.js
// + exact byte-copy modules/sky/sky-planets-v46.js, cmp-verified
// this cycle; index imports sky-v46, 259,996 B; manifest v46
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes/Bond/Huygens/Herschel/Russell/
// Jeffreys/Kuiper, but the LAPLACE GAP was still unmarked: gap
// 119,845-120,086 km tau~0 (PDS Rings table; USGS 119,848-120,086,
// 238 km, named for Pierre-Simon Laplace), one of the three
// Cassini-Division gaps WITH dense ringlets: Laplace Ringlet
// 120,037-120,078 km tau~1 hugging the outer edge, inner edge
// eccentric (mean 119,845.2 km, sd 2.6 km), BOTH gap edges
// eccentric with very similar pericenter longitudes and apsidal
// precession rates despite 241 km separation (French et al. 2016;
// Hedman et al. 2010) -- unlike the five ringlet-free gaps whose
// outer edges are circular. Plus the dusty heliotropic Charming
// Ringlet R/2006 S3 ~119,940 km, peak tau 1e-3, displaced sunward
// at sub-solar longitude, inner shelf after 2010 (Hedman &
// Bridges 2021). V47: ONE disc 1.982R-2.000R CHILD of each ringed
// planet (R>=8, cap 12), V13 exact seeded tilt, renderOrder 17
// over V46 Kuiper 16: Cassini plateau bands, dark cleared Laplace
// lane (width exaggerated, labelled) with BOTH edges eccentric in
// shared phase, dense bright ringlet near the outer edge, and a
// faint heliotropic dusty ringlet mid-gap with inner shelf.
// Cloud bows stopped at 17 reflections (V46): 18 internal
// reflections. Angle computed phi_k (k=18, stationary alpha
// 87.34deg yellow, phi_k mod 360 = 130.29deg, back-scattered):
// ANTISOLAR ~49.71deg yellow (red 52.66deg OUTER n=1.33141,
// violet 28.73deg INNER n=1.34451 -- dispersion ~23.9deg, very
// broad/faint), <=1% primary. Just outside the secondary bow
// zone, red-out like the primary but far broader.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), antisolar centre on cloud shadow (no sunward
// shift), footprint x1.302 vs primary x1.10 at 42deg, ground
// y=0.29, renderOrder 24 over V46 seventeen 23. Procedural,
// depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV47.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V46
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

// Laplace facts (PDS Rings table; Hedman et al. 2010;
// French et al. 2016; Hedman & Bridges 2021):
// gap 119845-120086 km tau~0, dense ringlet 120037-120078
// tau~1 near outer edge, BOTH edges eccentric shared phase,
// dusty Charming ringlet ~119940 km tau 1e-3 heliotropic.
const LAPLACE={gapInnerKm:119845,gapOuterKm:120086,gapKm:241,
 centreKm:119967,tau:0,hasRinglet:true,
 ringletInnerKm:120037,ringletOuterKm:120078,ringletTau:1,
 charmingKm:119940,charmingTau:0.001,innerSdKm:2.6,
 bothEdgesEccentric:true,innerR:1.982,outerR:2.000};
function laplaceInnerEdgeR(theta,t){
 // eccentric inner edge, apsidal precession proxy (exaggerated)
 const th=theta||0,tt=t||0;
 return 1.9888+0.0004*Math.cos(th-tt*0.031);}
function laplaceOuterEdgeR(theta,t){
 // outer edge ALSO eccentric, SAME phase as inner (shared
 // pericenter longitude + precession, French et al. 2016)
 const th=theta||0,tt=t||0;
 return 1.9962+0.0004*Math.cos(th-tt*0.031);}
function laplaceRingletCentreR(theta,t){
 // dense ringlet hugging outer edge, eccentric with the gap
 const th=theta||0,tt=t||0;
 return 1.9950+0.0004*Math.cos(th-tt*0.031);}
function charmingCentreR(theta){
 // heliotropic dusty ringlet: farther out at sub-solar
 // longitude (theta=0 proxy for sun direction, labelled)
 const th=theta||0;
 return 1.9912+0.0005*Math.cos(th);}
function laplaceDensity(rRatio,theta,t){
 if(rRatio<LAPLACE.innerR||rRatio>LAPLACE.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.12; // Cassini Division background tau 0-0.2
 d+=0.20/(1+Math.exp((rRatio-1.986)/0.0015)); // inner plateau band
 d+=0.20/(1+Math.exp(-(rRatio-1.998)/0.0015)); // outer plateau band
 d+=0.05*Math.max(0,Math.sin((rRatio-1.982)*900)); // plateau striping proxy
 // dark cleared Laplace lane, width exaggerated labelled:
 // BOTH edges eccentric in shared phase
 const laneIn=laplaceInnerEdgeR(th,tt);
 const laneOut=laplaceOuterEdgeR(th,tt);
 const lane=1/(1+Math.exp(-(rRatio-laneIn)/0.00025))*
            1/(1+Math.exp((rRatio-laneOut)/0.00025));
 d*=(1-0.98*lane); d+=0.002*lane; // tau~0 cleared lane
 // dense Laplace ringlet tau~1 near outer edge (exaggerated width)
 const rc=laplaceRingletCentreR(th,tt);
 d+=0.95*Math.exp(-Math.pow((rRatio-rc)/0.0006,2));
 // faint heliotropic Charming ringlet tau 1e-3 (exaggerated)
 // + inner shelf of material seen after 2010
 const cc=charmingCentreR(th);
 d+=0.06*Math.exp(-Math.pow((rRatio-cc)/0.0004,2));
 d+=0.02*Math.exp(-Math.pow((rRatio-(cc-0.0012))/0.0008,2));
 return d;}
// 18-reflection bow: antisolar ~49.71deg yellow
// (red 52.66 outer, violet 28.73 inner), broad/faint.
const EIGHTEEN={radiusDeg:49.71,redDeg:52.66,violetDeg:28.73,
 reflections:18,brightness:0.01,sunCentred:false,redInner:false,
 inSunGlare:false,footprint:1.10*49.71/42};
function eighteenRadiusDeg(){return EIGHTEEN.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function eighteenColour(r){
 // r=1 at yellow centre; broad band, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.46,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-1.059)/0.09,2)); // red OUTER 52.66/49.71
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-0.578)/0.12,2)); // violet INNER 28.73/49.71
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const LAPLACE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.982||rr>2.000)discard;',                // Laplace zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.12;',                               // Cassini Division background
 ' dens+=0.20/(1.0+exp((rr-1.986)/0.0015));',      // inner plateau band
 ' dens+=0.20/(1.0+exp(-(rr-1.998)/0.0015));',     // outer plateau band
 ' dens+=0.05*max(0.0,sin((rr-1.982)*900.0));',    // plateau striping proxy
 ' float laneIn=1.9888+0.0004*cos(theta-uTime*0.031);', // eccentric precessing inner edge
 ' float laneOut=1.9962+0.0004*cos(theta-uTime*0.031);', // outer edge ALSO eccentric, same phase
 ' float lane=1.0/(1.0+exp(-(rr-laneIn)/0.00025))*1.0/(1.0+exp((rr-laneOut)/0.00025));',
 ' dens*=(1.0-0.98*lane);dens+=0.002*lane;',        // cleared Laplace lane tau~0
 ' float rc=1.9950+0.0004*cos(theta-uTime*0.031);', // dense ringlet centre near outer edge
 ' dens+=0.95*exp(-pow((rr-rc)/0.0006,2.0));',      // Laplace ringlet tau~1
 ' float cc=1.9912+0.0005*cos(theta);',             // heliotropic Charming ringlet, sunward-displaced
 ' dens+=0.06*exp(-pow((rr-cc)/0.0004,2.0));',      // dusty tau 1e-3 exaggerated labelled
 ' dens+=0.02*exp(-pow((rr-(cc-0.0012))/0.0008,2.0));', // post-2010 inner shelf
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
const EIGHTEEN_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.90,1.90-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.46,2.0));',      // 18-reflection ~49.71deg antisolar, broad
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-1.059)/0.09,2.0));',     // red OUTER edge 52.66deg
 ' col.b+=0.05*exp(-pow((r-0.578)/0.12,2.0));',     // violet INNER edge 28.73deg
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV47 Laplace Gap lane')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,laplaceDiscs:0,cloudLobes:0,eighteenBows:0,positionsMoved:0};
 let laplaceDiscs=0,eighteenBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:LAPLACE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*LAPLACE.innerR,R*LAPLACE.outerR,220,1),mat);
  disc.name='SkyV47 Laplace Gap lane';disc.frustumCulled=false;
  disc.renderOrder=17; // above V46 Kuiper 16
  if(disc.userData)disc.userData.skyV47=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});laplaceDiscs++;});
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
  // 18-reflection bow is ANTISOLAR ~49.71deg: centre stays
  // on cloud shadow (no sunward shift, labelled)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+47.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:EIGHTEEN_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-21;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV47 eighteen bow antisolar';bow.frustumCulled=false;
  bow.renderOrder=24; // above V46 seventeen 23
  if(bow.userData)bow.userData.skyV47=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*EIGHTEEN.footprint;
  const minor=s.worldR*1.25*EIGHTEEN.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.29-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});eighteenBows++;});
 return {planets:Math.min(planets.length,12),laplaceDiscs:laplaceDiscs,
  cloudLobes:sized.length,eighteenBows:eighteenBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV47={enhance:enhance,tick:tick,LAPLACE:LAPLACE,
 laplaceDensity:laplaceDensity,laplaceInnerEdgeR:laplaceInnerEdgeR,
 laplaceOuterEdgeR:laplaceOuterEdgeR,
 laplaceRingletCentreR:laplaceRingletCentreR,
 charmingCentreR:charmingCentreR,
 EIGHTEEN:EIGHTEEN,eighteenRadiusDeg:eighteenRadiusDeg,
 dropletRadius:dropletRadius,eighteenColour:eighteenColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},LAPLACE_FRAG:LAPLACE_FRAG,
 EIGHTEEN_FRAG:EIGHTEEN_FRAG};
})(typeof window!=='undefined'?window:globalThis);
