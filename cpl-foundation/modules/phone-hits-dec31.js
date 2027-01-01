// phone-hits-dec31.js — Betty Dec 31: HIT contracts (Pope: "missions there
// should be hits"). Bosses text you contracts on rival captains/soldiers.
// Proof is real gameplay: kills (playable state.kills delta) landed inside
// the target zone — no fake complete button. Payout: cash to ONE wallet +
// giver-faction currency/plushies (Soul Collection hook if present, else
// recorded in cpl-hits-v1 ledger). Evidence heat: Face/Camera/Gun icons
// rise with witnessed kills, decay over time, cut payout if you get sloppy.
// Large bold, buttons >=52px, no rAF (2s interval), zoom untouched.

export const HIT_BOARD = [
 { id:'hit-vex-teal', giver:'Vex', giverFaction:'receipts', face:'🧾',
   target:'Teal harbor captain', targetFaction:'teal', zone:{x:0,z:-60,r:55,label:'War Block'},
   need:3, cash:450, currency:{id:'receipts',name:'Receipts pages',amt:12},
   line:'Teal captain is taxing my collectors. Drop his crew at the War Block. Quiet pays better.' },
 { id:'hit-sable-rcpt', giver:'Sable', giverFaction:'teal', face:'👑',
   target:'Receipts dock collector', targetFaction:'receipts', zone:{x:42,z:28,r:50,label:'Library steps'},
   need:3, cash:420, currency:{id:'teal',name:'Teal crowns',amt:12},
   line:'Vex sent a collector to my steps. Send him back in a bag — his crew too.' },
 { id:'hit-facets-police', giver:'The Six', giverFaction:'facets222', face:'💎',
   target:'Neon Citadel patrol', targetFaction:'police', zone:{x:21,z:33,r:50,label:'Soul & Steel corner'},
   need:2, cash:600, currency:{id:'facets222',name:'Facet shards',amt:8},
   line:'The patrol keeps filming our drops. Make the corner forget. Cameras count double.' },
 { id:'hit-rosa-ember', giver:'Rosa', giverFaction:'pink', face:'🌸',
   target:'Ember Works arson crew', targetFaction:'ember', zone:{x:0,z:49,r:50,label:'Market Row'},
   need:4, cash:380, currency:{id:'pink',name:'Pink Poison plushies',amt:2},
   line:'They tried to burn a stall, baby. Market Row stays pink. Handle it.' },
 { id:'hit-nori-facets', giver:'Captain Nori', giverFaction:'police', face:'🚔',
   target:'Facet hype runner', targetFaction:'facets222', zone:{x:0,z:6,r:60,label:'Pink Cloud edge'},
   need:2, cash:350, currency:{id:'police',name:'Citation credits',amt:6},
   line:'Off the record: the runner is moving product past my checkpoint. Off the record.' },
];

