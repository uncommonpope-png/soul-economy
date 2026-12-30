// Sky/Planets/Cloud-Boxes V20 (cloud-box silver lining + crepuscular rays, Pope Dec 30)
// additive on V3-V19. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: V19 now WIRED by surgeon (modules/sky-v19.js + modules/sky/ exact byte-copy,
// cmp-verified this cycle; index 239,639 B, SkyPlanetsV20 grep=0 — not touched).
// Cloud boxes (flattened lobes, scale.y~0.32) were flat PBR puffs: no backlit edge, no
// light coming THROUGH their gaps. Real silver lining is forward scattering: cloud droplets
// (Mie regime) throw sunlight mostly FORWARD, so a cloud between you and the sun glows at
// its thin rim — modelled everywhere as a dual-lobe Henyey-Greenstein phase function
// (forward g~0.75, weak backward g~-0.2), with Beer-powder darkening of thin sun-facing
// edges and a faint diffraction-iridescence fringe at small scattering angles. Crepuscular
// rays are the same physics one step further: PARALLEL shafts of sunlit air between cloud
// shadow corridors — they only LOOK fanned (perspective; anticrepuscular rays reconverge
// at the antisolar point), so V20 shafts are built strictly parallel to the sun direction,
// never fanned in geometry. V20: ONE silver-lining shell R*1.035 as CHILD of each cloud
// lobe (cap 40, above V15 flash 1.018, inherits the lobe flattening exactly), plus 5
// parallel crepuscular shafts under each of the 12 largest lobes (children; local y offset
// divided by the 0.32 parent flatten so world offsets land as intended; affine parent
// scale preserves shaft parallelism). Procedural only, additive, depthWrite off, fog off.
// Positions moved: 0.
// Usage: SkyPlanetsV20.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
// one sun for the whole sky, same direction V15/V19 shaders use
const SUN=[0.6,0.4,0.7];
function sunDir(){const l=Math.hypot(SUN[0],SUN[1],SUN[2]);
 return [SUN[0]/l,SUN[1]/l,SUN[2]/l];}
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// Henyey-Greenstein phase: g>0 forward lobe (silver lining), g<0 backward, g=0 isotropic.
// cosTheta = dot(viewRay, sunDir): 1 = looking straight at the sun through the cloud.
function hgPhase(cosTheta,g){
 const c=Math.min(1,Math.max(-1,cosTheta));
 return (1-g*g)/Math.pow(1+g*g-2*g*c,1.5);}
// dual lobe used by real cloud renderers: strong forward + weak backward for body light
function dualLobePhase(cosTheta){
 return 0.7*hgPhase(cosTheta,0.75)+0.3*hgPhase(cosTheta,-0.2);}
// silver lining strength: forward-scatter phase (normalized so sunward ~1) gated to the
// thin rim (fresnel mu=dot(N,V) -> 0 at edge); face-on thick centre stays dark body.
function silverLining(cosTheta,mu){
 const rim=Math.pow(1-Math.min(1,Math.max(0,mu)),1.6);
 const phase=dualLobePhase(cosTheta)/dualLobePhase(1);
 return Math.min(1,phase*1.6)*rim;}
// 5 parallel shafts per ray lobe: seeded gap offsets across the lobe width, seeded widths,
// length ~2.2R down-sun. Direction is -sunDir for EVERY shaft (parallel, no fan).
function rayShafts(R,seed){
 const s=sunDir(),out=[];
 for(let i=0;i<5;i++){
  const across=(i-2)/2; // -1..1 across the cloud
  const gap=0.55+0.45*hash(seed+i*3.7); // gap openness varies, some shafts faint
  out.push({across:across,
   offset:[across*R*0.72,(hash(seed+i*1.3)-0.5)*R*0.18,(hash(seed+i*2.9)-0.5)*R*0.5],
   width:R*(0.10+0.10*hash(seed+i*5.1)),
   length:R*(1.9+0.6*hash(seed+i*7.3)),
   strength:gap,
   dir:[-s[0],-s[1],-s[2]]});}
 return out;}
