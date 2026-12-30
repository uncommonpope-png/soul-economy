// Sky/Planets/Cloud-Boxes V42 (Huygens Gap eccentric ringlet +
// cloud-box tridenary bow sunward, Pope Dec 30) additive on V3-V41.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR/smoothness improve.
// Audit: V41 WIRED by surgeon since last cycle (modules/sky-v41.js
// + exact byte-copy modules/sky/sky-planets-v41.js, cmp-verified
// this cycle; index imports sky-v41, 251,072 B; manifest v41
// status wired). Rings covered D-through-Phoebe + Roche/Keeler/
// Encke/Maxwell/Colombo/Dawes/Bond, but the HUYGENS GAP at the
// inner edge of the Cassini Division was still unmarked: gap
// 117,500-117,930 km (tau~0, Mimas 2:1 ILR maintains B-ring outer
// edge), dense eccentric Huygens Ringlet 117,806-117,824 km
// (~18 km, tau 1-2 PDS / ~0.5 ISS, radial amplitude ~28 km,
// m=2 mode ~2 km from Mimas 2:1), plus narrow Strange Ringlet
// 117,907-117,909 km (PDS Rings table; Spitale & Porco shape
// model; Hedman et al. Cassini Division architecture).
// V42: ONE disc 1.920R-1.990R CHILD of each ringed planet
// (R>=8, cap 12), V13 exact seeded tilt, renderOrder 12 over V41
// Bond 11: bright B-ring shoulder inside, dark cleared Huygens
// lane (width exaggerated, labelled), bright ECCENTRIC ringlet
// (e exaggerated x30 labelled, width breathing with true anomaly,
// m=2 ripple), faint Strange ringlet, plateau bands outside.
// Cloud bows stopped at duodenary (V41): TRIDENARY = 13 internal
// reflections. Angle computed from phi_k formula (k=13, n=1.333,
// stationary alpha 86.38deg): sun-centred ~75.40deg yellow
// (red 73.24deg INNER, violet 90.83deg OUTER -- dispersion huge,
// colours spread over ~17.6deg, broad/faint, clear of sun glare),
// <=1% primary. Game proxy (labelled): ONE faint ellipse per
// largest airborne lobe (cap 24), centre shifted sunward by
// 75.40/45 radius ratio vs V33 quaternary, footprint x1.709,
// ground y=0.24, renderOrder 19 over V41 duodenary 18.
// Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV42.enhance(THREE,scene); .tick(t)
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


// Huygens facts (PDS Rings table; Spitale & Porco; Hedman 2010):
// gap 117,500-117,930 km tau~0, ringlet 117,806-117,824 km
// tau 1-2, centre 117,815 km = 1.9548R, eccentric amplitude
// ~28 km, m=2 mode ~2 km, Strange Ringlet 117,907-117,909 km.
const HUYGENS={gapInnerKm:117500,gapOuterKm:117930,
 ringletInnerKm:117806,ringletOuterKm:117824,ringletKm:18,
 ringletCentreKm:117815,tau:1.5,aeKm:28,m2Km:2,
 strangeKm:117908,strangeKmWidth:2,innerR:1.920,outerR:1.990};
function huygensRingletR(theta,t){
 // eccentric centreline, apoapse precesses slowly (labelled
 // proxy, eccentricity exaggerated x30 so ellipse is visible),
 // plus small m=2 ripple (Mimas 2:1 response, exaggerated)
 const th=theta||0,tt=t||0,f=th-tt*0.05;
 return (HUYGENS.ringletCentreKm/60268)*(1-0.00713*Math.cos(f))
   +0.0008*Math.cos(2*th-tt*0.11);}
function huygensDensity(rRatio,theta,t){
 if(rRatio<HUYGENS.innerR||rRatio>HUYGENS.outerR)return 0;
 const th=theta||0,tt=t||0,f=th-tt*0.05;
 let d=0.12; // Cassini Division background tau ~0.1
 d+=0.55/(1+Math.exp((rRatio-1.949)/0.002)); // bright B-ring shoulder inside
 d+=0.22/(1+Math.exp(-(rRatio-1.957)/0.002)); // plateau bands outside
 d+=0.06*Math.max(0,Math.sin((rRatio-1.957)*900)); // plateau striping proxy
 // dark cleared Huygens lane (width exaggerated labelled)
 const lane=1/(1+Math.exp(-(rRatio-1.9495)/0.0012))*
            1/(1+Math.exp((rRatio-1.9565)/0.0012));
 d*=(1-0.92*lane); d+=0.01*lane;
 // dense eccentric Huygens ringlet, breathing width
 const rc=huygensRingletR(th,tt);
 const width=0.0018*(1-0.40*Math.cos(f));
 d+=1.20*Math.exp(-Math.pow((rRatio-rc)/width,2));
 // faint narrow Strange ringlet near outer edge
 d+=0.35*Math.exp(-Math.pow((rRatio-117908/60268)/0.0007,2));
 return d;}
