// Sky/Planets/Cloud-Boxes V16 (banded jet-stream drift + great storm oval, Pope Dec 30)
// additive on V3-V15. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V5-V13 wired (modules/sky-v5-v13.js), V14+V15 wired exact byte-copies this cycle
// (modules/sky-v14-v15.js, cmp-verified). Planets had static surface bands (V2 texture) — nothing flowed. Real gas giants:
// a dozen zonal bands parallel to the equator, light zones (rising) / dark belts (sinking)
// bounded by strong east-west jets moving opposite to their neighbours; pattern mutes past
// ~50deg latitude. The Great Red Spot is ONE anticyclone confined at ~22S between opposing
// jets — it drifts in longitude, never latitude, ~1.4x wider E-W than N-S, with a pale collar
// and internal swirl; smaller white/red ovals sit further south (~32S). V16 hangs ONE shader
// shell R*1.009 (under V12 night lights 1.012 / V15 lightning 1.018) off each large planet
// (R>=4, cap 16) as a CHILD inheriting exact blueprint position/orbit: turbulence enters as a
// PHASE offset on latitude (edges meander/pinch/fork like a jet stream, never a striped beach
// ball), each band drifts at its own jet speed/direction, one seeded great storm per planet.
// Procedural only, normal blending, depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV16.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
// zonal jet profile: alternating prograde/retrograde jets, strongest at equator,
// damped toward the poles where banding mutes (~50deg+). Sign flips every ~16deg.
function jet(latDeg){
 return Math.cos(latDeg*Math.PI/16)*Math.exp(-Math.pow(latDeg/58,2));}
// great-storm ellipse metric: q<1 inside. Centre 22S (jet-confined), E-W half-width
// ~19.5deg of longitude (foreshortened by cos22), N-S half-height 10deg -> oval, not circle.
function stormQ(latDeg,dLonRad){
 const dx=dLonRad*Math.cos(22*Math.PI/180)/0.34;
 const dy=(latDeg+22)/10;
 return Math.sqrt(dx*dx+dy*dy);}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;uniform float uStormLon;',
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' float lat=degrees(asin(clamp(p.y,-1.0,1.0)));',
 ' float lon=atan(p.z,p.x);',
 // differential zonal drift: each latitude rides its own jet, neighbours counter-flow
 ' float jetV=cos(radians(lat)*11.25)*exp(-pow(lat/58.0,2.0));',
 ' float dlon=lon+jetV*uTime*0.016;',
 // turbulence as PHASE offset on latitude: band edges meander, bands never dissolve
 ' float latW=lat+2.3*sin(dlon*3.0+uSeed)+1.15*sin(dlon*7.0-uTime*0.021+uSeed*2.0)',
 '           +2.6*(noise(vec2(dlon*2.4,lat*0.16))-0.5);',
 // belts/zones: three latitude harmonics through a pink/teal/cream palette
 ' float band=0.55*sin(radians(latW)*9.0)+0.30*sin(radians(latW)*21.0+1.3)',
 '           +0.15*sin(radians(latW)*43.0);',
 ' vec3 zone=mix(vec3(0.98,0.90,0.82),tint,0.22);',   // light rising zone
 ' vec3 belt=mix(vec3(0.42,0.20,0.38),tint,0.38);',   // dark sinking belt
 ' vec3 col=mix(belt,zone,smoothstep(-0.55,0.55,band));',
 // fine turbulent streaks sheared along longitude (stretched noise, jet-smeared)
 ' float streak=noise(vec2(dlon*26.0,latW*1.9))-0.5;',
 ' col*=1.0+streak*0.34;',
 // chevron festoons where jets shear at belt edges
 ' float fest=pow(abs(sin(dlon*9.0+latW*0.55)),6.0)*smoothstep(0.25,0.0,abs(band));',
 ' col=mix(col,vec3(0.75,0.95,0.95),fest*0.28);',
 // polar muting past ~50deg: blue-grey hood, bands fade
 ' float polar=smoothstep(48.0,68.0,abs(lat));',
 ' col=mix(col,mix(vec3(0.36,0.42,0.58),tint,0.25),polar*0.72);',
 ' float alpha=mix(0.34,0.16,polar);',
 // ONE great storm: latitude locked 22S by opposing jets, slow westward longitude drift
 ' float stormLon=uStormLon-uTime*0.004;',
 ' float dLon=atan(sin(lon-stormLon),cos(lon-stormLon));',
 ' vec2 e=vec2(dLon*0.927/0.34,(lat+22.0)/10.0);',
 ' float q=length(e);',
 ' if(q<1.25){',
 '  float ang=atan(e.y,e.x);',
 // internal anticyclonic swirl: spiral arms wind tighter toward the core
 '  float swirl=0.5+0.5*sin(ang*2.0+(1.0-q)*7.0-uTime*0.11+uSeed);',
 '  vec3 core=mix(vec3(0.86,0.24,0.30),tint,0.20)*(0.82+0.36*swirl);',
 '  vec3 collar=vec3(0.99,0.93,0.84);',
 '  vec3 scol=mix(core,collar,smoothstep(0.72,0.97,q));',
 '  float smask=smoothstep(1.06,0.92,q);',
 '  col=mix(col,scol,smask);',
 '  alpha=mix(alpha,0.88,smask);}',
 // smaller companion oval further south (~32S white-oval latitude), seeded offset
 ' float dLon2=atan(sin(lon-stormLon-2.1),cos(lon-stormLon-2.1));',
 ' float q2=length(vec2(dLon2*0.85/0.17,(lat+32.0)/5.5));',
 ' if(q2<1.2){float m2=smoothstep(1.02,0.85,q2);',
 '  col=mix(col,mix(vec3(0.96,0.90,0.86),tint,0.30),m2*0.9);',
 '  alpha=mix(alpha,0.72,m2);}',
 // day-weighted: cloud deck reads in sunlight, never glows through the night side
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float day=0.16+0.84*smoothstep(-0.25,0.45,dot(normalize(vWorldN),sun));',
 ' gl_FragColor=vec4(col,alpha*day);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=4&&R<60))return false; // bands/storm need a large disc to read
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV16||o.userData.skyV15||o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring|aurora|storm|band/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV16 jet bands')already=true;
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
    uTime:{value:0},uSeed:{value:pi*1.618+0.7},
    uStormLon:{value:(pi*2.399)%(Math.PI*2)-Math.PI}},
   vertexShader:VERT,fragmentShader:FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.009,64,48),mat);
  shell.name='SkyV16 jet bands';shell.frustumCulled=false;shell.renderOrder=-7;
  if(shell.userData)shell.userData.skyV16=1;
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R});shells++;});
 return {planets:Math.min(planets.length,16),shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV16={enhance:enhance,tick:tick,jet:jet,stormQ:stormQ,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
