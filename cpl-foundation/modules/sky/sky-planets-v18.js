// Sky/Planets/Cloud-Boxes V18 (equatorial super-rotation + ammonia cirrus, Pope Dec 30)
// additive on V3-V17. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V17 now WIRED by surgeon (modules/sky-v17.js + modules/sky/ exact byte-copy,
// cmp-verified this cycle; index 238,127 B, SkyPlanetsV18 grep=0 — not touched).
// V16 bands drift at jet speeds and V17 owns the poles, but the equator itself was static:
// real gas giants super-rotate — equatorial air circles prograde FASTER than the planet
// (Saturn equatorial jet ~400 m/s / 1,800 km/h, confined <30deg; Jupiter ~100 m/s, <15deg).
// The equatorial zone reads bright white: ammonia-ice cirrus (Earth cirrus made of ammonia
// instead of water ice), with dark blue-grey clearings at its northern edge where ammonia
// cloud has cleared to deeper levels, interrupted by regularly-spaced bright arrow-shaped
// equatorial plumes (anvil clouds of a planetary-scale wave). V18: ONE shader shell
// R*1.014 (above V12 night lights 1.012, under V15 lightning 1.018) as a CHILD of each
// large planet (R>=4, cap 16), alpha only within ~28deg of the equator. Sample point is
// rotated about the spin axis by a latitude-dependent angle: drift is fastest AT the
// equator (Gaussian, sigma 18deg) and dies poleward, so cirrus visibly laps the bands
// below it — super-rotation, not rigid rotation. Cirrus streaks are anisotropic noise:
// slow variation along longitude, fast across latitude (stretched E-W filaments), lightly
// domain-warped so filaments fold instead of ruling straight lines. Procedural only,
// normal blending, depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV18.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
// super-rotation profile: 1 at equator, Gaussian falloff sigma 18deg (Jupiter <15deg /
// Saturn <30deg confinement composite); ~0.06 by 30deg, effectively dead at the poles.
function superRotationSpeed(latDeg){
 const s=latDeg/18;return Math.exp(-s*s);}
// cirrus lives in the equatorial zone only: full within ~14deg, gone by ~28deg.
function cirrusMask(latDeg){
 const t=Math.min(1,Math.max(0,(28-Math.abs(latDeg))/14));
 return t*t*(3-2*t);}
// arrow plumes sit at the northern edge of the zone (~15N), regularly spaced in longitude
// (planetary-scale wave): 9 plumes around the planet, chevron pointing prograde.
function plumeCenters(){
 const out=[];for(let k=0;k<9;k++)out.push({lat:15,lon:k*Math.PI*2/9});return out;}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' float lat=degrees(asin(clamp(p.y,-1.0,1.0)));',
 ' float mask=smoothstep(28.0,14.0,abs(lat));',
 ' if(mask<0.003)discard;',
 // SUPER-ROTATION: rotate the sample point prograde by a latitude-dependent angle.
 // Fastest at the equator (0.30 rad/s of pattern drift), Gaussian sigma 18deg, so the
 // equatorial cirrus laps V16 bands below while zone edges barely move: shear, not spin.
 ' float speed=exp(-pow(lat/18.0,2.0));',
 ' float drift=uTime*0.30*speed+uSeed;',
 ' float cd=cos(drift),sd=sin(drift);',
 ' vec3 q=vec3(p.x*cd-p.z*sd,p.y,p.x*sd+p.z*cd);',
 // ammonia cirrus: anisotropic stretched noise — slow along longitude (q.x/q.z move
 // ~1x with lon), fast across latitude (lat*0.55), lightly domain-warped filaments.
 ' vec2 sp=vec2((q.x-q.z)*1.6,lat*0.55);',
 ' float warp=fbm(sp*0.7+uSeed);',
 ' float cirrus=fbm(sp+vec2(warp*0.9,warp*0.35));',
 ' float streak=smoothstep(0.42,0.78,cirrus);',
 // bright white equatorial zone (ammonia ice), tint-kissed, streaks brighter than gaps
 ' vec3 col=mix(vec3(0.93,0.90,0.86),tint,0.14);',
 ' col*=0.82+0.38*streak;',
 ' float alpha=mask*(0.30+0.52*streak);',
 // northern-edge clearings: dark blue-grey where ammonia cloud cleared to deeper levels,
 // broken by 9 regularly-spaced bright arrow plumes (sin(9*lon) is seam-safe: integer)
 ' float lon=atan(q.z,q.x);',
 ' float edge=exp(-pow((lat-17.0)/3.2,2.0));',
 ' float plumeWave=pow(0.5+0.5*sin(lon*9.0),3.0);',
 ' float clearing=edge*(1.0-plumeWave);',
 ' col=mix(col,vec3(0.30,0.34,0.48),clearing*0.75);',
 ' alpha=mix(alpha,0.88,clearing*mask);',
 ' float plume=edge*plumeWave;',
 ' col=mix(col,vec3(1.0,0.98,0.94),plume*0.85);',
 ' alpha=mix(alpha,0.95,plume*mask);',
 // southern edge stays soft: faint mirror haze band, no plumes (observed asymmetry)
 ' float south=exp(-pow((lat+19.0)/4.5,2.0));',
 ' col=mix(col,mix(vec3(0.85,0.80,0.78),tint,0.20),south*0.35);',
 // day-weighted like V16/V17: cirrus reads in sunlight, never glows through night
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float day=0.16+0.84*smoothstep(-0.25,0.45,dot(normalize(vWorldN),sun));',
 ' gl_FragColor=vec4(col,alpha*day);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=4&&R<60))return false; // equatorial zone needs a large disc to read
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV18||o.userData.skyV17||o.userData.skyV16||o.userData.skyV15||o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring|aurora|storm|band|polar|hexagon|cyclone|cirrus|equator/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV18 equatorial cirrus')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length||!THREE.ShaderMaterial)
  return {planets:0,shells:0,positionsMoved:0};
 let shells=0;
 planets.slice(0,16).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tintHex=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tintHex):tintHex},
    uTime:{value:0},uSeed:{value:pi*2.399+0.4}},
   vertexShader:VERT,fragmentShader:FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.014,64,48),mat);
  shell.name='SkyV18 equatorial cirrus';shell.frustumCulled=false;shell.renderOrder=-6;
  if(shell.userData)shell.userData.skyV18=1;
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R});shells++;});
 return {planets:Math.min(planets.length,16),shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV18={enhance:enhance,tick:tick,
 superRotationSpeed:superRotationSpeed,cirrusMask:cirrusMask,
 plumeCenters:plumeCenters,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
