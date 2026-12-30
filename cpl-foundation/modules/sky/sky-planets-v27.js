// Sky/Planets/Cloud-Boxes V27 (ring density-wave spiral trains
// + cloud-box wet-ground shadow caustic fringe, Pope Dec 30) additive
// on V3-V26. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V26 now WIRED by surgeon (modules/sky-v26.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 243,269 B,
// SkyPlanetsV27 grep=0 — not touched). Rings had density/Saturnshine/
// spokes/surge/wakes but no spiral density-wave trains: moons launch
// tightly-wound trailing spiral waves at inner Lindblad resonances
// (m(n-Omega_p) = -kappa); the wave propagates outward toward the
// perturber, its wavelength shrinking with distance from resonance,
// (r-rL)*lambda = const (proportional to surface density sigma), so
// phase accumulates quadratically, phase ~ (r-rL)^2. Amplitude rises
// downstream of resonance then viscously damps over tens of
// wavelengths (Janus 2:1 in the B ring rings for hundreds of crests
// where damping is weak; A-ring trains damp faster). Bright crests are
// overdense, troughs underdense; every m-th crest is the same spiral
// arm encircling the planet. V27: ONE wave-train disc 1.35R-2.35R
// (exact V13 extent) as CHILD of each ringed planet (R>=8, cap 12,
// V13 exact seeded tilt), renderOrder -1 above V26 wakes -2; three
// trains (m=2 B-ring long train, m=6 and m=7 A-ring trains),
// density-mirrored so Cassini/Encke/Keeler stay dark, pattern rotates
// at each train's pattern speed (labelled game-scale slowdown).
// Cloud shadows on wet ground (V26 sheen) lacked the caustic fringe:
// a rippled water film is a field of weak lenses (Snell n=1.333);
// where surface curvature focuses refracted sunlight the Jacobian of
// the surface-to-ground mapping shrinks toward zero and intensity
// spikes as I ~ 1/|J|, J ~ 1 + d*(n-1)*laplacian(h) — bright fold
// lines, dim where rays spread, energy conserved. At a cloud-shadow
// edge the direct beam returns through the wet film first, so the
// fringe concentrates sunward of the shadow boundary, with slight
// chromatic dispersion (n varies with wavelength). V27: ONE caustic
// ellipse per largest airborne lobe (cap 24), child of lobe at world
// ground y=0.09 through the parent chain (V22/V24/V25/V26 method),
// V24 halo footprint x0.98, renderOrder 4 above V26 wet sheen 3;
// two scrolling Voronoi layers (bright cell borders = fold lines,
// power-sharpened), RGB split by dispersion, sunward fringe boost,
// warm sun tint, never black. Procedural, depthWrite off, fog off.
// Moved: 0. Usage: SkyPlanetsV27.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23/V25/V26): C sparse,
// B densest, Cassini thin, A with Encke/Keeler gaps, F sliver.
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
// Density-wave trains. uL = resonance location in ring-zone u
// (0=C inner .. 1=F outer), m = arm count / resonance order,
// sigma = surface-density scale setting (r-rL)*lambda = sigma,
// damp = viscous damping length in u (B-ring Janus 2:1 long,
// A-ring trains shorter), amp = peak fractional density amplitude,
// pattern = pattern-speed drift (game-scale, labelled slowdown).
const TRAINS=[
 {uL:0.24,m:2,sigma:0.0016,damp:0.30,amp:0.16,pattern:0.021}, // Janus 2:1, B
 {uL:0.70,m:6,sigma:0.0011,damp:0.16,amp:0.20,pattern:0.047}, // Janus 6:5, A
 {uL:0.80,m:7,sigma:0.0009,damp:0.11,amp:0.14,pattern:0.055}  // Prometheus, A
];
// Wavelength in u: lambda = sigma/(u-uL) — shrinks downstream of
// resonance (the defining density-wave signature). 0 at/inside uL.
function wavelength(u,train){
 const x=u-train.uL;
 return x>0?train.sigma/x:0;}
// Envelope: zero at resonance, rises over ~1 damping-rise length as
// the wave goes nonlinear, then viscous exponential damping.
function waveEnvelope(u,train){
 const x=u-train.uL;
 if(x<=0)return 0;
 const rise=1-Math.exp(-x/(train.damp*0.18));
 return train.amp*rise*Math.exp(-x/train.damp);}
