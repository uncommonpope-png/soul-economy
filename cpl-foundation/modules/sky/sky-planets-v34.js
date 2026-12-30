// Sky/Planets/Cloud-Boxes V34 (ring-rain infall shell + cloud-box
// quinary bow in Alexander's dark band, Pope Dec 30) additive on
// V3-V33. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V33 WIRED by surgeon since last cycle (modules/sky-v33.js
// imports exact byte-copy modules/sky/sky-planets-v33.js, cmp-
// verified this cycle; index imports sky-v33 after sky-v32,
// manifest status wired). Rings now D-through-Phoebe; what was
// missing is the material LEAVING them: real Saturn ring rain --
// sub-micrometre charged ice streams down magnetic field lines,
// 432-2,870 kg/s to midlatitudes (bands near 45N / 39S, haze
// washed away = narrow dark bands, H3+ glow), plus a heavier
// equatorial D-ring infall 4,800-45,000 kg/s of organic-rich
// neutrals + tens-of-nm grains falling in ~4 hours. V34: ONE
// shell 1.058R (inside V33 D ring inner edge 1.110R, above V19
// detached haze 1.045R) CHILD of each ringed planet (R>=8,
// cap 12): dark washed bands at +45/-39deg latitude, faint
// equatorial infall streaks spiralling down, weak H3+ tint in
// the bands. Contrast exaggerated, labelled. Cloud bows had
// primary through quaternary (V28-V33) but no QUINARY: five
// internal reflections, ANTISOLAR again, red outer edge 52.9deg
// hidden under the secondary bow, broad GREEN + blue-violet
// bands visible inside Alexander's dark band between primary
// and secondary, brightness <=3% of primary, first photo Edens
// Aug 8 2012 (published 2014), ~1mm drops, first supernumerary
// inside the green. Game proxy (labelled): ONE faint ellipse
// per largest airborne lobe (cap 24) at footprint x1.28 --
// between V30 primary fogbow x1.10 and V31 secondary x1.45,
// i.e. in the Alexander-band gap -- ground y=0.16, renderOrder
// 11 over V33 quaternary 10, green-dominant, blue-violet inner,
// red outer nearly hidden. Procedural, depthWrite off, fog
// off. Moved: 0.
// Usage: SkyPlanetsV34.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V33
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

// Ring rain facts (O'Donoghue et al. Icarus 2019; Cassini Grand
// Finale Science 2018): midlatitude influx 432-2,870 kg/s at
// ~45N/39S, equatorial D-ring infall 4,800-45,000 kg/s, grains
// tens of nm, charged fall time ~4h, bands dark (haze washed).
const RINGRAIN={shellR:1.058,bandNorthDeg:45,bandSouthDeg:-39,
 midlatKgSMin:432,midlatKgSMax:2870,
 equatorKgSMin:4800,equatorKgSMax:45000,
 grainNm:30,fallHours:4};
function ringRainBand(latDeg){
 const g=(c,w,a)=>a*Math.exp(-Math.pow((latDeg-c)/w,2));
 return g(RINGRAIN.bandNorthDeg,4.5,0.85)   // 45N washed dark band
  +g(RINGRAIN.bandSouthDeg,4.5,1.0)          // 39S strongest (H3+ peak)
  +g(-31,3.5,0.35);}                         // 31S prodigious source, faint
function ringRainEquator(latDeg){
 return Math.exp(-Math.pow(latDeg/7,2));}    // equatorial neutral infall
function ringRainPhase(t){return ((t||0)/RINGRAIN.fallHours)%1;}
// Quinary bow: 5 internal reflections, antisolar, red outer edge
// 52.9deg under secondary, green/blue-violet in Alexander band,
// <=3% primary, ~1mm drops, Edens photo Aug 8 2012.
const QUINARY={redDeg:52.9,reflections:5,brightness:0.03,
 antisolar:true,greenDominant:true,dropMm:1,footprint:1.28};
function quinaryRadiusDeg(){return QUINARY.redDeg;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function quinaryColour(r){
 // r=1 at green band centre; blue-violet inner, red outer hidden
 const green=0.55*Math.exp(-Math.pow((r-1.00)/0.10,2));
 const supernumerary=0.18*Math.exp(-Math.pow((r-0.86)/0.05,2));
 let R=0.10*Math.exp(-Math.pow((r-1.16)/0.06,2)); // red, mostly hidden
 let G=green+supernumerary*0.7;
 let B=0.42*Math.exp(-Math.pow((r-0.90)/0.07,2))+supernumerary*0.5;
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)]};}

