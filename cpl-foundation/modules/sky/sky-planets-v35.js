// Sky/Planets/Cloud-Boxes V35 (Roche Division dust sheet + cloud-box
// senary bow inside the primary, Pope Dec 30) additive on V3-V34.
// Pope law: DO NOT move/remove anything. Blueprint positions/sizes
// stay exactly; only graphics/PBR improve.
// Audit: V34 WIRED by surgeon (modules/sky-v34.js imports exact
// byte-copy modules/sky/sky-planets-v34.js, cmp-verified this cycle;
// index imports sky-v34 after sky-v33, 247,489 B). Rings covered
// D-through-Phoebe plus ring rain, but the gap between the A ring
// outer edge and the F ring was still empty in the stack: real
// Saturn's ROCHE DIVISION, 136,770-139,380 km (2.269R-2.313R),
// tau ~1e-4, not empty -- a tenuous micron-dust sheet like D/E/G,
// with two dust concentrations R/2004 S1 at 137,630 km on Atlas's
// orbit and R/2004 S2 at 138,900 km inward of Prometheus, later
// shown (Hedman et al. 2009; Chancia et al. 2019) to be canted
// azimuthal bright/dark streaks tied to a 3:4 resonance with the
// magnetospheric period, not closed ringlets. V35: ONE disc
// 2.269R-2.313R CHILD of each ringed planet (R>=8, cap 12), V13
// exact seeded tilt, renderOrder 5 over Phoebe halo 4: faint sheet,
// S1/S2 concentrations, diagonal canted streaks drifting, forward-
// scatter brightening (micron dust). Contrast exaggerated, labelled.
// Cloud bows had primary through quinary (V28-V34) but no SENARY:
// six internal reflections, ANTISOLAR again at radius ~30deg --
// INSIDE the primary bow, lost in its white-light disk, brightness
// <=1% of primary, polarization bounded 75-78% (Koennen et al.
// 2015), natural detection still unclear; seen in Grossmann's lab
// water-jet/cylinder work on the same side as primary/secondary.
// Even order, so red INNER / violet outer (like secondary and
// quaternary). Game proxy (labelled): ONE very faint ellipse per
// largest airborne lobe (cap 24) at footprint x0.786 = primary
// x1.10 scaled by 30/42deg, i.e. inside the V30 primary footprint,
// ground y=0.17, renderOrder 12 over V34 quinary 11, broad washed
// pastel with red inner edge. Procedural, depthWrite off, fog off.
// Moved: 0.
// Usage: SkyPlanetsV35.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V34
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

// Roche Division facts (PDS Ring-Moon Systems table; Porco et al.
// 2005; Hedman et al. 2009; Chancia et al. Icarus 2019):
// 136,770-139,380 km, tau ~1e-4, micron dust sheet between A outer
// edge and F ring, S1 137,630 km (Atlas orbit), S2 138,900 km
// (inward of Prometheus), canted azimuthal streaks, 3:4 resonance
// with magnetospheric period.
const ROCHE={innerR:136770/60268,outerR:139380/60268,tau:1e-4,
 s1R:137630/60268,s2R:138900/60268,widthKm:2610,
 grainUm:1,resonance:'3:4'};
function rocheDensity(rRatio){
 if(rRatio<ROCHE.innerR||rRatio>ROCHE.outerR)return 0;
 const sheet=0.16; // tenuous dust sheet, never empty
 const g=(c,w,a)=>a*Math.exp(-Math.pow((rRatio-c)/w,2));
 return sheet+g(ROCHE.s1R,0.005,0.50)   // R/2004 S1, Atlas orbit
  +g(ROCHE.s2R,0.006,0.42);}            // R/2004 S2, inside Prometheus
function rocheCanted(theta,rRatio,t){
 // diagonal bright/dark streaks, not closed ringlets: phase shears
 // with radius (canted) and drifts at the 3:4 pattern speed proxy
 return 0.5+0.5*Math.sin(theta*36-(rRatio-ROCHE.innerR)*420-(t||0)*0.6);}
// Senary bow: 6 internal reflections, antisolar ~30deg inside the
// primary white disk, <=1% primary, polarization 75-78%, red inner
// (even order), natural detection unclear, lab-demonstrated.
const SENARY={radiusDeg:30,reflections:6,brightness:0.01,
 antisolar:true,redInner:true,polarization:0.77,
 footprint:1.10*30/42};
