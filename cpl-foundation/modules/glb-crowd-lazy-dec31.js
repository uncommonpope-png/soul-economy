// glb-crowd-lazy-dec31.js — Pope Dec 31: "why aren't we using GLB characters?"
// Answer built: the 39 low-poly CC0 rigs that were catalog-only (51 unshipped)
// now ship in assets/rigs/ and lazy-load ONE at a time on idle AFTER playable,
// never in the upfront load queue. Every body normalized to exactly 1.78m
// (proportion contract: human 1.78 / door 2.1 / story 3.2), feet grounded.
// Source: github.com/kayquer/low-poly-characters-rigged-animated CC0-1.0
// (LICENSE verified in repo). Clips: andar=walk parado=idle correr=run.
export function installGlbCrowdLazy({THREE,scene,player}={}){
  if(!THREE||!scene) return {audit:()=>({error:'no scene'})};
  const TARGET=1.78;
  const ROSTER=['co_driver_caetano','co_driver_cody','co_driver_fiona','co_driver_ines','co_driver_lucia','crowd_driver_man_blue_racing_suit','crowd_driver_woman_green_racing_suit','crowd_marshal_man_red_vest','crowd_mechanic_man_navy_overalls','crowd_spectator_man_gray_jacket','crowd_spectator_man_green_jacket_bald','crowd_spectator_man_green_jacket_jeans','crowd_spectator_man_red_tshirt_shorts','crowd_spectator_man_white_polo','crowd_spectator_old_man_blue_polo','crowd_spectator_old_man_green_tshirt_cap','crowd_spectator_old_woman_navy_blazer','driver_academy_head_rafa','head_mechanic_dito','privateer_team_founder_tiao','rally_driver_man_01','rally_driver_man_02','rally_driver_man_03','rally_driver_man_04','rally_driver_man_05','rally_driver_man_06','rally_driver_man_07','rally_driver_man_08','rally_driver_woman_01','rally_driver_woman_02','rally_driver_woman_03','rally_driver_woman_04','rally_driver_woman_05','rally_driver_woman_06','rally_driver_woman_07','rally_driver_woman_08','rival_driver_breno','rival_team_owner_augusto','team_director_marta'];
  // Named contacts get fixed posts; the rest walk Market Row / Pink loops.
  const POSTS={driver_academy_head_rafa:[14,28],head_mechanic_dito:[18,24],rival_driver_breno:[-21,33],rival_team_owner_augusto:[-28,40],team_director_marta:[0,44],privateer_team_founder_tiao:[28,40]};
  const assetBase=new URL('../assets/',import.meta.url).href;
  const bodies=[],mixers=[];let loaded=0,failed=0,started=false;
  const box=new THREE.Box3(),size=new THREE.Vector3();
  function normalize(root,id){
    box.setFromObject(root);box.getSize(size);
    const h=size.y;if(!isFinite(h)||h<=0)return 0;
    root.scale.multiplyScalar(TARGET/h);
    box.setFromObject(root);root.position.y-=box.min.y;
    root.userData.__rigNormalized={from:+h.toFixed(2),to:TARGET,rigId:id};
    return h;
  }
  function spot(i,id){
    if(POSTS[id])return POSTS[id];
    const lane=i%3;
    if(lane===0)return[-50+(i*7)%100,40.8];       // Market Row stalls
    if(lane===1)return[-14+(i*5)%28,-10+(i*3)%24]; // Pink safe block
    return[-40+(i*11)%80,28+(i*7)%14];             // gun-store street
  }
  async function loadOne(i){
    const id=ROSTER[i];
    try{
      const m=await import('three/addons/loaders/GLTFLoader.js');
      const gltf=await new m.GLTFLoader().loadAsync(assetBase+'rigs/'+id+'.glb');
      const root=gltf.scene;root.name='glb-crowd-'+id;
      const [x,z]=spot(i,id);root.position.set(x,0,z);
      root.rotation.y=(i*1.7)%(Math.PI*2);
      normalize(root,id);scene.add(root);
      const mixer=new THREE.AnimationMixer(root);
      const clip=gltf.animations.find(a=>/andar|walk/i.test(a.name))||gltf.animations.find(a=>/parado|idle/i.test(a.name))||gltf.animations[0];
      if(clip)mixer.clipAction(clip).play();
      const walker=!POSTS[id];
      bodies.push({id,root,mixer,home:[x,z],phase:i*1.31,walker,speed:0.55+(i%5)*0.09});
      mixers.push(mixer);loaded++;
    }catch(e){failed++;console.warn('glb-crowd',id,e&&e.message);}
  }
  function start(){
    if(started)return;started=true;
    let i=0;
    const next=()=>{if(i>=ROSTER.length)return;loadOne(i++).then(()=>setTimeout(next,900));};
    // Wait for playable, then idle-stagger: never competes with first load.
    const wait=setInterval(()=>{if(window.__playableApp){clearInterval(wait);if(window.requestIdleCallback)requestIdleCallback(next,{timeout:4000});else setTimeout(next,1500);}},700);
    setTimeout(()=>{clearInterval(wait);next();},20000);
  }
  let t=0,last=performance.now();
  function step(dt){
    t+=dt;
    for(const b of bodies){
      b.mixer.update(dt);
      if(b.walker){ // slow market stroll, stays on its lane
        const dx=Math.sin(t*0.11+b.phase)*9;
        b.root.position.x=b.home[0]+dx;
        b.root.rotation.y=Math.cos(t*0.11+b.phase)>0?Math.PI/2:-Math.PI/2;
      }
    }
  }
  if(window.__cplRegisterTick)window.__cplRegisterTick('glb-crowd-lazy',step);
  else (function loop(now){requestAnimationFrame(loop);const dt=Math.min(0.05,(now-last)/1000);last=now;try{step(dt);}catch(e){}})(performance.now());
  start();
  const api={roster:ROSTER,target:TARGET,audit:()=>({roster:ROSTER.length,loaded,failed,bodies:bodies.map(b=>({id:b.id,h:b.root.userData.__rigNormalized}))})};
  window.__glbCrowd=api;return api;
}
export default installGlbCrowdLazy;
