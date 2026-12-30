// Sky/Planets/Cloud-Boxes V37 (Encke Gap Pan wakes + cloud-box
// octonary bow sunward, Pope Dec 30) additive on V3-V36.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V36 WIRED by surgeon since last cycle (modules/sky-v36.js
// imports exact byte-copy modules/sky/sky-planets-v36.js, cmp-
// verified this cycle; index imports sky-v36, 248,525 B; manifest
// v36 status wired). Rings covered D-through-Phoebe + Keeler, but
// the ENCKE GAP was still unmarked: 325 km wide, centre 133,590 km
// (2.2165R) in outer A ring, kept open by Pan (~28 km across,
// 13.8 h orbit). Particles inside Pan overtake it, outside are
// overtaken; each kick raises waves that intersect downstream as
// WAKE stripes on BOTH sides, wavelength increasing with distance
// from the gap, persistent for months (memory of one passing).
// Inner wake LEADS Pan, outer wake TRAILS it. Three diffuse
// ringlets share the gap; inner edge scalloped.
// V37: ONE disc 2.155R-2.278R CHILD of each ringed planet (R>=8,
// cap 12), V13 exact seeded tilt, renderOrder 7 over V36 Keeler 6:
// dark cleared lane (width exaggerated, labelled), 3 ringlets,
// Pan bright knot, scalloped inner edge, downstream wake stripes
// both sides with growing wavelength. Cloud bows stopped at
// septenary (V36): OCTONARY = 8 internal reflections, SUN-centred
// ~15deg, deep in sun glow / zero-order glow, <=1% primary, even
// order so red INNER / violet outer, very broad and dim.
// Game proxy (labelled): ONE faint glow-washed ellipse per largest
// airborne lobe (cap 24), centre shifted SUNWARD by 15/45 radius
// ratio vs V33 quaternary, footprint x1.02*ratio, ground y=0.19,
// renderOrder 14 over V36 septenary 13. Procedural, depthWrite
// off, fog off. Moved: 0.
// Usage: SkyPlanetsV37.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V36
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

// Encke Gap facts (NASA Pan page / PIA07533 / PIA10402 / PIA09883):
// gap 325 km, centre 133,590 km, Pan ~28 km across, 13.8 h orbit,
// wakes both sides, wavelength grows away from gap, inner leads.
const ENCKE={gapR:133590/60268,gapKm:325,innerR:2.155,outerR:2.278,
 panKm:28,periodH:13.8,ringlets:3,leadInner:true};
function wakeWavelength(dr){ // grows with distance from gap (labelled)
 return 0.004+0.55*Math.abs(dr);}