function senaryRadiusDeg(){return SENARY.radiusDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function senaryColour(r){
 // r=1 at bow centre; broad washed pastel, red inner, violet outer
 const band=Math.exp(-Math.pow((r-1.00)/0.22,2));
 let R=0.10*band+0.05*Math.exp(-Math.pow((r-0.82)/0.06,2)); // red INNER
 let G=0.09*band;
 let B=0.10*band+0.05*Math.exp(-Math.pow((r-1.18)/0.06,2)); // violet OUTER
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const ROCHE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<2.2694||rr>2.3127)discard;',              // Roche Division only, tau 1e-4 exaggerated labelled
 ' float theta=atan(vP.y,vP.x);',
 ' float dens=0.16;',                              // tenuous micron-dust sheet
 ' dens+=0.50*exp(-pow((rr-2.2836)/0.005,2.0));',  // R/2004 S1 on Atlas orbit
 ' dens+=0.42*exp(-pow((rr-2.3047)/0.006,2.0));',  // R/2004 S2 inside Prometheus',
 ' float canted=0.5+0.5*sin(theta*36.0-(rr-2.2694)*420.0-uTime*0.6);', // canted azimuthal streaks, 3:4 pattern proxy
 ' dens*=0.72+0.45*canted;',                       // diagonal bright/dark, not closed ringlets
 ' float fwd=0.70+0.55*pow(0.5+0.5*cos(theta),3.0);', // micron dust forward-scatter
 ' float light=clamp(dens*fwd*0.40,0.0,1.0);',
 ' vec3 dust=mix(vec3(0.80,0.84,0.90),tint,0.10);', // pale icy micron grains
 ' float alpha=clamp(light*0.55,0.0,0.60);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(dust,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const SENARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.45,1.45-uSoft,r);',
 ' float band=exp(-pow((r-1.00)/0.22,2.0));',      // senary ~30deg, broad washed bow
 ' vec3 col=vec3(0.095)*band;',                    // <=1% primary, lost in white disk (exaggerated labelled)
 ' col.r+=0.05*exp(-pow((r-0.82)/0.06,2.0));',     // red INNER edge, even order
 ' col.b+=0.05*exp(-pow((r-1.18)/0.06,2.0));',     // violet OUTER edge
 ' float disk=0.05*exp(-pow(r/1.15,2.0));',        // primary white-light disk it hides in
 ' col+=vec3(disk);',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary|roche|senary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV35 Roche Division sheet')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,rocheSheets:0,cloudLobes:0,senaryBows:0,positionsMoved:0};
 let rocheSheets=0,senaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:ROCHE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*ROCHE.innerR,R*ROCHE.outerR,160,1),mat);
  disc.name='SkyV35 Roche Division sheet';disc.frustumCulled=false;
  disc.renderOrder=5; // above V32 Phoebe halo 4
  if(disc.userData)disc.userData.skyV35=1;
  const tilt=0.32+hash(pi+3)*0.35; // V13 exact seeded tilt
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});rocheSheets++;});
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
  // senary is ANTISOLAR ~30deg: centred on shadow footprint like
  // primary, footprint x0.786 inside V30 primary x1.10 (labelled proxy)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+35.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:SENARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-9;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV35 senary bow inside primary';bow.frustumCulled=false;
  bow.renderOrder=12; // above V34 quinary 11
  if(bow.userData)bow.userData.skyV35=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*SENARY.footprint;
  const minor=s.worldR*1.25*SENARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.17-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});senaryBows++;});
 return {planets:Math.min(planets.length,12),rocheSheets:rocheSheets,
  cloudLobes:sized.length,senaryBows:senaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV35={enhance:enhance,tick:tick,ROCHE:ROCHE,
 rocheDensity:rocheDensity,rocheCanted:rocheCanted,
 SENARY:SENARY,senaryRadiusDeg:senaryRadiusDeg,
 dropletRadius:dropletRadius,senaryColour:senaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},ROCHE_FRAG:ROCHE_FRAG,
 SENARY_FRAG:SENARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
