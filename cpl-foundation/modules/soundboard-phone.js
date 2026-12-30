// modules/soundboard-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building soundboard into the exact blueprint
// phone. Pads play the 20 real mp3s that ship beside index in sounds/
// (same files blueprint barks/gun samples resolve to). No invented sounds:
// every pad is one shipped file. Siren loops until tapped again / Stop All.
export const SOUNDBOARD = [
  ['🎙 VOICES', [['Papa PLT','papa_plt.mp3'],['Soldier bark','soldier_bark.mp3'],['Character bark','character_bark.mp3']]],
  ['🔫 GUNS', [['AR','ar_shot.mp3'],['FAL','fal_shot.mp3'],['SCAR','scar_shot.mp3'],['Glock','glock_shot.mp3'],
    ['Gold 1911','gold1911_shot.mp3'],['Shotgun','shotgun_shot.mp3'],['LMG','lmg_shot.mp3'],
    ['Vector suppressed','vector_suppressed_shot.mp3'],['Reload','reload.mp3'],['Empty click','empty_click.mp3']]],
  ['🌆 WORLD', [['Cash register','cash_register.mp3'],['Hit marker','hit_marker.mp3'],['Hit marker long','hit_marker_full18s.mp3'],
    ['Explosion','explosion.mp3'],['Glass shatter','glass_shatter.mp3'],
    ['Barracks train','barracks_train.mp3'],['Siren (loop)','siren_loop.mp3']]],
];
export function installSoundboardPhone(){
  let tries=0;
  const playing=new Map();
  function play(file,btn){
    if(playing.has(file)){ const a=playing.get(file); a.pause(); a.currentTime=0; playing.delete(file);
      if(btn)btn.style.outline=''; return 'stopped'; }
    const a=new Audio('sounds/'+file);
    a.loop=file.includes('loop');
    a.onended=()=>{ playing.delete(file); if(btn)btn.style.outline=''; };
    playing.set(file,a);
    const p=a.play(); if(p&&p.catch)p.catch(()=>{playing.delete(file); if(btn)btn.style.outline='2px solid red';});
    if(btn)btn.style.outline='3px solid #ffd23f';
    return 'playing';
  }
  function stopAll(){ for(const [f,a] of playing){ a.pause(); a.currentTime=0; } playing.clear();
    document.querySelectorAll('[data-sound]').forEach(b=>b.style.outline=''); }
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="soundboard"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='soundboard';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#7b2eff,#00e5ff)">🔊</i>Soundboard';
    apps.appendChild(btn);
    const page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='soundboard';
    let html='<div class="pce-ph-sec">🔊 SOUNDBOARD — 20 REAL SOUNDS</div>';
    for(const [group,pads] of SOUNDBOARD){
      html+='<div style="font:900 14px system-ui;margin:10px 0 6px;color:#ffd7ea">'+group+'</div>'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">';
      for(const [label,file] of pads)
        html+='<button data-sound="'+file+'" style="min-height:56px;border-radius:14px;border:2px solid #00e5ff;background:rgba(123,46,255,.28);color:#fff;font:900 14px system-ui;cursor:pointer">▶ '+label+'</button>';
      html+='</div>';
    }
    html+='<button data-stopall="1" style="width:100%;min-height:52px;margin-top:12px;border-radius:14px;border:2px solid #ff2e9a;background:rgba(255,46,154,.25);color:#fff;font:900 15px system-ui;cursor:pointer">⏹ Stop all</button>';
    page.innerHTML=html;
    phone.querySelector('#pce-ph-appview').appendChild(page);
    page.querySelectorAll('[data-sound]').forEach(b=>b.addEventListener('click',()=>play(b.dataset.sound,b)));
    page.querySelector('[data-stopall]').addEventListener('click',stopAll);
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>pg.classList.toggle('pce-on',pg.dataset.page==='soundboard'));
      phone.querySelector('#pce-ph-pagetitle').textContent='🔊 Soundboard';
    });
    window.__soundboard={pads:SOUNDBOARD,play,stopAll,playing};
  };
  attach();
  return {pads:SOUNDBOARD,play,stopAll};
}
