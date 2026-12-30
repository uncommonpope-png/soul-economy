// Sky/Planets/Cloud-Boxes V9 (shooting-star / meteor streaks, Pope Dec 30) — additive on V3-V8.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit: V3 planets, V4 stars/nebulae, V5 domes, V6 horizon bodies, V7 cloud volume, V8 aurora —
// but nothing ever streaks: the sky has no transient event. V9 adds ONE pooled THREE.Points
// (6 meteors x 16 soft-sprite points = 96 points, one draw call) inside the existing Universe
// Sky Dome (r470): bursts with dormant gaps (never a constant stream), faint->bright->faint
// spindle lifecycle, pointy tail, bright head with terminal-burst swell, green-teal -> pink
// color run, soft round falloff (no square points, no 1px lines), additive, depthWrite off.
// Deterministic seeded spawns (same sky every load, testable). Nothing existing touched/moved;
// enhance() no-ops without the r470 dome and on re-enhance.
// Usage: SkyPlanetsV9.enhance(THREE, scene); SkyPlanetsV9.tick(time) in the animate loop.
(function(global){
'use strict';
const METEORS=6,PTS=16,R=380; // start radius, well inside dome r470
let points=null,posAttr=null,colAttr=null,sizeAttr=null,alphaAttr=null;
const VERT=[
 'attribute vec3 aColor; attribute float aSize; attribute float aAlpha;',
 'varying vec3 vColor; varying float vAlpha;',
 'void main(){ vColor=aColor; vAlpha=aAlpha;',
 ' vec4 mv=modelViewMatrix*vec4(position,1.0);',
 ' gl_PointSize=clamp(aSize*320.0/max(1.0,-mv.z),1.0,64.0);',
 ' gl_Position=projectionMatrix*mv; }'].join('\n');
const FRAG=[
 'varying vec3 vColor; varying float vAlpha;',
 'void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q)*2.0;',
 ' float core=smoothstep(1.0,0.0,d); core*=core;',
 ' float a=core*vAlpha; if(a<0.003) discard;',
 ' gl_FragColor=vec4(vColor*a,a); }'].join('\n');
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// Deterministic spawn for meteor i, cycle c: azimuth/elevation/speed/trail from seeded hash.
function spawn(i,c){
 const h=k=>hash(i*91.7+c*57.3+k*13.1);
 const az=h(1)*Math.PI*2, el=(35+h(2)*30)*Math.PI/180; // 35-65 deg up, trails longest off-radiant
 const start=[Math.cos(el)*Math.cos(az)*R,Math.sin(el)*R,Math.cos(el)*Math.sin(az)*R];
 // Tangent direction: mostly sideways, gently down (-0.15..-0.35 y), perpendicular-ish to radius.
 let dir=[-Math.sin(az),-(0.15+h(3)*0.20),Math.cos(az)];
 if(h(4)<0.5){dir[0]*=-1;dir[2]*=-1;}
 const dl=Math.hypot(dir[0],dir[1],dir[2]);dir=dir.map(v=>v/dl);
 return {start:start,dir:dir,speed:140+h(5)*60,trail:55+h(6)*30,life:1.1+h(7)*0.5};}
const PERIOD=i=>7+i*2.3, PHASE=i=>i*1.97; // dormant gaps between bursts
function enhance(THREE,scene){
 let dome=null,already=false;
 scene.traverse(o=>{
  if(o&&o.name==='Universe Sky Dome')dome=o;
  if(o&&o.name==='SkyV9 meteors')already=true;});
 if(!dome||already)return {meteors:0,positionsMoved:0};
 const n=METEORS*PTS;
 const geo=new THREE.BufferGeometry();
 posAttr=new THREE.BufferAttribute(new Float32Array(n*3),3);
 colAttr=new THREE.BufferAttribute(new Float32Array(n*3),3);
 sizeAttr=new THREE.BufferAttribute(new Float32Array(n),1);
 alphaAttr=new THREE.BufferAttribute(new Float32Array(n),1);
 [posAttr,colAttr,sizeAttr,alphaAttr].forEach(a=>{if(a.setUsage&&THREE.DynamicDrawUsage)a.setUsage(THREE.DynamicDrawUsage);});
 geo.setAttribute('position',posAttr);geo.setAttribute('aColor',colAttr);
 geo.setAttribute('aSize',sizeAttr);geo.setAttribute('aAlpha',alphaAttr);
 const mat=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 points=new THREE.Points(geo,mat);
 points.name='SkyV9 meteors';points.frustumCulled=false;points.renderOrder=-7;
 if(points.userData)points.userData.skyV9=1;
 scene.add(points);tick(0);
 return {meteors:METEORS,points:n,positionsMoved:0};}
// Color run along trail u (0=head): white-pink head -> pink -> teal-green -> violet tail.
function trailColor(u){
 const stops=[[1,0.95,0.98],[1,0.45,0.75],[0.25,0.95,0.70],[0.45,0.30,1.0]];
 const x=Math.min(0.999,u)*3,k=Math.floor(x),f=x-k;
 return stops[k].map((v,j)=>v+(stops[k+1][j]-v)*f);}
function tick(t){
 if(!points)return;
 const pos=posAttr.array,col=colAttr.array,siz=sizeAttr.array,alp=alphaAttr.array;
 for(let i=0;i<METEORS;i++){
  const period=PERIOD(i),local=t+PHASE(i),cycle=Math.floor(local/period),age=local-cycle*period;
  const s=spawn(i,cycle),active=age<s.life;
  const env=active?Math.pow(Math.sin(Math.PI*age/s.life),1.5):0; // faint-bright-faint spindle
  const burst=active?1+0.9*Math.exp(-Math.pow((age/s.life-0.82)*6,2)):1; // terminal burst swell
  const head=s.start.map((v,k)=>v+s.dir[k]*s.speed*age);
  for(let p=0;p<PTS;p++){
   const u=p/(PTS-1),idx=i*PTS+p; // u=0 head, u=1 pointy tail
   pos[idx*3]=head[0]-s.dir[0]*s.trail*u;
   pos[idx*3+1]=head[1]-s.dir[1]*s.trail*u;
   pos[idx*3+2]=head[2]-s.dir[2]*s.trail*u;
   const c=trailColor(u);
   col[idx*3]=c[0];col[idx*3+1]=c[1];col[idx*3+2]=c[2];
   siz[idx]=(p===0?7.5*burst:5.2*(1-u)+1.2);
   alp[idx]=env*(p===0?1:Math.pow(1-u,1.6)*0.85);}}
 [posAttr,colAttr,sizeAttr,alphaAttr].forEach(a=>{a.needsUpdate=true;});}
global.SkyPlanetsV9={enhance:enhance,tick:tick,spawn:spawn};
})(typeof window!=='undefined'?window:globalThis);
