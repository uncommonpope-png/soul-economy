// Sky/Planets/Cloud-Boxes V23 (Saturnshine on rings + cloud shadow on lower
// deck, Pope Dec 30) additive on V3-V22. Pope law: DO NOT move/remove
// anything. Blueprint positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V22 now WIRED by surgeon (modules/sky-v22.js imports exact byte-copy
// in modules/sky/, cmp-verified this cycle; index 241,190 B, SkyPlanetsV23
// grep=0 — not touched). V22 lit the planet night side with ringshine; the
// reciprocal term was missing: Saturnshine — sunlight reflected off the
// planet onto its rings. Real behaviour (Cassini equinox): planetshine
// vastly dominates direct ring sunlight near equinox (direct term ~|sun.z|
// over the ring plane), rings are brightest SUNWARD of the planet (that
// sector faces the lit hemisphere), denser ring regions shine brighter in
// Saturnshine (density-mirrored, Cassini/Encke/Keeler stay dark), inner
// rings get more (planet solid angle ~(R/r)^2), and the sparse F ring
// forward-scatters anomalously bright. V23: ONE additive ring disc overlay
// 1.35R-2.35R (exact V13 extent) as CHILD of each ringed planet (R>=8,
// cap 12, same seeded V13 tilt), renderOrder -5 above V13 disc -6.
// Cloud boxes cast on the city (V22) but not on each other: real upper decks
// cast distinctive shadows on lower cloud layers (NASA EO-1 stratus-on-
// stratus; cumulus shadow tubes land on lower haze/deck, slate-blue, never
// black — skylight fill remains). V23 deck shadow: for the largest lobes,
// find a real lower lobe whose top the down-sun shadow actually lands on
// (dy 3-70, landing within receiver radius), ONE billow-broken blob on that
// receiver's top (cap 40, one per receiver), child of the RECEIVER so it
// rides the deck it darkens; alpha by caster thickness + deck gap, penumbra
// softness by gap. Procedural only, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV23.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring density mirrored exactly: C sparse, B densest, Cassini thin,
// A with Encke/Keeler gaps, F sliver. Saturnshine brightness tracks density.
function density(u){
 if(u<0||u>1)return 0;
 let d;
 if(u<0.20)d=0.16+0.10*(u/0.20);
 else if(u<0.58)d=0.92+0.08*Math.sin(u*140.0);
 else if(u<0.68)d=0.07;
 else if(u<0.97){d=0.62+0.10*Math.sin(u*110.0+2.0);
  if(Math.abs(u-0.82)<0.012)d=0.02;
  if(Math.abs(u-0.945)<0.006)d=0.02;}
 else d=0.85;
 d*=Math.min(1,u/0.03)*Math.min(1,(1-u)/0.015+0.15);
 return Math.max(0,Math.min(1,d));}
// Saturnshine at ring radius u in [0,1] (r/R=1.35+u), azimuth cosine a =
// dot(ringPointDir, sunHorizDir) (+1 sunward sector, -1 anti-sun), sunZ =
// normalized sun elevation sine over ring plane (0 = equinox). Normalized
// ~0..1.6. Terms: density (denser shines brighter) x planet solid angle
// (1.35/(1.35+u))^2 (inner rings see a bigger planet) x phase (sunward
// sector faces the lit hemisphere; anti-sun sees the dark face, 0.06 floor
// for limb scatter) x equinox contrast (direct ring sun ~|sunZ|, so
// planetshine dominates as sunZ->0; capped, never infinite) x F-ring
// forward-scatter boost on the sparse outer sliver.
function saturnShine(u,a,sunZ){
 const d=density(u);
 if(d<=0)return 0;
 const solid=Math.pow(1.35/(1.35+u),2);
 const phase=0.06+0.94*Math.pow(Math.max(0,(1+a)/2),1.6);
 const contrast=Math.min(1.6,0.55/(0.30+1.35*Math.abs(sunZ)));
 const fBoost=(u>0.97)?1.35:1;
 return d*solid*phase*contrast*fBoost;}
