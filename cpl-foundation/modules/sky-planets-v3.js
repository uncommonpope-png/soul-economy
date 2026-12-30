// Sky/Planets/Cloud-Boxes V3 (pulse/light/texture cycle, Pope Dec 30 1:17AM: sky dead, planets pulse/light/texture, clouds texture) — additive enhancer. Pope law: DO NOT move/remove anything.
// Blueprint positions/sizes stay exactly; only graphics/detail/PBR/smoothness improve.
// Usage: SkyPlanetsV3.enhance(THREE, scene); SkyPlanetsV3.tick(t, camera)
(function(global){
'use strict';
function R0(geo){return geo.parameters.radius}
function seeded(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function fbmTex(THREE,seed,base,accent,bands){
 const S=512,c=document.createElement('canvas');c.width=S;c.height=S/2;const x=c.getContext('2d'),r=seeded(seed);
 const g=x.createLinearGradient(0,0,0,S/2);g.addColorStop(0,accent);g.addColorStop(.5,base);g.addColorStop(1,accent);
 x.fillStyle=g;x.fillRect(0,0,S,S/2);
 if(bands){for(let i=0;i<26;i++){x.globalAlpha=.10+r()*.22;x.fillStyle=r()>.5?accent:'#ffffff';
   const y=r()*S/2,h=4+r()*22;x.beginPath();
   for(let px=0;px<=S;px+=16)x.lineTo(px,y+Math.sin(px*.02+i)*6);x.lineTo(S,y+h);x.lineTo(0,y+h);x.fill();}}
 for(let i=0;i<2600;i++){x.globalAlpha=.05+r()*.20;x.fillStyle=r()>.55?'#ffffff':accent;
  const px=r()*S,py=r()*S/2,rad=2+r()*26,rg=x.createRadialGradient(px,py,0,px,py,rad);
  rg.addColorStop(0,x.fillStyle);rg.addColorStop(1,'transparent');x.fillStyle=rg;
  x.beginPath();x.ellipse(px,py,rad*2.2,rad*.55,r()*.6-.3,0,7);x.fill();}
 // wrap seam: copy left strip to right
 x.globalAlpha=1;x.drawImage(c,0,0,32,S/2,S-32,0,32,S/2);
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=8;return t;}
function roughTex(THREE,seed){const S=256,c=document.createElement('canvas');c.width=S;c.height=S/2;
 const x=c.getContext('2d'),r=seeded(seed);x.fillStyle='#b4b4b4';x.fillRect(0,0,S,S/2);
 for(let i=0;i<1600;i++){const v=90+r()*140|0;x.globalAlpha=.25;x.fillStyle=`rgb(${v},${v},${v})`;
  x.beginPath();x.ellipse(r()*S,r()*S/2,3+r()*30,2+r()*8,0,0,7);x.fill();}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t;}
function cloudTex(THREE,seed){const S=512,c=document.createElement('canvas');c.width=S;c.height=S/2;
 const x=c.getContext('2d'),r=seeded(seed);x.clearRect(0,0,S,S/2);
 for(let i=0;i<900;i++){const px=r()*S,py=S/4+(r()-.5)*S*.42,rad=8+r()*44;
  const g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(255,255,255,.55)');
  g.addColorStop(.6,'rgba(255,240,250,.22)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.beginPath();x.ellipse(px,py,rad*2.4,rad*.6,0,0,7);x.fill();}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
const atmoMat=(THREE,color)=>new THREE.ShaderMaterial({
 uniforms:{c:{value:new THREE.Color(color)},sun:{value:new THREE.Vector3(.6,.4,.7).normalize()},uPulse:{value:1}},
 vertexShader:`varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 c;uniform vec3 sun;uniform float uPulse;varying vec3 vN;varying vec3 vW;
  void main(){vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-abs(dot(V,normalize(vN))),3.2);
  float day=.35+.65*max(dot(normalize(vN),sun),0.);gl_FragColor=vec4(c,fr*day*.9*uPulse);}`,
 transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide});
function ringTex(THREE,seed){const W=512,H=64,c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d'),r=seeded(seed);
 for(let j=0;j<H;j++){const v=j/H,gap=(v>.42&&v<.50)||(v>.74&&v<.78)?0.12:1; // Cassini-like gaps across tube
  const b=(.55+.45*Math.sin(v*46+seed))*(.7+r()*.3)*gap;
  x.fillStyle=`rgba(255,255,255,${Math.max(.06,b).toFixed(3)})`;x.fillRect(0,j,W,1);}
 for(let i=0;i<900;i++){x.globalAlpha=.05+r()*.2;x.fillStyle='#ffffff';
  x.fillRect(r()*W,r()*H,2+r()*18,1);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;}
let shells=[],cloudShells=[],puffs=[],pulses=[],cloudMats=[];
function enhance(THREE,scene,opts){
 opts=opts||{};let planets=0,clouds=0,rings=0;const seen=new Set();const targets=[];
 scene.traverse(o=>{if(o.isMesh&&!o.userData.skyV3)targets.push(o);}); // collect first: never enhance children we add
 targets.forEach(o=>{
  if(seen.has(o))return;seen.add(o);o.userData.skyV3=1;
  const geo=o.geometry;if(!geo)return;
  // PLANETS: spheres r>=0.35 with standard material, not sky dome (r>100), not cloud lobes (scale.y~0.32)
  if(geo.type==='SphereGeometry'&&o.material&&o.material.isMeshStandardMaterial&&geo.parameters.radius>=0.35&&geo.parameters.radius<60&&Math.abs(o.scale.y-0.32)>0.01){
   const col='#'+(o.material.color?o.material.color.getHexString():'88ddff');
   const seed=1000+planets*137, bands=planets%3===1;
   const albedo=fbmTex(THREE,seed,col,'#1a1033',bands);
   const emi=o.material.emissive?o.material.emissive.clone():new THREE.Color(col);
   o.material=new THREE.MeshStandardMaterial({map:albedo,bumpMap:roughTex(THREE,seed+41),
    bumpScale:Math.max(.004,R0(geo)*.012),roughnessMap:roughTex(THREE,seed+9),roughness:bands?0.62:0.85,metalness:0.0,
    emissive:emi,emissiveMap:albedo,emissiveIntensity:0.55});
   const aura=o.children.find(k=>k.isMesh&&k.material&&k.material.isMeshBasicMaterial);
   pulses.push({mat:o.material,base:.55,phase:planets*1.37,auraMat:aura?aura.material:null,
    auraBase:aura?aura.material.opacity:0});
   // smooth: higher segment sphere, same radius/position
   o.geometry=new THREE.SphereGeometry(geo.parameters.radius,64,48);
   // atmosphere fresnel shell + drifting cloud shell (children = follow orbit exactly)
   const R=geo.parameters.radius;
   const at=new THREE.Mesh(new THREE.SphereGeometry(R*1.14,48,32),atmoMat(THREE,col));o.add(at);shells.push(at);pulses[pulses.length-1].atmo=at.material.uniforms.uPulse;
   if(R>=0.7){const cs=new THREE.Mesh(new THREE.SphereGeometry(R*1.025,48,32),
     new THREE.MeshStandardMaterial({map:cloudTex(THREE,seed+31),transparent:true,opacity:.75,
      depthWrite:false,roughness:1,metalness:0}));o.add(cs);cloudShells.push(cs);}
   planets++;}
  // RINGS: torus -> banded flat ring look via roughness/emissive toning, geometry untouched position
  if(geo.type==='TorusGeometry'&&o.material&&o.material.isMeshStandardMaterial){
   const rt=ringTex(THREE,5000+rings*211);
   o.material.map=rt;o.material.alphaMap=rt;o.material.transparent=true;
   o.material.roughness=0.5;o.material.metalness=0.08;o.material.emissiveIntensity=0.5;
   o.material.needsUpdate=true;
   pulses.push({mat:o.material,base:.5,phase:2+rings*1.9});rings++;}
  // CLOUD BOXES/lobes: flattened spheres -> soft PBR cloud material
  if(geo.type==='SphereGeometry'&&Math.abs(o.scale.y-0.32)<0.01){
   o.geometry=new THREE.SphereGeometry(geo.parameters.radius,24,18);
   const ct=cloudTex(THREE,9000+clouds*97);
   o.material=new THREE.MeshStandardMaterial({color:0xf6ecff,map:ct,alphaMap:ct,
    emissive:0xff9fd0,emissiveMap:ct,emissiveIntensity:.16,
    roughness:1,metalness:0,transparent:true,opacity:.58,depthWrite:false});
   cloudMats.push({mat:o.material,phase:clouds*.63});clouds++;}
 });
 // Additive soft cloud-puff sprites filling sky dome (new layer, removes nothing)
 const puffTex=cloudTex(THREE,777);
 for(let i=0;i<(opts.puffs??40);i++){const a=i/40*Math.PI*2,r=45+((i*37)%70),y=22+((i*53)%48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,opacity:.16,
   depthWrite:false,color:i%3?0xffd7f2:0xbfe6ff}));
  sp.position.set(Math.cos(a)*r,y,-3+Math.sin(a)*r);sp.scale.set(26+(i%5)*7,9+(i%4)*3,1);
  sp.name='SkyV3 cloud puff';scene.add(sp);puffs.push({sp,baseY:y,ph:i*.7});}
 return {planets,cloudLobes:clouds,rings,puffs:puffs.length,pulsing:pulses.length,positionsMoved:0};}
function tick(t){cloudShells.forEach((c,i)=>c.rotation.y=t*0.01*(1+i*.13));
 pulses.forEach(p=>{const w=.72+.5*Math.sin(t*1.15+p.phase)+.14*Math.sin(t*2.7+p.phase*2);
  p.mat.emissiveIntensity=p.base*Math.max(.35,w);
  if(p.atmo)p.atmo.value=.8+.45*Math.sin(t*1.15+p.phase);
  if(p.auraMat)p.auraMat.opacity=p.auraBase*(.75+.5*Math.sin(t*1.15+p.phase));});
 cloudMats.forEach(c=>c.mat.opacity=.52+.10*Math.sin(t*.35+c.phase));
 puffs.forEach(p=>{p.sp.position.y=p.baseY+Math.sin(t*.12+p.ph)*1.6;
  p.sp.material.rotation=Math.sin(t*.03+p.ph)*.18;});}
global.SkyPlanetsV3={enhance,tick,fbmTex,cloudTex,atmoMat};
})(typeof window!=='undefined'?window:globalThis);
