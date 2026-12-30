// Sky/Planets/Cloud-Boxes V21 (planet ring shadow on disc + cloud-box self-shadow
// underside, Pope Dec 30) additive on V3-V20. Pope law: DO NOT move/remove anything.
// Blueprint positions/sizes stay exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V20 now WIRED by surgeon (modules/sky-v20.js + modules/sky/ exact byte-copy,
// cmp-verified this cycle; index 240,150 B, SkyPlanetsV21 grep=0 — not touched).
// V13 gave planets rings and the planet's shadow ACROSS the rings, but the rings cast
// nothing back: no shadow bands draped on the globe (Cassini's wide northern shadow
// away from equinox, compressed to one narrow equatorial band at equinox). Real ring
// shadow is analytic: from a surface point, march toward the sun, intersect the ring
// plane, and the ring optical density at that radius darkens the point — Cassini
// Division lets a bright lane through, B ring is near-black, C ring a faint veil.
// V21 ring shell R*1.006 (under V16 bands 1.009) as CHILD of each ringed planet
// (R>=8, cap 12, same seeded tilt as V13 so shadow plane = ring plane exactly).
// Cloud boxes got silver lining (V20) but their undersides stayed flat pink: real
// cumulus bases are dark because the optically thick body above blocks sunlight
// (transmitted ~1/(1+0.13*tau)), never black — multiple scattering + sky ambient
// floor it blue-grey. V21 underside shell R*1.028 (under V20 silver 1.035, above
// V15 flash 1.018) as CHILD of each cloud lobe (scale.y~0.32, cap 40): darkness by
// chord thickness (thick centre darkest, thin edges let light through), sun-facing
// side lighter, billow-broken so it reads as volume not paint. Procedural only,
// depthWrite off, fog off. Positions moved: 0.
// Usage: SkyPlanetsV21.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// V13 ring optical density, mirrored exactly so shadow matches the visible rings:
// u=(r/R-1.35)/1.0 in [0,1], C sparse, B densest, Cassini thin, A medium, F sliver.
function ringDensity(u){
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
// Analytic ring shadow at unit-sphere point p (ring-local frame, ring plane z=0,
// radii in planet radii): ray p + t*sun hits plane at t=-p.z/sun.z; only t>0 can
// be shadowed (sun on the far side of the plane from the point). Penumbra: 3 taps
// across u (finite sun disc), so B-ring shadow edge is soft, Cassini lane survives.
function ringShadow(p,sun){
 const l=Math.hypot(sun[0],sun[1],sun[2])||1;
 const s=[sun[0]/l,sun[1]/l,sun[2]/l];
 if(Math.abs(s[2])<1e-6)return 0; // sun in ring plane: equinox, shadow is a hairline
 const t=-p[2]/s[2];
 if(t<=0)return 0;
 const hx=p[0]+t*s[0],hy=p[1]+t*s[1];
 const rho=Math.hypot(hx,hy);
 const u=rho-1.35;
 const d=(ringDensity(u-0.012)+2*ringDensity(u)+ringDensity(u+0.012))/4;
 // day side only: night side is already dark, shadow adds nothing there
 const day=Math.max(0,p[0]*s[0]+p[1]*s[1]+p[2]*s[2]);
 return d*Math.min(1,day*2.2);}
// Cloud underside darkness: y = local unit y (-1 base pole .. 1 top), radial =
// horizontal distance from lobe axis in [0,1], sunDot = dot(normal,sun).
// Chord thickness through the flattened lobe ~ sqrt(1-radial^2); optical depth
// tau grows with thickness, transmitted light ~1/(1+0.13*tau) (real cumulus
// base), so thick centre is darkest and thin rim glows through. Underside only,
// sun-facing flank lighter, floor >0 (multiple scattering, never black).
function cloudUnderside(y,radial,sunDot){
 const under=Math.min(1,Math.max(0,(-y-0.05)/0.55)); // fades in below equator
 if(under<=0)return 0;
 const chord=Math.sqrt(Math.max(0,1-Math.min(1,radial)*Math.min(1,radial)));
 const tau=26*chord*chord; // thick cumulus optical depth, tens
 const transmitted=1/(1+0.13*tau);
 const dark=1-transmitted; // 0 thin edge .. ~0.77 thick centre
 const flank=1-0.45*Math.max(0,sunDot); // sun-facing side catches direct light
 return Math.min(0.82,under*dark*flank+under*0.06);} // +ambient floor term
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;',
 'void main(){vLocal=normalize(position);',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vWorldPos=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// ring-shadow shell: vLocal is ring-frame (shell carries V13 tilt), plane z=0
const RING_FRAG=[
 'uniform vec3 tint;uniform float uTime;',
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;',
 'float dens(float u){',
 ' if(u<0.0||u>1.0)return 0.0;float d;',
 ' if(u<0.20)d=0.16+0.10*(u/0.20);',
 ' else if(u<0.58)d=0.92+0.08*sin(u*140.0);',
 ' else if(u<0.68)d=0.07;',                        // Cassini: bright lane through shadow
 ' else if(u<0.97){d=0.62+0.10*sin(u*110.0+2.0);',
 '  if(abs(u-0.82)<0.012)d=0.02;',
 '  if(abs(u-0.945)<0.006)d=0.02;}',
 ' else d=0.85;',
 ' d*=min(1.0,u/0.03)*min(1.0,(1.0-u)/0.015+0.15);',
 ' return clamp(d,0.0,1.0);}',
 'void main(){',
 ' vec3 p=vLocal;', // unit sphere, ring plane z=0, radii in planet radii
 ' vec3 sun=normalize(vec3(0.6,0.7,0.4));', // same sunLocal V13 rings use
 ' float t=-p.z/sun.z;', // ray toward sun meets ring plane
 ' if(t<=0.0)discard;', // sun same side: no ring between point and sun
 ' vec2 hit=p.xy+t*sun.xy;',
 ' float u=length(hit)-1.35;',
 // penumbra taps: finite solar disc softens B edge, Cassini lane stays bright
 ' float d=(dens(u-0.012)+2.0*dens(u)+dens(u+0.012))*0.25;',
 ' float day=clamp(dot(p,sun)*2.2,0.0,1.0);',
 ' float shadow=d*day;',
 ' if(shadow<0.004)discard;',
 // shadowed cloud tops go blue-grey, not black: skylight + planetshine fill
 ' vec3 col=mix(vec3(0.05,0.06,0.12),tint,0.10);',
 ' gl_FragColor=vec4(col,shadow*0.62);}'].join('\n');
// cloud underside shell: chord-thickness self-shadow, billow-broken
const UNDER_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 'void main(){',
 ' float under=smoothstep(-0.05,-0.60,vLocal.y);', // base only, top untouched
 ' if(under<0.004)discard;',
 ' float radial=clamp(length(vLocal.xz),0.0,1.0);',
 ' float chord=sqrt(max(0.0,1.0-radial*radial));', // thickness above this point
 ' float tau=26.0*chord*chord;', // optical depth of the body overhead
 ' float transmitted=1.0/(1.0+0.13*tau);', // real cumulus-base transmission
 ' float dark=1.0-transmitted;',
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float flank=1.0-0.45*max(dot(normalize(vWorldN),sun),0.0);',
 // billow breaks the base into cauliflower shadow pockets, slow drift
 ' float lon=atan(vLocal.z,vLocal.x);',
 ' float billow=fbm(vec2(lon*4.0+uSeed,vLocal.y*3.0-uTime*0.01));',
 ' float alpha=under*(dark*flank*(0.72+0.45*billow)+0.06);', // ambient floor
 ' if(alpha<0.004)discard;',
 // blue-grey base (sky ambient + ground bounce), tinted, never black
 ' vec3 col=mix(vec3(0.16,0.18,0.30),tint,0.16);',
 ' gl_FragColor=vec4(col,min(alpha,0.82));}'].join('\n');
function isRingedPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=8&&R<60))return false; // same gate as V13 rings
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false;
 if(o.material&&o.material.transparent)return false;
 if(o.userData&&(o.userData.skyV21||o.userData.skyV13))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night/i.test(o.name||''))return false;
 return true;}
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false;
 if(o.userData&&o.userData.skyV21)return false;
 if(/silver|crepuscular|ray shaft|underside/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[],lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV21 ring shadow')already=true;
  if(isRingedPlanet(o))planets.push(o);
  if(isCloudLobe(o))lobes.push(o);});
 if(already||(!planets.length&&!lobes.length)||!THREE.ShaderMaterial)
  return {planets:0,ringShadows:0,cloudLobes:0,undersides:0,positionsMoved:0};
 let ringShadows=0,undersides=0;
 planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tint):tint},uTime:{value:0}},
   vertexShader:VERT,fragmentShader:RING_FRAG,
   transparent:true,depthWrite:false,side:THREE.FrontSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.006,64,48),mat);
  shell.name='SkyV21 ring shadow';shell.frustumCulled=false;shell.renderOrder=-8;
  if(shell.userData)shell.userData.skyV21=1;
  // same seeded axial tilt V13 gave the ring group: shadow plane = ring plane
  const tilt=0.32+hash(pi+3)*0.35;
  if(shell.rotation){shell.rotation.x=tilt;shell.rotation.z=(hash(pi+7)-0.5)*0.5;}
  if(planet.add)planet.add(shell); // child: inherits blueprint position exactly
  systems.push({mats:[mat],hostR:R,tilt:tilt});ringShadows++;});
 lobes.slice(0,40).forEach((lobe,li)=>{
  const R=lobe.geometry.parameters.radius;
  const seed=li*2.399+1.7;
  const tintHex=TINTS[li%4];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tintHex):tintHex},
    uTime:{value:0},uSeed:{value:seed}},
   vertexShader:VERT,fragmentShader:UNDER_FRAG,
   transparent:true,depthWrite:false,side:THREE.FrontSide,fog:false});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.028,64,48),mat);
  shell.name='SkyV21 cloud underside';shell.frustumCulled=false;shell.renderOrder=-4;
  if(shell.userData)shell.userData.skyV21=1;
  if(lobe.add)lobe.add(shell); // child: inherits blueprint position + flatten exactly
  systems.push({mats:[mat],hostR:R});undersides++;});
 return {planets:Math.min(planets.length,12),ringShadows:ringShadows,
  cloudLobes:Math.min(lobes.length,40),undersides:undersides,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV21={enhance:enhance,tick:tick,ringDensity:ringDensity,
 ringShadow:ringShadow,cloudUnderside:cloudUnderside,hash:hash,
 systems:function(){return systems;},RING_FRAG:RING_FRAG,UNDER_FRAG:UNDER_FRAG};
})(typeof window!=='undefined'?window:globalThis);