const SHELL_VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const RINGRAIN_FRAG=[
 'uniform vec3 tint;uniform float uTime;',
 'varying vec3 vLocal;varying vec3 vWorldN;',
 'void main(){',
 ' float lat=degrees(asin(clamp(vLocal.y,-1.0,1.0)));', // planet latitude
 ' float lon=atan(vLocal.z,vLocal.x);',
 ' float band=0.85*exp(-pow((lat-45.0)/4.5,2.0))',    // 45N washed band
 '  +1.0*exp(-pow((lat+39.0)/4.5,2.0))',               // 39S strongest
 '  +0.35*exp(-pow((lat+31.0)/3.5,2.0));',             // 31S source
 ' float equator=exp(-pow(lat/7.0,2.0));',             // equatorial infall
 ' float streak=0.5+0.5*sin(lon*70.0+lat*2.2-uTime*1.4);', // grains spiralling down (~4h fall, sped up labelled)
 ' float fall=0.55+0.45*streak;',
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float day=0.25+0.75*max(dot(normalize(vWorldN),sun),0.0);',
 ' vec3 darkBand=mix(vec3(0.04,0.05,0.10),tint,0.05);', // haze washed away, never pure black
 ' vec3 h3=mix(vec3(0.45,0.20,0.55),tint,0.25);',      // faint H3+ ion glow in bands
 ' vec3 grain=mix(vec3(0.85,0.88,0.95),tint,0.15);',   // icy tens-of-nm grains
 ' vec3 col=darkBand*band+h3*band*0.35+grain*equator*fall*0.5;',
 ' float alpha=clamp((band*0.42+equator*fall*0.20)*day,0.0,0.62);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const QUINARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.45,1.45-uSoft,r);',
 ' vec3 col=vec3(0.0);',
 ' col.g+=0.55*exp(-pow((r-1.00)/0.10,2.0));',   // broad GREEN band, Alexander dark band
 ' col.b+=0.42*exp(-pow((r-0.90)/0.07,2.0));',   // blue-violet inner, toward primary
 ' col.r+=0.10*exp(-pow((r-1.16)/0.06,2.0));',   // red outer, mostly hidden under secondary
 ' float sup=0.18*exp(-pow((r-0.86)/0.05,2.0));', // first supernumerary inside green
 ' col.g+=sup*0.7;col.b+=sup*0.5;',
 ' col=mix(col,col*tint*1.6,0.05);',
 ' float alpha=clamp(uAlpha*edge*max(col.r,max(col.g,col.b))*1.5,0.0,0.80);', // <=3% primary, exaggerated labelled
 ' if(alpha<0.004)discard;',
 ' gl_FragColor=vec4(col*2.4,alpha);}'].join('\n');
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary|dring|quaternary|ringrain|quinary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV34 ring rain shell')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,ringRainShells:0,cloudLobes:0,quinaryBows:0,positionsMoved:0};
 let ringRainShells=0,quinaryBows=0;
 if(THREE.SphereGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:SHELL_VERT,fragmentShader:RINGRAIN_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const shell=new THREE.Mesh(
   new THREE.SphereGeometry(R*RINGRAIN.shellR,64,48),mat);
  shell.name='SkyV34 ring rain shell';shell.frustumCulled=false;
  shell.renderOrder=-3; // above V19 haze -4, below ring discs
  if(shell.userData)shell.userData.skyV34=1;
  if(planet.add)planet.add(shell);
  systems.push({mats:[mat],hostR:R});ringRainShells++;});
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
  // quinary is ANTISOLAR: centred on shadow footprint like primary,
  // footprint x1.28 sits in Alexander band between primary x1.10
  // and secondary x1.45 (labelled proxy)
  const landX=s.w.x+off[0]+Math.cos(az)*extra;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+34.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:QUINARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-8;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV34 quinary bow Alexander band';bow.frustumCulled=false;
  bow.renderOrder=11; // above V33 quaternary 10
  if(bow.userData)bow.userData.skyV34=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*QUINARY.footprint;
  const minor=s.worldR*1.25*QUINARY.footprint;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.16-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});quinaryBows++;});
 return {planets:Math.min(planets.length,12),ringRainShells:ringRainShells,
  cloudLobes:sized.length,quinaryBows:quinaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV34={enhance:enhance,tick:tick,RINGRAIN:RINGRAIN,
 ringRainBand:ringRainBand,ringRainEquator:ringRainEquator,
 ringRainPhase:ringRainPhase,
 QUINARY:QUINARY,quinaryRadiusDeg:quinaryRadiusDeg,
 dropletRadius:dropletRadius,quinaryColour:quinaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},RINGRAIN_FRAG:RINGRAIN_FRAG,
 QUINARY_FRAG:QUINARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
