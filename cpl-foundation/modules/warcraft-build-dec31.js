// warcraft-build-dec31.js — Betty Dec 31: Warcraft building/resources slice.
// Pope: "rival should be able to build faction. What happened to Warcraft
// building and resources?" Audit: empire-core = phone numbers (recruit/turf),
// property/crew/rival foundations = data. Missing in-world: workers harvest,
// town hall, barracks, placement, supply, tech ages, rival builder. This:
// plot placement in front of player, soul workers harvest plushie nodes ->
// town hall, recruit queue, supply cap, Ages I-III, Receipts rival AI base
// at war block building/recruiting on its own clock + texts you. Costs cash
// via ONE wallet (__cplWallet) + plushies resource. Phone app "Build".
// Additive; zoom untouched; no rAF (engine tick); persisted cpl-warcraft-v1.
const BUILDINGS={
 townhall:{name:'Soul Home (Town Hall)',icon:'🏛️',cash:0,plush:0,time:8,supply:10,color:0xff3df0,h:7,w:9,desc:'Trains soul workers. Plushies delivered here.'},
 house:{name:'Soul House',icon:'🏠',cash:120,plush:5,time:6,supply:6,color:0xff9fd0,h:4,w:5,desc:'+6 supply.'},
 barracks:{name:'Soul & Steel Barracks',icon:'⚔️',cash:250,plush:10,time:10,supply:0,color:0x2ee6c8,h:5,w:7,desc:'Recruit Runner/Soldier/Capo.'},
 workshop:{name:'Plushie Workshop',icon:'🧸',cash:300,plush:15,time:12,supply:0,color:0xffd23f,h:5,w:7,desc:'Workers harvest 2x. Unlocks Age II with Barracks.'},
 tower:{name:'222 Tower',icon:'🗼',cash:200,plush:8,time:9,supply:0,color:0xaa77ff,h:11,w:4,age:2,desc:'Age II. Watches the block.'}};
const UNITS={
 worker:{name:'Soul Worker',icon:'👻',cash:40,plush:0,time:4,supply:1,from:'townhall',desc:'Harvests plushies.'},
 runner:{name:'Runner',icon:'🏃',cash:80,plush:2,time:5,supply:1,from:'barracks',desc:'Fast crew.'},
 soldier:{name:'Soldier',icon:'🔫',cash:180,plush:5,time:8,supply:2,from:'barracks',age:2,desc:'Age II muscle.'},
 capo:{name:'Capo',icon:'👑',cash:450,plush:12,time:14,supply:3,from:'barracks',age:3,desc:'Age III boss.'}};
const AGES=[null,{name:'Age I — First Money'},{name:'Age II — The Next Block',cash:400,plush:20,req:['barracks','workshop']},
 {name:'Age III — Pink Cloud Empire',cash:900,plush:50,req:['tower']}];
