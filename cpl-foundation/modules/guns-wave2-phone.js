// modules/guns-wave2-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building guns-wave2 HEAVY + SMGs into CPL
// foundation phone. Catalog data exact from guns-wave2/heavy/catalog.json
// + guns-wave2/smgs/stats.json (modules/guns-wave2-data.json, generated
// field-for-field, no invented stats). Pistols wave-2 stay OUT (Pope:
// dirt trash, manifest rejected). Rifles already wired separately.
// Buy/equip/ammo run on the same game cash as SOUL & STEEL when that
// store is loaded (window.__gunStore.G), else a local wallet labeled as
// such. GLBs stay lazy on demand, never bulk-pushed. Screen clean.
export function installGunsWave2Phone(){
  let guns=null,page=null,msg='Loading wave-2 catalog…';
  const owned=new Set(), reserve={}; let equipped=null, localCash=222;
  try{ const sv=JSON.parse(localStorage.getItem('guns-wave2-owned')||'null');
    if(sv){ (sv.owned||[]).forEach(id=>owned.add(id));
      Object.assign(reserve,sv.reserve||{}); equipped=sv.equipped||null; } }catch(e){}
  const saveOwned=()=>{ try{ localStorage.setItem('guns-wave2-owned',
    JSON.stringify({owned:[...owned],reserve,equipped})); }catch(e){} };
  const cash=()=> window.__cplWallet?window.__cplWallet.get():((window.__gunStore&&window.__gunStore.G)?window.__gunStore.G.state.cash:localCash);
  const spend=n=>{ if(window.__cplWallet){window.__cplWallet.add(-n,'gunsWave2');} else if(window.__gunStore&&window.__gunStore.G){window.__gunStore.G.addCash(-n);} else localCash-=n; };
  const api={ get guns(){return guns;},
    audit:()=>({cash:cash(),count:guns?guns.length:0,owned:[...owned],equipped,reserve:{...reserve},
      ids:guns?guns.map(g=>g.id):[]}) };
  window.__gunsWave2=api;

  function render(){
    if(!page) return;
    if(!guns){ page.innerHTML='<div class="pce-ph-sec">💥 WAVE-2 HEAVY + SMGs</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+msg+'</div>'; return; }
    page.innerHTML=
    '<div class="pce-ph-sec">💥 WAVE-2 HEAVY + SMGs</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">💵 game cash $'+cash()+
    ' · in hand <b>'+(equipped||'—')+'</b> · pistols wave-2 excluded (rejected)</div>'+
    guns.map(g=>{
      const own=owned.has(g.id), act=equipped===g.id;
      return '<button data-w2="'+g.id+'" style="display:block;width:100%;min-height:52px;margin:6px 0;'+
      'border-radius:12px;border:2px solid '+(act?'#ffd23f':own?'#2ee6c8':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;padding:8px 12px">'+
      g.name+' · '+g.kind+'/'+g.slot+' · '+(own?(act?'✓ in hand':'owned — tap to equip'):'$'+g.price)+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+g.desc+' Mag '+g.mag+' · '+g.caliber+
      ' · dmg '+g.damage+' · '+g.rpm+'rpm · reserve '+(reserve[g.id]||0)+'</span></button>';
    }).join('')+
    '<button data-act="ammo" style="width:100%;min-height:52px;border-radius:12px;border:2px solid #ffd23f;'+
    'background:rgba(255,210,63,.18);color:#fff;font:900 14px system-ui;cursor:pointer">Buy ammo for '+(equipped||'—')+'</button>'+
    '<div style="font:700 13px system-ui;color:#ffd7ea;margin-top:10px">8 exact wave-2 guns (4 heavy + 4 SMG) · GLBs load on demand (lazy)</div>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+msg+'</div>';
    page.querySelectorAll('[data-w2]').forEach(b=>b.onclick=()=>{
      const g=guns.find(x=>x.id===b.dataset.w2);
      if(owned.has(g.id)){ equipped=g.id; if(window.__equipGun)window.__equipGun(g.id); msg='In hand: '+g.name; }
      else if(cash()>=g.price){ const eq=window.__equipGun?window.__equipGun(g.id,{force:true}):null;
        if(eq&&eq.ok===false){ msg='Not charged: '+g.name+' cannot equip yet ('+(eq.reason||'equip failed')+') — wallet $'+cash(); }
        else { spend(g.price); owned.add(g.id); equipped=g.id; reserve[g.id]=g.mag; msg='Bought + equipped '+g.name+' — wallet $'+cash(); } }
      else msg='Cannot buy '+g.name+' ($'+g.price+', wallet $'+cash()+')';
      saveOwned();
      render(); });
    page.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      const g=guns.find(x=>x.id===equipped);
      if(!g){ msg='Equip a wave-2 gun first.'; }
      else { const m=/\$(\d+)/.exec(g.ammo), x=/x(\d+)/.exec(g.ammo);
        const cost=m?+m[1]:0, rounds=x?+x[1]:g.mag;
        if(cash()>=cost){ spend(cost); reserve[g.id]=(reserve[g.id]||0)+rounds;
          // feed the REAL shooting reserve: ammo-foundation polls
          // __gunStore.G.state.reserve and folds increases into the loadout
          try{ const gs=window.__gunStore&&window.__gunStore.G;
            if(gs&&typeof gs.state.reserve==='number') gs.state.reserve+=rounds;
            else if(window.__ammoApp&&window.__ammoApp.loot) window.__ammoApp.loot(rounds);
          }catch(e){}
          saveOwned();
          msg='Ammo '+g.ammo+' — reserve +'+rounds+' (real loadout), wallet $'+cash(); }
        else msg='Not enough cash for ammo.'; }
      render(); });
  }

  fetch(new URL('./guns-wave2-data.json', import.meta.url).href)
    .then(r=>r.json()).then(d=>{ // Dec 31: wave-2 prices capped $6,000
      // (Minigun $6,000 = playable price; SMGs $500-$950 entry) so every
      // gun is buyable from kill/loot/Market income.
      guns=d.map(g=>({ ...g, price:Math.min(6000, g.price) }));
      msg='Pick a heavy or SMG.'; render(); })
    .catch(e=>{ msg='Wave-2 catalog failed: '+e.message; render(); });

  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="gunswave2"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='gunswave2';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ffd23f,#ff2e9a)">💥</i>Wave-2 Guns';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='gunswave2';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
