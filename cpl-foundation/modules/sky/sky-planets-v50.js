// Sky/Planets/Cloud-Boxes V50 (A-ring inner edge ramp +
// cloud-box 21-reflection bow sunward, Pope Dec 30) additive
// on V3-V49. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR/smoothness.
// Audit: V49 WIRED by surgeon since last cycle (modules/sky-v49.js
// + exact byte-copy modules/sky/sky-planets-v49.js; index imports
// sky-v49, 265,808 B; manifest v49 status wired). All eight
// Cassini-Division gaps now marked, but the A-RING INNER EDGE
// itself was still unmarked: Cassini Division 117,580-122,170 km
// tau 0.05-0.15, A ring 122,170-136,775 km (2.027-2.269R)
// tau 0.4-1.0, albedo 0.4-0.6 (NASA fact sheet; PDS table
// 122,050-136,770). Cassini views: smooth region leading up to
// A ring grows brighter toward it, rich structure at merge,
// A-ring opacity most pronounced / densest near inner edge.
// V50: ONE disc 2.010R-2.045R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 20 over
// V49 Barnard 19: Cassini smooth brightening ramp, sharp
// A-edge step at 2.027R, dense inner-A band tau~0.9 easing
// outward, fine striations. Width exaggerated, labelled.
// Cloud bows stopped at 20 reflections (V49): 21 internal
// reflections. Angle computed phi_k (k=21, stationary alpha
// 87.70deg yellow n=1.333, phi_k mod 360 = 19.01deg,
// forward-scattered): SUN-centred ~19.01deg yellow (red
// 15.60deg INNER n=1.33141, violet 43.32deg OUTER n=1.34451 --
// dispersion ~27.7deg, very broad/faint, deep in sun glare),
// <=1% primary.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), centre shifted sunward by 19.01/45 radius
// ratio vs V33 quaternary, footprint x0.431, ground y=0.32,
// renderOrder 27 over V49 twenty 26. Procedural,
// depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV50.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V48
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

// A-ring inner edge facts (NASA fact sheet; PDS Rings table;
// Cassini PIA07616/PIA08036): Cassini Division ends and A ring
// begins 122170 km = 2.027R, A ring to 136775 km tau 0.4-1.0,
// densest/most opaque near inner edge, smooth brightening ramp
// on Cassini side.
const ARING={cassiniOuterKm:122170,aInnerKm:122170,aOuterKm:136775,
 aInnerR:2.027,aOuterR:2.269,tauMin:0.4,tauMax:1.0,
 cassiniTauMin:0.05,cassiniTauMax:0.15,albedoMin:0.4,albedoMax:0.6,
 innerR:2.010,outerR:2.045,edgeR:2.027};
function aRingEdgeR(){return ARING.edgeR;} // sharp circular edge, no theta term
function aRingDensity(rRatio){
 if(rRatio<ARING.innerR||rRatio>ARING.outerR)return 0;
 // Cassini side: smooth region grows brighter toward A ring
 let d=0.10+0.18/(1+Math.exp(-(rRatio-2.020)/0.0025));
 // sharp step at A inner edge 2.027R to dense inner A tau~0.9
 const step=1/(1+Math.exp(-(rRatio-ARING.edgeR)/0.0004));
 d=d*(1-step)+step*(0.90-0.25*(rRatio-ARING.edgeR)/0.018);
 d+=0.04*Math.max(0,Math.sin((rRatio-2.010)*1100)); // fine striations proxy
 return d;}
// 21-reflection bow: sunward ~19.01deg yellow
// (red 15.60 inner, violet 43.32 outer), broad/faint, sun glare.
const TWENTYONE={radiusDeg:19.01,redDeg:15.60,violetDeg:43.32,
 reflections:21,brightness:0.01,sunCentred:true,redInner:true,
 inSunGlare:true,radiusRatio:19.01/45,footprint:1.02*19.01/45};
function twentyOneRadiusDeg(){return TWENTYONE.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function twentyOneColour(r){
 // r=1 at yellow centre; broad band, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.55,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-0.821)/0.09,2)); // red INNER 15.60/19.01
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-2.279)/0.35,2)); // violet OUTER 43.32/19.01
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const ARING_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<2.010||rr>2.045)discard;',
 ' float dens=0.10+0.18/(1.0+exp(-(rr-2.020)/0.0025));',
 ' float step=1.0/(1.0+exp(-(rr-2.027)/0.0004));',
 ' dens=dens*(1.0-step)+step*(0.90-0.25*(rr-2.027)/0.018);',
 ' dens+=0.04*max(0.0,sin((rr-2.010)*1100.0));',
 ' float light=clamp(dens*0.62,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.90,0.90,0.96),tint,0.08);',
 ' float alpha=clamp(light*0.80,0.0,0.88);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const TWENTYONE_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.90,1.90-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.55,2.0));',
 ' vec3 col=vec3(0.05)*band;',
 ' col.r+=0.05*exp(-pow((r-0.821)/0.09,2.0));',
 ' col.b+=0.05*exp(-pow((r-2.279)/0.35,2.0));',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen|barnard|twenty|aring|twentyone/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen|barnard|twenty|aring|twentyone/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV50 A-ring inner edge')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,aRingDiscs:0,cloudLobes:0,twentyOneBows:0,positionsMoved:0};
 let aRingDiscs=0,twentyOneBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:ARING_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*ARING.innerR,R*ARING.outerR,220,1),mat);
  disc.name='SkyV50 A-ring inner edge';disc.frustumCulled=false;
  disc.renderOrder=20; // above V49 Barnard 19
  if(disc.userData)disc.userData.skyV50=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});aRingDiscs++;});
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
  // 21-reflection bow is SUNWARD ~19.01deg: centre shifted
  // sunward by 19.01/45 radius ratio vs quaternary (labelled)
  const sunward=s.worldR*g.stretch*1.25*0.9*TWENTYONE.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+50.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:TWENTYONE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-24;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV50 twentyone bow sunward';bow.frustumCulled=false;
  bow.renderOrder=27; // above V49 twenty 26
  if(bow.userData)bow.userData.skyV50=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*TWENTYONE.footprint;
  const minor=s.worldR*1.25*TWENTYONE.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.32-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});twentyOneBows++;});
 return {planets:Math.min(planets.length,12),aRingDiscs:aRingDiscs,
  cloudLobes:sized.length,twentyOneBows:twentyOneBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV50={enhance:enhance,tick:tick,ARING:ARING,
 aRingDensity:aRingDensity,aRingEdgeR:aRingEdgeR,
 TWENTYONE:TWENTYONE,twentyOneRadiusDeg:twentyOneRadiusDeg,
 dropletRadius:dropletRadius,twentyOneColour:twentyOneColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},ARING_FRAG:ARING_FRAG,
 TWENTYONE_FRAG:TWENTYONE_FRAG};
})(typeof window!=='undefined'?window:globalThis);
