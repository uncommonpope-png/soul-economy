// Sky/Planets/Cloud-Boxes V17 (polar cyclone clusters + hexagon jet, Pope Dec 30)
// additive on V3-V16. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V16 now WIRED by surgeon (modules/sky-v16.js + modules/sky/ exact byte-copy,
// cmp-verified this cycle; index 237,094 B, SkyPlanetsV17 grep=0 — not touched).
// V16 muted the poles to a flat blue-grey hood past 48deg — the most structured weather on
// a real gas giant lives exactly there. Juno: Jupiter north = EIGHT circumpolar cyclones
// (alternate ~83.3N / ~82.5N, ditetragonal double-square) around one polar cyclone; south =
// FIVE in a pentagon around one central cyclone; clusters stable, never merge (anticyclonic
// shielding between them). Cassini: Saturn north = a six-sided standing Rossby wave (m=6)
// jet at ~78N — vertices phase-locked to the deep interior while clouds race along the
// straight sides, acting as a haze barrier (clearer inside), tight warm-core vortex + eye
// pinned at the pole. V17 composites both real polar regimes: ONE shader shell R*1.011
// (above V16 bands 1.009, under V12 night lights 1.012) as a CHILD of each large planet
// (R>=4, cap 16), alpha only poleward of ~62deg, inheriting exact blueprint position/orbit.
// Hexagon vertices carry NO uTime term (standing wave); only the cloud streaks inside the
// jet flow. Cyclone spirals spin in polar-plane projection (xz), correct near the poles.
// Procedural only, normal blending, depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV17.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
// regular-polygon distance in the polar plane: d = cos(floor(.5+a/r)*r-a)*rho, r=2pi/sides.
// On a vertex direction d=rho; midway between vertices d=rho*cos(pi/sides) -> straight side.
function hexDist(rho,ang,sides){
 const r=Math.PI*2/(sides||6);
 return Math.cos(Math.floor(0.5+ang/r)*r-ang)*rho;}
// Juno polar clusters: north 8 CPCs alternating 83.3/82.5N (ditetragonal), south 5 at ~82S
// in a pentagon; each ring around ONE central polar cyclone (counted separately, at pole).
function cycloneCenters(north){
 const out=[];const n=north?8:5;
 for(let k=0;k<n;k++)out.push({lat:north?(k%2?82.5:83.3):-82,lon:k*Math.PI*2/n});
 return out;}
