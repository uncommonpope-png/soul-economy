// Sky/Planets/Cloud-Boxes V49 (Barnard Gap m=5 resonant lane +
// cloud-box 20-reflection bow sunward, Pope Dec 30) additive
// on V3-V48. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR/smoothness.
// Audit: V48 WIRED by surgeon since last cycle (modules/sky-v48.js
// + exact byte-copy modules/sky/sky-planets-v48.js, cmp-verified
// this cycle; index imports sky-v48, 263,869 B; manifest v48
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes/Bond/Huygens/Herschel/Russell/
// Jeffreys/Kuiper/Laplace/Bessel, but the BARNARD GAP was still
// unmarked: gap 120,304-120,316 km tau~0 (PDS Rings table; USGS
// 120,305-120,318, 13 km, named for Edward Emerson Barnard),
// the LAST of the eight Cassini-Division gaps, one of the five
// ringlet-free gaps -- NO dense ringlet, empty is the look.
// Its inner edge is the special case: NOT eccentric, mean
// 120,303.7 km sd 2.4 km at the Prometheus 5:4 Inner Lindblad
// Resonance (120,304.1 km), five-lobed m=5 radial shape
// r=ro-A*cos(5(theta-lambdaPrometheus)) aligned with Prometheus
// (Hedman et al. 2010). Outer edge sharp CIRCULAR (mean
// 120,315.9 km, sd 0.7 km).
// V49: ONE disc 1.998R-2.016R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 19 over
// V48 Bessel 18: Cassini plateau bands, dark cleared Barnard
// lane (width exaggerated, labelled) with m=5 five-lobed
// resonant inner edge and sharp circular outer edge (no theta
// term). This completes all eight Cassini-Division gaps.
// Cloud bows stopped at 19 reflections (V48): 20 internal
// reflections. Angle computed phi_k (k=20, stationary alpha
// 87.59deg yellow n=1.333, phi_k mod 360 = 296.12deg,
// forward-scattered): SUN-centred ~63.88deg yellow (red
// 67.14deg OUTER n=1.33141, violet 40.69deg INNER n=1.34451 --
// dispersion ~26.5deg, very broad/faint, in sun glare),
// <=1% primary.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), centre shifted sunward by 63.88/45 radius
// ratio vs V33 quaternary, footprint x1.448, ground y=0.31,
// renderOrder 26 over V48 nineteen 25. Procedural,
// depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV49.enhance(THREE,scene); .tick(t)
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

// Barnard facts (PDS Rings table; Hedman et al. 2010):
// gap 120304-120316 km tau~0, NO ringlet (one of five
// ringlet-free Cassini gaps, last of eight), inner edge
// m=5 resonant mean 120303.7 km sd 2.4 km at Prometheus
// 5:4 ILR 120304.1 km, outer edge circular
// mean 120315.9 km sd 0.7 km.
const BARNARD={gapInnerKm:120304,gapOuterKm:120316,gapKm:13,
 centreKm:120312,tau:0,hasRinglet:false,
 innerMeanKm:120303.7,innerSdKm:2.4,innerModeM:5,
 prometheusILRKm:120304.1,innerEccentric:false,
 outerMeanKm:120315.9,outerSdKm:0.7,outerCircular:true,
 innerR:1.998,outerR:2.016};
function barnardInnerEdgeR(theta,t){
 // m=5 five-lobed resonant inner edge, Prometheus-aligned
 // proxy r=ro-A*cos(5(theta-lambdaProm)) (exaggerated);
 // NOT a simple eccentric m=1 edge
 const th=theta||0,tt=t||0;
 return 2.0048-0.00035*Math.cos(5*(th-tt*0.02));}
function barnardOuterEdgeR(){
 // sharp CIRCULAR outer edge: constant, no theta term
 // (ringlet-free gaps circular to within ~1 km)
 return 2.0092;}