const VERT=[
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;varying vec2 vUv;',
 'void main(){vLocal=normalize(position);vUv=uv;',
 ' vWorldN=normalize(mat3(modelMatrix)*normal);',
 ' vec4 wp=modelMatrix*vec4(position,1.0);vWorldPos=wp.xyz;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
// silver-lining shell shader
const FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;',
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;varying vec2 vUv;',
 'float hashf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 ' return mix(mix(hashf(i),hashf(i+vec2(1,0)),f.x),',
 '            mix(hashf(i+vec2(0,1)),hashf(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.55;',
 ' for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.13+vec2(3.7,1.3);a*=0.5;}return v;}',
 // dual-lobe Henyey-Greenstein, mirrors JS hgPhase()/dualLobePhase()
 'float hg(float c,float g){return (1.0-g*g)/pow(1.0+g*g-2.0*g*c,1.5);}',
 'void main(){',
 ' vec3 N=normalize(vWorldN);',
 ' vec3 ray=normalize(vWorldPos-cameraPosition);',
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float cosTheta=clamp(dot(ray,sun),-1.0,1.0);', // 1 = looking sunward through cloud
 ' float phase=0.7*hg(cosTheta,0.75)+0.3*hg(cosTheta,-0.2);',
 ' float mu=clamp(dot(N,-ray),0.0,1.0);',
 ' float rim=pow(1.0-mu,1.6);', // thin edge only, thick centre stays body
 // billow texture breaks the rim into cauliflower puffs, slow drift, seam-safe longitude
 ' float lon=atan(vLocal.z,vLocal.x);',
 ' float billow=fbm(vec2(lon*4.0+uSeed,vLocal.y*3.0-uTime*0.01));',
 ' float edge=rim*(0.45+0.85*billow);',
 // Beer-powder: thin sun-facing edges darken slightly (powder effect), keeps cauliflower read
 ' float powder=1.0-exp(-edge*3.1);',
 ' float silver=min(phase/19.77*1.6,1.0)*edge*(0.65+0.35*powder);', // 19.77 = dual-lobe phase at cosTheta=1
 ' if(silver<0.004)discard;',
 // diffraction iridescence fringe at small scattering angles, bands along the rim
 ' float theta=acos(cosTheta);',
 ' vec3 irid=0.5+0.5*cos(6.2831*(theta*2.6+vec3(0.0,0.33,0.67))+billow*3.0);',
 ' float iridW=smoothstep(0.55,0.12,theta)*0.35;',
 ' vec3 col=mix(vec3(1.0,0.97,0.92),tint,0.22);',
 ' col=mix(col,irid,iridW);',
 ' gl_FragColor=vec4(col*(0.8+silver),silver*0.85);}'].join('\n');
// crepuscular shaft shader: soft volumetric column, fade along length, forward-scatter gate
const RAY_FRAG=[
 'uniform vec3 tint;uniform float uTime;uniform float uSeed;uniform float uStrength;',
 'varying vec3 vLocal;varying vec3 vWorldN;varying vec3 vWorldPos;varying vec2 vUv;',
 'void main(){',
 ' vec3 ray=normalize(vWorldPos-cameraPosition);',
 ' vec3 sun=normalize(vec3(0.6,0.4,0.7));',
 ' float forward=pow(clamp(dot(ray,sun),0.0,1.0),2.0);', // shafts read looking sunward
 // chord through the column: brightest through the centre, soft silhouette edges
 ' float chord=pow(abs(dot(normalize(vWorldN),-ray)),1.5);',
 // length fade: bright at the cloud gap (uv.y=1 top), dissolving down-sun; slow breathing
 ' float along=pow(vUv.y,1.4)*(0.82+0.18*sin(uTime*0.23+uSeed*6.28));',
 ' float alpha=uStrength*forward*chord*along*0.30;',
 ' if(alpha<0.003)discard;',
 ' vec3 col=mix(vec3(1.0,0.88,0.68),tint,0.25);', // warm sunlit air, pink-cloud tint
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
function isCloudLobe(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=1&&R<60))return false;
 if(!(o.scale&&Math.abs(o.scale.y-0.32)<0.01))return false; // flattened cloud box only
 if(o.userData&&o.userData.skyV20)return false;
 if(/silver|crepuscular|ray shaft/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const lobes=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV20 silver lining')already=true;
  if(isCloudLobe(o))lobes.push(o);});
 if(already||!lobes.length||!THREE.ShaderMaterial)
  return {cloudLobes:0,shells:0,rayLobes:0,shafts:0,positionsMoved:0};
 const capped=lobes.slice(0,40);
 // rays only under the 12 largest lobes (mesh budget), silver lining on all 40
 const rayHosts=capped.slice().sort((a,b)=>
  b.geometry.parameters.radius-a.geometry.parameters.radius).slice(0,12);
 const raySet=new Set(rayHosts);
 let shells=0,shafts=0;
 capped.forEach((lobe,li)=>{
  const R=lobe.geometry.parameters.radius;
  const seed=li*2.399+1.7;
  const tintHex=TINTS[li%4];
  const mats=[];
  const mat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:THREE.Color?new THREE.Color(tintHex):tintHex},
    uTime:{value:0},uSeed:{value:seed}},
   vertexShader:VERT,fragmentShader:FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
   blending:THREE.AdditiveBlending});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(R*1.035,64,48),mat);
  shell.name='SkyV20 silver lining';shell.frustumCulled=false;shell.renderOrder=-4;
  if(shell.userData)shell.userData.skyV20=1;
  if(lobe.add)lobe.add(shell); // child: inherits blueprint position + flatten exactly
  mats.push(mat);shells++;
  if(raySet.has(lobe)&&THREE.CylinderGeometry){
   rayShafts(R,seed).forEach((cfg,si)=>{
    const rmat=new THREE.ShaderMaterial({
     uniforms:{tint:{value:THREE.Color?new THREE.Color(tintHex):tintHex},
      uTime:{value:0},uSeed:{value:seed+si*0.618},uStrength:{value:cfg.strength}},
     vertexShader:VERT,fragmentShader:RAY_FRAG,
     transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,
     blending:THREE.AdditiveBlending});
    const shaft=new THREE.Mesh(
     new THREE.CylinderGeometry(cfg.width,cfg.width*1.35,cfg.length,20,1,true),rmat);
    shaft.name='SkyV20 crepuscular ray shaft';
    shaft.frustumCulled=false;shaft.renderOrder=-5;
    if(shaft.userData){shaft.userData.skyV20=1;shaft.userData.rayDir=cfg.dir.slice();}
    // centre the shaft half its length down-sun from its cloud gap; child local y is
    // flattened 0.32 by the lobe, so divide y by 0.32 for the intended world offset.
    const cx=cfg.offset[0]+cfg.dir[0]*cfg.length/2;
    const cy=cfg.offset[1]+cfg.dir[1]*cfg.length/2;
    const cz=cfg.offset[2]+cfg.dir[2]*cfg.length/2;
    if(shaft.position&&shaft.position.set)shaft.position.set(cx,cy/0.32,cz);
    // orient cylinder +Y axis onto the shaft direction — SAME for every shaft (parallel)
    if(shaft.quaternion&&shaft.quaternion.setFromUnitVectors&&THREE.Vector3){
     shaft.quaternion.setFromUnitVectors(
      new THREE.Vector3(0,1,0),new THREE.Vector3(cfg.dir[0],cfg.dir[1],cfg.dir[2]));}
    if(shaft.scale&&shaft.scale.set)shaft.scale.set(1,1.6,1); // length vs parent flatten
    if(lobe.add)lobe.add(shaft);
    mats.push(rmat);shafts++;});}
  systems.push({mats:mats,hostR:R});});
 return {cloudLobes:capped.length,shells:shells,
  rayLobes:rayHosts.length,shafts:shafts,positionsMoved:0};}
function tick(t){for(const s of systems)for(const m of s.mats)
 if(m.uniforms&&m.uniforms.uTime)m.uniforms.uTime.value=t;}
global.SkyPlanetsV20={enhance:enhance,tick:tick,
 hgPhase:hgPhase,dualLobePhase:dualLobePhase,silverLining:silverLining,
 rayShafts:rayShafts,sunDir:sunDir,
 systems:function(){return systems;},FRAG:FRAG,RAY_FRAG:RAY_FRAG};
})(typeof window!=='undefined'?window:globalThis);
