// Sky/Planets/Cloud-Boxes V30 (ring G-ring arc + cloud-box shadow
// fogbow supernumerary arcs, Pope Dec 30) additive on V3-V29.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V29 now WIRED by surgeon (modules/sky-v29.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 244,869 B,
// SkyPlanetsV30 grep=0 — not touched). Rings ended at the F sliver
// (2.35R disc edge). Real Saturn has one more: the dusty G ring,
// whose bright ARC sits on its inner edge at 167,496 km = 2.78R,
// ~250 km wide radially, confined to <60deg of longitude by the 7:6
// corotation eccentricity resonance with Mimas (resonant argument
// phi = 7*lambda_Mimas - 6*lambda - varpi_Mimas = 180deg). Embedded
// in the arc is Aegaeon, a ~500 m moonlet librating ~10deg in the
// same resonance; micrometeoroid impacts on arc bodies release
// 1-10 um dust that brightens the arc, and magnetospheric plasma
// drags fine dust outward to build the diffuse ~6,000 km-wide G ring
// proper, with a narrow dark gap just beyond the arc. V30: ONE G-ring
// disc 2.35R-2.95R (starts exactly where the V13-V29 disc ends, so
// nothing overlaps or moves) as CHILD of each ringed planet (R>=8,
// cap 12, V13 exact seeded tilt), renderOrder 2 above V29 F ring 1;
// shader paints the faint diffuse G band all the way around, the
// bright 60deg arc on its inner edge slowly corotating/librating,
// an outward dust tail, and the dark gap beyond the arc. Arc
// contrast exaggerated for game scale, labelled.
// Cloud shadows had rainbow fringe (V28) + glory rings (V29) but no
// FOGBOW: the broad, almost-white bow at 35-40deg from the antisolar
// point (inside the 42deg rainbow) formed when fog droplets are
// 5-20 um radius — diffraction broadens each colour until they
// overlap into white, leaving only a red outer edge and bluish inner
// edge. When droplets are near-uniform, inner SUPERNUMERARY arcs
// appear, more strongly coloured than the main bow; their spacing
// scales as (lambda/a)^(2/3) (Airy fold caustic, maxima at Airy
// argument -1.0188, -3.2482, -4.8201...), so smaller droplets spread
// the supernumeraries wider. V30: ONE fogbow ellipse per largest
// airborne lobe (cap 24), child of lobe at world ground y=0.12
// through the parent chain (V22-V29 method), V24 halo footprint
// x1.10, renderOrder 7 above V29 glory 6; broad white primary band
// with red-outside/blue-inside fringe + three pastel supernumerary
// arcs inside it, seeded droplet radius sets supernumerary spacing.
// Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV30.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23-V29).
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
// G ring facts (Cassini): arc at 167,496 km = 2.78 Saturn radii,
// 250 km radial width, <60deg longitude, 7:6 CER with Mimas,
// Aegaeon ~500 m librating ~10deg, dust 1-10 um, diffuse G ring
// ~6,000 km wide fed by plasma-dragged dust, dark gap beyond arc.
const G_RING={arcRadiusR:2.78,arcWidthKm:250,arcSpanDeg:60,
 ringWidthKm:6000,resonance:[7,6],aegaeonM:500,librationDeg:10,
 dustUm:[1,10],discInnerR:2.35,discOuterR:2.95};
// Resonant argument phi = 7*lambda_Mimas - 6*lambda - varpi_Mimas;
// trapped material librates about phi = 180deg.
function resonantArgument(lambdaMimas,lambda,varpiMimas){
 return 7*lambdaMimas-6*lambda-varpiMimas;}
// Arc centre longitude at time t: slow corotation + Aegaeon-style
// libration +-10deg (game-scale period, labelled).
function arcCentre(t){
 return 0.05*(t||0)+(G_RING.librationDeg*Math.PI/180)*
  Math.sin(0.11*(t||0));}
function angDiff(a,b){
 let d=(a-b)%(2*Math.PI);
 if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;}
