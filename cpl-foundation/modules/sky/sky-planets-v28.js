// Sky/Planets/Cloud-Boxes V28 (ring bending-wave vertical corrugation
// + cloud-box shadow rainbow diffraction fringe, Pope Dec 30) additive
// on V3-V27. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V27 now WIRED by surgeon (modules/sky-v27.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 243,800 B,
// SkyPlanetsV28 grep=0 — not touched). Rings had density/Saturnshine/
// spokes/surge/wakes/density waves but no BENDING waves: an inclined
// moon (Mimas, orbit tilted ~1.6deg) launches a tightly-wrapped spiral
// at its inner vertical resonance that displaces ring material UP AND
// DOWN out of the plane instead of bunching it — a corrugated tin-roof
// sheet. Mimas 5:3 in the outer A ring: vertical amplitude ~250-450 m,
// local slopes ~10deg; Titan nodal (-1:0) wave in the inner C ring:
// amplitudes 500-1500 m, slopes up to 45deg. Corrugation wavelength
// shrinks with distance from resonance (wavenumber grows, phase
// quadratic like V27), amplitude rises then viscously damps. The look
// is SLOPE shading: facets tilted toward the sun/viewer brighten, away
// facets darken, and the bright/dark pattern REVERSES between near and
// far sides of the ring and fades near the ansae; visibility is set by
// the effective opening angle tan(B_eff)=tan(B)/cos(phi). V28: ONE
// corrugation disc 1.35R-2.35R (exact V13 extent) as CHILD of each
// ringed planet (R>=8, cap 12, V13 exact seeded tilt), renderOrder 0
// above V27 density waves -1; two trains (m=3 Mimas 5:3 A-ring,
// m=1 Titan nodal C-ring), density-mirrored so Cassini/Encke/Keeler
// stay dark, pattern drift labelled game-scale. Real amplitudes are
// ~1e-5 of ring radius — slope shading exaggerated, labelled.
// Cloud-shadow edges had caustics (V27) but no rainbow fringe: thin
// cloud edges with uniform small droplets (radii ~1-15 um) diffract
// sunlight into iridescent bands parallel to the edge — the corona
// Airy pattern, fringe angle theta=asin(m*lambda/r_drop), order
// parameters m=0/0.819/1.346/1.858 with relative intensities
// 1/0.017/0.004/0.0017 (outer orders exaggerated in shader, labelled),
// red fringe ~1.4x wider than blue so each band runs blue-inside to
// red-outside (opposite a halo), colours pastel from unscattered
// white mixed in, smaller droplets = wider bands. V28: ONE rainbow
// ellipse per largest airborne lobe (cap 24), child of lobe at world
// ground y=0.10 through the parent chain (V22-V27 method), V24 halo
// footprint x1.02, renderOrder 5 above V27 caustic 4; three spectral
// orders at the shadow boundary, edge-parallel wobble, seeded droplet
// radius sets band spacing, sunward boost, never black.
// Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV28.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23/V25/V26/V27): C
// sparse, B densest, Cassini thin, A with Encke/Keeler gaps, F sliver.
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
// Bending-wave trains. uV = vertical resonance in ring-zone u,
// m = arm count, sigma sets (distance)*lambda = sigma (wavelength
// shrinks away from resonance), damp = viscous damping length in u,
// amp = peak vertical amplitude in planet radii (game-exaggerated;
// real Mimas 5:3 ~450 m on 60,000 km R ~ 7.5e-6 R, labelled),
// slope = peak local slope tan(angle): Mimas ~10deg, Titan up to
// 45deg (0.7 here ~35deg typical), pattern = drift (game-scale).
// Trains trail INWARD from resonance in this shader (x = uV - u).
const BENDING=[
 {uV:0.86,m:3,sigma:0.0013,damp:0.10,amp:0.010,slope:0.176,pattern:0.038}, // Mimas 5:3, A
 {uV:0.16,m:1,sigma:0.0008,damp:0.12,amp:0.016,slope:0.70,pattern:0.012}   // Titan nodal, C
];
function bendWavelength(u,train){
 const x=train.uV-u;
 return x>0?train.sigma/x:0;}
function bendEnvelope(u,train){
 const x=train.uV-u;
 if(x<=0)return 0;
 const rise=1-Math.exp(-x/(train.damp*0.15));
 return rise*Math.exp(-x/train.damp);}
function bendPhase(u,theta,t,train){
 const x=train.uV-u;
 return train.m*(theta-train.pattern*(t||0))+Math.PI*x*x/train.sigma;}
// Vertical displacement (planet radii, exaggerated) at (u,theta,t).
function corrugationHeight(u,theta,t,train){
 if(train.uV-u<=0)return 0;
 return train.amp*bendEnvelope(u,train)
  *Math.cos(bendPhase(u,theta,t,train))*Math.min(1,density(u)/0.35);}
