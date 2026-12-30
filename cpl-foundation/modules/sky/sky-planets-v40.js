// Sky/Planets/Cloud-Boxes V40 (Dawes Gap plateau + cloud-box
// undenary bow sunward, Pope Dec 30) additive on V3-V39.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V39 WIRED by surgeon since last cycle (modules/sky-v39.js
// + exact byte-copy modules/sky/sky-planets-v39.js, cmp-verified
// this cycle; index imports sky-v39, 250,062 B; manifest v39
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo, but the DAWES GAP was still unmarked:
// outermost/narrowest outer-C gap, only ~20-21 km wide at
// 90,200-90,221 km (1.497R), bordered on its inner edge by an
// unusually opaque 62 km plateau-like feature (90,138-90,200 km,
// tau 0.2-1, ex-1.495RS ringlet, NOT detached from C ring), gap +
// embedded feature showing free + forced perturbations, outer edge
// sympathetically forced by the nearby feature (Nicholson 2014).
// V40: ONE disc 1.460R-1.530R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 10 over V39
// Colombo 9: dark narrow lane (width exaggerated, labelled),
// bright streaky plateau band hard against inner edge, outer edge
// wobbling in sympathy (free + forced harmonics), C background.
// Cloud bows stopped at denary (V39): UNDENARY = 11 internal
// reflections, SUN-centred ~100deg, in CLEAR sky (clear of sun
// glow, like nonary), <=1% primary, odd order so red OUTER /
// violet inner, very broad and dim, colours dispersed wide.
// Game proxy (labelled): ONE faint ellipse per largest airborne
// lobe (cap 24), centre shifted sunward by 100/45 radius ratio vs
// V33 quaternary, footprint x2.267, ground y=0.22, renderOrder
// 17 over V39 denary 16. Procedural, depthWrite off, fog off.
// Moved: 0.
// Usage: SkyPlanetsV40.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V39
function sunSinEl(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);return SUN[1]/l;}
function shadowOffset(h){return [-SUN[0]/SUN[1]*h,-SUN[2]/SUN[1]*h];}
function downSunAzimuth(){return Math.atan2(-SUN[2],-SUN[0]);}
function elongate(sinEl,R,h){
 const s=Math.max(0.05,Math.min(1,sinEl));
 const cot=Math.sqrt(1-s*s)/s;
 const stretch=Math.min(3.2,1+0.32*cot*0.55);
 const penumbra=0.00465*(h/s);
 const soft=Math.min(0.85,Math.max(0.18,(penumbra+0.6)/(R*stretch)));
 const alpha=0.30*(1-Math.exp(-R/5))*Math.exp(-h/170)/Math.sqrt(stretch);
 return {stretch:stretch,soft:soft,alpha:alpha,cot:cot};}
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

// Dawes Gap facts (Nicholson 2014, PDS Rings table, USGS): gap
// 90,200-90,221 km (~21 km, outermost/narrowest outer-C gap),
// centre 90,210 km = 1.497R; embedded plateau 90,138-90,200 km
// 62 km wide tau 0.2-1 on inner edge, not detached; free + forced
// perturbations, outer edge sympathetically forced by plateau.
const DAWES={gapR:90210/60268,gapKm:21,innerR:1.460,outerR:1.530,
 plateauKm:62,plateauInnerKm:90138,plateauOuterKm:90200,
 tauMin:0.2,tauMax:1.0,detached:false,sympatheticOuterEdge:true};
function dawesOuterEdgeR(theta,t){
 // outer edge sympathetically forced: free (m=1 precession proxy)
 // + forced (m=2) harmonics, amplitude exaggerated labelled
 const th=theta||0,tt=t||0;
 return 1.5005+0.0018*Math.cos(th-tt*0.21)+0.0009*Math.cos(2*th-tt*0.47);}
function dawesDensity(rRatio,theta,t){
 if(rRatio<DAWES.innerR||rRatio>DAWES.outerR)return 0;
 const th=theta||0,tt=t||0;
 let d=0.18; // C-ring background tau 0.05-0.35
 // bright streaky plateau hard against inner edge (exaggerated
 // width labelled): elongated azimuthal streaks, sharp edges
 const plat=1/(1+Math.exp((rRatio-1.4960)/0.0009))*
            1/(1+Math.exp(-(rRatio-1.4860)/0.0012));
 const streak=0.75+0.25*Math.sin(th*46+Math.sin(th*7+tt*0.05)*2.0);
 d+=0.95*plat*streak;
 // dark cleared Dawes lane between plateau and wobbling outer edge
 const lane=1/(1+Math.exp(-(rRatio-1.4960)/0.0009))*
            1/(1+Math.exp((rRatio-dawesOuterEdgeR(th,tt))/0.0009));
 d*= (1-0.92*lane); d+=0.02*lane;
 // outer C shoulder beyond sympathetically forced edge
 d+=0.35/(1+Math.exp(-(rRatio-dawesOuterEdgeR(th,tt))/0.0025));
 return d;}
