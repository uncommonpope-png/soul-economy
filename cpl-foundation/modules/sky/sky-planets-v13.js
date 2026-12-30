// Sky/Planets/Cloud-Boxes V13 (planet ring detail: Cassini division + icy particles, Pope Dec 30)
// additive on V3-V12. Pope law: DO NOT move/remove anything. Blueprint positions/sizes stay
// exactly; only graphics/detail/PBR/smoothness improve.
// Audit: planets had pulse/texture/aura (V3), stars/nebulae (V4), domes (V5), horizon bodies
// (V6), cloud volume (V7), aurora (V8), meteors (V9), comet (V10), moonlets (V11), night-side
// city lights (V12) — but no ring systems: big planets sat bare, no Saturn silhouette.
// V13 hangs ONE ring group off each large planet (R>=8, cap 12) as a CHILD, inheriting the
// exact blueprint position/orbit; nothing existing moves. Two layered systems (real Saturn
// technique): (1) RingGeometry disc 1.35R-2.35R with piecewise alpha over radius — sparse C,
// dense banded B, Cassini Division gap (not empty, ~10x thinner), A ring with Encke + Keeler
// gaps, bright F sliver — plus planet shadow cylinder toward the sun; (2) icy particle disc
// (~1400 soft round points/planet) density-sampled to mirror the shader (gaps stay empty),
// Kepler shear omega ~ r^-1.5 in the vertex shader so inner ice laps outer ice.
// Procedural only, no texture fetch, depthWrite off, fog off. enhance() no-ops on re-enhance;
// skips cloud lobes (scale.y~0.32), transparent shells, moonlets/comet/night shells.
// Usage: SkyPlanetsV13.enhance(THREE,scene); .tick(t)
(function(global){
'use strict';
let systems=[];
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}
// optical density over u=(r/R-1.35)/1.0 in [0,1]: C sparse, B densest, Cassini gap,
// A medium with Encke (u~.82) + Keeler (u~.96) gaps, F bright sliver at outer edge.
function density(u){
 if(u<0||u>1)return 0;
 let d;
 if(u<0.20)d=0.16+0.10*(u/0.20);                    // C ring: dusty, sparse
 else if(u<0.58)d=0.92+0.08*Math.sin(u*140.0);      // B ring: densest, fine banding
 else if(u<0.68)d=0.07;                             // Cassini Division: thin, not empty
 else if(u<0.97){d=0.62+0.10*Math.sin(u*110.0+2.0); // A ring
  if(Math.abs(u-0.82)<0.012)d=0.02;                 // Encke gap (Pan)
  if(Math.abs(u-0.945)<0.006)d=0.02;}               // Keeler gap (Daphnis)
 else d=0.85;                                       // F ring sliver
 // soft inner/outer edges, never a hard cut circle
 d*=Math.min(1,u/0.03)*Math.min(1,(1-u)/0.015+0.15);
 return Math.max(0,Math.min(1,d));}
const DISC_VERT=[
 'varying vec2 vUv;varying vec3 vLocal;',
 'void main(){vUv=uv;vLocal=position;',
 ' gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'].join('\n');
const DISC_FRAG=[
 'uniform vec3 tint;uniform vec3 sunLocal;uniform float uR;uniform float uTime;',
 'varying vec2 vUv;varying vec3 vLocal;',
 'float dens(float u){',
 ' if(u<0.0||u>1.0)return 0.0;float d;',
 ' if(u<0.20)d=0.16+0.10*(u/0.20);',
 ' else if(u<0.58)d=0.92+0.08*sin(u*140.0);',
 ' else if(u<0.68)d=0.07;',                        // Cassini Division
 ' else if(u<0.97){d=0.62+0.10*sin(u*110.0+2.0);',
 '  if(abs(u-0.82)<0.012)d=0.02;',                 // Encke gap
 '  if(abs(u-0.945)<0.006)d=0.02;}',               // Keeler gap
 ' else d=0.85;',                                  // F sliver
 ' d*=min(1.0,u/0.03)*min(1.0,(1.0-u)/0.015+0.15);',
 ' return clamp(d,0.0,1.0);}',
 'void main(){',
 ' float r=length(vLocal.xy);',
 ' float u=(r/uR-1.35)/1.0;',
 ' float d=dens(u);',
 ' if(d<0.004)discard;',
 // planet shadow: cylinder of radius uR cast anti-sunward across the rings
 ' vec3 S=normalize(sunLocal);',
 ' float along=dot(vLocal,S);',
 ' float perp=length(vLocal-S*along);',
 ' float shadow=(along<0.0)?smoothstep(uR*0.92,uR*1.08,perp):1.0;',
 ' shadow=mix(0.18,1.0,shadow);',
 // icy white-blue core warmed by planet tint; B ring brightest, C dusty grey
 ' vec3 ice=mix(vec3(0.55,0.58,0.62),vec3(0.95,0.97,1.0),d);',
 ' vec3 col=mix(ice,tint,0.28)*(0.35+0.85*d)*shadow;',
 ' float alpha=d*0.55*shadow;',
 ' gl_FragColor=vec4(col,alpha);}'].join('\n');
const PTS_VERT=[
 'attribute vec4 aData;', // radius, theta0, y, size
 'uniform float uTime;uniform float uR;varying float vA;',
 'void main(){',
 ' float r=aData.x;',
 // Kepler shear: inner ice laps outer ice, omega ~ r^-1.5
 ' float ang=aData.y+uTime*0.30*pow(r/uR,-1.5);',
 ' vec3 p=vec3(cos(ang)*r,sin(ang)*r,aData.z);',
 ' vec4 mv=modelViewMatrix*vec4(p,1.0);',
 ' gl_PointSize=aData.w*(140.0/max(1.0,-mv.z));',
 ' vA=0.35+0.65*fract(aData.y*7.31);',
 ' gl_Position=projectionMatrix*mv;}'].join('\n');
const PTS_FRAG=[
 'uniform vec3 tint;varying float vA;',
 'void main(){vec2 q=gl_PointCoord-0.5;',
 ' float fall=smoothstep(0.5,0.05,length(q));', // soft round ice grain, no squares
 ' if(fall<0.01)discard;',
 ' vec3 col=mix(vec3(0.92,0.96,1.0),tint,0.30);',
 ' gl_FragColor=vec4(col,fall*vA*0.8);}'].join('\n');
function isPlanet(o){
 if(!o||!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry')return false;
 const R=o.geometry.parameters&&o.geometry.parameters.radius;
 if(!(R>=8&&R<60))return false; // rings only on large planets, Saturn silhouette
 if(o.scale&&Math.abs(o.scale.y-0.32)<0.01)return false; // cloud lobe
 if(o.material&&o.material.transparent)return false; // cloud/aura/night shell
 if(o.userData&&(o.userData.skyV13||o.userData.skyV12||o.userData.skyV11||o.userData.skyV10))return false;
 if(/aura|cloud|comet|moonlet|ridge|trail|night/i.test(o.name||''))return false;
 return true;}
const TINTS=[0xff9fd0,0x1de9c3,0x8f7bff,0xffc46b];
function enhance(THREE,scene){
 let already=false;const planets=[];
 scene.traverse(o=>{if(o&&o.name==='SkyV13 ring group')already=true;
  if(isPlanet(o))planets.push(o);});
 if(already||!planets.length||!THREE.ShaderMaterial||!THREE.RingGeometry)
  return {planets:0,rings:0,particles:0,positionsMoved:0};
 let rings=0,particles=0;
 planets.slice(0,12).forEach((planet,pi)=>{
  const R=planet.geometry.parameters.radius;
  const tint=(planet.material&&planet.material.emissive&&planet.material.emissive.getHex)
   ?planet.material.emissive.getHex():TINTS[pi%4];
  const tintVal=THREE.Color?new THREE.Color(tint):tint;
  const group=THREE.Group?new THREE.Group():new THREE.Mesh(new THREE.RingGeometry(0,0,3),null);
  group.name='SkyV13 ring group';group.frustumCulled=false;
  if(group.userData)group.userData.skyV13=1;
  // seeded axial tilt, deterministic per planet; planet itself never rotates/moves
  const tilt=0.32+hash(pi+3)*0.35;
  if(group.rotation){group.rotation.x=tilt;group.rotation.z=(hash(pi+7)-0.5)*0.5;}
  const discMat=new THREE.ShaderMaterial({
   uniforms:{tint:{value:tintVal},
    sunLocal:{value:THREE.Vector3?new THREE.Vector3(0.6,0.7,0.4):{x:0.6,y:0.7,z:0.4}},
    uR:{value:R},uTime:{value:0}},
   vertexShader:DISC_VERT,fragmentShader:DISC_FRAG,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const disc=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.35,160,1),discMat);
  disc.name='SkyV13 ring disc';disc.frustumCulled=false;disc.renderOrder=-6;
  if(disc.userData)disc.userData.skyV13=1;
  if(group.add)group.add(disc);
  // icy particles density-sampled so gaps (Cassini/Encke/Keeler) stay empty
  const N=1400,data=new Float32Array(N*4);let placed=0,guard=0;
  while(placed<N&&guard<N*40){guard++;
   const u=hash(guard*3+pi*977+1);
   if(hash(guard*7+pi*131+5)>density(u))continue; // rejection = optical depth
   const r=R*(1.35+u);
   data[placed*4]=r;
   data[placed*4+1]=hash(guard*11+pi*57+9)*Math.PI*2;
   data[placed*4+2]=(hash(guard*13+pi*31+2)-0.5)*R*0.012; // razor-thin disc
   data[placed*4+3]=1.2+hash(guard*17+pi*71+4)*2.6;
   placed++;}
  let pts=null,ptsMat=null;
  if(THREE.BufferGeometry&&THREE.Points){
   const geo=new THREE.BufferGeometry();
   const pos=new Float32Array(placed*3); // real position computed in vertex shader
   if(geo.setAttribute&&THREE.Float32BufferAttribute){
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('aData',new THREE.Float32BufferAttribute(data.slice(0,placed*4),4));}
   geo.userData={count:placed};
   ptsMat=new THREE.ShaderMaterial({
    uniforms:{tint:{value:tintVal},uR:{value:R},uTime:{value:0}},
    vertexShader:PTS_VERT,fragmentShader:PTS_FRAG,
    transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,fog:false});
   pts=new THREE.Points(geo,ptsMat);
   pts.name='SkyV13 ring ice';pts.frustumCulled=false;pts.renderOrder=-6;
   if(pts.userData)pts.userData.skyV13=1;
   if(group.add)group.add(pts);}
  if(planet.add)planet.add(group); // child: inherits blueprint position exactly
  systems.push({group,discMat,ptsMat,planetR:R,tilt,particles:placed});
  rings++;particles+=placed;});
 return {planets:Math.min(planets.length,12),rings:rings,particles:particles,positionsMoved:0};}
function tick(t){for(const s of systems){
 if(s.discMat.uniforms&&s.discMat.uniforms.uTime)s.discMat.uniforms.uTime.value=t;
 if(s.ptsMat&&s.ptsMat.uniforms&&s.ptsMat.uniforms.uTime)s.ptsMat.uniforms.uTime.value=t;}}
global.SkyPlanetsV13={enhance:enhance,tick:tick,density:density,
 systems:function(){return systems;},DISC_FRAG:DISC_FRAG,PTS_VERT:PTS_VERT};
})(typeof window!=='undefined'?window:globalThis);
