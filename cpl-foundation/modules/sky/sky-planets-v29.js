// Sky/Planets/Cloud-Boxes V29 (ring F-ring streamer-channels + clumps
// + cloud-box shadow glory rings, Pope Dec 30) additive on V3-V28.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V28 now WIRED by surgeon (modules/sky-v28.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 244,342 B,
// SkyPlanetsV29 grep=0 — not touched). Rings had density/Saturnshine/
// spokes/surge/wakes/density+bending waves but the F ring (u>=0.97
// sliver in V13 density) was a smooth strand. Real F ring: narrow
// braided multi-strand core shepherded by Prometheus (inside) and
// Pandora (outside); every 14.7 h Prometheus at apoapse pulls a
// streamer of material out and leaves a dark channel, the next
// streamer 3.2deg of longitude ahead, 10-15 streamer-channels visible
// at once, Keplerian shear slanting channels downstream, same region
// re-encountered every 67.6 days. Perturbed regions go gravitationally
// unstable: optically thick clumps/knots near the core, some casting
// shadows, long-lived coherent clumps that may collapse to 10-20 km
// moonlets; fans of channels share a common origin at embedded
// moonlets. Strands wiggle ~100 km radially. V29: ONE F-ring disc
// 1.35R-2.35R (exact V13 extent) as CHILD of each ringed planet
// (R>=8, cap 12, V13 exact seeded tilt), renderOrder 1 above V28
// bending waves 0; shader paints ONLY the F sliver: three braided
// strands, diagonal dark streamer-channels at 3.2deg spacing sheared
// by radius, bright clump knots along the core, fan channels.
// Channel/clump contrast exaggerated for game scale, labelled.
// Cloud-shadow edges had caustics (V27) + rainbow fringe (V28) but no
// GLORY: concentric coloured rings around the antisolar point where
// the observer's shadow falls, backscattered by uniform small cloud
// droplets (radii ~4-25 um, most vivid 10-30 um diameter), each ring
// red outside / blue inside, successively dimmer, innermost red ring
// ~24/r degrees (r in um; 2.4deg at r=10), further red rings
// ~37/r, 56/r, 76/r, spacing ~lambda/2r; surface waves on droplets
// (van de Hulst), not geometric optics. V29: ONE glory ellipse per
// largest airborne lobe (cap 24), child of lobe at world ground
// y=0.11 through the parent chain (V22-V28 method), V24 halo
// footprint x1.06, renderOrder 6 above V28 rainbow 5; bluish central
// aureole + four concentric spectral rings centred on the shadow
// (antisolar spot), seeded droplet radius sets ring spacing.
// Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV29.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23-V28).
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
// F ring facts (Cassini): core in the u>=0.97 sliver, Prometheus
// period 14.7 h, new streamer 3.2deg ahead each apoapse, 10-15
// channels visible, same longitude re-encountered every 67.6 days,
// clumps may collapse to 10-20 km moonlets, strand wiggle ~100 km.
const F_RING={uCore:0.985,channelSpacingDeg:3.2,periodH:14.7,
 repeatDays:67.6,channelsVisible:[10,15],clumpMoonletKm:[10,20],
 strandWiggleKm:100,strands:[0.968,0.982,0.996]};
// Kepler: omega ~ r^-3/2 (normalized), shear d(omega)/dr ~ -3/2 r^-5/2
// — inner material laps outer, slanting streamer-channels downstream.
function keplerOmega(rRatio){return Math.pow(Math.max(0.01,rRatio),-1.5);}
function shearRate(rRatio){return -1.5*Math.pow(Math.max(0.01,rRatio),-2.5);}
// Braided strand centre (u) vs longitude: ~100 km radial wiggle,
// strands phase-shifted so they braid past each other.
function strandRadius(strand,theta){
 const base=F_RING.strands[strand]!==undefined?F_RING.strands[strand]:F_RING.uCore;
 return base+0.0035*Math.sin(theta*9+strand*2.1);}