// polar weather only exists poleward of ~62deg; equator/bands stay V16's.
function polarMask(latDeg){
 const t=Math.min(1,Math.max(0,(Math.abs(latDeg)-62)/14));
 return t*t*(3-2*t);}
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
 // one cyclone in polar-plane projection: dark eye, bright eyewall rim, spiral arms
 // winding outward, anticyclonic shield gap at the rim so neighbours never merge visually.
 'vec4 cyclone(vec2 q,vec2 c,float rad,float spin,float seed){',
 ' vec2 d=q-c;float dist=length(d);',
 ' if(dist>rad*1.35)return vec4(0.0);',
 ' float ang=atan(d.y,d.x);',
 ' float spiral=0.5+0.5*sin(ang*2.0-dist/rad*9.0+uTime*spin+seed);',
 ' float body=smoothstep(rad,rad*0.55,dist);',
 ' float eye=smoothstep(rad*0.30,rad*0.12,dist);',
 ' float rim=exp(-pow((dist-rad*0.82)/(rad*0.16),2.0));',
 ' vec3 col=mix(vec3(0.88,0.84,0.90),tint,0.30)*(0.72+0.45*spiral);',
 ' col=mix(col,vec3(0.16,0.14,0.30),eye*0.85);',
 ' col=mix(col,vec3(0.98,0.94,0.88),rim*0.55);',
 ' float shield=smoothstep(rad*1.35,rad*1.02,dist);',
 ' return vec4(col,body*shield);}',
 'void main(){',
 ' vec3 p=normalize(vLocal);',
 ' float lat=degrees(asin(clamp(p.y,-1.0,1.0)));',
 ' float mask=smoothstep(62.0,76.0,abs(lat));',
 ' if(mask<0.003)discard;',
 ' vec2 q=p.xz;', // polar-plane projection: true shape near either pole
 ' float rho=length(q);',
 ' float ang=atan(q.y,q.x);',
 ' vec3 col=mix(vec3(0.40,0.46,0.62),tint,0.22);', // polar hood base (over V16 mute)
 ' col*=0.9+0.25*noise(q*38.0+uSeed);',            // turbulent polar haze grain
 ' float alpha=0.30*mask;',
 ' if(lat>0.0){',
 // Saturn hexagon: m=6 standing wave jet ~74-78N. Vertices phase-locked (no uTime in
 // the polygon angle); cloud streaks race along the sides inside the jet band.
 '  float r6=6.2831853/6.0;',
 '  float hexD=cos(floor(0.5+(ang+uSeed)/r6)*r6-(ang+uSeed))*rho;',
 '  float jet=exp(-pow((hexD-0.276)/0.020,2.0));',
 '  float flow=0.5+0.5*sin(ang*18.0-uTime*0.9+noise(vec2(ang*6.0,hexD*40.0))*4.0);',
 '  vec3 jetCol=mix(vec3(0.72,0.94,0.92),tint,0.25)*(0.75+0.45*flow);',
 '  col=mix(col,jetCol,jet*0.85);',
 '  alpha=mix(alpha,0.90,jet);',
 // haze barrier: inside the hexagon the air reads clearer/darker than outside
 '  float inside=smoothstep(0.276,0.240,hexD);',
 '  col=mix(col,mix(vec3(0.22,0.30,0.52),tint,0.20),inside*0.45);',
 // Jupiter north: 8 circumpolar cyclones, alternate 83.3/82.5N (rho .117/.130)
 '  for(int k=0;k<8;k++){',
 '   float a=float(k)*0.7853982+uSeed;',
 '   float cr=(mod(float(k),2.0)<0.5)?0.117:0.130;',
 '   vec4 cy=cyclone(q,vec2(cos(a),sin(a))*cr,0.052,0.55,uSeed+float(k)*1.7);',
 '   col=mix(col,cy.rgb,cy.a*0.92);alpha=mix(alpha,0.94,cy.a);}',
 ' }else{',
 // Jupiter south: 5 circumpolar cyclones in a pentagon ~82S (rho .139), spin mirrored
 '  for(int k=0;k<5;k++){',
 '   float a=float(k)*1.2566371-uSeed;',
 '   vec4 cy=cyclone(q,vec2(cos(a),sin(a))*0.139,0.058,-0.55,uSeed+float(k)*2.3);',
 '   col=mix(col,cy.rgb,cy.a*0.92);alpha=mix(alpha,0.94,cy.a);}',
 ' }',
 // ONE central polar cyclone pinned at each pole, tight eye + eyewall (Saturn vortex)
 ' vec4 pc=cyclone(q,vec2(0.0),0.055,lat>0.0?0.8:-0.8,uSeed*3.0);',
 ' col=mix(col,pc.rgb,pc.a*0.95);alpha=mix(alpha,0.96,pc.a);',
 // day-weighted like V16: polar weather reads in sunlight, never glows through night
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float day=0.16+0.84*smoothstep(-0.25,0.45,dot(normalize(vWorldN),sun));',
 ' gl_FragColor=vec4(col,alpha*mask*day);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=4&&R<60))return false; // polar clusters need a large disc to read
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV17||o.userData.skyV16||o.userData.skyV15||o.userData.skyV14||o.userData.skyV13||o.userData.skyV12||o.userData.skyV11))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|ring|aurora|storm|band|polar|hexagon|cyclone/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV17 polar cyclones')already=true;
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
    uTime:{value:0},uSeed:{value:pi*1.618+0.7}},
   vertexShader:VERT,fragmentShader:FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.011,64,48),mat);
  shell.name='SkyV17 polar cyclones';shell.frustumCulled=false;shell.renderOrder=-6;
  if(shell.userData)shell.userData.skyV17=1;
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R});shells++;});
 return {planets:Math.min(planets.length,16),shells:shells,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV17={enhance:enhance,tick:tick,hexDist:hexDist,
 cycloneCenters:cycloneCenters,polarMask:polarMask,
 systems:function(){return systems;},FRAG:FRAG};
})(typeof window!=='undefined'?window:globalThis);
