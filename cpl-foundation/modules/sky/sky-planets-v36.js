// Sky/Planets/Cloud-Boxes V36 (Keeler Gap Daphnis edge waves +
// cloud-box septenary bow sunward, Pope Dec 30) additive on V3-V35.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V35 WIRED by surgeon since last cycle (modules/sky-v35.js
// imports exact byte-copy modules/sky/sky-planets-v35.js, cmp-
// verified this cycle; index imports sky-v35 after sky-v34,
// 248,007 B; manifest v35 status wired). Rings covered D-through-
// Phoebe + ring rain + Roche sheet, but the KEELER GAP was still
// unmarked: 42 km wide at 136,505 km (2.2648R) in outer A ring,
// ~250 km inside A outer edge, kept open by Daphnis (~7.8 km,
// inclined orbit). Its gravity scallops both gap edges: inner-edge
// waves LEAD the moon (faster orbit), outer-edge waves TRAIL it;
// inclined orbit adds vertical waves 0.5-1.5 km tall (150x ring
// thickness ~10 m) casting long equinox shadows downstream, plus a
// particle tendril reaching toward the moon (2017 close pass).
// V36: ONE disc 2.245R-2.285R CHILD of each ringed planet (R>=8,
// cap 12), V13 exact seeded tilt, renderOrder 6 over V35 Roche 5:
// dark cleared gap lane (width exaggerated, labelled), scalloped
// bright edges phase-offset inner-lead/outer-trail, Daphnis bright
// knot orbiting in lane, downstream vertical-wave shadow streaks,
// tendril. Cloud bows had primary through senary (V28-V35) but no
// SEPTENARY: seven internal reflections, SUN-centred at ~64deg
// (60-64deg in literature), clear of zero-order glow, very broad
// (~12deg hue span red to blue-violet) and <=1% primary, polari-
// zation 75.9%; stacked/contrast-enhanced detection Edens & Koennen
// Sep 22 2013 near Magdalena, New Mexico. Odd order: red OUTER.
// Game proxy (labelled): ONE very faint ellipse per largest
// airborne lobe (cap 24), centre shifted SUNWARD past V33
// quaternary by 64/45 radius ratio, footprint x1.02*ratio, ground
// y=0.18, renderOrder 13 over V35 senary 12. Procedural, depth-
// Write off, fog off. Moved: 0.
// Usage: SkyPlanetsV36.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V34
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

// Keeler Gap facts (Porco et al. 2005 discovery; Weiss et al.
// Astron J 2009 edge waves; NASA PIA11504/PIA11656): gap 42 km at
// 136,505 km, Daphnis ~7.8 km inclined, vertical waves 0.5-1.5 km
// (150x ~10 m ring thickness), inner waves lead / outer trail.
const KEELER={gapR:136505/60268,gapKm:42,innerR:2.245,outerR:2.285,
 daphnisKm:7.8,verticalKm:1.5,ringThickM:10,leadInner:true};
function keelerDensity(rRatio,theta,t){
 if(rRatio<KEELER.innerR||rRatio>KEELER.outerR)return 0;
 const th=theta||0,tt=t||0;
 const moon=tt*0.9; // Daphnis longitude proxy, prograde
 const g=(c,w,a)=>a*Math.exp(-Math.pow((rRatio-c)/w,2));
 // scalloped edges: inner phase leads moon, outer trails (labelled)
 const innerScallop=0.55+0.45*Math.sin(th*48-moon*48+0.9);
 const outerScallop=0.55+0.45*Math.sin(th*48-moon*48-0.9);
 let d=g(2.256,0.004,0.85*innerScallop)      // inner edge waves lead
      +g(2.274,0.004,0.85*outerScallop);     // outer edge waves trail
 d+=0.03; // cleared lane never perfectly empty (tendril/dust)
 const dth=Math.atan2(Math.sin(th-moon),Math.cos(th-moon));
 d+=g(KEELER.gapR,0.003,1.6*Math.exp(-Math.pow(dth/0.012,2))); // Daphnis knot
 d+=g(KEELER.gapR,0.006,0.35*Math.exp(-Math.pow(dth/0.05,2))); // tendril
 return d;}
function keelerShadow(theta,t){
 // vertical-wave shadows only downstream of Daphnis, fading with arc
 const moon=(t||0)*0.9;
 let d=((theta||0)-moon)%(Math.PI*2); if(d<0)d+=Math.PI*2;
 if(d>2.2)return 0;
 return Math.exp(-d*1.4)*(0.5+0.5*Math.sin((theta||0)*48-moon*48));}