// Bright arc intensity 0..1 at (theta, rRatio, t): confined to the
// 60deg span about the librating centre, narrow radially at 2.78R.
function arcBrightness(theta,rRatio,t){
 const half=G_RING.arcSpanDeg*Math.PI/360; // 30deg half-span
 const d=Math.abs(angDiff(theta,arcCentre(t)));
 const lon=Math.exp(-Math.pow(d/(half*0.62),2));
 const rad=Math.exp(-Math.pow((rRatio-G_RING.arcRadiusR)/0.012,2));
 return lon*rad;}
// Diffuse G band 0..1: faint full ring fed by outward-dragged dust,
// peak just outside the arc, narrow dark gap beyond the arc radius.
function gBandBrightness(theta,rRatio,t){
 if(rRatio<2.70||rRatio>2.95)return 0;
 const band=Math.exp(-Math.pow((rRatio-2.845)/0.055,2));
 const gap=1-0.75*Math.exp(-Math.pow((rRatio-2.815)/0.008,2));
 const tail=0.35*Math.exp(-Math.max(0,rRatio-G_RING.arcRadiusR)/0.09)*
  Math.exp(-Math.pow(Math.abs(angDiff(theta,arcCentre(t)))/1.1,2));
 return Math.min(1,band*gap*0.55+tail);}
// Fogbow: primary at 35-40deg (inside 42deg rainbow), white because
// 5-20 um droplets diffract colours into overlap; supernumerary
// spacing scales (lambda/a)^(2/3), Airy maxima -1.0188/-3.2482/-4.8201.
const AIRY_MAXIMA=[1.0188,3.2482,4.8201];
function fogbowRadiusDeg(radiusUm){
 // smaller droplets: broader, slightly smaller-radius white bow
 return 40-5*Math.exp(-Math.max(1,radiusUm)/8);}
