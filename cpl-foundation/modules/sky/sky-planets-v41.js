// Sky/Planets/Cloud-Boxes V41 (Bond Gap ringlet + cloud-box
// duodenary bow sunward, Pope Dec 30) additive on V3-V40.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V40 WIRED by surgeon since last cycle (modules/sky-v40.js
// + exact byte-copy modules/sky/sky-planets-v40.js, cmp-verified
// this cycle; index imports sky-v40, 250,567 B; manifest v40
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes, but the BOND GAP was still
// unmarked: 37 km gap 88,686-88,723 km (1.472R, second-order
// Mimas resonance, tau~0) holding a narrow sharp-edged ringlet
// 88,702-88,719 km (~17 km, tau~1, a=88,710 km) with NO free
// eccentricity, pinned between Mimas 3:1 inner vertical resonance
// 88,702.2 km (inner edge) and Prometheus 2:1 ILR 88,713.1 km
// (near centreline) (Nicholson 2014; PDS Rings table).
// V41: ONE disc 1.440R-1.500R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 11 over V40
// Dawes 10: dark cleared lane (width exaggerated, labelled),
// bright sharp-edged CIRCULAR ringlet (no free ecc, contrast
// Maxwell/Colombo), vertical corrugation proxy at the Mimas IVR
// inner edge (vertex z-wave, amplitude exaggerated labelled),
// C background tau 0.05-0.35 shoulders.
// Cloud bows stopped at undenary (V40): DUODENARY = 12 internal
// reflections. Angle computed from phi_k formula (scipython
// higher-order derivation, n=1.333): sun-centred ~7.7deg yellow
// (red 9.7deg, violet 6.6deg, so red OUTER despite even order;
// colours near out-of-order per MathPages twelfth rainbow),
// deep in sun glare, <=1% primary, tight ring hugging the sun.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), centre shifted sunward by 7.66/45 radius ratio
// vs V33 quaternary, footprint x0.174, ground y=0.23, renderOrder
// 18 over V40 undenary 17. Procedural, depthWrite off, fog off.
// Moved: 0.
// Usage: SkyPlanetsV41.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V39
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

// Bond Gap facts (Nicholson 2014, PDS Rings table): gap
// 88,686-88,723 km (37 km, tau~0, second-order Mimas resonance),
// centre 88,704.5 km = 1.472R; ringlet 88,702-88,719 km ~17 km
// tau~1 a=88,710 km, NO free eccentricity; Mimas 3:1 IVR at
// 88,702.2 km on inner edge, Prometheus 2:1 ILR 88,713.1 km near
// centreline.
const BOND={gapR:88704.5/60268,gapKm:37,innerR:1.440,outerR:1.500,
 ringletKm:17,ringletInnerKm:88702,ringletOuterKm:88719,
 ringletA:88710,tau:1.0,freeEccentricity:0,
 mimasIVRKm:88702.2,prometheusILRKm:88713.1};
function bondRingletR(theta,t){
 // circular: no free eccentricity, only a faint forced m=2
 // breathing from the Prometheus ILR (amplitude exaggerated)
 const th=theta||0,tt=t||0;
 return BOND.ringletA/60268+0.0004*Math.cos(2*th-tt*0.31);}
