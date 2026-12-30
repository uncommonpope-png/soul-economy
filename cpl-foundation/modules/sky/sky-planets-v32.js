// Sky/Planets/Cloud-Boxes V32 (Phoebe ring retrograde dust halo +
// cloud-box tertiary bow sunward proxy, Pope Dec 30) additive on
// V3-V31. Pope law: DO NOT move/remove anything. Blueprint
// positions/sizes stay exactly; only graphics/PBR improve.
// Audit: V31 WIRED by surgeon (modules/sky-v31.js imports exact
// byte-copy in modules/sky/, cmp-verified this cycle; index
// 245,912 B, SkyPlanetsV32 grep=0 — not touched). Rings ended at
// E ring disc edge 4.90R. Real Saturn's outermost ring is the
// Phoebe ring: 100-270 Saturn radii (6.0-16.3M km), ~40R thick,
// tilted 27deg to main ring plane, RETROGRADE with Phoebe
// (215R, 550d), dust knocked off Phoebe by micrometeoroids,
// ~80K, grains <20um spiralling inward under radiation pressure
// to strike Iapetus' leading face. V32: ONE disc 4.90R-7.20R
// (starts exactly where V31 E disc ends; real 100-270R truncated
// at game scale, labelled) CHILD of each ringed planet (R>=8,
// cap 12), V13 seeded tilt PLUS 27deg Phoebe-plane tilt, shader
// paints ultra-faint dark reddish dust with retrograde drift
// (negative angular speed vs prograde rings), inward spiral
// streaks, density peaking mid-disc. Contrast exaggerated,
// labelled. Cloud shadows had primary+secondary bows (V30/V31)
// but no TERTIARY: three internal reflections, centred on the
// SUN not antisolar point, radius ~42.5deg red outer / 37.7deg
// violet inner (broader, ~4.4-4.8deg wide), total brightness
// ~24% of primary, swamped by zero-order glow; first photo
// Grossmann 2011. Game proxy (labelled): ONE faint broad
// ellipse per largest airborne lobe (cap 24), centre shifted
// SUNWARD from shadow footprint (sun-centred geometry), ground
// y=0.14, footprint x1.02, renderOrder 9 over V31 secondary 8,
// near-white band red-outside/blue-inside + zero-order glow
// fill inside. Procedural, depthWrite off, fog off. Moved: 0.
// Usage: SkyPlanetsV32.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
const SUN=[0.6,0.4,0.7]; // matches V20-V31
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

// Phoebe ring facts (Spitzer 2009 / Cassini): 100-270R extent,
// ~40R thick, 27deg tilt to main rings, retrograde, Phoebe at
// 215R/550d, dust ~80K, grains <20um spiral inward.
const PHOEBE={innerR:100,outerR:270,thickR:40,tiltDeg:27,
 phoebeR:215,periodDays:550,tempK:80,grainUm:20,retrograde:true,
 discInnerR:4.90,discOuterR:7.20};
function phoebeDensity(rRatio){
 if(rRatio<4.90||rRatio>7.20)return 0;
 const u=(rRatio-4.90)/2.30;
 return Math.sin(Math.PI*Math.min(1,Math.max(0,u)))*0.9+0.1*Math.sin(u*40.0);}
function phoebeDrift(t){return -0.012*(t||0);} // retrograde: negative
// Tertiary bow: 3 internal reflections, sun-centred, red 42.5deg
// outer / violet 37.7deg inner, ~24% primary brightness.
const TERTIARY={redDeg:42.5,violetDeg:37.7,reflections:3,
 brightness:0.24,sunCentred:true,widthDeg:4.8};
function tertiaryRadiusDeg(){return (TERTIARY.redDeg+TERTIARY.violetDeg)/2;}
function dropletRadius(seed){return 5+10*hash(seed*1.7+4.2);}
function tertiaryColour(r,radiusUm){
 const broaden=Math.pow(10/Math.max(2,radiusUm||10),1/3);
 const band=Math.exp(-Math.pow((r-1.00)/(0.16*broaden),2));
 let R=0.20*band,G=0.20*band,B=0.20*band; // 24% primary, broad
 R+=0.07*Math.exp(-Math.pow((r-1.13)/0.05,2));  // red OUTER edge
 B+=0.07*Math.exp(-Math.pow((r-0.88)/0.05,2));  // blue INNER edge
 const glow=0.10*Math.exp(-Math.pow(r/0.85,2)); // zero-order glow
 return {rgb:[Math.min(1,R),Math.min(1,G),Math.min(1,B)],glow:glow};}

const DISC_VERT=[
 'varying vec2 vP;',
 'void main(){vP=position.xy;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const PHOEBE_FRAG=[
 'uniform vec3 tint;uniform float uR;uniform float uTime;',
 'varying vec2 vP;',
 'void main(){',
 ' float rr=length(vP)/uR;',
 ' if(rr<4.90||rr>7.20)discard;',                  // Phoebe halo only (100-270R truncated, labelled)
 ' float theta=atan(vP.y,vP.x);',
 ' float u=(rr-4.90)/2.30;',
 ' float dens=sin(3.14159265*clamp(u,0.0,1.0));',  // bulk mid-disc
 ' float drift=theta+0.012*uTime;',                // RETROGRADE drift (negative vs prograde)
 ' float streak=0.75+0.25*sin(drift*36.0-u*22.0);', // inward spiral streaks
 ' float grain=0.85+0.15*sin(drift*140.0+u*90.0);',
 ' float light=clamp(dens*streak*grain*0.30,0.0,1.0);', // ultra-faint, exaggerated labelled
 ' vec3 dust=mix(vec3(0.45,0.32,0.28),tint,0.10);', // dark reddish Phoebe dust
 ' float alpha=clamp(light*0.55,0.0,0.6);',
 ' if(alpha<0.006)discard;',
 ' gl_FragColor=vec4(dust,alpha);}'].join('\n');