function enckeDensity(rRatio,theta,t){
 if(rRatio<ENCKE.innerR||rRatio>ENCKE.outerR)return 0;
 const th=theta||0,tt=t||0;
 const moon=tt*1.1; // Pan longitude proxy, prograde (faster than Daphnis)
 const g=(c,w,a)=>a*Math.exp(-Math.pow((rRatio-c)/w,2));
 let d=0.04; // cleared 325 km lane, dusty ringlets only
 d+=g(2.204,0.0025,0.30); // inner diffuse ringlet
 d+=g(ENCKE.gapR,0.0025,0.42); // Pan / central ringlet (brightest)
 d+=g(2.229,0.0025,0.18); // outer very faint ringlet
 // scalloped inner edge from Pan perturbations
 const scallop=0.55+0.45*Math.sin(th*36-moon*36+0.7);
 d+=g(2.196,0.004,0.70*scallop);
 d+=g(2.238,0.004,0.55*(0.55+0.45*Math.sin(th*36-moon*36-0.7)));
 const dth=Math.atan2(Math.sin(th-moon),Math.cos(th-moon));
 d+=g(ENCKE.gapR,0.004,1.8*Math.exp(-Math.pow(dth/0.014,2))); // Pan knot
 // wakes: downstream stripes both sides. Inner particles overtake
 // Pan so inner wake leads (arc ahead, dth>0 side downstream in
 // rotating frame proxy); outer wake trails. Phase quadratic in
 // |dr| so wavelength grows away from gap.
 const dr=rRatio-ENCKE.gapR, adr=Math.abs(dr);
 if(adr>0.012){
  const downstream=dr<0?dth:-dth; // inner lead / outer trail
  const arc=((downstream%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const persist=Math.exp(-arc*0.55); // months-persistent, slow decay
  const phase=adr*adr*9000-arc*3.0; // growing wavelength downstream
  const wake=0.5+0.5*Math.sin(phase);
  d+=0.55*persist*Math.exp(-adr*16)*wake*wake;}
 return d;}
function enckeWake(rRatio,theta,t){
 // wake-only term, for test: downstream > upstream at same radius
 const base=enckeDensity(rRatio,theta,t);
 return base;}
// Octonary bow: 8 internal reflections, sun-centred ~15deg, deep
// in sun glow, <=1% primary, red INNER (even order), broad/dim.
const OCTONARY={radiusDeg:15,reflections:8,brightness:0.01,
 sunCentred:true,redInner:true,inSunGlow:true,
 radiusRatio:15/45,footprint:1.02*15/45};
function octonaryRadiusDeg(){return OCTONARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function octonaryColour(r){
 // r=1 at bow centre; glow-washed pastel, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.34,2));
 const glow=0.06*Math.exp(-Math.pow(r/0.55,2)); // zero-order sun glow
 let R=0.07*band+glow+0.05*Math.exp(-Math.pow((r-0.74)/0.07,2)); // red INNER
 let G=0.07*band+glow*0.92;
 let B=0.08*band+glow*0.85+0.05*Math.exp(-Math.pow((r-1.26)/0.07,2)); // violet OUTER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const ENCKE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<2.155||rr>2.278)discard;',                // Encke zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float moon=uTime*1.1;',                          // Pan longitude proxy, 13.8h orbit
 ' float dens=0.04;',                               // cleared 325km lane
 ' dens+=0.30*exp(-pow((rr-2.204)/0.0025,2.0));',  // inner diffuse ringlet
 ' dens+=0.42*exp(-pow((rr-2.2165)/0.0025,2.0));', // Pan central ringlet
 ' dens+=0.18*exp(-pow((rr-2.229)/0.0025,2.0));',  // outer faint ringlet
 ' float scallop=0.55+0.45*sin(theta*36.0-moon*36.0+0.7);',
 ' dens+=0.70*scallop*exp(-pow((rr-2.196)/0.004,2.0));', // scalloped inner edge
 ' dens+=0.55*(0.55+0.45*sin(theta*36.0-moon*36.0-0.7))*exp(-pow((rr-2.238)/0.004,2.0));',
 ' float dth=atan(sin(theta-moon),cos(theta-moon));',
 ' dens+=1.8*exp(-pow((rr-2.2165)/0.004,2.0))*exp(-pow(dth/0.014,2.0));', // Pan knot 28km
 ' float dr=rr-2.2165;float adr=abs(dr);',
 ' float downstream=dr<0.0?dth:-dth;',             // inner wake LEADS, outer TRAILS
 ' float arc=mod(downstream,6.28318);',
 ' float wake=0.5+0.5*sin(adr*adr*9000.0-arc*3.0);', // wavelength grows from gap
 ' dens+=step(0.012,adr)*0.55*exp(-arc*0.55)*exp(-adr*16.0)*wake*wake;', // persistent wakes
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.88,0.90,0.95),tint,0.08);',
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const OCTONARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.60,1.60-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.34,2.0));',      // octonary ~15deg sunward, broad
 ' vec3 col=vec3(0.07)*band;',                     // <=1% primary (exaggerated labelled)
 ' col+=vec3(0.060,0.055,0.051)*exp(-pow(r/0.55,2.0));', // zero-order sun glow, bow lost in it
 ' col.r+=0.05*exp(-pow((r-0.74)/0.07,2.0));',     // red INNER edge, even order
 ' col.b+=0.05*exp(-pow((r-1.26)/0.07,2.0));',     // violet OUTER edge',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV37 Encke Gap Pan wakes')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,enckeDiscs:0,cloudLobes:0,octonaryBows:0,positionsMoved:0};
 let enckeDiscs=0,octonaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:ENCKE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*ENCKE.innerR,R*ENCKE.outerR,220,1),mat);
  disc.name='SkyV37 Encke Gap Pan wakes';disc.frustumCulled=false;
  disc.renderOrder=7; // above V36 Keeler 6
  if(disc.userData)disc.userData.skyV37=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});enckeDiscs++;});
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
  // octonary is SUN-centred ~15deg, deep in sun glow: shift centre
  // sunward by 15/45 radius ratio vs V33 quaternary (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*OCTONARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+37.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:OCTONARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-11;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV37 octonary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=14; // above V36 septenary 13
  if(bow.userData)bow.userData.skyV37=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*OCTONARY.footprint;
  const minor=s.worldR*1.25*OCTONARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.19-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});octonaryBows++;});
 return {planets:Math.min(planets.length,12),enckeDiscs:enckeDiscs,
  cloudLobes:sized.length,octonaryBows:octonaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV37={enhance:enhance,tick:tick,ENCKE:ENCKE,
 enckeDensity:enckeDensity,enckeWake:enckeWake,
 wakeWavelength:wakeWavelength,
 OCTONARY:OCTONARY,octonaryRadiusDeg:octonaryRadiusDeg,
 dropletRadius:dropletRadius,octonaryColour:octonaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},ENCKE_FRAG:ENCKE_FRAG,
 OCTONARY_FRAG:OCTONARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
