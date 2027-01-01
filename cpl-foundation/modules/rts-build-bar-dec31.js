// rts-build-bar-dec31.js — Pope Dec 31: "there's no RTS build... being able
// to build barracks and shit on the map. What happened to all that stuff?"
// Truth: warcraft-build-dec31 was live but its menu was buried in the phone
// Build app and ui-subtraction killed its resource chip — invisible.
// Fix: big on-screen BUILD button + B key, building palette with costs,
// placement ghost that follows the mouse, click the map to place, soul
// workers visibly hammer construction sites. Integrates __warcraft
// (placeAt/state/buildings/cash). Zoom untouched, engine tick, no rAF.
const FALLBACK={
 townhall:{name:'Soul Home (Town Hall)',icon:'🏛️',cash:0,plush:0,time:8,w:9,h:7,desc:'Trains workers'},
 house:{name:'Soul House',icon:'🏠',cash:120,plush:5,time:6,w:5,h:4,desc:'+6 supply'},
 barracks:{name:'Soul & Steel Barracks',icon:'⚔️',cash:250,plush:10,time:10,w:7,h:5,desc:'Recruit crew'},
 workshop:{name:'Plushie Workshop',icon:'🧸',cash:300,plush:15,time:12,w:7,h:5,desc:'Harvest 2x'},
 tower:{name:'222 Tower',icon:'🗼',cash:200,plush:8,time:9,w:4,h:11,age:2,desc:'Age II tower'}};
