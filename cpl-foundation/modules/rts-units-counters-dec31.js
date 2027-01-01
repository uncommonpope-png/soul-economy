// rts-units-counters-dec31.js — Betty Dec 31, Lane 3/6 Units+Counters+Heroes+Spells.
// Pope: dissect Warcraft I/II + StarCraft, playable original Pink Cloud slice.
// Audit: warcraft-build-dec31.js recruits Worker/Runner/Soldier/Capo as COUNTS
// only — no bodies, no damage types, no counters, no caster, Capo is a number.
// This adds the missing combat layer, original Soul names only:
//  classes melee/ranged/siege/soul(caster) x armor light/medium/heavy/structure
//  (StarCraft order: flat armor off first, then type multiplier, min 0.5;
//   soul damage ignores flat armor, like WC piercing / SC spell damage),
//  Soul Mender caster (Soul Mend heal + Pink Nova area blast, energy pool),
//  Plushie Lobber siege, Capo hero (aura + levels/XP), Receipts rival waves,
//  visible floater on every hit: icon + final dmg + multiplier, green=strong
//  counter, grey=weak counter. Syncs bodies to __warcraft recruit counts.
// Additive; zoom untouched; no rAF (engine tick); persisted cpl-counters-v1.
export const DAMAGE_MATRIX={ // [damageType][armorType] multiplier
 melee:{light:.9,medium:1.1,heavy:1.25,structure:.6},   // cracks heavy, weak vs buildings
 ranged:{light:1.5,medium:1,heavy:.5,structure:.4},    // shreds light, plinks heavy
 siege:{light:.5,medium:.75,heavy:1.25,structure:2},   // explosive analog: anti-heavy/structure
 soul:{light:1.1,medium:1.1,heavy:.9,structure:.5}};   // caster: ignores flat armor
export const CLASS_ICON={melee:'⚔️',ranged:'🎯',siege:'💣',soul:'✨'};
export const ARMOR_COLOR={light:'#ffd23f',medium:'#2ee6c8',heavy:'#aa77ff',structure:'#9aa3b2'};
export const ROSTER={
 worker:{name:'Soul Worker',icon:'👻',cls:'melee',armorType:'light',hp:40,armor:0,dmg:3,cd:1,range:1.6,speed:6,cash:40},
 runner:{name:'Runner',icon:'🏃',cls:'melee',armorType:'light',hp:60,armor:1,dmg:9,cd:.9,range:1.8,speed:7.5,cash:80},
 soldier:{name:'Soldier',icon:'🔫',cls:'ranged',armorType:'medium',hp:70,armor:2,dmg:11,cd:1.2,range:14,speed:6,cash:180},
 lobber:{name:'Plushie Lobber',icon:'🧸',cls:'siege',armorType:'medium',hp:90,armor:1,dmg:38,cd:4,range:22,speed:4,cash:300,splash:3.5},
 mender:{name:'Soul Mender',icon:'💗',cls:'soul',armorType:'light',hp:45,armor:0,dmg:6,cd:1.4,range:10,speed:5.5,cash:220,energy:100},
 capo:{name:'Capo',icon:'👑',cls:'melee',armorType:'heavy',hp:190,armor:4,dmg:16,cd:1,range:2,speed:6.5,cash:450,hero:true}};
export const SPELLS={
 mend:{name:'Soul Mend',icon:'💗',energy:30,cd:6,range:16,heal:40,desc:'Heal lowest ally +40 HP (heal analog).'},
 nova:{name:'Pink Nova',icon:'💥',energy:50,cd:10,range:18,radius:6,dmg:34,desc:'Area soul blast 34, ignores armor (area-spell analog).'}};
export const HERO_XP=[0,3,7,12,18]; // kills-equiv to reach Lv1..5
export function counterMult(cls,armorType){const r=DAMAGE_MATRIX[cls];return r&&r[armorType]!=null?r[armorType]:1;}
export function computeDamage(cls,base,armorType,armor=0,buff=1){
 const afterArmor=cls==='soul'?base:Math.max(0,base-armor); // SC order, soul=piercing
 return Math.max(.5,afterArmor*counterMult(cls,armorType)*buff);}