// Fractional density modulation of one train at (u, theta, t):
// trailing spiral phase = m*(theta - pattern*t) - pi*(u-uL)^2/sigma
// (phase integral of k=2pi/lambda with lambda=sigma/(u-uL) gives the
// quadratic term). Crests sharpened (nonlinear wave: narrow bright
// crests, broad troughs) via sign-preserving power.
function waveTrain(u,theta,t,train){
 const x=u-train.uL;
 if(x<=0)return 0;
 const phase=train.m*(theta-train.pattern*(t||0))
   -Math.PI*x*x/train.sigma;
 const c=Math.cos(phase);
 const sharp=Math.sign(c)*Math.pow(Math.abs(c),1.6);
 return waveEnvelope(u,train)*sharp*Math.min(1,density(u)/0.6);}
// Total modulation from all trains, density-mirrored.
function waveModulation(u,theta,t){
 if(u<0||u>1)return 0;
 let s=0;
 for(const tr of TRAINS)s+=waveTrain(u,theta,t||0,tr);
 return s;}
// Caustic optics. Water film n=1.333 (V26). Snell refraction of the
// sun beam, Jacobian focusing I ~ 1/|J| capped (wave optics caps the
// geometric divergence at a finite Airy peak), focal depth of a
// shallow crest f ~ n*R/(n-1) ~ 4R, dispersion dn across visible.
const N_WATER=1.333;
const DISPERSION=0.006; // n_blue - n_red, water visible band ~0.006
function snellAngle(incidenceDeg){
 const s=Math.sin(incidenceDeg*Math.PI/180)/N_WATER;
 return Math.asin(Math.max(-1,Math.min(1,s)))*180/Math.PI;}
function causticIntensity(laplacian,depth){
 const J=1+depth*(N_WATER-1)*laplacian;
 const raw=1/Math.max(0.08,Math.abs(J)); // Airy cap, labelled
 return Math.min(6,raw);}
function focalDepth(radiusOfCurvature){
 return N_WATER*radiusOfCurvature/(N_WATER-1);}
function causticFringe(r,sunward){
 // Fringe concentrates just inside the shadow boundary (r~0.9),
 // stronger on the sunward side where the beam returns first.
 const band=Math.exp(-Math.pow((r-0.90)/0.13,2));
 const sun=0.45+0.55*Math.max(0,Math.min(1,sunward));
 return band*sun;}