function bondDensity(rRatio,theta,t){
 if(rRatio<BOND.innerR||rRatio>BOND.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.18; // C-ring background tau 0.05-0.35
 // dark cleared Bond lane (width exaggerated labelled)
 const lane=1/(1+Math.exp(-(rRatio-1.4660)/0.0012))*
            1/(1+Math.exp((rRatio-1.4780)/0.0012));
 d*=(1-0.94*lane); d+=0.01*lane;
 // bright sharp-edged circular ringlet inside the lane
 const rc=bondRingletR(th,tt);
 const ring=Math.exp(-Math.pow((rRatio-rc)/0.0016,2));
 d+=1.05*ring;
 // faint vertical-resonance brightening at inner edge (Mimas IVR)
 d+=0.18*Math.exp(-Math.pow((rRatio-88702.2/60268)/0.0010,2));
 return d;}
// Duodenary bow: 12 internal reflections, sun-centred ~7.7deg
// yellow (red 9.7 outer, violet 6.6 inner), deep in sun glare.
const DUODENARY={radiusDeg:7.66,redDeg:9.67,violetDeg:6.65,
 reflections:12,brightness:0.01,sunCentred:true,redInner:false,
 inSunGlare:true,radiusRatio:7.66/45,footprint:1.02*7.66/45};
function duodenaryRadiusDeg(){return DUODENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function duodenaryColour(r){
 // r=1 at bow centre; tight ring, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.20,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-1.26)/0.07,2)); // red OUTER 9.67/7.66
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-0.87)/0.07,2)); // violet INNER 6.65/7.66
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' float th=atan(position.y,position.x);',
 ' float rr0=length(position.xy)/uR;',
 ' float wave=exp(-pow((rr0-1.4716)/0.006,2.0));',   // Mimas 3:1 IVR zone
 ' vec3 p=position;',
 ' p.z+=sin(th*3.0-uTime*0.8)*0.004*uR*wave;',          // vertical corrugation, exaggerated labelled
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}'].join('\n');
const BOND_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.440||rr>1.500)discard;',                // Bond zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.18;',                               // C-ring background tau 0.05-0.35
 ' float lane=1.0/(1.0+exp(-(rr-1.4660)/0.0012))*1.0/(1.0+exp((rr-1.4780)/0.0012));',
 ' dens*=(1.0-0.94*lane);dens+=0.01*lane;',         // cleared 37km Bond lane, tau~0
 ' float rc=1.4716+0.0004*cos(2.0*theta-uTime*0.31);', // circular ringlet, no free ecc
 ' dens+=1.05*exp(-pow((rr-rc)/0.0016,2.0));',      // sharp-edged 17km ringlet tau~1
 ' dens+=0.18*exp(-pow((rr-1.4715)/0.0010,2.0));',  // Mimas IVR inner-edge brightening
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
const DUODENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.20,2.0));',      // duodenary ~7.7deg sun-centred, tight, in glare
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.b+=0.05*exp(-pow((r-0.87)/0.07,2.0));',     // violet INNER edge 6.65deg
 ' col.r+=0.05*exp(-pow((r-1.26)/0.07,2.0));',     // red OUTER edge 9.67deg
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV41 Bond Gap ringlet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,bondDiscs:0,cloudLobes:0,duodenaryBows:0,positionsMoved:0};
 let bondDiscs=0,duodenaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:BOND_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*BOND.innerR,R*BOND.outerR,220,1),mat);
  disc.name='SkyV41 Bond Gap ringlet';disc.frustumCulled=false;
  disc.renderOrder=11; // above V40 Dawes 10
  if(disc.userData)disc.userData.skyV41=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});bondDiscs++;});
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
  // duodenary is SUN-centred ~7.7deg in glare: shift centre
  // sunward by 7.66/45 radius ratio vs quaternary (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*DUODENARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+41.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:DUODENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-15;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV41 duodenary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=18; // above V40 undenary 17
  if(bow.userData)bow.userData.skyV41=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*DUODENARY.footprint;
  const minor=s.worldR*1.25*DUODENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.23-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});duodenaryBows++;});
 return {planets:Math.min(planets.length,12),bondDiscs:bondDiscs,
  cloudLobes:sized.length,duodenaryBows:duodenaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV41={enhance:enhance,tick:tick,BOND:BOND,
 bondDensity:bondDensity,bondRingletR:bondRingletR,
 DUODENARY:DUODENARY,duodenaryRadiusDeg:duodenaryRadiusDeg,
 dropletRadius:dropletRadius,duodenaryColour:duodenaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},BOND_FRAG:BOND_FRAG,
 DUODENARY_FRAG:DUODENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
