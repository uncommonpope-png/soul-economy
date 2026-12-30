// Sky/Planets/Cloud-Boxes V39 (Colombo Gap Titan ringlet +
// cloud-box denary bow antisolar, Pope Dec 30) additive on V3-V38.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V38 WIRED by surgeon since last cycle (modules/sky-v38.js
// + exact byte-copy modules/sky/sky-planets-v38.js, cmp-verified
// this cycle; index imports sky-v38, 249,549 B; manifest v38
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell, but the COLOMBO GAP was still unmarked: 150-170 km
// gap at 77,870 km (1.292R) in inner C ring holding the bright
// narrow TITAN RINGLET (a=77,878.7 km, ~23 km wide, opaque, sharp
// edges, e=2.88e-4, ae=22.3 km) in outer third of gap, apoapse
// always aligned toward Titan (Titan 1:0 apsidal resonance at
// 77,857 km, pattern speed = Titan mean motion, 16 d), with Titan
// nodal bending wave inward at 77,525 km. V39: ONE disc
// 1.240R-1.340R CHILD of each ringed planet (R>=8, cap 12), V13
// exact seeded tilt, renderOrder 9 over V38 Maxwell 8: dark lane
// (width exaggerated, labelled), eccentric Titan-locked ringlet
// centreline precessing at Titan-rate proxy, breathing width,
// sharp edges, inner bending-wave stripes. Cloud bows stopped at
// nonary (V38): DENARY = 10 internal reflections, ANTISOLAR ~1deg,
// at/below horizon in reality, <=1% primary, even order so red
// INNER / violet outer, tight ring hugging antisolar point.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), antisolar centred on shadow footprint, footprint
// x0.0262 = primary x1.10 x 1/42deg, ground y=0.21, renderOrder
// 16 over V38 nonary 15. Procedural, depthWrite off, fog off.
// Moved: 0.
// Usage: SkyPlanetsV39.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V38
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

// Colombo Gap facts (Nicholson 2014/2016, NASA/JPL): gap 77,870 km
// 150-170 km wide inner C ring, Titan ringlet a=77,878.7 km ~23 km
// opaque sharp-edged, e=2.88e-4 ae=22.3 km, apoapse aligned Titan,
// Titan 1:0 apsidal resonance 77,857 km, nodal bending wave
// 77,525 km inward, pattern speed = Titan mean motion (16 d).
const COLOMBO={gapR:77870/60268,gapKm:170,innerR:1.240,outerR:1.340,
 ringletKm:23,ecc:0.000288,aeKm:22.3,resonanceKm:77857,
 bendingKm:77525,titanLocked:true};
function colomboCentreR(theta,t){
 // eccentric centreline, apoapse locked to Titan: precesses at
 // Titan mean-motion proxy (labelled, e exaggerated x40 visible)
 const f=(theta||0)-(t||0)*0.39;
 return COLOMBO.gapR*(1-COLOMBO.ecc*40*Math.cos(f));}
function colomboWidth(theta,t){
 const f=(theta||0)-(t||0)*0.39;
 return 0.0016*(1-0.40*Math.cos(f));}