// ---- pure engine (node-testable) ----
export function createHitsEngine({ wallet, storage, now=()=>Date.now(), creditCurrency=null }={}){
  let S={v:1,active:null,done:{},evidence:{face:0,camera:0,gun:0},ledger:[],currency:{}};
  try{const raw=storage&&storage.getItem('cpl-hits-v1'); if(raw)S={...S,...JSON.parse(raw)};}catch(e){}
  const save=()=>{try{storage&&storage.setItem('cpl-hits-v1',JSON.stringify(S));}catch(e){}};
  const evidenceTotal=()=>S.evidence.face+S.evidence.camera+S.evidence.gun;
  function accept(id,killsNow){
    const c=HIT_BOARD.find(x=>x.id===id); if(!c)return{ok:false,why:'no contract'};
    if(S.active)return{ok:false,why:'finish/abandon current hit first'};
    if(S.done[id]&&now()-S.done[id]<3600000)return{ok:false,why:'boss cooling off — 1h'};
    S.active={id,startKills:killsNow||0,zoneKills:0,acceptedAt:now(),witnessed:0};
    save(); return{ok:true,contract:c};
  }
  function abandon(){ if(!S.active)return{ok:false}; const id=S.active.id; S.active=null; save(); return{ok:true,id}; }
  // call on each observed kill: {inZone:bool, witnessed:bool, camera:bool}
  function onKill(k={}){
    if(k.witnessed){S.evidence.face=Math.min(5,S.evidence.face+1);
      if(k.camera)S.evidence.camera=Math.min(5,S.evidence.camera+1);
      S.evidence.gun=Math.min(5,S.evidence.gun+1);}
    if(!S.active){save();return{ok:false,why:'no active hit',evidence:evidenceTotal()};}
    if(!k.inZone){save();return{ok:true,counted:false,evidence:evidenceTotal()};}
    S.active.zoneKills++; if(k.witnessed)S.active.witnessed++;
    const c=HIT_BOARD.find(x=>x.id===S.active.id);
    if(S.active.zoneKills>=c.need)return complete(c);
    save(); return{ok:true,counted:true,progress:S.active.zoneKills,need:c.need,evidence:evidenceTotal()};
  }
  function complete(c){
    const sloppy=S.active.witnessed, cut=Math.min(0.5,sloppy*0.1);
    const cash=Math.round(c.cash*(1-cut));
    if(wallet&&cash>0)wallet.add(cash,'hit '+c.id);
    let credited=false;
    if(creditCurrency){try{credited=!!creditCurrency(c.currency.id,c.currency.amt,'hit '+c.id);}catch(e){}}
    if(!credited)S.currency[c.currency.id]=(S.currency[c.currency.id]||0)+c.currency.amt;
    S.ledger.unshift({t:now(),id:c.id,cash,currency:c.currency,witnessed:sloppy,cut});
    S.done[c.id]=now(); S.active=null; save();
    return{ok:true,completed:true,contract:c,cash,cut,currency:c.currency,evidence:evidenceTotal()};
  }
  function decayEvidence(){for(const k of Object.keys(S.evidence))S.evidence[k]=Math.max(0,S.evidence[k]-1);save();return evidenceTotal();}
  return{accept,abandon,onKill,decayEvidence,evidence:()=>({...S.evidence,total:evidenceTotal()}),
    active:()=>S.active?{...S.active,contract:HIT_BOARD.find(x=>x.id===S.active.id)}:null,
    board:()=>HIT_BOARD.map(c=>({...c,cooling:!!(S.done[c.id]&&now()-S.done[c.id]<3600000)})),
    state:()=>JSON.parse(JSON.stringify(S))};
}

