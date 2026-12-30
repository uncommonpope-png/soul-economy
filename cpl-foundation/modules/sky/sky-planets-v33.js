// Sky/Planets/Cloud-Boxes V33 (D-ring innermost faint sheet +
// cloud-box quaternary bow sunward proxy, Pope Dec 30) additive on
// V3-V32. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V32 WIRED by surgeon (modules/sky-v32.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index imports
// sky-v32 after sky-v31). Rings covered C-outward + Phoebe halo, but
// the innermost ring was missing: real Saturn D ring 1.110R-1.236R
// (66,900-74,510 km), optical depth ~1e-5, diffuse sheet + ringlets
// D68 1.121R / D72 1.190R / D73 1.214R, particles 1-100um, 30km
// vertical corrugation near outer edge, dust spiralling inward as
// ring rain. V33: ONE disc 1.110R-1.236R CHILD of each ringed
// planet (R>=8, cap 12), V13 exact seeded tilt, shader paints the
// three ringlets (D72 broadened/diffuse + shifted inward, as Cassini
// found vs Voyager), fine corrugation bands outer zone, forward-
// scatter brightening, faint inward drift streaks. Contrast
// exaggerated vs tau 1e-5, labelled. Cloud bows had primary through
// tertiary (V28-V32) but no QUATERNARY: four internal reflections,
// sun-centred like tertiary, red arc ~45deg from sun, colours
// REVERSED vs tertiary so red arcs sit adjacent (red INNER here),
// brightness ~15% of primary, first photo Theusner 2011. Game proxy
// (labelled): ONE faint broad ellipse per largest airborne lobe
// (cap 24), centre shifted SUNWARD further than V32 tertiary
// (45/40 radius ratio), ground y=0.15, footprint x1.02 of the
// quaternary scale, renderOrder 10 over V32 tertiary 9, near-white
// band red-inside/blue-outside. Procedural, depthWrite off, fog
// off. Moved: 0.
// Usage: SkyPlanetsV33.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V32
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

// D ring facts (NASA fact sheet / Hedman et al. 2007): 1.110R-1.236R,
// tau ~1e-5, ringlets D68/D72/D73, 1-100um grains, 30km corrugation,
// D72 broadened + moved inward 200km between Voyager and Cassini.
const DRING={innerR:1.110,outerR:1.236,tau:1e-5,
 d68R:67580/60268,d72R:71710/60268,d73R:73145/60268,
 grainUmMin:1,grainUmMax:100,corrugationKm:30};
function dringDensity(rRatio){
 if(rRatio<DRING.innerR||rRatio>DRING.outerR)return 0;
 const sheet=0.18; // diffuse sheet
 const g=(c,w,a)=>a*Math.exp(-Math.pow((rRatio-c)/w,2));
 return sheet+g(DRING.d68R,0.004,0.55)      // D68 narrow
  +g(DRING.d72R-200/60268,0.010,0.38)       // D72 broadened, shifted in
  +g(DRING.d73R,0.006,0.62);}               // D73 broader, brightest now
function dringDrift(t){return 0.02*(t||0);} // prograde, fast near planet
// Quaternary bow: 4 internal reflections, sun-centred, red ~45deg,
// reversed vs tertiary (red inner, adjacent to tertiary red outer),
// ~15% primary brightness, first photo Theusner Jun 11 2011.
const QUATERNARY={redDeg:45,reflections:4,brightness:0.15,
 sunCentred:true,redInner:true,radiusRatio:45/40};
