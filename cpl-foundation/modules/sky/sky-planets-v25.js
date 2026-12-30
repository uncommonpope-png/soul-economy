// Sky/Planets/Cloud-Boxes V25 (ring opposition surge + golden-hour cloud
// shadow colour, Pope Dec 30) additive on V3-V24. Pope law: DO NOT
// move/remove anything. Blueprint positions/sizes stay exactly; only
// graphics/PBR improve.
// Audit: V24 now WIRED by surgeon (modules/sky-v24.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index 242,232 B,
// SkyPlanetsV25 grep=0 — not touched). Rings had density/Saturnshine/
// spokes but no opposition surge: real rings brighten nonlinearly as the
// Sun-ring-observer phase angle alpha -> 0 (Seeliger effect; Cassini/HST:
// ~1/3 brighter inside alpha<0.5deg, HWHM ~0.1-0.19deg). Two mechanisms:
// shadow-hiding (SHOE, broad, every particle shadow hides behind its
// particle) + coherent backscatter (CBOE, narrow spike, reciprocal light
// paths interfere constructively; B/A rings mostly CBOE, C ring adds
// intraparticle shadow-hiding). Hapke form: B_S = B_S0/(1+tan(alpha/2)/h_S).
// V25: ONE additive surge disc 1.35R-2.35R (exact V13 extent) as CHILD of
// each ringed planet (R>=8, cap 12, V13 exact seeded tilt), renderOrder -3
// above V24 spokes -4; per-fragment phase from cameraPosition so the surge
// spot localizes and tracks the viewer like Cassini's; density-mirrored
// (Cassini/Encke/Keeler stay dark). h_C widened 0.012 rad vs real ~0.002
// so the spike is findable at game camera distances — labelled exaggeration.
// Cloud shadows (V22/V24) are fixed blue, but shadow colour is physical:
// shadowed ground is lit by skylight alone (the complement of the direct
// beam), and as the sun drops the beam crosses more air masses (Kasten-
// Young, ~38 at horizon), Rayleigh lambda^-4 strips blue from the beam
// (warm gold direct light) while the shadow fill stays blue, reading
// blue-violet against the warm surround at golden hour; the penumbra edge
// leaks warm direct light. V25: ONE chromatic wash ellipse per largest
// airborne lobe (cap 24), child of lobe at world ground y=0.05 through the
// parent chain (V22/V24 method), under the V24 halo (renderOrder 1),
// violet-blue core from sky-complement spectrum, amber sunward fringe,
// strength from air-mass warmth. Procedural, depthWrite off, fog off.
// Moved: 0. Usage: SkyPlanetsV25.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly (same as V23): C sparse, B densest,
// Cassini thin, A with Encke/Keeler gaps, F sliver. Surge tracks density:
// no ice, no surge.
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
// Opposition surge at ring radius u, phase angle alpha (radians, 0 =
// Sun directly behind observer). Hapke two-component: SHOE broad
// B_S0/(1+tan(alpha/2)/h_S), h_S=0.055 (porous layer, degrees-wide);
// CBOE narrow spike B_C0/(1+tan(alpha/2)/h_C)^2, h_C=0.012 (real rings
// ~0.002, widened for game scale). At alpha=0 total 0.80 x density —
// rings surge ~1/3 brighter inside half a degree, spike on broad base.
function opposition(u,alpha){
 const d=density(u);
 if(d<=0)return 0;
 const t=Math.tan(Math.max(0,alpha)/2);
 const shoe=0.35/(1+t/0.055);
 const cboe=0.45/Math.pow(1+t/0.012,2);
 return d*(shoe+cboe);}
// Golden-hour shadow colour from sun elevation sine sinEl. Kasten-Young
// air mass m(z), z = zenith angle degrees: 1 overhead, ~38 at horizon.
// Direct beam per channel exp(-tau*m), Rayleigh zenith optical depths
// tau RGB (0.0487, 0.1134, 0.2780) — blue stripped first, beam warms.
// Shadow fill = sky complement (1-exp(-tau*m)) normalized: the light the
// beam lost is the light the shadow keeps, blue-violet at low sun.
// warmth = 1 - T_blue/T_red (0 white beam, ->1 deep gold).
const TAU=[0.0487,0.1134,0.2780];
function goldenShadow(sinEl){
 const s=Math.max(0.02,Math.min(1,sinEl));
 const z=Math.acos(s)*180/Math.PI;
 const airMass=1/(Math.cos(z*Math.PI/180)+
  0.50572*Math.pow(96.07995-z,-1.6364));
 const beam=TAU.map(t=>Math.exp(-t*airMass));
 const skyRaw=TAU.map(t=>1-Math.exp(-t*airMass));
 const skyMax=Math.max(skyRaw[0],skyRaw[1],skyRaw[2]);
 const shadowRGB=skyRaw.map(v=>0.10+0.55*(v/skyMax)); // never black
 const warmth=1-beam[2]/beam[0];
 const alpha=0.10+0.22*warmth; // wash strengthens as sun drops
 return {airMass:airMass,warmth:warmth,beamRGB:beam,
  shadowRGB:shadowRGB,alpha:alpha};}