// Dark streamer-channel strength 0..1 at (theta,u,t): channels every
// 3.2deg, sheared diagonally across the F sliver (shift grows with
// u), pattern drifting at game scale. Zero outside the F ring.
function channelDarkness(theta,u,t){
 if(u<0.955||u>1)return 0;
 const spacing=F_RING.channelSpacingDeg*Math.PI/180;
 const shift=(u-F_RING.uCore)*38; // Kepler shear slant across strands
 let c=((theta+shift-0.02*(t||0))/spacing)%1;if(c<0)c+=1;
 const dist=Math.min(c,1-c)*spacing;
 const radial=Math.exp(-Math.pow((u-F_RING.uCore)/0.02,2));
 return Math.exp(-Math.pow(dist/0.014,2))*radial;}
// Bright clump/knot intensity 0..1: discontinuous knots along the
// core (gravitationally coherent clumps), dark between knots.
function clumpIntensity(theta,u){
 if(u<0.955||u>1)return 0;
 const radial=Math.exp(-Math.pow((u-F_RING.uCore)/0.012,2));
 const knot=Math.pow(Math.max(0,Math.sin(theta*43+1.7*Math.sin(theta*7))),8);
 return knot*radial;}
// Glory: red-ring angular radii ~24/r, 37/r, 56/r, 76/r degrees
// (r = droplet radius in um); spacing ~lambda/(2r).
const GLORY_RED=[24,37,56,76];
function gloryRingRadiusDeg(order,radiusUm){
 const k=GLORY_RED[order]!==undefined?GLORY_RED[order]:0;
 return k/Math.max(0.5,radiusUm);}