function quaternaryRadiusDeg(){return QUATERNARY.redDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function quaternaryColour(r,radiusUm){
 const broaden=Math.pow(10/Math.max(2,radiusUm||10),1/3);
 const band=Math.exp(-Math.pow((r-1.00)/(0.17*broaden),2));
 let R=0.13*band,G=0.13*band,B=0.13*band; // 15% primary, broad
 R+=0.06*Math.exp(-Math.pow((r-0.87)/0.05,2));  // red INNER edge
 B+=0.06*Math.exp(-Math.pow((r-1.14)/0.05,2));  // blue OUTER edge
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const DRING_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<1.110||rr>1.236)discard;',                // D ring only, tau 1e-5 exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.18;',                              // diffuse sheet
 ' dens+=0.55*exp(-pow((rr-1.1213)/0.004,2.0));',  // D68 narrow ringlet
 ' dens+=0.38*exp(-pow((rr-1.1867)/0.010,2.0));',  // D72 broadened, shifted inward
 ' dens+=0.62*exp(-pow((rr-1.2137)/0.006,2.0));',  // D73 brightest now',
 ' float corr=smoothstep(1.20,1.236,rr)*0.5+0.5;', // 30km corrugation zone, outer
 ' dens*=0.82+0.18*corr*sin(rr*900.0-uTime*0.4);', // fine groove bands (exaggerated scale)
 ' float drift=theta-0.02*uTime;',                 // prograde drift, fast near planet
 ' float streak=0.85+0.15*sin(drift*90.0-rr*160.0);', // inward ring-rain streaks
 ' float fwd=0.75+0.45*pow(0.5+0.5*cos(theta),3.0);', // forward-scatter brightening
 ' float light=clamp(dens*streak*fwd*0.42,0.0,1.0);',
 ' vec3 ice=mix(vec3(0.82,0.86,0.92),tint,0.08);', // pale icy dust 1-100um
 ' float alpha=clamp(light*0.6,0.0,0.65);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(ice,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const QUATERNARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.45,1.45-uSoft,r);',
 ' float broaden=pow(10.0/max(2.0,uDrop),0.3333);',
 ' float band=exp(-pow((r-1.00)/(0.17*broaden),2.0));', // quaternary red ~45deg, broad
 ' vec3 col=vec3(0.13)*band;',                      // ~15% primary brightness
 ' col.r+=0.06*exp(-pow((r-0.87)/0.05,2.0));',     // red INNER edge (adjacent tertiary red)
 ' col.b+=0.06*exp(-pow((r-1.14)/0.05,2.0));',     // blue OUTER edge
 ' col=mix(col,col*tint*1.6,0.06);',
 ' float alpha=clamp(uAlpha*edge*max(col.r,max(col.g,col.b))*2.6,0.0,0.85);',
 ' if(alpha<0.004)discard;',
 ' gl_FragColor=vec4(col*2.8,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV33 D ring sheet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,drings:0,cloudLobes:0,quaternaryBows:0,positionsMoved:0};
 let drings=0,quaternaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:DRING_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*DRING.innerR,R*DRING.outerR,160,1),mat);
  disc.name='SkyV33 D ring sheet';disc.frustumCulled=false;
  disc.renderOrder=2; // innermost sheet, inside main ring overlays
  if(disc.userData)disc.userData.skyV33=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});drings++;});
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
  // quaternary is SUN-centred at 45deg: shift centre sunward past
  // V32 tertiary by the 45/40 radius ratio (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9*QUATERNARY.radiusRatio;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+33.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:QUATERNARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-7;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV33 quaternary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=10; // above V32 tertiary 9
  if(bow.userData)bow.userData.skyV33=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*QUATERNARY.radiusRatio*1.02;
  const minor=s.worldR*1.25*QUATERNARY.radiusRatio*1.02;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.15-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});quaternaryBows++;});
 return {planets:Math.min(planets.length,12),drings:drings,
  cloudLobes:sized.length,quaternaryBows:quaternaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV33={enhance:enhance,tick:tick,DRING:DRING,
 dringDensity:dringDensity,dringDrift:dringDrift,
 QUATERNARY:QUATERNARY,quaternaryRadiusDeg:quaternaryRadiusDeg,
 dropletRadius:dropletRadius,quaternaryColour:quaternaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},DRING_FRAG:DRING_FRAG,
 QUATERNARY_FRAG:QUATERNARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
