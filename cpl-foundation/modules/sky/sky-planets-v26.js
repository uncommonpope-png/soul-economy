// Sky/Planets/Cloud-Boxes V26 (ring self-gravity wake azimuthal asymmetry
// + cloud-box wet-ground shadow sheen, Pope Dec 30) additive on V3-V25.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/PBR improve.
// Audit: V25 now WIRED by surgeon (modules/sky-v25.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 242,746 B,
// SkyPlanetsV26 grep=0 — not touched). Rings had density/Saturnshine/
// spokes/opposition surge but were azimuthally uniform: real dense rings
// are threaded by self-gravity wakes — elongated particle clumps canted
// ~21deg trailing from the tangential direction (50-100 m spacing, Toomre
// Q~2, opaque wakes / near-clear gaps, H/lambda~0.16, W/lambda~0.38).
// Looking along the wakes threads the gaps (dim, transparent); looking
// across them hides the gaps (bright): a quadrupolar (m=2) brightness
// asymmetry, minima at ring longitudes ~65-70deg and ~245-250deg from the
// sub-observer point in the direction of orbital motion, strongest in the
// mid A ring (amplitude up to ~25%, leading quadrant up to 35% brighter
// than trailing), ~5% in low-tau B ring, ~1% mid/outer B, <0.5% C ring,
// peaking at ring opening angle |B|~10deg (A) / 15-20deg (B) and
// diminishing near opposition. V26: ONE wake disc 1.35R-2.35R (exact V13
// extent) as CHILD of each ringed planet (R>=8, cap 12, V13 exact seeded
// tilt), renderOrder -2 above V25 surge -3; per-fragment longitude from
// the camera (signed angle in the ring plane), density-mirrored so
// Cassini/Encke/Keeler stay dark, fine canted corduroy stripes at 21deg
// pitch (real 50-100 m wakes unresolvable at game scale — labelled
// exaggeration). Cloud shadows (V22/V24/V25) land on dry-looking ground,
// but a wet surface is a different material: water (n=1.333) filling the
// pores index-matches the mineral grains (internal interface reflectance
// 4.65% dry -> 0.58% wet, ~8x collapse; total internal reflection past the
// 48.6deg critical angle traps diffuse light), so diffuse albedo darkens
// 30-50% and saturates, while the smooth film adds a Fresnel specular
// sheen (F0=2.0% at nadir, ~35% at 80deg, >80% at grazing) that mirrors
// the sky. V26: ONE wet-sheen ellipse per largest airborne lobe (cap 24),
// child of lobe at world ground y=0.08 through the parent chain (V22/V24/
// V25 method), V24 halo footprint x0.92, renderOrder 3 above the shadow
// layers; Schlick Fresnel from the real camera angle, sky-tinted,
// billow-broken wet mask, never black. Procedural, depthWrite off, fog
// off. Moved: 0. Usage: SkyPlanetsV26.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23/V25): C sparse, B densest,
// Cassini thin, A with Encke/Keeler gaps, F sliver. Wakes live in dense
// rings: no particles, no wakes.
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
// Wake asymmetry amplitude by ring zone u (0=C inner .. 1=F outer):
// C <0.5%, low-tau inner B ~5% falling to ~1% mid/outer B (tau~1 hides
// the gaps), Cassini ~0, A ring rising to ~25% mid-A then easing to the
// outer edge, F sliver negligible. Scaled by density so gaps stay dark.
function wakeAmplitude(u){
 if(u<0||u>1)return 0;
 let a;
 if(u<0.20)a=0.005;                                  // C ring
 else if(u<0.58)a=0.05-0.04*((u-0.20)/0.38);         // B: 5% -> 1%
 else if(u<0.68)a=0.0;                               // Cassini division
 else if(u<0.97){const s=(u-0.68)/0.29;              // A ring
  a=0.25*Math.sin(Math.PI*Math.min(1,0.15+0.85*s));} // peak mid-A
 else a=0.01;                                        // F sliver
 return a*Math.min(1,density(u)/0.6);}
