// rpg-soul-dec31.js — Betty Dec 31: RPG system, visible slice (Pope:
// "Where the RPG system"). Audit: no XP/level/perk system existed anywhere
// in foundation (grep __xp/__level/__perk = empty) — this is the first, built
// on real hooks only: cpl:kill events, deal completions (cpl-deals-v1 done
// totals), cpl:mission-claimed, hit completions (cpl-hits-v1 done keys).
// Stats are PLT — Profit / Love / Tax. Level/XP bar HUD always visible
// (slim, clean-screen law), Soul app on phone: stats, skill points, perk
// tree. Level-up = notify + cash to ONE wallet. Large bold, >=52px, no rAF.

export const XP_AWARDS = { kill:10, loot:5, deal:40, mission:80, hit:100 };
export const xpNeed = level => Math.round(100 * Math.pow(level, 1.35)); // xp to go level -> level+1
export function levelFor(xp){ let lv=1, rest=xp; while(rest>=xpNeed(lv)){ rest-=xpNeed(lv); lv++; } return {level:lv, into:rest, need:xpNeed(lv)}; }

export const PERKS = [
 // Profit branch — money
 {id:'hustler', branch:'profit', tier:1, icon:'💵', name:'Hustler', desc:'+25% XP from deals', req:{profit:2}},
 {id:'broker',  branch:'profit', tier:2, icon:'📈', name:'Broker',  desc:'+25% XP from market & deals', req:{profit:4, perk:'hustler'}},
 {id:'empire',  branch:'profit', tier:3, icon:'👑', name:'Empire',  desc:'Level-up cash doubled', req:{profit:6, perk:'broker'}},
 // Love branch — souls
 {id:'collector', branch:'love', tier:1, icon:'🧸', name:'Soul Collector', desc:'+25% XP from loot & kills', req:{love:2}},
 {id:'heart',     branch:'love', tier:2, icon:'💗', name:'Big Heart',      desc:'+10% all XP', req:{love:4, perk:'collector'}},
 {id:'saint',     branch:'love', tier:3, icon:'😇', name:'Pink Saint',     desc:'+25% all XP, bosses notice you', req:{love:6, perk:'heart'}},
 // Tax branch — heat/evidence
 {id:'ghost',       branch:'tax', tier:1, icon:'👻', name:'Ghost',       desc:'+25% XP from hits', req:{tax:2}},
 {id:'cleanhands',  branch:'tax', tier:2, icon:'🧤', name:'Clean Hands', desc:'Evidence cools twice as fast', req:{tax:4, perk:'ghost'}},
 {id:'untouchable', branch:'tax', tier:3, icon:'🕶️', name:'Untouchable', desc:'+50% XP from hits & missions', req:{tax:6, perk:'cleanhands'}},
];

