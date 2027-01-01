// phone-contacts-dec31.js — Betty Dec 31: somebody on the phone.
// Contacts/calls v1 + Messages threads with memory (phone-ui-rescue slice 3,
// slice 2 threads). Rosa/Mira/Dev/Saya/Papa AGM: faces, call sheet with
// subtitle + choice chips, text threads + reply chips, trust memory,
// incoming texts/calls tied to deal/mission events. Persisted
// cpl-contacts-v1. Additive; registers into __pinkPhone; notify via
// __pinkNotify; large bold real-phone feel; zoom untouched; no rAF.
const CAST=[
 {id:'rosa',name:'Rosa',role:'Soul & Steel counter',place:'Soul & Steel (21,33)',grad:'#ff5fa2,#7f1d3d',face:'🌹',
  hello:'Rosa here. Counter is open — guns, ammo, no funny business in my shop.',
  lines:['You need steel, you come to me first. I remember who pays clean.',
   'Word travels. Keep my corner quiet and I keep your price right.',
   'New stock talk later. Bring cash, bring manners.'],
  call:'Rosa. Talk quick, counter is busy.'},
 {id:'mira',name:'Mira',role:'Deal customer',place:'Market Row (0,49)',grad:'#2ee6c8,#0e8f7d',face:'🦋',
  hello:'Mira 💬 I buy Pink Poison variants. Fair price, fast meet, no drama.',
  lines:['That last batch moved quick. My people asked for more.',
   'Meet me Market Row when you got stock. Cash ready.',
   'Do not bring heat to the meet. I walk if it smells wrong.'],
  call:'Mira. You got stock or you just talking?'},
 {id:'dev',name:'Dev',role:'Deal customer',place:'Soul & Steel corner (21,33)',grad:'#4488ff,#123a8f',face:'🦊',
  hello:'Dev. Spike variants, that is my lane. Name your price, I might beat it.',
  lines:['I pay for quality. Cheap copies get you blocked.',
   'Corner by Soul & Steel. Come correct.',
   'Mira talks too much. I pay faster.'],
  call:'Dev speaking. Make it worth my time.'},
 {id:'saya',name:'Saya',role:'Deal customer',place:'CPL Library steps (42,28)',grad:'#aa77ff,#5a189a',face:'🦉',
  hello:'Saya. Drippy variants, Library steps. Quiet deals, good money.',
  lines:['The Library sees everything. So do I.',
   'Three at a time is my rhythm. Keep it steady.',
   'Trust is the currency. Cash is just paper.'],
  call:'Saya. Quiet line. Speak.'},
 {id:'papa',name:'Papa AGM',role:'PLT elder',place:'Pink Cloud',grad:'#ffd23f,#b8860b',face:'👑',
  hello:'Papa AGM. Profit, Love, Tax — in that order, every move.',
  lines:['First money is a seed. Do not eat the seed.',
   'A name written down is a debt or a crown. Choose.',
   'The block remembers. Make it remember you right.'],
  call:'Papa AGM. Sit down in your mind and listen.'}];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function installPhoneContacts(){
 if(typeof document==='undefined'||window.__pinkContacts) return window.__pinkContacts;
 const phone=document.getElementById('pce-phone'); if(!phone) return null;
 let S={threads:{},rel:{},met:{},calls:[]};
 try{const s=JSON.parse(localStorage.getItem('cpl-contacts-v1')||'null'); if(s)S=Object.assign(S,s);}catch(e){}
 const save=()=>{try{localStorage.setItem('cpl-contacts-v1',JSON.stringify(S));}catch(e){}};
 CAST.forEach(c=>{S.met[c.id]=S.met[c.id]||Date.now(); S.rel[c.id]=S.rel[c.id]||{trust:1,deals:0,last:''};
   if(!S.threads[c.id])S.threads[c.id]=[{from:c.id,text:c.hello,t:Date.now()}];});
 save();
 const css=document.createElement('style'); css.id='pink-contacts-css';
 css.textContent=`
 .pc-face{width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:30px;color:#fff;border:2.5px solid #fff;flex:none;position:relative}
 .pc-face b{position:absolute;bottom:-4px;right:-4px;background:#14081a;border:2px solid #fff;border-radius:999px;
  font:900 11px system-ui;padding:1px 6px}
 .pc-card{display:flex;gap:12px;align-items:center;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.3);
  border-radius:20px;padding:12px;margin:10px 0;color:#fff;font:700 16px/1.4 system-ui}
 .pc-card h4{margin:0;font:900 19px system-ui}.pc-card small{opacity:.9}
 .pc-btns{display:flex;gap:8px;margin-left:auto;flex:none}
 .pc-btn{background:linear-gradient(145deg,#2ee66b,#0e8f4d);color:#fff;border:2px solid #fff;border-radius:14px;
  min-width:54px;min-height:54px;font:900 20px system-ui;cursor:pointer}
 .pc-btn.txt{background:linear-gradient(145deg,#ff5fa2,#b5179e)}
 .pc-thread-head{display:flex;gap:10px;align-items:center;color:#fff;font:900 19px system-ui;margin:6px 0 12px}
 .pc-bub{max-width:82%;padding:11px 14px;border-radius:20px;margin:7px 0;font:700 16px/1.4 system-ui;clear:both}
 .pc-bub.them{background:rgba(255,255,255,.92);color:#14081a;float:left;border-bottom-left-radius:6px}
 .pc-bub.me{background:linear-gradient(145deg,#ff5fa2,#b5179e);color:#fff;float:right;border-bottom-right-radius:6px}
 .pc-bub small{display:block;font:800 11px system-ui;opacity:.65}
 .pc-chips{display:flex;flex-wrap:wrap;gap:8px;clear:both;padding-top:10px}
 .pc-chip{background:rgba(20,8,26,.85);color:#fff;border:2px solid #2ee6c8;border-radius:999px;
  padding:12px 16px;font:900 15px system-ui;cursor:pointer;min-height:52px}
 #pc-call{position:absolute;inset:0;z-index:9;display:none;flex-direction:column;align-items:center;
  padding:70px 20px 30px;text-align:center;color:#fff;border-radius:44px 0 0 44px;
  background:radial-gradient(100% 50% at 50% 0%,#ff5fa2aa,transparent 60%),linear-gradient(170deg,#1c0a26,#07030d)}
 #pc-call.on{display:flex}.pc-call-face{width:118px;height:118px;border-radius:50%;font-size:62px;
  display:flex;align-items:center;justify-content:center;border:3px solid #fff;margin:14px 0}
 .pc-sub{background:rgba(0,0,0,.65);border-radius:14px;padding:12px 16px;font:800 18px/1.45 system-ui;margin:12px 0}
 .pc-call-btns{display:flex;gap:26px;margin-top:auto}
 .pc-round{width:72px;height:72px;border-radius:50%;border:3px solid #fff;font-size:30px;cursor:pointer;color:#fff}
 .pc-answer{background:#16a34a}.pc-decline{background:#dc2626}
 .pc-trust{font:900 13px system-ui;color:#ffd7ea}`;
 document.head.appendChild(css);
 const byId=id=>CAST.find(c=>c.id===id);
 const clock=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 function pushMsg(id,text,me){S.threads[id].push({from:me?'me':id,text,t:Date.now()});
   S.threads[id]=S.threads[id].slice(-60); save();}
 function incoming(id,text,call){
   const c=byId(id); if(!c)return;
   pushMsg(id,text,false); S.rel[id].last=text;
   if(window.__pinkNotify)window.__pinkNotify(text,call?'call':'msg',c.name);
   if(call)ring(c,text);
   renderContacts(); if(openThreadId===id)renderThread(id); save();
 }
 // --- Contacts page ---
 function page(id){return phone.querySelector('.pce-ph-page[data-page="'+id+'"]');}
 function renderContacts(){
   const p=page('contacts'); if(!p)return;
   p.innerHTML='<div class="pps-pagebox"><h3 style="color:#fff;font:900 22px system-ui;margin:4px 0">👥 Contacts</h3>'+
    CAST.map(c=>{const r=S.rel[c.id];const last=S.threads[c.id].slice(-1)[0];
     return '<div class="pc-card"><div class="pc-face" style="background:linear-gradient(145deg,'+c.grad+')">'+c.face+
      '<b>'+esc(c.name.split(' ').map(w=>w[0]).join(''))+'</b></div><div><h4>'+esc(c.name)+'</h4>'+
      '<small>'+esc(c.role)+' · '+esc(c.place)+'</small><br><span class="pc-trust">Trust '+'♥'.repeat(Math.min(5,r.trust))+
      (r.deals?' · '+r.deals+' deal'+(r.deals>1?'s':''):'')+'</span><br><small>'+esc(last?last.text.slice(0,52):'')+'</small></div>'+
      '<div class="pc-btns"><button class="pc-btn" data-call="'+c.id+'" aria-label="Call '+esc(c.name)+'">📞</button>'+
      '<button class="pc-btn txt" data-thread="'+c.id+'" aria-label="Text '+esc(c.name)+'">💬</button></div></div>';}).join('')+
    '<p style="color:#fff;font:700 15px system-ui">Meet people in the world — they land here and remember you.</p></div>';
   p.querySelectorAll('[data-call]').forEach(b=>b.onclick=()=>outgoing(byId(b.dataset.call)));
   p.querySelectorAll('[data-thread]').forEach(b=>b.onclick=()=>openThread(b.dataset.thread));
 }
 // --- Messages: thread list + thread view ---
 let openThreadId=null;
 function renderMsgList(){
   const p=page('msgs'); if(!p)return; openThreadId=null;
   p.innerHTML='<div class="pps-pagebox"><h3 style="color:#fff;font:900 22px system-ui;margin:4px 0">💬 Messages</h3>'+
    CAST.map(c=>{const last=S.threads[c.id].slice(-1)[0];
     return '<button class="pc-card" data-thread="'+c.id+'" style="width:100%;text-align:left;cursor:pointer">'+
      '<div class="pc-face" style="background:linear-gradient(145deg,'+c.grad+')">'+c.face+'</div>'+
      '<div><h4>'+esc(c.name)+'</h4><small>'+esc(last?(last.from==='me'?'You: ':'')+last.text.slice(0,56):'')+
      '</small></div><span style="margin-left:auto;font:800 12px system-ui">'+(last?clock(last.t):'')+'</span></button>';}).join('')+
    '<div id="pc-system-notes"></div></div>';
   p.querySelectorAll('[data-thread]').forEach(b=>b.onclick=()=>openThread(b.dataset.thread));
 }
 const CHIPS=[['On my way','Good. I will be watching for you.'],
  ['Name your price','Fair price, fast cash. Do not lowball me twice.'],
  ['Not today','Understood. The door stays open — do not make me close it.'],
  ['Any work for me?','There is always work. Check Missions, then come see me.']];
 function renderThread(id){
   const p=page('msgs'); if(!p)return; const c=byId(id); openThreadId=id;
   p.innerHTML='<div class="pps-pagebox"><div class="pc-thread-head">'+
    '<button class="pc-chip" id="pc-back">‹ Messages</button>'+
    '<div class="pc-face" style="width:46px;height:46px;font-size:24px;background:linear-gradient(145deg,'+c.grad+')">'+c.face+'</div>'+
    esc(c.name)+'<button class="pc-btn" id="pc-thread-call" style="margin-left:auto">📞</button></div>'+
    S.threads[id].map(m=>'<div class="pc-bub '+(m.from==='me'?'me':'them')+'"><small>'+
      (m.from==='me'?'You':esc(c.name))+' · '+clock(m.t)+'</small>'+esc(m.text)+'</div>').join('')+
    '<div class="pc-chips">'+CHIPS.map((ch,i)=>'<button class="pc-chip" data-chip="'+i+'">'+esc(ch[0])+'</button>').join('')+'</div></div>';
   p.querySelector('#pc-back').onclick=renderMsgList;
   p.querySelector('#pc-thread-call').onclick=()=>outgoing(c);
   p.querySelectorAll('[data-chip]').forEach(b=>b.onclick=()=>{
     const [mine,theirs]=CHIPS[+b.dataset.chip];
     pushMsg(id,mine,true); S.rel[id].trust=Math.min(5,S.rel[id].trust+(mine==='Not today'?0:1)); save();
     renderThread(id);
     setTimeout(()=>incoming(id,theirs),1400);});
   p.scrollTop=p.scrollHeight;
 }
 function openThread(id){
   if(window.__pinkPhone)window.__pinkPhone.openApp('msgs');
   renderThread(id);
 }
 // --- Calls: ring sheet, answer/decline, subtitle + choice chips ---
 const callEl=document.createElement('div'); callEl.id='pc-call'; phone.appendChild(callEl);
 let callTimer=null;
 function ring(c,line){
   callEl.innerHTML='<div style="font:800 16px system-ui">📱 Pink Cloud · incoming call</div>'+
    '<div class="pc-call-face" style="background:linear-gradient(145deg,'+c.grad+')">'+c.face+'</div>'+
    '<div style="font:900 30px system-ui">'+esc(c.name)+'</div><div>'+esc(c.role)+'</div>'+
    '<div class="pc-call-btns"><button class="pc-round pc-decline" id="pc-no">📵</button>'+
    '<button class="pc-round pc-answer" id="pc-yes">📞</button></div>';
   callEl.classList.add('on');
   if(navigator.vibrate)navigator.vibrate([200,100,200]);
   callEl.querySelector('#pc-no').onclick=()=>{endCall();incoming(c.id,'Missed call from '+c.name+'. Text me back.');};
   callEl.querySelector('#pc-yes').onclick=()=>inCall(c,line||c.call);
   clearTimeout(callTimer); callTimer=setTimeout(()=>{if(callEl.classList.contains('on')){
     endCall(); incoming(c.id,'Missed call from '+c.name+'.');}},25000);
 }
 function outgoing(c){
   if(window.__pinkPhone){/* phone already open */}
   callEl.innerHTML='<div style="font:800 16px system-ui">📱 calling…</div>'+
    '<div class="pc-call-face" style="background:linear-gradient(145deg,'+c.grad+')">'+c.face+'</div>'+
    '<div style="font:900 30px system-ui">'+esc(c.name)+'</div>';
   callEl.classList.add('on');
   setTimeout(()=>inCall(c,c.call),1200);
 }
 function inCall(c,line){
   clearTimeout(callTimer); S.calls.push({id:c.id,t:Date.now()}); save();
   callEl.innerHTML='<div class="pc-call-face" style="background:linear-gradient(145deg,'+c.grad+')">'+c.face+'</div>'+
    '<div style="font:900 28px system-ui">'+esc(c.name)+'</div>'+
    '<div class="pc-sub"><b>'+esc(c.name)+':</b> “'+esc(line)+'”</div>'+
    '<div class="pc-chips" style="justify-content:center">'+
    ['I hear you','Meet me in the city','Later'].map((t,i)=>'<button class="pc-chip" data-say="'+i+'">'+t+'</button>').join('')+'</div>'+
    '<div class="pc-call-btns"><button class="pc-round pc-decline" id="pc-end">📵</button></div>';
   callEl.querySelector('#pc-end').onclick=endCall;
   callEl.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>{
     const replies=['Good. Then we understand each other.','Done. Find me — '+c.place+'.','Later then. Do not forget me.'];
     pushMsg(c.id,'📞 Call: '+line,false); S.rel[c.id].trust=Math.min(5,S.rel[c.id].trust+1); save();
     inCallLine(c,replies[+b.dataset.say]);});
 }
 function inCallLine(c,line){
   const sub=callEl.querySelector('.pc-sub'); if(sub)sub.innerHTML='<b>'+esc(c.name)+':</b> “'+esc(line)+'”';
   const chips=callEl.querySelector('.pc-chips'); if(chips)chips.innerHTML='';
 }
 function endCall(){clearTimeout(callTimer);callEl.classList.remove('on');}
 // --- Event ties: deals + missions + notify kinds ---
 let lastDeals=null,lastObjective='';
 function pollEvents(){
   try{const d=JSON.parse(localStorage.getItem('cpl-deals-v1')||'null');
     if(d&&d.done){const total=Object.values(d.done).reduce((a,b)=>a+(+b||0),0);
       if(lastDeals!==null&&total>lastDeals){
         const who=Object.keys(d.done).sort((a,b)=>d.done[b]-d.done[a])[0];
         const c=CAST.find(x=>x.id===who)||byId('mira');
         S.rel[c.id].deals=d.done[who]||total; S.rel[c.id].trust=Math.min(5,S.rel[c.id].trust+1); save();
         incoming(c.id,'Deal done, cash clean. That is how trust is built. Next batch soon.');}
       lastDeals=total;}}catch(e){}
   const obj=(window.__director&&window.__director.objective)||'';
   if(obj&&obj!==lastObjective){if(lastObjective)incoming('papa','New move on the board: '+String(obj).slice(0,90));
     lastObjective=obj;}
 }
 window.addEventListener('cpl:deal',e=>{const d=e.detail||{};
   incoming(d.from&&byId(d.from)?d.from:'mira',d.text||'Deal update — check Messages.');});
 window.addEventListener('cpl:mission',e=>{const d=e.detail||{};
   incoming(d.from&&byId(d.from)?d.from:'papa',d.text||('Mission: '+(d.title||'new work on the board.')));});
 window.addEventListener('cpl:call',e=>{const d=e.detail||{};
   const c=byId(d.from)||byId('rosa'); incoming(c.id,d.text||c.call,true);});
 // first check-in so somebody is on the phone early (once per session)
 setTimeout(()=>{if(!sessionStorage.getItem('pc-hello')){sessionStorage.setItem('pc-hello','1');
   incoming('rosa','You awake? Counter open. Come see me when you need steel — or work.');}},45000);
 // render on app open (shell routes; we paint our pages)
 phone.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.pps-app');
   if(!b)return; if(b.dataset.app==='contacts')setTimeout(renderContacts,30);
   if(b.dataset.app==='msgs')setTimeout(()=>{if(!openThreadId)renderMsgList();},30);});
 renderContacts(); renderMsgList(); pollEvents(); setInterval(pollEvents,3000);
 const api={cast:CAST,state:()=>S,incoming,openThread,call:id=>outgoing(byId(id)),
   ring:id=>{const c=byId(id);incoming(id,c.call,true);},renderContacts,renderMsgList};
 if(window.__pinkPhone&&window.__pinkPhone.registerApp){
   window.__pinkPhone.registerApp({id:'contacts',render:renderContacts});
   window.__pinkPhone.registerApp({id:'msgs',render:renderMsgList});}
 window.__pinkContacts=api; return api;
}
export default installPhoneContacts;
