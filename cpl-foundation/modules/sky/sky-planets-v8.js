// Sky/Planets/Cloud-Boxes V8 (aurora ribbons, Pope Dec 30) — additive on V3-V7.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit: CPL sky has planets/clouds/stars/nebulae/dome-glow but no aurora curtain layer — the
// upper sky between horizon planets is static. V8 adds THREE new aurora ribbons INSIDE the
// existing Universe Sky Dome (r470): arc curtains r360/400/430, base y70-130, height 90-140,
// shader-only (no texture fetch): sharp lower hem, frayed ray top, vertical ray striations,
// altitude colors pink fringe -> teal core -> violet tips (Betty pink/teal), slow sway+pulse
// in tick(), additive, depthWrite off, fog off. Nothing existing is touched, moved or removed;
// enhance() no-ops if the r470 dome is absent (wrong scene) and on re-enhance.
// Usage: SkyPlanetsV8.enhance(THREE, scene); SkyPlanetsV8.tick(time) in the animate loop.
(function(global){
'use strict';
let mats=[];
const VERT=[
 'varying vec2 vUv; uniform float uTime; uniform float uSeed;',
 'void main(){ vUv=uv; vec3 p=position;',
 ' float sway=sin(uv.x*12.566+uSeed+uTime*0.11)*6.0+sin(uv.x*31.4-uTime*0.07)*2.5;',
 ' p.x+=sway*uv.y*uv.y; p.z+=cos(uv.x*9.42+uSeed+uTime*0.09)*4.0*uv.y*uv.y;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }'].join('\n');
const FRAG=[
 'varying vec2 vUv; uniform float uTime; uniform float uSeed; uniform float uGain;',
 'float hash(float n){ return fract(sin(n)*43758.5453); }',
 'float rays(float x,float t){ float i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f);',
 ' float a=hash(i+uSeed*17.0)* (0.6+0.4*sin(t*0.35+hash(i)*6.28));',
 ' float b=hash(i+1.0+uSeed*17.0)*(0.6+0.4*sin(t*0.35+hash(i+1.0)*6.28));',
 ' return mix(a,b,f); }',
 'void main(){ float x=vUv.x, y=vUv.y;',
 ' float fine=rays(x*220.0+uTime*0.6,uTime);',
 ' float coarse=rays(x*36.0-uTime*0.18,uTime);',
 ' float wave=0.5+0.5*sin(x*18.85-uTime*0.22+uSeed);',
 ' float top=0.45+0.55*wave*(0.35+0.65*coarse);',
 ' float hem=smoothstep(0.0,0.07,y);',                 // sharp lower border
 ' float fray=1.0-smoothstep(top*0.55,top,y);',        // ragged ray tips
 ' float ends=smoothstep(0.0,0.10,x)*smoothstep(1.0,0.90,x);',
 ' float body=hem*fray*ends*(0.35+0.65*fine)*(0.45+0.55*coarse);',
 ' vec3 pink=vec3(1.0,0.36,0.72), teal=vec3(0.10,0.95,0.78), violet=vec3(0.45,0.25,1.0);',
 ' vec3 col=mix(pink,teal,smoothstep(0.02,0.30,y));',
 ' col=mix(col,violet,smoothstep(0.45,0.95,y));',
 ' float pulse=0.82+0.18*sin(uTime*0.3+uSeed*2.0);',
 ' float a=body*uGain*pulse;',
 ' a+=(hash(gl_FragCoord.x*7.1+gl_FragCoord.y*3.7)-0.5)/255.0;', // anti-banding dither
 ' gl_FragColor=vec4(col*a,a); }'].join('\n');
function ribbonGeo(THREE,radius,a0,a1,baseY,height){
 const SX=128,SY=16,pos=[],uv=[],idx=[];
 for(let j=0;j<=SY;j++)for(let i=0;i<=SX;i++){
  const u=i/SX,v=j/SY,a=a0+(a1-a0)*u;
  pos.push(Math.cos(a)*radius,baseY+height*v,Math.sin(a)*radius);uv.push(u,v);}
 for(let j=0;j<SY;j++)for(let i=0;i<SX;i++){
  const p=j*(SX+1)+i;idx.push(p,p+1,p+SX+1,p+1,p+SX+2,p+SX+1);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);return g;}
function enhance(THREE,scene){
 let dome=null,already=false;
 scene.traverse(o=>{
  if(o&&o.name==='Universe Sky Dome')dome=o;
  if(o&&o.name==='SkyV8 aurora')already=true;});
 if(!dome||already)return {ribbons:0,positionsMoved:0};
 const group=new THREE.Group();group.name='SkyV8 aurora';
 if(group.userData)group.userData.skyV8=1;
 // [radius, azimuthStart, azimuthEnd, baseY, height, gain] — all inside dome r470, above horizon
 [[400,-2.6,-0.4,90,120,0.42],[430,0.5,2.4,130,95,0.34],[360,2.8,4.6,70,140,0.38]]
 .forEach((s,i)=>{
  const mat=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,
   uniforms:{uTime:{value:0},uSeed:{value:i*3.7+1},uGain:{value:s[5]}},
   transparent:true,depthWrite:false,side:THREE.DoubleSide,
   blending:THREE.AdditiveBlending,fog:false});
  const m=new THREE.Mesh(ribbonGeo(THREE,s[0],s[1],s[2],s[3],s[4]),mat);
  m.name='SkyV8 aurora ribbon '+(i+1);m.frustumCulled=false;m.renderOrder=-8;
  if(m.userData)m.userData.skyV8=1;
  group.add(m);mats.push(mat);});
 scene.add(group);
 return {ribbons:3,positionsMoved:0};}
function tick(t){mats.forEach(m=>{m.uniforms.uTime.value=t;});}
global.SkyPlanetsV8={enhance:enhance,tick:tick};
})(typeof window!=='undefined'?window:globalThis);
