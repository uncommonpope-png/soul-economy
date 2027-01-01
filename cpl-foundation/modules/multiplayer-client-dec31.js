// multiplayer-client-dec31.js — Betty Dec 31, multiplayer lane 3 (client).
// Ghost avatars + interpolation + nameplates + phone invite UI. Additive:
// one import line, zoom untouched, no new money pool, no new rAF (rides
// __cplEngine.loop if present, else a 50ms interval).
//
// UNIFIED TRANSPORT (Dec 31 calling slice): ONE socket to pink-multiplayer.
//   Connect:  wss://pink-multiplayer.uncommonpope.workers.dev/room/<district>
//             district = 'pink-cloud' for default room PINK222, else
//             'room-<code>' for invite codes. ?id=&name=&color=
//   Client -> {t:'pos',x,y,z,ry} {t:'chat',text} {t:'ping'} {t:'call:*',to,...}
//   Server -> {t:'welcome',you,players} {t:'join',player} {t:'pos',id,...}
//             {t:'chat',id,name,text} {t:'leave',id} {t:'call:*',from,...}
// FALLBACK: WS down -> polls pink-cloud-city /state presence ghosts only.
// API: window.__multiplayer {join,leave,inviteLink,roster()->[{id,name}],
//      sendChat,status,ghosts,send(obj),on(fn),id,name,district}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const COLORS=[0xff5fa2,0x2ee6c8,0xffd23f,0xaa77ff,0x66ccff,0xff8866,0x2ee66b,0xff2e88];
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;};
const lerpAngle=(a,b,t)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*t;};

