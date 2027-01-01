// phone-shell-dec31.js — Betty Dec 31: REAL cell phone face (Pope correction).
// Lock screen (time/date/notifications, swipe/tap unlock), status bar
// (signal/wifi/battery), wallpaper, widget, fixed 12-app grid + dock,
// Studio/World/Debug folders (fake/catalog icons off home), home bar.
// Slice1 shell+registry+truth home + slice2 one notify(). Additive overlay
// on clean-screen-phone shell; zoom untouched; no new money pool, no rAF.
const APPS=[
 ['msgs','💬','Messages','#2ee6c8,#0e8f7d'],['gunstore','🔫','Soul & Steel','#ff5fa2,#7f1d3d'],
 ['missions','🎯','Missions','#ffd23f,#ff8c42'],['map','🗺️','Map','#4488ff,#2ee6c8'],
 ['donview','👑',"Don's View",'#ffd23f,#b8860b'],['wallet','💰','Wallet','#2ee66b,#0e8f4d'],
 ['market','🏬','Market','#ff8866,#d90429'],['wardrobe','🧥','Wardrobe','#ff6ec7,#7b2cbf'],
 ['build','🏗️','RTS Build','#00bbf9,#1d3557'],['deals','🤝','Street Deals','#06d6a0,#118ab2'],
 ['cars','🚗','Garage','#66ccff,#1450b4'],['settings','⚙️','Settings','#9aa3b2,#333a45']];