// ---- pure engine (node-testable) ----
export function createRpgEngine({ storage, now=()=>Date.now() }={}){
  let S={v:1,xp:0,alloc:{profit:0,love:0,tax:0},perks:[],counts:{kill:0,loot:0,deal:0,mission:0,hit:0},seen:{deals:0,hits:0},log:[]};
  try{const raw=storage&&storage.getItem('cpl-rpg-v1'); if(raw)S={...S,...JSON.parse(raw)};}catch(e){}
  const save=()=>{try{storage&&storage.setItem('cpl-rpg-v1',JSON.stringify(S));}catch(e){}};
  const has=id=>S.perks.includes(id);
  function xpMultiplier(source){
    let m=1+S.alloc.love*0.02; // Love stat: +2% all XP per point
    if(source==='deal'&&(has('hustler')||has('broker')))m*=1.25;
    if((source==='loot'||source==='kill')&&has('collector'))m*=1.25;
    if(source==='hit'&&has('ghost'))m*=1.25;
    if((source==='hit'||source==='mission')&&has('untouchable'))m*=1.5;
    if(has('heart'))m*=1.10;
    if(has('saint'))m*=1.25;
    return m;
  }
  function state(){
    const {level,into,need}=levelFor(S.xp);
    const earned=level-1, spent=S.alloc.profit+S.alloc.love+S.alloc.tax+S.perks.length;
    return {xp:S.xp,level,into,need,pct:Math.round(into/need*100),
      stats:{profit:1+S.alloc.profit,love:1+S.alloc.love,tax:1+S.alloc.tax},
      alloc:{...S.alloc},perks:[...S.perks],counts:{...S.counts},
      points:Math.max(0,earned-spent),log:S.log.slice(-8).reverse()};
  }
  function award(source, base){
    const amt=Math.max(1,Math.round((base??XP_AWARDS[source]??10)*xpMultiplier(source)));
    const before=levelFor(S.xp).level;
    S.xp+=amt; if(S.counts[source]!=null)S.counts[source]++;
    const after=levelFor(S.xp).level;
    S.log.push({t:now(),source,amt}); if(S.log.length>60)S.log=S.log.slice(-60);
    save();
    return {amt,source,leveled:after>before,level:after,levelsGained:after-before,...state()};
  }
  function allocate(stat){
    const st=state(); if(st.points<1)return{ok:false,why:'no skill points — level up'};
    if(!(stat in S.alloc))return{ok:false,why:'bad stat'};
    S.alloc[stat]++; save(); return{ok:true,...state()};
  }
  function buyPerk(id){
    const p=PERKS.find(x=>x.id===id); if(!p)return{ok:false,why:'no perk'};
    if(has(id))return{ok:false,why:'already owned'};
    const st=state(); if(st.points<1)return{ok:false,why:'no skill points — level up'};
    if(p.req.perk&&!has(p.req.perk))return{ok:false,why:'needs '+p.req.perk+' first'};
    for(const k of['profit','love','tax'])if(p.req[k]&&S.alloc[k]<p.req[k])
      return{ok:false,why:'needs '+p.req[k]+' points in '+k};
    S.perks.push(id); save(); return{ok:true,perk:p,...state()};
  }
  function respec(){ S.alloc={profit:0,love:0,tax:0}; S.perks=[]; save(); return{ok:true,...state()}; }
  // poll-based sources: pass current totals, award the delta once
  function syncTotals({dealsDone=0,hitsDone=0}={}){
    const out=[];
    if(dealsDone>S.seen.deals){const n=dealsDone-S.seen.deals; S.seen.deals=dealsDone; for(let i=0;i<n;i++)out.push(award('deal'));}
    else if(dealsDone<S.seen.deals)S.seen.deals=dealsDone;
    if(hitsDone>S.seen.hits){const n=hitsDone-S.seen.hits; S.seen.hits=hitsDone; for(let i=0;i<n;i++)out.push(award('hit'));}
    else if(hitsDone<S.seen.hits)S.seen.hits=hitsDone;
    save(); return out;
  }
  return {award,allocate,buyPerk,respec,state,syncTotals,has,xpMultiplier,
    modifiers:()=>({xpMult:xpMultiplier('kill'),evidenceDecay:has('cleanhands')?2:1,
      levelCashMult:has('empire')?2:1})};
}

