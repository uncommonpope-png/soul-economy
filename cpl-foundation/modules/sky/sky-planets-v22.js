// Sky/Planets/Cloud-Boxes V22 (planet ringshine on night side + cloud-box
// ground shadow, Pope Dec 30) additive on V3-V21. Pope law: DO NOT move/remove
// anything. Blueprint positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V21 now WIRED by surgeon (modules/sky-v21.js + modules/sky/ exact
// byte-copy, cmp-verified this cycle; index 240,672 B, SkyPlanetsV22 grep=0 —
// not touched). V21 rings shadow the day side, but the night side stayed dead
// black: real Saturn's night side is lit by ringshine — sunlight reflected off
// the sunlit ring face (~2.5% of direct sun), strongest in the hemisphere on
// the sunlit side of the ring plane, a MINIMUM at the equator (thin rings are
// edge-on there, effective area -> 0), weaker transmitted light in the far
// hemisphere, and zero at equinox when sunlight grazes the ring plane edge-on.
// V22 ringshine shell R*1.004 (under V21 ring shadow 1.006, under V16 bands
// 1.009) as CHILD of each ringed planet (R>=8, cap 12, same seeded V13 tilt).
// Cloud boxes darkened their own undersides (V21) but cast nothing on the
// city: real cumulus shadows land displaced down-sun by height/tan(sun
// elevation), blue-enriched (direct sun blocked, blue skylight remains),
// never black, edge softened by the sun's angular size (penumbra ~0.0093 rad
// x height) plus in-cloud scattering spread, centre fading as height grows.
// V22 ground blob: ONE plane per lobe (cap 40 largest), child of the lobe so
// it drifts with its cloud group, placed at ground y=0.07 through the parent
// chain (real lobes live in groups at y 18-52, group scale 0.8-2.2, lobe
// scale.y 0.32 — world height/offset/scale are computed, never assumed).
// Procedural only, depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV22.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// Ringshine at unit-sphere point p (ring-local frame, ring plane z=0) for sun
// direction sun (ring-local). Normalized 0..1 (physical peak ~2.5% of direct
// sun; shader maps to visible alpha). Latitude factor 2|z|sqrt(1-z^2): zero
// at equator (rings edge-on, no area), peak at 45deg, zero at pole (annulus
// seen face-on but grazing incidence on the surface). Hemisphere on the
// sunlit ring face gets reflected light (1.0); far hemisphere only light
// transmitted/scattered through the rings (0.22). Season: |sun.z| is the sun
// elevation sine over the ring plane — equinox (sun.z=0) kills ringshine.
// Night factor: day side already sunlit, ringshine adds nothing there.
// Azimuth: planet's own shadow darkens the anti-sun ring sector, so shine
// dips slightly for points facing away from the sun's ring-plane projection.
function ringShine(p,sun){
 const l=Math.hypot(sun[0],sun[1],sun[2])||1;
 const s=[sun[0]/l,sun[1]/l,sun[2]/l];
 const dot=p[0]*s[0]+p[1]*s[1]+p[2]*s[2];
 const night=Math.min(1,Math.max(0,(-dot+0.08)/0.55));
 if(night<=0)return 0;
 const z=Math.max(-1,Math.min(1,p[2]));
 const lat=2*Math.abs(z)*Math.sqrt(Math.max(0,1-z*z)); // 0 equator, 1 at 45deg
 const hemi=(z*s[2]>=0)?1:0.22; // reflected vs transmitted-through-rings
 const season=Math.min(1,Math.abs(s[2])/0.45); // equinox -> 0
 const rh=Math.hypot(p[0],p[1]),sh=Math.hypot(s[0],s[1]);
 const az=(rh>1e-6&&sh>1e-6)?(p[0]*s[0]+p[1]*s[1])/(rh*sh):0;
 const sector=0.88+0.12*az; // planet shadow eats the anti-sun ring sector
 return night*night*lat*hemi*season*sector;}