function barnardDensity(rRatio,theta,t){
 if(rRatio<BARNARD.innerR||rRatio>BARNARD.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.12; // Cassini Division background tau 0-0.2
 d+=0.20/(1+Math.exp((rRatio-2.002)/0.0015)); // inner plateau band
 d+=0.20/(1+Math.exp(-(rRatio-2.013)/0.0015)); // outer plateau band
 d+=0.05*Math.max(0,Math.sin((rRatio-1.998)*900)); // plateau striping proxy
 // dark cleared Barnard lane, width exaggerated labelled:
 // m=5 resonant inner edge, circular outer edge, NO ringlet
 const laneIn=barnardInnerEdgeR(th,tt);
 const laneOut=barnardOuterEdgeR();
 const lane=1/(1+Math.exp(-(rRatio-laneIn)/0.00025))*
            1/(1+Math.exp((rRatio-laneOut)/0.00025));
 d*=(1-0.98*lane); d+=0.002*lane; // tau~0 cleared lane, empty
 return d;}
// 20-reflection bow: sunward ~63.88deg yellow
// (red 67.14 outer, violet 40.69 inner), broad/faint.
const TWENTY={radiusDeg:63.88,redDeg:67.14,violetDeg:40.69,
 reflections:20,brightness:0.01,sunCentred:true,redInner:false,
 inSunGlare:true,radiusRatio:63.88/45,footprint:1.02*63.88/45};
function twentyRadiusDeg(){return TWENTY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function twentyColour(r){
 // r=1 at yellow centre; broad band, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.48,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-1.051)/0.09,2)); // red OUTER 67.14/63.88
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-0.637)/0.14,2)); // violet INNER 40.69/63.88
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const BARNARD_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.998||rr>2.016)discard;',                // Barnard zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.12;',                               // Cassini Division background
 ' dens+=0.20/(1.0+exp((rr-2.002)/0.0015));',      // inner plateau band
 ' dens+=0.20/(1.0+exp(-(rr-2.013)/0.0015));',     // outer plateau band
 ' dens+=0.05*max(0.0,sin((rr-1.998)*900.0));',    // plateau striping proxy
 ' float laneIn=2.0048-0.00035*cos(5.0*(theta-uTime*0.02));', // m=5 Prometheus resonant inner edge
 ' float laneOut=2.0092;',                         // sharp CIRCULAR outer edge, no theta term
 ' float lane=1.0/(1.0+exp(-(rr-laneIn)/0.00025))*1.0/(1.0+exp((rr-laneOut)/0.00025));',
 ' dens*=(1.0-0.98*lane);dens+=0.002*lane;',        // cleared Barnard lane tau~0, NO ringlet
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
const TWENTY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.90,1.90-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.48,2.0));',      // 20-reflection ~63.88deg sunward, broad
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-1.051)/0.09,2.0));',     // red OUTER edge 67.14deg
 ' col.b+=0.05*exp(-pow((r-0.637)/0.14,2.0));',     // violet INNER edge 40.69deg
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen|barnard|twenty/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange|herschel|fourteen|russell|fifteen|jeffreys|sixteen|kuiper|seventeen|laplace|eighteen|charming|bessel|nineteen|barnard|twenty/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV49 Barnard Gap lane')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,barnardDiscs:0,cloudLobes:0,twentyBows:0,positionsMoved:0};
 let barnardDiscs=0,twentyBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:BARNARD_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*BARNARD.innerR,R*BARNARD.outerR,220,1),mat);
  disc.name='SkyV49 Barnard Gap lane';disc.frustumCulled=false;
  disc.renderOrder=19; // above V48 Bessel 18
  if(disc.userData)disc.userData.skyV49=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});barnardDiscs++;});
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
  // 20-reflection bow is SUNWARD ~63.88deg: centre shifted
  // sunward by 63.88/45 radius ratio vs quaternary (labelled)
  const sunward=s.worldR*g.stretch*1.25*0.9*TWENTY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+49.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:TWENTY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-23;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV49 twenty bow sunward';bow.frustumCulled=false;
  bow.renderOrder=26; // above V48 nineteen 25
  if(bow.userData)bow.userData.skyV49=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*TWENTY.footprint;
  const minor=s.worldR*1.25*TWENTY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.31-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});twentyBows++;});
 return {planets:Math.min(planets.length,12),barnardDiscs:barnardDiscs,
  cloudLobes:sized.length,twentyBows:twentyBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV49={enhance:enhance,tick:tick,BARNARD:BARNARD,
 barnardDensity:barnardDensity,barnardInnerEdgeR:barnardInnerEdgeR,
 barnardOuterEdgeR:barnardOuterEdgeR,
 TWENTY:TWENTY,twentyRadiusDeg:twentyRadiusDeg,
 dropletRadius:dropletRadius,twentyColour:twentyColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},BARNARD_FRAG:BARNARD_FRAG,
 TWENTY_FRAG:TWENTY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
