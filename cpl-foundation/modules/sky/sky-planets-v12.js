// Sky/Planets/Cloud-Boxes V12 (planet night-side city lights + terminator glow, Pope Dec 30)
// additive on V3-V11. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: planets had pulse/texture/aura (V3), stars/nebulae (V4), domes (V5), horizon bodies
// (V6), cloud volume (V7), aurora (V8), meteors (V9), comet (V10), moonlets (V11) — but every
// planet was uniformly lit: no night side, no inhabited feel, no terminator.
// V12 hangs ONE shader shell (R*1.012) off each existing planet as a CHILD, so it inherits the
// exact blueprint position/orbit and nothing existing moves. Real night-Earth look (NASA ISS /
// Black Marble): warm city-light clusters that only switch on past the terminator, staggered
// cell-by-cell at dusk (towns light one by one, never all at once), a thin pink-orange sunset
// band exactly on the terminator, faint cool earthshine, and a teal/orange airglow limb.
// Terminator = dot(worldNormal, sunDir) with an asymmetric smoothstep biased to the day side
// so lights never bleed onto lit ground. Sun dir matches V2 atmosphere (.6,.4,.7) normalized.
// Procedural only (hash cells + value-noise clusters in-shader), no texture fetch, additive,
// depthWrite off, fog off. enhance() no-ops on re-enhance; skips cloud lobes (scale.y~0.32),
// transparent shells, moonlets/comet. Usage: SkyPlanetsV12.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let shells=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const VERT=[
 'varying vec3 vWN;varying vec2 vUv;varying vec3 vWP;',
 'void main(){vUv=uv;',
 ' vWN=normalize(mat3(modelMatrix)*normal);', // world normal: terminator must not follow camera
 ' vec4 w=modelMatrix*vec4(position,1.0);vWP=w.xyz;',
 ' gl_Position=projectionMatrix*viewMatrix*w;}'].join('\n');
const FRAG=[
 'uniform vec3 sunDir;uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'varying vec3 vWN;varying vec2 vUv;varying vec3 vWP;',
 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
 'void main(){',
 ' vec3 N=normalize(vWN);',
 ' float dayness=dot(N,normalize(sunDir));', // 1 subsolar, 0 terminator, -1 midnight
 // asymmetric: lights fully on only well past terminator, off before lit ground
 ' float nightfall=smoothstep(0.04,-0.14,dayness);',
 // sunset band: product of two smoothsteps = thin ribbon exactly on the terminator
 ' float sunset=smoothstep(0.10,-0.02,dayness)*smoothstep(-0.22,0.02,dayness);',
 // city clusters: low-freq noise decides where civilisation is, high-freq cells are towns
 ' vec2 p=vUv*vec2(180.0,90.0)+uSeed;',
 ' float continent=vnoise(vUv*vec2(9.0,5.0)+uSeed)*0.65+vnoise(vUv*vec2(23.0,13.0)+uSeed*1.7)*0.35;',
 ' float urban=smoothstep(0.52,0.78,continent);', // lights cluster, oceans/deserts stay dark
 ' vec2 cell=floor(p);vec2 f=fract(p)-0.5;',
 ' float town=h21(cell);',
 // dusk stagger: each town has its own switch-on moment across nightfall
 ' float onset=town*0.72;',
 ' float lit=smoothstep(onset,onset+0.14,nightfall)*step(0.42,town);',
 ' float dot1=smoothstep(0.30,0.02,length(f));', // soft round town glow, no square cells
 ' float twinkle=0.88+0.12*sin(uTime*1.7+town*40.0);',
 ' float cities=urban*lit*dot1*twinkle;',
 // warm sodium core -> pink fringe, tinted per planet so each world keeps its identity
 ' vec3 cityCol=mix(vec3(1.0,0.72,0.38),tint,0.35);',
 ' vec3 col=cityCol*cities*1.35;',
 ' col+=vec3(1.0,0.42,0.55)*sunset*0.30;', // pink-orange terminator ribbon
 ' col+=tint*sunset*0.10;',
 // airglow limb: fresnel shell glow, stronger on night side (NASA ISS limb band)
 ' vec3 V=normalize(cameraPosition-vWP);',
 ' float limb=pow(1.0-abs(dot(V,N)),3.0);',
 ' col+=mix(vec3(0.10,0.85,0.75),vec3(1.0,0.55,0.25),sunset)*limb*(0.10+0.22*nightfall);',
 ' float alpha=clamp(cities+sunset*0.35+limb*0.30,0.0,1.0);',
 ' if(alpha<0.003)discard;',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=0.35&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false; // cloud/aura shell
 if(o.userData&&(o.userData.skyV12||o.userData.skyV11||o.userData.skyV10))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV12 night shell')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length||!THREE.ShaderMaterial)
  return {planets:0,shells:0,positionsMoved:0};
 let count=0;
 planets.slice(0,24).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{
    sunDir:{value:THREE.Vector3?new THREE.Vector3(0.6,0.4,0.7):{x:0.6,y:0.4,z:0.7}},
    tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uTime:{value:0},uSeed:{value:pi*13.73+hash(pi+1)*7.0}},
   vertexShader:VERT,fragmentShader:FRAG,
   transparent:true,depthWrite:false,
   blending:THREE.AdditiveBlending,side:THREE.FrontSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.012,64,48),mat);
  shell.name='SkyV12 night shell';shell.frustumCulled=false;shell.renderOrder=-6;
  if(shell.userData)shell.userData.skyV12=1;
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly, moves nothing
  shells.push({shell,mat,planetR:R,seed:mat.uniforms.uSeed.value});
  count++;});
 return {planets:Math.min(planets.length,24),shells:count,positionsMoved:0};}
function tick(t){for(const s of shells)if(s.mat.uniforms&&s.mat.uniforms.uTime)
 s.mat.uniforms.uTime.value=t;} // twinkle only; sun/positions never move
global.SkyPlanetsV12={enhance:enhance,tick:tick,
 shells:function(){return shells;},VERT:VERT,FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