// Septenary bow: 7 internal reflections, sun-centred ~64deg, <=1%
// primary, polarization 75.9%, red OUTER (odd order), ~12deg wide,
// Edens & Koennen 2013 stacked detection, Magdalena NM.
const SEPTENARY={radiusDeg:64,reflections:7,brightness:0.01,
 sunCentred:true,redInner:false,polarization:0.759,widthDeg:12,
 radiusRatio:64/45,footprint:1.02*64/45};
function septenaryRadiusDeg(){return SEPTENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function septenaryColour(r){
 // r=1 at bow centre; very broad washed pastel, violet inner, red outer
 const band=Math.exp(-Math.pow((r-1.00)/0.30,2));
 let R=0.08*band+0.05*Math.exp(-Math.pow((r-1.24)/0.07,2)); // red OUTER
 let G=0.08*band;
 let B=0.09*band+0.05*Math.exp(-Math.pow((r-0.76)/0.07,2)); // violet INNER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const KEELER_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<2.245||rr>2.285)discard;',                // Keeler Gap zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float moon=uTime*0.9;',                          // Daphnis longitude proxy
 ' float innerSc=0.55+0.45*sin(theta*48.0-moon*48.0+0.9);', // inner waves LEAD moon
 ' float outerSc=0.55+0.45*sin(theta*48.0-moon*48.0-0.9);', // outer waves TRAIL moon
 ' float dens=0.03;',                               // cleared 42km lane, tendril dust
 ' dens+=0.85*innerSc*exp(-pow((rr-2.256)/0.004,2.0));', // scalloped inner edge
 ' dens+=0.85*outerSc*exp(-pow((rr-2.274)/0.004,2.0));', // scalloped outer edge
 ' float dth=atan(sin(theta-moon),cos(theta-moon));',
 ' dens+=1.6*exp(-pow((rr-2.2648)/0.003,2.0))*exp(-pow(dth/0.012,2.0));', // Daphnis knot 7.8km
 ' dens+=0.35*exp(-pow((rr-2.2648)/0.006,2.0))*exp(-pow(dth/0.05,2.0));',  // particle tendril
 ' float dArc=mod(theta-moon,6.28318);',
 ' float vshadow=step(dArc,2.2)*exp(-dArc*1.4)*(0.5+0.5*sin(theta*48.0-moon*48.0));', // vertical waves 0.5-1.5km, downstream only
 ' dens*=1.0-0.45*vshadow*exp(-pow((rr-2.256)/0.010,2.0));', // long equinox shadows on inner A ring
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.88,0.90,0.95),tint,0.08);', // bright A-ring ice edges
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const SEPTENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.60,1.60-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.30,2.0));',      // septenary ~64deg sunward, ~12deg wide, very broad
 ' vec3 col=vec3(0.075)*band;',                    // <=1% primary (exaggerated labelled)
 ' col.b+=0.05*exp(-pow((r-0.76)/0.07,2.0));',     // violet INNER edge, odd order
 ' col.r+=0.05*exp(-pow((r-1.24)/0.07,2.0));',     // red OUTER edge',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV36 Keeler Gap edge waves')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,keelerDiscs:0,cloudLobes:0,septenaryBows:0,positionsMoved:0};
 let keelerDiscs=0,septenaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:KEELER_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*KEELER.innerR,R*KEELER.outerR,220,1),mat);
  disc.name='SkyV36 Keeler Gap edge waves';disc.frustumCulled=false;
  disc.renderOrder=6; // above V35 Roche sheet 5
  if(disc.userData)disc.userData.skyV36=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});keelerDiscs++;});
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
  // septenary is SUN-centred ~64deg: shift centre sunward past
  // V33 quaternary (45deg) by 64/45 radius ratio (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*SEPTENARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+36.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:SEPTENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-10;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV36 septenary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=13; // above V35 senary 12
  if(bow.userData)bow.userData.skyV36=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*SEPTENARY.footprint;
  const minor=s.worldR*1.25*SEPTENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.18-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});septenaryBows++;});
 return {planets:Math.min(planets.length,12),keelerDiscs:keelerDiscs,
  cloudLobes:sized.length,septenaryBows:septenaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV36={enhance:enhance,tick:tick,KEELER:KEELER,
 keelerDensity:keelerDensity,keelerShadow:keelerShadow,
 SEPTENARY:SEPTENARY,septenaryRadiusDeg:septenaryRadiusDeg,
 dropletRadius:dropletRadius,septenaryColour:septenaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},KEELER_FRAG:KEELER_FRAG,
 SEPTENARY_FRAG:SEPTENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