const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function installPhoneHits(){
  if(typeof document==='undefined'||window.__pinkHits)return window.__pinkHits||null;
  const phone=document.getElementById('pce-phone'); if(!phone)return null;
  const appview=phone.querySelector('#pce-ph-appview'); if(!appview)return null;
  const liveWallet={add:(n,r)=>window.__cplWallet?window.__cplWallet.add(n,r):0,
                    spend:(n,r)=>window.__cplWallet?window.__cplWallet.spend(n,r):false};
  const credit=(id,amt,why)=>{
    const sc=window.__soulCollection||window.__factionCurrency;
    if(sc&&sc.credit){sc.credit(id,amt,why);return true;}
    if(sc&&sc.add){sc.add(id,amt,why);return true;} return false;};
  const eng=createHitsEngine({wallet:liveWallet,storage:window.localStorage,creditCurrency:credit});
  let page=phone.querySelector('.pce-ph-page[data-page="hits"]');
  if(!page){page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='hits';appview.appendChild(page);}
  const css=document.createElement('style');css.id='pink-hits-css';
  css.textContent=`.ph{font:800 16px/1.45 system-ui;color:#fff}.ph h3{font:900 24px system-ui;margin:4px 0}
   .ph-card{background:rgba(255,255,255,.1);border-radius:18px;padding:12px;margin:8px 0}
   .ph-btn{width:100%;min-height:52px;border-radius:14px;border:2px solid #fff;cursor:pointer;margin-top:8px;
     font:900 16px system-ui;color:#fff;background:linear-gradient(145deg,#ff3344,#7f1d3d)}
   .ph-btn.alt{background:linear-gradient(145deg,#5aa2ff,#1450b4)} .ph small{opacity:.85;font-weight:700}`;
  document.head.appendChild(css);
  const notify=(t,from)=>{if(window.__pinkNotify)window.__pinkNotify(t,'hit',from);};
  const killsNow=()=>{const s=(window.__playableApp||{}).state||{};return s.kills||0;};
  const playerPos=()=>{const p=window.CPL_FOUNDATION&&window.CPL_FOUNDATION.player;
    return p&&p.position?p.position:null;};
  function render(){
    const a=eng.active(), ev=eng.evidence();
    let h='<div class="ph"><h3>🎯 Hits</h3><div class="ph-card">Evidence: '+
      '👤'.repeat(ev.face)+'📷'.repeat(ev.camera)+'🔫'.repeat(ev.gun)+
      (ev.total?'':' clean')+'<br><small>Witnessed kills raise evidence and cut payout 10% each (max -50%). Evidence cools over time.</small></div>';
    if(a){const c=a.contract;
      h+='<div class="ph-card"><b>'+c.face+' ACTIVE: '+esc(c.target)+'</b><br>📍 '+esc(c.zone.label)+
        ' ('+c.zone.x+','+c.zone.z+')<br>☠ Zone kills '+a.zoneKills+' / '+c.need+
        '<br>💵 $'+c.cash+' + '+c.currency.amt+' '+esc(c.currency.name)+
        '<button class="ph-btn alt" data-abandon="1">Abandon contract</button></div>';
    }
    for(const c of eng.board()){
      h+='<div class="ph-card"><b>'+c.face+' '+esc(c.giver)+' → '+esc(c.target)+'</b><br>'+
        '<small>"'+esc(c.line)+'"</small><br>📍 '+esc(c.zone.label)+' · ☠ '+c.need+
        ' zone kills<br>💵 $'+c.cash+' + '+c.currency.amt+' '+esc(c.currency.name)+
        (c.cooling?'<br><small>⏳ Boss cooling off</small>':
          a?'':'<button class="ph-btn" data-accept="'+c.id+'">Accept hit</button>')+'</div>';
    }
    h+='</div>'; page.innerHTML=h;
    page.querySelectorAll('[data-accept]').forEach(b=>b.onclick=()=>{
      const r=eng.accept(b.dataset.accept,killsNow());
      if(r.ok)notify('Contract accepted: '+r.contract.target+' @ '+r.contract.zone.label,r.contract.giver);
      else notify(r.why,'Hits'); render();});
    const ab=page.querySelector('[data-abandon]');
    if(ab)ab.onclick=()=>{eng.abandon();notify('Contract abandoned. Boss noticed.','Hits');render();};
  }
  // home entry button under widget (grid is fixed 12 — hits lives in Missions flow)
  const home=phone.querySelector('#pce-ph-home');
  if(home&&!document.getElementById('ph-open')){
    const b=document.createElement('button');b.id='ph-open';b.className='pps-widget';
    b.innerHTML='🎯 Hits — boss contracts';b.style.width='100%';
    b.onclick=()=>{render();if(window.__pceShowApp)window.__pceShowApp('hits');
      const t=phone.querySelector('#pce-ph-pagetitle');if(t)t.textContent='🎯 Hits';};
    const grid=phone.querySelector('#pps-grid'); if(grid)home.insertBefore(b,grid); else home.appendChild(b);
  }
  if(window.__pinkPhone&&window.__pinkPhone.registerApp)
    window.__pinkPhone.registerApp({id:'hits',render});
  // real proof loop: kills delta + player inside target zone
  let lastKills=killsNow(), tickN=0;
  setInterval(()=>{
    tickN++; if(tickN%30===0)eng.decayEvidence();
    const k=killsNow(), a=eng.active();
    if(k>lastKills){
      const pos=playerPos();
      for(let i=0;i<k-lastKills;i++){
        let inZone=false;
        if(a&&pos){const z=a.contract.zone;inZone=Math.hypot(pos.x-z.x,pos.z-z.z)<=z.r;}
        const heat=((window.__playableApp||{}).state||{}).heat||0;
        const r=eng.onKill({inZone,witnessed:heat>0.5,camera:heat>2});
        if(r.completed)notify('Hit complete: +$'+r.cash+' + '+r.currency.amt+' '+r.currency.name+
          (r.cut?' (evidence cut '+Math.round(r.cut*100)+'%)':''),r.contract.giver);
        else if(r.counted)notify('Target crew down '+r.progress+'/'+r.need,'Hits');
      }
      render();
    }
    lastKills=k;
  },2000);
  addEventListener('cpl:kill',e=>{const d=e.detail||{};
    if(d.faction||d.name)render();});
  render();
  window.__pinkHits={engine:eng,render,board:eng.board,active:eng.active,evidence:eng.evidence};
  return window.__pinkHits;
}
export default installPhoneHits;