const BLOB_VERT=[
 'varying vec2 vP;varying vec3 vW;',
 'void main(){vP=position.xy;',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const TERTIARY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'uniform float uAlpha;uniform float uSoft;uniform float uDrop;',
 'varying vec2 vP;varying vec3 vW;',
 'void main(){',
 ' float r=length(vP);',
 ' float edge=smoothstep(1.45,1.45-uSoft,r);',
 ' float broaden=pow(10.0/max(2.0,uDrop),0.3333);',
 ' float band=exp(-pow((r-1.00)/(0.16*broaden),2.0));', // tertiary ~42.5deg, broad
 ' vec3 col=vec3(0.20)*band;',                      // ~24% primary brightness
 ' col.r+=0.07*exp(-pow((r-1.13)/0.05,2.0));',     // red OUTER edge
 ' col.b+=0.07*exp(-pow((r-0.88)/0.05,2.0));',     // blue INNER edge
 ' float glow=0.10*exp(-pow(r/0.85,2.0));',        // zero-order glow inside
 ' col+=vec3(glow*0.9,glow*0.85,glow*0.7);',
 ' col=mix(col,col*tint*1.6,0.06);',
 ' float alpha=clamp(uAlpha*edge*max(col.r,max(col.g,col.b))*2.4,0.0,0.85);',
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
 if(/aura|cloud|comet|moonlet|ridge|trail|night|shadow|shine|spoke|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(hasSkyTag(o))return false;
 if(/silver|crepuscular|ray shaft|underside|shadow|saturnshine|spoke|halo|surge|golden|wake|wet|wave|caustic|bending|rainbow|fring|glory|gring|fogbow|ering|secondary|phoebe|tertiary/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV32 Phoebe ring halo')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,phoebeRings:0,cloudLobes:0,tertiaryBows:0,positionsMoved:0};
 let phoebeRings=0,tertiaryBows=0;
 if(THREE.RingGeometry)planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:PHOEBE_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(
   new THREE.RingGeometry(R*PHOEBE.discInnerR,R*PHOEBE.discOuterR,160,1),mat);
  disc.name='SkyV32 Phoebe ring halo';disc.frustumCulled=false;
  disc.renderOrder=4; // above V31 E ring 3
  if(disc.userData)disc.userData.skyV32=1;
  const tilt=0.32+hash(pi+3)*0.35+27*Math.PI/180; // V13 tilt + Phoebe 27deg plane
  if(disc.rotation){disc.rotation.x=tilt;disc.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(disc);
  systems.push({mats:[mat],hostR:R,tilt:tilt});phoebeRings++;});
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
  // tertiary is SUN-centred: shift centre sunward from shadow (labelled proxy)
  const sunward=s.worldR*g.stretch*1.25*0.9;
  const landX=s.w.x+off[0]+Math.cos(az)*extra-Math.cos(az)*sunward;
  const landZ=s.w.z+off[1]+Math.sin(az)*extra-Math.sin(az)*sunward;
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(TINTS[ci%4]):TINTS[ci%4]},
    uTime:{value:0},uSeed:{value:ci*2.399+32.7},
    uAlpha:{value:0.85},uSoft:{value:g.soft},
    uDrop:{value:dropletRadius(ci)}},
   vertexShader:BLOB_VERT,fragmentShader:TERTIARY_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  mat.polygonOffset=true;mat.polygonOffsetFactor=-6;
  const bow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  bow.name='SkyV32 tertiary bow sunward';bow.frustumCulled=false;
  bow.renderOrder=9; // above V31 secondary 8
  if(bow.userData)bow.userData.skyV32=1;
  if(bow.rotation){bow.rotation.x=-Math.PI/2;bow.rotation.z=-az;}
  const major=s.worldR*g.stretch*1.25*1.02,minor=s.worldR*1.25*1.02;
  if(bow.position&&bow.position.set)
   bow.position.set((landX-s.w.x)/s.w.sx,(0.14-s.w.y)/s.w.sy,
    (landZ-s.w.z)/s.w.sz);
  if(bow.scale&&bow.scale.set)
   bow.scale.set(major/Math.abs(s.w.sx),minor/Math.abs(s.w.sz),1);
  if(s.lobe.add)s.lobe.add(bow);
  systems.push({mats:[mat],hostR:s.worldR,landing:[landX,landZ]});tertiaryBows++;});
 return {planets:Math.min(planets.length,12),phoebeRings:phoebeRings,
  cloudLobes:sized.length,tertiaryBows:tertiaryBows,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV32={enhance:enhance,tick:tick,PHOEBE:PHOEBE,
 phoebeDensity:phoebeDensity,phoebeDrift:phoebeDrift,
 TERTIARY:TERTIARY,tertiaryRadiusDeg:tertiaryRadiusDeg,
 dropletRadius:dropletRadius,tertiaryColour:tertiaryColour,
 elongate:elongate,shadowOffset:shadowOffset,downSunAzimuth:downSunAzimuth,
 sunSinEl:sunSinEl,worldOf:worldOf,hash:hash,
 systems:function(){return systems;},PHOEBE_FRAG:PHOEBE_FRAG,
 TERTIARY_FRAG:TERTIARY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