// Tridenary bow: 13 internal reflections, sun-centred ~75.4deg
// yellow (red 73.24 inner, violet 90.83 outer), broad/faint.
const TRIDENARY={radiusDeg:75.40,redDeg:73.24,violetDeg:90.83,
 reflections:13,brightness:0.01,sunCentred:true,redInner:true,
 inSunGlare:false,radiusRatio:75.40/45,footprint:1.02*75.40/45};
function tridenaryRadiusDeg(){return TRIDENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function tridenaryColour(r){
 // r=1 at yellow centre; broad band, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.28,2));
 let R=0.05*band+0.05*Math.exp(-Math.pow((r-0.971)/0.08,2)); // red INNER 73.24/75.40
 let G=0.05*band;
 let B=0.06*band+0.05*Math.exp(-Math.pow((r-1.205)/0.10,2)); // violet OUTER 90.83/75.40
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'uniform float uR;uniform float uTime;varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' float th=atan(position.y,position.x);',
 ' float rr0=length(position.xy)/uR;',
 ' float wave=exp(-pow((rr0-1.949)/0.004,2.0));',   // B-ring outer edge zone
 ' vec3 p=position;',
 ' p.z+=sin(th*2.0-uTime*0.6)*0.003*uR*wave;',          // m=2 edge corrugation, exaggerated labelled
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}'].join('\n');
const HUYGENS_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.920||rr>1.990)discard;',                // Huygens zone only, width exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float f=theta-uTime*0.05;',
 ' float dens=0.12;',                               // Cassini Division background
 ' dens+=0.55/(1.0+exp((rr-1.949)/0.002));',       // bright B-ring shoulder
 ' dens+=0.22/(1.0+exp(-(rr-1.957)/0.002));',      // plateau bands outside
 ' dens+=0.06*max(0.0,sin((rr-1.957)*900.0));',    // plateau striping proxy
 ' float lane=1.0/(1.0+exp(-(rr-1.9495)/0.0012))*1.0/(1.0+exp((rr-1.9565)/0.0012));',
 ' dens*=(1.0-0.92*lane);dens+=0.01*lane;',         // cleared Huygens lane, tau~0
 ' float rc=1.9548*(1.0-0.00713*cos(f))+0.0008*cos(2.0*theta-uTime*0.11);', // eccentric+m2, e x30 labelled
 ' float width=0.0018*(1.0-0.40*cos(f));',          // breathing width
 ' dens+=1.20*exp(-pow((rr-rc)/width,2.0));',       // dense Huygens ringlet tau1-2
 ' dens+=0.35*exp(-pow((rr-1.9563)/0.0007,2.0));',  // Strange ringlet
 ' float light=clamp(dens*0.55,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.88,0.89,0.95),tint,0.08);',
 ' float alpha=clamp(light*0.75,0.0,0.85);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const TRIDENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.70,1.70-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.28,2.0));',      // tridenary ~75.4deg sun-centred, broad
 ' vec3 col=vec3(0.05)*band;',                     // <=1% primary (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-0.971)/0.08,2.0));',     // red INNER edge 73.24deg
 ' col.b+=0.05*exp(-pow((r-1.205)/0.10,2.0));',     // violet OUTER edge 90.83deg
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary|keeler|septenary|daphnis|encke|octonary|pan|maxwell|nonary|colombo|titan|denary|dawes|undenary|bond|duodenary|huygens|tridenary|strange/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV42 Huygens Gap ringlet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,huygensDiscs:0,cloudLobes:0,tridenaryBows:0,positionsMoved:0};
 let huygensDiscs=0,tridenaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:HUYGENS_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*HUYGENS.innerR,R*HUYGENS.outerR,220,1),mat);
  disc.name='SkyV42 Huygens Gap ringlet';disc.frustumCulled=false;
  disc.renderOrder=12; // above V41 Bond 11
  if(disc.userData)disc.userData.skyV42=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});huygensDiscs++;});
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
  // tridenary is SUN-centred ~75.4deg, clear of glare: shift
  // centre sunward by 75.40/45 radius ratio (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*TRIDENARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+42.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:TRIDENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-16;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV42 tridenary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=19; // above V41 duodenary 18
  if(bow.userData)bow.userData.skyV42=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*TRIDENARY.footprint;
  const minor=s.worldR*1.25*TRIDENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.24-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});tridenaryBows++;});
 return {planets:Math.min(planets.length,12),huygensDiscs:huygensDiscs,
  cloudLobes:sized.length,tridenaryBows:tridenaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV42={enhance:enhance,tick:tick,HUYGENS:HUYGENS,
 huygensDensity:huygensDensity,huygensRingletR:huygensRingletR,
 TRIDENARY:TRIDENARY,tridenaryRadiusDeg:tridenaryRadiusDeg,
 dropletRadius:dropletRadius,tridenaryColour:tridenaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},HUYGENS_FRAG:HUYGENS_FRAG,
 TRIDENARY_FRAG:TRIDENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
