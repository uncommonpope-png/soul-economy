// Sky/Planets/Cloud-Boxes V31 (ring E-ring Enceladus plume torus +
// cloud-box shadow secondary fogbow + Alexander dark band, Pope
// Dec 30) additive on V3-V30. Pope law: DO NOT move/remove anything.
// Blueprint positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V30 now WIRED by surgeon (modules/sky-v30.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 245,365 B,
// SkyPlanetsV31 grep=0 — not touched). Rings ended at the G ring
// (2.95R disc edge). Real Saturn has one more, the largest ring in
// the solar system: the diffuse E ring, ~3.1R to at least 8R, made
// of sub-micron-to-micron water-ice grains (size power law slope
// 4-5 above 0.9 um) fed continuously by Enceladus' south-polar
// plume at its orbit 3.95R (outgassing ~300 kg/s, plume to 10,000 km
// = 40 Enceladus radii, JWST). Vertical structure at 3.95R is
// Gaussian FWHM ~4,200 km from grains ejected 225-235 m/s; densest
// point displaced outward by plasma drag; double-banded look —
// fainter in the ringplane than 500-1,000 km above/below it (nonzero
// inclinations from the southward plume); wispy fingers lead/trail
// Enceladus (prograde ejecta -> larger slower orbits trail,
// retrograde -> smaller faster lead), dark gore swept behind the
// moon; micron grains brighten hugely in forward scattering
// (phase 160-175deg). V31: ONE E-ring disc 2.95R-4.90R (starts
// exactly where the V30 G disc ends; real extent to 8R truncated at
// game scale, labelled) as CHILD of each ringed planet (R>=8,
// cap 12, V13 exact seeded tilt), renderOrder 3 above V30 G ring 2;
// shader paints the diffuse torus peaking at 3.95R, double-band
// waist, leading/trailing wispy fingers from a corotating source
// point, swept dark gore, forward-scatter brightening toward the
// sun azimuth. Contrast exaggerated for game scale, labelled.
// Cloud shadows had primary fogbow (V30) but no SECONDARY bow: two
// internal reflections put a fainter, broader bow at ~50-53deg
// (red 50.4deg inside, violet 53.7deg outside — colours REVERSED vs
// primary), ~40% dimmer from the extra reflection loss, spread over
// ~3.3deg; between primary red edge (~42deg) and secondary red edge
// (~50deg) lies ALEXANDER'S DARK BAND, geometrically excluded from
// both one- and two-reflection light. For fog droplets the
// secondary is likewise near-white with reversed fringe (red inner,
// blue outer). V31: ONE secondary-fogbow ellipse per largest
// airborne lobe (cap 24), child of lobe at world ground y=0.13
// through the parent chain (V22-V30 method), V24 halo footprint
// x1.45 (51deg/38deg angular ratio vs V30 primary), renderOrder 8
// above V30 fogbow 7; faint broad white secondary band with
// red-inside/blue-outside fringe + a translucent dark Alexander
// annulus inside it (normal blending so the band can darken).
// Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV31.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23-V30).
function density(u){
 if(u<0||u>1)return 0;
 let d;
 if(u<0.20)d=0.16+0.10*(u/0.20);
 else if(u<0.58)d=0.92+0.08*Math.sin(u*140.0);
 else if(u<0.68)d=0.07;
 else if(u<0.97){d=0.62+0.10*Math.sin(u*110.0+2.0);
  if(Math.abs(u-0.82)<0.012)d=0.02;
  if(Math.abs(u-0.945)<0.006)d=0.02;}
 else d=0.85;
 return d;}
// E ring facts (Cassini/JWST): 3.1R to >=8R, peak at Enceladus
// orbit 3.95R, vertical FWHM 4,200 km at 3.95R, ejecta 225-235 m/s
// dominate, grains ~0.9-2 um power-law slope 4-5, outgassing
// ~300 kg/s, plume 10,000 km, double band 500-1,000 km off-plane.
const E_RING={innerR:3.1,outerR:8,peakR:3.95,fwhmKm:4200,
 ejectaMs:[225,235],grainUm:[0.9,2],powerLawSlope:4.5,
 outgasKgS:300,plumeKm:10000,doubleBandKm:[500,1000],
 discInnerR:2.95,discOuterR:4.90};
