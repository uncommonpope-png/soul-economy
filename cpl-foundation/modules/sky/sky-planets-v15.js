// Sky/Planets/Cloud-Boxes V15 (planet + cloud-box lightning, Pope Dec 30)
// additive on V3-V14. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V5-V13 wired by surgeon (modules/sky-v5-v13.js), V14 aurora ovals built unwired.
// Planets/cloud boxes had no electrical life: real Jupiter/Saturn lightning is NOT a visible
// bolt from orbit — it is a brief bright spot illuminating ~200-300km of cloud from inside,
// seen on the night side, in clusters (leader + 2-3 return strokes, ~70ms flash, storms
// wax/wane). V15 hangs ONE shader shell R*1.018 off each planet (R>=2, cap 24) as a CHILD
// inheriting exact blueprint position/orbit: seeded storm cells (mid-latitude bands, like
// Saturn 35S / Jupiter belts) flash as soft internal cloud illumination — white-blue core,
// violet halo, multi-pulse restrike envelope, night-side gated. Cloud lobes (scale.y~0.32,
// cap 40) get a smaller child shell with the same flash logic at lower rate, so the cloud
// boxes themselves light from inside. Procedural only, additive, depthWrite off, fog off.
// enhance() no-ops on re-enhance; tick() advances uTime only. Positions moved: 0.
// Usage: SkyPlanetsV15.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// flash envelope over normalized strike phase x in [0,1): leader spike + 2 restrikes,
// exponential decays — one strike is several flashes, never a smooth sine pulse.
function envelope(x){
 if(x<0||x>=1)return 0;
 const pulse=(c,a,w)=>x>=c?a*Math.exp(-(x-c)/w):0;
 return Math.min(1,pulse(0,1,0.045)+pulse(0.14,0.72,0.06)+pulse(0.31,0.45,0.09));}
// storm-cell latitude weight: mid-latitude belts peak, poles/equator quiet
// (Saturn Dragon Storm 35S, Jupiter belt storms; shallow flashes high in cloud tops).
function belt(latDeg){
 const a=Math.abs(latDeg);
 return Math.max(0,Math.exp(-Math.pow((a-32)/17,2))+0.35*Math.exp(-Math.pow((a-8)/9,2)));}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;uniform float uRate;',
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'float hashf(float n){return fract(sin(n)*43758.5453);}',
 // multi-pulse restrike envelope, mirrors JS envelope()
 'float env(float x){',
 ' float v=0.0;',
 ' v+=exp(-x/0.045);',
 ' v+=x>0.14?0.72*exp(-(x-0.14)/0.06):0.0;',
 ' v+=x>0.31?0.45*exp(-(x-0.31)/0.09):0.0;',
 ' return min(v,1.0);}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' float lat=degrees(asin(clamp(p.y,-1.0,1.0)));',
 // storm cells: quantized longitude/latitude grid, each cell seeded on/off + phase
 ' float lon=atan(p.z,p.x);',
 ' vec2 cell=vec2(floor((lon+3.14159)/0.62),floor((lat+90.0)/19.0));',
 ' float cid=cell.x*17.0+cell.y*131.0+uSeed*57.0;',
 ' float on=step(0.62,hashf(cid));', // ~38% of cells are storm cells
 ' float beltW=exp(-pow((abs(lat)-32.0)/17.0,2.0))+0.35*exp(-pow((abs(lat)-8.0)/9.0,2.0));',
 // strike clock per cell: long dark rest, brief flash window (duty cycle ~4%)
 ' float period=3.0+hashf(cid+9.0)*7.0;',
 ' float ph=fract((uTime*uRate+hashf(cid+3.0)*period)/period);',
 ' float flash=ph<0.04?env(ph/0.04):0.0;',
 ' if(on*beltW*flash<0.004)discard;',
 // soft internal illumination: bright core falling off inside the cell, no hard bolt
 ' vec2 f=vec2(fract((lon+3.14159)/0.62),fract((lat+90.0)/19.0))-0.5;',
 ' float spot=exp(-dot(f,f)*7.0);',
 // night-side gating: flashes read on the dark side (Juno SRU / Cassini night imaging)
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float night=0.18+0.82*smoothstep(0.3,-0.2,dot(normalize(vWorldN),sun));',
 ' vec3 core=mix(vec3(0.92,0.96,1.0),tint,0.18);',
 ' vec3 halo=mix(vec3(0.55,0.45,1.0),tint,0.35);',
 ' vec3 col=mix(halo,core,spot);',
 ' float alpha=on*beltW*flash*spot*night*0.85;',
 ' gl_FragColor=vec4(col*(0.7+flash),alpha);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=2&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe, handled separately
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV15||o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11||o.userData.skyV10))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring|aurora/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false; // flattened cloud box/lobe only
 if(o.userData&&o.userData.skyV15)return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function addShell(THREE,host,R,seed,tintHex,rate,name){
 const tintVal=THREE.Color?new THREE.Color(tintHex):tintHex;
 const mat=new THREE.ShaderMaterial({
  uniforms:{tint:{value:tintVal},uTime:{value:0},
   uSeed:{value:seed},uRate:{value:rate}},
  vertexShader:VERT,fragmentShader:FRAG,
  transparent:true,depthWrite:false,
  blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
 const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.018,64,48),mat);
 shell.name=name;shell.frustumCulled=false;shell.renderOrder=-6;
 if(shell.userData)shell.userData.skyV15=1;
 if(host.add)host.add(shell); // child: inherits blueprint position exactly
 systems.push({mats:[mat],hostR:R,rate:rate});
 return shell;}
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV15 storm flash')already=true;
  if(isPlanet(o))planets.push(o);else if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,cloudLobes:0,shells:0,positionsMoved:0};
 let shells=0;
 planets.slice(0,24).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  addShell(THREE,planet,R,pi*1.618+0.7,tint,1,'SkyV15 storm flash');shells++;});
 lobes.slice(0,40).forEach((lobe,li)=>{
  const R=lobe.geometry.parameters.radius;
  addShell(THREE,lobe,R,li*2.399+4.1,TINTS[li%4],0.55,'SkyV15 cloud flash');shells++;});
 return {planets:Math.min(planets.length,24),
  cloudLobes:Math.min(lobes.length,40),shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV15={enhance:enhance,tick:tick,envelope:envelope,belt:belt,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