export function installMultiplayerClient(opts={}){
 if(typeof window==='undefined') return null;
 if(window.__multiplayer) return window.__multiplayer;
 const THREE=opts.THREE||window.THREE, scene=opts.scene||window.__scene;
 const playerObj=()=>opts.player||(window.CPL_FOUNDATION&&window.CPL_FOUNDATION.player)||null;
 const params=new URLSearchParams(location.search);
 const store={get(k,d){try{return localStorage.getItem(k)||d;}catch(e){return d;}},
              set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
 const myId=store.get('cpl-mp-id','p-'+Math.random().toString(36).slice(2,10));
 store.set('cpl-mp-id',myId); store.set('cpl-player-id',myId);
 let myName=params.get('name')||store.get('cpl-mp-name','Pope');
 let room=(params.get('room')||store.get('cpl-mp-room','PINK222')).toUpperCase();
 const wsOverride=params.get('mp')||window.__mpUrl||store.get('cpl-mp-url','');
 const districtFor=r=>r==='PINK222'?'pink-cloud':'room-'+r.toLowerCase();
 const myColor='#'+COLORS[hash(myId)%COLORS.length].toString(16).padStart(6,'0');
 const FALLBACK='https://pink-cloud-city.uncommonpope.workers.dev/state';
 const INTERP_MS=140;               // render ghosts this far in the past
 const ghosts=new Map();            // id -> {group,plate,buf:[{t,x,y,z,ry}],name,color,seen}
 let ws=null, mode='off', pingMs=null, lastSend=0, reconnectT=null, wantJoin=false;

 // ---------- ghost avatar ----------
 function nameplate(name,color){
   const cv=document.createElement('canvas'); cv.width=512; cv.height=128;
   const g=cv.getContext('2d');
   g.font='900 52px system-ui'; g.textAlign='center';
   g.shadowColor='rgba(0,0,0,.9)'; g.shadowBlur=10;
   g.fillStyle='#'+color.toString(16).padStart(6,'0');
   g.fillText(String(name||'Soul').slice(0,18),256,58);
   g.font='800 34px system-ui'; g.fillStyle='#fff';
   g.fillText('🌸 PINK CLOUD CREW',256,104);
   const tex=new THREE.CanvasTexture(cv);
   const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
   sp.scale.set(3.2,.8,1); sp.position.y=2.55; sp.renderOrder=99;
   return sp;
 }
 function makeGhost(p){
   const color=(typeof p.color==='string'?parseInt(p.color.slice(1),16):p.color)||COLORS[hash(p.id)%COLORS.length];
   const grp=new THREE.Group();
   const mat=new THREE.MeshStandardMaterial({color,transparent:true,opacity:.82,
     emissive:color,emissiveIntensity:.35,roughness:.35,metalness:.1});
   const dark=new THREE.MeshStandardMaterial({color:0x1a0b24,transparent:true,opacity:.9,roughness:.6});
   const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.72,6,14),mat); body.position.y=1.02;
   const head=new THREE.Mesh(new THREE.SphereGeometry(.27,20,16),mat); head.position.y=1.86;
   const shades=new THREE.Mesh(new THREE.BoxGeometry(.42,.1,.06),dark);
   shades.position.set(0,1.9,.24);
   const chain=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,8,20),
     new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xaa7700,emissiveIntensity:.6,metalness:.8,roughness:.25}));
   chain.position.set(0,1.52,.18); chain.rotation.x=.5;
   const armL=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.5,4,10),mat);
   const armR=armL.clone();
   armL.position.set(-.48,1.18,0); armR.position.set(.48,1.18,0);
   const legL=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.45,4,10),dark);
   const legR=legL.clone();
   legL.position.set(-.18,.38,0); legR.position.set(.18,.38,0);
   const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.72,32),
     new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,side:THREE.DoubleSide}));
   ring.rotation.x=-Math.PI/2; ring.position.y=.04;
   const plate=nameplate(p.name,color);
   grp.add(body,head,shades,chain,armL,armR,legL,legR,ring,plate);
   grp.position.set(p.x||0,Math.max(0,(p.y||.9)-.9),p.z||0);
   if(scene)scene.add(grp);
   const gh={id:p.id,group:grp,plate,armL,armR,legL,legR,ring,buf:[],name:p.name||'Soul',
     color,seen:performance.now(),phase:Math.random()*6.28,speed:0};
   ghosts.set(p.id,gh);
   // Real GLB body swap when Atlas bridge is live; ghost stays if it fails.
   if(window.__cplLoadGLB){try{
     const r=window.__cplLoadGLB('rosa');
     if(r&&r.then)r.then(m=>{const o=m&&(m.scene||m);if(o&&ghosts.get(p.id)===gh){
       grp.add(o);try{const _b=new THREE.Box3().setFromObject(o),_h=_b.max.y-_b.min.y;
       if(_h>0)o.scale.multiplyScalar(1.78/_h);
       const _b2=new THREE.Box3().setFromObject(o);o.position.y-=_b2.min.y;}catch(e){}body.visible=head.visible=false;}}).catch(()=>{});
   }catch(e){}}
   return gh;
 }
 function dropGhost(id){const gh=ghosts.get(id);if(!gh)return;
   if(scene)scene.remove(gh.group);
   gh.group.traverse(o=>{if(o.geometry)o.geometry.dispose();
     if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
   ghosts.delete(id);}
 function feed(p){
   if(!p||!p.id||p.id===myId||typeof p.x!=='number')return;
   let gh=ghosts.get(p.id);
   if(!gh){gh=makeGhost(p);notify('🌸 '+(p.name||'A soul')+' pulled up in '+room,'mp',p.name);}
   if(p.name&&p.name!==gh.name){gh.name=p.name;
     const np=nameplate(p.name,gh.color);gh.group.remove(gh.plate);gh.plate=np;gh.group.add(np);}
   gh.seen=performance.now();
   gh.buf.push({t:performance.now(),x:p.x,y:Math.max(0,(p.y??.9)-.9),z:p.z||0,ry:p.ry||0});
   if(gh.buf.length>24)gh.buf.shift();
 }
 // ---------- interpolation tick ----------
 function tick(){
   const now=performance.now(), rt=now-INTERP_MS;
   for(const[id,gh]of ghosts){
     if(now-gh.seen>12000){dropGhost(id);continue;}
     const b=gh.buf; if(!b.length)continue;
     let a=b[0],c=b[b.length-1];
     for(let i=0;i<b.length-1;i++){if(b[i].t<=rt&&b[i+1].t>=rt){a=b[i];c=b[i+1];break;}}
     const span=Math.max(1,c.t-a.t), f=Math.min(1.25,Math.max(0,(rt-a.t)/span));
     const px=a.x+(c.x-a.x)*f, py=a.y+(c.y-a.y)*f, pz=a.z+(c.z-a.z)*f;
     const dx=px-gh.group.position.x, dz=pz-gh.group.position.z;
     gh.speed=Math.hypot(dx,dz)*20;
     gh.group.position.set(px,py+Math.abs(Math.sin(now*.006+gh.phase))*(gh.speed>.4?.06:.015),pz);
     gh.group.rotation.y=lerpAngle(gh.group.rotation.y,lerpAngle(a.ry,c.ry,Math.min(1,f)),.35);
     const swing=Math.min(1,gh.speed/6)*Math.sin(now*.011+gh.phase)*.7;
     gh.armL.rotation.x=swing; gh.armR.rotation.x=-swing;
     gh.legL.rotation.x=-swing; gh.legR.rotation.x=swing;
     gh.ring.material.opacity=.35+.25*Math.sin(now*.004+gh.phase);
     const me=playerObj();
     if(me){const d=me.position.distanceTo(gh.group.position);
       gh.plate.material.opacity=d>90?0:d>45?.55:1;
       const s=Math.min(1.6,Math.max(.8,d/28));gh.plate.scale.set(3.2*s,.8*s,1);}
   }
   // send my state 10Hz
   if(ws&&ws.readyState===1&&now-lastSend>100){
     lastSend=now; const me=playerObj();
     const pos=me?me.position:(window.__popePos||{x:0,y:.9,z:0});
     try{ws.send(JSON.stringify({t:'pos',
       x:+pos.x.toFixed(2),y:+pos.y.toFixed(2),z:+pos.z.toFixed(2),
       ry:me?+me.rotation.y.toFixed(3):0}));}catch(e){}
   }
 }
 if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('multiplayer-ghosts',tick);
 else setInterval(tick,50);
 // ---------- transport ----------
 function notify(text,kind,from){
   if(window.__pinkNotify)window.__pinkNotify(text,kind||'mp',from||'Crew');
   else try{dispatchEvent(new CustomEvent('cpl:notify',{detail:{text,kind,from}}));}catch(e){}
 }
 const listeners=[];
 function handle(m){
   if(!m||typeof m!=='object')return;
   listeners.forEach(f=>{try{f(m);}catch(e){}}); // call signaling rides this socket
   const t=m.t||m.type;
   if(t==='welcome'||t==='snapshot'){(m.players||[]).forEach(feed);
     if(t==='welcome'){mode='ws';if(pollT){clearInterval(pollT);pollT=null;}
       notify('🌐 In room '+room+' — '+(m.players||[]).length+' crew online','mp','Crew');renderPage();}}
   else if(t==='join')feed(m.player);
   else if(t==='leave')dropGhost(m.id||(m.player&&m.player.id));
   else if(t==='pos'||t==='state')feed(m);
   else if(t==='chat'){if(m.id!==myId)notify(String(m.text||'').slice(0,160),'mp',m.name||m.from||'Crew');}
   else if(t==='pong')pingMs=Date.now()-(m.at||m.t||Date.now());
   else if(t==='invite')notify('📩 '+(m.from||'Crew')+' invites you: room '+m.room,'mp',m.from);
 }
 let pollT=null;
 function startFallback(){
   if(pollT)return; mode=mode==='ws'?'ws':'presence';
   const poll=()=>fetch(FALLBACK).then(r=>r.json()).then(s=>{
     const pres=s.presence||s.players||[];
     (Array.isArray(pres)?pres:Object.values(pres)).forEach(p=>{
       if(p&&typeof p.x==='number')feed({id:p.sessionId||p.id||('s-'+p.x+'-'+p.z),
         name:p.name||'Pope (other screen)',x:p.x,y:p.y,z:p.z,ry:p.ry||0});});
   }).catch(()=>{});
   poll(); pollT=setInterval(poll,3000);
 }
 function join(newRoom,newName){
   if(newRoom)room=String(newRoom).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,10)||room;
   if(newName)myName=String(newName).slice(0,24);
   store.set('cpl-mp-room',room); store.set('cpl-mp-name',myName); store.set('cpl-player-name',myName);
   wantJoin=true; clearTimeout(reconnectT);
   try{if(ws)ws.close();}catch(e){}
   const base=wsOverride||('wss://pink-multiplayer.uncommonpope.workers.dev/room/'+districtFor(room));
   const url=base+(base.includes('?')?'&':'?')+
     'name='+encodeURIComponent(myName)+'&id='+encodeURIComponent(myId)+'&color='+encodeURIComponent(myColor);
   try{ws=new WebSocket(url);}catch(e){startFallback();renderPage();return status();}
   let opened=false;
   ws.onopen=()=>{opened=true;mode='ws';renderPage();};
   ws.onmessage=e=>{try{handle(JSON.parse(e.data));}catch(err){}};
   ws.onerror=()=>{if(!opened)startFallback();};
   ws.onclose=()=>{if(mode==='ws')mode='presence';startFallback();renderPage();
     if(wantJoin)reconnectT=setTimeout(()=>join(),8000);};
   renderPage();
   return status();
 }
 function leave(){wantJoin=false;clearTimeout(reconnectT);
   try{if(ws)ws.close();}catch(e){} ws=null;mode='off';
   [...ghosts.keys()].forEach(dropGhost);renderPage();}
 function inviteLink(){return location.origin+location.pathname+
   '?room='+encodeURIComponent(room)+'&name=';}
 function status(){return{mode,room,district:districtFor(room),name:myName,id:myId,pingMs,
   crew:[...ghosts.values()].map(g=>g.name),ghosts:ghosts.size};}
 // ---------- phone invite UI ----------
 let page=null;
 function renderPage(){
   if(!page)return;
   const st=status();
   page.innerHTML=
    '<div style="font:800 16px/1.5 system-ui;color:#fff">'+
    '<div style="background:rgba(255,255,255,.12);border-radius:18px;padding:14px;margin:8px 0">'+
    '🌐 <b>'+(st.mode==='ws'?'LIVE multiplayer':st.mode==='presence'?'Presence ghosts (WS room connecting…)':'Offline')+'</b><br>'+
    'Room <b style="font-size:22px;letter-spacing:2px">'+esc(room)+'</b> · '+st.ghosts+' crew with you'+
    (pingMs!==null?' · '+pingMs+'ms':'')+'</div>'+
    '<label>Your name<br><input id="mp-name" value="'+esc(myName)+'" maxlength="24" '+
    'style="width:100%;min-height:52px;border-radius:14px;border:2px solid #fff;padding:10px;font:800 17px system-ui"></label>'+
    '<label>Room code<br><input id="mp-room" value="'+esc(room)+'" maxlength="10" '+
    'style="width:100%;min-height:52px;border-radius:14px;border:2px solid #fff;padding:10px;font:900 20px system-ui;letter-spacing:3px;text-transform:uppercase"></label>'+
    '<div style="display:flex;gap:10px;margin:12px 0">'+
    '<button id="mp-join" style="flex:1;min-height:56px;border-radius:16px;border:2px solid #fff;background:linear-gradient(145deg,#ff5fa2,#b5179e);color:#fff;font:900 17px system-ui">Join room</button>'+
    '<button id="mp-new" style="flex:1;min-height:56px;border-radius:16px;border:2px solid #fff;background:rgba(255,255,255,.15);color:#fff;font:900 17px system-ui">New code</button></div>'+
    '<button id="mp-invite" style="width:100%;min-height:56px;border-radius:16px;border:2px solid #2ee6c8;background:rgba(46,230,200,.18);color:#fff;font:900 17px system-ui">📩 Copy invite link</button>'+
    '<div id="mp-copied" style="min-height:24px;text-align:center;font-weight:900"></div>'+
    '<h3 style="margin:14px 0 6px">Crew here</h3>'+
    (st.crew.length?st.crew.map(n=>'<div style="background:rgba(255,255,255,.1);border-radius:14px;padding:12px;margin:6px 0;min-height:52px">🌸 <b>'+esc(n)+'</b></div>').join('')
      :'<p>Nobody else in this room yet — send the invite link, they open it and pull up as a ghost beside you.</p>')+
    '<div style="display:flex;gap:10px;margin-top:12px"><input id="mp-chat" placeholder="Text the crew…" maxlength="160" '+
    'style="flex:1;min-height:52px;border-radius:14px;border:2px solid #fff;padding:10px;font:800 16px system-ui">'+
    '<button id="mp-send" style="min-height:52px;border-radius:14px;border:2px solid #fff;background:#2ee6c8;color:#062a2a;font:900 16px system-ui;padding:0 18px">Send</button></div></div>';
   page.querySelector('#mp-join').onclick=()=>join(
     page.querySelector('#mp-room').value,page.querySelector('#mp-name').value);
   page.querySelector('#mp-new').onclick=()=>{
     join(Math.random().toString(36).slice(2,8).toUpperCase(),
          page.querySelector('#mp-name').value);};
   page.querySelector('#mp-invite').onclick=()=>{
     const link=inviteLink(), el=page.querySelector('#mp-copied');
     const done=()=>{el.textContent='✅ Invite copied — send it to your crew';};
     if(navigator.clipboard)navigator.clipboard.writeText(link).then(done).catch(()=>{el.textContent=link;});
     else el.textContent=link;};
   page.querySelector('#mp-send').onclick=()=>{
     const i=page.querySelector('#mp-chat'), text=i.value.trim(); if(!text)return; i.value='';
     if(ws&&ws.readyState===1)ws.send(JSON.stringify({t:'chat',text}));
     notify(text,'mp',myName+' (you)');};
 }
 function wirePhone(){
   const phone=document.getElementById('pce-phone');
   if(!phone||page)return !!page;
   const appview=phone.querySelector('#pce-ph-appview'); if(!appview)return false;
   page=document.createElement('div'); page.className='pce-ph-page';
   page.dataset.page='multiplayer'; appview.appendChild(page);
   if(window.__pinkPhone&&window.__pinkPhone.registerApp)
     window.__pinkPhone.registerApp({id:'multiplayer',label:'Crew Online',render:renderPage});
   // Home-screen entry (additive, below widget) so Pope can actually tap it.
   const home=phone.querySelector('#pce-ph-home');
   if(home&&!document.getElementById('mp-home-btn')){
     const b=document.createElement('button'); b.id='mp-home-btn';
     b.textContent='🌐 Crew Online — invite / join room';
     b.style.cssText='width:100%;min-height:56px;border-radius:18px;border:2px solid #2ee6c8;'+
       'background:rgba(46,230,200,.16);color:#fff;font:900 16px system-ui;margin:8px 0;cursor:pointer';
     b.onclick=()=>{renderPage();
       if(window.__pceShowApp)window.__pceShowApp('multiplayer');
       const t=phone.querySelector('#pce-ph-pagetitle');
       if(t)t.textContent='🌐 Crew Online';};
     const widget=document.getElementById('pps-widget');
     if(widget&&widget.parentNode===home)widget.after(b); else home.prepend(b);
   }
   renderPage(); return true;
 }
 const wireT=setInterval(()=>{if(wirePhone())clearInterval(wireT);},600);
 setTimeout(()=>clearInterval(wireT),30000);
 // Auto-join: invite link (?room=) or returning player; presence ghosts otherwise.
 join();
 const api={join,leave,inviteLink,status,renderPage,
   id:myId,get name(){return myName;},get district(){return districtFor(room);},
   send:o=>{if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true;}return false;},
   on:f=>{listeners.push(f);return()=>{const i=listeners.indexOf(f);if(i>=0)listeners.splice(i,1);};},
   roster:()=>[...ghosts.values()].map(g=>({id:g.id,name:g.name})),ghosts:()=>[...ghosts.values()],
   sendChat:text=>{if(ws&&ws.readyState===1)
     ws.send(JSON.stringify({t:'chat',text:String(text).slice(0,160)}));},
   _feed:feed}; // _feed: test/demo injection
 window.__multiplayer=api;
 return api;
}
export default installMultiplayerClient;
