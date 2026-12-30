// mechanisms/shooting/shooting.js — Hand 2 graft, ISOLATED (not wired, index untouched)
// Grafts Eye fire-control-brain (~/workspace/eye-watch/modules/, original pure
// logic) onto the live gunfx/controls/clearview contract. Renderer-free:
// caller supplies origin/dir + hit proxies, draws tracer/hitmarker from result.
// Pope laws: press ALWAYS = shot or named reason; bullets are BOUGHT
// (reserve grows only via buyAmmoBox, priced like guns/gun-store.js);
// phone open blocks fire; safe zone: fire allowed, people-damage blocked.

export const AMMO_BOXES = { // mirrors gun-store.js prices/rounds
  '9mm':{rounds:60,price:30}, '45acp':{rounds:40,price:40},
  '357':{rounds:36,price:45}, '12ga':{rounds:24,price:35},
  '556':{rounds:60,price:60}, '762':{rounds:50,price:75},
  'belt762':{rounds:100,price:120},
};
export const WEAPONS = { // gunfx CATALOG numbers + CoD tactical/empty reload split
  glock:{dmg:34,rateMs:220,auto:false,pellets:1,spread:0.004,magSize:15,ammo:'9mm',reloadTacMs:900,reloadEmptyMs:1250,kick:1.0},
  vector:{dmg:18,rateMs:72,auto:true,pellets:1,spread:0.022,magSize:33,ammo:'9mm',reloadTacMs:1050,reloadEmptyMs:1400,kick:0.45},
  shotgun:{dmg:11,rateMs:850,auto:false,pellets:6,spread:0.075,magSize:6,ammo:'12ga',reloadTacMs:1500,reloadEmptyMs:1800,kick:2.6},
  'gold 1911':{dmg:55,rateMs:320,auto:false,pellets:1,spread:0.003,magSize:8,ammo:'45acp',reloadTacMs:950,reloadEmptyMs:1300,kick:1.5},
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
export function raySphere(o,d,c,r,far){const oc=sub(c,o),tca=dot(oc,d);
  if(tca<-r||tca>far+r)return null;const d2=dot(oc,oc)-tca*tca;
  if(d2>r*r)return null;const t=tca-Math.sqrt(r*r-d2);
  return t>=0&&t<=far?t:(tca<=far?Math.max(t,0):null);}
export function makeRng(seed=222){let s=seed>>>0;
  return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

export class Shooting {
  constructor({weapon='glock',reserve=0,seed=222,range=90}={}){
    this.setWeapon(weapon); this.reserve=reserve; this.range=range;
    this.rng=makeRng(seed); this.time=0; this.nextShotAt=0;
    this.reloadingUntil=0; this.reloadKind=null; this.bloom=0;
    this.aiming=false; this.phoneOpen=false; this.started=true;
    this.proxies=new Map(); this.hitmarker=null; // {kind,until} for clearview
    this.audit={presses:0,shots:0,hits:0,headHits:0,coverHits:0,misses:0,
      reasons:{},proxiesTested:0,boxesBought:0,cashSpent:0};
  }
  setWeapon(name){ const w=WEAPONS[String(name).toLowerCase()]||WEAPONS.glock;
    this.weapon=w; this.mag=w.magSize; this.reloadingUntil=0; return w; }
  registerProxy(p){this.proxies.set(p.id,p);} removeProxy(id){this.proxies.delete(id);}
  setAiming(v){this.aiming=!!v;} setPhoneOpen(v){this.phoneOpen=!!v;}
  // Bullets bought: the ONLY reserve source. cash:{amount} mutated on success.
  buyAmmoBox(cash){ const box=AMMO_BOXES[this.weapon.ammo];
    if(!cash||cash.amount<box.price) return {ok:false,reason:'not-enough-cash',price:box.price};
    cash.amount-=box.price; this.reserve+=box.rounds;
    this.audit.boxesBought++; this.audit.cashSpent+=box.price;
    return {ok:true,rounds:box.rounds,price:box.price,reserve:this.reserve}; }
  tick(dt){ this.time+=dt; this.bloom=Math.max(0,this.bloom-dt*1.8);
    if(this.reloadKind&&this.time>=this.reloadingUntil) this._finishReload(); }
  reload(){ if(this.reloadKind) return {ok:false,reason:'reloading'};
    if(this.mag>=this.weapon.magSize) return {ok:false,reason:'mag-full'};
    if(this.reserve<=0) return {ok:false,reason:'no-reserve-buy-bullets'};
    this.reloadKind=this.mag===0?'empty':'tactical'; // CoD split; empty is slower
    const ms=this.reloadKind==='empty'?this.weapon.reloadEmptyMs:this.weapon.reloadTacMs;
    this.reloadingUntil=this.time+ms/1000;
    return {ok:true,kind:this.reloadKind,durMs:ms}; }
  _finishReload(){ const take=Math.min(this.weapon.magSize-this.mag,this.reserve);
    this.mag+=take; this.reserve-=take; this.reloadKind=null; }
  cancelReload(){ if(!this.reloadKind) return false; this.reloadKind=null; return true; }
  // Crosshair for clearview: bloom px, tightens in ADS (CoD), opens moving/firing.
  crosshair(moveSpeed=0){ const base=this.aiming?4:12;
    return {gapPx:Math.round(base+moveSpeed*14+this.bloom*22),aiming:this.aiming,
      hitmarker:this.hitmarker&&this.time<this.hitmarker.until?this.hitmarker.kind:null}; }
  // GTA soft lock-on: nearest actor within cone of aim dir; returns bent dir.
  lockOnFrom(origin,dir,{coneCos=0.965,maxDist=45}={}){ let best=null;
    for(const p of this.proxies.values()){ if(p.kind!=='actor')continue;
      const to=sub(p.center,origin),dist=Math.hypot(...to);
      if(dist>maxDist||dist<0.01)continue;
      const cos=dot(norm(to),norm(dir));
      if(cos<coneCos)continue;
      if(!best||dist<best.dist)best={id:p.id,dist,dir:norm(to)}; }
    return best; }
  _deny(r){this.audit.reasons[r]=(this.audit.reasons[r]||0)+1;return{fired:false,reason:r};}
  fire(origin,dir,{moveSpeed=0,shooterFaction=null,safeZone=false,lockOn=false}={}){
    this.audit.presses++;
    if(!this.started) return this._deny('not-started');
    if(this.phoneOpen) return this._deny('phone-open');
    if(this.reloadKind){ // FIRE cancels tactical reload if rounds remain (gunfx law)
      if(this.mag>0) this.cancelReload(); else return this._deny('reloading'); }
    if(this.time<this.nextShotAt) return this._deny('cooldown');
    if(this.mag<=0){ const r=this.reload();
      return this._deny(r.ok?'empty-auto-reloading':r.reason); }
    this.mag--; this.nextShotAt=this.time+this.weapon.rateMs/1000;
    this.audit.shots++; this.bloom=Math.min(1,this.bloom+0.12*this.weapon.kick);
    let base=norm(dir);
    if(lockOn&&this.aiming){ const l=this.lockOnFrom(origin,base);
      if(l) base=norm(base.map((v,i)=>v*0.35+l.dir[i]*0.65)); } // GTA bend, not snap
    // Spread: ADS tight (x0.35, CoD), hip wide, movement+bloom open it.
    const spread=this.weapon.spread*(this.aiming?0.35:1)
      +moveSpeed*(this.aiming?0.006:0.02)+this.bloom*0.008;
    const results=[];
    for(let pellet=0;pellet<this.weapon.pellets;pellet++){
      const d=norm(base.map(v=>v+(this.rng()-0.5)*2*spread));
      const cand=[...this.proxies.values()]
        .map(p=>({p,rough:dot(sub(p.center,origin),d)}))
        .filter(c=>c.rough>-2&&c.rough<this.range+2)
        .sort((a,b)=>a.rough-b.rough);
      let best=null;
      for(const{p,rough}of cand){ if(best&&rough-p.radius>best.dist)break;
        this.audit.proxiesTested++;
        let dist=raySphere(origin,d,p.center,p.radius,this.range),zone='body';
        if(p.kind==='actor'&&p.headCenter){const hd=raySphere(origin,d,p.headCenter,p.headRadius??0.22,this.range);
          if(hd!==null&&(dist===null||hd<=dist+0.5)){dist=hd;zone='head';}}
        if(dist!==null&&(!best||dist<best.dist))best={p,dist,zone}; }
      const endDist=best?best.dist:this.range;
      const end=origin.map((v,i)=>v+d[i]*endDist);
      if(!best){this.audit.misses++;results.push({hit:null,end});continue;}
      if(best.p.kind==='cover'){this.audit.coverHits++;
        results.push({hit:{id:best.p.id,kind:'cover',dist:best.dist},end});continue;}
      const falloff=best.dist<=this.range/2?1:Math.max(0.4,1-(best.dist-this.range/2)/this.range);
      const friendly=!!(shooterFaction&&best.p.faction===shooterFaction);
      const safeBlocked=safeZone; // practice feedback, zero people-damage at home
      const dmg=safeBlocked?0:Math.round(this.weapon.dmg*falloff*(best.zone==='head'?2:1));
      this.audit.hits++; if(best.zone==='head')this.audit.headHits++;
      this.hitmarker={kind:friendly?'friendly':best.zone,until:this.time+0.18};
      results.push({end,hit:{id:best.p.id,kind:'actor',zone:best.zone,dist:best.dist,
        damage:dmg,friendly,safeBlocked,hitmarker:this.hitmarker.kind}});
    }
    return {fired:true,mag:this.mag,reserve:this.reserve,results,
      hit:results.find(r=>r.hit)?.hit??null,crosshair:this.crosshair(moveSpeed)};
  }
  // Adapter: mirror into live G.state so gunfx/HUD/gun-store agree (one truth).
  syncTo(G){ G.state.ammo=this.mag; G.state.reserve=this.reserve;
    G.gunState={reloading:!!this.reloadKind,lastResult:this.audit.shots?'fired':'',
      shotsFired:this.audit.shots}; return G.state; }
}
