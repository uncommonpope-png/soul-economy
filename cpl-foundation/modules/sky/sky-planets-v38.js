// Sky/Planets/Cloud-Boxes V38 (Maxwell Gap eccentric ringlet +
// cloud-box nonary bow antisolar, Pope Dec 30) additive on V3-V37.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V37 WIRED by surgeon since last cycle (modules/sky-v37.js
// imports exact byte-copy modules/sky/sky-planets-v37.js, cmp-
// verified this cycle; index imports sky-v37, 249,032 B; manifest
// v37 status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke, but the MAXWELL GAP was still unmarked: widest gap in the
// C ring, 270 km wide at 87,491 km (1.452R), holding a dense
// ECCENTRIC ringlet (87,480-87,539 km, tau 1-3, ae ~38.5 km) whose
// width breathes around the ellipse (accordion), with an embedded
// m=2 trailing spiral wave and a faint diffuse inner ringlet; no
// moon found in the gap. Bright C-ring plateaus flank both sides.
// V38: ONE disc 1.400R-1.510R CHILD of each ringed planet (R>=8,
// cap 12), V13 exact seeded tilt, renderOrder 8 over V37 Encke 7:
// dark cleared lane (width exaggerated, labelled), eccentric
// ringlet centreline r=a(1-e cos f) precessing slowly, width
// narrowest at apoapse, m=2 accordion wave, faint diffuse inner
// ringlet, plateau shoulders. Cloud bows stopped at octonary
// (V37): NONARY = 9 internal reflections, ANTISOLAR ~80deg, in
// CLEAR sky (clear of primary/secondary/sun glow), <=1% primary,
// odd order so red OUTER / violet inner, very broad and dim.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), antisolar centred on shadow footprint, footprint
// x2.095 = primary x1.10 x 80/42deg, ground y=0.20, renderOrder
// 15 over V37 octonary 14. Procedural, depthWrite off, fog off.
// Moved: 0.
// Usage: SkyPlanetsV38.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V37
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

// Maxwell Gap facts (PDS Rings Node / NASA fact sheet / Nicholson
// 2014 / French 2016): gap 87,343-87,610 km (270 km, widest in C
// ring), ringlet 87,480-87,539 km tau 1-3, a=87,510 km, ae=38.5 km
// (e=0.00044), width varies with true anomaly, embedded m=2
// trailing spiral wave, faint diffuse inner ringlet, no moon.
const MAXWELL={gapR:87491/60268,gapKm:270,innerR:1.400,outerR:1.510,
 ringletKm:64,ecc:0.00044,aeKm:38.5,tau:2,moonFound:false};
function maxwellCentreR(theta,t){
 // eccentric centreline, apoapse precesses slowly (labelled proxy,
 // eccentricity exaggerated x30 in shader/CPU so ellipse is visible)
 const f=(theta||0)-(t||0)*0.05;
 return MAXWELL.gapR*(1-MAXWELL.ecc*30*Math.cos(f));}
function maxwellWidth(theta,t){
 // accordion: narrowest where streamlines crowd at apoapse side
 const f=(theta||0)-(t||0)*0.05;
 return 0.0028*(1-0.45*Math.cos(f));}
function maxwellDensity(rRatio,theta,t){
 if(rRatio<MAXWELL.innerR||rRatio>MAXWELL.outerR)return 0;
 const th=theta||0,tt=t||0;
 const g=(c,w,a)=>a*Math.exp(-Math.pow((rRatio-c)/w,2));
 let d=0.05; // cleared 270 km lane, near-empty
 // bright C-ring plateau shoulders flanking the gap
 d+=0.55/(1+Math.exp((rRatio-1.438)/0.004)); // inner plateau edge
 d+=0.60/(1+Math.exp(-(rRatio-1.468)/0.004)); // outer plateau edge
 d+=g(1.444,0.0022,0.16); // faint diffuse inner ringlet (Cassini)
 // dense eccentric Maxwell ringlet, tau 1-3, breathing width
 const c=maxwellCentreR(th,tt),w=maxwellWidth(th,tt);
 d+=1.35*Math.exp(-Math.pow((rRatio-c)/w,2));
 // embedded m=2 trailing spiral wave inside ringlet (accordion)
 const wave=0.5+0.5*Math.sin(2*th-(rRatio-c)*2600-tt*0.4);
 d+=0.45*wave*Math.exp(-Math.pow((rRatio-c)/(w*1.8),2));
 return d;}