const DOCK=['msgs','gunstore','map','wallet'];
const FOLDERS={Studio:['contacts','camera','radio','soulstudio','rigs','icebox','creator','avatar'],
 World:['crew','crews','teleport','god','soundboard','soulnotes'],
 Debug:['debug','systems','mechanisms','eye','glbboard','cplmap','cross','controls','obj','help','store','gunswave2']};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function installPhoneShell(){
 if(typeof document==='undefined'||window.__pinkPhoneShell) return window.__pinkPhoneShell;
 const phone=document.getElementById('pce-phone'); if(!phone) return null;
 const home=phone.querySelector('#pce-ph-home'), appsEl=phone.querySelector('#pce-ph-apps');
 if(!home||!appsEl) return null;
 const css=document.createElement('style'); css.id='pink-phone-shell-css';
 css.textContent=`
 #pce-phone{width:min(380px,92vw)!important;border-radius:44px 0 0 44px!important;
  background:radial-gradient(120% 60% at 80% 0%,#ff5fa2cc,transparent 60%),radial-gradient(100% 50% at 10% 90%,#2ee6c855,transparent 60%),linear-gradient(165deg,#3b0f3f,#14081a 55%,#062a2a)!important;
  font-size:16px}
 #pce-ph-bar{font:800 13px system-ui!important;color:#fff!important}
 #pce-ph-apps{display:none!important}
 .pps-widget{background:rgba(255,255,255,.14);backdrop-filter:blur(8px);border:1.5px solid rgba(255,255,255,.35);
  border-radius:22px;padding:12px 14px;margin:10px 0;font:800 16px/1.45 system-ui;color:#fff;cursor:pointer;min-height:52px}
 .pps-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 8px;margin:14px 2px}
 .pps-app{background:none;border:none;color:#fff;cursor:pointer;padding:0;font:800 12px system-ui;min-height:76px}
 .pps-app i{display:flex;align-items:center;justify-content:center;width:60px;height:60px;margin:0 auto 5px;
  border-radius:17px;font-size:30px;font-style:normal;box-shadow:0 6px 16px rgba(0,0,0,.5);position:relative}
 .pps-badge{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;border-radius:999px;background:#ff2e88;
  color:#fff;font:900 12px/22px system-ui;padding:0 5px;display:none}
 .pps-dock{display:flex;justify-content:space-around;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);
  border-radius:26px;padding:10px 4px 4px;margin:12px 0 6px}
 .pps-dock .pps-app{min-height:70px}.pps-folder{background:rgba(255,255,255,.1);border-radius:22px;padding:10px;margin:10px 0}
 .pps-folder h3{margin:0 0 8px;font:900 15px system-ui;color:#ffd7ea}
 .pps-folder .pps-grid{margin:0}.pps-folder .pce-app{font:800 12px system-ui!important;min-height:76px}
 .pps-homebar{width:140px;height:6px;border-radius:999px;background:#fff;opacity:.9;margin:14px auto 4px;cursor:pointer;border:none;display:block;min-height:24px;background-clip:content-box;padding:9px 0}
 #pps-lock{position:absolute;inset:0;z-index:8;display:none;flex-direction:column;align-items:center;
  padding:64px 18px 24px;text-align:center;color:#fff;border-radius:44px 0 0 44px;cursor:pointer;
  touch-action:none;user-select:none;-webkit-user-select:none;will-change:transform;
  background:radial-gradient(120% 55% at 80% 0%,#ff5fa2dd,transparent 62%),radial-gradient(100% 50% at 10% 95%,#2ee6c866,transparent 60%),linear-gradient(170deg,#2a0a33,#0d0616 60%,#042222)}
 #pps-lock.on{display:flex}.pps-lock-time{font:200 76px/1 system-ui;letter-spacing:-2px;pointer-events:none}
 .pps-lock-date{font:700 19px system-ui;margin:6px 0 26px;pointer-events:none}
 .pps-notif{width:100%;text-align:left;background:rgba(255,255,255,.18);backdrop-filter:blur(10px);
  border-radius:20px;padding:12px 14px;margin:6px 0;font:700 15px/1.35 system-ui;color:#fff;border:none;cursor:pointer;min-height:52px}
 .pps-notif small{float:right;opacity:.85;font-weight:800}
 .pps-unlock{margin-top:auto;font:800 15px system-ui;opacity:.95;pointer-events:none;animation:ppsUp 1.6s ease-in-out infinite}
 .pps-lockbar{width:140px;height:6px;border-radius:999px;background:#fff;opacity:.95;margin-top:12px;pointer-events:none}
 @keyframes ppsUp{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
 .pps-pagebox{font:700 16px/1.5 system-ui}.pps-row{display:flex;justify-content:space-between;gap:10px;
  background:rgba(255,255,255,.1);border-radius:16px;padding:12px;margin:8px 0;min-height:52px;align-items:center}
 .pps-btn{background:linear-gradient(145deg,#ff5fa2,#b5179e);color:#fff;border:2px solid #fff;border-radius:14px;
  padding:12px 16px;font:900 15px system-ui;cursor:pointer;min-height:52px}
 #pps-peek{position:fixed;right:8px;top:34%;z-index:10004;max-width:240px;background:rgba(20,8,26,.92);color:#fff;
  border:1.5px solid #ff5fa2;border-radius:16px;padding:10px 12px;font:800 14px system-ui;display:none;cursor:pointer}`;
 document.head.appendChild(css);
 // status bar: real clock + signal/wifi/battery face
 const bar=phone.querySelector('#pce-ph-bar');
 if(bar) bar.innerHTML='<span id="pps-clock"></span><span><button id="pps-relock" title="Lock phone" style="background:none;border:none;color:#ffd7ea;cursor:pointer;font:800 12px system-ui;padding:0 6px">🔒</button>▂▄▆ 📶 <span id="pps-batt">🔋</span></span>';
 if(navigator.getBattery) navigator.getBattery().then(b=>{const u=()=>{const e=document.getElementById('pps-batt');
   if(e)e.textContent=(b.charging?'⚡':'🔋')+Math.round(b.level*100)+'%';};u();b.addEventListener('levelchange',u);}).catch(()=>{});
 // widget + grid + dock + folders
 const widget=document.createElement('button'); widget.className='pps-widget'; widget.id='pps-widget';
 widget.setAttribute('aria-label','Open missions');
 const grid=document.createElement('div'); grid.className='pps-grid'; grid.id='pps-grid';
 const dock=document.createElement('div'); dock.className='pps-dock';
 const folderEls={};
 for(const name of Object.keys(FOLDERS)){const f=document.createElement('div');f.className='pps-folder';
   f.innerHTML='<h3>'+name+'</h3>';const g=document.createElement('div');g.className='pps-grid';f.appendChild(g);
   folderEls[name]=g;}
 const homebar=document.createElement('button'); homebar.className='pps-homebar';
 homebar.setAttribute('aria-label','Home — swipe up or tap');
 home.append(widget,grid,dock,...Object.values(folderEls).map(g=>g.parentNode),homebar);
 function appBtn([id,icon,label,grad]){const b=document.createElement('button');b.className='pps-app';
   b.dataset.app=id;b.innerHTML='<i style="background:linear-gradient(145deg,'+grad+')">'+icon+
   '<span class="pps-badge" data-badge="'+id+'"></span></i>'+esc(label);return b;}
 APPS.forEach(a=>grid.appendChild(appBtn(a)));
 DOCK.forEach(id=>dock.appendChild(appBtn(APPS.find(a=>a[0]===id))));
 // truth pages for apps with no existing page
 const appview=phone.querySelector('#pce-ph-appview');
 function ensurePage(id,html){let p=phone.querySelector('.pce-ph-page[data-page="'+id+'"]');
   if(!p){p=document.createElement('div');p.className='pce-ph-page';p.dataset.page=id;
     p.innerHTML=html;appview.appendChild(p);} return p;}
 ensurePage('contacts','<div class="pps-pagebox" id="pps-contacts"></div>');
 ensurePage('wallet','<div class="pps-pagebox" id="pps-wallet"></div>');
 ensurePage('settings','<div class="pps-pagebox" id="pps-settings"></div>');
 ensurePage('camera','<div class="pps-pagebox"><button class="pps-btn" id="pps-snap">📷 Snap photo</button><div id="pps-gallery"></div></div>');
 ensurePage('missions','<div class="pps-pagebox" id="pps-missions-live"></div>');
 // lock screen
 const lock=document.createElement('div'); lock.id='pps-lock';
 lock.innerHTML='<div class="pps-lock-date" id="pps-lock-date"></div><div class="pps-lock-time" id="pps-lock-time"></div>'+
  '<div id="pps-lock-notifs" style="width:100%"></div><div class="pps-unlock">⌃ swipe up / tap to open</div><div class="pps-lockbar"></div>';
 lock.setAttribute('role','button'); lock.setAttribute('aria-label','Locked. Swipe up or tap to unlock');
 phone.appendChild(lock);
 let unlockedSession=sessionStorage.getItem('cpl-phone-unlocked')==='1';
 let locked=!unlockedSession, unread=0, notifSig=''; const notes=[];
 try{JSON.parse(localStorage.getItem('cpl-notify-v1')||'[]').slice(0,20).forEach(n=>notes.push(n));}catch(e){}
 unread=notes.filter(n=>n&&n.read===false).length;
 function relTime(t){const s=Math.max(0,(Date.now()-(t||Date.now()))/1000);
   if(s<60)return'now'; if(s<3600)return Math.floor(s/60)+'m ago';
   if(s<86400)return Math.floor(s/3600)+'h ago';
   return new Date(t).toLocaleDateString([],{month:'short',day:'numeric'});}
 function saveNotes(){try{localStorage.setItem('cpl-notify-v1',JSON.stringify(notes));}catch(e){}}
 function fmtClock(){const d=new Date();return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/\s?[AP]M/i,'');}
 function refresh(){
   const c=document.getElementById('pps-clock'); if(c)c.textContent=fmtClock();
   const lt=document.getElementById('pps-lock-time'); if(lt)lt.textContent=fmtClock();
   const ld=document.getElementById('pps-lock-date');
   if(ld)ld.textContent=new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
   const w=window.__cplWallet, cash=w?w.get():null;
   const play=window.__playableApp||window.__playable||{}, ps=play.state||{};
   const heat=typeof ps.heat==='number'?ps.heat:(typeof play.heat==='number'?play.heat:null);
   const obj=(window.__director&&window.__director.objective)||ps.objective||'';
   widget.innerHTML='💵 '+(cash===null?'—':'$'+cash)+(heat?' &nbsp;⭐'.repeat(Math.min(5,heat)):'')+
     (unread?' &nbsp;💬 '+unread+' unread':'')+(obj?'<br>🎯 '+esc(String(obj).slice(0,80)):'<br>🎯 Missions');
   document.querySelectorAll('[data-badge="msgs"]').forEach(b=>{b.textContent=unread;b.style.display=unread?'block':'none';});
   const ln=document.getElementById('pps-lock-notifs');
   // Rebuild only when notifications change — the 1s clock refresh used to
   // replace these buttons under the player's finger, eating taps.
   const sig=notes.slice(0,4).map(n=>n.t+':'+(n.read?1:0)+':'+n.text).join('|')+'#'+unread;
   if(ln&&sig!==notifSig){notifSig=sig;
     ln.innerHTML=notes.slice(0,4).map((n,i)=>'<button type="button" class="pps-notif" data-notif="'+i+'">'+
       (n.read===false?'🔴 ':'💬 ')+'<b>'+esc(n.from||'Pink Cloud')+'</b><small>'+relTime(n.t)+'</small><br>'+esc(n.text)+'</button>').join('')||
       '<div class="pps-notif">🌸 Pink Cloud<br>No new notifications</div>';}
   relocate();
 }
 function relocate(){ // move original icons into folders, off home (late modules too)
   phone.querySelectorAll('#pce-ph-apps .pce-app').forEach(icon=>{
     const id=icon.dataset.app; let dest=folderEls.Debug;
     for(const [name,ids] of Object.entries(FOLDERS)) if(ids.includes(id)) dest=folderEls[name];
     if(APPS.some(a=>a[0]===id)) {icon.style.display='none'; appsEl.appendChild(icon); return;}
     dest.appendChild(icon);});
 }
 function goHome(){if(window.__pceShowApp)window.__pceShowApp(null);}
 function unlock(app){
   try{sessionStorage.setItem('cpl-phone-unlocked','1');unlockedSession=true;}catch(e){}
   if(!locked&&!lock.classList.contains('on')){if(app)openApp(app);return;}
   locked=false; lock.style.transition='transform .22s ease,opacity .22s ease';
   lock.style.transform='translateY(-100%)'; lock.style.opacity='0';
   if(!app) goHome();
   setTimeout(()=>{lock.classList.remove('on');lock.style.transform='';lock.style.opacity='';lock.style.transition='';},230);
   if(app)setTimeout(()=>openApp(app),40);
   refresh();
 }
 function showLock(manual=false){
   if(manual){try{sessionStorage.removeItem('cpl-phone-unlocked');unlockedSession=false;}catch(e){}}
   if(!manual&&unlockedSession){locked=false;lock.classList.remove('on');refresh();return;}
   locked=true;lock.classList.add('on');
   lock.style.transform='';lock.style.opacity='';lock.style.transition='';refresh();
 }
 // Real swipe: pointer events cover mouse drag AND touch (old code was
 // touch-only, so desktop swipe did nothing). Lock follows the finger;
 // swipe up past 50px or a plain tap unlocks; anything else snaps back.
 let drag=null, suppressClick=false;
 lock.addEventListener('pointerdown',e=>{
   drag={y:e.clientY,x:e.clientX,t:Date.now(),id:e.pointerId,
     notif:e.target.closest?e.target.closest('[data-notif]'):null};
   lock.style.transition='none';
   try{lock.setPointerCapture(e.pointerId);}catch(err){}
 });
 lock.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dy=Math.min(0,e.clientY-drag.y);
   lock.style.transform='translateY('+dy+'px)';
 });
 function endDrag(e,cancelled){
   if(!drag||e.pointerId!==drag.id)return;
   const dy=e.clientY-drag.y, dx=e.clientX-drag.x, dt=Date.now()-drag.t, notif=drag.notif;
   drag=null; suppressClick=true; setTimeout(()=>suppressClick=false,350);
   if(!cancelled&&dy<-50){unlock();return;}
   if(!cancelled&&Math.abs(dy)<12&&Math.abs(dx)<12&&dt<600){
     if(notif){const n=notes[+notif.dataset.notif];
       if(n&&n.read===false){n.read=true;unread=Math.max(0,unread-1);saveNotes();}
       unlock('msgs');}
     else unlock();
     return;
   }
   lock.style.transition='transform .2s ease'; lock.style.transform='';
 }
 lock.addEventListener('pointerup',e=>endDrag(e,false));
 lock.addEventListener('pointercancel',e=>endDrag(e,true));
 lock.addEventListener('click',e=>{if(!suppressClick)unlock();});
 document.addEventListener('keydown',e=>{
   if(locked&&phone.classList.contains('pce-open')&&
      (e.key==='ArrowUp'||e.key==='Enter'||e.key===' ')){e.preventDefault();unlock();}
 });
 // Swipe up from home bar (mouse or touch) goes home, like a real phone.
 let barY=null;
 homebar.addEventListener('pointerdown',e=>{barY=e.clientY;});
 homebar.addEventListener('pointerup',e=>{
   if(barY!==null&&barY-e.clientY>40)goHome(); barY=null;});
 homebar.addEventListener('click',goHome);
 // Lock FIRST on every open, however the phone was opened (button, P key,
 // other modules) — old code only locked on the phone-button click path.
 // Deep links (low-ammo -> gun store, peek -> messages) call unlock()
 // right after opening, so they still land in their app.
 const relockBtn=document.getElementById('pps-relock');
 if(relockBtn)relockBtn.onclick=e=>{e.stopPropagation();showLock(true);};
 const btn=document.getElementById('pce-phone-btn');
 let wasOpen=phone.classList.contains('pce-open');
 new MutationObserver(()=>{
   const isOpen=phone.classList.contains('pce-open');
   if(isOpen&&!wasOpen){ if(!unlockedSession) showLock(false); else refresh(); }
   wasOpen=isOpen;
 }).observe(phone,{attributes:true,attributeFilter:['class']});
 if(!unlockedSession) showLock(false);
 function renderMissionsLive(){
   const el=document.getElementById('pps-missions-live'); if(!el)return;
   const play=window.__playableApp||window.__playable||{}, ps=play.state||{};
   const obj=(window.__director&&window.__director.objective)||ps.objective||'Walk north into Market Row & Soul & Steel';
   const city=window.__bibleGTACity?.audit?.()||{};
   el.innerHTML='<div class="pps-row"><span>🎯 <b>Active Objective</b><br>'+esc(obj)+'</span></div>'+
     '<div class="pps-row"><span>⭐ Respect: <b>'+(city.respect??25)+'</b> · Turf Stores: <b>'+((city.ownedStores||[]).length)+'/5</b></span></div>'+
     '<div class="pps-row"><span>🔫 Need Iron or Ammo?</span><button class="pps-btn" id="pps-m-guns">Soul &amp; Steel</button></div>'+
     '<div class="pps-row"><span>🏗️ Build Barracks / Turf?</span><button class="pps-btn" id="pps-m-bld">Press B / Build</button></div>';
   const gBtn=el.querySelector('#pps-m-guns'); if(gBtn)gBtn.onclick=()=>openApp('gunstore');
   const bBtn=el.querySelector('#pps-m-bld'); if(bBtn)bBtn.onclick=()=>{phone.classList.remove('pce-open');window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',key:'b',bubbles:true}));};
 }
 // app taps: route to existing pages; render truth pages
 function openApp(id){
   if(id==='contacts')renderContacts(); if(id==='wallet')renderWallet();
   if(id==='settings')renderSettings(); if(id==='missions')renderMissionsLive();
   if(id==='gunstore'&&window.__ammoStore?.render)window.__ammoStore.render();
   if(id==='msgs'){unread=0;notes.forEach(n=>n.read=true);saveNotes();}
   const target=id==='market'&&!phone.querySelector('[data-page="market"]')?'store':id;
   if(window.__pceShowApp)window.__pceShowApp(target);
   const t=phone.querySelector('#pce-ph-pagetitle');
   const a=APPS.find(x=>x[0]===id); if(t&&a)t.textContent=a[1]+' '+a[2];
   refresh();
 }
 phone.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.pps-app');
   if(b&&phone.contains(b))openApp(b.dataset.app);});
 widget.addEventListener('click',()=>openApp('missions'));
 function renderContacts(){
   const el=document.getElementById('pps-contacts'); if(!el)return;
   const cast=[['Rosa','Soul & Steel counter'],['Mira','Deal customer'],['Dev','Deal customer'],['Saya','Deal customer']];
   el.innerHTML=cast.map(([n,r])=>'<div class="pps-row"><span>👤 <b>'+n+'</b><br><small>'+r+'</small></span>'+
     '<button class="pps-btn" data-text="'+n+'">Text</button></div>').join('')+
     '<p>Meet people in the world — they land here.</p>';
   el.querySelectorAll('[data-text]').forEach(b=>b.onclick=()=>{notify('Hey — it\'s '+b.dataset.text+'. Find me in the city.','msg',b.dataset.text);openApp('msgs');});
 }
 function renderWallet(){
   const el=document.getElementById('pps-wallet'); if(!el)return;
   const w=window.__cplWallet;
   el.innerHTML='<div class="pps-row"><span>💵 Cash (one wallet)</span><b>'+(w?'$'+w.get():'—')+'</b></div>'+
     notes.filter(n=>/\$/.test(n.text)).slice(0,10).map(n=>'<div class="pps-row"><span>'+esc(n.text)+'</span></div>').join('')+
     '<p>Every earn/spend lands in Messages + here.</p>';
 }
 function renderSettings(){
   const el=document.getElementById('pps-settings'); if(!el||el.dataset.done)return; el.dataset.done=1;
   el.innerHTML='<div class="pps-row"><span>🔠 Phone text size</span><span>'+
     '<button class="pps-btn" id="pps-font-dn">A-</button> <button class="pps-btn" id="pps-font-up">A+</button></span></div>'+
     '<div class="pps-row"><span>⌨️ Move WASD/click · Fire hold/click · E talk · R reload · P phone</span></div>';
   let s=parseFloat(localStorage.getItem('cpl-phone-scale')||'1');
   const apply=()=>{phone.style.fontSize=(16*s)+'px';localStorage.setItem('cpl-phone-scale',s);};
   el.querySelector('#pps-font-up').onclick=()=>{s=Math.min(2,s+.15);apply();};
   el.querySelector('#pps-font-dn').onclick=()=>{s=Math.max(.75,s-.15);apply();}; apply();
 }
 const snap=document.getElementById('pps-snap');
 if(snap)snap.onclick=()=>{const cv=document.querySelector('canvas');const g=document.getElementById('pps-gallery');
   try{const img=document.createElement('img');img.src=cv.toDataURL('image/png');
     img.style.cssText='width:100%;border-radius:16px;margin-top:10px';g.prepend(img);
     notify('Photo saved to gallery','camera','Camera');}
   catch(e){notify('Camera could not capture this frame','camera','Camera');}};
 // slice2: one notify()
 const peek=document.createElement('button'); peek.id='pps-peek'; document.body.appendChild(peek);
 let peekTimer=null;
 function notify(text,kind,from){
   text=String(text||'').trim(); if(!text)return false;
   const msgsVisible=!locked&&phone.classList.contains('pce-open')&&
     phone.querySelector('.pce-ph-page[data-page="msgs"].pce-on');
   const n={text,kind:kind||'msg',from:from||'Pink Cloud',t:Date.now(),read:!!msgsVisible};
   notes.unshift(n); notes.length=Math.min(notes.length,60);
   saveNotes();
   const msgs=phone.querySelector('#pce-ph-msgs');
   if(msgs){const empty=msgs.querySelector('.pce-ph-empty'); if(empty)empty.remove();
     const d=document.createElement('div');d.className='pce-ph-msg';
     d.innerHTML='<small>'+esc(n.from)+' · '+fmtClock()+'</small>';d.appendChild(document.createTextNode(text));
     msgs.insertBefore(d,msgs.firstChild);}
   if(!n.read)unread++;
   if(!phone.classList.contains('pce-open')){
     peek.textContent='💬 '+n.from+': '+text.slice(0,70); peek.style.display='block';
     clearTimeout(peekTimer); peekTimer=setTimeout(()=>peek.style.display='none',4000);}
   refresh(); return true;
 }
 peek.onclick=()=>{peek.style.display='none'; if(btn)btn.click(); setTimeout(()=>{unlock();openApp('msgs');},60);};
 window.__pinkNotify=notify;
 window.addEventListener('cpl:notify',e=>{const d=e.detail||{};notify(d.text||d,d.kind,d.from);});
 const registry={};
 const api={registerApp(a){if(a&&a.id)registry[a.id]=a;return a;},apps:APPS,notify,openApp,unlock,showLock,lock:showLock,refresh,
   locked:()=>locked,unread:()=>unread,notes:()=>notes.slice()};
 window.__pinkPhone=api; window.__pinkPhoneShell=api;
 refresh(); setInterval(refresh,1000);
 return api;
}
export default installPhoneShell;