// ---- browser install: HUD bar + Soul phone app ----
export function installRpgSoul(){
  if(typeof document==='undefined'||window.__rpgSoul) return window.__rpgSoul||null;
  const eng=createRpgEngine({storage:window.localStorage});
  const notify=(t)=>{ try{window.__pinkNotify&&window.__pinkNotify(t,'soul','✨ Soul');}catch(e){} };

  // HUD: slim XP bar + LV badge, bottom-center, always visible
  const hud=document.createElement('div'); hud.id='rpg-soul-hud';
  hud.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:65;'+
    'width:min(420px,72vw);pointer-events:none;font-family:system-ui,sans-serif;text-align:center';
  hud.innerHTML='<div id="rpg-lv" style="display:inline-block;background:rgba(5,6,12,.82);color:#ffd23f;'+
    'font:900 17px system-ui;padding:3px 14px;border-radius:999px;border:2px solid #ff5fa2;'+
    'text-shadow:0 2px 3px #000;margin-bottom:4px"></div>'+
    '<div style="height:12px;background:rgba(5,6,12,.82);border:2px solid #ff5fa2;border-radius:999px;overflow:hidden">'+
    '<div id="rpg-fill" style="height:100%;width:0%;background:linear-gradient(90deg,#ff5fa2,#ffd23f);transition:width .4s"></div></div>'+
    '<div id="rpg-gain" style="font:900 18px system-ui;color:#7dffd4;text-shadow:0 2px 3px #000;height:22px"></div>';
  document.body.appendChild(hud);
  if(window.__hudRegistry)window.__hudRegistry.register('rpg-soul-hud',hud,'persistent');
  const lvEl=hud.querySelector('#rpg-lv'), fill=hud.querySelector('#rpg-fill'), gain=hud.querySelector('#rpg-gain');
  let gainTimer=0;
  function paint(r){
    const st=r||eng.state();
    lvEl.textContent='✨ LV '+st.level+'  ·  '+st.into+'/'+st.need+' XP'+(st.points?'  ·  '+st.points+' pt to spend!':'');
    fill.style.width=st.pct+'%';
  }
  function onAward(r){
    paint(r);
    gain.textContent='+'+r.amt+' XP · '+r.source;
    clearTimeout(gainTimer); gainTimer=setTimeout(()=>gain.textContent='',2200);
    if(r.leveled){
      const cash=50*r.level*eng.modifiers().levelCashMult;
      try{window.__cplWallet&&window.__cplWallet.add(cash,'level-up');}catch(e){}
      notify('⭐ LEVEL UP! You are LV '+r.level+' — +$'+cash+' and '+r.levelsGained+
        ' skill point'+(r.levelsGained>1?'s':'')+'. Open ✨ Soul on your phone to spend it.');
      gain.textContent='⭐ LEVEL '+r.level+'!';
    }
    render();
  }
  addEventListener('cpl:kill',()=>onAward(eng.award('kill')));
  addEventListener('cpl:loot',()=>onAward(eng.award('loot')));
  addEventListener('cpl:mission-claimed',()=>onAward(eng.award('mission')));
  // deals + hits complete inside their modules — poll their saved totals
  const totals=()=>{ let deals=0,hits=0;
    try{const d=JSON.parse(localStorage.getItem('cpl-deals-v1')||'{}');
      deals=Object.values(d.done||{}).reduce((a,b)=>a+b,0);}catch(e){}
    try{const h=JSON.parse(localStorage.getItem('cpl-hits-v1')||'{}');
      hits=Object.keys(h.done||{}).length;}catch(e){}
    return {dealsDone:deals,hitsDone:hits}; };
  eng.syncTotals(totals()); // baseline: no retroactive XP flood on first load
  setInterval(()=>{ eng.syncTotals(totals()).forEach(onAward); },2000);

  // Soul phone app
  let page=null;
  const btn=(label,fn,bg)=>{const b=document.createElement('button');b.textContent=label;
    b.style.cssText='min-height:52px;width:100%;margin:4px 0;border-radius:14px;border:2px solid #ff5fa2;'+
    'background:'+(bg||'rgba(255,95,162,.18)')+';color:#fff;font:900 17px system-ui;cursor:pointer';
    b.onclick=fn; return b;};
  function render(el){
    if(el)page=el; if(!page)return;
    const st=eng.state();
    page.innerHTML='<div style="font:900 26px system-ui;color:#ffd23f">✨ Soul — LV '+st.level+'</div>'+
      '<div style="height:16px;background:rgba(0,0,0,.5);border:2px solid #ff5fa2;border-radius:999px;overflow:hidden;margin:8px 0">'+
      '<div style="height:100%;width:'+st.pct+'%;background:linear-gradient(90deg,#ff5fa2,#ffd23f)"></div></div>'+
      '<div style="font:800 17px system-ui;color:#fff">'+st.into+' / '+st.need+' XP to LV '+(st.level+1)+
      ' · total '+st.xp+' XP</div>'+
      '<div style="font:900 20px system-ui;color:#7dffd4;margin:10px 0">Skill points: '+st.points+'</div>';
    const stats=[['profit','💵 PROFIT',st.stats.profit,'money — deal/market XP, level cash'],
                 ['love','💗 LOVE',st.stats.love,'souls — +2% all XP per point'],
                 ['tax','🧾 TAX',st.stats.tax,'heat — hit XP, evidence cools']];
    stats.forEach(([k,label,val,desc])=>{
      const row=document.createElement('div');
      row.style.cssText='background:rgba(0,0,0,.45);border-radius:14px;padding:10px;margin:6px 0;color:#fff';
      row.innerHTML='<div style="font:900 22px system-ui">'+label+' '+val+
        ' <span style="font:700 14px system-ui;color:#ffd7ea">('+st.alloc[k]+' pts) — '+desc+'</span></div>';
      row.appendChild(btn('+1 '+label.split(' ')[1]+' (1 pt)',()=>{const r=eng.allocate(k);
        if(!r.ok)notify(r.why); paint(); render();}));
      page.appendChild(row);
    });
    const tree=document.createElement('div');
    tree.innerHTML='<div style="font:900 22px system-ui;color:#ffd23f;margin:12px 0 4px">🌳 Perk tree</div>';
    page.appendChild(tree);
    ['profit','love','tax'].forEach(branch=>{
      PERKS.filter(p=>p.branch===branch).forEach(p=>{
        const owned=st.perks.includes(p.id);
        const row=document.createElement('div');
        row.style.cssText='background:rgba(0,0,0,.45);border-radius:14px;padding:10px;margin:6px 0;color:#fff;'+
          (owned?'border:2px solid #ffd23f':'');
        row.innerHTML='<div style="font:900 19px system-ui">'+p.icon+' '+p.name+
          ' <span style="color:#ffd7ea;font:700 14px system-ui">'+branch.toUpperCase()+' T'+p.tier+'</span></div>'+
          '<div style="font:700 15px system-ui">'+p.desc+'</div>';
        if(!owned)row.appendChild(btn('Take '+p.name+' (1 pt)',()=>{const r=eng.buyPerk(p.id);
          notify(r.ok?'🌳 Perk: '+p.name+' — '+p.desc:r.why); paint(); render();}));
        else row.innerHTML+='<div style="font:900 16px system-ui;color:#ffd23f">✓ OWNED</div>';
        page.appendChild(row);
      });
    });
    const how=document.createElement('div');
    how.style.cssText='font:700 15px system-ui;color:#ffd7ea;margin:12px 0';
    how.innerHTML='XP: kill +'+XP_AWARDS.kill+' · loot +'+XP_AWARDS.loot+' · deal +'+XP_AWARDS.deal+
      ' · mission +'+XP_AWARDS.mission+' · hit +'+XP_AWARDS.hit+
      '<br>Kills '+st.counts.kill+' · deals '+st.counts.deal+' · missions '+st.counts.mission+' · hits '+st.counts.hit;
    page.appendChild(how);
    page.appendChild(btn('↩ Respec (refund all points)',()=>{eng.respec();paint();render();},'rgba(0,0,0,.4)'));
  }
  const api={engine:eng,state:eng.state,award:(s,b)=>{const r=eng.award(s,b);onAward(r);return r;},
    modifiers:eng.modifiers,render};
  window.__rpgSoul=api;
  if(window.__pinkPhone&&window.__pinkPhone.registerApp)
    window.__pinkPhone.registerApp({id:'soul',name:'Soul',icon:'✨',render});
  paint();
  return api;
}
export default installRpgSoul;
