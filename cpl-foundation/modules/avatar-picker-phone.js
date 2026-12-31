// modules/avatar-picker-phone.js — Surgeon tick 2026-12-30 (foundation
// only, CPL untouched): Everything Building avatar pick-ten into CPL
// foundation phone. Pope asked repeatedly where the 10 avatar pictures
// are — here they are, real pictures in the phone, tap to pick.
// TRUTH: 8 of 10 exist (02,03,04,05,07,08,09,10 byte-copied cmp-identical
// to assets/avatar/); 01 and 06 never generated, labeled missing, not
// faked. Pope said he does not like them — picker lets him pick one for
// variations or reject all; grade owed. Same body, vary hairstyles/cat
// ears/dresses/earrings/grills/glasses/branding tattoos per his order.
const PICKS=[2,3,4,5,7,8,9,10];
const MISSING=[1,6];
export function installAvatarPickerPhone(){
  let page=null,picked=null,msg='Tap a picture to pick her. Variations come from your pick.';
  try{picked=localStorage.getItem('avatar-pick')||null}catch(e){}
  const api={ audit:()=>({shown:PICKS.length,missing:MISSING.slice(),picked,
    files:PICKS.map(n=>'assets/avatar/avatar-'+String(n).padStart(2,'0')+'.webp')}) };
  window.__avatarPicker=api;
  function render(){
    if(!page) return;
    page.innerHTML=
    '<div class="pce-ph-sec">🖼️ AVATAR PICK 10 — your 10 pictures, Pope</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+
    '8 of 10 made · #01 and #06 never generated (labeled, not faked) · '+
    'same body, hairstyles / cat ears / dresses / earrings / grills / glasses / branding tattoos vary · '+
    'you said you do not like them — pick one anyway or reject all, your grade rules · pick is saved, body swap not wired yet</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
    PICKS.map(n=>{const id=String(n).padStart(2,'0');const on=picked===id;
      return '<button data-avatar="'+id+'" style="padding:4px;border-radius:14px;cursor:pointer;'+
      'border:3px solid '+(on?'#ffd23f':'#ff2e9a')+';background:rgba(255,46,154,.14);color:#fff;'+
      'font:900 14px system-ui"><img src="assets/avatar/avatar-'+id+'.webp" alt="Avatar pick '+id+'" '+
      'style="width:100%;border-radius:10px;display:block">#'+id+(on?' ✓ YOUR PICK':'')+'</button>';}).join('')+
    MISSING.map(n=>'<div style="padding:18px 4px;border-radius:14px;border:3px dashed #888;'+
      'color:#bbb;font:900 14px system-ui;text-align:center">#'+String(n).padStart(2,'0')+
      '<br>never generated</div>').join('')+
    '</div>'+
    '<button data-avatar-reject="1" style="display:block;width:100%;min-height:52px;margin:10px 0;'+
    'border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.14);color:#fff;'+
    'font:900 15px system-ui;cursor:pointer">✕ Reject all — make 10 new ones</button>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:6px">'+msg+'</div>';
    page.querySelectorAll('[data-avatar]').forEach(b=>b.onclick=()=>{
      picked=b.dataset.avatar;
      msg='Picked #'+picked+' — saved pick for variations (your in-game body does not change yet).';
      try{localStorage.setItem('avatar-pick',picked)}catch(e){}
      render(); });
    const rj=page.querySelector('[data-avatar-reject]');
    if(rj) rj.onclick=()=>{ picked='reject-all';
      msg='All rejected — 10 new ones owed.';
      try{localStorage.setItem('avatar-pick',picked)}catch(e){}
      render(); };
  }
  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="avatar"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='avatar';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#7b2ff7)">🖼️</i>Avatar 10';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='avatar';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
