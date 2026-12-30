// Sky/Planets/Cloud-Boxes V5 (dome gradient + horizon glow cycle, Pope Dec 30) — additive on top of V3+V4.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit this cycle: Universe Sky Dome (r470) texture gradient dies to near-black at the horizon —
// no horizon glow band, so city meets sky on a hard dark line. Void dome (r8000) is a flat 0.04-opacity
// tint, no gradient at all. V5 keeps the exact texture/opacity/radius/position of both and adds a
// per-pixel horizon glow band (pink<->teal by azimuth), a slow pulse, below-horizon falloff and
// anti-banding dither. Nothing moves, nothing is removed.
// Usage: SkyPlanetsV5.enhance(THREE, scene); SkyPlanetsV5.tick(time) in the animate loop.
(function(global){
'use strict';
let uniformsList=[];
function domeMat(THREE,o,glow){
 const hasMap=!!(o.material&&o.material.map);
 const u={uTime:{value:0},uGlow:{value:glow},
  uOpacity:{value:o.material&&o.material.opacity!=null?o.material.opacity:1},
  uZenith:{value:new THREE.Color(0x050014)},uMid:{value:new THREE.Color(0x100330)},
  uHorizon:{value:new THREE.Color(0x2a0a3d)}};
 if(hasMap)u.tMap={value:o.material.map};
 uniformsList.push(u);
 return new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,
  transparent:u.uOpacity.value<1,fog:false,
  vertexShader:`varying vec3 vDir;varying vec2 vUv;
   void main(){vDir=normalize(position);vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uTime;uniform float uGlow;uniform float uOpacity;
   uniform vec3 uZenith;uniform vec3 uMid;uniform vec3 uHorizon;
   ${hasMap?'uniform sampler2D tMap;':''}
   varying vec3 vDir;varying vec2 vUv;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){float h=vDir.y;
    ${hasMap
      ? 'vec3 col=texture2D(tMap,vUv).rgb;'
      : `vec3 col=mix(uHorizon,uMid,smoothstep(-0.08,0.28,h));
         col=mix(col,uZenith,smoothstep(0.28,0.75,h));`}
    // horizon glow band: concentrated at h~0.02, pink<->teal around the azimuth, slow pulse
    float band=exp(-abs(h-0.02)*7.0);
    float az=0.5+0.5*sin(atan(vDir.z,vDir.x)*2.0+uTime*0.03);
    vec3 tint=mix(vec3(0.20,1.00,0.85),vec3(1.00,0.45,0.80),az);
    float pulse=0.85+0.15*sin(uTime*0.35);
    col+=tint*band*uGlow*pulse;
    // below-horizon falloff so the underside is not a flat lit shell
    col*=mix(0.55,1.0,smoothstep(-0.35,0.02,h));
    col+=(hash(gl_FragCoord.xy)-0.5)/255.0; // dither: kills gradient banding
    gl_FragColor=vec4(col,uOpacity);}`});}
function enhance(THREE,scene){
 let domes=0,universe=0,voidDome=0;
 const targets=[];scene.traverse(o=>{if(o&&o.isMesh&&!(o.userData&&o.userData.skyV5))targets.push(o);});
 targets.forEach(o=>{
  const isUniverse=o.name==='Universe Sky Dome';
  const isVoid=o.name==='void-sky-dome';
  if(!isUniverse&&!isVoid)return;
  if(o.userData)o.userData.skyV5=1;
  const r=o.geometry&&o.geometry.parameters&&o.geometry.parameters.radius;
  o.material=domeMat(THREE,o,isUniverse?0.16:0.55);
  // smoother dome mesh, same radius/position (void was 24x16, universe 64x32)
  if(r&&THREE.SphereGeometry)o.geometry=new THREE.SphereGeometry(r,isUniverse?96:48,isUniverse?64:32);
  o.frustumCulled=false;o.renderOrder=-10;
  domes++;if(isUniverse)universe++;else voidDome++;});
 return {domes,universeDome:universe,voidDome,positionsMoved:0};}
function tick(t){uniformsList.forEach(u=>{u.uTime.value=t;});}
global.SkyPlanetsV5={enhance,tick};
})(typeof window!=='undefined'?window:globalThis);