// Cloud-on-cloud deck shadow: caster world radius R, deck gap dy (caster
// centre height above receiver top). Sun matches V20-V22 normalize(0.6,0.4,0.7).
const SUN=[0.6,0.4,0.7];
function shadowOffset(dy){
 const l=Math.hypot(SUN[0],SUN[1],SUN[2]);
 const sx=SUN[0]/l,sy=SUN[1]/l,sz=SUN[2]/l;
 return [-sx/sy*dy,-sz/sy*dy];} // landing shift from caster centre xz
function deckShadow(dy,R){
 // stronger than the ground blob: bright receiver deck, less skylight fill
 // in a thin inter-deck gap; still never black (scattered fill remains)
 const alpha=0.52*(1-Math.exp(-R/4.5))*Math.exp(-dy/90);
 const radiusFactor=1+(0.0093*dy)/Math.max(R,0.001)+Math.min(0.30,dy*0.002);
 const soft=Math.min(0.75,Math.max(0.15,(0.0093*dy+0.7)/(R*radiusFactor)));
 return {alpha:alpha,radiusFactor:radiusFactor,soft:soft};}
// World position/scale through parent chain (V22 method; sky groups drift,
// never tumble).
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
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// Saturnshine overlay: vP in ring plane (disc carries V13 tilt), sun local
// matches V13/V21/V22 (0.6,0.7,0.4). Additive planet-coloured light only
// where ring ice actually is (density), sunward-bright, equinox-dominant.
const SHINE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'float dens(float u){',
 ' if(u<0.0||u>1.0)return 0.0;float d;',
 ' if(u<0.20)d=0.16+0.10*(u/0.20);',
 ' else if(u<0.58)d=0.92+0.08*sin(u*140.0);',
 ' else if(u<0.68)d=0.07;',                        // Cassini: stays dark
 ' else if(u<0.97){d=0.62+0.10*sin(u*110.0+2.0);',
 '  if(abs(u-0.82)<0.012)d=0.02;',                 // Encke gap
 '  if(abs(u-0.945)<0.006)d=0.02;}',               // Keeler gap
 ' else d=0.85;',                                  // F sliver
 ' d*=min(1.0,u/0.03)*min(1.0,(1.0-u)/0.015+0.15);',
 ' return clamp(d,0.0,1.0);}',
 'void main(){',
 ' float r=length(vP);',
 ' float u=(r/uR-1.35)/1.0;',
 ' float d=dens(u);',
 ' if(d<0.004)discard;',
 ' vec3 sun=normalize(vec3(0.6,0.7,0.4));', // same sunLocal V13/V21/V22
 ' vec2 sh=normalize(sun.xy);',
 ' float a=dot(normalize(vP),sh);', // +1 sunward sector faces lit planet
 ' float solid=pow(1.35/(1.35+u),2.0);', // planet solid angle ~(R/r)^2
 ' float phase=0.06+0.94*pow(max(0.0,(1.0+a)*0.5),1.6);',
 ' float contrast=min(1.6,0.55/(0.30+1.35*abs(sun.z)));', // equinox wins
 ' float fBoost=(u>0.97)?1.35:1.0;', // F ring forward-scatters bright
 ' float shine=d*solid*phase*contrast*fBoost;',
 ' if(shine<0.004)discard;',
 // planet-coloured light: warm tint of the globe it bounced off
 ' vec3 col=mix(vec3(0.94,0.88,0.76),tint,0.45);',
 ' gl_FragColor=vec4(col,shine*0.42);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// deck shadow blob: slate blue-grey (skylight fill, never black), billow-