// Local radial slope dz/dr (dimensionless): steepest where height
// crosses zero, zero at crests/troughs — the tin-roof facet angle.
function corrugationSlope(u,theta,t,train){
 if(train.uV-u<=0)return 0;
 return -train.slope*bendEnvelope(u,train)
  *Math.sin(bendPhase(u,theta,t,train))*Math.min(1,density(u)/0.35);}
function totalSlope(u,theta,t){
 if(u<0||u>1)return 0;
 let s=0;
 for(const tr of BENDING)s+=corrugationSlope(u,theta,t||0,tr);
 return s;}
// Slope shading: a facet brightens when its slope faces the sun
// azimuth in the ring plane; sign flips across the ansae, so near
// and far sides show reversed bright/dark bands (Cassini D-ring
// signature). Returns fractional brightness modulation.
function facetLight(slope,theta,sunTheta){
 return slope*Math.cos(theta-sunTheta);}
// Effective ring opening angle: tan(B_eff) = tan(B)/cos(phi), phi =
// azimuth between radial direction and line of sight in ring plane.
// Bending-wave visibility grows as B_eff drops toward edge-on.
function effectiveOpening(bDeg,phiDeg){
 const b=bDeg*Math.PI/180,phi=phiDeg*Math.PI/180;
 return Math.atan(Math.tan(b)/Math.cos(phi))*180/Math.PI;}
// Rainbow diffraction fringe (corona/iridescence). Droplet radius
// in um, wavelength in um. Fringe angle theta=asin(m*lambda/r).
const FRINGE_M=[0,0.819,1.346,1.858];       // diffraction parameters
const FRINGE_I=[1.0,0.01745,0.00415,0.00165]; // relative intensities
function fringeAngleDeg(lambdaUm,radiusUm,order){
 const m=FRINGE_M[order]||0;
 const s=Math.max(-1,Math.min(1,m*lambdaUm/Math.max(0.1,radiusUm)));
 return Math.asin(s)*180/Math.PI;}
function fringeIntensity(order){
 return FRINGE_I[order]!==undefined?FRINGE_I[order]:0;}
// Seeded uniform droplet radius per lobe: iridescence needs small,
// similar droplets; measured displays ~0.8-15 um, game uses 5-15 um.
function dropletRadius(seed){
 return 5+10*hash(seed*1.7+4.2);}
// Spectral band colour at normalized shadow radius r: three orders
// centred just outside the boundary, each blue-inside/red-outside
// (red fringe 0.65/0.45=1.44x wider), pastel from white admixture.
// Returns [r,g,b] 0..1, black far from the boundary.
function spectralBand(r,radiusUm){
 const spacing=10/Math.max(2,radiusUm||10); // smaller drops, wider
 let R=0,G=0,B=0;
 const orders=[0.10,0.055,0.03]; // exaggerated outer orders, labelled
 for(let k=0;k<3;k++){
  const c=0.98+k*0.075*spacing;
  const w=0.028*spacing*(1+k*0.35);
  B+=orders[k]*Math.exp(-Math.pow((r-(c-0.018*spacing))/w,2));
  G+=orders[k]*0.85*Math.exp(-Math.pow((r-c)/w,2));
  R+=orders[k]*Math.exp(-Math.pow((r-(c+0.026*spacing))/w,2));}
 const white=0.35*Math.max(R,G,B); // unscattered white -> pastel
 return [Math.min(1,R+white),Math.min(1,G+white),Math.min(1,B+white)];}
const SUN=[0.6,0.4,0.7]; // matches V20-V27
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){
 return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];} // down-sun landing shift
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);} // xz-plane angle
// V24 elongation reused so the rainbow sits on the halo footprint.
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
// Bending-wave corrugation: two vertical-resonance trains, slope
// shading with near/far reversal, density-mirrored, never black.
const BEND_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'float dens(float u){',
 ' if(u<0.0||u>1.0)return 0.0;float d;',
 ' if(u<0.20)d=0.16+0.10*(u/0.20);',
 ' else if(u<0.58)d=0.92+0.08*sin(u*140.0);',
 ' else if(u<0.68)d=0.07;',                        // Cassini stays dark
 ' else if(u<0.97){d=0.62+0.10*sin(u*110.0+2.0);',
 '  if(abs(u-0.82)<0.012)d=0.02;',                 // Encke gap
 '  if(abs(u-0.945)<0.006)d=0.02;}',               // Keeler gap
 ' else d=0.85;',                                  // F sliver
 ' return d;}',
 'float bend(float u,float theta,float uV,float m,float sigma,',
 '           float damp,float slope,float pattern){',
 ' float x=uV-u;if(x<=0.0)return 0.0;',
 ' float env=(1.0-exp(-x/(damp*0.15)))*exp(-x/damp);',
 ' float phase=m*(theta-pattern*uTime)+3.14159*x*x/sigma;',
 ' return -slope*env*sin(phase);}',                // local slope dz/dr
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' float d=dens(u);if(d<=0.01)discard;',
 ' float theta=atan(vP.y,vP.x);',
 ' float slope=bend(u,theta,0.86,3.0,0.0013,0.10,0.176,0.038)',
 '            +bend(u,theta,0.16,1.0,0.0008,0.12,0.70,0.012);',
 ' slope*=min(1.0,d/0.35);', // vertical wave visible even sparse C
 ' float sunAz=0.85;',                             // sun azimuth in ring plane
 ' float facet=slope*cos(theta-sunAz);',           // near/far reversal
 ' if(abs(facet)<0.004)discard;',
 ' vec3 bright=mix(vec3(0.99,0.98,1.0),tint,0.08);',
 ' vec3 dark=vec3(0.10,0.11,0.16);',               // shadowed facet, never black
 ' vec3 col=facet>0.0?bright:dark;',
 ' gl_FragColor=vec4(col,min(0.55,abs(facet)*1.9));}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Rainbow fringe: three Airy diffraction orders at the shadow