// Cloud ground shadow: centre alpha, radius growth, edge softness, and the
// down-sun ground offset for a lobe of world radius R at world height h.
// Sun world dir matches V20/V21 cloud sun normalize(0.6,0.4,0.7).
const SUN=[0.6,0.4,0.7];
function shadowOffset(h){
 const l=Math.hypot(SUN[0],SUN[1],SUN[2]);
 const sx=SUN[0]/l,sy=SUN[1]/l,sz=SUN[2]/l;
 return [-sx/sy*h,-sz/sy*h];} // ground hit of ray through lobe centre
function groundShadow(h,R){
 // centre darkness: thick large lobes block more direct sun; height lets
 // diffuse skylight fill in, so alpha fades and never reaches black
 const alpha=0.42*(1-Math.exp(-R/5))*Math.exp(-h/160);
 // radius grows: solar penumbra (0.0093 rad x h) + scattering spread in cloud
 const radiusFactor=1+(0.0093*h)/Math.max(R,0.001)+Math.min(0.35,h*0.0025);
 // edge softness fraction: penumbra width over shadow radius, floored so
 // low clouds still read soft, capped so high clouds keep a core
 const soft=Math.min(0.75,Math.max(0.18,(0.0093*h+0.9)/(R*radiusFactor)));
 return {alpha:alpha,radiusFactor:radiusFactor,soft:soft};}
// World position/scale through the parent chain (lobes live in drifting
// groups; planets may too). Rotation of parents is ignored — sky groups
// drift/translate, they do not tumble (verified in index sky layer).
function worldOf(o){
 let x=o.position?o.position.x:0,y=o.position?o.position.y:0,
     z=o.position?o.position.z:0;
 let sx=o.scale?o.scale.x:1,sy=o.scale?o.scale.y:1,sz=o.scale?o.scale.z:1;
 let p=o.parent;
 while(p){
  const psx=p.scale?p.scale.x:1,psy=p.scale?p.scale.y:1,psz=p.scale?p.scale.z:1;
  x=(p.position?p.position.x:0)+x*psx;
  y=(p.position?p.position.y:0)+y*psy;
  z=(p.position?p.position.z:0)+z*psz;
  sx*=psx;sy*=psy;sz*=psz;p=p.parent;}
 return {x:x,y:y,z:z,sx:sx,sy:sy,sz:sz};}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// ringshine shell: vLocal is ring-frame (shell carries V13 tilt), plane z=0
