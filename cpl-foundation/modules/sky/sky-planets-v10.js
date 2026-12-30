// Sky/Planets/Cloud-Boxes V10 (comet: ion + dust tails, Pope Dec 30) — additive on V3-V9.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit: V3 planets, V4 stars/nebulae, V5 domes, V6 horizon bodies, V7 cloud volume, V8 aurora,
// V9 meteors — but no slow wanderer: nothing crosses the sky on an orbit with a tail. V10 adds ONE
// comet inside the existing Universe Sky Dome (r470): dark rough PBR nucleus, glowing coma, and the
// two real tails — a narrow straight blue ion tail pointing anti-sunward (radially out from origin)
// with knots/streamers, and a broader shorter cream-pink dust tail curved lagging along the orbit.
// Tails are particle fields (soft round points, no quad/cone edges), emission cycle d=frac(phase+t*rate),
// lateral fan widens downstream, alpha dissolves grain-by-grain to a ragged tip. Tail length adapts to
// dome headroom so every grain stays inside r470. One Points draw call + nucleus mesh. Deterministic.
// Nothing existing touched/moved; enhance() no-ops without the r470 dome and on re-enhance.
// Usage: SkyPlanetsV10.enhance(THREE, scene); SkyPlanetsV10.tick(time) in the animate loop.
(function(global){
'use strict';
const ION=260,DUST=340,COMA=60,N=ION+DUST+COMA;
let points=null,nucleus=null,posAttr=null,colAttr=null,sizeAttr=null,alphaAttr=null;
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
// Slow elliptical orbit well inside dome: a=310 b=240, y 150..220, period 240s.
function headAt(t){
 const a=t*Math.PI*2/240;
 return [Math.cos(a)*310,185+35*Math.sin(a*2+1.3),Math.sin(a)*240];}
function velAt(t){const e=0.5,h0=headAt(t-e),h1=headAt(t+e);
 const v=h1.map((x,k)=>x-h0[k]),l=Math.hypot(v[0],v[1],v[2])||1;return v.map(x=>x/l);}
function enhance(THREE,scene){
 let dome=null,already=false;
 scene.traverse(o=>{
  if(o&&o.name==='Universe Sky Dome')dome=o;
  if(o&&o.name==='SkyV10 comet')already=true;});
 if(!dome||already)return {comets:0,positionsMoved:0};
 const geo=new THREE.BufferGeometry();
 posAttr=new THREE.BufferAttribute(new Float32Array(N*3),3);
 colAttr=new THREE.BufferAttribute(new Float32Array(N*3),3);
 sizeAttr=new THREE.BufferAttribute(new Float32Array(N),1);
 alphaAttr=new THREE.BufferAttribute(new Float32Array(N),1);
 [posAttr,colAttr,sizeAttr,alphaAttr].forEach(a=>{if(a.setUsage&&THREE.DynamicDrawUsage)a.setUsage(THREE.DynamicDrawUsage);});
 geo.setAttribute('position',posAttr);geo.setAttribute('aColor',colAttr);
 geo.setAttribute('aSize',sizeAttr);geo.setAttribute('aAlpha',alphaAttr);
 const mat=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 points=new THREE.Points(geo,mat);
 points.name='SkyV10 comet';points.frustumCulled=false;points.renderOrder=-6;
 if(points.userData)points.userData.skyV10=1;
 scene.add(points);
 if(THREE.Mesh&&THREE.SphereGeometry&&THREE.MeshStandardMaterial){
  nucleus=new THREE.Mesh(new THREE.SphereGeometry(3.2,48,32),
   new THREE.MeshStandardMaterial({color:0x2a2438,roughness:0.92,metalness:0,
    emissive:0x1de9c3,emissiveIntensity:0.18,flatShading:false}));
  nucleus.name='SkyV10 comet nucleus';nucleus.frustumCulled=false;
  if(nucleus.userData)nucleus.userData.skyV10=1;
  scene.add(nucleus);}
 tick(0);
 return {comets:1,points:N,positionsMoved:0};}
function tick(t){
 if(!points)return;
 const head=headAt(t),vel=velAt(t);
 const hr=Math.hypot(head[0],head[1],head[2])||1;
 const anti=head.map(v=>v/hr); // anti-sunward = radially out from origin
 // side vector for lateral fan
 let side=[anti[1]*vel[2]-anti[2]*vel[1],anti[2]*vel[0]-anti[0]*vel[2],anti[0]*vel[1]-anti[1]*vel[0]];
 const sl=Math.hypot(side[0],side[1],side[2])||1;side=side.map(v=>v/sl);
 const ionLen=Math.max(60,Math.min(150,452-hr)); // never poke through dome r470
 const dustLen=ionLen*0.62;
 const pos=posAttr.array,col=colAttr.array,siz=sizeAttr.array,alp=alphaAttr.array;
 for(let i=0;i<N;i++){
  const kind=i<ION?0:(i<ION+DUST?1:2);
  const h1=hash(i*3.7+1),h2=hash(i*5.3+2),h3=hash(i*7.9+3),h4=hash(i*11.1+4);
  const rate=kind===0?0.16+h4*0.10:(kind===1?0.07+h4*0.05:0.05+h4*0.05);
  const d=(h1+t*rate)%1; // emission cycle: 0 fresh at nucleus, 1 dispersed tip
  let p,c,s,a;
  if(kind===0){ // ion: straight anti-sun, narrow, knots, blue-teal
   const lat=(h2-0.5)*2*(1.2+d*5),up=(h3-0.5)*2*(1.2+d*5);
   p=head.map((v,k)=>v+anti[k]*d*ionLen+side[k]*lat+(k===1?up:0));
   const knot=0.65+0.35*Math.sin(d*46-t*2.2+h2*6.28); // streamers/knots travelling out
   c=[0.35+0.3*(1-d),0.85,1.0];s=3.4*(1-d)+1.1;a=Math.pow(1-d,1.4)*0.8*knot;
  }else if(kind===1){ // dust: broad, curved lag behind orbit, cream-pink
   const lat=(h2-0.5)*2*(2+d*16),up=(h3-0.5)*2*(2+d*12);
   const lag=d*d*38; // grains keep orbital momentum -> scimitar curve
   p=head.map((v,k)=>v+anti[k]*d*dustLen-vel[k]*lag+side[k]*lat+(k===1?up:0));
   c=[1.0,0.82-0.25*d,0.78-0.1*d];s=4.6*(1-d)+1.4;a=Math.pow(1-d,1.7)*0.55;
  }else{ // coma: fuzzy envelope hugging nucleus, teal-white
   const th=h2*Math.PI*2,ph=Math.acos(2*h3-1),r=3.5+d*9;
   p=[head[0]+r*Math.sin(ph)*Math.cos(th),head[1]+r*Math.cos(ph)*0.8,head[2]+r*Math.sin(ph)*Math.sin(th)];
   c=[0.75,1.0,0.95];s=5.5*(1-d)+2.0;a=Math.pow(1-d,1.2)*0.5;
  }
  pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];
  col[i*3]=c[0];col[i*3+1]=c[1];col[i*3+2]=c[2];
  siz[i]=s;alp[i]=a;}
 if(nucleus){nucleus.position.set(head[0],head[1],head[2]);
  if(nucleus.rotation){nucleus.rotation.y=t*0.11;nucleus.rotation.x=t*0.043;}}
 [posAttr,colAttr,sizeAttr,alphaAttr].forEach(a=>{a.needsUpdate=true;});}
global.SkyPlanetsV10={enhance:enhance,tick:tick,headAt:headAt};
})(typeof window!=='undefined'?window:globalThis);
