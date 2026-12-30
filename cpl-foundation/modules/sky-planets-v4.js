// Sky/Planets/Cloud-Boxes V4 (star twinkle + nebula depth cycle, Pope Dec 30) — additive enhancer on top of V3.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics/PBR/smoothness improve.
// Finding this cycle: CPL stars already carry phase (+speed on the 5,000-star field) attributes, but
// PointsMaterial ignores them — the sky was authored to twinkle and never did. V4 wires a twinkle shader
// to that existing data, softens galaxy/backdrop points to round falloff (no square stars), and gives
// each nebula sprite an inner core layer at its exact center for depth. Nothing moves.
// Usage: SkyPlanetsV4.enhance(THREE, scene, {height: renderer.domElement.height, pixelRatio});
//        SkyPlanetsV4.tick(time) in the animate loop. Run after SkyPlanetsV3.enhance.
(function(global){
'use strict';
let uniformsList=[],nebulaCores=[],nebulaBases=[];
function attr(geo,name){if(!geo)return null;
 if(geo.getAttribute)return geo.getAttribute(name)||null;
 return (geo.attributes&&geo.attributes[name])||null;}
function count(geo){const p=attr(geo,'position');return p?(p.count||(p.array?p.array.length/3:0)):0;}
function starMat(THREE,size,opacity,hasPhase,hasSpeed,opts){
 const u={uTime:{value:0},uSize:{value:size},uOpacity:{value:opacity},
  uScale:{value:(opts.height||800)/2},uPixelRatio:{value:Math.min(opts.pixelRatio||1,2)}};
 uniformsList.push(u);
 return new THREE.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,
  depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
   ${hasPhase?'attribute float phase;':''}
   ${hasSpeed?'attribute float speed;':''}
   uniform float uTime;uniform float uSize;uniform float uScale;uniform float uPixelRatio;
   varying vec3 vColor;varying float vTw;
   void main(){vColor=color;
    ${hasPhase
      ? `float ph=phase;float sp=${hasSpeed?'speed':'1.0+0.7*fract(phase*0.3183)'};`
      : 'float ph=fract(sin(dot(position.xyz,vec3(12.9898,78.233,37.719)))*43758.5453)*6.2831;float sp=0.8+fract(ph*0.1592)*1.4;'}
    vTw=0.62+0.38*sin(uTime*sp+ph)+0.12*sin(uTime*sp*2.63+ph*1.7);
    vec4 mv=modelViewMatrix*vec4(position,1.0);
    gl_PointSize=clamp(uSize*uScale*uPixelRatio/max(1.0,-mv.z)*(0.85+0.3*vTw),1.0,64.0);
    gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`
   uniform float uOpacity;varying vec3 vColor;varying float vTw;
   void main(){float d=length(gl_PointCoord-vec2(0.5))*2.0;
    float a=pow(max(0.0,1.0-d),1.8)+0.35*exp(-4.0*d*d);
    if(a<0.003)discard;
    gl_FragColor=vec4(vColor*vTw,a*uOpacity);}`});}
function enhance(THREE,scene,opts){
 opts=opts||{};let twinkleStars=0,softPoints=0,nebulae=0,starPoints=0;
 const targets=[];scene.traverse(o=>{if(!o.userData||!o.userData.skyV4)targets.push(o);});
 targets.forEach(o=>{
  if(o.userData)o.userData.skyV4=1;
  // STARS + GALAXIES: Points with vertex colors, size>=0.3 (excludes wisps/dust/embers at 0.035-0.05)
  if(o.isPoints&&o.material&&o.material.isPointsMaterial&&o.material.vertexColors&&(o.material.size||0)>=0.3){
   const geo=o.geometry,n=count(geo);
   const hasPhase=!!attr(geo,'phase'),hasSpeed=!!attr(geo,'speed');
   o.material=starMat(THREE,o.material.size,o.material.opacity==null?1:o.material.opacity,hasPhase,hasSpeed,opts);
   if(hasPhase){twinkleStars++;starPoints+=n;}else softPoints++;
   return;}
  // NEBULAE: big additive mapped sprites, low opacity (excludes pulse clouds .5, puffs scale.x<70)
  if(o.isSprite&&o.material&&o.material.map&&o.material.blending===THREE.AdditiveBlending
     &&(o.material.opacity||0)<=0.30&&o.scale&&o.scale.x>=70){
   const base=o.material.opacity;
   nebulaBases.push({mat:o.material,base,phase:nebulae*1.73});
   const core=new THREE.Sprite(new THREE.SpriteMaterial({map:o.material.map,transparent:true,
    opacity:base*0.95,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
   core.position.copy(o.position);
   core.scale.set(o.scale.x*0.45,o.scale.y*0.45,1);
   core.material.rotation=(o.material.rotation||0)+0.9;
   core.name='SkyV4 nebula core';
   (o.parent||scene).add(core);
   nebulaCores.push({sp:core,base:base*0.95,phase:nebulae*1.73,sx:core.scale.x,sy:core.scale.y});
   nebulae++;}
 });
 return {twinkleFields:twinkleStars,twinklingStars:starPoints,softPointFields:softPoints,
  nebulae,nebulaCores:nebulaCores.length,positionsMoved:0};}
function tick(t){
 uniformsList.forEach(u=>{u.uTime.value=t;});
 nebulaBases.forEach(n=>{n.mat.opacity=n.base*(0.88+0.18*Math.sin(t*0.22+n.phase));});
 nebulaCores.forEach(c=>{c.sp.material.opacity=c.base*(0.82+0.30*Math.sin(t*0.31+c.phase+1.2));
  c.sp.material.rotation+=0.00035;
  const s=1+0.05*Math.sin(t*0.18+c.phase);c.sp.scale.set(c.sx*s,c.sy*s,1);});}
function setViewport(height,pixelRatio){uniformsList.forEach(u=>{
 u.uScale.value=height/2;if(pixelRatio)u.uPixelRatio.value=Math.min(pixelRatio,2);});}
global.SkyPlanetsV4={enhance,tick,setViewport};
})(typeof window!=='undefined'?window:globalThis);
