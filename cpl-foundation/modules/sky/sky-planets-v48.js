// Sky/Planets/Cloud-Boxes V48 (Bessel Gap empty lane +
// cloud-box 19-reflection bow antisolar, Pope Dec 30) additive
// on V3-V47. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR/smoothness.
// Audit: V47 WIRED by surgeon since last cycle (modules/sky-v47.js
// + exact byte-copy modules/sky/sky-planets-v47.js, cmp-verified
// this cycle; index imports sky-v47, 261,927 B; manifest v47
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes/Bond/Huygens/Herschel/Russell/
// Jeffreys/Kuiper/Laplace, but the BESSEL GAP was still unmarked:
// gap 120,231-120,244 km tau~0 (PDS Rings table; USGS
// 120,236-120,246, 10 km, named for Friedrich Bessel), one of
// the five ringlet-free Cassini-Division gaps -- NO dense
// ringlet, empty is the look (contrast Laplace/Huygens/Herschel).
// Inner edge eccentric (mean 120,231.3 km, sd 1.6 km, ae~2 km,
// smallest of the eccentric inner edges; Hedman et al. 2010),
// outer edge sharp CIRCULAR (mean 120,243.6 km, sd 1.0 km,
// circular to within ~1 km like the other ringlet-free gaps).
// V48: ONE disc 1.990R-2.008R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 18 over
// V47 Laplace 17: Cassini plateau bands, dark cleared Bessel
// lane (width exaggerated, labelled) with eccentric precessing
// inner edge and sharp circular outer edge (no theta term).
// Cloud bows stopped at 18 reflections (V47): 19 internal
// reflections. Angle computed phi_k (k=19, stationary alpha
// 87.47deg yellow n=1.333, phi_k mod 360 = 213.21deg,
// back-scattered): ANTISOLAR ~33.21deg yellow (red 30.11deg
// INNER n=1.33141, violet 55.30deg OUTER n=1.34451 --
// dispersion ~25.2deg, very broad/faint), <=1% primary.
// Inside the primary bow zone, red-in like the secondary but
// far broader.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), antisolar centre on cloud shadow (no sunward
// shift), footprint x0.870 vs primary x1.10 at 42deg, ground
// y=0.30, renderOrder 25 over V47 eighteen 24. Procedural,
// depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV48.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V47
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

// Bessel facts (PDS Rings table; Hedman et al. 2010):
// gap 120231-120244 km tau~0, NO ringlet (one of five
// ringlet-free Cassini gaps), inner edge eccentric
// mean 120231.3 km sd 1.6 km ae~2 km, outer edge circular
// mean 120243.6 km sd 1.0 km.
const BESSEL={gapInnerKm:120231,gapOuterKm:120244,gapKm:13,
 centreKm:120241,tau:0,hasRinglet:false,
 innerMeanKm:120231.3,innerSdKm:1.6,innerAeKm:2,
 outerMeanKm:120243.6,outerSdKm:1.0,outerCircular:true,
 innerR:1.990,outerR:2.008};
function besselInnerEdgeR(theta,t){
 // eccentric inner edge, apsidal precession proxy (exaggerated)
 const th=theta||0,tt=t||0;
 return 1.9968+0.00035*Math.cos(th-tt*0.033);}
function besselOuterEdgeR(){
 // sharp CIRCULAR outer edge: constant, no theta term
 // (ringlet-free gaps circular to within ~1 km)
 return 2.0012;}
