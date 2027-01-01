// hero-block-dec31.js — Pope Dec31 8:38PM: "He need to use the reference to
// make the game graphics and scenes and building look like them."
// Betty's own hero block (Atlas gets same hard order): Market Row gap x=14,z=49.
// Facade kit per reference: ground storefront glass + recessed door + awning +
// sign band + lit interior, upper window grid frames/sills/AC, cornice/parapet,
// roof clutter, alley graffiti/dumpster/fire-escape, wet street neon streaks,
// sidewalk/curb/lane/puddles, PBR canvas albedo+roughness+bump. No bare boxes.
// Scale contract: human1.78 door2.1 story3.2 shop3.6 lane3.5 sidewalk2.2.
// F7 toggles. window.__heroBlock.audit()
export function installHeroBlock({THREE,scene,player}={}){
 if(!THREE||!scene) return null;
 const root=new THREE.Group(); root.name='hero-block-dec31'; scene.add(root);
 const rand=(s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296})(777222);
 let meshes=0,windows=0,acs=0,signs=0;
 function tex(draw,rep=1){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
 // PBR canvas maps: stucco/brick albedo + roughness + bump (normal stand-in)
 const stucco=tex(g=>{g.fillStyle='#cbb7a4';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const v=150+rand()*90;g.fillStyle=`rgba(${v},${v*.88},${v*.74},.5)`;g.fillRect(rand()*256,rand()*256,2,2)}for(let i=0;i<26;i++){g.fillStyle='rgba(70,55,45,.16)';g.fillRect(rand()*256,rand()*200,3+rand()*8,30+rand()*60)}},2);
 const brick=tex(g=>{g.fillStyle='#6e4a3d';g.fillRect(0,0,256,256);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=95+rand()*55;g.fillStyle=`rgb(${v+30},${v*.62},${v*.45})`;g.fillRect(x*32+(y%2)*16-16,y*16+1,30,14)}},2);
 const roughT=tex(g=>{g.fillStyle='#c9c9c9';g.fillRect(0,0,256,256);for(let i=0;i<2400;i++){const v=120+rand()*130;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rand()*256,rand()*256,3+rand()*10,2+rand()*4)}},2);
 const asphalt=tex(g=>{g.fillStyle='#17181d';g.fillRect(0,0,256,256);for(let i=0;i<4200;i++){const v=18+rand()*46;g.fillStyle=`rgb(${v},${v},${v+6})`;g.fillRect(rand()*256,rand()*256,2,2)}},6);
 // Real PBR (Polydex source library direct, ambientCG CC0 — assets/pbr-dec31/MANIFEST.json)
 // albedo sRGB 1K, normal/rough linear 512; canvas maps stay as instant fallback until load.
 const TL=new THREE.TextureLoader(); const pbrLoaded=[];
 function pbrMat(name,fallback,rx,ry,opts={}){const m=new THREE.MeshStandardMaterial({map:fallback,roughnessMap:roughT,bumpMap:roughT,bumpScale:.5,roughness:.92,metalness:0,...opts});
  const load=(kind,srgb,apply)=>TL.load(`assets/pbr-dec31/${name}-${kind}.jpg`,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;apply(t);m.needsUpdate=true;pbrLoaded.push(name+'-'+kind)},undefined,()=>{});
  load('color',true,t=>m.map=t); load('normal',false,t=>{m.normalMap=t;m.bumpMap=null}); load('rough',false,t=>m.roughnessMap=t); return m}
 const M={
  stucco:pbrMat('stucco',stucco,3,6,{roughness:.94}),
  brick:pbrMat('brick',brick,4,8,{roughness:.96}),
  canvas:pbrMat('canvas',stucco,6,1,{roughness:.9}),
  wood:pbrMat('wood',stucco,2,1,{roughness:.75}),
  trim:new THREE.MeshStandardMaterial({color:0xe8ded2,roughness:.7,metalness:0}),
  darkMetal:new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:.45,metalness:.85}),
  ac:new THREE.MeshStandardMaterial({color:0x9aa0a8,roughness:.55,metalness:.7}),
  glass:new THREE.MeshPhysicalMaterial({color:0x9fd8e8,roughness:.08,metalness:0,transparent:true,opacity:.38}),
  glassLit:new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:1.15,roughness:.25}),
  glassDark:new THREE.MeshStandardMaterial({color:0x1a2733,roughness:.12,metalness:.4}),
  wet:pbrMat('asphalt',asphalt,12,3,{roughness:.32,metalness:.1,envMapIntensity:1.4}),
  concrete:pbrMat('concrete',roughT,12,1,{roughness:.88}),
  pink:new THREE.MeshStandardMaterial({color:0xff5fa2,emissive:0xff2e88,emissiveIntensity:2.6,roughness:.3}),
  teal:new THREE.MeshStandardMaterial({color:0x19e6d2,emissive:0x00c9b7,emissiveIntensity:2.2,roughness:.3}),
  gold:new THREE.MeshStandardMaterial({color:0xffc94d,emissive:0xff9d1c,emissiveIntensity:1.9,roughness:.3}),
 };
 function box(w,h,d,mat,x,y,z,parent=root){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);meshes++;return m}
 function signTex(main,sub,fg,bg='#0b0b12'){const c=document.createElement('canvas');c.width=1024;c.height=160;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,160);g.textAlign='center';g.shadowColor=fg;g.shadowBlur=26;g.fillStyle=fg;g.font='900 84px system-ui';g.fillText(main,512,84);g.shadowBlur=12;g.font='700 44px system-ui';g.fillStyle='#e8f6ff';g.fillText(sub,512,138);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
 function bladeTex(word,fg){const c=document.createElement('canvas');c.width=128;c.height=640;const g=c.getContext('2d');g.fillStyle='#0b0b12';g.fillRect(0,0,128,640);g.textAlign='center';g.shadowColor=fg;g.shadowBlur=20;g.fillStyle=fg;g.font='900 92px system-ui';[...word].forEach((ch,i)=>g.fillText(ch,64,104+i*104));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
 // One facade-kit building. Front faces -z. w width, floors upper stories.
 function building(cx,w,floors,mat,shop,sub,neon,neonMat){
  const g=new THREE.Group(); g.position.set(cx,0,49); root.add(g);
  const depth=9, shopH=3.6, story=3.2, H=shopH+floors*story;
  box(w,H,depth,mat,0,H/2,0,g);                                   // mass (dressed below, never bare)
  box(w+.5,.45,depth+.5,M.trim,0,H+.22,0,g);                      // cornice
  box(w+.2,.7,depth+.2,mat,0,H+.75,0,g);                          // parapet
  // ground storefront: recessed glass, mullions, door, interior glow+shelves
  box(w-1.2,shopH-.9,.18,M.glassLit,0,(shopH-.9)/2+.25,-depth/2-.02,g);
  for(let i=0;i<=6;i++) box(.09,shopH-.9,.1,M.darkMetal,-(w-1.2)/2+i*(w-1.2)/6,(shopH-.9)/2+.25,-depth/2-.14,g);
  box(w-1.2,.12,.12,M.darkMetal,0,shopH-.72,-depth/2-.14,g);
  box(1.05,2.1,.14,M.glass,-w/2+1.5,1.05,-depth/2-.16,g);        // door 2.1m contract
  box(.5,.06,.06,M.gold,-w/2+1.95,1.05,-depth/2-.26,g);          // handle
  for(let s=0;s<3;s++){box(w-3,.08,.5,M.wood,.6,.7+s*.75,-depth/2+.55,g);
    for(let p=0;p<7;p++) box(.42,.5,.4,[M.pink,M.teal,M.gold][(p+s)%3],-w/2+2.4+p*((w-4.4)/6),1.0+s*.75,-depth/2+.55,g)} // plushies on shelves
  box(2.2,.95,.7,M.wood,w/2-1.9,.48,-depth/2+.8,g);         // counter
  // awning + sign band + blade sign
  const awnMat=M.canvas.clone(); awnMat.color=new THREE.Color(neon); awnMat.emissive=new THREE.Color(neon); awnMat.emissiveIntensity=.18; const awn=box(w-1,.08,1.5,awnMat,0,shopH-.35,-depth/2-.8,g); awn.rotation.x=.32;
  const band=new THREE.Mesh(new THREE.PlaneGeometry(w-.6,1.0),new THREE.MeshBasicMaterial({map:signTex(shop,sub,neon)}));
  band.position.set(0,shopH+.55,-depth/2-.28); band.rotation.y=Math.PI; g.add(band); signs++;
  box(w-.4,1.15,.16,M.darkMetal,0,shopH+.55,-depth/2-.16,g);
  const blade=new THREE.Mesh(new THREE.PlaneGeometry(.85,4.4),new THREE.MeshBasicMaterial({map:bladeTex(shop.split(' ')[0].slice(0,5).toUpperCase(),neon),side:THREE.DoubleSide}));
  blade.position.set(-w/2-.55,shopH+2.4,-depth/2-.5); g.add(blade); signs++;
  box(.08,.08,1.0,M.darkMetal,-w/2-.55,shopH+4.4,-depth/2,g);
  // upper window grid: frame + sill + lit/dark glass + AC units
  const cols=Math.max(3,Math.round(w/2.2));
  for(let f=0;f<floors;f++)for(let cix=0;cix<cols;cix++){
   const x=-(w/2)+ (cix+.5)*(w/cols), y=shopH+1.05+f*story+ .75;
   box(1.14,1.74,.1,M.trim,x,y,-depth/2-.04,g);
   const lit=rand()<.48;
   box(.96,1.56,.08,lit?M.glassLit:M.glassDark,x,y,-depth/2-.1,g); windows++;
   box(1.3,.1,.3,M.trim,x,y-.92,-depth/2-.14,g);                  // sill
   if(rand()<.42){box(.78,.55,.5,M.ac,x+.1,y-1.25,-depth/2-.32,g); // AC unit
     for(let v=0;v<3;v++) box(.66,.05,.04,M.darkMetal,x+.1,y-1.38+v*.14,-depth/2-.59,g); acs++}
  }
  // roof clutter: HVAC, vent, antenna, water tower on tallest
  box(1.8,1.0,1.4,M.ac,-w/4,H+1.55,1.2,g); box(1.2,.8,1.0,M.ac,w/4,H+1.45,-.8,g);
  const vent=new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,1.1,10),M.darkMetal);vent.position.set(w/3,H+1.6,2);vent.castShadow=true;g.add(vent);meshes++;
  box(.06,3.4,.06,M.darkMetal,-w/3,H+2.8,-2,g); box(1.1,.05,.05,M.darkMetal,-w/3,H+4.1,-2,g);
  if(floors>=4){const wt=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.3,2.2,12),M.brick);wt.position.set(0,H+3.1,1.6);wt.castShadow=true;g.add(wt);meshes++;
    const cone=new THREE.Mesh(new THREE.ConeGeometry(1.45,1.0,12),M.darkMetal);cone.position.set(0,H+4.7,1.6);g.add(cone);meshes++;
    for(const[lx,lz]of[[-.9,.7],[.9,.7],[-.9,2.5],[.9,2.5]]) box(.12,2.0,.12,M.darkMetal,lx,H+1.0,lz,g)}
  if(Array.isArray(window.__colliders)) window.__colliders.push({x:cx,z:49,w:w,d:depth,kind:'hero-block-'+shop});
  return g;
 }
 building(7.2,11,3,M.stucco,'SOUL & STEEL','GUNS · AMMO · 222','#ff2e9a',M.pink);
 building(14.6,7.4,5,M.brick,'PINK CLOUD','HOTEL · SOULS STAY FREE','#00e5ff',M.teal);
 building(21.4,6.2,2,M.stucco,'MARKET ROW','PLUSHIES · WHOLESALE','#ffc94d',M.gold);
 // alley between brick + stucco: graffiti wall, dumpster, crates, fire escape
 const graf=tex(g=>{g.fillStyle='#3a3f4a';g.fillRect(0,0,256,256);const cols=['#ff2e9a','#00e5ff','#ffc94d','#7C4DFF'];for(let i=0;i<14;i++){g.fillStyle=cols[i%4];g.globalAlpha=.75;g.beginPath();g.arc(rand()*256,60+rand()*170,14+rand()*38,0,7);g.fill()}g.globalAlpha=1;g.fillStyle='#fff';g.font='900 54px system-ui';g.fillText('222',70,140)});
 const gw=new THREE.Mesh(new THREE.PlaneGeometry(7,3.4),new THREE.MeshStandardMaterial({map:graf,roughness:.9}));
 gw.position.set(18.35,1.7,46.2); gw.rotation.y=-Math.PI/2; root.add(gw); meshes++;
 box(2.0,1.15,1.1,new THREE.MeshStandardMaterial({color:0x1f6f4a,roughness:.6,metalness:.5}),17.6,.58,43.6);
 box(2.05,.1,1.15,M.darkMetal,17.6,1.2,43.6);
 for(let i=0;i<5;i++) box(.62,.62,.62,M.brick,16.9+(i%2)*.7,.31+Math.floor(i/2)*.64,42.4);
 for(let f=0;f<3;f++){const y=4.6+f*3.2; box(3.4,.08,1.0,M.darkMetal,14.6,y,44.0);
   for(let r=0;r<7;r++) box(.05,.95,.05,M.darkMetal,13.0+r*.53,y+.5,43.55);
   box(3.4,.06,.06,M.darkMetal,14.6,y+.98,43.55);
   const stair=box(3.2,.07,.8,M.darkMetal,14.6,y+1.55,44.0); stair.rotation.z=.62}
 // wet street + sidewalk/curb/lane/puddles/neon streaks (reference: wet neon)
 const street=new THREE.Mesh(new THREE.PlaneGeometry(34,7),M.wet);
 street.rotation.x=-Math.PI/2; street.position.set(14.3,.02,40.2); street.receiveShadow=true; root.add(street); meshes++;
 box(34,.16,2.2,M.concrete,14.3,.08,44.6);                        // sidewalk 2.2 contract
 box(34,.2,.28,M.trim,14.3,.1,43.45);                             // curb
 for(let i=0;i<9;i++) box(1.8,.02,.16,new THREE.MeshStandardMaterial({color:0xf5e9a8,roughness:.4,emissive:0x554411,emissiveIntensity:.4}),0.5+i*3.6,.045,40.2);
 const streakCols=[0xff2e9a,0x00e5ff,0xffc94d];
 for(let i=0;i<26;i++){const s=new THREE.Mesh(new THREE.PlaneGeometry(.32+rand()*.5,2.2+rand()*3.4),
   new THREE.MeshBasicMaterial({color:streakCols[i%3],transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false}));
   s.rotation.x=-Math.PI/2; s.position.set(1+rand()*27,.05,38.2+rand()*4.6); root.add(s); meshes++}
 for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(.7+rand()*1.1,18),
   new THREE.MeshStandardMaterial({color:0x0e1622,roughness:.05,metalness:.3,transparent:true,opacity:.82}));
   p.rotation.x=-Math.PI/2; p.position.set(2+rand()*25,.04,38.6+rand()*4); root.add(p); meshes++}
 // lamps + wires + palms (Vice reference)
 for(const lx of[3,14.3,25.6]){box(.14,4.6,.14,M.darkMetal,lx,2.3,43.7);
   const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),M.gold);bulb.position.set(lx,4.75,43.7);root.add(bulb);meshes++;
   const halo=new THREE.Mesh(new THREE.SphereGeometry(.85,12,10),new THREE.MeshBasicMaterial({color:0xffc94d,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false}));
   halo.position.copy(bulb.position); root.add(halo); meshes++}
 const wireMat=new THREE.LineBasicMaterial({color:0x11131a});
 for(const[wy,wz]of[[6.4,44.2],[7.1,44.5]]){const pts=[];for(let i=0;i<=24;i++){const x=i/24*34;pts.push(new THREE.Vector3(x,wy-Math.sin(i/24*Math.PI)*.7,wz))}
   root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),wireMat))}
 for(const px of[5.2,23.4]){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,4.6,8),M.brick);
   trunk.position.set(px,2.3,44.9); trunk.rotation.z=px<14?.09:-.09; trunk.castShadow=true; root.add(trunk); meshes++;
   for(let f=0;f<8;f++){const fr=box(2.3,.05,.42,new THREE.MeshStandardMaterial({color:0x1e7a4c,roughness:.85}),px,4.85,44.9);
     fr.rotation.y=f/8*Math.PI*2; fr.rotation.z=.5; fr.position.x=px+Math.cos(f/8*Math.PI*2)*1.0; fr.position.z=44.9-Math.sin(f/8*Math.PI*2)*1.0}}
 // neon flicker (one pooled tick, no rAF)
 let t=0; const flick=[M.pink,M.teal];
 if(window.__registerTick) window.__registerTick('hero-block',dt=>{t+=dt;M.pink.emissiveIntensity=2.6+(Math.sin(t*23)>.96?-1.4:0);M.teal.emissiveIntensity=2.2+Math.sin(t*2.1)*.25});
 addEventListener('keydown',e=>{if(e.code==='F7'){root.visible=!root.visible;if(window.__pinkNotify)window.__pinkNotify('🏙️ Hero block '+(root.visible?'ON':'OFF'),'hero','Betty')}});
 const api={root,audit:()=>({meshes,windows,acs,signs,buildings:3,at:'Market Row gap x=14 z=49, front -z',keys:'F7 toggle',contract:'door2.1 story3.2 shop3.6 sidewalk2.2 lane3.5',pbr:'ambientCG CC0 brick/stucco/asphalt/concrete/canvas/wood',pbrLoaded})};
 window.__heroBlock=api; return api;
}