// Torus density 0..1 at radius ratio: sharp peak near Enceladus
// orbit displaced slightly outward (plasma drag), long diffuse
// tail outward, steep inner falloff toward G ring.
function torusDensity(rRatio){
 if(rRatio<2.95||rRatio>4.90)return 0;
 const peak=Math.exp(-Math.pow((rRatio-4.00)/0.28,2));
 const tail=0.45*Math.exp(-Math.max(0,rRatio-4.00)/0.85);
 const inner=0.30*Math.exp(-Math.max(0,3.95-rRatio)/0.35);
 return Math.min(1,peak+tail*(rRatio>=4.00?1:0)+inner*(rRatio<3.95?1:0));}
// Wispy fingers: prograde ejecta trail on larger slower orbits,
// retrograde lead on smaller faster; dark gore swept at source.
function sourceLongitude(t){return 0.03*(t||0);} // corotating source
function angDiff(a,b){
 let d=(a-b)%(2*Math.PI);
 if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;}
function fingerBrightness(theta,rRatio,t){
 const d=angDiff(theta,sourceLongitude(t));
 // trailing finger: d<0 (behind), radius grows as it trails;
 // leading finger: d>0, radius shrinks as it leads (Kepler).
 const trail=Math.exp(-Math.pow((rRatio-(3.95-0.55*d))/0.10,2))*
  Math.exp(d/0.9)*(d<0?1:0);
 const lead=Math.exp(-Math.pow((rRatio-(3.95-0.55*d))/0.10,2))*
  Math.exp(-d/0.9)*(d>0?1:0);
 const gore=1-0.65*Math.exp(-Math.pow(d/0.10,2))*
  Math.exp(-Math.pow((rRatio-3.95)/0.07,2)); // swept dark gore
 return {trail:trail,lead:lead,gore:gore,
  total:Math.min(1,(trail+lead))*gore};}
// Forward scattering: micron grains brighten toward phase 180deg;
// game proxy = brightening on the sunward ansa azimuth.
const SUN=[0.6,0.4,0.7]; // matches V20-V30
function sunAzimuth(){return Math.atan2(SUN[2],SUN[0]);}
function forwardScatter(theta){
 const c=Math.cos(angDiff(theta,sunAzimuth()));
 return 0.55+0.45*Math.pow(Math.max(0,c),3);} // labelled proxy
// Secondary bow: two internal reflections, 50.4deg red (inside) to
// 53.7deg violet (outside), ~40% dimmer than primary, Alexander
// dark band 42-50deg between the red edges.
const SECONDARY={redDeg:50.4,violetDeg:53.7,primaryRedDeg:42,
 darkBandDeg:[42,50],dimming:0.6,reflections:2};
function secondaryRadiusDeg(){return (SECONDARY.redDeg+SECONDARY.violetDeg)/2;}
function alexanderDarkness(angleDeg){
 // 1 inside the dark band, 0 at/outside the red edges
 if(angleDeg<=42||angleDeg>=50)return 0;
 return Math.sin(Math.PI*(angleDeg-42)/8);}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
// Secondary fogbow colour at normalized shadow radius r (footprint
// x1.45, band centre r=1.30): faint broad white, red INSIDE / blue
// OUTSIDE (reversed vs V30 primary), dark annulus at r 1.08-1.20.
function secondaryColour(r,radiusUm){
 const broaden=Math.pow(10/Math.max(2,radiusUm||10),1/3);
 const band=Math.exp(-Math.pow((r-1.30)/(0.11*broaden),2));
 let R=0.34*band,G=0.34*band,B=0.34*band; // dimmer: extra reflection
 R+=0.11*Math.exp(-Math.pow((r-1.20)/0.045,2));  // red inner edge
 B+=0.11*Math.exp(-Math.pow((r-1.41)/0.045,2));  // blue outer edge
 const dark=0.30*Math.exp(-Math.pow((r-1.14)/0.055,2)); // Alexander
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)],dark:dark};}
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
const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// E ring: diffuse torus peak 3.95R, wispy lead/trail fingers from
// corotating source, swept dark gore, forward-scatter sunward.
const ERING_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',                       // radius in planet radii
 ' if(rr<2.95||rr>4.90)discard;',                  // E torus only (8R truncated, labelled)
 ' float theta=atan(vP.y,vP.x);',
 ' float peak=exp(-pow((rr-4.00)/0.28,2.0));',     // Enceladus orbit 3.95R, plasma-dragged out
 ' float tail=0.45*exp(-max(0.0,rr-4.00)/0.85)*step(4.00,rr);',
 ' float inner=0.30*exp(-max(0.0,3.95-rr)/0.35)*(1.0-step(3.95,rr));',
 ' float torus=min(1.0,peak+tail+inner);',
 ' float src=0.03*uTime;',                         // corotating plume source
 ' float d=theta-src;',
 ' d=mod(d+3.14159265,6.2831853)-3.14159265;',
 ' float ridge=exp(-pow((rr-(3.95-0.55*d))/0.10,2.0));', // Kepler lead/trail ridge
 ' float finger=ridge*exp(-abs(d)/0.9);',          // wispy fingers both ways
 ' float gore=1.0-0.65*exp(-pow(d/0.10,2.0))*exp(-pow((rr-3.95)/0.07,2.0));',
 ' float fwd=0.55+0.45*pow(max(0.0,cos(theta-0.86217)),3.0);', // forward scatter sunward
 ' float light=clamp((torus*0.38+finger*0.55)*gore*fwd,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.82,0.88,1.0),tint,0.14);',  // water-ice grains
 ' float alpha=clamp(light*0.80,0.0,0.85);',
 ' if(alpha<0.008)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Secondary fogbow: faint broad white band, red inside/blue