function supernumerarySpacingDeg(lambdaUm,radiusUm){
 return Math.pow(lambdaUm/Math.max(1,radiusUm),2/3)*180/Math.PI*0.55;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
// Fogbow colour at normalized shadow radius r: broad white primary
// band near r=1.05 (red outside/blue inside fringe) + three pastel
// supernumerary arcs inside, spacing widening for smaller droplets.
function fogbowColour(r,radiusUm){
 const spacing=Math.pow(10/Math.max(2,radiusUm||10),2/3);
 const band=Math.exp(-Math.pow((r-1.05)/0.13,2)); // broad white bow
 let R=0.55*band,G=0.55*band,B=0.55*band;
 R+=0.16*Math.exp(-Math.pow((r-1.17)/0.05,2));   // red outer edge
 B+=0.16*Math.exp(-Math.pow((r-0.93)/0.05,2));   // blue inner edge
 const amps=[0.20,0.13,0.08];
 for(let k=0;k<3;k++){
  const c=0.82-k*0.13*spacing;
  const w=0.035*spacing;
  B+=amps[k]*Math.exp(-Math.pow((r-(c-0.025*spacing))/w,2));
  G+=amps[k]*0.9*Math.exp(-Math.pow((r-c)/w,2));
  R+=amps[k]*Math.exp(-Math.pow((r-(c+0.03*spacing))/w,2));}
 return [Math.min(1,R),Math.min(1,G),Math.min(1,B)];}
const SUN=[0.6,0.4,0.7]; // matches V20-V29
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
// G ring: faint diffuse band all around, bright 60deg arc on the
// inner edge at 2.78R corotating/librating, outward dust tail,
// narrow dark gap just beyond the arc.
const GRING_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',                       // radius in planet radii
 ' if(rr<2.70||rr>2.95)discard;',                  // G band only
 ' float theta=atan(vP.y,vP.x);',
 ' float centre=0.05*uTime+0.17453*sin(0.11*uTime);', // corotate + 10deg libration
 ' float d=theta-centre;',
 ' d=mod(d+3.14159265,6.2831853)-3.14159265;',
 ' float arc=exp(-pow(d/0.325,2.0))*exp(-pow((rr-2.78)/0.012,2.0));', // 60deg arc
 ' float band=exp(-pow((rr-2.845)/0.055,2.0));',  // diffuse G ring
 ' float gap=1.0-0.75*exp(-pow((rr-2.815)/0.008,2.0));', // dark gap beyond arc
 ' float tail=0.35*exp(-max(0.0,rr-2.78)/0.09)*exp(-pow(d/1.1,2.0));', // dust dragged out
 ' float light=clamp(band*gap*0.30+tail+arc*0.95,0.0,1.0);',
 ' vec3 bright=mix(vec3(1.0,0.98,0.94),tint,0.12);',
 ' vec3 dust=mix(vec3(0.55,0.52,0.60),tint,0.18);',
 ' vec3 col=mix(dust,bright,arc);',
 ' float alpha=clamp(light*0.85,0.0,0.9);',
 ' if(alpha<0.008)discard;',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Fogbow: broad white primary band, red outer / blue inner fringe,
// three pastel supernumerary arcs inside, droplet-set spacing.
const FOGBOW_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.45,1.45-uSoft,r);',
 ' float spacing=pow(10.0/max(2.0,uDrop),0.6667);', // (lambda/a)^(2/3)
 ' float band=exp(-pow((r-1.05)/0.13,2.0));',     // broad white bow
 ' vec3 col=vec3(0.55)*band;',
 ' col.r+=0.16*exp(-pow((r-1.17)/0.05,2.0));',    // red outer edge
 ' col.b+=0.16*exp(-pow((r-0.93)/0.05,2.0));',    // blue inner edge
 ' for(int k=0;k<3;k++){',
 '  float fk=float(k);',
 '  float amp=0.20*exp(-fk*0.45);',               // supernumeraries dim inward
 '  float c=0.82-fk*0.13*spacing;',
 '  float w=0.035*spacing;',
 '  col.b+=amp*exp(-pow((r-(c-0.025*spacing))/w,2.0));',
 '  col.g+=amp*0.9*exp(-pow((r-c)/w,2.0));',
 '  col.r+=amp*exp(-pow((r-(c+0.03*spacing))/w,2.0));}',
 ' col=mix(col,col*tint*1.6,0.06);',
 ' float alpha=uAlpha*edge;',
 ' if(alpha*max(col.r,max(col.g,col.b))<0.004)discard;',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV30 G ring arc')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,gRings:0,cloudLobes:0,fogbows:0,positionsMoved:0};
 let gRings=0,fogbows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:GRING_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*G_RING.discInnerR,R*G_RING.discOuterR,160,1),mat);
  disc.name='SkyV30 G ring arc';disc.frustumCulled=false;
  disc.renderOrder=2; // above V29 F ring 1
  if(disc.userData)disc.userData.skyV30=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});gRings++;});
 // fogbow on the shadow footprint of largest airborne lobes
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
   vertexShader:BLOB_VERT,fragmentShader:FOGBOW_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-4;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV30 shadow fogbow';bow.frustumCulled=false;
  bow.renderOrder=7; // above V29 glory rings 6
  if(bow.userData)bow.userData.skyV30=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.10,minor=s.worldR*1.25*1.10;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.12-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});fogbows++;});
 return {planets:Math.min(planets.length,12),gRings:gRings,
  cloudLobes:sized.length,fogbows:fogbows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV30={enhance:enhance,tick:tick,density:density,
 G_RING:G_RING,resonantArgument:resonantArgument,arcCentre:arcCentre,
 arcBrightness:arcBrightness,gBandBrightness:gBandBrightness,
 AIRY_MAXIMA:AIRY_MAXIMA,fogbowRadiusDeg:fogbowRadiusDeg,
 supernumerarySpacingDeg:supernumerarySpacingDeg,
 dropletRadius:dropletRadius,fogbowColour:fogbowColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},GRING_FRAG:GRING_FRAG,
 FOGBOW_FRAG:FOGBOW_FRAG};
})(typeof window!=='undefined'?window:globalThis);