export function installWarcraftBuild(opts={}){
 if(typeof document==='undefined'||window.__warcraft) return window.__warcraft;
 const THREE=opts.THREE||window.THREE, scene=opts.scene||window.__scene, player=opts.player;
 if(!THREE||!scene) return null;
 let S={plush:20,age:1,buildings:[],workers:2,units:{runner:0,soldier:0,capo:0},queue:[],rival:{buildings:1,units:2,plush:20,age:1}};
 try{const s=JSON.parse(localStorage.getItem('cpl-warcraft-v1')||'null');if(s)S=Object.assign(S,s);}catch(e){}
 const save=()=>{try{localStorage.setItem('cpl-warcraft-v1',JSON.stringify(S));}catch(e){}};
 const wallet=()=>window.__cplWallet||null;
 const cash=()=>{const w=wallet();return w?w.get():0;};
 const notify=(t)=>{if(window.__pinkNotify)window.__pinkNotify(t,'build','Build');};
 const supplyCap=()=>S.buildings.filter(b=>b.done).reduce((a,b)=>a+(BUILDINGS[b.type].supply||0),0);
 const supplyUsed=()=>S.workers+Object.entries(S.units).reduce((a,[k,v])=>a+v*UNITS[k].supply,0);
 const group=new THREE.Group();group.name='warcraft-build';scene.add(group);
 const mat=(c,e=.35)=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,emissive:c,emissiveIntensity:e});
 function sign(text,color){const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d');
  g.fillStyle='rgba(10,4,18,.85)';g.fillRect(0,0,512,96);g.font='900 44px system-ui';g.textAlign='center';
  g.fillStyle=color;g.fillText(text,256,62);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));
  sp.scale.set(9,1.7,1);return sp;}
 function buildingMesh(b){const d=BUILDINGS[b.type],g=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(d.w,d.h,d.w),mat(b.rival?0x333a44:d.color,.18));
  base.position.y=d.h/2;base.castShadow=base.receiveShadow=true;g.add(base);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(d.w*.78,d.h*.55,4),mat(b.rival?0x111111:d.color,.5));
  roof.position.y=d.h+d.h*.27;roof.rotation.y=Math.PI/4;roof.castShadow=true;g.add(roof);
  const banner=new THREE.Mesh(new THREE.PlaneGeometry(1.4,3),new THREE.MeshBasicMaterial({color:b.rival?0xcccccc:0xff3df0,side:THREE.DoubleSide}));
  banner.position.set(d.w/2+.1,d.h-1.6,0);g.add(banner);
  const s=sign((b.rival?'RECEIPTS · ':'')+d.name.split('(')[0].trim(),b.rival?'#ddd':'#ffb3e6');
  s.position.y=d.h+d.h*.55+1.4;g.add(s);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(d.w*.75,.12,8,40),new THREE.MeshBasicMaterial({color:b.rival?0x888888:0xff3df0}));
  ring.rotation.x=Math.PI/2;ring.position.y=.25;g.add(ring);
  g.position.set(b.x,0,b.z);if(!b.done)g.scale.y=.15;group.add(g);b.mesh=g;return g;}
 // plushie resource nodes (pink trees/crates) around Pink/Market
 const nodes=[];const nodeSpots=[[-16,20],[16,22],[-20,44],[20,46],[-14,-8],[18,-14],[0,64],[-26,32]];
 nodeSpots.forEach(([x,z],i)=>{const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,3,7),mat(0x5a2a3a,.1));trunk.position.y=1.5;g.add(trunk);
  const puff=new THREE.Mesh(new THREE.SphereGeometry(2.1,12,10),mat(0xff7ac2,.55));puff.position.y=4.4;puff.castShadow=true;g.add(puff);
  const s=sign('🧸 PLUSHIES','#ffb3e6');s.scale.set(5,.95,1);s.position.y=7.4;g.add(s);
  g.position.set(x,0,z);group.add(g);nodes.push({x,z,amount:999,mesh:g,puff});});
 // soul workers: wisp bodies harvest node -> townhall
 const workers=[];
 function workerMesh(rival){const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),mat(rival?0xbbbbbb:0xffb3e6,.9));body.position.y=1.3;g.add(body);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.45,1.1,10),mat(rival?0x888888:0xff3df0,.7));tail.position.y=.55;tail.rotation.x=Math.PI;g.add(tail);
  const carry=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),mat(0xff7ac2,.8));carry.position.set(0,2.15,0);carry.visible=false;g.add(carry);
  group.add(g);return{g,carry};}
 function spawnWorkers(){while(workers.length<S.workers){const m=workerMesh(false);
   workers.push({mesh:m.g,carry:m.carry,x:0,z:14,state:'toNode',node:nodes[workers.length%nodes.length],t:Math.random()});}}
 function townhall(){return S.buildings.find(b=>b.type==='townhall'&&b.done)||S.buildings[0]||{x:0,z:14};}
 function place(type){
  const p=player?player.position:{x:0,z:6};const ry=player?player.rotation.y:0;
  return placeAt(type,p.x-Math.sin(ry)*11,p.z-Math.cos(ry)*11);}
 function placeAt(type,px,pz){
  const d=BUILDINGS[type];if(!d)return{ok:false,why:'unknown'};
  if(d.age&&S.age<d.age)return{ok:false,why:'needs Age '+d.age};
  if(type==='townhall'&&S.buildings.some(b=>b.type==='townhall'))return{ok:false,why:'already have Soul Home'};
  if(cash()<d.cash)return{ok:false,why:'need $'+d.cash+' cash (have $'+cash()+')'};
  if(S.plush<d.plush)return{ok:false,why:'need '+d.plush+' 🧸 (have '+S.plush+')'};
  const x=Math.round(px/2)*2,z=Math.round(pz/2)*2;
  if(S.buildings.some(b=>Math.hypot(b.x-x,b.z-z)<11))return{ok:false,why:'too close to another building — pick another plot'};
  const w=wallet();if(w&&d.cash)w.spend? w.spend(d.cash):w.add(-d.cash);
  S.plush-=d.plush;
  const b={type,x,z,done:false,progress:0};S.buildings.push(b);buildingMesh(b);save();
  notify('🏗️ Building '+d.name+' at ('+x+','+z+') — '+d.time+'s');refresh();return{ok:true,b};}
 function train(unit){const u=UNITS[unit];if(!u)return{ok:false};
  if(u.age&&S.age<u.age)return{ok:false,why:'needs Age '+u.age};
  if(!S.buildings.some(b=>b.type===u.from&&b.done))return{ok:false,why:'build '+BUILDINGS[u.from].name+' first'};
  if(supplyUsed()+u.supply>supplyCap())return{ok:false,why:'supply full — build Soul Houses'};
  if(cash()<u.cash||S.plush<u.plush)return{ok:false,why:'need $'+u.cash+' + '+u.plush+'🧸'};
  const w=wallet();if(w&&u.cash)w.spend?w.spend(u.cash):w.add(-u.cash);S.plush-=u.plush;
  S.queue.push({unit,t:u.time});save();notify(u.icon+' Training '+u.name+' ('+u.time+'s)');refresh();return{ok:true};}
 function advanceAge(){const n=AGES[S.age+1];if(!n)return{ok:false,why:'max age'};
  if(!n.req.every(r=>S.buildings.some(b=>b.type===r&&b.done)))return{ok:false,why:'needs '+n.req.join(' + ')};
  if(cash()<n.cash||S.plush<n.plush)return{ok:false,why:'need $'+n.cash+' + '+n.plush+'🧸'};
  const w=wallet();if(w)w.spend?w.spend(n.cash):w.add(-n.cash);S.plush-=n.plush;S.age++;save();
  notify('👑 '+n.name+'! New units/buildings unlocked.');refresh();return{ok:true};}
 // rival Receipts base at war block (0,-60): builds on its own clock
 const rivalMeshes=[];
 function rivalBuild(){const cost=5+S.rival.buildings*2;if((S.rival.plush||0)<cost)return false;S.rival.plush-=cost;const types=['house','barracks','workshop','tower'];
  const type=S.rival.buildings===1?'townhall':types[Math.min(types.length-1,S.rival.buildings-2)]||'house';
  const i=S.rival.buildings,b={type,x:-14+(i%4)*10,z:-60-Math.floor(i/4)*11,done:true,rival:true};
  buildingMesh(b);rivalMeshes.push(b);S.rival.buildings++;
  if(S.rival.buildings===3)S.rival.age=2; if(S.rival.buildings>=6)S.rival.age=3;
  notify('🧾 Receipts built '+BUILDINGS[type].name+' at the war block — paid '+cost+'🧸 from rival deliveries. Rival strength '+rivalStrength()+'.');save();return true;}
 function rivalStrength(){return S.rival.buildings*10+S.rival.units*5+S.rival.age*15;}
 let rivalTimer=45;
 // restore
 if(!S.buildings.length){const b={type:'townhall',x:0,z:14,done:true};S.buildings.push(b);}
 S.buildings.forEach(b=>buildingMesh(b));
 if(S.rival.buildings<=1){S.rival.buildings=0;rivalBuild();}else{const keep=S.rival.buildings;S.rival.buildings=0;
  for(let i=0;i<keep;i++){const types=['townhall','house','barracks','workshop','tower','house'];
   const b={type:types[Math.min(i,5)],x:-14+(i%4)*10,z:-60-Math.floor(i/4)*11,done:true,rival:true};buildingMesh(b);rivalMeshes.push(b);}
  S.rival.buildings=keep;}
 spawnWorkers();save();
 // resource chip (RTS bar, tiny, top-left)
 const chip=document.createElement('div');chip.id='wc-chip';
 chip.style.cssText='position:fixed;left:10px;top:10px;z-index:60;background:rgba(16,4,24,.82);border:1.5px solid #ff3df0;'+
  'border-radius:999px;color:#fff;font:900 14px system-ui;padding:7px 13px;pointer-events:none';
 document.body.appendChild(chip);
 function refresh(){chip.textContent='🧸 '+S.plush+'  👻 '+S.workers+'  ⚔️ '+(S.units.runner+S.units.soldier+S.units.capo)+
  '  🏠 '+supplyUsed()+'/'+supplyCap()+'  👑 Age '+S.age+'  🧾 Rival '+rivalStrength();
  const el=document.getElementById('wc-page');if(el)renderPage(el);}
 // phone app page
 function btn(label,sub,fn,dis){return '<button '+(dis?'disabled':'')+' onclick="window.__warcraft._ui(\''+fn+'\')" style="display:block;width:100%;'+
  'text-align:left;margin:8px 0;padding:14px;border-radius:16px;border:2px solid #fff;color:#fff;min-height:56px;'+
  'background:'+(dis?'#444':'linear-gradient(145deg,#ff3df0,#7f1d5d)')+';font:900 17px system-ui">'+label+
  '<div style="font:700 14px system-ui;opacity:.92">'+sub+'</div></button>';}
 function renderPage(el){const n=AGES[S.age+1];
  el.innerHTML='<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">'+
  '<h2 style="margin:4px 0;font:900 26px system-ui">🏗️ Build — '+AGES[S.age].name+'</h2>'+
  '<p>🧸 Plushies <b>'+S.plush+'</b> · 💵 $'+cash()+' · Supply '+supplyUsed()+'/'+supplyCap()+
  ' · Workers '+S.workers+' · Crew '+(S.units.runner+S.units.soldier+S.units.capo)+
  (S.queue.length?' · ⏳ '+S.queue.map(q=>UNITS[q.unit].name+' '+Math.ceil(q.t)+'s').join(', '):'')+'</p>'+
  '<p>🧾 <b>Receipts rival:</b> '+S.rival.buildings+' buildings · '+S.rival.units+' units · Age '+S.rival.age+
  ' · strength '+rivalStrength()+' (war block 0,-60 — they build whether you watch or not)</p>'+
  '<h3>Place building (in front of you — stand on the plot first)</h3>'+
  Object.entries(BUILDINGS).map(([k,d])=>btn(d.icon+' '+d.name+' — $'+d.cash+' + '+d.plush+'🧸',
    d.desc+(d.age?' · Age '+d.age:''),'place:'+k,(d.age&&S.age<d.age)||cash()<d.cash||S.plush<d.plush)).join('')+
  '<h3>Train / recruit</h3>'+
  Object.entries(UNITS).map(([k,u])=>btn(u.icon+' '+u.name+' — $'+u.cash+' + '+u.plush+'🧸 · supply '+u.supply,
    u.desc+' · from '+BUILDINGS[u.from].name,'train:'+k,(u.age&&S.age<u.age)||cash()<u.cash||S.plush<u.plush)).join('')+
  (n?btn('👑 Advance to '+n.name+' — $'+n.cash+' + '+n.plush+'🧸','Needs '+n.req.join(' + '),'age',cash()<n.cash||S.plush<n.plush):'<p>👑 Max age.</p>')+
  btn('📞 Call co-op crew','Texts your crew / multiplayer room to pull up','call',false)+
  btn('🧾 Taunt the Receipts','Rival hears it. They build faster angry.','taunt',false)+
  '</div>';}
 const api={place,placeAt,buildings:BUILDINGS,units:UNITS,cash,train,advanceAge,
  addPlush:(n=2,rival=false)=>{n=Math.max(0,Math.round(n));if(rival){S.rival.plush=(S.rival.plush||0)+n;}else{S.plush+=n;}save();refresh();return rival?S.rival.plush:S.plush;},
  spendPlush:(n=0)=>{if(S.plush<n)return false;S.plush-=n;save();refresh();return true;},
  harvestRate:()=>S.buildings.some(b=>b.type==='workshop'&&b.done)?2:1,state:()=>JSON.parse(JSON.stringify(S)),supply:()=>[supplyUsed(),supplyCap()],
  rivalStrength,_ui:(a)=>{let r;if(a.startsWith('place:'))r=place(a.slice(6));
   else if(a.startsWith('train:'))r=train(a.slice(6));else if(a==='age')r=advanceAge();
   else if(a==='call'){notify('📞 Crew called — pull up to Pink Cloud. Build together, fight together.');
    if(window.__multiplayer&&window.__multiplayer.sendChat)window.__multiplayer.sendChat('📞 Pull up — building at Pink Cloud, need crew hands.');r={ok:true};}
   else if(a==='taunt'){notify('🧾 You taunted the Receipts. Their next building comes sooner.');
    rivalTimer=Math.min(rivalTimer,18);r={ok:true};}
   if(r&&!r.ok&&r.why)notify('⚠️ '+r.why);refresh();}};
 window.__warcraft=api;
 const register=()=>{if(window.__pinkPhone&&window.__pinkPhone.registerApp){
   window.__pinkPhone.registerApp({id:'build',name:'Build',icon:'🏗️',render:(el)=>{el.id='wc-page';renderPage(el);}});return true;}return false;};
 if(!register()){const iv=setInterval(()=>{if(register())clearInterval(iv);},800);setTimeout(()=>clearInterval(iv),30000);}
 let acc=0;
 function tick(dt){if(!dt||dt>0.5)dt=0.016;acc+=dt;
  // construction
  S.buildings.forEach(b=>{if(!b.done){b.progress+=dt/BUILDINGS[b.type].time;
    if(b.mesh)b.mesh.scale.y=Math.min(1,.15+.85*b.progress);
    if(b.progress>=1){b.done=true;if(b.mesh)b.mesh.scale.y=1;notify('✅ '+BUILDINGS[b.type].name+' built!');save();refresh();}}});
  // recruit queue
  if(S.queue.length){S.queue[0].t-=dt;if(S.queue[0].t<=0){const u=S.queue.shift().unit;
    if(u==='worker'){S.workers++;spawnWorkers();}else S.units[u]++;
    notify(UNITS[u].icon+' '+UNITS[u].name+' ready!');save();refresh();}}
  // workers harvest loop
  const th=townhall(),rate=S.buildings.some(b=>b.type==='workshop'&&b.done)?2:1;
  workers.forEach(w=>{const target=w.state==='toNode'?w.node:th;
   const dx=target.x-w.x,dz=target.z-w.z,dist=Math.hypot(dx,dz);
   if(dist<2.2){if(w.state==='toNode'){w.state='gather';w.t=2.5/rate;}
     else{w.state='toNode';w.carry.visible=false;S.plush+=2*rate;save();refresh();
       w.node=nodes[Math.floor(Math.random()*nodes.length)];}}
   else if(w.state==='gather'){w.t-=dt;if(w.t<=0){w.state='return';w.carry.visible=true;}}
   else{const sp=7*dt;w.x+=dx/dist*sp;w.z+=dz/dist*sp;}
   w.mesh.position.set(w.x,Math.sin(performance.now()/300+w.x)*.18,w.z);
   w.mesh.rotation.y=Math.atan2(dx,dz);});
  nodes.forEach((n,i)=>{const s=1+Math.sin(performance.now()/700+i)*.06;n.puff.scale.set(s,s,s);});
  // rival clock
  rivalTimer-=dt;if(rivalTimer<=0){rivalTimer=75;
   if(S.rival.buildings<8){if(!rivalBuild())notify('🧾 Receipts are short on plushies — their workers must deliver before they build.');}else{S.rival.units+=2;notify('🧾 Receipts recruited 2 more. Strength '+rivalStrength()+'.');save();}
   refresh();}
  if(acc>2){acc=0;refresh();}}
 if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('warcraft-build',tick);
 else setInterval(()=>tick(0.1),100);
 refresh();
 notify('🏗️ Build is open on your phone — soul workers are harvesting plushies. Receipts are building at the war block.');
 return api;
}
