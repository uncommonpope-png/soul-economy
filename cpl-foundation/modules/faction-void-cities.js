// faction-void-cities.js — Pope Dec 30 2026: each faction/gang gets its OWN
// void city, its OWN color, its OWN outfit. Sprinkled across the foundation
// main game, not only New City.
//
// Factions are the exact blueprint factions (prototype/modules/factions.js
// DEFS + dressFaction outfit) plus THE 222 FACETS rival gang
// (rival-gang-acid-tax/gang.js). Void cities are exact CPL voidCities
// entries (index.html) matched by color. Blueprint fighting still enters
// through the portal; this module stamps each gang's home pad in the CPL
// scene: colored ground ring, banner pole/flag, name sign, outfit spec
// for dressing any body that spawns there.
//
// Integrator (one merge push, with clean-screen-phone):
//   import('./modules/faction-void-cities.js')
//     .then(m=>{window.__factionCities=m.installFactionVoidCities(THREE,scene,{player})})
// Phone Teleport app: list FACTION_VOID_CITIES, tap -> player.position.set(x,y+24,z+70)
//   + enter blueprint seeded with that faction's territory corner.

export const FACTION_VOID_CITIES = [
  { id:'pink', name:'Pink Cloud', gang:'player faction',
    color:0xff5fa2, css:'#ff5fa2', dark:0x571233,
    voidCity:'Soul Home', x:-218, y:0, z:-288, padColor:0xffaa00,
    corner:[-10.5,25], target:0,
    outfit:'pink jacket (dark plum), pink chest panel, shoulder pads, back banner flag, bandana + tail, forearm band, sole stripe, name sprite, pink health bar' },
  { id:'receipts', name:'Receipts', gang:'rival crew west',
    color:0xe01f2e, css:'#ff3344', dark:0x4a0d14,
    voidCity:'Arena Core', x:-360, y:0, z:-21, padColor:0xff3355,
    corner:[-10.5,-28], target:5,
    outfit:'red jacket (dark blood), red chest panel, shoulder pads, back banner flag, bandana + tail, forearm band, sole stripe, name sprite, red health bar' },
  { id:'teal', name:'Teal Kings', gang:'rival crew east',
    color:0x0fbfae, css:'#2ee6c8', dark:0x073f3a,
    voidCity:'New City', x:313, y:0, z:179, padColor:0x00ffcc,
    corner:[10.5,-28], target:5,
    outfit:'teal jacket (dark teal), teal chest panel, shoulder pads, back banner flag, bandana + tail, forearm band, sole stripe, name sprite, teal health bar' },
  { id:'police', name:'Police', gang:'the law, not a gang',
    color:0x2f7bff, css:'#5aa2ff', dark:0x16264f,
    voidCity:'Neon Citadel', x:2090, y:39.6, z:221, padColor:0x00ccff,
    corner:[10.5,25], target:3,
    outfit:'blue jacket (dark navy), blue chest panel, shoulder pads, back banner flag, bandana + tail, forearm band, sole stripe, name sprite, blue health bar' },
  { id:'facets222', name:'THE 222 FACETS', gang:'rival crew, six facets',
    color:0xff2e88, css:'#ff2e88', dark:0x141014,
    voidCity:'Soul Arena', x:-1048, y:-8.8, z:-2792, padColor:0xff4488,
    corner:[0,0], target:6,
    outfit:'per-facet colorway (bubblegum home / hot-pink war / blackout): Original #ffd3e6+#ff2e88, Pink Braids #ff2e88, Blonde Bob black+#ff7eb6, Teal Pigtails #ff7eb6+#1fc8c0, Red Waves black+#c81e2b, Silver Ponytail black+#c9ccd6; hair is the facet tell' },
];

export function factionByVoidCity(name){
  return FACTION_VOID_CITIES.find(f=>f.voidCity===name)||null;
}

export function installFactionVoidCities(THREE, scene, opts={}){
  const group=new THREE.Group(); group.name='faction-void-cities';
  const signs=[];
  for(const f of FACTION_VOID_CITIES){
    const home=new THREE.Group();
    home.name='faction-home-'+f.id;
    home.position.set(f.x,f.y,f.z);
    // ground ring in faction color (territory ring, factions.js style)
    const ring=new THREE.Mesh(
      new THREE.RingGeometry(14,17,48),
      new THREE.MeshBasicMaterial({color:f.color,transparent:true,opacity:0.55,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2; ring.position.y=1.2; home.add(ring);
    const disc=new THREE.Mesh(
      new THREE.CircleGeometry(14,48),
      new THREE.MeshBasicMaterial({color:f.dark,transparent:true,opacity:0.35,side:THREE.DoubleSide}));
    disc.rotation.x=-Math.PI/2; disc.position.y=1.1; home.add(disc);
    // banner pole + flag (territory banner, flips with owner in blueprint)
    const pole=new THREE.Mesh(
      new THREE.CylinderGeometry(0.18,0.18,11,10),
      new THREE.MeshStandardMaterial({color:0x222228,roughness:0.6}));
    pole.position.y=6.5; home.add(pole);
    const flag=new THREE.Mesh(
      new THREE.BoxGeometry(4.2,2.4,0.12),
      new THREE.MeshStandardMaterial({color:f.color,emissive:f.color,emissiveIntensity:0.55,roughness:0.7}));
    flag.position.set(2.2,10.4,0); home.add(flag);
    const orb=new THREE.Mesh(
      new THREE.SphereGeometry(0.7,16,12),
      new THREE.MeshBasicMaterial({color:f.color}));
    orb.position.y=12.4; home.add(orb);
    // name sign sprite: GANG — VOID CITY
    try{
      const c=document.createElement('canvas'); c.width=1024; c.height=192;
      const g=c.getContext('2d');
      g.fillStyle='rgba(5,5,16,0.82)'; g.fillRect(0,0,1024,192);
      g.strokeStyle=f.css; g.lineWidth=10; g.strokeRect(8,8,1008,176);
      g.textAlign='center';
      g.fillStyle=f.css; g.font='900 72px system-ui,sans-serif';
      g.fillText(f.name.toUpperCase(),512,86);
      g.fillStyle='#ffffff'; g.font='800 52px system-ui,sans-serif';
      g.fillText(f.voidCity+' · home turf',512,156);
      const tex=new THREE.CanvasTexture(c);
      const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
      spr.scale.set(34,6.4,1); spr.position.y=17; home.add(spr); signs.push(spr);
    }catch(e){ /* sign is decoration; ring/flag still mark the turf */ }
    group.add(home);
  }
  scene.add(group);
  return { group, factions:FACTION_VOID_CITIES, signs,
           teleportList:FACTION_VOID_CITIES.map(f=>({label:f.name+' — '+f.voidCity,css:f.css,x:f.x,y:f.y,z:f.z})) };
}
