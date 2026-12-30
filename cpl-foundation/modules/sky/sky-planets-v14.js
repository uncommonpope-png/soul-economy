// Sky/Planets/Cloud-Boxes V14 (planet polar aurora ovals, Pope Dec 30)
// additive on V3-V13. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V5-V13 wired by surgeon into cpl-foundation (modules/sky-v5-v13.js, manifest wired,
// Pages flip lagging at last check) — V8 aurora is sky-dome curtains, but the planets
// themselves had no polar aurora: real gas giants wear a thin oval ring of light ~15-16 deg
// from each MAGNETIC pole (offset from spin pole), brighter on the night side, rayed
// curtain structure, substorm buckling. V14 hangs TWO shader shells off each planet
// (R>=2, cap 24) as CHILDREN inheriting exact blueprint position/orbit: lower shell
// R*1.025 sharp teal-green hem, upper shell R*1.065 poleward-shifted violet-pink curtain
// tops. Oval = band in magnetic colatitude around a seeded tilted dipole axis (both
// poles), longitude rays + slow buckling in-shader, day-side arc dimmed by sun dot.
// Procedural only, additive, depthWrite off, fog off. enhance() no-ops on re-enhance;
// skips cloud lobes (scale.y~0.32), transparent shells, moonlets/comet/night/ring pieces.
// Usage: SkyPlanetsV14.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// oval intensity over magnetic colatitude (deg from magnetic pole): thin main oval
// centred 16 deg (Jupiter ~15-16, Saturn ~15), faint polar-cap fill inside, dark outside.
function oval(colatDeg){
 if(colatDeg<0||colatDeg>90)return 0;
 const main=Math.exp(-Math.pow((colatDeg-16)/3.2,2));       // narrow main oval
 const cap=colatDeg<13?0.16*(1-colatDeg/13):0;              // faint polar cap emission
 const shoulder=0.22*Math.exp(-Math.pow((colatDeg-23)/4.5,2)); // diffuse equatorward shoulder
 return Math.max(0,Math.min(1,main+cap+shoulder));}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FRAG=[
 'uniform vec3 tint;uniform vec3 dipole;uniform float uTime;uniform float uSeed;',
 'uniform float uShift;uniform float uTop;varying vec3 vLocal;varying vec3 vWorldN;',
 'float hashf(float n){return fract(sin(n)*43758.5453);}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' vec3 m=normalize(dipole);',
 // magnetic colatitude to nearer pole (both ovals, conjugate pair)
 ' float c=abs(dot(p,m));',
 ' float colat=degrees(acos(clamp(c,0.0,1.0)));',
 ' float centre=16.0-uShift;', // upper shell poleward-shifted: curtain tops stand off limb
 // substorm buckling: oval radius wobbles with longitude + time, never a perfect circle
 ' float lon=atan(p.z,p.x);',
 ' float buckle=sin(lon*3.0+uSeed+uTime*0.11)*1.6+sin(lon*7.0-uTime*0.07)*0.8;',
 ' float d=colat-centre-buckle;',
 ' float main=exp(-pow(d/3.2,2.0));',
 ' float cap=(colat<13.0)?0.16*(1.0-colat/13.0):0.0;',
 ' float shoulder=0.22*exp(-pow((colat-23.0-buckle)/4.5,2.0));',
 ' float band=main+cap+shoulder;',
 ' if(band<0.004)discard;',
 // curtain rays: high-frequency longitude striations drifting slowly
 ' float rays=0.55+0.45*sin(lon*90.0+sin(lon*13.0+uTime*0.23)*6.0+uSeed*7.0);',
 ' rays*=0.75+0.25*sin(lon*23.0-uTime*0.31);',
 // night-side gating: day arc dimmed (emission runs in sunlight, just does not show)
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float night=0.25+0.75*smoothstep(0.35,-0.25,dot(normalize(vWorldN),sun));',
 // colour run: teal-green oxygen hem -> pink fringe -> violet tops on upper shell
 ' vec3 hem=mix(vec3(0.10,0.95,0.62),tint,0.22);',
 ' vec3 top=mix(vec3(0.62,0.30,1.0),vec3(1.0,0.35,0.72),0.45);',
 ' vec3 col=mix(hem,top,uTop);',
 ' float pulse=0.82+0.18*sin(uTime*0.45+uSeed*3.0+lon*2.0);',
 ' float alpha=band*rays*night*pulse*(uTop>0.5?0.34:0.55);',
 ' gl_FragColor=vec4(col*(0.6+band),alpha);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=2&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false; // cloud/aura/night shell
 if(o.userData&&(o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11||o.userData.skyV10))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV14 aurora oval')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length||!THREE.ShaderMaterial)
  return {planets:0,ovals:0,shells:0,positionsMoved:0};
 let shells=0;
 planets.slice(0,24).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const tintVal=THREE.Color?new THREE.Color(tint):tint;
  // seeded dipole tilt 6-24 deg off spin axis (Earth ~11, Jupiter ~10, ice giants wild)
  const tiltDeg=6+hash(pi+21)*18, tilt=tiltDeg*Math.PI/180, az=hash(pi+33)*Math.PI*2;
  const dipole=THREE.Vector3
   ?new THREE.Vector3(Math.sin(tilt)*Math.cos(az),Math.cos(tilt),Math.sin(tilt)*Math.sin(az))
   :{x:Math.sin(tilt)*Math.cos(az),y:Math.cos(tilt),z:Math.sin(tilt)*Math.sin(az)};
  const mats=[];
  [[1.025,0,0],[1.065,2.2,1]].forEach(function(cfg){
   const mat=new THREE.ShaderMaterial({
    uniforms:{tint:{value:tintVal},dipole:{value:dipole},
     uTime:{value:0},uSeed:{value:pi*1.618+0.7},
     uShift:{value:cfg[1]},uTop:{value:cfg[2]}},
    vertexShader:VERT,fragmentShader:FRAG,
    transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
   const shell=new THREE.Mesh(new THREE.SphereGeometry(R*cfg[0],64,48),mat);
   shell.name='SkyV14 aurora oval';shell.frustumCulled=false;shell.renderOrder=-6;
   if(shell.userData)shell.userData.skyV14=1;
   if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
   mats.push(mat);shells++;});
  systems.push({mats:mats,planetR:R,tiltDeg:tiltDeg});});
 return {planets:Math.min(planets.length,24),ovals:Math.min(planets.length,24)*2,
  shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV14={enhance:enhance,tick:tick,oval:oval,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
