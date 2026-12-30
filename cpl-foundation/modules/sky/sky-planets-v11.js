// Sky/Planets/Cloud-Boxes V11 (planet moonlets + shepherd ridges, Pope Dec 30) — additive on V3-V10.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay exactly; only graphics improve.
// Audit: planets had pulse/texture/aura (V3), stars/nebulae (V4), domes (V5), horizon bodies (V6),
// cloud volume (V7), aurora (V8), meteors (V9), comet (V10) — but every planet sat alone: no moons.
// V11 hangs small cratered PBR moonlets off each existing planet as CHILDREN, so they inherit the
// planet's exact blueprint position/orbit and nothing existing moves. Real ring-moon look (Cassini
// Pan/Atlas/Daphnis): irregular potato ellipsoid, icy porous surface, equatorial accretion ridge
// ("ravioli skirt") on the lead moonlet, synchronous tidal lock (same face to planet), Kepler-ish
// periods (outer moonlets slower), inclined orbits, faint orbit trail. Deterministic seeded layout.
// enhance() no-ops on re-enhance; skips cloud lobes (scale.y~0.32), transparent shells, own moonlets.
// Usage: SkyPlanetsV11.enhance(THREE, scene); SkyPlanetsV11.tick(time) in the animate loop.
(function(global){
'use strict';
let moonlets=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
function craterTex(THREE,seed,tint){
 if(typeof document==='undefined'||!THREE.CanvasTexture)return null;
 const S=256,c=document.createElement('canvas');c.width=S;c.height=S/2;
 const x=c.getContext('2d');let s=seed;
 const rnd=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};
 x.fillStyle=tint;x.fillRect(0,0,S,S/2);
 for(let i=0;i<900;i++){const px=rnd()*S,py=rnd()*S/2,r=1+rnd()*9; // crater bowls: dark floor, lit rim
  x.globalAlpha=.18+rnd()*.3;x.fillStyle='#2c2440';
  x.beginPath();x.arc(px,py,r,0,7);x.fill();
  x.globalAlpha=.35;x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1;
  x.beginPath();x.arc(px,py,r,Math.PI*1.05,Math.PI*1.75);x.stroke();}
 for(let i=0;i<1400;i++){x.globalAlpha=.05+rnd()*.14; // porous icy regolith speckle
  x.fillStyle=rnd()>.5?'#ffffff':'#4a3f66';x.fillRect(rnd()*S,rnd()*S/2,1.6,1.6);}
 x.globalAlpha=1;x.drawImage(c,0,0,24,S/2,S-24,0,24,S/2); // wrap seam
 const t=new THREE.CanvasTexture(c);
 if(THREE.RepeatWrapping)t.wrapS=THREE.RepeatWrapping;
 if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=8;return t;}
const TINTS=[['#dfe9f2',0xbfd9e8,0x1de9c3],['#f2e2ea',0xe8c3d4,0xff9fd0],['#ddd8ee',0xb9aede,0x8f7bff]];
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=0.35&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false; // cloud/aura shell
 if(o.userData&&(o.userData.skyV11||o.userData.skyV10))return false;
 if(/aura|cloud|comet|moonlet/i.test(o.name||''))return false;
 return true;}
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV11 moonlet')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length)return {planets:0,moonlets:0,positionsMoved:0};
 let count=0,ridges=0;
 planets.slice(0,24).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const n=R>=14?3:(R>=6?2:1);
  for(let k=0;k<n;k++){
   const h1=hash(pi*17.3+k*3.1+1),h2=hash(pi*29.7+k*5.3+2),h3=hash(pi*41.9+k*7.7+3);
   const mr=Math.max(0.14,R*(0.13+0.07*h1)); // moonlet radius ~1/5 planet, real-moon proportion
   const orbitR=R*(1.9+0.62*k)+mr*1.6;
   const incl=(h2-0.5)*0.62; // inclined orbit plane, rad
   const node=h3*Math.PI*2;
   const retro=(k===2&&h1>0.55)?-1:1; // occasional outer retrograde, irregular-satellite style
   const period=26*Math.pow(orbitR/Math.max(R,0.001),1.5)*(0.85+0.3*h2); // Kepler-ish: outer slower
   const tint=TINTS[(pi+k)%3];
   const tex=craterTex(THREE,3100+pi*211+k*37,tint[0]);
   const mat=new THREE.MeshStandardMaterial({color:tint[1],roughness:0.88,metalness:0,
    emissive:tint[2],emissiveIntensity:0.10,flatShading:false});
   if(tex){mat.map=tex;mat.bumpMap=tex;mat.bumpScale=mr*0.06;}
   const moon=new THREE.Mesh(new THREE.SphereGeometry(mr,40,28),mat);
   moon.name='SkyV11 moonlet';moon.frustumCulled=false;
   if(moon.scale&&moon.scale.set)moon.scale.set(1.28,0.76,0.94); // potato ellipsoid, never a ball
   if(moon.userData)moon.userData.skyV11=1;
   if(k===0&&THREE.TorusGeometry){ // equatorial accretion ridge, Pan/Atlas ravioli skirt
    const ridge=new THREE.Mesh(new THREE.TorusGeometry(mr*1.16,mr*0.20,10,40),
     new THREE.MeshStandardMaterial({color:0xf4ecf6,roughness:0.95,metalness:0,
      emissive:tint[2],emissiveIntensity:0.07}));
    ridge.name='SkyV11 ridge';
    if(ridge.rotation)ridge.rotation.x=Math.PI/2;
    if(ridge.scale&&ridge.scale.set)ridge.scale.set(1.28,0.94,0.42);
    if(ridge.userData)ridge.userData.skyV11=1;
    if(moon.add)moon.add(ridge);ridges++;}
   if(planet.add)planet.add(moon); // child: inherits blueprint position exactly, moves nothing
   if(THREE.Line&&THREE.BufferGeometry&&THREE.LineBasicMaterial){ // faint orbit trail
    const pts=[];
    for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;
     pts.push([Math.cos(a)*orbitR,Math.sin(a)*Math.sin(incl)*orbitR,Math.sin(a)*Math.cos(incl)*orbitR]);}
    const g=new THREE.BufferGeometry();
    if(g.setAttribute&&THREE.BufferAttribute)
     g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pts.flat()),3));
    const line=new THREE.Line(g,new THREE.LineBasicMaterial({color:tint[2],transparent:true,
     opacity:0.16,depthWrite:false,fog:false}));
    line.name='SkyV11 orbit trail';line.frustumCulled=false;
    if(line.rotation)line.rotation.y=node;
    if(line.userData)line.userData.skyV11=1;
    if(planet.add)planet.add(line);}
   moonlets.push({moon,orbitR,incl,node,retro,period,phase:h1*Math.PI*2,mr,planetR:R});
   count++;}});
 tick(0);
 return {planets:Math.min(planets.length,24),moonlets:count,ridges,positionsMoved:0};}
function tick(t){
 for(const m of moonlets){
  const a=m.phase+m.retro*t*Math.PI*2/m.period;
  // orbit in inclined plane, node-rotated, in planet-local space
  const lx=Math.cos(a)*m.orbitR,ly=Math.sin(a)*Math.sin(m.incl)*m.orbitR,
        lz=Math.sin(a)*Math.cos(m.incl)*m.orbitR;
  const cn=Math.cos(m.node),sn=Math.sin(m.node);
  if(m.moon.position&&m.moon.position.set)
   m.moon.position.set(lx*cn+lz*sn,ly,-lx*sn+lz*cn);
  if(m.moon.rotation){m.moon.rotation.y=-a; // synchronous tidal lock: same face to planet
   m.moon.rotation.z=m.incl*0.6;}}}
global.SkyPlanetsV11={enhance:enhance,tick:tick,
 moonlets:function(){return moonlets;}};
})(typeof window!=='undefined'?window:globalThis);
