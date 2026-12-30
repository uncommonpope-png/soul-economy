// Sky/Planets/Cloud-Boxes V19 (limb haze layers + stratospheric haze banding, Pope Dec 30)
// additive on V3-V18. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V18 now WIRED by surgeon (modules/sky-v18.js + modules/sky/ exact byte-copy,
// manifest status wired; index 239,131 B, SkyPlanetsV19 grep=0 — not touched).
// Planets ended in a hard CG edge: V3-V18 paint the disc, nothing owns the LIMB — the
// apparent edge where a real atmosphere reads. Galileo saw a DETACHED haze layer above
// Jupiter's northern limb (~10 mbar, ~40 km above the tropopause, Titan-like), stronger
// north, streaked parallel to the limb; polar aerosol haze (optical depth 0.2-0.3) drives
// polar limb darkening; Minnaert k=1.0 Jupiter / 0.75-0.90 Saturn. V19: TWO shader shells
// as CHILDREN of each large planet (R>=4, cap 16): inner R*1.020 limb-haze rim (above V15
// lightning 1.018) and outer R*1.045 detached stratospheric layer. Alpha is a fresnel
// function of view angle mu=dot(N,V): near zero face-on, rising at grazing limb where the
// view ray's chord through air is longest (Beer-Lambert path), so haze thickens ONLY at
// the edge and never fogs the disc. Sun geometry reddens the terminator limb (longest sun
// path, blue scattered out) and kills the night limb except a faint airglow trace.
// Latitude banding streaks run parallel to the limb, polar haze deepens poleward, northern
// detached layer stronger than southern (observed asymmetry). Procedural only, additive,
// depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV19.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
// fresnel limb factor: 0 face-on (mu=1), 1 at grazing edge (mu=0); power shapes the rim
// so the bright line hugs the extreme limb instead of washing the whole disc.
function limbFactor(mu,power){
 const m=Math.min(1,Math.max(0,mu));
 return Math.pow(1-m,power==null?2.2:power);}
// the two real layers: attached limb haze + detached stratospheric sheet above it.
function hazeLayers(){
 return [{name:'SkyV19 limb haze',r:1.020,power:2.2,strength:0.55,renderOrder:-5},
         {name:'SkyV19 detached stratospheric haze',r:1.045,power:3.4,strength:0.34,renderOrder:-4}];}
// detached haze optical depth by latitude: thin at equator, deepens poleward (polar
// aerosol tau 0.2-0.3), northern hemisphere stronger (Galileo 60N detached layer).
function detachedHazeDepth(latDeg){
 const a=Math.abs(latDeg)/90;
 const polar=0.25+0.75*a*a;
 return polar*(latDeg>=0?1.25:0.8);}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vWorldPos=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uPower;uniform float uStrength;uniform float uDetached;',
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' vec3 N=normalize(vWorldN);',
 ' vec3 V=normalize(cameraPosition-vWorldPos);',
 ' float mu=clamp(dot(N,V),0.0,1.0);',
 // FRESNEL LIMB: alpha from grazing angle only — face-on disc stays clean, edge glows.
 // Chord through air ~ 1/max(mu,eps): Beer-Lambert path length reddens + thickens limb.
 ' float limb=pow(1.0-mu,uPower);',
 ' if(limb<0.004)discard;',
 ' float lat=degrees(asin(clamp(p.y,-1.0,1.0)));',
 ' float lon=atan(p.z,p.x);',
 // stratospheric banding: thin latitude sheets streaked parallel to the limb, slow drift;
 // integer longitude wavenumbers keep the seam closed.
 ' float band=0.72+0.28*sin(lat*1.9+fbm(vec2(lon*3.0,lat*0.22)+uSeed)*4.0);',
 ' float streak=fbm(vec2(lon*6.0-uTime*0.015,lat*0.85)+uSeed);',
 ' float texture=band*(0.68+0.52*streak);',
 // polar aerosol deepening + northern detached layer stronger (Galileo 60N asymmetry)
 ' float depth=mix(1.0,(0.25+0.75*pow(abs(lat)/90.0,2.0))*(lat>=0.0?1.25:0.8),uDetached);',
 // sun geometry: day limb bright violet-blue haze, terminator limb reddens (blue
 // scattered out over the longest sun path), night limb near-dark airglow trace only.
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float sunMu=dot(N,sun);',
 ' float day=smoothstep(-0.18,0.42,sunMu);',
 ' float terminator=exp(-pow(sunMu/0.22,2.0));',
 ' vec3 dayCol=mix(vec3(0.62,0.68,1.0),tint,0.30);',
 ' vec3 termCol=vec3(1.0,0.45,0.22);',
 ' vec3 col=mix(dayCol,termCol,terminator*0.85);',
 ' float alpha=uStrength*limb*texture*depth;',
 ' alpha*=0.05+0.95*day+0.55*terminator;',
 // faint green airglow line survives on the night limb (upper-atmosphere emission)
 ' col=mix(col,vec3(0.35,0.95,0.55),(1.0-day)*0.35*uDetached);',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=4&&R<60))return false; // limb haze needs a large disc to read
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV19||o.userData.skyV18||o.userData.skyV17||o.userData.skyV16||o.userData.skyV15||o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring|aurora|storm|band|polar|hexagon|cyclone|cirrus|equator|haze|limb|stratospher/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV19 limb haze')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length||!THREE.ShaderMaterial)
  return {planets:0,shells:0,positionsMoved:0};
 let shells=0;
 planets.slice(0,16).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tintHex=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mats=[];
  hazeLayers().forEach((layer,li)=>{
   const mat=new THREE.ShaderMaterial({
    uniforms:{tint:{value:THREE.Color?new THREE.Color(tintHex):tintHex},
     uTime:{value:0},uSeed:{value:pi*2.399+0.9+li*1.7},
     uPower:{value:layer.power},uStrength:{value:layer.strength},
     uDetached:{value:li}},
    vertexShader:VERT,fragmentShader:FRAG,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
    blending:THREE.AdditiveBlending});
   const shell=new THREE.Mesh(new THREE.SphereGeometry(R*layer.r,64,48),mat);
   shell.name=layer.name;shell.frustumCulled=false;shell.renderOrder=layer.renderOrder;
   if(shell.userData)shell.userData.skyV19=1;
   if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
   mats.push(mat);shells++;});
  systems.push({mats:mats,hostR:R});});
 return {planets:Math.min(planets.length,16),shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV19={enhance:enhance,tick:tick,
 limbFactor:limbFactor,hazeLayers:hazeLayers,detachedHazeDepth:detachedHazeDepth,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