const SUN=[0.6,0.4,0.7]; // matches V20-V26
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){
 return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];} // down-sun landing shift
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);} // xz-plane angle
// V24 elongation reused so the caustic sits inside the halo footprint.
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
// Density-wave trains: quadratic-phase trailing spirals launched at
// three resonances, wavelength shrinking downstream, viscous damping,
// density-mirrored, crests bright / troughs dim, never black.
const WAVE_FRAG=[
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
 'float train(float u,float theta,float uL,float m,float sigma,',
 '            float damp,float amp,float pattern){',
 ' float x=u-uL;if(x<=0.0)return 0.0;',
 ' float env=amp*(1.0-exp(-x/(damp*0.18)))*exp(-x/damp);',
 ' float phase=m*(theta-pattern*uTime)-3.14159*x*x/sigma;',
 ' float c=cos(phase);',
 ' return env*sign(c)*pow(abs(c),1.6);}',          // sharpened crests
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' float d=dens(u);if(d<=0.01)discard;',
 ' float theta=atan(vP.y,vP.x);',
 ' float mod=train(u,theta,0.24,2.0,0.0016,0.30,0.16,0.021)',
 '          +train(u,theta,0.70,6.0,0.0011,0.16,0.20,0.047)',
 '          +train(u,theta,0.80,7.0,0.0009,0.11,0.14,0.055);',
 ' mod*=min(1.0,d/0.6);',
 ' if(abs(mod)<0.004)discard;',
 ' vec3 bright=mix(vec3(0.98,0.97,1.0),tint,0.10);',
 ' vec3 dark=vec3(0.11,0.12,0.17);',               // troughs, never black
 ' vec3 col=mod>0.0?bright:dark;',
 ' gl_FragColor=vec4(col,abs(mod)*1.7);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Caustic fringe: two scrolling Voronoi layers, bright F2-F1 borders
// are the fold lines where refracted rays bunch (I ~ 1/|J|), power-
// sharpened, RGB-split by dispersion, concentrated sunward of the
// shadow boundary, warm sun tint over the V26 wet sheen.
const CAUSTIC_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;',
 'varying vec2 vP;varying vec3 vW;',
 'vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),',
 ' dot(p,vec2(269.5,183.3))))*43758.5453);}',
 'float voro(vec2 p,float t){',
 ' vec2 ip=floor(p),fp=fract(p);float f1=8.0,f2=8.0;',
 ' for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){',
 '  vec2 g=vec2(float(i),float(j));',
 '  vec2 o=hash2(ip+g);o=0.5+0.42*sin(t+6.2831*o);',
 '  float d=length(g+o-fp);',
 '  if(d<f1){f2=f1;f1=d;}else if(d<f2){f2=d;}}',
 ' return f2-f1;}',                                // fold-line distance
 'float caustic(vec2 p,float t){',
 ' float a=voro(p*3.1,t*0.9);',
 ' float b=voro(p*4.3+7.7,-t*0.7);',
 ' float web=pow(max(0.0,1.0-a*2.6),3.5)*0.65',    // power-sharpened
 '          +pow(max(0.0,1.0-b*2.6),3.5)*0.55;',
 ' return web;}',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.05,1.05-uSoft,r);',
 ' float fringe=exp(-pow((r-0.90)/0.13,2.0));',    // shadow-boundary band
 ' float sunward=0.45+0.55*clamp(vP.x*0.5+0.5,0.0,1.0);',
 ' vec2 p=vP*1.6+uSeed;',
 ' float t=uTime*0.55;',
 ' vec3 web=vec3(caustic(p+vec2(0.006,0.0),t),',   // dispersion RGB split
 '               caustic(p,t),',
 '               caustic(p-vec2(0.006,0.0),t));',
 ' float gain=(0.18+0.82*fringe)*sunward;',
 ' float alpha=uAlpha*edge*gain;',
 ' if(alpha*max(web.r,max(web.g,web.b))<0.004)discard;',
 ' vec3 sun=mix(vec3(1.0,0.88,0.66),tint,0.18);',  // warm beam tint
 ' gl_FragColor=vec4(sun*web,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV27 density wave trains')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,waveTrains:0,cloudLobes:0,caustics:0,positionsMoved:0};
 let waveTrains=0,caustics=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:WAVE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV27 density wave trains';disc.frustumCulled=false;
  disc.renderOrder=-1; // above V26 wake asymmetry -2
  if(disc.userData)disc.userData.skyV27=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});waveTrains++;});
 // caustic fringes inside the shadow footprint of largest airborne lobes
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
    uTime:{value:0},uSeed:{value:ci*2.399+23.1},
    uAlpha:{value:0.62},uSoft:{value:g.soft}},
   vertexShader:BLOB_VERT,fragmentShader:CAUSTIC_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-3;
  const fringe=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  fringe.name='SkyV27 wet caustic fringe';fringe.frustumCulled=false;
  fringe.renderOrder=4; // above V26 wet sheen 3
  if(fringe.userData)fringe.userData.skyV27=1;
  if(fringe.rotation){fringe.rotation.x=-Math.PI/2;fringe.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*0.98,minor=s.worldR*1.25*0.98;
  if(fringe.position&&fringe.position.set)
   fringe.position.set((landX-s.w.x)/s.w.sx,(0.09-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(fringe.scale&&fringe.scale.set)
   fringe.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(fringe);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});caustics++;});
 return {planets:Math.min(planets.length,12),waveTrains:waveTrains,
  cloudLobes:sized.length,caustics:caustics,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV27={enhance:enhance,tick:tick,density:density,
 TRAINS:TRAINS,wavelength:wavelength,waveEnvelope:waveEnvelope,
 waveTrain:waveTrain,waveModulation:waveModulation,
 snellAngle:snellAngle,causticIntensity:causticIntensity,
 focalDepth:focalDepth,causticFringe:causticFringe,
 N_WATER:N_WATER,DISPERSION:DISPERSION,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},WAVE_FRAG:WAVE_FRAG,
 CAUSTIC_FRAG:CAUSTIC_FRAG};
})(typeof window!=='undefined'?window:globalThis);