// outside (reversed), Alexander dark annulus inside it. Normal
// blending: dark band paints translucent slate, bow paints light.
const SECONDARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.62,1.62-uSoft,r);',
 ' float broaden=pow(10.0/max(2.0,uDrop),0.3333);', // diffraction width
 ' float band=exp(-pow((r-1.30)/(0.11*broaden),2.0));', // secondary ~51deg
 ' vec3 col=vec3(0.34)*band;',                      // ~40% dimmer than primary
 ' col.r+=0.11*exp(-pow((r-1.20)/0.045,2.0));',     // red INNER edge (reversed)
 ' col.b+=0.11*exp(-pow((r-1.41)/0.045,2.0));',     // blue OUTER edge
 ' float dark=0.30*exp(-pow((r-1.14)/0.055,2.0));', // Alexander dark band
 ' col=mix(col,col*tint*1.6,0.06);',
 ' vec3 slate=vec3(0.10,0.11,0.16);',
 ' float lightA=uAlpha*edge*max(col.r,max(col.g,col.b))*2.2;',
 ' float darkA=uAlpha*edge*dark;',
 ' vec3 outCol=(col*2.6*lightA+slate*darkA)/max(0.001,lightA+darkA);',
 ' float alpha=clamp(lightA+darkA,0.0,0.9);',
 ' if(alpha<0.004)discard;',
 ' gl_FragColor=vec4(outCol,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV31 E ring torus')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,eRings:0,cloudLobes:0,secondaryFogbows:0,positionsMoved:0};
 let eRings=0,secondaryFogbows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:ERING_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*E_RING.discInnerR,R*E_RING.discOuterR,160,1),mat);
  disc.name='SkyV31 E ring torus';disc.frustumCulled=false;
  disc.renderOrder=3; // above V30 G ring 2
  if(disc.userData)disc.userData.skyV31=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});eRings++;});
 // secondary fogbow on the shadow footprint of largest airborne lobes
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.worldR>=1.2&&s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const sinEl=sunSinEl(),az=downSunAzimuth();
 if(THREE.PlaneGeometry)sized.slice(0,24).forEach((s,ci)=>{
  const g=elongate(sinEl,s.worldR,s.w.y);
  const off=shadowOffset(s.w.y);
  const extra=(g.stretch-1)*s.worldR*0.5; // same centre as V24 halo
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+31.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:SECONDARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  // normal blending (not additive): Alexander band must darken
  mat.polygonOffset=true;mat.polygonOffsetFactor=-5;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV31 shadow secondary fogbow';bow.frustumCulled=false;
  bow.renderOrder=8; // above V30 fogbow 7
  if(bow.userData)bow.userData.skyV31=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.45,minor=s.worldR*1.25*1.45;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.13-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});secondaryFogbows++;});
 return {planets:Math.min(planets.length,12),eRings:eRings,
  cloudLobes:sized.length,secondaryFogbows:secondaryFogbows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV31={enhance:enhance,tick:tick,density:density,
 E_RING:E_RING,torusDensity:torusDensity,sourceLongitude:sourceLongitude,
 fingerBrightness:fingerBrightness,forwardScatter:forwardScatter,
 sunAzimuth:sunAzimuth,SECONDARY:SECONDARY,
 secondaryRadiusDeg:secondaryRadiusDeg,alexanderDarkness:alexanderDarkness,
 dropletRadius:dropletRadius,secondaryColour:secondaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},ERING_FRAG:ERING_FRAG,
 SECONDARY_FRAG:SECONDARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