// boundary, blue-inside/red-outside per order, pastel, edge-parallel
// wobble, droplet radius sets spacing, sunward boost.
const RAINBOW_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float ang=atan(vP.y,vP.x);',
 ' float wob=0.02*sin(ang*5.0+uSeed)+0.012*sin(ang*9.0-uSeed*2.0);',
 ' float r=length(vP)+wob;',                       // bands follow the edge
 ' float edge=smoothstep(1.30,1.30-uSoft,r);',
 ' float spacing=10.0/max(2.0,uDrop);',            // smaller drops, wider
 ' float sunward=0.45+0.55*clamp(vP.x*0.5+0.5,0.0,1.0);',
 ' vec3 col=vec3(0.0);',
 ' for(int k=0;k<3;k++){',
 '  float fk=float(k);',
 '  float amp=0.10*exp(-fk*0.75);',               // outer orders fade
 '  float c=0.98+fk*0.075*spacing;',
 '  float w=0.028*spacing*(1.0+fk*0.35);',
 '  col.b+=amp*exp(-pow((r-(c-0.018*spacing))/w,2.0));', // blue inside
 '  col.g+=amp*0.85*exp(-pow((r-c)/w,2.0));',
 '  col.r+=amp*exp(-pow((r-(c+0.026*spacing))/w,2.0));}', // red outside
 ' float white=0.35*max(col.r,max(col.g,col.b));', // pastel admixture
 ' col+=white;',
 ' col=mix(col,col*tint*1.6,0.10);',
 ' float alpha=uAlpha*edge*sunward;',
 ' if(alpha*max(col.r,max(col.g,col.b))<0.004)discard;',
 ' gl_FragColor=vec4(col*3.2,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV28 bending wave corrugation')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,bendingWaves:0,cloudLobes:0,rainbows:0,positionsMoved:0};
 let bendingWaves=0,rainbows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:BEND_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV28 bending wave corrugation';disc.frustumCulled=false;
  disc.renderOrder=0; // above V27 density waves -1
  if(disc.userData)disc.userData.skyV28=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});bendingWaves++;});
 // rainbow fringes on the shadow footprint of largest airborne lobes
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
   vertexShader:BLOB_VERT,fragmentShader:RAINBOW_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-4;
  const fringe=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  fringe.name='SkyV28 shadow rainbow fringe';fringe.frustumCulled=false;
  fringe.renderOrder=5; // above V27 caustic fringe 4
  if(fringe.userData)fringe.userData.skyV28=1;
  if(fringe.rotation){fringe.rotation.x=-Math.PI/2;fringe.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.02,minor=s.worldR*1.25*1.02;
  if(fringe.position&&fringe.position.set)
   fringe.position.set((landX-s.w.x)/s.w.sx,(0.10-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(fringe.scale&&fringe.scale.set)
   fringe.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(fringe);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});rainbows++;});
 return {planets:Math.min(planets.length,12),bendingWaves:bendingWaves,
  cloudLobes:sized.length,rainbows:rainbows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV28={enhance:enhance,tick:tick,density:density,
 BENDING:BENDING,bendWavelength:bendWavelength,bendEnvelope:bendEnvelope,
 corrugationHeight:corrugationHeight,corrugationSlope:corrugationSlope,
 totalSlope:totalSlope,facetLight:facetLight,
 effectiveOpening:effectiveOpening,
 FRINGE_M:FRINGE_M,FRINGE_I:FRINGE_I,fringeAngleDeg:fringeAngleDeg,
 fringeIntensity:fringeIntensity,dropletRadius:dropletRadius,
 spectralBand:spectralBand,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},BEND_FRAG:BEND_FRAG,
 RAINBOW_FRAG:RAINBOW_FRAG};
})(typeof window!=='undefined'?window:globalThis);