// Undenary bow: 11 internal reflections, sun-centred ~100deg,
// clear sky, <=1% primary, red OUTER (odd order), broad/dim.
const UNDENARY={radiusDeg:100,reflections:11,brightness:0.01,
 sunCentred:true,redInner:false,clearSky:true,
 radiusRatio:100/45,footprint:1.02*100/45};
function undenaryRadiusDeg(){return UNDENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function undenaryColour(r){
 // r=1 at bow centre; very broad, red outer, violet inner
 const band=Math.exp(-Math.pow((r-1.00)/0.38,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-1.28)/0.09,2)); // red OUTER
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-0.72)/0.09,2)); // violet INNER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const DAWES_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.460||rr>1.530)discard;',                // Dawes zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.18;',                               // C-ring background
 ' float plat=1.0/(1.0+exp((rr-1.4960)/0.0009))*1.0/(1.0+exp(-(rr-1.4860)/0.0012));',
 ' float streak=0.75+0.25*sin(theta*46.0+sin(theta*7.0+uTime*0.05)*2.0);',
 ' dens+=0.95*plat*streak;',                        // opaque streaky plateau, inner edge
 ' float outerEdge=1.5005+0.0018*cos(theta-uTime*0.21)+0.0009*cos(2.0*theta-uTime*0.47);',
 ' float lane=1.0/(1.0+exp(-(rr-1.4960)/0.0009))*1.0/(1.0+exp((rr-outerEdge)/0.0009));',
 ' dens*=(1.0-0.92*lane);dens+=0.02*lane;',         // cleared ~21km Dawes lane
 ' dens+=0.35/(1.0+exp(-(rr-outerEdge)/0.0025));',  // outer C shoulder, sympathetic edge
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.86,0.88,0.94),tint,0.08);',
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const UNDENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.38,2.0));',      // undenary ~100deg sun-centred, broad clear-sky
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.b+=0.05*exp(-pow((r-0.72)/0.09,2.0));',     // violet INNER edge, odd order
 ' col.r+=0.05*exp(-pow((r-1.28)/0.09,2.0));',     // red OUTER edge',
 ' col=mix(col,col*tint*1.6,0.05);',
 ' float alpha=clamp(uAlpha*edge*max(col.r,max(col.g,col.b))*2.2,0.0,0.70);',
 ' if(alpha<0.004)discard;',
 ' gl_FragColor=vec4(col*2.6,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV40 Dawes Gap plateau')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,dawesDiscs:0,cloudLobes:0,undenaryBows:0,positionsMoved:0};
 let dawesDiscs=0,undenaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:DAWES_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*DAWES.innerR,R*DAWES.outerR,220,1),mat);
  disc.name='SkyV40 Dawes Gap plateau';disc.frustumCulled=false;
  disc.renderOrder=10; // above V39 Colombo 9
  if(disc.userData)disc.userData.skyV40=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});dawesDiscs++;});
 const sized=lobes.map(lobe=>{
   const w=worldOf(lobe);
   return {lobe:lobe,w:w,worldR:lobe.geometry.parameters.radius*Math.abs(w.sx)};})
  .filter(s=>s.worldR>=1.2&&s.w.y>6&&s.w.y<95)
  .sort((a,b)=>b.worldR-a.worldR);
 const sinEl=sunSinEl(),az=downSunAzimuth();
 if(THREE.PlaneGeometry)sized.slice(0,24).forEach((s,ci)=>{
  const g=elongate(sinEl,s.worldR,s.w.y);
  const off=shadowOffset(s.w.y);
  const extra=(g.stretch-1)*s.worldR*0.5;
  // undenary is SUN-centred ~100deg clear sky: shift centre
  // sunward by 100/45 radius ratio vs quaternary (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*UNDENARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+40.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:UNDENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-14;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV40 undenary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=17; // above V39 denary 16
  if(bow.userData)bow.userData.skyV40=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*UNDENARY.footprint;
  const minor=s.worldR*1.25*UNDENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.22-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});undenaryBows++;});
 return {planets:Math.min(planets.length,12),dawesDiscs:dawesDiscs,
  cloudLobes:sized.length,undenaryBows:undenaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV40={enhance:enhance,tick:tick,DAWES:DAWES,
 dawesDensity:dawesDensity,dawesOuterEdgeR:dawesOuterEdgeR,
 UNDENARY:UNDENARY,undenaryRadiusDeg:undenaryRadiusDeg,
 dropletRadius:dropletRadius,undenaryColour:undenaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},DAWES_FRAG:DAWES_FRAG,
 UNDENARY_FRAG:UNDENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