function colomboDensity(rRatio,theta,t){
 if(rRatio<COLOMBO.innerR||rRatio>COLOMBO.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.04; // cleared Colombo lane, near-empty
 // C-ring plateau shoulders flanking the gap
 d+=0.50/(1+Math.exp((rRatio-1.283)/0.003)); // inner shoulder
 d+=0.55/(1+Math.exp(-(rRatio-1.301)/0.003)); // outer shoulder
 // Titan nodal bending wave inward of gap (77,525 km = 1.286R
 // zone proxy stripes, vertical warp read as brightness bands)
 const bw=Math.exp(-Math.pow((rRatio-1.272)/0.010,2));
 d+=0.22*bw*(0.5+0.5*Math.sin((rRatio-1.272)*1400-th*2+tt*0.3));
 // dense opaque Titan ringlet, sharp edges, breathing width
 const c=colomboCentreR(th,tt),w=colomboWidth(th,tt);
 const edge=1/(1+Math.exp((Math.abs(rRatio-c)-w)/0.00035));
 d+=1.50*edge;
 return d;}
// Denary bow: 10 internal reflections, antisolar ~1deg, at/below
// horizon, <=1% primary, red INNER (even order), tight ring.
const DENARY={radiusDeg:1,reflections:10,brightness:0.01,
 sunCentred:false,redInner:true,belowHorizon:true,
 radiusRatio:1/42,footprint:1.10*1/42};
function denaryRadiusDeg(){return DENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function denaryColour(r){
 // r=1 at bow centre; tight antisolar ring, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.30,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-0.76)/0.07,2)); // red INNER
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-1.24)/0.07,2)); // violet OUTER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const COLOMBO_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.240||rr>1.340)discard;',                // Colombo zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.04;',                               // cleared 170km Colombo lane
 ' dens+=0.50/(1.0+exp((rr-1.283)/0.003));',       // inner C plateau shoulder
 ' dens+=0.55/(1.0+exp(-(rr-1.301)/0.003));',      // outer C plateau shoulder
 ' float bw=exp(-pow((rr-1.272)/0.010,2.0));',     // Titan nodal bending wave inward
 ' dens+=0.22*bw*(0.5+0.5*sin((rr-1.272)*1400.0-theta*2.0+uTime*0.3));',
 ' float f=theta-uTime*0.39;',                      // apoapse Titan-locked, Titan-rate proxy
 ' float centre=1.2920*(1.0-0.01152*cos(f));',      // Titan ringlet, e exaggerated x40 labelled
 ' float width=0.0016*(1.0-0.40*cos(f));',          // breathing width
 ' float edge=1.0/(1.0+exp((abs(rr-centre)-width)/0.00035));',
 ' dens+=1.50*edge;',                               // opaque sharp-edged Titan ringlet
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.86,0.88,0.94),tint,0.08);',
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const DENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.30,2.0));',      // denary ~1deg antisolar, tight ring
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-0.76)/0.07,2.0));',     // red INNER edge, even order
 ' col.b+=0.05*exp(-pow((r-1.24)/0.07,2.0));',     // violet OUTER edge',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV39 Colombo Gap Titan ringlet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,colomboDiscs:0,cloudLobes:0,denaryBows:0,positionsMoved:0};
 let colomboDiscs=0,denaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:COLOMBO_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*COLOMBO.innerR,R*COLOMBO.outerR,220,1),mat);
  disc.name='SkyV39 Colombo Gap Titan ringlet';disc.frustumCulled=false;
  disc.renderOrder=9; // above V38 Maxwell 8
  if(disc.userData)disc.userData.skyV39=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});colomboDiscs++;});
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
  // denary is ANTISOLAR ~1deg: tight ring on shadow footprint,
  // footprint x1.10*1/42 vs primary (labelled proxy)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+39.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:DENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-13;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV39 denary bow antisolar';bow.frustumCulled=false;
  bow.renderOrder=16; // above V38 nonary 15
  if(bow.userData)bow.userData.skyV39=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*DENARY.footprint;
  const minor=s.worldR*1.25*DENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.21-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});denaryBows++;});
 return {planets:Math.min(planets.length,12),colomboDiscs:colomboDiscs,
  cloudLobes:sized.length,denaryBows:denaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV39={enhance:enhance,tick:tick,COLOMBO:COLOMBO,
 colomboDensity:colomboDensity,colomboCentreR:colomboCentreR,
 colomboWidth:colomboWidth,
 DENARY:DENARY,denaryRadiusDeg:denaryRadiusDeg,
 dropletRadius:dropletRadius,denaryColour:denaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},COLOMBO_FRAG:COLOMBO_FRAG,
 DENARY_FRAG:DENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