// Ring-opening-angle gate: asymmetry peaks near |B|~10-15deg (wakes seen
// end-on vs across), fades edge-on (gaps shadowed shut) and face-on
// (wakes foreshortened away). Gaussian in |B| degrees, peak 12, sigma 13.
function openingGate(openDeg){
 const b=Math.abs(openDeg);
 return Math.exp(-Math.pow((b-12)/13,2));}
// Quadrupolar wake brightness factor at ring longitude lonDeg (measured
// from the sub-observer point in the direction of orbital motion):
// minima at 69deg / 249deg (looking along the 21deg-trailing wakes),
// maxima 90deg away. factor = 1 - A*cos(2*(lon-69deg)), A gated.
const WAKE_MIN_DEG=69,PITCH_DEG=21;
function wakeBrightness(u,lonDeg,openDeg){
 const amp=wakeAmplitude(u)*openingGate(openDeg===undefined?12:openDeg);
 const q=Math.cos(2*(lonDeg-WAKE_MIN_DEG)*Math.PI/180);
 return 1-amp*q;}
// Wet-ground optics. Water film n=1.333: normal-incidence Fresnel
// F0=((n-1)/(n+1))^2 = 0.0204; Schlick rise to grazing. Diffuse albedo
// darkens by index-matching + TIR trapping (PBR practice: 30-50%);
// roughness collapses dry 0.85 -> damp ~0.35 -> standing water 0.08.
const N_WATER=1.333;
const F0=Math.pow((N_WATER-1)/(N_WATER+1),2);
function wetGround(viewCos,wetness){
 const w=Math.max(0,Math.min(1,wetness===undefined?1:wetness));
 const c=Math.max(0,Math.min(1,viewCos));
 const fresnel=F0+(1-F0)*Math.pow(1-c,5);
 const albedoFactor=1-0.42*w;                        // darker + saturated
 const roughness=0.85+(0.08-0.85)*w;                 // dry -> puddle
 const criticalDeg=Math.asin(1/N_WATER)*180/Math.PI; // 48.6deg TIR cone
 return {fresnel:fresnel,albedoFactor:albedoFactor,roughness:roughness,
  criticalDeg:criticalDeg,sheen:fresnel*w};}
const SUN=[0.6,0.4,0.7]; // matches V20-V25
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){
 return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];} // down-sun landing shift
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);} // xz-plane angle
// V24 elongation reused so the sheen sits inside the halo footprint.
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
 'varying vec2 vP;varying vec3 vW;varying vec3 vC;varying vec3 vN;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' vC=(modelMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;',
 ' vN=normalize(mat3(modelMatrix)*vec3(0.0,0.0,1.0));',
 ' gl_Position=projectionMatrix*viewMatrix*wp;}'].join('\n');
// Wake asymmetry: signed ring longitude from the camera in the ring
// plane, m=2 quadrupole with minima at 69deg/249deg, zone amplitude
// (A 25% / B 5->1% / C 0.5%), density-mirrored, 21deg canted corduroy.
const WAKE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;varying vec3 vW;varying vec3 vC;varying vec3 vN;',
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
 'float amp(float u){',
 ' if(u<0.20)return 0.005;',                       // C ring <0.5%
 ' if(u<0.58)return 0.05-0.04*((u-0.20)/0.38);',   // B ring 5% -> 1%
 ' if(u<0.68)return 0.0;',                         // Cassini: no wakes
 ' if(u<0.97){float s=(u-0.68)/0.29;',
 '  return 0.25*sin(3.14159*min(1.0,0.15+0.85*s));}', // A ring to 25%
 ' return 0.01;}',
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' float d=dens(u);if(d<=0.01)discard;',
 ' vec3 fragDir=normalize(vW-vC);',
 ' vec3 obsDir=normalize(cameraPosition-vC);',
 ' float cosLon=clamp(dot(fragDir,obsDir),-1.0,1.0);',
 ' float sinLon=dot(cross(obsDir,fragDir),normalize(vN));',
 ' float lon=atan(sinLon,cosLon);',                // from sub-observer
 ' float quad=cos(2.0*(lon-1.2043));',             // minima 69deg/249deg
 ' float a=amp(u)*min(1.0,d/0.6);',
 ' float theta=atan(vP.y,vP.x);',
 ' float straw=0.5+0.5*sin(u*260.0-theta*38.0);',  // 21deg canted wakes
 ' float mod=-a*quad*(0.75+0.25*straw);',
 ' if(abs(mod)<0.004)discard;',
 ' vec3 bright=mix(vec3(0.96,0.97,1.0),tint,0.12);',
 ' vec3 dark=vec3(0.10,0.11,0.16);',               // gap-threaded, never black
 ' vec3 col=mod>0.0?bright:dark;',
 ' gl_FragColor=vec4(col,abs(mod)*1.6);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Wet-ground sheen: Schlick Fresnel of the water film (F0 0.0204) from