export function dpsOf(kind,targetKind){const a=ROSTER[kind],t=ROSTER[targetKind];
 return computeDamage(a.cls,a.dmg,t.armorType,t.armor)/a.cd;}
export function ttkOf(kind,targetKind){return ROSTER[targetKind].hp/dpsOf(kind,targetKind);}
export function heroLevel(xp){let l=1;for(let i=0;i<HERO_XP.length;i++)if(xp>=HERO_XP[i])l=i+1;return l;}
export function auraBuff(level){return{dmg:1.15+(level-1)*.03,speed:1.1,radius:12};}

export function installRtsUnitsCounters(opts={}){
 if(typeof document==='undefined')return{computeDamage,counterMult,dpsOf,ttkOf,heroLevel,ROSTER,SPELLS,DAMAGE_MATRIX};
 if(window.__rtsCounters)return window.__rtsCounters;
 const THREE=opts.THREE||window.THREE,scene=opts.scene||window.__scene,player=opts.player;
 if(!THREE||!scene)return null;
 let S={capoXp:0,kills:0,wave:0,trained:{mender:0,lobber:0},order:'hold'};
 try{const s=JSON.parse(localStorage.getItem('cpl-counters-v1')||'null');if(s)S=Object.assign(S,s);}catch(e){}
 const save=()=>{try{localStorage.setItem('cpl-counters-v1',JSON.stringify(S));}catch(e){}};
 const notify=t=>{if(window.__pinkNotify)window.__pinkNotify(t,'build','Counters');};
 const group=new THREE.Group();group.name='rts-units-counters';scene.add(group);
 const mat=(c,e=.4)=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,emissive:c,emissiveIntensity:e});
 function textSprite(text,color,scale=1){const cv=document.createElement('canvas');cv.width=256;cv.height=80;
  const g=cv.getContext('2d');g.font='900 40px system-ui';g.textAlign='center';
  g.lineWidth=8;g.strokeStyle='rgba(8,2,14,.9)';g.strokeText(text,128,52);g.fillStyle=color;g.fillText(text,128,52);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));
  sp.scale.set(3.4*scale,1.06*scale,1);return sp;}
 const units=[],floaters=[];let uid=0;
 const HOME={x:6,z:24},WAR={x:0,z:-46};
 function bodyMesh(kind,side){const d=ROSTER[kind],g=new THREE.Group();
  const main=side==='ally'?(kind==='capo'?0xffd23f:kind==='mender'?0xff7ac2:0xff3df0):0x4a4f5a;
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(kind==='capo'?.62:.45,kind==='capo'?1.1:.8,4,10),mat(main,.45));
  body.position.y=1.15;body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),mat(side==='ally'?0xffe3f4:0xcccccc,.5));
  head.position.y=2.15;g.add(head);
  if(kind==='soldier'||kind==='mender'){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.5,6),mat(0x2ee6c8,.8));
   rod.position.set(.55,1.5,0);rod.rotation.z=.5;g.add(rod);}
  if(kind==='lobber'){const tub=new THREE.Mesh(new THREE.CylinderGeometry(.8,.6,.9,10),mat(0xffd23f,.5));
   tub.position.set(0,.8,.7);tub.rotation.x=.7;g.add(tub);
   const plush=new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),mat(0xff7ac2,.8));plush.position.set(0,1.5,.9);g.add(plush);}
  if(kind==='capo'){const crown=new THREE.Mesh(new THREE.ConeGeometry(.42,.55,6),mat(0xffd23f,.95));
   crown.position.y=2.65;g.add(crown);
   const aura=new THREE.Mesh(new THREE.TorusGeometry(auraBuff(1).radius,.07,6,48),
    new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.35}));
   aura.rotation.x=Math.PI/2;aura.position.y=.15;aura.name='aura';g.add(aura);}
  // armor-type ring = the counter tell, readable from zoomed out
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.85,.09,8,28),
   new THREE.MeshBasicMaterial({color:new THREE.Color(ARMOR_COLOR[d.armorType])}));
  ring.rotation.x=Math.PI/2;ring.position.y=.12;g.add(ring);
  const tag=textSprite(d.icon+' '+(side==='ally'?d.name:'Receipts '+d.name),side==='ally'?'#ffb3e6':'#dddddd',1.15);
  tag.position.y=3.15;g.add(tag);
  const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.18),new THREE.MeshBasicMaterial({color:0x1a0a22,side:THREE.DoubleSide}));
  hpBg.position.y=2.72;g.add(hpBg);
  const hpBar=new THREE.Mesh(new THREE.PlaneGeometry(1.44,.12),new THREE.MeshBasicMaterial({color:side==='ally'?0x51ff8a:0xff5147,side:THREE.DoubleSide}));
  hpBar.position.set(0,2.72,.01);g.add(hpBar);
  group.add(g);return{g,hpBar};}
 function spawn(kind,side,x,z){const d=ROSTER[kind];const m=bodyMesh(kind,side);
  const u={id:++uid,kind,side,x,z,hp:d.hp,maxHp:d.hp,energy:d.energy||0,cd:Math.random()*.5,
   mendCd:0,novaCd:0,mesh:m.g,hpBar:m.hpBar,dead:false};
  if(kind==='capo'&&side==='ally'){const lv=heroLevel(S.capoXp);u.maxHp=d.hp+(lv-1)*25;u.hp=u.maxHp;}
  u.mesh.position.set(x,0,z);units.push(u);return u;}
 // starter squad at Pink (safe) so the slice is playable on load
 spawn('capo','ally',HOME.x,HOME.z);spawn('runner','ally',HOME.x-3,HOME.z+2);
 spawn('runner','ally',HOME.x+3,HOME.z+2);spawn('soldier','ally',HOME.x,HOME.z+5);
 spawn('mender','ally',HOME.x-2,HOME.z+6);
 for(let i=0;i<S.trained.mender;i++)spawn('mender','ally',HOME.x-4-i*2,HOME.z+8);
 for(let i=0;i<S.trained.lobber;i++)spawn('lobber','ally',HOME.x+4+i*2,HOME.z+8);
 const synced={runner:0,soldier:0,capo:0}; // bodies spawned from __warcraft counts
 function syncWarcraft(){const w=window.__warcraft;if(!w||!w.state)return;const c=w.state().units||{};
  for(const k of['runner','soldier']){while(synced[k]<(c[k]||0)&&units.filter(u=>u.side==='ally'&&!u.dead).length<24){
   synced[k]++;spawn(k,'ally',HOME.x+(Math.random()*8-4),HOME.z+4+Math.random()*4);
   notify(ROSTER[k].icon+' '+ROSTER[k].name+' reported for duty — '+ROSTER[k].cls+' vs armor, ring = armor type.');}}}
 function floater(x,y,z,text,color){const sp=textSprite(text,color,1);sp.position.set(x,y,z);
  group.add(sp);floaters.push({sp,t:1.15});}
 function capo(){return units.find(u=>u.kind==='capo'&&u.side==='ally'&&!u.dead);}
 function buffFor(u){const c=capo();if(!c||u.side!=='ally'||u===c)return{dmg:1,speed:1};
  const a=auraBuff(heroLevel(S.capoXp));
  return Math.hypot(u.x-c.x,u.z-c.z)<=a.radius?{dmg:a.dmg,speed:a.speed}:{dmg:1,speed:1};}
 function damage(attacker,target,base,cls){const td=ROSTER[target.kind];
  const mult=counterMult(cls,td.armorType);
  const buff=attacker?buffFor(attacker).dmg*(attacker.kind==='capo'?1+(heroLevel(S.capoXp)-1)*.12:1):1;
  const dealt=computeDamage(cls,base,td.armorType,td.armor,buff);
  target.hp-=dealt;
  floater(target.x,3.6,target.z,CLASS_ICON[cls]+Math.round(dealt)+' ×'+mult,
   mult>1?'#51ff8a':mult<1?'#9aa3b2':'#ffffff'); // green strong / grey weak counter
  if(target.hp<=0&&!target.dead){target.dead=true;group.remove(target.mesh);
   if(target.side==='enemy'){S.kills++;
    const c=capo();const near=c&&attacker&&Math.hypot(attacker.x-c.x,attacker.z-c.z)<=auraBuff(heroLevel(S.capoXp)).radius;
    const before=heroLevel(S.capoXp);S.capoXp+=attacker&&attacker.kind==='capo'?2:near?1:.5;
    const after=heroLevel(S.capoXp);
    if(after>before&&c){c.maxHp+=25;c.hp=Math.min(c.maxHp,c.hp+25);
     floater(c.x,4.4,c.z,'👑 CAPO LV '+after,'#ffd23f');
     notify('👑 Capo leveled to '+after+'! +damage, +25 HP, aura stronger.');}
    save();refresh();}
   else notify('💀 Your '+ROSTER[target.kind].name+' fell. Counters matter — check the rings.');}
  return dealt;}
 function castMend(mender,force){const s=SPELLS.mend;
  if(mender.energy<s.energy||mender.mendCd>0)return{ok:false,why:'Soul Mender needs '+s.energy+' energy (has '+Math.floor(mender.energy)+')'};
  const hurt=units.filter(u=>u.side==='ally'&&!u.dead&&u.hp<u.maxHp*.85)
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
  if(!hurt)return{ok:false,why:'nobody hurt enough to mend'};
  if(!force&&Math.hypot(hurt.x-mender.x,hurt.z-mender.z)>s.range)return{ok:false,why:'ally out of mend range'};
  mender.energy-=s.energy;mender.mendCd=s.cd;hurt.hp=Math.min(hurt.maxHp,hurt.hp+s.heal);
  floater(hurt.x,3.8,hurt.z,'💗+'+s.heal,'#ff7ac2');notify('💗 Soul Mend → '+ROSTER[hurt.kind].name+' +'+s.heal+' HP.');
  return{ok:true};}
 function castNova(mender,force){const s=SPELLS.nova;
  if(mender.energy<s.energy||mender.novaCd>0)return{ok:false,why:'Pink Nova needs '+s.energy+' energy (has '+Math.floor(mender.energy)+')'};
  const foes=units.filter(u=>u.side==='enemy'&&!u.dead);
  if(!foes.length)return{ok:false,why:'no Receipts in sight for Pink Nova'};
  let best=foes[0],bestN=-1;
  for(const f of foes){const n=foes.filter(o=>Math.hypot(o.x-f.x,o.z-f.z)<=s.radius).length;
   if(n>bestN){bestN=n;best=f;}}
  if(!force&&bestN<2)return{ok:false,why:'waiting for a cluster'};
  mender.energy-=s.energy;mender.novaCd=s.cd;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(s.radius,.16,8,40),
   new THREE.MeshBasicMaterial({color:0xff3df0,transparent:true,opacity:.9}));
  ring.rotation.x=Math.PI/2;ring.position.set(best.x,.3,best.z);group.add(ring);
  floaters.push({sp:ring,t:.7,ring:true});
  foes.filter(o=>Math.hypot(o.x-best.x,o.z-best.z)<=s.radius)
   .forEach(o=>damage(mender,o,s.dmg,'soul'));
  notify('💥 Pink Nova hit '+bestN+' Receipts — soul damage ignores armor.');
  return{ok:true,hits:bestN};}
 function train(kind){const d=ROSTER[kind];const w=window.__cplWallet;
  if(!w||w.get()<d.cash)return{ok:false,why:'need $'+d.cash+' for '+d.name};
  w.spend?w.spend(d.cash):w.add(-d.cash);
  if(S.trained[kind]!=null){S.trained[kind]++;save();}
  spawn(kind,'ally',HOME.x+(Math.random()*6-3),HOME.z+7);
  notify(d.icon+' '+d.name+' joined — '+d.cls+' damage, '+d.armorType+' armor ring.');refresh();
  return{ok:true};}
 function rivalWave(){S.wave++;save();
  const comp=S.wave%3===1?['runner','runner','soldier']:S.wave%3===2?['runner','soldier','soldier','mender']:['soldier','lobber','runner','runner'];
  comp.forEach((k,i)=>spawn(k,'enemy',WAR.x+(i-1.5)*4,WAR.z+i*2));
  notify('🧾 Receipts wave '+S.wave+' marching on Pink: '+comp.map(k=>ROSTER[k].name).join(', ')+
   '. Green numbers = your counter is working.');refresh();return{ok:true,wave:S.wave};}
 // phone app: Counter Chart
 function btn(label,sub,fn){return '<button onclick="window.__rtsCounters._ui(\''+fn+'\')" style="display:block;width:100%;text-align:left;margin:8px 0;padding:14px;border-radius:16px;border:2px solid #fff;color:#fff;min-height:56px;background:linear-gradient(145deg,#ff3df0,#7f1d5d);font:900 17px system-ui">'+label+'<div style="font:700 14px system-ui;opacity:.92">'+sub+'</div></button>';}
 function renderPage(el){const c=capo(),lv=heroLevel(S.capoXp);
  const menders=units.filter(u=>u.kind==='mender'&&u.side==='ally'&&!u.dead);
  el.innerHTML='<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">'+
  '<h2 style="margin:4px 0;font:900 26px system-ui">⚔️ Counter Chart</h2>'+
  '<p>👑 Capo Lv '+lv+' (XP '+S.capoXp+') · aura +'+Math.round((auraBuff(lv).dmg-1)*100)+'% dmg in 12m · kills '+S.kills+
  ' · wave '+S.wave+' · order: <b>'+S.order+'</b></p>'+
  '<p>💗 Soul Menders: '+menders.length+' · energy '+(menders.length?Math.floor(menders[0].energy):0)+'/100</p>'+
  '<h3>Damage × armor (ring color = armor)</h3><table style="width:100%;border-collapse:collapse;font:800 15px system-ui">'+
  '<tr><td></td>'+Object.keys(ARMOR_COLOR).map(a=>'<td style="color:'+ARMOR_COLOR[a]+'">● '+a+'</td>').join('')+'</tr>'+
  Object.entries(DAMAGE_MATRIX).map(([cls,row])=>'<tr><td>'+CLASS_ICON[cls]+' '+cls+'</td>'+
   Object.values(row).map(v=>'<td style="color:'+(v>1?'#51ff8a':v<1?'#9aa3b2':'#fff')+'">×'+v+'</td>').join('')+'</tr>').join('')+
  '</table><p>🎯 Soldier shreds light (×1.5), plinks Capo heavy (×0.5). 💣 Lobber cracks heavy/structure. ✨ Soul ignores flat armor. Floaters show it live: green strong, grey weak.</p>'+
  btn('💗 Cast Soul Mend','30 energy · heal lowest ally +40','mend')+
  btn('💥 Cast Pink Nova','50 energy · 34 area soul dmg, ignores armor','nova')+
  btn('💗 Train Soul Mender — $220','Caster: mend + nova, light armor','train:mender')+
  btn('🧸 Train Plushie Lobber — $300','Siege: ×1.25 heavy, ×2 structure, splash','train:lobber')+
  btn(S.order==='attack'?'🛡️ Hold Pink (recall squad)':'⚔️ Attack the war block','Squad order: '+(S.order==='attack'?'come home':'march on Receipts base'),'order')+
  btn('🧾 Call Receipts wave','Test your counters right now','wave')+'</div>';}
 const api={units:()=>units.filter(u=>!u.dead).map(u=>({kind:u.kind,side:u.side,hp:Math.round(u.hp),x:Math.round(u.x),z:Math.round(u.z),energy:Math.round(u.energy)})),
  state:()=>({capoLevel:heroLevel(S.capoXp),capoXp:S.capoXp,kills:S.kills,wave:S.wave,order:S.order,trained:{...S.trained}}),
  train,rivalWave,castMend:()=>{const m=units.find(u=>u.kind==='mender'&&u.side==='ally'&&!u.dead);
   return m?castMend(m,true):{ok:false,why:'no Soul Mender alive'};},
  castNova:()=>{const m=units.find(u=>u.kind==='mender'&&u.side==='ally'&&!u.dead);
   return m?castNova(m,true):{ok:false,why:'no Soul Mender alive'};},
  computeDamage,counterMult,dpsOf,ttkOf,roster:ROSTER,spells:SPELLS,matrix:DAMAGE_MATRIX,
  _ui:a=>{let r;if(a==='mend')r=api.castMend();else if(a==='nova')r=api.castNova();
   else if(a.startsWith('train:'))r=train(a.slice(6));else if(a==='wave')r=rivalWave();
   else if(a==='order'){S.order=S.order==='attack'?'hold':'attack';save();
    notify(S.order==='attack'?'⚔️ Squad marching on the war block.':'🛡️ Squad holding Pink.');r={ok:true};}
   if(r&&!r.ok&&r.why)notify('⚠️ '+r.why);refresh();}};
 window.__rtsCounters=api;
 function refresh(){const el=document.getElementById('counters-page');if(el)renderPage(el);}
 const register=()=>{if(window.__pinkPhone&&window.__pinkPhone.registerApp){
  window.__pinkPhone.registerApp({id:'counters',name:'Counters',icon:'⚔️',render:el=>{el.id='counters-page';renderPage(el);}});return true;}return false;};
 if(!register()){const iv=setInterval(()=>{if(register())clearInterval(iv);},800);setTimeout(()=>clearInterval(iv),30000);}
 let acc=0,waveTimer=75;
 function tick(dt){if(!dt||dt>0.5)dt=0.016;acc+=dt;
  for(let i=floaters.length-1;i>=0;i--){const f=floaters[i];f.t-=dt;
   if(!f.ring)f.sp.position.y+=dt*1.4;
   if(f.sp.material)f.sp.material.opacity=Math.max(0,Math.min(1,f.t));
   if(f.t<=0){group.remove(f.sp);floaters.splice(i,1);}}
  waveTimer-=dt;if(waveTimer<=0){waveTimer=90;rivalWave();}
  if(acc>2){acc=0;syncWarcraft();refresh();}
  for(const u of units){if(u.dead)continue;const d=ROSTER[u.kind];
   u.cd-=dt;u.mendCd-=dt;u.novaCd-=dt;
   if(d.energy)u.energy=Math.min(d.energy,u.energy+2*dt); // caster energy regen
   // mender AI: heal first, nova clusters, else soul-bolt
   if(u.kind==='mender'&&u.side==='ally'){
    if(castMend(u,false).ok)continue;
    if(castNova(u,false).ok)continue;}
   const foes=units.filter(o=>!o.dead&&o.side!==u.side);
   let target=null,bd=1e9;
   for(const f of foes){const dist=Math.hypot(f.x-u.x,f.z-u.z);if(dist<bd){bd=dist;target=f;}}
   const goal=u.side==='enemy'?HOME:(S.order==='attack'?WAR:HOME);
   const aggro=u.side==='enemy'?60:46;
   let gx,gz;
   if(target&&bd<aggro){gx=target.x;gz=target.z;
    if(bd<=d.range){if(u.cd<=0){u.cd=d.cd;
      if(d.splash){units.filter(o=>!o.dead&&o.side!==u.side&&Math.hypot(o.x-target.x,o.z-target.z)<=d.splash)
        .forEach(o=>damage(u,o,d.dmg,d.cls));}
      else damage(u,target,d.dmg,d.cls);}
     gx=u.x;gz=u.z;}} // in range: stand and fire
   else{gx=goal.x+(u.id%5-2)*2.4;gz=goal.z+(u.id%3)*2.4;}
   const dx=gx-u.x,dz=gz-u.z,dist=Math.hypot(dx,dz);
   if(dist>.6){const sp=d.speed*buffFor(u).speed*dt;
    u.x+=dx/dist*Math.min(sp,dist);u.z+=dz/dist*Math.min(sp,dist);
    u.mesh.rotation.y=Math.atan2(dx,dz);}
   u.mesh.position.set(u.x,Math.abs(Math.sin(performance.now()/280+u.id))*.12,u.z);
   u.hpBar.scale.x=Math.max(0,u.hp/u.maxHp);
   u.hpBar.position.x=-(1-u.hpBar.scale.x)*.72;}
 }
 if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('rts-units-counters',tick);
 else setInterval(()=>tick(0.1),100);
 notify('⚔️ Counter squad at Pink: Capo aura on, Soul Mender ready. Open phone → Counters. Green hit = counter working.');
 return api;
}
