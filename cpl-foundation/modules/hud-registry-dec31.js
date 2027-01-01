// hud-registry-dec31.js — Betty Dec 31 slice1: HUD allow-list registry.
// Clean screen law: pad + FIRE + tiny crosshair + phone opener persistent;
// contextual only via registry. Known duplicate/junk overlays hidden+logged,
// never swept into a junk drawer. No rAF (1Hz interval), zoom untouched.
const ALLOW=new Set(['pce-controls','pce-fire','pce-phone-btn','pce-phone','pps-peek',
 'pce-movezone','pce-hitmark','pce-lockring']);
const HIDE=['#toast','#err','#pce-hint','#pce2-tut','#safestart-tutorial'];
export function installHudRegistry(){
 if(typeof document==='undefined'||window.__hudRegistry) return window.__hudRegistry;
 const registered=new Map(), hiddenLog=[];
 const api={
  register(id,el,cls){registered.set(id,{el:el||document.getElementById(id),cls:cls||'contextual'});return id;},
  allow:id=>ALLOW.has(id)||registered.has(id),
  list:()=>[...registered.keys()], hidden:()=>hiddenLog.slice(),
  audit(){const out=[];document.querySelectorAll('body > *').forEach(el=>{
    if(el.tagName==='SCRIPT'||el.tagName==='STYLE'||el.tagName==='CANVAS')return;
    const id=el.id||'(no-id)'; if(!api.allow(id))out.push(id);});return out;}
 };
 window.__hudRegistry=api;
 function sweep(){
   HIDE.forEach(sel=>document.querySelectorAll(sel).forEach(el=>{
     if(el.style.display!=='none'){el.style.display='none';hiddenLog.push(sel);}}));
   // revive ui-hud cluster if clean-screen sweep ate it into Controls
   const hud=document.getElementById('ui-hud-dec31')||document.querySelector('[data-ui-hud]');
   if(hud&&hud.closest('#pce-phone')){document.body.appendChild(hud);api.register(hud.id||'ui-hud',hud,'contextual');}
 }
 sweep(); setInterval(sweep,1000);
 return api;
}
export default installHudRegistry;
