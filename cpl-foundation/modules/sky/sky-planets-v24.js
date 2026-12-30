// Sky/Planets/Cloud-Boxes V24 (B-ring spokes + low-sun cloud shadow
// elongation, Pope Dec 30) additive on V3-V23. Pope law: DO NOT move/remove
// anything. Blueprint positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V23 now WIRED by surgeon (modules/sky-v23.js imports exact byte-copy
// in modules/sky/, cmp-verified this cycle; index 241,712 B, SkyPlanetsV24
// grep=0 — not touched). Rings had density/Saturnshine but no spokes: real
// spokes are micron dust electrostatically levitated over the OUTER B ring
// (~1.6-1.9R, clustered near synchronous orbit ~1.86R), quasi-radial wedges
// with Gaussian azimuthal profiles, corotating with the magnetic field
// (~planet spin, not Kepler shear), transient (form/fade over hours, radial
// termini expand ~0.5 km/s), seasonal — activity surges when the Sun is
// within ~10deg of the ring plane (equinox season, ~8yr centred on equinox,
// gone at solstice), predominant on the morning ansa (just out of planet
// shadow), dark in backscatter / bright in forward scatter, slightly bluer
// than the rings. V24: ONE spoke overlay disc 1.55R-1.93R (outer B only)
// as CHILD of each ringed planet (R>=8, cap 12, V13 exact seeded tilt),
// renderOrder -4 above V23 Saturnshine -5; 7 seeded spokes per planet,
// corotation drift + lifecycle fade in shader via uTime.
// Cloud ground shadows (V22) are circular, but a real shadow projected
// along a low sun is an ELLIPSE stretched down-sun: shadow length ~
// h*cot(elevation), and an oblate lobe's silhouette elongates along the sun
// azimuth while its penumbra widens and alpha dilutes (same blocked light
// spread over more ground, never black — blue skylight fill remains).
// V24: ONE elongated penumbra halo per largest lobe (cap 24), child of the
// lobe at world ground y=0.06 through the parent chain (V22 method),
// major axis down-sun, stretch from sun elevation + lobe oblateness,
// alpha diluted by 1/sqrt(stretch). Procedural, depthWrite off, fog off.
// Moved: 0. Usage: SkyPlanetsV24.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// Spoke strength at ring radius u in [0,1] (r/R=1.35+u, V13 mapping),
// azimuth offset dAz from spoke centre (radians, wrapped), sunZ = sun
// elevation sine over ring plane (0=equinox), morning = 0..1 morning-ansa
// weight. Outer B ring only: u 0.20..0.58, peak near synchronous orbit
// r=1.86R -> u=0.51. Season: surges |sunZ|<sin10deg~0.17, dead at solstice.
// Gaussian azimuthal profile (Cassini fits), radial termini soft.
function spoke(u,dAz,sunZ,morning){
 if(u<0.20||u>0.58)return 0;
 const radial=Math.exp(-Math.pow((u-0.51)/0.16,2))*
  Math.min(1,(u-0.20)/0.05)*Math.min(1,(0.58-u)/0.04);
 const az=Math.exp(-Math.pow(dAz/0.055,2)); // narrow wedge, Gaussian profile
 const season=Math.exp(-Math.pow(Math.abs(sunZ)/0.20,2)); // equinox surge
 const ansa=0.35+0.65*Math.max(0,Math.min(1,morning)); // morning predominant
 return radial*az*season*ansa;}
// Low-sun elongation: sun elevation sine sinEl, lobe world radius R,
// height h above ground. Projected silhouette of an oblate lobe (vertical
// semi-axis 0.32R) along sun rays stretches down-sun by the vertical extent
// projected through cot(elevation); penumbra from solar angular radius
// 0.00465rad over slant range h/sinEl. Alpha dilutes as area grows.
function elongate(sinEl,R,h){
 const s=Math.max(0.05,Math.min(1,sinEl));
 const cot=Math.sqrt(1-s*s)/s;
 const stretch=Math.min(3.2,1+0.32*cot*0.55); // oblate silhouette projection
 const penumbra=0.00465*(h/s); // solar disc blur over slant range
 const soft=Math.min(0.85,Math.max(0.18,(penumbra+0.6)/(R*stretch)));
 const alpha=0.30*(1-Math.exp(-R/5))*Math.exp(-h/170)/Math.sqrt(stretch);
 return {stretch:stretch,soft:soft,alpha:alpha,cot:cot};}