export function installRtsBuildBar(opts={}){
 if(typeof document==='undefined'||window.__rtsBuildBar)return window.__rtsBuildBar;
 const THREE=opts.THREE||window.THREE,scene=opts.scene||window.__scene,
       camera=opts.camera||window.__camera,player=opts.player;
 const wc=()=>window.__warcraft||null;
 const specs=()=>{const w=wc();return (w&&w.buildings)||FALLBACK;};
 const notify=t=>{if(window.__pinkNotify)window.__pinkNotify(t,'build','Build');};
 let open=false,ghostType=null,ghost=null,ghostPos=null,ghostValid=false,ghostWhy='';
 const css=document.createElement('style');css.textContent=
  'body.pink-prestart #rts-build-btn,body.pink-prestart #rts-build-bar{display:none!important}'+
  '#rts-build-btn{position:fixed;right:16px;bottom:196px;z-index:72;width:84px;height:84px;border-radius:22px;'+
  'border:3px solid #fff;background:linear-gradient(145deg,#ff3df0,#7f1d5d);color:#fff;cursor:pointer;'+
  'font:900 17px/1.15 system-ui;box-shadow:0 8px 28px rgba(255,61,240,.55)}'+
  '#rts-build-btn small{display:block;font:800 12px system-ui;opacity:.92}'+
  '#rts-build-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:72;display:none;'+
  'max-width:min(96vw,860px);background:rgba(14,3,22,.92);border:2px solid #ff3df0;border-radius:20px;'+
  'padding:10px 12px;color:#fff;font:800 15px system-ui;box-shadow:0 10px 36px rgba(0,0,0,.6)}'+
  '#rts-build-bar .res{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin:2px 0 8px;font:900 16px system-ui}'+
  '#rts-build-bar .cards{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}'+
  '#rts-build-bar button.card{min-width:138px;min-height:76px;border-radius:16px;border:2px solid #fff;cursor:pointer;'+
  'background:linear-gradient(145deg,#3a0a33,#1c0524);color:#fff;font:900 15px/1.3 system-ui;padding:8px}'+
  '#rts-build-bar button.card.sel{background:linear-gradient(145deg,#ff3df0,#7f1d5d);outline:3px solid #ffd23f}'+
  '#rts-build-bar button.card:disabled{opacity:.42;cursor:not-allowed}'+
  '#rts-build-bar .hint{text-align:center;margin-top:8px;font:800 14px system-ui;color:#ffb3e6}';
 document.head.appendChild(css);
 const btn=document.createElement('button');btn.id='rts-build-btn';
 btn.innerHTML='🏗️<br>BUILD<small>press B</small>';btn.title='Build on the map (B)';
 document.body.appendChild(btn);
 const bar=document.createElement('div');bar.id='rts-build-bar';document.body.appendChild(bar);
 function reason(type){
  const w=wc();if(!w)return 'build system loading…';
  const d=specs()[type],s=w.state();
  if(d.age&&s.age<d.age)return 'needs Age '+d.age;
  if(type==='townhall'&&s.buildings.some(b=>b.type==='townhall'))return 'already built';
  if(w.cash()<d.cash)return 'need $'+d.cash;
  if(s.plush<d.plush)return 'need '+d.plush+'🧸';
  return '';}
 function render(){
  const w=wc(),s=w?w.state():{plush:0,age:1,workers:0,buildings:[]};
  const supply=w?w.supply():[0,0];
  bar.innerHTML='<div class="res"><span>🏗️ BUILD</span><span>💵 $'+(w?w.cash():0)+'</span>'+
   '<span>🧸 '+s.plush+' plushies</span><span>👻 '+s.workers+' workers</span>'+
   '<span>🏠 supply '+supply[0]+'/'+supply[1]+'</span><span>👑 Age '+s.age+'</span></div>'+
   '<div class="cards">'+Object.entries(specs()).map(([k,d])=>{
     const r=reason(k);
     return '<button class="card'+(ghostType===k?' sel':'')+'" data-build="'+k+'" '+(r?'disabled':'')+'>'+
      d.icon+' '+d.name.replace(' (Town Hall)','')+'<br>$'+d.cash+' + '+d.plush+'🧸 · '+d.time+'s'+
      '<br><small>'+(r||d.desc||'')+'</small></button>';}).join('')+'</div>'+
   '<div class="hint">'+(ghostType
     ?'👆 Click the map to place '+specs()[ghostType].name+(ghostPos?' at ('+ghostPos.x+','+ghostPos.z+') '+(ghostValid?'✅':'⚠️ '+ghostWhy):'')+' · Shift+click = place more · Esc/right-click cancel'
     :'Pick a building, then click the map where it goes · B closes')+'</div>';
  bar.querySelectorAll('[data-build]').forEach(el=>el.onclick=()=>select(el.dataset.build));
  btn.innerHTML='🏗️<br>BUILD<small>🧸 '+s.plush+' · B</small>';}
 function setOpen(v){open=v;bar.style.display=v?'block':'none';
  if(!v)cancelGhost();render();}
 btn.onclick=()=>setOpen(!open);
 // ---- placement ghost ----
 function makeGhost(type){
  cancelGhost();if(!THREE||!scene)return;
  const d=specs()[type];
  const g=new THREE.Group();
  const box=new THREE.Mesh(new THREE.BoxGeometry(d.w||6,d.h||5,d.w||6),
   new THREE.MeshBasicMaterial({color:0x2eff8a,transparent:true,opacity:.38,depthWrite:false}));
  box.position.y=(d.h||5)/2;g.add(box);
  const ring=new THREE.Mesh(new THREE.TorusGeometry((d.w||6)*.75,.14,8,40),
   new THREE.MeshBasicMaterial({color:0x2eff8a}));
  ring.rotation.x=Math.PI/2;ring.position.y=.3;g.add(ring);
  const p=player?player.position:{x:0,z:6};
  g.position.set(Math.round((p.x)/2)*2,0,Math.round((p.z-12)/2)*2);
  scene.add(g);ghost={g,box,ring};}
 function cancelGhost(){ghostType=null;ghostPos=null;
  if(ghost&&scene)scene.remove(ghost.g);ghost=null;}
 function select(type){
  const r=reason(type);if(r){notify('⚠️ '+specs()[type].name+': '+r);return{ok:false,why:r};}
  ghostType=type;makeGhost(type);render();
  notify('🏗️ Placing '+specs()[type].name+' — click the map where it goes. Esc cancels.');
  return{ok:true};}
 const ray=THREE?new THREE.Raycaster():null;
 function groundAt(ev){
  if(!ray||!camera)return null;
  const ndc=new THREE.Vector2((ev.clientX/innerWidth)*2-1,-(ev.clientY/innerHeight)*2+1);
  ray.setFromCamera(ndc,camera);
  const o=ray.ray.origin,d=ray.ray.direction;
  if(Math.abs(d.y)<1e-5)return null;
  const t=-o.y/d.y;if(t<0)return null;
  return{x:Math.round((o.x+d.x*t)/2)*2,z:Math.round((o.z+d.z*t)/2)*2};}
 function validate(type,x,z){
  const w=wc();if(!w)return{ok:false,why:'loading'};
  const r=reason(type);if(r)return{ok:false,why:r};
  if(w.state().buildings.some(b=>Math.hypot(b.x-x,b.z-z)<11))
   return{ok:false,why:'too close to another building'};
  return{ok:true};}
 function moveGhost(ev){
  if(!ghostType||!ghost)return;
  const p=groundAt(ev);if(!p)return;
  ghostPos=p;const v=validate(ghostType,p.x,p.z);
  ghostValid=v.ok;ghostWhy=v.why||'';
  ghost.g.position.set(p.x,0,p.z);
  const c=v.ok?0x2eff8a:0xff3355;
  ghost.box.material.color.setHex(c);ghost.ring.material.color.setHex(c);
  render();}
 addEventListener('pointermove',moveGhost,{passive:true});
 addEventListener('pointerdown',ev=>{
  if(!ghostType)return;
  if(ev.target.closest&&ev.target.closest('#rts-build-bar,#rts-build-btn'))return;
  if(ev.button===2){cancelGhost();render();return;}
  if(ev.button!==0&&ev.pointerType==='mouse')return;
  moveGhost(ev);
  if(!ghostPos)return;
  const w=wc();if(!w)return;
  const r=w.placeAt(ghostType,ghostPos.x,ghostPos.z);
  if(r.ok){notify('🏗️ '+specs()[ghostType].name+' foundation down at ('+ghostPos.x+','+ghostPos.z+') — workers constructing!');
   if(!ev.shiftKey)cancelGhost();}
  else notify('⚠️ '+r.why);
  render();},true);
 addEventListener('contextmenu',ev=>{if(ghostType)ev.preventDefault();});
 addEventListener('keydown',ev=>{
  if(ev.repeat)return;
  const tag=(ev.target&&ev.target.tagName)||'';
  if(tag==='INPUT'||tag==='TEXTAREA'||ev.target.isContentEditable)return;
  if(ev.code==='KeyB'){setOpen(!open);}
  else if(ev.code==='Escape'&&ghostType){cancelGhost();render();}
  else if(ev.code==='Escape'&&open){setOpen(false);}});
 // ---- workers visibly construct: hammer wisps + progress ring per site ----
 const sites=new Map();
 function siteMesh(b){
  const g=new THREE.Group();g.position.set(b.x,0,b.z);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(5.4,.16,8,44),
   new THREE.MeshBasicMaterial({color:0xffd23f}));
  ring.rotation.x=Math.PI/2;ring.position.y=.35;g.add(ring);
  const wisps=[];
  for(let i=0;i<2;i++){const wisp=new THREE.Group();
   const body=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),
    new THREE.MeshStandardMaterial({color:0xffb3e6,emissive:0xff3df0,emissiveIntensity:.9,roughness:.5}));
   body.position.y=1.3;wisp.add(body);
   const hammer=new THREE.Mesh(new THREE.BoxGeometry(.9,.28,.28),
    new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xffd23f,emissiveIntensity:.5}));
   hammer.position.set(.7,1.7,0);wisp.add(hammer);
   g.add(wisp);wisps.push({wisp,hammer,phase:i*Math.PI});}
  scene.add(g);return{g,ring,wisps};}
 let acc=0;
 function tick(dt){
  if(!dt||dt>0.5)dt=0.016;acc+=dt;
  if(THREE&&scene){const w=wc();
   const building=w?w.state().buildings.filter(b=>!b.done):[];
   const keys=new Set(building.map(b=>b.type+'@'+b.x+','+b.z));
   for(const[k,s]of sites)if(!keys.has(k)){scene.remove(s.g);sites.delete(k);}
   const now=performance.now()/1000;
   for(const b of building){const k=b.type+'@'+b.x+','+b.z;
    if(!sites.has(k))sites.set(k,siteMesh(b));
    const s=sites.get(k),prog=Math.min(1,b.progress||0);
    s.ring.scale.setScalar(.35+.65*prog);
    s.wisps.forEach(({wisp,hammer,phase})=>{
     const a=now*1.4+phase;
     wisp.position.set(Math.cos(a)*4.6,Math.abs(Math.sin(now*6+phase))*.5,Math.sin(a)*4.6);
     wisp.rotation.y=-a;
     hammer.rotation.z=Math.sin(now*9+phase)*.9;});}}
  if(acc>0.5){acc=0;if(open||ghostType)render();
   else{const w=wc();if(w)btn.innerHTML='🏗️<br>BUILD<small>🧸 '+w.state().plush+' · B</small>';}}}
 if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('rts-build-bar',tick);
 else setInterval(()=>tick(0.1),100);
 const api={toggle:()=>setOpen(!open),open:()=>setOpen(true),close:()=>setOpen(false),
  select,cancel:()=>{cancelGhost();render();},
  state:()=>({open,ghostType,ghostPos,ghostValid})};
 window.__rtsBuildBar=api;render();
 return api;
}
