// Sky/Planets/Cloud-Boxes V7 (cloud-box volumetric sprite stacks, Pope Dec 30) — additive on V3-V6.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit: the 18 sky cloud clusters (4-7 flattened sphere lobes r2-3.26, scale.y=.32, dome rad 22-77,
// y18-52) got textured PBR in V3 but still read as hard-edged solid ellipsoids — no soft volume,
// no lit-top/shadowed-base shading, no per-puff motion. V7 stacks two camera-facing soft puffs on
// EVERY existing lobe (back layer smaller/darker, front layer larger/lighter = fake volume depth),
// anchored at the lobe's exact position as children of the cluster group, so the existing drift/bob/
// rotation carries them and nothing in the blueprint moves. Puff texture: seeded blob cluster with
// vertical shading baked in (pink-white lit top -> violet-blue base, silver-lining rim blobs).
// Slow per-puff rotation + opacity breathing in tick(). depthWrite off so puffs never cut holes.
// Usage: SkyPlanetsV7.enhance(THREE, scene); SkyPlanetsV7.tick(time) in the animate loop.
(function(global){
'use strict';
let puffs=[]; // {mat,baseOp,phase,rotSpeed}
function seeded(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function puffTex(THREE,seed){
 if(typeof document==='undefined')return null;
 const S=256,c=document.createElement('canvas');c.width=S;c.height=S;
 const x=c.getContext('2d'),r=seeded(seed);
 // blob cluster: density falls off from center, blobs colored by height (lit top, shaded base)
 for(let i=0;i<260;i++){
  const a=r()*Math.PI*2,d=Math.pow(r(),0.6)*0.42;
  const px=S*(0.5+Math.cos(a)*d),py=S*(0.52+Math.sin(a)*d*0.62);
  const rad=S*(0.05+r()*0.13)*(1-d*0.9);
  const h=1-(py/S); // 1 at top
  const g=x.createRadialGradient(px,py,0,px,py,rad);
  const col=h>0.62?'255,240,250':(h>0.42?'232,220,255':'150,150,225');
  g.addColorStop(0,'rgba('+col+','+(0.16+r()*0.20).toFixed(3)+')');
  g.addColorStop(1,'rgba('+col+',0)');
  x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,7);x.fill();}
 // silver lining: bright thin blobs along the top rim
 for(let i=0;i<46;i++){
  const px=S*(0.16+r()*0.68),py=S*(0.20+r()*0.14),rad=S*(0.03+r()*0.06);
  const g=x.createRadialGradient(px,py,0,px,py,rad);
  g.addColorStop(0,'rgba(255,252,255,'+(0.25+r()*0.30).toFixed(3)+')');
  g.addColorStop(1,'rgba(255,252,255,0)');
  x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,7);x.fill();}
 const t=new THREE.CanvasTexture(c);
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 return t;}
function isLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 const sy=o.scale&&o.scale.y;
 return R>=1.5&&R<=4&&sy>=0.2&&sy<=0.45;}
function enhance(THREE,scene){
 let clusters=0,added=0;
 const groups=[];scene.traverse(o=>{if(o&&o.children&&o.children.length>=3)groups.push(o);});
 const texes=[puffTex(THREE,7101),puffTex(THREE,7202),puffTex(THREE,7303),puffTex(THREE,7404)];
 groups.forEach(g=>{
  if(g.userData&&g.userData.skyV7)return;
  const lobes=g.children.filter(isLobe);
  if(lobes.length<3||lobes.length!==g.children.filter(o=>o.isMesh).length)return;
  if(g.userData)g.userData.skyV7=1;
  lobes.forEach((lobe,li)=>{
   const R=lobe.geometry.parameters.radius;
   // two-layer stack per lobe: back = smaller/darker (depth), front = larger/lighter (lit face)
   [{k:0.78,dz:-0.45,op:0.34,tint:0xb9b4e8},{k:1.0,dz:0.35,op:0.46,tint:0xffffff}]
   .forEach((layer,layerI)=>{
    const mat=new THREE.SpriteMaterial({map:texes[(clusters+li+layerI)%4],
     color:layer.tint,transparent:true,opacity:layer.op,depthWrite:false,fog:false,
     rotation:(clusters*1.7+li*0.9+layerI*2.1)%6.28});
    const sp=new THREE.Sprite(mat);
    sp.name='SkyV7 cloud puff';
    sp.position.set(lobe.position.x,lobe.position.y,lobe.position.z+layer.dz);
    sp.scale.set(R*3.4*layer.k,R*1.7*layer.k,1); // flattened like the lobe it wraps
    if(sp.userData)sp.userData.skyV7=1;
    g.add(sp);added++;
    puffs.push({mat:mat,baseOp:layer.op,phase:clusters*0.8+li*0.55+layerI*1.3,
                rotSpeed:(layerI?1:-1)*(0.008+((li*7+clusters)%5)*0.003)});});});
  clusters++;});
 return {clusters:clusters,puffs:added,positionsMoved:0};}
function tick(t){puffs.forEach(p=>{
 p.mat.rotation+=p.rotSpeed*0.016;
 p.mat.opacity=Math.max(0.08,p.baseOp+0.09*Math.sin(t*0.4+p.phase));});}
global.SkyPlanetsV7={enhance:enhance,tick:tick};
})(typeof window!=='undefined'?window:globalThis);
