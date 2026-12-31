// modules/soul-studio-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building character creator into CPL foundation
// phone as Soul Studio. Exact character-creator/creator.js byte-copied to
// modules/creator-exact.js RUNS the recipe logic (setPiece/completeness/
// priceTotal/randomize/share code); modules/soul-studio-data.json is the
// real pieces-catalog.json compacted: 1,894 exploded pieces, main 8,
// 7 slots. Pick one real piece per slot, mix donors, randomize, share code.
// Piece GLB/blend bodies stay lazy (693MB never bulk-pushed). Screen clean.
import * as C from './creator-exact.js';
export function installSoulStudioPhone(){
  let data=null,catalog=null,page=null,msg='Loading Soul Studio…';
  let slot='hair',charF='all',q='';
  let recipe=C.createRecipe('My Soul');
  const api={ get recipe(){return recipe;},
    audit:()=>({pieces:data?data.pieces.length:0,
      chars:data?data.chars:[],counts:data?data.counts:{},
      completeness:C.completeness(recipe),
      price:catalog?C.priceTotal(recipe,catalog):null,
      share:C.encodeShareCode(recipe),summary:C.summarizeRecipe(recipe)}) };
  window.__soulStudio=api;
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const btn=(attr,val,label,on)=>'<button '+attr+'="'+esc(val)+'" style="min-height:40px;border-radius:10px;'+
    'border:2px solid '+(on?'#ffd23f':'#2ee6c8')+';background:rgba(46,230,200,.14);color:#fff;'+
    'font:900 12px system-ui;cursor:pointer;padding:6px 10px">'+esc(label)+'</button>';

  function render(){
    if(!page) return;
    if(!data){ page.innerHTML='<div class="pce-ph-sec">🧬 SOUL STUDIO</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+esc(msg)+'</div>'; return; }
    const slotIdx=C.SLOT_IDS.indexOf(slot);
    let shown=data.pieces.filter(p=>p[1]===slotIdx&&
      (charF==='all'||data.chars[p[0]]===charF)&&
      (!q||p[2].toLowerCase().includes(q)));
    const capped=shown.slice(0,80);
    const comp=C.completeness(recipe), price=C.priceTotal(recipe,catalog);
    page.innerHTML=
    '<div class="pce-ph-sec">🧬 SOUL STUDIO — explode the main 8, mix your soul</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+data.pieces.length+
    ' real exploded pieces · 8 characters · 7 slots · ASSEMBLE swaps your body by slot donor · price is display-only (no buy)</div>'+
    '<img src="'+new URL('../assets/creator/contact-sheet-exploded-8.jpg',import.meta.url).href+
    '" alt="Main 8 exploded into modular pieces" style="width:100%;border-radius:12px;border:2px solid #ff2e9a;margin:6px 0">'+
    '<img src="'+new URL('../assets/creator/contact-sheet-mix-match.jpg',import.meta.url).href+
    '" alt="Mix and match souls from exploded pieces" style="width:100%;border-radius:12px;border:2px solid #2ee6c8;margin:6px 0">'+
    '<div style="border:2px solid #ffd23f;border-radius:12px;padding:10px;margin:8px 0;'+
    'background:rgba(255,210,63,.12);color:#fff;font:700 13px system-ui"><b style="font-size:16px">'+
    esc(recipe.name)+'</b> · '+comp.filledCount+'/'+comp.totalSlots+' slots · '+
    (comp.complete?'COMPLETE ✓ playable':'missing: '+esc(comp.missing.join(', ')))+
    '<br>Price $'+price.total+' · share code <span style="color:#ffd23f;word-break:break-all">'+
    esc(C.encodeShareCode(recipe))+'</span><br>'+
    C.SLOTS.map(s=>{const sel=recipe.slots[s.id];
      return esc(s.label)+': <b>'+(sel?esc(sel.character)+' / '+esc(sel.piece):'—')+'</b>';}).join('<br>')+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'+
    btn('data-act','assemble','🧬 ASSEMBLE & PLAY AS THIS SOUL',true)+btn('data-act','random','🎲 Randomize',false)+btn('data-act','clear','Clear',false)+
    data.chars.map(c=>btn('data-base',c,'Base: '+c,false)).join('')+'</div></div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">'+
    C.SLOTS.map(s=>btn('data-slot',s.id,s.label+(recipe.slots[s.id]?' ✓':''),slot===s.id)).join('')+'</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">'+
    btn('data-char','all','All 8 ('+data.pieces.length+')',charF==='all')+
    data.chars.map(c=>btn('data-char',c,c+' ('+data.counts[c]+')',charF===c)).join('')+'</div>'+
    '<input data-q placeholder="Search pieces…" value="'+esc(q)+'" style="width:100%;min-height:44px;'+
    'border-radius:10px;border:2px solid #2ee6c8;background:rgba(0,0,0,.4);color:#fff;'+
    'font:700 15px system-ui;padding:8px 10px;box-sizing:border-box">'+
    '<div style="font:700 12px system-ui;color:#ffd7ea;margin:6px 0">showing '+capped.length+
    ' of '+shown.length+' '+esc(slot)+' pieces — tap to put it in the recipe</div>'+
    capped.map(p=>{const ch=data.chars[p[0]],sel=recipe.slots[slot];
      const on=sel&&sel.character===ch&&sel.piece===p[2];
      return '<button data-piece="'+esc(ch+'|'+p[2])+'" style="display:block;width:100%;min-height:48px;'+
      'margin:6px 0;border-radius:12px;border:2px solid '+(on?'#ffd23f':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;'+
      'padding:8px 12px">'+esc(p[2])+(on?' ✓ IN RECIPE':'')+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+esc(ch)+' · '+p[3]+' verts</span></button>';}).join('')+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+esc(msg)+'</div>';
    const qi=page.querySelector('[data-q]');
    qi.oninput=()=>{ q=qi.value.toLowerCase(); const v=qi.value; render();
      const n=page.querySelector('[data-q]'); n.focus(); n.setSelectionRange(v.length,v.length); };
    page.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{ slot=b.dataset.slot; render(); });
    page.querySelectorAll('[data-char]').forEach(b=>b.onclick=()=>{ charF=b.dataset.char; render(); });
    page.querySelectorAll('[data-piece]').forEach(b=>b.onclick=()=>{
      const [ch,piece]=b.dataset.piece.split('|');
      recipe=C.setPiece(recipe,slot,{character:ch,piece});
      msg='Recipe: '+ch+' '+piece+' ('+slot+') — tap ASSEMBLE to play as this soul.'; render(); });
    page.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{
      recipe=C.recipeFromCharacter(catalog,b.dataset.base,b.dataset.base+' Soul');
      msg='Base soul: '+b.dataset.base+' — now swap any slot.'; render(); });
    page.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      if(b.dataset.act==='assemble'){ if(window.__assembleSoul){ window.__assembleSoul(recipe);
        const ph=document.getElementById('pce-phone'); if(ph)ph.classList.remove('pce-open');
        msg='Assembling your soul in the world…'; } else msg='Assembler not loaded yet.'; render(); }
      else if(b.dataset.act==='random'){ recipe=C.randomize(catalog,{name:'Random Soul'});
        msg='Random soul rolled — every slot a real piece.'; }
      else { recipe=C.createRecipe('My Soul'); msg='Cleared. Pick pieces slot by slot.'; }
      render(); });
  }

  fetch(new URL('./soul-studio-data.json', import.meta.url).href)
    .then(r=>r.json()).then(d=>{ data=d;
      catalog=C.normalizeCatalog(d.pieces.map(p=>({character:d.chars[p[0]],
        slot:d.slots[p[1]],piece:p[2]})));
      msg='Tap a slot, tap a piece. Mix donors across the main 8.'; render(); })
    .catch(e=>{ msg='Soul Studio failed: '+e.message; render(); });

  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="soulstudio"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='soulstudio';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#8b4dff)">🧬</i>Soul Studio';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='soulstudio';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