function besselDensity(rRatio,theta,t){
 if(rRatio<BESSEL.innerR||rRatio>BESSEL.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.12; // Cassini Division background tau 0-0.2
 d+=0.20/(1+Math.exp((rRatio-1.994)/0.0015)); // inner plateau band
 d+=0.20/(1+Math.exp(-(rRatio-2.005)/0.0015)); // outer plateau band
 d+=0.05*Math.max(0,Math.sin((rRatio-1.990)*900)); // plateau striping proxy
 // dark cleared Bessel lane, width exaggerated labelled:
 // eccentric inner edge, circular outer edge, NO ringlet
 const laneIn=besselInnerEdgeR(th,tt);
 const laneOut=besselOuterEdgeR();
 const lane=1/(1+Math.exp(-(rRatio-laneIn)/0.00025))*
            1/(1+Math.exp((rRatio-laneOut)/0.00025));
 d*=(1-0.98*lane); d+=0.002*lane; // tau~0 cleared lane, empty
 return d;}
// 19-reflection bow: antisolar ~33.21deg yellow
// (red 30.11 inner, violet 55.30 outer), broad/faint.
const NINETEEN={radiusDeg:33.21,redDeg:30.11,violetDeg:55.30,
 reflections:19,brightness:0.01,sunCentred:false,redInner:true,
 inSunGlare:false,footprint:1.10*33.21/42};
function nineteenRadiusDeg(){return NINETEEN.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function nineteenColour(r){
 // r=1 at yellow centre; broad band, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.48,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-0.907)/0.09,2)); // red INNER 30.11/33.21
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-1.665)/0.14,2)); // violet OUTER 55.30/33.21
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const BESSEL_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.990||rr>2.008)discard;',                // Bessel zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.12;',                               // Cassini Division background
 ' dens+=0.20/(1.0+exp((rr-1.994)/0.0015));',      // inner plateau band
 ' dens+=0.20/(1.0+exp(-(rr-2.005)/0.0015));',     // outer plateau band
 ' dens+=0.05*max(0.0,sin((rr-1.990)*900.0));',    // plateau striping proxy
 ' float laneIn=1.9968+0.00035*cos(theta-uTime*0.033);', // eccentric precessing inner edge
 ' float laneOut=2.0012;',                         // sharp CIRCULAR outer edge, no theta term
 ' float lane=1.0/(1.0+exp(-(rr-laneIn)/0.00025))*1.0/(1.0+exp((rr-laneOut)/0.00025));',
 ' dens*=(1.0-0.98*lane);dens+=0.002*lane;',        // cleared Bessel lane tau~0, NO ringlet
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
const NINETEEN_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.90,1.90-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.48,2.0));',      // 19-reflection ~33.21deg antisolar, broad
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-0.907)/0.09,2.0));',     // red INNER edge 30.11deg
 ' col.b+=0.05*exp(-pow((r-1.665)/0.14,2.0));',     // violet OUTER edge 55.30deg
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV48 Bessel Gap lane')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,besselDiscs:0,cloudLobes:0,nineteenBows:0,positionsMoved:0};
 let besselDiscs=0,nineteenBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:BESSEL_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*BESSEL.innerR,R*BESSEL.outerR,220,1),mat);
  disc.name='SkyV48 Bessel Gap lane';disc.frustumCulled=false;
  disc.renderOrder=18; // above V47 Laplace 17
  if(disc.userData)disc.userData.skyV48=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});besselDiscs++;});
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
  // 19-reflection bow is ANTISOLAR ~33.21deg: centre stays
  // on cloud shadow (no sunward shift, labelled)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+48.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:NINETEEN_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-22;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV48 nineteen bow antisolar';bow.frustumCulled=false;
  bow.renderOrder=25; // above V47 eighteen 24
  if(bow.userData)bow.userData.skyV48=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*NINETEEN.footprint;
  const minor=s.worldR*1.25*NINETEEN.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.30-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});nineteenBows++;});
 return {planets:Math.min(planets.length,12),besselDiscs:besselDiscs,
  cloudLobes:sized.length,nineteenBows:nineteenBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV48={enhance:enhance,tick:tick,BESSEL:BESSEL,
 besselDensity:besselDensity,besselInnerEdgeR:besselInnerEdgeR,
 besselOuterEdgeR:besselOuterEdgeR,
 NINETEEN:NINETEEN,nineteenRadiusDeg:nineteenRadiusDeg,
 dropletRadius:dropletRadius,nineteenColour:nineteenColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},BESSEL_FRAG:BESSEL_FRAG,
 NINETEEN_FRAG:NINETEEN_FRAG};
})(typeof window!=='undefined'?window:globalThis);
