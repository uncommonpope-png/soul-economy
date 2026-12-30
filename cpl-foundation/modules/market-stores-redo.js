// Pink Cloud market stores REDO — GTA-tier interiors, reference-built (REFERENCES.md, 5 refs/store).
// THREE injected. buildStoreRedo(THREE,id) -> Group. Game cash only.
const C={pink:0xf2408c,hot:0xff1a73,teal:0x00bfbf,plum:0x29103d,cream:0xf2e6cc,wood:0x73401f,darkwood:0x38200f,black:0x0d0d12,white:0xf5f5fa,gold:0xe6a626,chrome:0xccd9e6,red:0xcc1420,purple:0x7326cc,green:0x1a994d,orange:0xf2731a,blue:0x1a4de6,yellow:0xf2cc1a,marble:0xebe6e0,concrete:0x73737a};
const COLS=['pink','teal','purple','red','orange','blue','yellow','green','cream','black'];
export const STORES=[
 {id:'bapple',name:'BAPPLE',sub:'PHONES • 222',wall:'white',floor:'wood',accent:'teal',kind:'phone'},
 {id:'clothes',name:'222 THREADS',sub:'STREETWEAR',wall:'concrete',floor:'darkwood',accent:'hot',kind:'clothes'},
 {id:'merch',name:'BETTY PLUSH',sub:'SOUL COLLECTION',wall:'plum',floor:'pink',accent:'hot',kind:'merch'},
 {id:'jewelry',name:'222 JEWELRY',sub:'GOD CROWN CASH',wall:'black',floor:'marble',accent:'gold',kind:'jewelry'},
 {id:'supply',name:'SOUL SUPPLY',sub:'WAREHOUSE GOODS',wall:'teal',floor:'concrete',accent:'yellow',kind:'supply'}];