// Nonary bow: 9 internal reflections, antisolar ~80deg, clear sky,
// <=1% primary, red OUTER (odd order), broad/dim, no sun glow.
const NONARY={radiusDeg:80,reflections:9,brightness:0.01,
 sunCentred:false,redInner:false,inSunGlow:false,clearSky:true,
 radiusRatio:80/42,footprint:1.10*80/42};
function nonaryRadiusDeg(){return NONARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function nonaryColour(r){
 // r=1 at bow centre; clear-sky pastel, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.38,2));
 let R=0.06*band+0.05*Math.exp(-Math.pow((r-1.28)/0.08,2)); // red OUTER
 let G=0.06*band;
 let B=0.07*band+0.05*Math.exp(-Math.pow((r-0.72)/0.08,2)); // violet INNER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const MAXWELL_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.400||rr>1.510)discard;',                // Maxwell zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.05;',                               // cleared 270km lane, widest in C ring
 ' dens+=0.55/(1.0+exp((rr-1.438)/0.004));',       // inner C plateau shoulder
 ' dens+=0.60/(1.0+exp(-(rr-1.468)/0.004));',      // outer C plateau shoulder
 ' dens+=0.16*exp(-pow((rr-1.444)/0.0022,2.0));',  // faint diffuse inner ringlet
 ' float f=theta-uTime*0.05;',                      // apoapse precession proxy
 ' float centre=1.4520*(1.0-0.0132*cos(f));',       // eccentric ringlet, e exaggerated x30 labelled
 ' float width=0.0028*(1.0-0.45*cos(f));',          // accordion breathing width
 ' dens+=1.35*exp(-pow((rr-centre)/width,2.0));',   // dense ringlet tau 1-3
 ' float wave=0.5+0.5*sin(2.0*theta-(rr-centre)*2600.0-uTime*0.4);',
 ' dens+=0.45*wave*exp(-pow((rr-centre)/(width*1.8),2.0));', // m=2 trailing wave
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
const NONARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.38,2.0));',      // nonary ~80deg antisolar, clear sky, broad
 ' vec3 col=vec3(0.06)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.b+=0.05*exp(-pow((r-0.72)/0.08,2.0));',     // violet INNER edge, odd order
 ' col.r+=0.05*exp(-pow((r-1.28)/0.08,2.0));',     // red OUTER edge',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV38 Maxwell Gap eccentric ringlet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,maxwellDiscs:0,cloudLobes:0,nonaryBows:0,positionsMoved:0};
 let maxwellDiscs=0,nonaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:MAXWELL_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*MAXWELL.innerR,R*MAXWELL.outerR,220,1),mat);
  disc.name='SkyV38 Maxwell Gap eccentric ringlet';disc.frustumCulled=false;
  disc.renderOrder=8; // above V37 Encke 7
  if(disc.userData)disc.userData.skyV38=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});maxwellDiscs++;});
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
  // nonary is ANTISOLAR ~80deg in clear sky: centred on shadow
  // footprint, footprint x1.10*80/42 vs primary (labelled proxy)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+38.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:NONARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-12;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV38 nonary bow antisolar';bow.frustumCulled=false;
  bow.renderOrder=15; // above V37 octonary 14
  if(bow.userData)bow.userData.skyV38=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*NONARY.footprint;
  const minor=s.worldR*1.25*NONARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.20-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});nonaryBows++;});
 return {planets:Math.min(planets.length,12),maxwellDiscs:maxwellDiscs,
  cloudLobes:sized.length,nonaryBows:nonaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV38={enhance:enhance,tick:tick,MAXWELL:MAXWELL,
 maxwellDensity:maxwellDensity,maxwellCentreR:maxwellCentreR,
 maxwellWidth:maxwellWidth,
 NONARY:NONARY,nonaryRadiusDeg:nonaryRadiusDeg,
 dropletRadius:dropletRadius,nonaryColour:nonaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},MAXWELL_FRAG:MAXWELL_FRAG,
 NONARY_FRAG:NONARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