function glorySpacingDeg(lambdaUm,radiusUm){
 return (lambdaUm/(2*Math.max(0.5,radiusUm)))*180/Math.PI;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
// Glory colour at normalized shadow radius r: bluish central aureole
// + four concentric rings, each blue-inside/red-outside, dimmer
// outward, smaller droplets spread rings wider. [r,g,b] 0..1.
function gloryColour(r,radiusUm){
 const spacing=10/Math.max(2,radiusUm||10);
 let R=0.10*Math.exp(-Math.pow(r/0.20,2));
 let G=0.16*Math.exp(-Math.pow(r/0.20,2));
 let B=0.42*Math.exp(-Math.pow(r/0.22,2)); // bluish aureole centre
 const amps=[0.24,0.14,0.085,0.05];
 for(let k=0;k<4;k++){
  const c=0.30+k*0.16*spacing;
  const w=0.045*spacing*(1+k*0.25);
  B+=amps[k]*Math.exp(-Math.pow((r-(c-0.035*spacing))/w,2)); // blue inside
  G+=amps[k]*0.85*Math.exp(-Math.pow((r-c)/w,2));
  R+=amps[k]*Math.exp(-Math.pow((r-(c+0.045*spacing))/w,2));} // red outside
 return [Math.min(1,R),Math.min(1,G),Math.min(1,B)];}
const SUN=[0.6,0.4,0.7]; // matches V20-V28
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
// F ring: three braided strands, dark diagonal streamer-channels
// every 3.2deg sheared by radius, bright clump knots on the core,
// fan channels from a common origin. Only the F sliver is painted.
const FRING_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' if(u<0.955||u>1.0)discard;',                    // F sliver only
 ' float theta=atan(vP.y,vP.x);',
 ' float core=exp(-pow((u-0.985)/0.02,2.0));',
 ' float strands=0.0;',
 ' for(int s=0;s<3;s++){float fs=float(s);',
 '  float base=0.968+fs*0.014;',
 '  float wig=0.0035*sin(theta*9.0+fs*2.1);',     // braided wiggle
 '  strands+=exp(-pow((u-base-wig)/0.0045,2.0));}',
 ' strands=min(1.0,strands);',
 ' float spacing=0.05585;',                        // 3.2deg in radians
 ' float shift=(u-0.985)*38.0;',                   // Kepler shear slant
 ' float c=fract((theta+shift-0.02*uTime)/spacing);',
 ' float dist=min(c,1.0-c)*spacing;',
 ' float channel=exp(-pow(dist/0.014,2.0))*core;', // dark gore
 ' float knot=pow(max(0.0,sin(theta*43.0+1.7*sin(theta*7.0))),8.0);',
 ' float clump=knot*exp(-pow((u-0.985)/0.012,2.0));', // bright knots
 ' float fan=exp(-pow((fract(theta/0.9+u*6.0)-0.5)*0.9/0.05,2.0))*core*0.35;',
 ' vec3 bright=mix(vec3(1.0,0.99,0.97),tint,0.10);',
 ' vec3 dark=vec3(0.08,0.09,0.14);',               // channel gore, never black
 ' float light=clamp(strands*0.55+clump*0.9+fan,0.0,1.0);',
 ' vec3 col=mix(dark,bright,light);',
 ' float alpha=clamp(core*(0.25+strands*0.6+clump*0.8)+channel*0.55,0.0,0.9);',
 ' if(alpha<0.01)discard;',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Glory: bluish aureole + four concentric rings centred on the
// shadow (antisolar spot), blue-inside/red-outside per ring,
// droplet radius sets spacing, dimmer outward.
const GLORY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',                           // centred on antisolar spot
 ' float edge=smoothstep(1.30,1.30-uSoft,r);',
 ' float spacing=10.0/max(2.0,uDrop);',            // smaller drops, wider rings
 ' vec3 col=vec3(0.10,0.16,0.42)*exp(-pow(r/0.22,2.0));', // bluish aureole
 ' for(int k=0;k<4;k++){',
 '  float fk=float(k);',
 '  float amp=0.24*exp(-fk*0.55);',               // rings dimmer outward
 '  float c=0.30+fk*0.16*spacing;',
 '  float w=0.045*spacing*(1.0+fk*0.25);',
 '  col.b+=amp*exp(-pow((r-(c-0.035*spacing))/w,2.0));', // blue inside
 '  col.g+=amp*0.85*exp(-pow((r-c)/w,2.0));',
 '  col.r+=amp*exp(-pow((r-(c+0.045*spacing))/w,2.0));}', // red outside
 ' col=mix(col,col*tint*1.6,0.08);',
 ' float alpha=uAlpha*edge;',
 ' if(alpha*max(col.r,max(col.g,col.b))<0.004)discard;',
 ' gl_FragColor=vec4(col*3.0,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV29 F ring streamer clumps')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,fRings:0,cloudLobes:0,glories:0,positionsMoved:0};
 let fRings=0,glories=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:FRING_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV29 F ring streamer clumps';disc.frustumCulled=false;
  disc.renderOrder=1; // above V28 bending waves 0
  if(disc.userData)disc.userData.skyV29=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});fRings++;});
 // glory rings on the shadow footprint of largest airborne lobes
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
   vertexShader:BLOB_VERT,fragmentShader:GLORY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-4;
  const glory=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  glory.name='SkyV29 shadow glory rings';glory.frustumCulled=false;
  glory.renderOrder=6; // above V28 rainbow fringe 5
  if(glory.userData)glory.userData.skyV29=1;
  if(glory.rotation){glory.rotation.x=-Math.PI/2;glory.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.06,minor=s.worldR*1.25*1.06;
  if(glory.position&&glory.position.set)
   glory.position.set((landX-s.w.x)/s.w.sx,(0.11-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(glory.scale&&glory.scale.set)
   glory.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(glory);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});glories++;});
 return {planets:Math.min(planets.length,12),fRings:fRings,
  cloudLobes:sized.length,glories:glories,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV29={enhance:enhance,tick:tick,density:density,
 F_RING:F_RING,keplerOmega:keplerOmega,shearRate:shearRate,
 strandRadius:strandRadius,channelDarkness:channelDarkness,
 clumpIntensity:clumpIntensity,
 GLORY_RED:GLORY_RED,gloryRingRadiusDeg:gloryRingRadiusDeg,
 glorySpacingDeg:glorySpacingDeg,dropletRadius:dropletRadius,
 gloryColour:gloryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},FRING_FRAG:FRING_FRAG,
 GLORY_FRAG:GLORY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