const SHINE_FRAG=[
 'uniform vec3 tint;uniform float uTime;',
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){',
 ' vec3 p=vLocal;',
 ' vec3 sun=normalize(vec3(0.6,0.7,0.4));', // same sunLocal V13/V21 use
 ' float night=clamp((-dot(p,sun)+0.08)/0.55,0.0,1.0);',
 ' if(night<=0.001)discard;', // day side: direct sun swamps ringshine
 ' float lat=2.0*abs(p.z)*sqrt(max(0.0,1.0-p.z*p.z));', // 0 equator, peak 45deg
 ' float hemi=(p.z*sun.z>=0.0)?1.0:0.22;', // reflected vs transmitted
 ' float season=min(1.0,abs(sun.z)/0.45);', // equinox kills ringshine
 ' float shine=night*night*lat*hemi*season;',
 // ringshine reveals the banding it falls on, faint latitude striping
 ' shine*=0.90+0.10*sin(p.z*46.0);',
 ' if(shine<0.004)discard;',
 // warm ivory ring light (icy rings), planet tint folded in, never white-hot
 ' vec3 col=mix(vec3(0.92,0.86,0.72),tint,0.28);',
 ' gl_FragColor=vec4(col,shine*0.36);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;', // plane 2x2: vP in [-1,1]
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// ground blob: blue-enriched shadow (direct sun blocked, blue skylight
// remains — measured strongest in cumulus shadows), billow-broken edge so
// the shadow shape mirrors the cloud, penumbra softness from height.
const BLOB_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;',
 'varying vec2 vP;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 'void main(){',
 ' float ang=atan(vP.y,vP.x);',
 ' float billow=fbm(vec2(cos(ang)*2.2+uSeed,sin(ang)*2.2-uSeed));',
 ' float r=length(vP)+(billow-0.5)*0.22;', // cauliflower shadow outline
 ' float edge=smoothstep(1.0,1.0-uSoft,r);', // penumbra ramp
 ' float core=0.72+0.28*smoothstep(0.85,0.0,r);', // umbra core darker
 ' float alpha=uAlpha*edge*core;',
 ' if(alpha<0.004)discard;',
 // blue-enriched, never black: skylight fill remains in the shadow
 ' vec3 col=mix(vec3(0.08,0.12,0.30),tint,0.10);',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
function isRingedPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=8&&R<60))return false; // same gate as V13 rings / V21 ring shadow
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false;
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&o.userData.skyV22)return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(o.userData&&o.userData.skyV22)return false;
 if(/silver|crepuscular|ray shaft|underside|ground shadow/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV22 ringshine')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,ringshine:0,cloudLobes:0,groundShadows:0,positionsMoved:0};
 let ringshine=0,groundShadows=0;
 planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},uTime:{value:0}},
   vertexShader:VERT,fragmentShader:SHINE_FRAG,
   transparent:true,depthWrite:false,side:THREE.FrontSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.004,64,48),mat);
  shell.name='SkyV22 ringshine';shell.frustumCulled=false;shell.renderOrder=-9;
  if(shell.userData)shell.userData.skyV22=1;
  // same seeded axial tilt V13 gave the ring group / V21 shadow shell
  const tilt=0.32+hash(pi+3)*0.35;
  if(shell.rotation){shell.rotation.x=tilt;shell.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R,tilt:tilt});ringshine++;});
 // largest lobes first: their shadows are the ones the city reads
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.w.y>6&&s.w.y<90&&s.worldR>=1.2)
  .sort((a,b)=>b.worldR-a.worldR).slice(0,40);
 if(THREE.PlaneGeometry)sized.forEach((s,li)=>{
  const lobe=s.lobe,w=s.w,R=lobe.geometry.parameters.radius;
  const g=groundShadow(w.y,s.worldR);
  const off=shadowOffset(w.y);
  const seed=li*2.399+4.1;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[li%4]):TINTS[li%4]},
    uTime:{value:0},uSeed:{value:seed},
    uAlpha:{value:g.alpha},uSoft:{value:g.soft}},
   vertexShader:BLOB_VERT,fragmentShader:BLOB_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-1;
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  blob.name='SkyV22 cloud ground shadow';blob.frustumCulled=false;
  blob.renderOrder=2; // over ground plates, depth-tested against buildings
  if(blob.userData)blob.userData.skyV22=1;
  if(blob.rotation)blob.rotation.x=-Math.PI/2;
  // child of lobe: local coords undo parent-chain scale so the blob lands
  // at world (lobe + down-sun offset, ground y=0.07) and drifts with cloud.
  // Plane extent maps to world XZ, so parent scale.y flatten cannot shrink
  // it; blob scale R*radiusFactor x parent sx = world shadow radius.
  if(blob.position&&blob.position.set)
   blob.position.set(off[0]/w.sx,(0.07-w.y)/w.sy,off[1]/w.sz);
  if(blob.scale&&blob.scale.set)
   blob.scale.set(R*g.radiusFactor,R*g.radiusFactor,1);
  if(lobe.add)lobe.add(blob);
  systems.push({mats:[mat],hostR:R,worldY:w.y,offset:off});groundShadows++;});
 return {planets:Math.min(planets.length,12),ringshine:ringshine,
  cloudLobes:sized.length,groundShadows:groundShadows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV22={enhance:enhance,tick:tick,ringShine:ringShine,
 groundShadow:groundShadow,shadowOffset:shadowOffset,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},SHINE_FRAG:SHINE_FRAG,BLOB_FRAG:BLOB_FRAG};
})(typeof window!=='undefined'?window:globalThis);
