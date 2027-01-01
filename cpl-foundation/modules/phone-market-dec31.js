// phone-market-dec31.js — Betty Dec 31: Soul Market (Pope: better stock
// market + Polymarket-type coins; Atlas owns ecosystem depth, this is the
// Betty slice). Phone Market app: faction/business stocks priced from LIVE
// empire state (district prosperity, territory sites, violence), PLT coin,
// yes/no prediction coins on in-game events, sparkline charts, ONE wallet
// (__cplWallet only — no new money pool), anti-faucet fees/slippage/caps.
// No rAF (4s interval), zoom untouched, large bold, buttons >=52px.
//
// Price truth: fundamental = f(prosperity, territory, violence, deals, heat)
// read from window.__cplEmpire / localStorage each tick; traded price walks
// toward fundamental with seeded noise + capped order-flow impact. You
// cannot pump a price and dump on yourself: 1% fee both sides, slippage,
// 60s same-ticker round-trip lock, position cap, prediction pool is finite
// house-seeded liquidity (payouts come out of the pool, odds move as you buy).

export const TICKERS = [
  { id:'PINK', name:'Pink Cloud',        kind:'faction', faction:'pink',      base:42, color:'#ff5fa2', face:'🌸' },
  { id:'RCPT', name:'Receipts',          kind:'faction', faction:'receipts',  base:28, color:'#ff3344', face:'🧾' },
  { id:'TEAL', name:'Teal Kings',        kind:'faction', faction:'teal',      base:31, color:'#2ee6c8', face:'👑' },
  { id:'FACET',name:'THE 222 FACETS',    kind:'faction', faction:'facets222', base:36, color:'#ff2e88', face:'💎' },
  { id:'STL',  name:'Soul & Steel',      kind:'biz', district:'market',       base:54, color:'#ffd23f', face:'🔫' },
  { id:'MKT',  name:'Market Row',        kind:'biz', district:'market',       base:24, color:'#ff8866', face:'🏬' },
  { id:'LIB',  name:'Cosmic Library',    kind:'biz', district:'library',      base:47, color:'#aa77ff', face:'📚' },
  { id:'PLT',  name:'PLT Coin',          kind:'coin',                          base:2.22, color:'#2ee66b', face:'🪙' },
];
const FEE = 0.01, POS_CAP = 5000, PRED_CAP = 200, HOUSE_SEED = 400;