const SUN=[0.6,0.4,0.7]; // matches V20-V23
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){
 const l=Math.hypot(SUN[0],SUN[1],SUN[2]);
 return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];} // down-sun landing shift
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);} // xz-plane angle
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
const DISC_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*viewMatrix*wp;}'].join('\n');
// Spokes: 7 seeded wedges corotating slowly (magnetic corotation, not
// Kepler shear — rigid angular drift), each with lifecycle fade (form,
// persist, dissipate), morning-ansa bias, equinox season gate, slightly
// blue dust; dark in backscatter, brightens toward forward scatter via
// view/sun phase. Normal blending dark dust over bright B ring.
const SPOKE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;uniform float uSeed;',
 'varying vec2 vP;varying vec3 vW;',
 'float hashf(float n){return fract(sin(n*127.1+311.7)*43758.5453);}',
 'void main(){',
 ' float r=length(vP);float u=(r/uR-1.35);',
 ' if(u<0.20||u>0.58)discard;', // outer B ring only
 ' vec3 sun=normalize(vec3(0.6,0.7,0.4));', // V13/V21-V23 sunLocal
 ' float season=exp(-pow(abs(sun.z)/0.20,2.0));', // equinox surge
 ' float radial=exp(-pow((u-0.51)/0.16,2.0))', // peak near sync orbit 1.86R
 '  *min(1.0,(u-0.20)/0.05)*min(1.0,(0.58-u)/0.04);',
 ' float ang=atan(vP.y,vP.x);',
 ' vec2 sh=normalize(sun.xy);',
 ' float morning=0.5+0.5*dot(normalize(vP),vec2(-sh.y,sh.x));', // ansa bias
 ' float total=0.0;',
 ' for(int i=0;i<7;i++){float fi=float(i);',
 '  float centre=hashf(uSeed+fi*3.1)*6.28318+uTime*0.010;', // corotation drift
 '  float life=0.5+0.5*sin(uTime*0.05+hashf(uSeed+fi*7.7)*6.28318);',
 '  life=smoothstep(0.15,0.65,life);', // form / persist / dissipate
 '  float d=ang-centre;d=atan(sin(d),cos(d));',
 '  total+=exp(-pow(d/0.055,2.0))*life;}', // Gaussian azimuthal profile
 ' float s=radial*season*(0.35+0.65*morning)*min(total,1.2);',
 ' if(s<0.004)discard;',
 // phase: dark backscatter, bright forward scatter (micron dust)
 ' vec3 viewDir=normalize(cameraPosition-vW);',
 ' float phase=dot(viewDir,normalize(vec3(0.6,0.4,0.7)));',
 ' float fwd=smoothstep(0.15,0.85,phase);',
 ' vec3 darkCol=mix(vec3(0.10,0.12,0.22),tint,0.10);', // slightly bluer dust
 ' vec3 col=mix(darkCol,vec3(0.92,0.94,1.0),fwd*0.85);',
 ' gl_FragColor=vec4(col,s*0.38);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Elongated penumbra halo: ellipse in shader (vP.x = down-sun major axis),
// billow-broken, blue-enriched (direct sun blocked, skylight remains),
// alpha diluted by stretch. Sits under/around V22 circular core.
const HALO_FRAG=[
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
 ' float billow=fbm(vec2(cos(ang)*2.0+uSeed,sin(ang)*2.0-uSeed));',
 ' float r=length(vP)+(billow-0.5)*0.20;',
 ' float edge=smoothstep(1.0,1.0-uSoft,r);',
 // tail fades down-sun (+x): penumbra thins along the stretch
 ' float tail=1.0-0.35*smoothstep(-0.2,1.0,vP.x);',
 ' float alpha=uAlpha*edge*tail;',
 ' if(alpha<0.004)discard;',
 ' vec3 col=mix(vec3(0.18,0.24,0.44),tint,0.08);', // blue-enriched, never black
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
function hasSkyTag(o){
 if(!o||!o.userData)return false;
 return Object.keys(o.userData).some(k=>/^skyV\d+$/.test(k));}
function isRingedPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=8&&R<60))return false;
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false;
 if(o.material&&o.material.transparent)return false;
 if(hasSkyTag(o))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV24 ring spokes')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,spokes:0,cloudLobes:0,elongatedHalos:0,positionsMoved:0};
 let spokes=0,elongatedHalos=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0},uSeed:{value:pi*13.7+3.3}},
   vertexShader:DISC_VERT,fragmentShader:SPOKE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.55,R*1.93,160,1),mat);
  disc.name='SkyV24 ring spokes';disc.frustumCulled=false;disc.renderOrder=-4;
  if(disc.userData)disc.userData.skyV24=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt, coplanar
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});spokes++;});
 // elongated penumbra halos under largest airborne lobes
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.worldR>=1.2&&s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const sinEl=sunSinEl(),az=downSunAzimuth();
 if(THREE.PlaneGeometry)sized.slice(0,24).forEach((s,ci)=>{
  const g=elongate(sinEl,s.worldR,s.w.y);
  const off=shadowOffset(s.w.y);
  // halo centre shifted half the extra stretch down-sun from V22 core centre
  const extra=(g.stretch-1)*s.worldR*0.5;
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+11.1},
    uAlpha:{value:g.alpha},uSoft:{value:g.soft}},
   vertexShader:BLOB_VERT,fragmentShader:HALO_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-1;
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  halo.name='SkyV24 elongated shadow halo';halo.frustumCulled=false;
  halo.renderOrder=2; // with V22 ground blob layer, depth-tested
  if(halo.userData)halo.userData.skyV24=1;
  // child of lobe: local coords undo parent-chain scale, land at world
  // (landX, 0.06, landZ); rotate so local +x (plane) points down-sun.
  // Plane rotated x=-90deg maps local +y to world -z; yaw about world Y
  // via rotation order ZXY-equivalent: set z-rotation pre-tilt.
  if(halo.rotation){halo.rotation.x=-Math.PI/2;halo.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25,minor=s.worldR*1.25;
  if(halo.position&&halo.position.set)
   halo.position.set((landX-s.w.x)/s.w.sx,(0.06-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(halo.scale&&halo.scale.set)
   halo.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(halo);
  systems.push({mats:[mat],hostR:s.worldR,stretch:g.stretch,
   landing:[landX,landZ]});elongatedHalos++;});
 return {planets:Math.min(planets.length,12),spokes:spokes,
  cloudLobes:sized.length,elongatedHalos:elongatedHalos,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV24={enhance:enhance,tick:tick,spoke:spoke,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},SPOKE_FRAG:SPOKE_FRAG,HALO_FRAG:HALO_FRAG};
})(typeof window!=='undefined'?window:globalThis);