// broken outline mirroring the caster, penumbra ramp from deck gap.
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
 ' float r=length(vP)+(billow-0.5)*0.22;',
 ' float edge=smoothstep(1.0,1.0-uSoft,r);',
 ' float core=0.70+0.30*smoothstep(0.85,0.0,r);',
 ' float alpha=uAlpha*edge*core;',
 ' if(alpha<0.004)discard;',
 ' vec3 col=mix(vec3(0.16,0.20,0.38),tint,0.08);', // slate, never black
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false; // enhancer shells (silver/underside/etc.)
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV23 saturnshine')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,saturnshine:0,cloudLobes:0,deckShadows:0,positionsMoved:0};
 let saturnshine=0,deckShadows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:SHINE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
   blending:THREE.AdditiveBlending});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),mat);
  disc.name='SkyV23 saturnshine';disc.frustumCulled=false;disc.renderOrder=-5;
  if(disc.userData)disc.userData.skyV23=1;
  // same seeded axial tilt V13 gave the ring group: overlay coplanar exactly
  const tilt=0.32+hash(pi+3)*0.35;
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R,tilt:tilt});saturnshine++;});
 // deck shadows: pair largest casters with a real lower receiver lobe
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx),
    topY:w.y+lobe.geometry.parameters.radius*Math.abs(w.sy)};})
  .filter(s=>s.worldR>=1.2);
 const casters=sized.filter(s=>s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const usedReceiver=new Set();
 if(THREE.PlaneGeometry)casters.forEach((caster,ci)=>{
  if(deckShadows>=40)return;
  let best=null;
  sized.forEach(rec=>{
   if(rec.lobe===caster.lobe||usedReceiver.has(rec.lobe))return;
   const dy=caster.w.y-rec.topY;
   if(dy<3||dy>70)return; // shadow tube must actually reach a lower deck
   const off=shadowOffset(dy);
   const landX=caster.w.x+off[0],landZ=caster.w.z+off[1];
   const dist=Math.hypot(landX-rec.w.x,landZ-rec.w.z);
   if(dist>rec.worldR*1.15)return; // landing must fall on the receiver
   if(!best||dist<best.dist)best={rec:rec,dy:dy,landX:landX,landZ:landZ,dist:dist};});
  if(!best)return;
  const rec=best.rec,rw=rec.w;
  const g=deckShadow(best.dy,caster.worldR);
  const seed=ci*2.399+7.7;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:seed},
    uAlpha:{value:g.alpha},uSoft:{value:g.soft}},
   vertexShader:BLOB_VERT,fragmentShader:BLOB_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-2;
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  blob.name='SkyV23 cloud deck shadow';blob.frustumCulled=false;
  blob.renderOrder=3; // over receiver deck top, depth-tested vs caster above
  if(blob.userData)blob.userData.skyV23=1;
  if(blob.rotation)blob.rotation.x=-Math.PI/2;
  // child of RECEIVER: local coords undo parent-chain scale so the blob
  // sits at world (landing xz, receiver top+0.06) and rides the lower deck.
  const worldRad=caster.worldR*g.radiusFactor;
  if(blob.position&&blob.position.set)
   blob.position.set((best.landX-rw.x)/rw.sx,(rec.topY+0.06-rw.y)/rw.sy,
    (best.landZ-rw.z)/rw.sz);
  if(blob.scale&&blob.scale.set)
   blob.scale.set(worldRad/Math.abs(rw.sx),worldRad/Math.abs(rw.sz),1);
  if(rec.lobe.add)rec.lobe.add(blob);
  usedReceiver.add(rec.lobe);
  systems.push({mats:[mat],hostR:caster.worldR,dy:best.dy,
   landing:[best.landX,best.landZ]});deckShadows++;});
 return {planets:Math.min(planets.length,12),saturnshine:saturnshine,
  cloudLobes:sized.length,deckShadows:deckShadows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV23={enhance:enhance,tick:tick,saturnShine:saturnShine,
 density:density,deckShadow:deckShadow,shadowOffset:shadowOffset,
 worldOf:worldOf,hash:hash,
 systems:function(){return systems;},SHINE_FRAG:SHINE_FRAG,BLOB_FRAG:BLOB_FRAG};
})(typeof window!=='undefined'?window:globalThis);
