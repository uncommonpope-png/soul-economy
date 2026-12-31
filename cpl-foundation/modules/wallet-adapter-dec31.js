// wallet-adapter-dec31.js — ONE wallet adapter (Betty Dec31 audit fix).
// Routes legacy pools to window.__cplWallet; bind() makes a pool property
// read/write the one balance. Gun prices: one source = playable GUNS.
export function installWalletAdapter(){
  const bound=[];
  const W=()=>window.__cplWallet||null;
  function bind(obj,prop,label){
    if(!obj||bound.some(b=>b.obj===obj&&b.prop===prop))return false;
    const w=W(); if(!w)return false;
    w.bindProperty(obj,prop,label||'adapter'); bound.push({obj,prop,label}); return true;
  }
  function sweep(){
    try{ const ms=window.__mechanicsStreet; if(ms&&ms.state)bind(ms.state,'money','mechanicsStreet'); }catch(e){}
    try{ const pa=window.__playableApp; }catch(e){}
    return bound.length;
  }
  const iv=setInterval(()=>{ if(sweep()>=1&&W()){/* keep sweeping late pools */} },2000);
  setTimeout(()=>clearInterval(iv),120000); sweep();
  const api={
    get:()=>W()?W().get():null,
    add:(n,r)=>W()?W().add(n,r||'adapter'):null,
    spend:(n,r)=>W()?W().spend(n,r||'adapter'):false,
    canAfford:n=>W()?W().canAfford(n):false,
    bind,sweep,
    gunPrice(id){ try{ const g=(window.__playableApp&&window.__playableApp.guns||[]).find(x=>x.id===id);
      return g?g.price:null; }catch(e){ return null; } },
    audit:()=>({balance:api.get(),bound:bound.map(b=>b.label+'.'+b.prop)}),
  };
  window.__walletAdapter=api; return api;
}