export function buildStoreRedo(THREE,s){
 const g=new THREE.Group();const mats={};
 const mat=n=>mats[n]??=new THREE.MeshStandardMaterial({color:C[n],roughness:n==='gold'||n==='chrome'?.25:.55,metalness:n==='gold'||n==='chrome'?.9:0,emissive:['hot','teal'].includes(n)?C[n]:0,emissiveIntensity:.35});
 const box=(x,y,z,w,h,d,m,rz=0,rx=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(m));o.position.set(x,y,z);o.rotation.z=rz;o.rotation.x=rx;o.castShadow=o.receiveShadow=true;g.add(o);return o};
 const sph=(x,y,z,w,h,d,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),mat(m));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;g.add(o);return o};
 const cyl=(x,y,z,r,h,m,rz=0)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),mat(m));o.position.set(x,y,z);o.rotation.z=rz;g.add(o);return o};
 // room: floor planks, walls, sign, lights, rug, counter (GTA: counter+clerk back)
 box(0,-.05,0,14,.1,10,s.floor);for(let i=-6;i<=6;i++)box(i,.01,0,.04,.02,10,'darkwood');
 box(0,2.5,-5,14,5,.3,s.wall);box(-7,2.5,0,.3,5,10,s.wall);box(7,2.5,0,.3,5,10,s.wall);box(0,5,0,14,.25,10,'black');
 box(0,4.2,-4.8,10,1.1,.15,'black');box(0,3.55,-4.8,10,.08,.06,s.accent);
 for(const x of[-4,0,4])box(x,4.82,0,.25,.08,7,'white');
 box(0,.03,.5,6,.05,4,s.kind==='merch'?'teal':'plum');
 box(4.6,.55,-3.6,3.6,1.1,1,'darkwood');box(4.6,1.14,-3.6,3.8,.08,1.15,'marble');
 box(5.4,1.45,-3.6,.6,.55,.5,'black');box(5.4,1.75,-3.35,.55,.4,.06,'teal',0,-.26);
 const shelf=(x,z)=>{box(x,1.5,z,3,3,.18,'darkwood');for(let l=0;l<4;l++){const y=.35+l*.75;box(x,y,z+.35,3,.07,.8,'wood');
   for(let i=0;i<4;i++){const ix=x-1.1+i*.73,c=COLS[(l*4+i)%10];
    if(s.kind==='merch'){sph(ix,y+.28,z+.4,.45,.5,.4,c);sph(ix-.16,y+.55,z+.4,.16,.22,.14,c);sph(ix+.16,y+.55,z+.4,.16,.22,.14,c);sph(ix-.1,y+.32,z+.62,.07,.07,.04,'black');sph(ix+.1,y+.32,z+.62,.07,.07,.04,'black')}
    else if(s.kind==='supply'){box(ix,y+.25,z+.4,.55,.5,.55,c);box(ix,y+.25,z+.7,.35,.2,.03,'cream')}
    else if(s.kind==='phone'){box(ix,y+.25,z+.4,.4,.55,.08,'white');box(ix,y+.25,z+.46,.32,.45,.03,c)}
    else box(ix,y+.18,z+.4,.5,.28,.5,c)}}box(x,3.1,z+.15,3,.08,.06,s.accent)};
 const rack=(x,z)=>{cyl(x,1.75,z,.035,3,'chrome',Math.PI/2);for(const d of[-1.45,1.45])cyl(x+d,.9,z,.04,1.8,'chrome');
   for(let i=0;i<7;i++){const ix=x-1.25+i*.42,c=COLS[i%10];box(ix,1.15,z,.36,1.05,.09,c);box(ix-.24,1.45,z,.14,.45,.08,c,.44);box(ix+.24,1.45,z,.14,.45,.08,c,-.44)}};
 const kase=(x,z)=>{box(x,.5,z,3.2,1,1,'black');box(x,.95,z+.52,3.2,.08,.06,'gold');
   const gl=new THREE.Mesh(new THREE.BoxGeometry(3.1,.7,.9),new THREE.MeshStandardMaterial({color:0x99e6ff,transparent:true,opacity:.3,roughness:.1}));gl.position.set(x,1.35,z);g.add(gl);
   for(let i=0;i<5;i++){const ix=x-1.2+i*.6;cyl(ix,1.25,z,.14,.45,'cream');
    const t=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,8,24),mat('gold'));t.position.set(ix,1.32,z+.12);t.rotation.x=1.3;g.add(t);sph(ix,1.12,z+.24,.11,.13,.05,i%2?'hot':'teal')}};
 const table=(x,z)=>{box(x,.85,z,3.4,.12,1.4,'wood');for(const dx of[-1.5,1.5])for(const dz of[-.55,.55])cyl(x+dx,.42,z+dz,.05,.84,'chrome');
   for(let i=0;i<6;i++){const ix=x-1.35+i*.54;
    if(s.kind==='phone'){box(ix,1.05,z,.34,.6,.05,'black',0,-.44);box(ix,1.07,z+.05,.28,.5,.02,COLS[i%10],0,-.44)}
    else if(s.kind==='jewelry'){box(ix,.95,z,.42,.06,.7,'plum');sph(ix,1.05,z,.16,.12,.16,'gold')}
    else box(ix,1.02,z,.42,.22,.6,COLS[i%10])}};
 const mannequin=(x,z,c)=>{cyl(x,.5,z,.04,1,'chrome');cyl(x,.04,z,.3,.07,'black');sph(x,1.45,z,.62,.95,.4,c);sph(x,2.15,z,.34,.4,.32,'cream');box(x,.82,z,.5,.65,.34,'black')};
 if(s.kind==='phone'){shelf(-4.3,-4.5);shelf(-.6,-4.5);table(-2.8,-.2);table(2.8,-.2);table(0,2.6)}
 if(s.kind==='clothes'){rack(-4,-3.8);rack(-.5,-3.8);rack(-3.5,-.3);rack(1.5,-.3);shelf(4.8,-4.5);mannequin(-5.8,2.2,'pink');mannequin(5.8,2.2,'teal');table(0,2.6)}
 if(s.kind==='merch'){shelf(-4.3,-4.5);shelf(-.6,-4.5);shelf(-5.2,-.5);table(1.8,-.2);mannequin(5.6,2,'hot');
   sph(0,.75,2.4,1,1.2,.85,'pink');sph(-.35,1.7,2.4,.3,.9,.25,'pink');sph(.35,1.7,2.4,.3,.9,.25,'pink');sph(-.22,.9,2.85,.13,.13,.07,'black');sph(.22,.9,2.85,.13,.13,.07,'black')}
 if(s.kind==='jewelry'){kase(-3.4,-3.2);kase(.6,-3.2);kase(-2.6,.2);kase(2.2,.2);shelf(-5.4,-4.5);table(0,2.8)}
 if(s.kind==='supply'){shelf(-4.3,-4.5);shelf(-.6,-4.5);shelf(-5.2,-.5);shelf(4.8,-.5);
   [[-2,2],[0,2.4],[2,2],[-1,.6],[1.2,.8]].forEach(([x,z],i)=>{box(x,.45,z,.95,.9,.95,COLS[i]);box(x,.5,z+.5,.55,.3,.04,'cream')})}
 g.userData={store:s.id,name:s.name};
 return g;
}