// the real camera angle — faint looking down, sky-mirror at grazing —
// inside a billow-broken wet mask under the cloud shadow footprint.
const WET_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;',
 'varying vec2 vP;varying vec3 vW;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 'void main(){',
 ' float ang=atan(vP.y,vP.x);',
 ' float billow=fbm(vec2(cos(ang)*2.0+uSeed,sin(ang)*2.0-uSeed));',
 ' float r=length(vP)+(billow-0.5)*0.20;',
 ' float edge=smoothstep(1.0,1.0-uSoft,r);',
 ' float wet=smoothstep(0.35,0.75,fbm(vP*2.6+uSeed));', // patchy film
 ' vec3 viewDir=normalize(cameraPosition-vW);',
 ' float cosV=clamp(viewDir.y,0.0,1.0);',          // up-facing film
 ' float fresnel=0.0204+0.9796*pow(1.0-cosV,5.0);', // water F0, Schlick
 ' float alpha=uAlpha*edge*(0.25+0.75*wet)*fresnel*3.2;',
 ' if(alpha<0.004)discard;',
 ' vec3 sky=mix(vec3(0.75,0.85,1.0),tint,0.22);',  // mirrored sky tint
 ' gl_FragColor=vec4(sky,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV26 wake asymmetry')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,wakes:0,cloudLobes:0,wetSheens:0,positionsMoved:0};
 let wakes=0,wetSheens=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:WAKE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV26 wake asymmetry';disc.frustumCulled=false;
  disc.renderOrder=-2; // above V25 surge -3
  if(disc.userData)disc.userData.skyV26=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});wakes++;});
 // wet-ground sheens inside the shadow footprint of largest airborne lobes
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
    uTime:{value:0},uSeed:{value:ci*2.399+17.3},
    uAlpha:{value:0.55},uSoft:{value:g.soft}},
   vertexShader:BLOB_VERT,fragmentShader:WET_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-2;
  const sheen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  sheen.name='SkyV26 wet shadow sheen';sheen.frustumCulled=false;
  sheen.renderOrder=3; // above V22/V24 shadow layer 2, V25 wash 1
  if(sheen.userData)sheen.userData.skyV26=1;
  if(sheen.rotation){sheen.rotation.x=-Math.PI/2;sheen.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*0.92,minor=s.worldR*1.25*0.92;
  if(sheen.position&&sheen.position.set)
   sheen.position.set((landX-s.w.x)/s.w.sx,(0.08-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(sheen.scale&&sheen.scale.set)
   sheen.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(sheen);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});wetSheens++;});
 return {planets:Math.min(planets.length,12),wakes:wakes,
  cloudLobes:sized.length,wetSheens:wetSheens,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV26={enhance:enhance,tick:tick,density:density,
 wakeAmplitude:wakeAmplitude,openingGate:openingGate,
 wakeBrightness:wakeBrightness,wetGround:wetGround,F0:F0,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},WAKE_FRAG:WAKE_FRAG,WET_FRAG:WET_FRAG};
})(typeof window!=='undefined'?window:globalThis);