const SUN=[0.6,0.4,0.7]; // matches V20-V24
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){
 return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];} // down-sun landing shift
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);} // xz-plane angle
// V24 elongation reused so the wash underlays the halo exactly.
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
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*viewMatrix*wp;}'].join('\n');
// Opposition surge: per-fragment phase angle between sun direction and
// direction to camera; Hapke SHOE broad + CBOE narrow spike, density-
// mirrored so gaps stay dark. Additive icy white, slight planet tint.
const SURGE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;varying vec3 vW;',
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
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' float d=dens(u);if(d<=0.01)discard;',
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));', // V20-V24 world sun
 ' vec3 viewDir=normalize(cameraPosition-vW);',
 ' float cosA=clamp(dot(viewDir,sun),-1.0,1.0);',
 ' float alpha=acos(cosA);', // Sun-ring-observer phase angle
 ' float t=tan(alpha*0.5);',
 ' float shoe=0.35/(1.0+t/0.055);',                // shadow-hiding, broad
 ' float cboe=0.45/pow(1.0+t/0.012,2.0);',         // coherent backscatter spike
 ' float s=d*(shoe+cboe);',
 ' if(s<0.004)discard;',
 ' vec3 col=mix(vec3(0.94,0.96,1.0),tint,0.15);',  // icy surge white
 ' gl_FragColor=vec4(col,s*0.55);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Golden-hour chromatic wash: blue-violet core (skylight-only fill, the
// complement of the warm beam), amber fringe on the sunward edge (-x,
// penumbra leaks direct gold light), billow-broken, never black.
const GOLD_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uWarmth;',
 'uniform vec3 uShadowCol;',
 'varying vec2 vP;',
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
 ' float alpha=uAlpha*edge;',
 ' if(alpha<0.004)discard;',
 // sunward fringe: -x edge leaks warm direct beam through penumbra
 ' float fringe=smoothstep(-0.35,-1.0,vP.x)*smoothstep(0.55,1.0,r);',
 ' vec3 warm=vec3(1.0,0.62,0.28);', // golden-hour direct beam
 ' vec3 core=mix(uShadowCol,tint,0.06);', // blue-violet skylight fill
 ' vec3 col=mix(core,warm,fringe*uWarmth*0.85);',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV25 opposition surge')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,surges:0,cloudLobes:0,goldenWashes:0,positionsMoved:0};
 let surges=0,goldenWashes=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:SURGE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  if(THREE.AdditiveBlending!==undefined)mat.blending=THREE.AdditiveBlending;
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV25 opposition surge';disc.frustumCulled=false;
  disc.renderOrder=-3; // above V24 spokes -4
  if(disc.userData)disc.userData.skyV25=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});surges++;});
 // golden-hour chromatic washes under largest airborne lobes
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.worldR>=1.2&&s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const sinEl=sunSinEl(),az=downSunAzimuth(),gold=goldenShadow(sinEl);
 if(THREE.PlaneGeometry)sized.slice(0,24).forEach((s,ci)=>{
  const g=elongate(sinEl,s.worldR,s.w.y);
  const off=shadowOffset(s.w.y);
  const extra=(g.stretch-1)*s.worldR*0.5; // same centre as V24 halo
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const shadowCol=THREE.Color&&THREE.Color.length!==undefined
   ?new THREE.Color(gold.shadowRGB[0],gold.shadowRGB[1],gold.shadowRGB[2])
   :gold.shadowRGB;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+11.1},
    uAlpha:{value:gold.alpha},uSoft:{value:g.soft},
    uWarmth:{value:gold.warmth},uShadowCol:{value:shadowCol}},
   vertexShader:BLOB_VERT,fragmentShader:GOLD_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-1;
  const wash=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  wash.name='SkyV25 golden shadow wash';wash.frustumCulled=false;
  wash.renderOrder=1; // under V22 blob / V24 halo layer
  if(wash.userData)wash.userData.skyV25=1;
  if(wash.rotation){wash.rotation.x=-Math.PI/2;wash.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.15,minor=s.worldR*1.25*1.15;
  if(wash.position&&wash.position.set)
   wash.position.set((landX-s.w.x)/s.w.sx,(0.05-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(wash.scale&&wash.scale.set)
   wash.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(wash);
  systems.push({mats:[mat],hostR:s.worldR,warmth:gold.warmth,
   landing:[landX,landZ]});goldenWashes++;});
 return {planets:Math.min(planets.length,12),surges:surges,
  cloudLobes:sized.length,goldenWashes:goldenWashes,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV25={enhance:enhance,tick:tick,opposition:opposition,
 density:density,goldenShadow:goldenShadow,elongate:elongate,
 shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},SURGE_FRAG:SURGE_FRAG,GOLD_FRAG:GOLD_FRAG};
})(typeof window!=='undefined'?window:globalThis);