function seededRand(seed){ let s = seed >>> 0 || 222;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---- pure engine (node-testable; wallet/storage/rng injected) ----
export function createMarketEngine({ wallet, storage, now = () => Date.now(), seed = 222 } = {}){
  const rand = seededRand(seed);
  let S = { v:1, prices:{}, hist:{}, hold:{}, avg:{}, lastTrade:{},
            preds:{}, predHold:{}, resolved:[], log:[] };
  try { const raw = storage && storage.getItem('cpl-market-v1');
    if (raw) S = { ...S, ...JSON.parse(raw) }; } catch(e){}
  for (const t of TICKERS){ if (!(S.prices[t.id] > 0)) S.prices[t.id] = t.base;
    if (!Array.isArray(S.hist[t.id]) || !S.hist[t.id].length) S.hist[t.id] = [S.prices[t.id]]; }
  const save = () => { try { storage && storage.setItem('cpl-market-v1', JSON.stringify(S)); } catch(e){} };
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

  // ctx: {prosperity:{factionId|districtId:0..100}, territory:{factionId:0..1},
  //       violence:0..100, heat:0.., deals:int, fame:number}
  function fundamental(t, ctx = {}){
    const P = ctx.prosperity || {}, T = ctx.territory || {};
    let f = t.base;
    if (t.kind === 'faction'){
      const p = P[t.faction] ?? 55, terr = T[t.faction] ?? 0.15;
      f = t.base * (0.45 + p/100) * (0.8 + terr*1.2);
    } else if (t.kind === 'biz'){
      const p = P[t.district] ?? P.market ?? 58;
      f = t.base * (0.4 + p/90) * (1 + Math.min(0.5, (ctx.deals||0) * 0.01));
    } else { // PLT coin: fame + deals up, heat down
      f = t.base * (1 + Math.min(2, (ctx.fame||0)/50) + Math.min(1,(ctx.deals||0)*0.02))
          / (1 + (ctx.heat||0) * 0.25);
    }
    f *= 1 - clamp((ctx.violence||0),0,100) / 400; // violence tax, max -25%
    return Math.max(0.05, f);
  }
  function tick(ctx = {}){
    for (const t of TICKERS){
      const fund = fundamental(t, ctx), cur = S.prices[t.id];
      const pull = (fund - cur) / cur * 0.18;                    // mean-revert to truth
      const noise = (rand() - 0.5) * 0.02;                       // +-1%
      S.prices[t.id] = Math.max(0.05, cur * (1 + clamp(pull,-0.06,0.06) + noise));
      S.hist[t.id].push(S.prices[t.id]);
      if (S.hist[t.id].length > 60) S.hist[t.id].shift();
    }
    resolvePreds(ctx); save();
    return { ...S.prices };
  }
  function trade(id, side, qty){
    const t = TICKERS.find(x => x.id === id); qty = Math.floor(Math.abs(qty||0));
    if (!t || !qty) return { ok:false, why:'bad order' };
    if (!wallet) return { ok:false, why:'wallet not ready' };
    const held = S.hold[id] || 0, price = S.prices[id];
    const last = S.lastTrade[id] || 0;
    if (side === 'sell' && held > 0 && now() - last < 60000 && last > 0)
      return { ok:false, why:'round-trip lock 60s — no pump-and-dump' };
    if (side === 'buy'){
      if ((held + qty) * price > POS_CAP) return { ok:false, why:'position cap $'+POS_CAP };
      const slip = 1 + Math.min(0.05, qty * price / 20000);
      const cost = Math.ceil(qty * price * slip * (1 + FEE));
      if (!wallet.spend(cost, 'market buy '+id)) return { ok:false, why:'not enough cash' };
      S.avg[id] = held ? ((S.avg[id]||price)*held + price*qty)/(held+qty) : price;
      S.hold[id] = held + qty; S.lastTrade[id] = now();
      S.prices[id] = price * (1 + Math.min(0.03, qty*price/30000)); // capped impact
      S.log.unshift({ t:now(), text:'Bought '+qty+' '+id+' @ $'+price.toFixed(2)+' (-$'+cost+')' });
      save(); return { ok:true, cost, price };
    }
    if (qty > held) return { ok:false, why:'you hold '+held };
    const slip = 1 - Math.min(0.05, qty * price / 20000);
    const gross = Math.floor(qty * price * slip * (1 - FEE));
    wallet.add(gross, 'market sell '+id);
    S.hold[id] = held - qty; if (!S.hold[id]) delete S.avg[id];
    S.prices[id] = price * (1 - Math.min(0.03, qty*price/30000));
    S.log.unshift({ t:now(), text:'Sold '+qty+' '+id+' @ $'+price.toFixed(2)+' (+$'+gross+')' });
    save(); return { ok:true, gross, price };
  }
  // ---- prediction coins: finite house pool, price = pool share ----
  function openPreds(ctx = {}){
    const day = Math.floor(now() / 600000); // new slate every 10 min
    const defs = [
      { id:'war-'+day, q:'Receipts prosperity beats Teal Kings at close?',
        kind:'war', closes: now() + 8*60000 },
      { id:'plt-'+day, q:'PLT Coin closes above $'+(S.prices.PLT*1.05).toFixed(2)+'?',
        kind:'plt', strike:+(S.prices.PLT*1.05).toFixed(3), closes: now() + 8*60000 },
      { id:'deal-'+day, q:'You close 2+ more deals before close?',
        kind:'deals', start: ctx.deals||0, closes: now() + 8*60000 },
      { id:'pink-'+day, q:'Pink Cloud prosperity holds 60+ at close?',
        kind:'pink', closes: now() + 8*60000 },
    ];
    for (const d of defs) if (!S.preds[d.id])
      S.preds[d.id] = { ...d, yes:HOUSE_SEED/2, no:HOUSE_SEED/2, done:false };
    for (const id of Object.keys(S.preds))
      if (S.preds[id].done && now() - S.preds[id].closes > 3600000) delete S.preds[id];
    save();
    return Object.values(S.preds).filter(p => !p.done);
  }
  const predPrice = p => p.yes / (p.yes + p.no); // YES price 0..1
  function bet(predId, side, dollars){
    const p = S.preds[predId]; dollars = Math.floor(dollars||0);
    if (!p || p.done || now() > p.closes - 30000) return { ok:false, why:'market closed/locked' };
    if (!wallet || dollars < 5) return { ok:false, why:'min $5' };
    const mine = (S.predHold[predId]?.yes||0) + (S.predHold[predId]?.no||0);
    if (mine + dollars > PRED_CAP) return { ok:false, why:'cap $'+PRED_CAP+'/market' };
    if (!wallet.spend(dollars, 'prediction '+side)) return { ok:false, why:'not enough cash' };
    // AMM: dollars buy shares at moving price; pool grows, odds shift against you
    let left = dollars, shares = 0;
    while (left > 0){ const step = Math.min(5, left);
      const pr = side === 'yes' ? predPrice(p) : 1 - predPrice(p);
      shares += step * (1 - FEE) / Math.max(0.02, pr);
      if (side === 'yes') p.yes += step; else p.no += step; left -= step; }
    S.predHold[predId] = S.predHold[predId] || { yes:0, no:0, spent:0 };
    S.predHold[predId][side] += shares; S.predHold[predId].spent += dollars;
    S.log.unshift({ t:now(), text:'Bet $'+dollars+' '+side.toUpperCase()+' — '+p.q });
    save(); return { ok:true, shares, price: predPrice(p) };
  }
  function outcome(p, ctx){
    const P = ctx.prosperity || {};
    if (p.kind === 'war')   return (P.receipts ?? 50) > (P.teal ?? 50);
    if (p.kind === 'plt')   return S.prices.PLT > p.strike;
    if (p.kind === 'deals') return (ctx.deals||0) - (p.start||0) >= 2;
    if (p.kind === 'pink')  return (P.pink ?? 60) >= 60;
    return false;
  }
  function resolvePreds(ctx = {}){
    const out = [];
    for (const p of Object.values(S.preds)){
      if (p.done || now() < p.closes) continue;
      p.done = true; p.result = outcome(p, ctx) ? 'yes' : 'no';
      const h = S.predHold[p.id];
      let payout = 0;
      if (h && h[p.result] > 0){
        // payout capped by total pool — house seed is the max faucet, ever
        payout = Math.min(Math.floor(h[p.result]), Math.floor(p.yes + p.no));
        if (wallet && payout > 0) wallet.add(payout, 'prediction win');
      }
      S.resolved.unshift({ q:p.q, result:p.result, payout, t:now() });
      S.log.unshift({ t:now(), text:'Resolved '+p.result.toUpperCase()+' — '+p.q+(payout?' +$'+payout:'') });
      delete S.predHold[p.id]; out.push({ ...p, payout });
    }
    if (out.length) save();
    return out;
  }
  return { tick, trade, bet, openPreds, resolvePreds, fundamental,
    prices:() => ({ ...S.prices }), hist:id => (S.hist[id]||[]).slice(),
    state:() => JSON.parse(JSON.stringify(S)),
    portfolio:() => TICKERS.reduce((a,t)=>a+(S.hold[t.id]||0)*S.prices[t.id],0),
    audit:() => ({ prices:{...S.prices}, hold:{...S.hold},
      portfolio:Math.round(TICKERS.reduce((a,t)=>a+(S.hold[t.id]||0)*S.prices[t.id],0)),
      openPreds:Object.values(S.preds).filter(p=>!p.done).length }) };
}

// ---- live context from empire + deals + playable ----
function liveCtx(){
  const ctx = { prosperity:{}, territory:{}, violence:0, heat:0, deals:0, fame:0 };
  try { const E = window.__cplEmpire && window.__cplEmpire.core;
    if (E && E.districts){ const agg = {};
      for (const d of E.districts.values()){
        const fid = d.faction && d.faction.id;
        if (fid){ (agg[fid] = agg[fid] || []).push(d.prosperity); }
        ctx.prosperity[d.id] = d.prosperity;
        ctx.violence = Math.max(ctx.violence, d.violence || 0);
      }
      for (const [fid, arr] of Object.entries(agg))
        ctx.prosperity[fid] = arr.reduce((a,b)=>a+b,0)/arr.length;
      if (E.sites){ const tot = {}, mine = {};
        for (const s of E.sites.values()){ const d = E.districts.get(s.district);
          const fid = d && d.faction && d.faction.id; if (!fid) continue;
          tot[fid] = (tot[fid]||0)+1; if (s.state === 'yours') mine[fid] = (mine[fid]||0)+1; }
        for (const fid of Object.keys(tot)) ctx.territory[fid] = (mine[fid]||0)/tot[fid];
      }
      if (E.state){ ctx.fame = E.state.fame || 0; ctx.heat = E.state.heat || 0; }
    } } catch(e){}
  try { const d = JSON.parse(localStorage.getItem('cpl-deals-v1') || 'null');
    if (d && d.done) ctx.deals = Object.values(d.done).reduce((a,b)=>a+(+b||0),0); } catch(e){}
  try { const ps = (window.__playableApp||{}).state || {};
    if (typeof ps.heat === 'number') ctx.heat = Math.max(ctx.heat, ps.heat); } catch(e){}
  return ctx;
}

const esc = s => String(s ?? '').replace(/[&<>"]/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function spark(hist, color){
  if (!hist || hist.length < 2) return '';
  const min = Math.min(...hist), max = Math.max(...hist), rng = (max-min) || 1;
  const pts = hist.map((v,i)=> (i/(hist.length-1)*96).toFixed(1)+','+(26-(v-min)/rng*24).toFixed(1)).join(' ');
  return '<svg width="96" height="28" viewBox="0 0 96 28"><polyline fill="none" stroke="'+color+
    '" stroke-width="2.5" points="'+pts+'"/></svg>';
}

export function installPhoneMarket(){
  if (typeof document === 'undefined' || window.__pinkMarket) return window.__pinkMarket || null;
  const phone = document.getElementById('pce-phone'); if (!phone) return null;
  const appview = phone.querySelector('#pce-ph-appview'); if (!appview) return null;
  // wallet may install after us: bind lazily via proxy
  const liveWallet = { spend:(n,r)=>window.__cplWallet?window.__cplWallet.spend(n,r):false,
                       add:(n,r)=>window.__cplWallet?window.__cplWallet.add(n,r):0 };
  const eng = createMarketEngine({ wallet: liveWallet, storage: window.localStorage });
  let page = phone.querySelector('.pce-ph-page[data-page="market"]');
  if (!page){ page = document.createElement('div'); page.className = 'pce-ph-page';
    page.dataset.page = 'market'; appview.appendChild(page); }
  const css = document.createElement('style'); css.id = 'pink-market-css';
  css.textContent = `.pm{font:800 16px/1.45 system-ui;color:#fff}
   .pm h3{font:900 24px system-ui;margin:4px 0}.pm h4{font:900 19px system-ui;margin:16px 0 6px;color:#ffd7ea}
   .pm-card{background:rgba(255,255,255,.1);border-radius:18px;padding:12px;margin:8px 0}
   .pm-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
   .pm-price{font:900 22px system-ui}.pm-up{color:#2ee66b}.pm-dn{color:#ff5f7a}
   .pm-btns{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
   .pm-btn{flex:1;min-height:52px;border-radius:14px;border:2px solid #fff;cursor:pointer;
     font:900 16px system-ui;color:#fff;background:linear-gradient(145deg,#2ee66b,#0e8f4d)}
   .pm-btn.sell{background:linear-gradient(145deg,#ff5f7a,#b5173d)}
   .pm-btn.no{background:linear-gradient(145deg,#5aa2ff,#1450b4)}
   .pm small{opacity:.85;font-weight:700}`;
  document.head.appendChild(css);
  let tab = 'stocks';
  function render(){
    const ctx = liveCtx(); eng.openPreds(ctx);
    const st = eng.state(), prices = eng.prices();
    const cash = window.__cplWallet ? window.__cplWallet.get() : null;
    let h = '<div class="pm"><h3>📈 Soul Market</h3>'+
      '<div class="pm-card"><div class="pm-top"><span>💵 Cash (one wallet)</span><b>'+
      (cash===null?'—':'$'+cash)+'</b></div><div class="pm-top"><span>📊 Portfolio</span><b>$'+
      Math.round(eng.portfolio())+'</b></div><small>Prices move with prosperity, territory, deals, heat. 1% fee · caps on · no pump-and-dump.</small></div>'+
      '<div class="pm-btns">'+['stocks','predict','log'].map(t=>
        '<button class="pm-btn'+(tab===t?'':' no')+'" data-tab="'+t+'">'+
        ({stocks:'📈 Stocks',predict:'🎲 Predict',log:'🧾 Log'}[t])+'</button>').join('')+'</div>';
    if (tab === 'stocks'){
      for (const t of TICKERS){
        const hist = eng.hist(t.id), p = prices[t.id];
        const chg = hist.length>1 ? (p/hist[0]-1)*100 : 0, held = st.hold[t.id]||0;
        h += '<div class="pm-card"><div class="pm-top"><span>'+t.face+' <b>'+t.id+'</b> '+esc(t.name)+
          (held?'<br><small>You hold '+held+' @ avg $'+(st.avg[t.id]||p).toFixed(2)+'</small>':'')+
          '</span>'+spark(hist,t.color)+'</div>'+
          '<div class="pm-top"><span class="pm-price">$'+p.toFixed(2)+'</span>'+
          '<span class="'+(chg>=0?'pm-up':'pm-dn')+'">'+(chg>=0?'▲':'▼')+' '+Math.abs(chg).toFixed(1)+'%</span></div>'+
          '<div class="pm-btns"><button class="pm-btn" data-buy="'+t.id+'">Buy 10</button>'+
          '<button class="pm-btn" data-buy1="'+t.id+'">Buy 1</button>'+
          (held?'<button class="pm-btn sell" data-sell="'+t.id+'">Sell '+Math.min(10,held)+'</button>':'')+
          '</div></div>';
      }
    } else if (tab === 'predict'){
      h += '<small>Yes/No coins. Price = odds. Win pays $1/share from a finite pool — odds move as you buy. Cap $'+PRED_CAP+'/market.</small>';
      for (const p of Object.values(st.preds).filter(x=>!x.done)){
        const yp = Math.round(p.yes/(p.yes+p.no)*100);
        const mins = Math.max(0, Math.ceil((p.closes-Date.now())/60000));
        const mine = st.predHold[p.id];
        h += '<div class="pm-card"><b>'+esc(p.q)+'</b><br><small>closes in '+mins+'m'+
          (mine?' · you: YES '+Math.round(mine.yes)+' / NO '+Math.round(mine.no)+' shares':'')+'</small>'+
          '<div class="pm-btns"><button class="pm-btn" data-yes="'+p.id+'">YES '+yp+'¢ · $10</button>'+
          '<button class="pm-btn no" data-no="'+p.id+'">NO '+(100-yp)+'¢ · $10</button></div></div>';
      }
      for (const r of st.resolved.slice(0,5))
        h += '<div class="pm-card"><small>Resolved <b>'+r.result.toUpperCase()+'</b> — '+esc(r.q)+
          (r.payout?' · +$'+r.payout:'')+'</small></div>';
    } else {
      h += st.log.slice(0,20).map(l=>'<div class="pm-card"><small>'+esc(l.text)+'</small></div>').join('')
        || '<div class="pm-card">No trades yet.</div>';
    }
    h += '</div>'; page.innerHTML = h;
    page.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
    const act = r => { if (window.__pinkNotify)
        window.__pinkNotify(r.ok ? 'Trade done — check Market log' : r.why, 'market', 'Soul Market');
      render(); };
    page.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>act(eng.trade(b.dataset.buy,'buy',10)));
    page.querySelectorAll('[data-buy1]').forEach(b=>b.onclick=()=>act(eng.trade(b.dataset.buy1,'buy',1)));
    page.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>act(eng.trade(b.dataset.sell,'sell',10)));
    page.querySelectorAll('[data-yes]').forEach(b=>b.onclick=()=>act(eng.bet(b.dataset.yes,'yes',10)));
    page.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>act(eng.bet(b.dataset.no,'no',10)));
  }
  phone.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.pps-app');
    if (b && b.dataset.app === 'market') setTimeout(render, 30); });
  const iv = setInterval(() => { const ctx = liveCtx();
    const before = eng.state().resolved.length;
    eng.tick(ctx);
    const after = eng.state().resolved;
    if (after.length > before && window.__pinkNotify)
      window.__pinkNotify('Prediction resolved '+after[0].result.toUpperCase()+
        (after[0].payout?' — you won $'+after[0].payout:''), 'market', 'Soul Market');
    if (page.classList.contains('pce-on')) render();
  }, 4000);
  if (window.__pinkPhone && window.__pinkPhone.registerApp)
    window.__pinkPhone.registerApp({ id:'market', name:'Market', icon:'📈', render });
  const api = { engine: eng, render, prices: eng.prices, audit: eng.audit,
    buy:(id,q)=>eng.trade(id,'buy',q), sell:(id,q)=>eng.trade(id,'sell',q),
    bet:(id,s,d)=>eng.bet(id,s,d), stop:()=>clearInterval(iv) };
  window.__pinkMarket = api; render();
  return api;
}
export default installPhoneMarket;
