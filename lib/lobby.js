/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* Walk-through: the street, the gate, the ticket counter, the hall door and your seat.
   Arrow keys walk a man to the cinema; at the end the hall opens with your seat chosen. */
(function(){
if(!window.THREE)return;
const T=THREE,$=id=>document.getElementById(id),root=$('walk'),cvs=$('walkcv');
if(!root||!cvs)return;
let ren;
try{ren=new T.WebGLRenderer({canvas:cvs,antialias:true,powerPreference:'high-performance'})}catch(e){root.remove();return}
if('useLegacyLights' in ren)ren.useLegacyLights=true;
if('ACESFilmicToneMapping' in T){ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.18}
ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const MAX_ANISO=(ren.capabilities&&ren.capabilities.getMaxAnisotropy)?Math.min(8,ren.capabilities.getMaxAnisotropy()):4;
const SKY=0x000000;
const scene=new T.Scene();scene.background=new T.Color(SKY);scene.fog=new T.Fog(SKY,30,130);
const cam=new T.PerspectiveCamera(58,1,.12,300);

// ---------- small helpers ----------
const lam=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c},o||{}));
const bas=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c},o||{}));
const box=(w,h,d,m,x,y,z,p)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);(p||scene).add(o);return o};
const canvasTex=(w,h,paint)=>{const c=document.createElement('canvas'),k=window.CINEMA_LITE&&w>64?.5:1;c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.scale(k,k);paint(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=MAX_ANISO;return t};
const halo=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const glow=(color,size,x,y,z,p)=>{const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.set(size,size,1);s.position.set(x,y,z);(p||scene).add(s);return s};
const plane=(w,h,mat,x,y,z,ry,p)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);o.position.set(x,y,z);o.rotation.y=ry||0;(p||scene).add(o);return o};
const label=(text,w,h,o,x,y,z,ry,p)=>{
  o=o||{};
  const px=o.px||512,t=canvasTex(px,Math.round(px*h/w),(g,cw,ch)=>{
    if(o.bg){g.fillStyle=o.bg;g.fillRect(0,0,cw,ch)}
    if(o.border){g.strokeStyle=o.border;g.lineWidth=Math.max(2,cw/90);g.strokeRect(g.lineWidth,g.lineWidth,cw-2*g.lineWidth,ch-2*g.lineWidth)}
    g.fillStyle=o.fg||'#f4d38c';g.textAlign='center';g.textBaseline='middle';
    const lines=String(text).split('\n');const fs=o.size||ch/(lines.length+.6);
    g.font=(o.weight||'700')+' '+fs+'px '+(o.font||'Georgia,serif');
    lines.forEach((l,i)=>g.fillText(l,cw/2,ch/2+(i-(lines.length-1)/2)*fs*1.1));
  });
  return plane(w,h,bas(0xffffff,{map:t,transparent:!o.bg,fog:o.fog!==false,toneMapped:false}),x,y,z,ry,p);
};
const AMB=new T.HemisphereLight(0x8090c0,0x1a1522,.85);scene.add(AMB);
const moon=new T.DirectionalLight(0x9fb4ff,.8);moon.position.set(14,40,50);scene.add(moon);
const warm=(x,y,z,i,d,c)=>{const l=new T.PointLight(c||0xffd7a0,i,d);l.position.set(x,y,z);scene.add(l);return l};

// ---------- the walkable world: rectangles you may stand in, rectangles that stop you ----------
const walk=[],stop=[];
// lo/hi: the rectangle only counts while the man's feet are between these heights (the balcony sits over the hall floor)
const rect=(x0,x1,z0,z1,lo,hi)=>({x0,x1,z0,z1,on:true,lo:lo===undefined?-1e9:lo,hi:hi===undefined?1e9:hi});
const inR=(r,x,z)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1;
const lvl=r=>P.y>=r.lo&&P.y<=r.hi;
const PAD=0.34;
const PRH=(window.HALL_RISE||9)+15.5,F=PRH/3;   // booth floor = 2.2m above balcony row P (clear view over row P heads, below 28m hall ceiling)
// [x0,x1,z0,z1, height at z0, height at z1]
const PRS=[[-18.6,-11.2,-33.6,-29.6,0,0],[-18.6,-15.6,-29.6,-17.6,0,F],[-18.6,-12.2,-17.6,-14.8,F,F],
 [-14.0,-12.2,-29.6,-17.6,2*F,F],[-18.6,-12.2,-33.6,-29.6,2*F,2*F],[-17.1,-14.2,-29.6,-17.6,2*F,PRH],
 [-18.6,-12.2,-17.6,-14.8,PRH,PRH],[-14.0,-12.2,-32.6,-17.6,PRH,PRH],[-12.6,-5.6,-32.4,-29.6,PRH,PRH],[-6,5.6,-33.4,-28.2,PRH,PRH]];
// Walkable bounds padded inside every stairwell wall, balustrade grill, corridor wall & booth wall
const PRW=[[-18.28,-11.2,-33.28,-29.82,0,0],[-17.95,-15.96,-29.82,-17.6,0,F],[-18.28,-12.5,-17.6,-15.1,F,F],
 [-13.64,-12.56,-29.82,-17.6,2*F,F],[-18.28,-12.5,-33.28,-29.82,2*F,2*F],[-16.8,-14.56,-29.82,-17.6,2*F,PRH],
 [-18.28,-12.5,-17.6,-15.1,PRH,PRH],[-13.7,-12.5,-32.18,-17.6,PRH,PRH],[-12.56,-5.6,-32.18,-29.82,PRH,PRH],[-5.76,5.76,-33.56,-28.24,PRH,PRH]];
PRW.push([-15.3,-13.35,-29.9,-15.1,0,0]);   // the navy floor beside the first stairs, under the upper flights: you can walk there
// a small lounge corner against that wall: red sofa, two plants, three framed posters and a warm lamp
{const velvet=lam(0x9a1020),dk=lam(0x5e0a14),brass=lam(0xd8aa4c),pot=lam(0x2a1a14),leaf=lam(0x1f6b34),z=-23;
  box(.8,.34,2.6,velvet,-12.76,.32,z);box(.22,.8,2.6,dk,-12.46,.82,z);
  [-1.38,1.38].forEach(d=>box(.82,.56,.18,dk,-12.76,.46,z+d));
  [-1.2,1.2].forEach(d=>[-13.08,-12.46].forEach(x=>box(.08,.16,.08,brass,x,.08,z+d)));
  [-25.3,-20.7].forEach(pz=>{box(.5,.62,.5,pot,-12.7,.31,pz);box(.56,.07,.56,brass,-12.7,.64,pz);
    [[0,1.15,0,.36],[.02,1.55,.1,.26],[-.02,1.45,-.16,.24]].forEach(([dx,y,dz,r])=>{const m=new T.Mesh(new T.SphereGeometry(r,10,8),leaf);m.scale.y=1.35;m.position.set(-12.7+dx,y,pz+dz);scene.add(m)})});
  [['KRISHNA\nCINEMA',-24.6],['GOLDEN\nCLASSICS',-23],['COMING\nSOON',-21.4]].forEach(([txt,pz])=>{
    box(.08,1.7,1.24,brass,-12.3,2.55,pz);
    label(txt,1.1,1.56,{bg:'#14091a',fg:'#ffe29a',border:'#d8aa4c',px:384,size:58},-12.35,2.55,pz,-Math.PI/2)});
  box(.14,.14,1.1,brass,-12.34,3.7,z);box(.1,.06,1,bas(0xffe6b0),-12.42,3.62,z);
  glow(0xffd7a0,1.6,-12.55,3.55,z).material.opacity=.4;}
const ROOF_Y=Math.max(22,(window.HALL_RISE||0)+(window.HALL_HH||13)+1)+1.0;
const prAt=(x,z,y)=>{
  // Rooftop deck & extension staircase from Projector Room landing (exact top-of-slab heights so shoes sit cleanly on the floor)
  if(x>=-18.28&&x<=-17.42&&z>=-31.0&&z<=-17.6){const h=PRH+(ROOF_Y+.14-PRH)*((-17.6-z)/13.4);if(Math.abs(h-y)<1.6)return{h,r:[-18.28,-17.42,-31.0,-17.6,ROOF_Y+.14,PRH]}}
  if(y>=ROOF_Y-1.4&&x>=-24.9&&x<=24.9&&z>=-91.9&&z<=-15.3&&!(x>-18.95&&x<-16.75&&z>-31.0&&z<-20.2)){
    // Solid collisions for rooftop sofas, marble coffee tables, corner planters & HVAC chillers (allow exit if seated on sofa)
    if(!state||!state.seated){
      for(const sx of [-6.2,6.2]){
        if(x>sx-1.42&&x<sx+1.42&&z>-25.82&&z<-24.18)return; // marble coffee table
        if(x>sx-1.84&&x<sx+1.84&&((z>-27.82&&z<-26.38)||(z>-23.62&&z<-22.18)))return; // lounge sofas
      }
      if(Math.abs(Math.abs(x)-10.4)<.78&&(Math.abs(z+17.1)<.78||Math.abs(z+32.9)<.78))return; // corner planters
      if((Math.abs(x-15.8)<1.95||Math.abs(x-20.6)<1.95)&&z>-86.65&&z<-81.35)return; // HVAC chillers
    }
    const onDeck=x>=-11&&x<=11&&z>=-32&&z<=-18;
    return{h:ROOF_Y+(onDeck?.22:.14),r:[-24.9,24.9,-91.9,-15.3,ROOF_Y+.14,ROOF_Y+.14]};
  }
  // Solid door guard for upstairs BOOTH · STAFF ONLY door (prDoor2 at x=-6.2, z=-32.4..-29.6): solid until fully open, and open leaf flush at z=-29.6 guarded too
  if(y>PRH-2){
    if(window.__boothDoorOpen!==undefined&&window.__boothDoorOpen<.85&&x>-6.58&&x<-5.82&&z>-32.5&&z<-29.5)return;
    if(window.__boothDoorOpen>=.85&&x>-6.25&&x<-3.35&&z>-29.95)return;
  }
  if(y>PRH-2&&z<-27.8&&x>-6.2&&x<6.2){
    if(Math.abs(x)<1.35&&z<-30.85)return;                         // 4K laser projector + lens (padded)
    if(x<-3.72&&z<-31.4)return;                                   // Left side audio channel rack (padded)
    if(x>4.12&&z<-30.05&&z>-33.55)return;                         // Right side audio channel rack (padded)
    if(x>3.32&&z>-30.1)return;                                    // Corner server rack (Dolby/TMS, padded)
    if(x>0.82&&x<4.38&&z>-30.0)return;                            // Technician control desk (padded)
    if(x>1.92&&x<3.28&&z>-30.42&&z<=-29.38)return;                // Operator stool & seated projectionist (padded)
    if(x<-5.15&&z>-29.05)return;                                  // Fire extinguisher mounted near booth door (padded)
    if(x>0.98&&x<2.32&&z<-31.95&&!(P.x>0.98&&P.x<2.32&&P.z<-31.95))return; // Balcony chair beside projector
  }
  for(const r of PRW){if(x<r[0]||x>r[1]||z<r[2]||z>r[3])continue;const h=r[4]+(r[5]-r[4])*(z-r[2])/(r[3]-r[2]);if(Math.abs(h-y)<1.5)return{h,r}}};
const inPR=()=>P.z>-34&&P.z<-14.5&&P.x>-19&&(P.x<-11.7||P.y>PRH-2);
const free=(x,z)=>{
  if(hitsSolid(x,z))return false;
  if(prAt(x,z,P.y))return true;
  if(inPR())return false;
  if(typeof SZ!=='undefined'&&Math.abs(x)<HW-.5&&z>HZ1+OZ&&P.y<TOPLO&&z<SZ+SR-Math.sqrt(Math.max(0,SR*SR-x*x))+0.9)return false; // never clip through curved screen inside hall
  if(!walk.some(r=>inR(r,x,z)&&lvl(r)))return false;
  if(stop.some(r=>r.on&&lvl(r)&&!(r.leaf&&P.x>=r.x0-PAD&&P.x<=r.x1+PAD&&P.z>=r.z0-PAD&&P.z<=r.z1+PAD)&&x>=r.x0-PAD&&x<=r.x1+PAD&&z>=r.z0-PAD&&z<=r.z1+PAD))return false;
  return true;
};
const add=(list,...a)=>{const r=rect(...a);list.push(r);return r};

// ---------- outside: street, plaza, trees, far buildings, sky ----------
const asphalt=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#191a22';g.fillRect(0,0,w,h);for(let i=0;i<4200;i++){const v=32+Math.random()*38|0;g.fillStyle=`rgba(${v},${v+2},${v+8},.22)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='rgba(255,255,255,0.025)';for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}});
asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(32,32);
const ground=plane(400,400,lam(0xffffff,{map:asphalt}),0,0,0);ground.rotation.x=-Math.PI/2;
const tiles=canvasTex(512,512,(g,w,h)=>{
  const n=4,s=w/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const alt=(x+y)%2;
    const gr=g.createLinearGradient(x*s,y*s,(x+1)*s,(y+1)*s);
    if(alt){gr.addColorStop(0,'#453e4e');gr.addColorStop(.5,'#3c3544');gr.addColorStop(1,'#322c39')}
    else{gr.addColorStop(0,'#352f3d');gr.addColorStop(.5,'#2e2836');gr.addColorStop(1,'#26212e')}
    g.fillStyle=gr;g.fillRect(x*s,y*s,s,s);
    g.strokeStyle='rgba(255,255,255,0.05)';g.lineWidth=1.5;g.strokeRect(x*s+1,y*s+1,s-2,s-2);
    g.strokeStyle='rgba(0,0,0,0.45)';g.lineWidth=2.5;g.strokeRect(x*s,y*s,s,s);
    for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*0.025})`;g.fillRect(x*s+Math.random()*s,y*s+Math.random()*s,2,2)}
  }
});
tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(12,17);
const court=plane(24,34,lam(0xffffff,{map:tiles}),0,.02,17);court.rotation.x=-Math.PI/2;
const court2=plane(24,15,lam(0xffffff,{map:tiles}),0,.02,-6.5);court2.rotation.x=-Math.PI/2;court2.material.map=tiles;
box(3.95,.02,52,lam(0xd4ad52),0,.015,8);
const carpetTex=canvasTex(256,512,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,w,0);
  gr.addColorStop(0,'#4c0914');gr.addColorStop(.12,'#821226');gr.addColorStop(.5,'#93172c');gr.addColorStop(.88,'#821226');gr.addColorStop(1,'#4c0914');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=4){g.fillStyle=y%8?'rgba(0,0,0,.09)':'rgba(255,190,190,.035)';g.fillRect(0,y,w,2)}
  for(let i=0;i<1500;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  g.fillStyle='rgba(230,184,106,.5)';g.fillRect(8,0,3,h);g.fillRect(w-11,0,3,h);
});
carpetTex.wrapS=carpetTex.wrapT=T.RepeatWrapping;carpetTex.repeat.set(1,8.6);
const carpet=plane(3.6,55.8,lam(0xffffff,{map:carpetTex}),0,.04,6.1);carpet.rotation.x=-Math.PI/2;
// stars and moon
{const n=500,a=new Float32Array(n*3);for(let i=0;i<n;i++){const th=Math.random()*Math.PI*2,ph=Math.random()*1.25+.12,r=220;a[i*3]=r*Math.cos(th)*Math.sin(ph);a[i*3+1]=r*Math.cos(ph);a[i*3+2]=r*Math.sin(th)*Math.sin(ph)}
  const gm=new T.BufferGeometry();gm.setAttribute('position',new T.BufferAttribute(a,3));
  scene.add(new T.Points(gm,new T.PointsMaterial({color:0xffffff,size:1.4,sizeAttenuation:false,fog:false})));
  const m=new T.Mesh(new T.SphereGeometry(7,24,16),bas(0xf3f0e0,{fog:false}));m.position.set(-70,95,-170);scene.add(m);glow(0xaabbff,90,-70,95,-168);}
// the street and the buildings across it
const win=canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#0c0f18';g.fillRect(0,0,w,h);
  for(let y=32;y<h-32;y+=104)for(let x=32;x<w-32;x+=96){
    const on=Math.random()<.45;
    if(on){const gr=g.createLinearGradient(x,y,x,y+56);gr.addColorStop(0,'#ffe8ad');gr.addColorStop(1,'#c9903f');g.fillStyle=gr}
    else{const gr=g.createLinearGradient(x,y,x,y+56);gr.addColorStop(0,'#1b2236');gr.addColorStop(1,'#111625');g.fillStyle=gr}
    g.fillRect(x,y,48,56);
    g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=3;g.strokeRect(x,y,48,56);
    g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x+4,y+4,40,8);
  }
});
win.wrapS=win.wrapT=T.RepeatWrapping;
[[-46,-10,14,34],[-48,40,18,40],[50,48,20,44],[-30,70,22,30],[30,72,22,36],[0,90,40,28]].forEach(([x,z,w,h])=>{
  const m=lam(0xffffff,{map:win.clone()});m.map.needsUpdate=true;m.map.repeat.set(w/9,h/13);
  box(w,h,w,m,x,h/2,z);
});
// midnight sky gradient dome behind the stars
{const skyTex=canvasTex(64,512,(g,w,h)=>{
   const gr=g.createLinearGradient(0,0,0,h);
   gr.addColorStop(0,'#04050c');gr.addColorStop(.45,'#090c1c');gr.addColorStop(.78,'#161229');gr.addColorStop(1,'#241628');
   g.fillStyle=gr;g.fillRect(0,0,w,h);
 });
 const dome=new T.Mesh(new T.SphereGeometry(240,24,16),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,depthWrite:false}));
 scene.add(dome);}
// trees (multi-layered pines)
const trunk=lam(0x3a261b),leaf1=lam(0x0f3021),leaf2=lam(0x16442f),leaf3=lam(0x1e563c);
const tree=(x,z,s)=>{
  box(.36*s,1.5*s,.36*s,trunk,x,.75*s,z);
  const c1=new T.Mesh(new T.ConeGeometry(1.7*s,2.2*s,10),leaf1);c1.position.set(x,2.3*s,z);scene.add(c1);
  const c2=new T.Mesh(new T.ConeGeometry(1.3*s,2.0*s,10),leaf2);c2.position.set(x,3.6*s,z);scene.add(c2);
  const c3=new T.Mesh(new T.ConeGeometry(.85*s,1.7*s,10),leaf3);c3.position.set(x,4.7*s,z);scene.add(c3);
  c1.userData.soft=c2.userData.soft=c3.userData.soft=true;
};
[[-9,28],[9,28],[-9,20],[9,20],[-9,12],[9,12],[-9,4],[9,4],[-16,16],[16,16],[-16,30],[16,30]].forEach(([x,z])=>tree(x,z,1+((x*z)%3)*.05));
// lamp posts along the carpet with warm ground light pools
const poolTex=canvasTex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,2,64,64,64);r.addColorStop(0,'rgba(255,212,130,.38)');r.addColorStop(.55,'rgba(255,190,95,.14)');r.addColorStop(1,'rgba(255,190,95,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
const lampPost=(x,z)=>{
  box(.14,4.6,.14,lam(0x20202a),x,2.3,z);box(.5,.12,.5,lam(0x20202a),x,4.6,z);box(.34,.34,.34,bas(0xffe2a8),x,4.42,z);
  glow(0xffd48a,3.4,x,4.4,z).material.opacity=.72;
  const pool=new T.Mesh(new T.PlaneGeometry(5.6,5.6),poolMat);pool.rotation.x=-Math.PI/2;pool.position.set(x,.05,z);scene.add(pool);
};
for(let z=30;z>-12;z-=8){lampPost(-3,z);lampPost(3,z)}
warm(0,4.5,20,1.1,34);warm(0,4.5,2,1.1,30);

// ---------- the front of the theatre ----------
const wallC=lam(0x30243a),trimC=lam(0xc9a24a),pil=lam(0x463a4c);
const FZ=-14,TW=26;
// facade pieces around a doorway 5 wide and 4.4 tall
// the left wing has the Balcony exit door centered cleanly in the corridor (centre x=-22.4, 3 wide, 3.8 tall)
box(2.1,22,1,wallC,-24.95,11,FZ);box(18.4,22,1,wallC,-11.7,11,FZ);box(3,22-3.8,1,wallC,-22.4,3.8+(22-3.8)/2,FZ);
const rightW=box(TW-2.5,22,1,wallC,2.5+(TW-2.5)/2,11,FZ);
box(5.4,22-4.4,1,wallC,0,4.4+(22-4.4)/2,FZ);
// body of the building (sides, back, roof)
// the body is deeper and taller when the stairs are long, so the raised hall fits inside
const BL=70-(window.HALL_SHIFT||0),BH=Math.max(22,(window.HALL_RISE||0)+(window.HALL_HH||13)+1);
// (the left side wall is built further down too, with the Balcony washroom doorway)
// (the right side wall is built further down, once the place of the Dress Circle exit door is known)
box(TW*2+1,BH,1,wallC,0,BH/2,FZ-BL);
// Roof slab split cleanly around the small rooftop stair hatch opening (x: -18.65..-17.05, z: -31.0..-20.5) so climbing up never hits the ceiling
{const rx0=-TW-.5,rx1=TW+.5,rz0=FZ-BL,rz1=FZ,hx0=-18.65,hx1=-17.05,hz0=-31.0,hz1=-20.5,rm=lam(0x1a1420);
 const rPiece=(xa,xb,za,zb)=>box(xb-xa,1,zb-za,rm,(xa+xb)/2,BH+.5,(za+zb)/2);
 rPiece(rx0,rx1,rz0,hz0);       // main rear roof behind stair opening
 rPiece(rx0,rx1,hz1,rz1);       // front roof ahead of stair opening
 rPiece(rx0,hx0,hz0,hz1);       // west strip beside stair opening
 rPiece(hx1,rx1,hz0,hz1);       // east roof beside stair opening
}
// ---- Luxury Art-Deco front facade materials ----
const fBrass=new T.MeshStandardMaterial({color:0xe3ba5f,emissive:0x6b4b14,emissiveIntensity:.45,metalness:.72,roughness:.22});
const fBronze=new T.MeshStandardMaterial({color:0x5e4219,emissive:0x2b1d07,emissiveIntensity:.32,metalness:.55,roughness:.36});
const fGlow=new T.MeshBasicMaterial({color:0xffe4a3,fog:false});
// Seal the upper front facade from y=22 up to the full roof height (BH) so nothing above the front sign is open
if(BH>22){
  const ph=BH-21.5;
  box(TW*2+1,ph,1,wallC,0,22+ph/2,FZ);
  box(TW*2+2.6,1.15,1.85,fBrass,0,BH-.1,FZ+.45);
  box(TW*2+2.2,.22,.28,fGlow,0,BH-.75,FZ+.95);   // warm crown cornice cove glow
  [-23,-17,-11,-4,4,11,17,23].forEach(x=>{
    box(1.3,BH-23,.35,pil,x,22.8+(BH-23)/2,FZ+.58);
    box(.16,BH-23.4,.12,fBrass,x,22.8+(BH-23)/2,FZ+.76);
  });
}
// the extra width is wings, the middle is a bigger tower
box(TW*2+4,1.2,2.4,fBrass,0,22.7,FZ+.4);
box(TW*2+3.6,.18,.22,fGlow,0,22.02,FZ+1.35);   // continuous warm beltline glow under upper cornice
[-25.2,-17,-11,11,17,23].forEach(x=>{
  box(1.6,22,1.4,pil,x,11,FZ+1);
  box(2.15,.65,1.9,fBrass,x,22.25,FZ+1);
  box(2.15,.65,1.9,fBrass,x,.32,FZ+1);
  box(1.85,.22,1.65,fBronze,x,6.2,FZ+1.05);
  // dramatic vertical brass flute & recessed warm architectural uplight strip on each main pilaster
  if(Math.abs(x)<20){
    box(.36,21.2,.12,fBronze,x,11,FZ+1.7);
    box(.14,20.8,.14,fGlow,x,11,FZ+1.76);
  }
});
// the wings are one shade lighter so the front reads as a building, not a wall
box(2*TW+1,.55,2.1,fBrass,0,6.2,FZ+.95);
box(2*TW+.6,.16,.18,fGlow,0,5.88,FZ+1.82);   // warm lower beltline glow
// windows fitted cleanly inside the 4.4m bays between the pilasters (x = ±11..±17)
const wintex=canvasTex(384,192,(g,w,h)=>{g.fillStyle='#221728';g.fillRect(0,0,w,h);for(let i=0;i<3;i++){const wx=24+i*120;g.fillStyle='#ffd98a';g.fillRect(wx,24,96,144);g.fillStyle='#221728';g.fillRect(wx+46,24,4,144);g.fillRect(wx,92,96,4)}});
[[-14],[14]].forEach(([x])=>{
  [9.2,14.6].forEach(wy=>{
    plane(3.6,2.8,bas(0xffffff,{map:wintex}),x,wy,FZ+.52);
    box(4.0,.2,.26,fBrass,x,wy+1.5,FZ+.58);
    box(4.1,.24,.32,fBrass,x,wy-1.52,FZ+.6);
    box(.2,3.2,.26,fBrass,x-1.9,wy,FZ+.58);
    box(.2,3.2,.26,fBrass,x+1.9,wy,FZ+.58);
    box(3.7,.08,.12,fGlow,x,wy-1.36,FZ+.62);
  });
});
// the big sign with sculpted stepped brass frame & full-perimeter animated chasing marquee bulbs
const marqueeBulbs=[];
const sign=canvasTex(1024,256,(g,w,h)=>{
  const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#220b1a');bg.addColorStop(.5,'#140712');bg.addColorStop(1,'#1c0916');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.strokeStyle='#e8be62';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);
  g.strokeStyle='rgba(255,220,140,.55)';g.lineWidth=3;g.strokeRect(26,26,w-52,h-52);
  // Art-Deco corner flourishes
  [[14,14,1,1],[w-14,14,-1,1],[14,h-14,1,-1],[w-14,h-14,-1,-1]].forEach(([cx,cy,sx,sy])=>{
    g.fillStyle='#f0c96e';g.fillRect(cx,cy,sx*38,sy*10);g.fillRect(cx,cy,sx*10,sy*38);
  });
  g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff4468';g.shadowBlur=30;g.fillStyle='#ffe8ae';
  g.font='700 94px Georgia,serif';g.fillText('KRISHNA',w/2,98);g.font='700 72px Georgia,serif';g.fillStyle='#ff99ab';g.fillText('C I N E M A',w/2,188)});
// Sculpted stepped bronze & brushed-brass backing housing for marquee sign
box(20.0,5.6,.22,fBronze,0,16.4,FZ+.46);
box(19.6,5.25,.26,fBrass,0,16.4,FZ+.48);
plane(19,4.75,bas(0xffffff,{map:sign,toneMapped:false}),0,16.4,FZ+.62);glow(0xff5a7a,16,0,16.4,FZ+3).material.opacity=.45;
{const bulbGeo=new T.SphereGeometry(.115,8,6);
 for(let i=0;i<28;i++){
   const bx=-9.1+i*(18.2/27);
   [18.85,13.95].forEach(by=>{
     const bm=new T.MeshBasicMaterial({color:0xffe6a0,fog:false});
     const bulb=new T.Mesh(bulbGeo,bm);bulb.position.set(bx,by,FZ+.72);scene.add(bulb);
     marqueeBulbs.push(bm);
   });
 }
 // vertical side chasing bulbs completing the full rectangle perimeter
 for(let j=1;j<7;j++){
   const by=13.95+j*(4.9/7);
   [-9.55,9.55].forEach(bx=>{
     const bm=new T.MeshBasicMaterial({color:0xffe6a0,fog:false});
     const bulb=new T.Mesh(bulbGeo,bm);bulb.position.set(bx,by,FZ+.72);scene.add(bulb);
     marqueeBulbs.push(bm);
   });
 }}
// ornate brass & amber architectural wall sconces flanking the entrance (replacing the 4 generic posters)
{const sconceBrass=new T.MeshStandardMaterial({color:0xd8aa4c,metalness:0.74,roughness:0.26});
 const panelDark=lam(0x1e0e18);
 const amberGlass=bas(0xffd280);
 [[-9.5],[-6.2],[6.2],[9.5]].forEach(([x])=>{
   // Fluted dark crimson-mahogany architectural wall panel with gold border
   box(2.1,4.6,.16,panelDark,x,3.15,FZ+.58);
   box(2.26,.14,.22,sconceBrass,x,5.48,FZ+.62);
   box(2.26,.14,.22,sconceBrass,x,.82,FZ+.62);
   box(.12,4.6,.22,sconceBrass,x-1.08,3.15,FZ+.62);
   box(.12,4.6,.22,sconceBrass,x+1.08,3.15,FZ+.62);
   // Vertical Art-Deco amber glass lantern sconce centered inside
   box(.58,2.5,.2,sconceBrass,x,3.35,FZ+.68);
   box(.36,2.15,.22,amberGlass,x,3.35,FZ+.74);
   // Cross-bar brass ribs across the glass
   [2.65,3.35,4.05].forEach(gy=>box(.44,.07,.24,sconceBrass,x,gy,FZ+.76));
   // Warm lantern halo glow
   glow(0xffcf78,4.6,x,3.35,FZ+1.35).material.opacity=.46;
   // Grounded planter urn base in front of each outer panel
   box(.95,.55,.85,panelDark,x,.28,FZ+1.18);
   box(1.06,.1,.95,sconceBrass,x,.58,FZ+1.18);
   const bush=new T.Mesh(new T.SphereGeometry(.42,10,8),lam(0x194d34));
   bush.scale.set(1.0,1.15,.95);bush.position.set(x,.96,FZ+1.18);scene.add(bush);
 });}
// grand stepped Art-Deco canopy over the entrance
box(11.2,.55,5.6,lam(0x6e0f20),0,5.62,FZ+2.6);
box(11.6,.22,6.0,fBrass,0,5.28,FZ+2.6);
box(11.5,.16,5.85,fBrass,0,5.92,FZ+2.6);
box(10.8,.08,.12,fGlow,0,5.22,FZ+5.55);   // warm front marquee soffit glow strip
for(let i=-5;i<=5;i++)box(.2,.2,.2,bas(0xffe9a8),i,5.16,FZ+5.48);
[-5,5].forEach(x=>{
  box(.42,5.4,.42,pil,x,2.7,FZ+5.2);
  box(.68,.38,.68,fBronze,x,.19,FZ+5.2);
  box(.62,.14,.62,fBrass,x,.44,FZ+5.2);
  box(.62,.22,.62,fBrass,x,5.08,FZ+5.2);
  box(.1,4.4,.1,fBrass,x,2.72,FZ+5.44);
});
warm(0,4.6,FZ+3,1.3,18,0xffd29a);glow(0xffd29a,6,0,5,FZ+3).material.opacity=.5;
// side hedges (with open front walkway gap to the red carpet) and the fence line with the gate
const hedge=lam(0x153a24);
box(1,1.6,7.5,hedge,-12,.8,-10.2);box(1,1.6,7.5,hedge,12,.8,-10.2);
const iron=lam(0x23202a);
for(let x=-11.6;x<=11.6;x+=.55){if(Math.abs(x)<2)continue;box(.09,2.1,.09,iron,x,1.05,0);}
box(10,.12,.12,iron,-6.9,1.9,0);box(10,.12,.12,iron,6.9,1.9,0);box(10,.12,.12,iron,-6.9,.4,0);box(10,.12,.12,iron,6.9,.4,0);
[-2.15,2.15].forEach(x=>{
  box(.62,3.2,.62,pil,x,1.6,0);
  box(.88,.24,.88,fBrass,x,.12,0);
  box(.86,.24,.86,fBrass,x,3.3,0);
  box(.36,.36,.36,bas(0xffe2a8),x,3.62,0);
  glow(0xffd48a,3.4,x,3.62,0).material.opacity=.72;
});
box(4.5,.34,.44,fBrass,0,3.42,0);
box(4.2,.1,.46,fGlow,0,3.25,0);
label('WELCOME',3.6,.7,{fg:'#ffe8b0',px:512,size:54},0,3.96,.05,0);
const gateLeaf=(side)=>{
  const g=new T.Group();g.position.set(side*1.85,0,0);
  box(1.7,.1,.1,iron,-side*.85,1.9,0,g);box(1.7,.1,.1,iron,-side*.85,.4,0,g);
  for(let i=0;i<7;i++)box(.07,1.9,.07,iron,-side*(.12+i*.24),1.15,0,g);
  scene.add(g);return g;
};
const gateL=gateLeaf(-1),gateR=gateLeaf(1);
let gateOpen=0;

// ---------- spacious luxury perimeter compound wall around the entire theatre ----------
{
  const CW_X=38.5,CW_Z0=0,CW_ZB=-108;   // side walls run in line with the washroom portico pillars
  const wallBase=lam(0x281b2f),wallCap=new T.MeshStandardMaterial({color:0xd8aa4c,metalness:0.74,roughness:0.26});
  const picketMat=lam(0x1b1922),globeMat=bas(0xffe2a0);
  const addPillar=(x,z)=>{
    box(1.15,3.35,1.15,wallBase,x,1.675,z);
    box(1.38,.26,1.38,wallCap,x,3.42,z);
    box(.44,.44,.44,globeMat,x,3.78,z);
    glow(0xffd282,4.2,x,3.78,z).material.opacity=.55;
  };
  const wallSpan=(x0,z0,x1,z1)=>{
    const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),mx=(x0+x1)/2,mz=(z0+z1)/2;
    const isX=Math.abs(dx)>=Math.abs(dz);
    if(isX){
      box(len,1.15,.58,wallBase,mx,.575,mz);
      box(len+.1,.14,.72,wallCap,mx,1.22,mz);
      box(len,.09,.09,wallCap,mx,2.38,mz);
      box(len,.08,.08,picketMat,mx,1.46,mz);
      const n=Math.max(2,Math.floor(len/2.1));
      for(let i=1;i<n;i++){const px=x0+(dx*i/n);box(.08,1.18,.08,picketMat,px,1.8,mz)}
    }else{
      box(.58,1.15,len,wallBase,mx,.575,mz);
      box(.72,.14,len+.1,wallCap,mx,1.22,mz);
      box(.09,.09,len,wallCap,mx,2.38,mz);
      box(.08,.08,len,picketMat,mx,1.46,mz);
      const n=Math.max(2,Math.floor(len/2.1));
      for(let i=1;i<n;i++){const pz=z0+(dz*i/n);box(.08,1.18,.08,picketMat,mx,1.8,pz)}
    }
  };
  // Inner front wings extending from inner fence (±12) out to ±36, with open exit gates aligned to Balcony (-20) & Dress Circle (+29) exits
  wallSpan(-CW_X,CW_Z0,-22.2,CW_Z0);
  wallSpan(-17.8,CW_Z0,-12,CW_Z0);
  wallSpan(12,CW_Z0,26.8,CW_Z0);
  wallSpan(31.2,CW_Z0,CW_X,CW_Z0);
  // Outer perimeter compound wraps cleanly from z = -108 all the way out to z = 34
  const CW_ZF=34;
  wallSpan(-CW_X,CW_Z0,-CW_X,CW_ZF);
  wallSpan(CW_X,CW_Z0,CW_X,CW_ZF);
  // Front compound wall along z = 34 enclosing the tiled plaza cleanly up to the red carpet entrance (-2.4 to +2.4)
  wallSpan(-CW_X,CW_ZF,-2.4,CW_ZF);
  wallSpan(2.4,CW_ZF,CW_X,CW_ZF);
  // Illuminated corner, front entrance & gate pillars along z = 0..34
  [-CW_X,-22.2,-17.8,-12,12,26.8,31.2,CW_X].forEach(x=>addPillar(x,CW_Z0));
  [-CW_X,-24,-12,-2.4,2.4,12,24,CW_X].forEach(x=>addPillar(x,CW_ZF));
  addPillar(-CW_X,17);addPillar(CW_X,17);
  // Left & Right side compound walls (all the way back to z = -108)
  wallSpan(-CW_X,CW_Z0,-CW_X,CW_ZB);
  wallSpan(CW_X,CW_Z0,CW_X,CW_ZB);
  // Rear compound wall behind the theatre hall
  wallSpan(-CW_X,CW_ZB,CW_X,CW_ZB);
  // Illuminated rear & side pillars
  [-CW_X,-18,0,18,CW_X].forEach(x=>addPillar(x,CW_ZB));
  for(let z=-18;z>CW_ZB;z-=18){addPillar(-CW_X,z);addPillar(CW_X,z)}
  // Premium patterned charcoal-basalt & antique-gold paver walkthrough floor around ALL 4 sides of the theatre
  const extPaverTex=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#1d1a24';g.fillRect(0,0,w,h);
    const n=4,s=w/n;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const alt=(i+j)%2;
      g.fillStyle=alt?'#24202d':'#1b1822';g.fillRect(i*s+3,j*s+3,s-6,s-6);
      g.strokeStyle='rgba(216,170,76,0.22)';g.lineWidth=2;g.strokeRect(i*s+3,j*s+3,s-6,s-6);
    }
    for(let k=0;k<2200;k++){const v=32+Math.random()*38|0;g.fillStyle=`rgba(${v},${v},${v+8},.16)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  });
  extPaverTex.wrapS=extPaverTex.wrapT=T.RepeatWrapping;
  const paverM=(rx,ry)=>{const t=extPaverTex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new T.MeshStandardMaterial({map:t,roughness:0.78,metalness:0.12})};
  const yL=plane(12.5,108,paverM(2.5,22),-32.25,.025,-54);yL.rotation.x=-Math.PI/2;
  const yR=plane(12.5,108,paverM(2.5,22),32.25,.025,-54);yR.rotation.x=-Math.PI/2;
  // Extend the luxury compound paver floor seamlessly from both outer compound walls (±36) right up to the front red carpet (±2.0)
  const yFL=plane(36.5,14,paverM(7.5,3),-20.25,.026,-7);yFL.rotation.x=-Math.PI/2;
  const yFR=plane(36.5,14,paverM(7.5,3),20.25,.026,-7);yFR.rotation.x=-Math.PI/2;
  const ySL=plane(36.5,34,paverM(7.5,7),-20.25,.024,17);ySL.rotation.x=-Math.PI/2;
  const ySR=plane(36.5,34,paverM(7.5,7),20.25,.024,17);ySR.rotation.x=-Math.PI/2;
  const rearD=Math.max(12,(FZ-BL)-CW_ZB);
  const yB=plane(77,rearD,paverM(15,3),0,.028,CW_ZB+rearD/2);yB.rotation.x=-Math.PI/2;
  // Subtle inlaid brushed-gold walkway border runner strips & warm low pathway bollard lights
  [-30.8,30.8].forEach(bx=>{
    box(.14,.03,106,wallCap,bx,.035,-54);
    for(let bz=-8;bz>-104;bz-=16){
      box(.24,.95,.24,lam(0x1b1822),bx+(bx<0?-3.8:3.8),.475,bz);
      box(.28,.16,.28,bas(0xffe09c),bx+(bx<0?-3.8:3.8),.96,bz);
      box(.3,.06,.3,wallCap,bx+(bx<0?-3.8:3.8),1.06,bz);
      glow(0xffd27a,3.2,bx+(bx<0?-3.8:3.8),1.05,bz).material.opacity=.42;
    }
  });
  box(66,.03,.14,wallCap,0,.035,CW_ZB+rearD/2);
  [-24,-12,0,12,24].forEach(bx=>{
    box(.24,.95,.24,lam(0x1b1822),bx,.475,CW_ZB+1.4);
    box(.28,.16,.28,bas(0xffe09c),bx,.96,CW_ZB+1.4);
    box(.3,.06,.3,wallCap,bx,1.06,CW_ZB+1.4);
    glow(0xffd27a,3.2,bx,1.05,CW_ZB+1.4).material.opacity=.42;
  });
  // Luxury architectural facade on ALL 4 outer walls (gold cornice, beltline, plinth, pilasters & warm vertical wall-wash sconces)
  const extPil=lam(0x3a2b46),extSconce=bas(0xffdfa0),rearZ=FZ-BL-.56;
  const sideBand=(sx,sign)=>{
    box(.38,1.1,BL,wallCap,sx+sign*.22,BH-.3,FZ-BL/2);        // upper crown cornice
    // mid beltline trim (on the right side it stops at the men's washroom doorway, z -54.42..-52.42)
    (sign>0?[[FZ-BL,-54.42],[-52.42,-51.62],[-41.9,FZ]]:[[FZ-BL,FZ]]).forEach(([a,b])=>box(.32,.46,b-a,wallCap,sx+sign*.18,6.2,(a+b)/2));
    if(sign<0)box(.32,1.25,BL,lam(0x1b1622),sx+sign*.16,.625,FZ-BL/2); // dark granite plinth base (right side is built later, open at the Dress Circle door)
    for(let pz=FZ-6;pz>FZ-BL+4;pz-=11.5){
      if(sign>0&&Math.abs(pz-(FZ-BL+10.5))<3.8)continue;     // keep clear of Dress Circle street exit door
      {// pilaster shaft, left open where a men's washroom doorway passes through it
        const lo=.8,hi=BH-.8,part=(p,q)=>box(.32,q-p,1.35,extPil,sx+sign*.28,(p+q)/2,pz);
        // washroom openings: [z from, z to, floor, height]
        const gap=(sign>0?[[-54.42,-52.42,5.55,2.6],[-51.62,-42.02,5.3,3.85]]:[[-67.55,-65.65,14.2,2.6],[-78.4,-68.8,13.95,3.85]])
          .find(([a,b])=>pz+.675>a&&pz-.675<b);
        if(gap){part(lo,gap[2]-.03);part(gap[2]+gap[3],hi)}else part(lo,hi)}
      box(.44,.38,1.65,wallCap,sx+sign*.3,BH-1.15,pz);
      box(.44,.32,1.65,wallCap,sx+sign*.3,1.35,pz);
      box(.12,3.4,.18,extSconce,sx+sign*.46,11.8,pz);
      glow(0xffcf78,5.2,sx+sign*1.2,11.8,pz).material.opacity=.32;
    }
  };
  sideBand(-TW,-1); // left exterior wall
  sideBand(TW,1);   // right exterior wall
  // Rear exterior wall behind the screen
  box(TW*2+1.2,1.1,.42,wallCap,0,BH-.3,rearZ);
  box(TW*2+1.2,.46,.36,wallCap,0,6.2,rearZ);
  box(TW*2+1.2,1.25,.34,lam(0x1b1622),0,.625,rearZ);
  [-22,-13,-4.5,4.5,13,22].forEach(px=>{
    box(1.35,BH-1.6,.34,extPil,px,BH/2,rearZ-.1);
    box(1.65,.38,.46,wallCap,px,BH-1.15,rearZ-.12);
    box(1.65,.32,.46,wallCap,px,1.35,rearZ-.12);
    box(.18,3.4,.12,extSconce,px,11.8,rearZ-.28);
    glow(0xffcf78,5.2,px,11.8,rearZ-1.0).material.opacity=.32;
  });
  // Illuminated architectural brand plaques on left, right & rear upper facades
  const extPlaque={bg:'#14091a',fg:'#ffe29a',border:'#d8aa4c',px:1024,size:66};
  label('KRISHNA CINEMA',12.5,2.2,extPlaque,-TW-.62,BH-4.6,FZ-BL/2,-Math.PI/2);
  label('KRISHNA CINEMA',12.5,2.2,extPlaque,TW+.62,BH-4.6,FZ-BL/2,Math.PI/2);
  label('KRISHNA CINEMA',14.5,2.4,extPlaque,0,BH-4.6,rearZ-.28,Math.PI);
  // ---------- PREMIUM 5-STAR ROOFTOP SKY LOUNGE TERRACE (zero z-fighting, touches ZERO interior/hall/exit walls) ----------
  {
    const RY=ROOF_Y,rBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24});
    const rGlass=new T.MeshStandardMaterial({color:0x8fb8d8,transparent:true,opacity:0.24,roughness:0.12,metalness:0.12,side:T.DoubleSide});
    const rStrip=bas(0xffe0a0),rWood=lam(0x4a2f1e),rDark=lam(0x181a22),rCush=lam(0x282633),rLeaf=lam(0x1a472e);
    // Rich 512x512 basalt-slate & antique-gold terrace tile texture
    const roofTileTex=canvasTex(512,512,(g,w,h)=>{
      g.fillStyle='#1d1f28';g.fillRect(0,0,w,h);
      const n=4,s=w/n;
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        g.fillStyle=(i+j)%2?'#232631':'#1b1d26';g.fillRect(i*s+3,j*s+3,s-6,s-6);
        g.strokeStyle='rgba(220,176,82,0.18)';g.lineWidth=2;g.strokeRect(i*s+3,j*s+3,s-6,s-6);
      }
      for(let k=0;k<1800;k++){const v=36+Math.random()*36|0;g.fillStyle=`rgba(${v},${v},${v+10},.14)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
    });
    roofTileTex.wrapS=roofTileTex.wrapT=T.RepeatWrapping;
    const rtMat=(rx,ry)=>{const t=roofTileTex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new T.MeshStandardMaterial({map:t,roughness:0.72,metalness:0.14})};
    // Solid raised terrace deck slabs (0.14m above roof slab so ZERO z-fighting flicker from any distance/angle)
    const rDeckSlab=(xa,xb,za,zb)=>{
      const w=xb-xa,d=zb-za;
      box(w,.14,d,rtMat(Math.max(1,w/6),Math.max(1,d/6)),(xa+xb)/2,RY+.07,(za+zb)/2);
    };
    rDeckSlab(-25.4,25.4,-92.6,-31.0);
    rDeckSlab(-25.4,25.4,-20.5,-15.0);
    rDeckSlab(-25.4,-18.65,-31.0,-20.5);
    rDeckSlab(-17.05,25.4,-31.0,-20.5);
    // Warm brushed-brass perimeter walkway runner inlay (cleanly proud at RY+0.155)
    box(46.8,.03,.12,rBrass,0,RY+.155,-17.0);
    box(46.8,.03,.12,rBrass,0,RY+.155,-90.6);
    box(.12,.03,73.6,rBrass,-23.4,RY+.155,-53.8);
    box(.12,.03,73.6,rBrass,23.4,RY+.155,-53.8);
    // Perimeter smoked-glass & brushed-brass safety parapet railing (clean non-overlapping corners)
    const railEdge=(x0,z0,x1,z1)=>{
      const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),mx=(x0+x1)/2,mz=(z0+z1)/2,isX=Math.abs(dx)>=Math.abs(dz);
      if(isX){
        box(len-.2,1.02,.06,rGlass,mx,RY+.68,mz);
        box(len+.16,.09,.14,rBrass,mx,RY+1.23,mz);
        box(len-.2,.05,.06,rStrip,mx,RY+.2,mz);
        const n=Math.max(2,Math.round(len/5.2));for(let i=1;i<n;i++)box(.09,1.1,.09,rBrass,x0+dx*i/n,RY+.69,mz);
      }else{
        box(.06,1.02,len-.2,rGlass,mx,RY+.68,mz);
        box(.14,.09,len+.16,rBrass,mx,RY+1.23,mz);
        box(.06,.05,len-.2,rStrip,mx,RY+.2,mz);
        const n=Math.max(2,Math.round(len/5.2));for(let i=1;i<n;i++)box(.09,1.1,.09,rBrass,mx,RY+.69,z0+dz*i/n);
      }
    };
    railEdge(-25.4,-15,-25.4,-92.6);
    railEdge(25.4,-15,25.4,-92.6);
    railEdge(-25.4,-15,25.4,-15);
    railEdge(-25.4,-92.6,25.4,-92.6);
    // Solid brass corner parapet posts
    [[-25.4,-15],[25.4,-15],[-25.4,-92.6],[25.4,-92.6]].forEach(([px,pz])=>{
      box(.24,1.32,.24,rBrass,px,RY+.76,pz);
      box(.3,.12,.3,rDark,px,RY+1.45,pz);
    });
    // Warm architectural corner & side bollard lamps
    [[-24.2,-16.2],[24.2,-16.2],[-24.2,-91.4],[24.2,-91.4],[-24.2,-54],[24.2,-54]].forEach(([bx,bz])=>{
      box(.34,1.12,.34,rDark,bx,RY+.7,bz);box(.4,.22,.4,rStrip,bx,RY+1.36,bz);
      box(.46,.08,.46,rBrass,bx,RY+1.5,bz);glow(0xffd282,4.4,bx,RY+1.4,bz).material.opacity=.4;
    });
    // Central 5-star teak & brushed-brass Sky Lounge pergola overlooking the front skyline
    const lx0=-11,lx1=11,lz0=-32,lz1=-18,lcy=(lz0+lz1)/2;
    box(lx1-lx0,.08,lz1-lz0,rWood,0,RY+.18,lcy);
    box(lx1-lx0+.24,.09,.14,rBrass,0,RY+.2,lz0);box(lx1-lx0+.24,.09,.14,rBrass,0,RY+.2,lz1);
    box(.14,.09,lz1-lz0,rBrass,lx0,RY+.2,lcy);box(.14,.09,lz1-lz0,rBrass,lx1,RY+.2,lcy);
    // 4 brushed-brass pergola columns + overhead slatted canopy beams with warm string bulbs
    [[lx0+.5,lz0+.5],[lx1-.5,lz0+.5],[lx0+.5,lz1-.5],[lx1-.5,lz1-.5]].forEach(([cx,cz])=>{
      box(.24,3.4,.24,rBrass,cx,RY+1.88,cz);box(.38,.12,.38,rDark,cx,RY+.26,cz);
    });
    box(lx1-lx0-.8,.2,.24,rBrass,0,RY+3.62,lz0+.5);box(lx1-lx0-.8,.2,.24,rBrass,0,RY+3.62,lz1-.5);
    for(let bx=lx0+1.4;bx<=lx1-1.4;bx+=2.4){
      box(.12,.14,lz1-lz0-.6,rWood,bx,RY+3.72,lcy);
      for(let bz=lz0+2.2;bz<=lz1-2.2;bz+=3.2){
        const bulb=new T.Mesh(new T.SphereGeometry(.09,8,6),rStrip);
        bulb.position.set(bx,RY+3.48,bz);scene.add(bulb);
      }
    }
    glow(0xffcf7a,9,0,RY+3.2,lcy).material.opacity=.26;
    // 4 plush lounge sofas + 2 low marble-and-gold coffee tables under the pergola
    [[-6.2,-25],[6.2,-25]].forEach(([sx,sz])=>{
      // Low marble-top coffee table
      box(2.4,.08,1.2,lam(0xe6dfd2),sx,RY+.62,sz);
      box(2.5,.04,1.3,rBrass,sx,RY+.58,sz);
      [-.9,.9].forEach(dx=>box(.1,.38,.9,rBrass,sx+dx,RY+.39,sz));
      // Matching cushioned sofa pair facing the table
      [-2.1,2.1].forEach(dz=>{
        box(3.2,.18,.95,rBrass,sx,RY+.3,sz+dz);
        box(3.1,.28,.9,rCush,sx,RY+.52,sz+dz);
        box(3.1,.52,.18,rCush,sx,RY+.86,sz+dz+(dz<0?-.36:.36));
      });
    });
    // Sculpted emerald planter boxes framing the lounge corners
    [[lx0+.6,lz1+.9],[lx1-.6,lz1+.9],[lx0+.6,lz0-.9],[lx1-.6,lz0-.9]].forEach(([px,pz])=>{
      box(1.1,.7,1.1,rDark,px,RY+.49,pz);box(1.18,.08,1.18,rBrass,px,RY+.86,pz);
      const bush=new T.Mesh(new T.SphereGeometry(.55,10,8),rLeaf);bush.scale.set(1.0,.9,1.0);bush.position.set(px,RY+1.26,pz);scene.add(bush);
    });
    // 2 rooftop HVAC chiller units cleanly built in rear-right corner (proud louvers, zero z-fighting)
    [15.8,20.6].forEach(cx=>{
      box(3.4,2.2,4.8,lam(0x282c34),cx,RY+1.24,-84);
      box(3.52,.14,4.92,rBrass,cx,RY+2.41,-84);
      // Clean proud top fan cowlings
      [-1.1,1.1].forEach(dz=>{
        const fan=new T.Mesh(new T.CylinderGeometry(.82,.88,.22,16),rDark);
        fan.position.set(cx,RY+2.58,-84+dz);scene.add(fan);
      });
      // Proud side louver slats on west/east faces (clear by +0.04m)
      for(let ly=0;ly<4;ly++){
        box(.06,.12,4.2,rDark,cx-1.74,RY+.72+ly*.38,-84);
        box(.06,.12,4.2,rDark,cx+1.74,RY+.72+ly*.38,-84);
      }
    });
    // Finished premium rooftop stairwell enclosure (seals hollow ceiling/attic view completely from PRH up to ROOF_Y)
    const shWall=lam(0x23131c,{side:T.DoubleSide}),shCeil=lam(0x160f19,{side:T.DoubleSide});
    // Solid left & right enclosed stairwell shaft walls (x=-18.68 and x=-17.02, from PRH=24.5 up to ROOF_Y+0.15)
    box(.1,RY-PRH+.15,13.6,shWall,-18.68,(PRH+RY)/2+.07,-24.3);
    box(.1,RY-PRH+.15,13.6,shWall,-17.02,(PRH+RY)/2+.07,-24.3);
    // Finished coffered ceiling soffit over stair entrance mouth (z=-20.5..-17.4) with warm recessed brass LED bar
    box(1.72,.12,3.1,shCeil,-17.85,RY-.08,-18.95);
    box(1.2,.04,.18,rStrip,-17.85,RY-.15,-18.95);
    // Clear illuminated directional signage facing the Projector Room corridor & landing so visitors spot the Rooftop Terrace stairs
    const prRoofSign={bg:'#14091a',fg:'#ffe29a',border:'#d8aa4c',px:1024,size:48};
    // Facing +X (east) straight toward the Projector Room corridor
    box(.1,.68,2.92,rBrass,-16.95,PRH+2.15,-19.0);
    label('ROOFTOP TERRACE \u2191',2.76,.56,prRoofSign,-16.88,PRH+2.15,-19.0,Math.PI/2);
    glow(0xffd282,3.2,-16.5,PRH+2.15,-19.0).material.opacity=.35;
    // Premium luxury finishes on the rooftop-terrace-sign wall, opposite corridor wall & side walls
    {const cDado=lam(0x1f0c16),cWall=lam(0x281520,{side:T.DoubleSide});
     // Lower dado wainscot & brushed-brass chair-rail molding (east wall stops cleanly at z=-29.4 to leave Projector Room doorway 100% open!)
     box(.08,1.08,13.2,cDado,-16.95,PRH+.54,-24.3);box(.11,.07,13.2,rBrass,-16.94,PRH+1.1,-24.3);
     box(.08,1.08,11.8,cDado,-12.24,PRH+.54,-23.5);box(.11,.07,11.8,rBrass,-12.25,PRH+1.1,-23.5);
     // Vertical brushed-brass panel pilasters & warm recessed vertical wall-wash light bars (clear of doorway & ROOFTOP TERRACE board)
     for(let wz=-29.6;wz<=-18.2;wz+=2.85){
       if(wz<-20.8){box(.08,3.6,.12,rBrass,-16.94,PRH+1.9,wz);if(wz+1.42<-20.6)box(.05,1.25,.08,rStrip,-16.9,PRH+2.15,wz+1.42)}
       if(wz>-29.2)box(.08,3.6,.12,rBrass,-12.25,PRH+1.9,wz);
     }
     // 3 framed gold cinema art plaques mounted on the opposite east wall (cleanly clear of z=-29.4 doorway)
     const artOpt={bg:'#140a14',fg:'#ffe29a',border:'#d8aa4c',px:512,size:40};
     [['35MM\nARCHIVE',-20.4],['4K LASER\nSUITE',-24.0],['SURROUND\nATMOS',-27.6]].forEach(([txt,az])=>{
       box(.1,1.08,1.58,rBrass,-12.28,PRH+2.12,az);
       box(.08,.96,1.44,cWall,-12.3,PRH+2.12,az);
       label(txt.replace('\n',' · '),1.36,.86,artOpt,-12.35,PRH+2.12,az,-Math.PI/2);
       // Sleek horizontal gallery light bar cleanly mounted ABOVE each plaque (never behind it)
       box(.12,.06,1.32,rBrass,-12.34,PRH+2.84,az);
       box(.07,.05,1.18,rStrip,-12.36,PRH+2.81,az);
     });
     // Full-height sealed north end-wall panel attached flush to floor, balustrade post, east wall & ceiling
     box(3.26,3.9,.12,cWall,-13.78,PRH+1.95,-32.62);
     box(3.26,1.08,.08,cDado,-13.78,PRH+.54,-32.55);box(3.26,.07,.11,rBrass,-13.78,PRH+1.1,-32.54);
     box(3.26,.14,.14,rBrass,-13.78,PRH+3.65,-32.55);
     // Brushed-brass crown trim along upper corridor walls (east stops cleanly at z=-29.4 doorway)
     box(.12,.14,13.4,rBrass,-16.94,PRH+3.65,-24.3);
     box(.12,.14,11.8,rBrass,-12.25,PRH+3.65,-23.5);
    }
    // Vertical brushed-brass architectural wall ribs & warm glowing accents inside stairwell shaft
    for(let rz=-19.0;rz>=-29.6;rz-=2.6){
      const ribBot=PRH+(RY-PRH)*((-17.6-rz)/13.4);
      const ribTop=RY+.05;
      if(ribTop>ribBot+.4){
        const hRib=ribTop-ribBot;
        box(.06,hRib,.1,rBrass,-18.6,ribBot+hRib/2,rz);
        box(.06,hRib,.1,rBrass,-17.1,ribBot+hRib/2,rz);
        box(.05,.45,.07,rStrip,-18.58,Math.min(ribTop-.4,ribBot+1.5),rz);
        box(.05,.45,.07,rStrip,-17.12,Math.min(ribTop-.4,ribBot+1.5),rz);
      }
    }
    // Clean hatch safety guardrails on left, right & south (front) sides of stair opening
    box(.08,1.04,10.5,rGlass,-18.65,RY+.66,-25.75);box(.12,.09,10.6,rBrass,-18.65,RY+1.21,-25.75);
    box(.08,1.04,10.5,rGlass,-17.05,RY+.66,-25.75);box(.12,.09,10.6,rBrass,-17.05,RY+1.21,-25.75);
    box(1.6,1.04,.08,rGlass,-17.85,RY+.66,-20.5);box(1.74,.09,.12,rBrass,-17.85,RY+1.21,-20.5);
    // (Removed brass portal canopy, 4 pillars & ROOFTOP TERRACE signboard per user request)
  }
  // Walkable collision bounds around the compound walls (open at both exit gates & front red carpet gate)
  add(stop,-CW_X-.6,-CW_X+.6,CW_ZB-.6,CW_ZF+.6);
  add(stop,CW_X-.6,CW_X+.6,CW_ZB-.6,CW_ZF+.6,-1e9,4);
  add(stop,-CW_X-.6,CW_X+.6,CW_ZB-.6,CW_ZB+.6);
  add(stop,-CW_X-.6,-2.4,CW_ZF-.5,CW_ZF+.5);
  add(stop,2.4,CW_X+.6,CW_ZF-.5,CW_ZF+.5);
  add(stop,-CW_X-.6,-22.2,CW_Z0-.5,CW_Z0+.5);
  add(stop,-17.8,-11.4,CW_Z0-.5,CW_Z0+.5);
  add(stop,11.4,26.8,CW_Z0-.5,CW_Z0+.5);
  add(stop,31.2,CW_X+.6,CW_Z0-.5,CW_Z0+.5);
  // Corner caps on the building front wall only (leaves wide open walkway left & right around the theatre!)
  add(stop,25.5,26.5,-14.4,-13.6,-1e9,2);
  add(stop,-26.5,-25.5,-14.4,-13.6,-1e9,2);
}

// ---------- Option 1 & 4: VIP Velvet-Rope Stanchions + Raised Garden Planter Islands on both sides of the red carpet ----------
{
  const stGold=new T.MeshStandardMaterial({color:0xe0b45a,metalness:0.82,roughness:0.22});
  const stVelvet=lam(0x7a0f22);
  // 1) Brushed-gold stanchions & deep crimson velvet ropes lining both sides of the red carpet (z = 2..30)
  [-2.35,2.35].forEach(sx=>{
    for(let sz=2;sz<=30;sz+=4){
      const base=new T.Mesh(new T.CylinderGeometry(.22,.26,.06,16),stGold);base.position.set(sx,.05,sz);scene.add(base);
      const post=new T.Mesh(new T.CylinderGeometry(.045,.045,.92,12),stGold);post.position.set(sx,.52,sz);scene.add(post);
      const orb=new T.Mesh(new T.SphereGeometry(.085,12,10),stGold);orb.position.set(sx,1.02,sz);scene.add(orb);
      if(sz<30){
        const rope=new T.Mesh(new T.CylinderGeometry(.032,.032,3.92,8),stVelvet);
        rope.rotation.x=Math.PI/2;rope.position.set(sx,.82,sz+2);scene.add(rope);
      }
    }
    add(stop,sx-.22,sx+.22,2,30,-1e9,2);
  });
  // 4) Symmetrical raised dark-granite & brushed-gold garden planter islands with clipped emerald hedges & topiaries
  const plStone=lam(0x1f1b26),plSoil=lam(0x2a1f16),plHedge=lam(0x143b24),plHedgeLt=lam(0x1d5232),plStem=lam(0x3a261b),plGlow=bas(0xffdfa0);
  [[-21.5,9.5],[21.5,9.5],[-21.5,24.5],[21.5,24.5]].forEach(([px,pz])=>{
    const pw=10.2,pd=4.2;
    box(pw,.58,pd,plStone,px,.29,pz);
    box(pw+.28,.1,pd+.28,stGold,px,.62,pz);
    box(pw-.4,.06,pd-.4,plSoil,px,.57,pz);
    // Clipped emerald inner border hedge
    box(pw-1.2,.68,pd-1.3,plHedge,px,.92,pz);
    box(pw-1.9,.26,pd-2.0,plHedgeLt,px,1.32,pz);
    // 3 sculpted ornamental topiary shrubs with subtle stems
    [-3.2,0,3.2].forEach(dx=>{
      box(.2,.45,.2,plStem,px+dx,.85,pz);
      const t1=new T.Mesh(new T.ConeGeometry(.92,1.6,10),plHedge);t1.position.set(px+dx,1.95,pz);scene.add(t1);
      const t2=new T.Mesh(new T.ConeGeometry(.66,1.3,10),plHedgeLt);t2.position.set(px+dx,2.8,pz);scene.add(t2);
    });
    // Subtle warm amber ground uplights on front corners of each planter
    [-4.2,4.2].forEach(dx=>{
      box(.24,.12,.24,plGlow,px+dx,.68,pz-pd/2+.16);
      glow(0xffd27a,3.2,px+dx,.8,pz-pd/2+.16).material.opacity=.34;
    });
    add(stop,px-pw/2-.18,px+pw/2+.18,pz-pd/2-.18,pz+pd/2+.18,-1e9,2);
  });
}

// ---------- the ground you can walk on outside ----------
add(walk,-37.6,37.6,-13.0,33.2,-1e9,2);   // entire open front tiled plaza inside outer compound
add(walk,-11.4,11.4,-13.3,34);
add(stop,-11.6,-1.8,-.4,.4);add(stop,1.8,11.6,-.4,.4);
const gateStop=add(stop,-1.8,1.8,-.4,.4);
add(walk,-2.3,2.3,-15,-13);       // the entrance door in the front wall

// ---------- the lobby ----------
const LZ0=-14.5,LZ1=-34,LH=6.6;
// 5-star luxury smoked marble & antique-gold inlay floor matching the dark fluted gallery walls
const lobbyFloor=canvasTex(512,512,(g,w,h)=>{
  const n=2,s=w/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const alt=(x+y)%2;
    const gr=g.createLinearGradient(x*s,y*s,(x+1)*s,(y+1)*s);
    if(alt){gr.addColorStop(0,'#231b22');gr.addColorStop(.5,'#19131a');gr.addColorStop(1,'#120e14')}
    else{gr.addColorStop(0,'#2e2426');gr.addColorStop(.5,'#231b1f');gr.addColorStop(1,'#1a1418')}
    g.fillStyle=gr;g.fillRect(x*s,y*s,s,s);
    // Subtle diagonal marble veining
    g.strokeStyle=alt?'rgba(230,184,106,0.06)':'rgba(245,232,210,0.07)';g.lineWidth=2;
    g.beginPath();g.moveTo(x*s+24,y*s+s-18);g.quadraticCurveTo(x*s+s*.52,y*s+s*.45,x*s+s-20,y*s+30);g.stroke();
    // Crisp dark bevel grout + delicate inner gold inlay border
    g.strokeStyle='rgba(0,0,0,0.55)';g.lineWidth=5;g.strokeRect(x*s,y*s,s,s);
    g.strokeStyle='rgba(220,176,82,0.22)';g.lineWidth=2;g.strokeRect(x*s+10,y*s+10,s-20,s-20);
  }
  // Center antique-gold diamond medallion inlay where 4 tiles meet
  g.fillStyle='rgba(220,176,82,0.48)';
  g.beginPath();g.moveTo(w/2,h/2-18);g.lineTo(w/2+18,h/2);g.lineTo(w/2,h/2+18);g.lineTo(w/2-18,h/2);g.closePath();g.fill();
});
lobbyFloor.wrapS=lobbyFloor.wrapT=T.RepeatWrapping;lobbyFloor.repeat.set(6,5);
const lf=plane(24,19.5,lam(0xffffff,{map:lobbyFloor}),0,.03,(LZ0+LZ1)/2);lf.rotation.x=-Math.PI/2;
// Grand royal palace coffered ceiling with brushed-brass beams, gold cove lights & centerpiece chandelier
const lcMid=(LZ0+LZ1)/2;
const ceilTex=canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#190d16';g.fillRect(0,0,w,h);
  const cols=4,rows=3,cw=w/cols,ch=h/rows;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=c*cw,y=r*ch;
    g.fillStyle='#24111e';g.fillRect(x+14,y+14,cw-28,ch-28);
    g.strokeStyle='rgba(230,184,106,.45)';g.lineWidth=4;g.strokeRect(x+14,y+14,cw-28,ch-28);
    g.strokeStyle='rgba(246,216,142,.22)';g.lineWidth=2;g.strokeRect(x+24,y+24,cw-48,ch-48);
  }
});
const lc=plane(24,19.5,lam(0xffffff,{map:ceilTex}),0,LH,lcMid);lc.rotation.x=Math.PI/2;
{const cBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24});
 const cGlow=bas(0xffde98);
 // Recessed coffered brass cross-beams
 [-6,0,6].forEach(bx=>box(.22,.16,19.2,cBrass,bx,LH-.08,lcMid));
 [-19.5,-24.25,-29.0].forEach(bz=>box(23.6,.16,.22,cBrass,0,LH-.08,bz));
 // Warm perimeter gold cove light strips
 box(23.2,.06,.1,cGlow,0,LH-.18,LZ0-.35);box(23.2,.06,.1,cGlow,0,LH-.18,LZ1+.35);
 box(.1,.06,18.8,cGlow,-11.55,LH-.18,lcMid);box(.1,.06,18.8,cGlow,11.55,LH-.18,lcMid);
 // Centerpiece tiered Art-Deco brass & amber chandelier cleanly suspended over the lobby carpet (clear of Box Office sign)
 const chX=0,chZ=-19.5,chY=LH-.18;
 const can=new T.Mesh(new T.CylinderGeometry(.38,.46,.14,20),cBrass);can.position.set(chX,LH-.07,chZ);scene.add(can);
 box(.1,.92,.1,cBrass,chX,chY-.42,chZ);
 const r1Y=chY-.55,r2Y=chY-.88;
 const r1=new T.Mesh(new T.TorusGeometry(1.75,.075,10,28),cBrass);r1.rotation.x=Math.PI/2;r1.position.set(chX,r1Y,chZ);scene.add(r1);
 const r2=new T.Mesh(new T.TorusGeometry(1.05,.065,10,24),cBrass);r2.rotation.x=Math.PI/2;r2.position.set(chX,r2Y,chZ);scene.add(r2);
 // 4 suspension rods from ceiling canopy to outer ring + 4 radial spokes connecting both rings to central hub
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2+Math.PI/4;
   const sx=Math.cos(a),sz=Math.sin(a);
   const p0=new T.Vector3(chX+sx*.28,LH-.1,chZ+sz*.28),p1=new T.Vector3(chX+sx*1.75,r1Y,chZ+sz*1.75);
   const dv=p1.clone().sub(p0),len=dv.length();
   const rod=new T.Mesh(new T.CylinderGeometry(.022,.022,len,8),cBrass);
   rod.position.copy(p0).add(p1).multiplyScalar(.5);
   rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dv.normalize());
   scene.add(rod);
   const sp1=new T.Mesh(new T.BoxGeometry(1.75,.045,.045),cBrass);
   sp1.position.set(chX+sx*.875,r1Y,chZ+sz*.875);sp1.rotation.y=-a;scene.add(sp1);
   const sp2=new T.Mesh(new T.BoxGeometry(1.05,.045,.045),cBrass);
   sp2.position.set(chX+sx*.525,r2Y,chZ+sz*.525);sp2.rotation.y=-a;scene.add(sp2);
 }
 const hub=new T.Mesh(new T.SphereGeometry(.14,12,10),cBrass);hub.position.set(chX,r2Y,chZ);scene.add(hub);
 const orbGeo=new T.SphereGeometry(.11,10,8);
 const botOrb=new T.Mesh(orbGeo,cGlow);botOrb.position.set(chX,r2Y-.16,chZ);scene.add(botOrb);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;const o=new T.Mesh(orbGeo,cGlow);o.position.set(chX+Math.cos(a)*1.75,r1Y-.07,chZ+Math.sin(a)*1.75);scene.add(o)}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;const o=new T.Mesh(orbGeo,cGlow);o.position.set(chX+Math.cos(a)*1.05,r2Y-.08,chZ+Math.sin(a)*1.05);scene.add(o)}
 glow(0xffd480,6.5,chX,chY-.8,chZ).material.opacity=.5;
 // 8 recessed brass downlights centered cleanly inside the coffer bays (zero overlap with brass beams or chandelier)
 [[-9.0,-21.88],[9.0,-21.88],[-9.0,-26.62],[9.0,-26.62],[-3.0,-17.0],[3.0,-17.0],[-3.0,-31.5],[3.0,-31.5]].forEach(([dx,dz])=>{
   const rim=new T.Mesh(new T.TorusGeometry(.32,.05,8,18),cBrass);rim.rotation.x=Math.PI/2;rim.position.set(dx,LH-.06,dz);scene.add(rim);
   const bulb=new T.Mesh(new T.CircleGeometry(.26,16),cGlow);bulb.rotation.x=Math.PI/2;bulb.position.set(dx,LH-.07,dz);scene.add(bulb);
   glow(0xffd480,3.2,dx,LH-.25,dz).material.opacity=.28;
 });}
// Museum-grade dark obsidian-espresso fluted gallery wallpaper so all 56 gold-framed portraits pop crisply
const paper=canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#141016';g.fillRect(0,0,w,h);
  // Subtle vertical fluted velvet-wood slats with soft lighting depth
  for(let x=0;x<w;x+=32){
    const gr=g.createLinearGradient(x,0,x+28,0);
    gr.addColorStop(0,'#0c090e');gr.addColorStop(.5,'#1f1720');gr.addColorStop(1,'#0c090e');
    g.fillStyle=gr;g.fillRect(x,0,28,h);
  }
  // Delicate muted antique-gold Art-Deco hairline accents
  g.strokeStyle='rgba(220,176,82,0.14)';g.lineWidth=1.5;
  for(let y=0;y<h;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  for(let x=0;x<w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
});
paper.wrapS=paper.wrapT=T.RepeatWrapping;
const paperM=(w,h)=>{const m=lam(0xffffff,{map:paper.clone(),side:T.DoubleSide});m.map.needsUpdate=true;m.map.repeat.set(w/4,h/4);return m};
const DZ=LZ1;
// 4th wall (front inside wall facing into the lobby): match the dark obsidian-espresso fluted gallery wallpaper
plane(9.7,LH,paperM(9.7,LH),-7.15,LH/2,FZ-.52,Math.PI);
plane(9.7,LH,paperM(9.7,LH),7.15,LH/2,FZ-.52,Math.PI);
plane(4.6,LH-4.4,paperM(4.6,LH-4.4),0,4.4+(LH-4.4)/2,FZ-.52,Math.PI);
// Premium Art-Deco grand entrance portal framing the inside of the front doorway (facing into the lobby)
{
  const eBrass=new T.MeshStandardMaterial({color:0xdfb354,metalness:0.8,roughness:0.22});
  const eWood=lam(0x240d16);
  const eAmber=bas(0xffe6a6);
  const dW=4.6,dH=4.4,zIn=FZ-.52;
  // Clean deep mahogany & brass inner reveals inset clear of raw opening faces (zero Z-fighting / flickering)
  [-1,1].forEach(sd=>{
    box(.08,dH-.02,.96,eWood,sd*(dW/2-.06),dH/2-.01,FZ-.02);
    box(.05,dH-.02,.08,eBrass,sd*(dW/2-.08),dH/2-.01,zIn-.03);
  });
  box(dW-.04,.08,.96,eWood,0,dH-.05,FZ-.02);
  // Warm recessed amber LED strip tucked cleanly below the doorway soffit
  box(dW-.3,.035,.07,eAmber,0,dH-.11,zIn+.05);
  glow(0xffd282,4.2,0,dH-.28,zIn-.38).material.opacity=.32;
  // Stepped brushed-brass flanking portal pilasters with plinth bases & capitals (cleanly offset off wall plane)
  [-1,1].forEach(sd=>{
    const px=sd*(dW/2+.22);
    box(.34,dH,.14,eWood,px,dH/2,zIn-.10);
    box(.24,dH,.20,eBrass,px,dH/2,zIn-.13);
    box(.44,.34,.26,eBrass,px,.17,zIn-.15);
    box(.46,.22,.28,eBrass,px,dH-.11,zIn-.15);
    // Flanking tall fluted side pilaster framing the sconces
    const sx=sd*(dW/2+.86);
    box(.14,LH,.10,eBrass,sx,LH/2,zIn-.08);
    box(.24,.20,.16,eBrass,sx,.10,zIn-.10);
    box(.24,.18,.16,eBrass,sx,LH-.09,zIn-.10);
    // Warm frosted-amber Art-Deco wall sconce between doorway & outer pilaster
    const lx=sd*(dW/2+.56),ly=2.75;
    box(.24,.68,.06,eBrass,lx,ly,zIn-.07);
    box(.14,.48,.10,eAmber,lx,ly+.02,zIn-.12);
    box(.22,.06,.13,eBrass,lx,ly+.28,zIn-.12);
    box(.22,.06,.13,eBrass,lx,ly-.24,zIn-.12);
    glow(0xffd282,2.2,lx,ly,zIn-.28).material.opacity=.36;
  });
  // Grand stepped brushed-brass lintel & crown cornice over the doorway
  box(dW+1.0,.24,.22,eBrass,0,dH+.12,zIn-.12);
  box(dW+1.2,.12,.28,eWood,0,dH+.30,zIn-.15);
  box(dW+1.3,.09,.30,eBrass,0,dH+.41,zIn-.16);
  // Crisp illuminated exit header plaque centered above the lintel (facing into lobby)
  label('THANK YOU FOR VISITING',3.6,.56,{bg:'#140812',fg:'#ffe8a8',border:'#e0b45a',px:1024,size:52},0,dH+.92,zIn-.12,Math.PI);
  // Delicate brass Art-Deco side wings beside the plaque
  [-1,1].forEach(sd=>{
    box(.58,.08,.07,eBrass,sd*2.18,dH+1.06,zIn-.10);
    box(.42,.08,.07,eBrass,sd*2.1,dH+.92,zIn-.10);
    box(.26,.08,.07,eBrass,sd*2.02,dH+.78,zIn-.10);
  });
  // Flush brass threshold strip raised cleanly above the carpet (zero Z-fighting)
  box(dW-.08,.018,.14,eBrass,0,.054,zIn-.10);
}
// the back wall has an opening 4.8 wide and 4.6 tall for the hall door
{const m=lam(0x4a1420);
 box(9.6,LH,.6,m,-7.2,LH/2,DZ-.2);box(9.6,LH,.6,m,7.2,LH/2,DZ-.2);box(4.8,LH-4.6,.6,m,0,4.6+(LH-4.6)/2,DZ-.2);
 {const top=(window.HALL_HH||13)+(window.HALL_RISE||0),hw=window.HALL_HW||12;const wm=lam(0x040812,{side:T.DoubleSide}),y0=PRH+.75,y1=PRH+2.45;   // the wall, with an opening for the projector window
 [[-hw,hw,LH,y0],[-hw,hw,y1,top],[-hw,-3.5,y0,y1],[3.5,hw,y0,y1]].forEach(([a,b,c,d])=>plane(b-a,d-c,wm,(a+b)/2,(c+d)/2,DZ-.5));
 [PRH+.75,PRH+2.45].forEach(y=>box(7,.06,.5,wm,0,y,DZ-.25));[-3.5,3.5].forEach(x=>box(.06,1.7,.5,wm,x,PRH+1.6,DZ-.25));   // line the sides of the opening
  // the hall is wider than the lobby: the door wall carries on to the hall's side walls
  [-1,1].forEach(sd=>{box(hw-12,top,.6,m,sd*(hw+12)/2,top/2,DZ-.2)})}
 [-1,1].forEach(sd=>{const p=plane(9.6,LH,paperM(9.6,LH),sd*7.2,LH/2,DZ+.11,0)})}
// the right wall has a doorway (to the stairs up to the balcony): LDZ is its centre, LDW wide, LDH tall
const LDZ=-27.5,LDW=3,LDH=3.6,dA=LDZ+LDW/2,dB=LDZ-LDW/2;   // dA: the near edge of the door (towards the street), dB: the far edge
// the left wall has a doorway (to the Projector Room stairs): PDZ=-31.6, PDW=2.4, PDH=3.5
const pA=-31.6+1.2,pB=-31.6-1.2,pH=3.5;
{const pwL=(za,zb,y0,y1)=>plane(za-zb,y1-y0,paperM(za-zb,y1-y0),-11.9,(y0+y1)/2,(za+zb)/2,Math.PI/2);
 pwL(LZ0,pA,0,LH);pwL(pB,LZ1,0,LH);pwL(pA,pB,pH,LH)}
{const pw=(za,zb,y0,y1)=>plane(za-zb,y1-y0,paperM(za-zb,y1-y0),11.9,(y0+y1)/2,(za+zb)/2,-Math.PI/2);
 pw(LZ0,dA,0,LH);pw(dB,LZ1,0,LH);pw(dA,dB,LDH,LH)}
box(.2,.5,LZ0-pA,trimC,-11.85,.25,(LZ0+pA)/2);box(.2,.5,pB-LZ1,trimC,-11.85,.25,(pB+LZ1)/2);
box(.2,.5,LZ0-dA,trimC,11.85,.25,(LZ0+dA)/2);box(.2,.5,dB-LZ1,trimC,11.85,.25,(dB+LZ1)/2);
box(.2,.3,19.5,trimC,-11.85,LH-.3,(LZ0+LZ1)/2);box(.2,.3,19.5,trimC,11.85,LH-.3,(LZ0+LZ1)/2);
// Matching bottom yellow baseboard on Front-Right Inside Wall + continuous top gold crown bar spanning across the entire front wall (over doorway & popcorn stand)
box(9.6,.5,.2,trimC,7.1,.25,FZ-.56);
box(23.8,.3,.2,trimC,0,LH-.3,FZ-.56);
// the doorway: crisp centered Balcony Stairs sign (frame built below with premium brass molding)
label('BALCONY STAIRS \u2191',4.2,.72,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:58},11.72,LDH+.95,LDZ,-Math.PI/2);
glow(0xffd29a,4.4,11.2,LDH+.35,LDZ).material.opacity=.48;
// (Old mismatched square ceiling light boxes removed — lights now sit cleanly centered inside each coffered ceiling bay)
warm(0,5.2,-21,1.2,32);warm(0,5.2,-29,1.1,32);
// posters replaced by the curated Kannada cinema portrait galleries on left & right walls below
// gold baseboard trim & warm gallery lights over the 3 portrait walls
box(.14,.22,19.4,trimC,-11.9,.14,(LZ0+LZ1)/2);
box(.14,.22,19.4,trimC,11.9,.14,(LZ0+LZ1)/2);
[-7.2,7.2].forEach(gx=>{box(6.4,.08,.18,trimC,gx,6.05,DZ+.24);glow(0xffdca0,4.5,gx,5.85,DZ+.55).material.opacity=.32});
[-18.8,-25.2].forEach(gz=>{box(.18,.08,5.8,trimC,-11.82,5.68,gz);glow(0xffdca0,3.8,-11.5,5.48,gz).material.opacity=.28});
[-17.6,-21.8,-31.2].forEach((gz,idx)=>{const w=idx===2?1.6:3.6;box(.18,.08,w,trimC,11.82,5.68,gz);glow(0xffdca0,idx===2?2.4:3.6,11.5,5.48,gz).material.opacity=.26});
// popcorn stand (front-left purple wall inside the lobby, where there are no portraits)
const popGlows=[];
{const st=canvasTex(128,64,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff':'#d0202f';g.fillRect(i*16,0,16,h)}});
 box(3.2,1.1,1.4,lam(0xffffff,{map:st}),-7.2,.55,-15.9);box(3.4,.1,1.6,lam(0xc9a24a),-7.2,1.15,-15.9);box(.7,.9,.7,lam(0xffe9a0),-7.4,1.65,-15.9);
 popGlows.push(glow(0xffcf78,2.2,-7.4,1.8,-15.9));
 label('FREE POPCORN',3,.6,{bg:'#14091a',border:'#ffcf6a',px:384,size:42},-7.2,2.9,-14.35,Math.PI);
 // Luxury Art-Deco cinema concession backdrop wall behind the popcorn vendor
 {const cbBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24});
  const cbPanel=lam(0x1e0b13);
  const wz=-14.54;
  // Dark mahogany back panel framed with brushed brass molding
  box(6.2,4.4,.12,cbPanel,-7.2,2.65,wz);
  box(6.4,.16,.18,cbBrass,-7.2,4.9,wz-.02);
  box(6.4,.16,.18,cbBrass,-7.2,.42,wz-.02);
  box(.16,4.55,.18,cbBrass,-10.32,2.65,wz-.02);
  box(.16,4.55,.18,cbBrass,-4.08,2.65,wz-.02);
  // Illuminated Cinema Concession Menu Board (facing -Z into lobby)
  const menuTex=canvasTex(768,384,(g,w,h)=>{
    g.fillStyle='#14080f';g.fillRect(0,0,w,h);
    g.strokeStyle='#e6b86a';g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);
    g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=2;g.strokeRect(22,22,w-44,h-44);
    g.textAlign='center';g.fillStyle='#f6da95';g.font='700 44px Georgia,serif';g.fillText('SNACK & POPCORN BAR',w/2,72);
    g.fillStyle='rgba(230,184,106,.55)';g.fillRect(110,96,w-220,2);
    const items=[['Fresh Butter Popcorn','FREE'],['Caramel Popcorn','FREE'],['Classic Nachos','\u20B9140'],['Cold Coffee','\u20B990'],['Chilled Cola','\u20B970'],['Combo Special','\u20B9199']];
    g.font='600 24px Georgia,serif';
    items.forEach(([nm,pr],i)=>{
      const y=144+i*38;
      g.textAlign='left';g.fillStyle='#f5eee2';g.fillText(nm,70,y);
      g.textAlign='right';g.fillStyle='#f6da95';g.fillText(pr,w-70,y);
    });
  });
  window.__menuTex=menuTex;
  plane(4.3,2.15,bas(0xffffff,{map:menuTex,toneMapped:false}),-7.2,3.45,wz-.1,Math.PI);
  // Flanking vertical brass & amber glass wall sconces on both sides
  [-9.8,-4.6].forEach(sx=>{
    box(.36,1.6,.12,cbBrass,sx,3.45,wz-.08);
    box(.2,1.35,.14,bas(0xffd280),sx,3.45,wz-.12);
    glow(0xffcf78,3.2,sx,3.45,wz-.6).material.opacity=.34;
  });
  // Display shelf & miniature popcorn tubs behind vendor
  box(4.8,.12,.36,cbBrass,-7.2,1.95,wz-.18);
  const tubMat=lam(0xc91e2f),topMat=lam(0xffe9a0);
  [-9.0,-8.1,-6.3,-5.4].forEach(tx=>{box(.28,.38,.28,tubMat,tx,2.2,wz-.18);box(.3,.1,.3,topMat,tx,2.42,wz-.18)});
 }
 add(stop,-9.1,-5.3,-16.8,-14.0)}
// popcorn stall on the Balcony stair landing, against the poster wall
{const x=20.6,red=lam(0xb3162a),cream=lam(0xfff1d6),gold=lam(0xc9a24a),corn=lam(0xffe08a),glass=bas(0xfff6d8,{transparent:true,opacity:.25});
  box(3.2,1,.55,red,x,.5,-25.25);box(3.34,.08,.68,gold,x,1.04,-25.25);box(3.24,.08,.58,gold,x,.12,-25.25);
  for(let i=-3;i<=3;i+=2)box(.22,.82,.02,cream,x+i*.4,.56,-25.53);
  [-1.55,1.55].forEach(d=>box(.08,2.7,.08,gold,x+d,1.35,-25.1));
  for(let i=0;i<8;i++)box(.42,.1,1.1,i%2?cream:red,x-1.47+i*.42,2.72,-24.65);
  const tex=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#14080f';g.fillRect(0,0,w,h);g.strokeStyle='#e6b86a';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#f6da95';g.font='700 66px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('POPCORN',w/2,h/2+4)});
  plane(2.4,.6,bas(0xffffff,{map:tex,toneMapped:false}),x,3.08,-25.21,Math.PI);
  // popcorn machine and filled tubs on the counter
  box(.72,.1,.42,red,x-1.05,1.13,-25.25);box(.66,.55,.38,glass,x-1.05,1.46,-25.25);box(.5,.2,.28,corn,x-1.05,1.29,-25.25);box(.76,.12,.46,red,x-1.05,1.79,-25.25);
  [.55,.95,1.35].forEach(d=>{box(.24,.32,.24,red,x+d,1.24,-25.25);box(.27,.1,.27,corn,x+d,1.45,-25.25)});
  add(stop,x-1.67,x+1.67,-25.6,-24,-1,1.5);
  // the same menu board as in the lobby, on the wall above the cart
  box(3.76,1.96,.08,gold,x,4.65,-24.12);
  plane(3.6,1.8,bas(0xffffff,{map:window.__menuTex,toneMapped:false}),x,4.65,-24.18,Math.PI)}
// Hall of Fame: 56 Kannada cinema actors & actresses mixed evenly across Dress Circle door wall (30), left wall (14), and right wall (12).
// All photos load from photos/<slug>.jpg (or .png / .webp) with corrected spellings and head-to-chest portrait cropping.
// Perfect symmetrical Hall of Fame: 30 + 16 + 16 + 8 = 70 photos (every wall 100% symmetrical, identical 1.20m x 1.60m frame!)
// Ordered clockwise from Left Wall (after popcorn stand): Old (Left Wall) -> Middle (Door left) -> New (Door right + Right Wall) + Front-Right, all 6 couples side by side
const DOOR_WALL=[
  'Shiva Rajkumar','V. Ravichandran','Upendra','Malashri','Tara','Puneeth Rajkumar','Kiccha Sudeep','Darshan Thoogudeepa','Yash','Radhika Pandit',
  'Prema','Ramesh Aravind','Jaggesh','Sudharani','Shruti','Rakshit Shetty','Ramya','Rishab Shetty','Rachita Ram','Srinidhi Shetty',
  'Bhavana','Duniya Vijay','Rakshita',{name:'Prem',file:'prem-2'},'Prem','Daali Dhananjaya',{name:'Hari Priya',file:'hariprriya'},'Vasishta Simha','Shanvi Srivastava','Diganth'
];
const LEFT_WALL=[
  'Dr. Rajkumar','B. Saroja Devi','Vishnuvardhan','Bharathi Vishnuvardhan','Pandari Bai','Shankar Nag','Kalpana','Anant Nag',
  'Jayanthi','Ambareesh','Aarathi','Manjula','Srinath','Lokesh','Umashree','Soundarya'
];
const RIGHT_WALL=[
  'Shraddha Srinath','Dhruva Sarja','Ashika Ranganath','Prajwal Devaraj','Chiranjeevi Sarja','Meghana Raj','Sapthami Gowda','Sreeleela',
  'Darling Krishna','Milana Nagaraj','Raj B. Shetty','Viraat','Chikkanna','Vinay Rajkumar','Amulya','Rukmini Vasanth'
];
const FRONT_RIGHT_WALL=[
  'Sadhu Kokila','Pooja Gandhi',
  'Ganesh','Sharan',
  'Vijay Raghavendra','Sriimurali',
  'Raghavendra Rajkumar','Yuva Rajkumar'
];
{const FW=384,FH=512;
 const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const initials=n=>n.replace(/^Dr\.\s*/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
 const paint=(g,name,img)=>{
   const fgr=g.createLinearGradient(0,0,FW,FH);
   fgr.addColorStop(0,'#b88835');fgr.addColorStop(.5,'#f3d88f');fgr.addColorStop(1,'#9d7128');
   g.fillStyle=fgr;g.fillRect(0,0,FW,FH);
   g.fillStyle='#240b14';g.fillRect(8,8,FW-16,FH-16);
   g.strokeStyle='rgba(243,216,143,.45)';g.lineWidth=2;g.strokeRect(14,14,FW-28,FH-28);
   const px=22,py=22,pw=FW-44,ph=384;
   g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();
   if(img){
     // Fast smart portrait (head-to-chest) crop without heavy CPU filter stalls
     const ir=img.width/img.height,fr=pw/ph;
     let sx=0,sy=0,sw=img.width,sh=img.height;
     if(ir>fr){
       sw=Math.round(img.height*fr);
       sx=Math.round((img.width-sw)*(name==='Umashree'?0.25:0.5));
     }else if(ir<fr*0.78){
       sh=Math.round(sw/fr);
       sy=Math.round((img.height-sh)*0.08);
     }else{
       const candSh=Math.round(img.width/fr);
       if(candSh<img.height){sh=candSh;sy=Math.round((img.height-sh)*0.12)}
       else{sw=Math.round(img.height*fr);sx=Math.round((img.width-sw)/2)}
     }
     g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
     g.drawImage(img,sx,sy,sw,sh,px,py,pw,ph);
     const vig=g.createLinearGradient(0,py+ph-44,0,py+ph);
     vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(12,6,10,.38)');
     g.fillStyle=vig;g.fillRect(px,py+ph-44,pw,44);
   }else{
     const gr=g.createRadialGradient(FW/2,py+ph*.44,16,FW/2,py+ph*.48,ph*.7);
     gr.addColorStop(0,'#461826');gr.addColorStop(.65,'#230c15');gr.addColorStop(1,'#11060b');
     g.fillStyle=gr;g.fillRect(px,py,pw,ph);
     if(name!=='Ramya'){   // Ramya's frame stays empty until a photo is added
     g.strokeStyle='rgba(230,184,106,.45)';g.lineWidth=3;
     g.beginPath();g.arc(FW/2,py+ph*.46,84,0,Math.PI*2);g.stroke();
     g.fillStyle='#f3d88f';g.textAlign='center';g.textBaseline='middle';
     g.font='600 76px Georgia,serif';g.fillText(initials(name),FW/2,py+ph*.47);
     g.fillStyle='rgba(230,184,106,.75)';g.font='500 18px Georgia,serif';g.fillText('\u2605',FW/2,py+ph*.79);
     }
   }
   g.restore();
   g.fillStyle='#120810';g.fillRect(22,418,FW-44,72);
   g.strokeStyle='rgba(230,184,106,.35)';g.lineWidth=1.5;g.strokeRect(22,418,FW-44,72);
   g.fillStyle='#f6da95';g.textAlign='center';g.textBaseline='middle';
   let lines=[name],fs=30;
   if(name.length>13){const m=name.length/2;let best=-1;for(let i=0;i<name.length;i++)if(name[i]===' '&&(best<0||Math.abs(i-m)<Math.abs(best-m)))best=i;if(best>0){lines=[name.slice(0,best),name.slice(best+1)];fs=25}else fs=23}
   g.font='700 '+fs+'px Georgia,serif';
   lines.forEach((t,i)=>g.fillText(t,FW/2,454+(i-(lines.length-1)/2)*(fs+3)));
 };
 const mountFrame=(name,w,h,x,y,z,ry,fileSlug)=>{
   const c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');paint(g,name,null);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=MAX_ANISO;
   plane(w,h,bas(0xffffff,{map:tex,toneMapped:false}),x,y,z,ry);
   const tryLoad=n=>{const ex=['jpg','png','webp'];if(n>=ex.length)return;const im=new Image();
     im.onload=()=>{try{const t=document.createElement('canvas').getContext('2d');t.drawImage(im,0,0,1,1);t.getImageData(0,0,1,1);paint(g,name,im);tex.needsUpdate=true}catch(e){}};
     im.onerror=()=>tryLoad(n+1);im.src='photos/'+(fileSlug||slug(name))+'.'+ex[n]+'?v=2'};
   const kept=window.PHOTOS&&window.PHOTOS[fileSlug||slug(name)];
   if(kept){const im=new Image();im.onload=()=>{paint(g,name,im);tex.needsUpdate=true};im.src=kept}else tryLoad(0);
 };
 // Unified symmetrical Hall of Fame: ALL 70 portraits share the exact same 1.20m x 1.60m gold frame format
 const FW_M=1.20,FH_M=1.60;
 const unpack=it=>typeof it==='string'?[it,undefined]:[it.name,it.file];
 // Dress Circle door wall: 3 rows x 10 = 30 frames ordered strictly LEFT -> RIGHT (5 left, 5 right per row)
 DOOR_WALL.forEach((item,i)=>{
   const [name,fs]=unpack(item);
   const row=Math.floor(i/10),k=i%10;
   const x=k<5?(-10.27+k*1.58):(3.95+(k-5)*1.58),y=4.98-row*1.8;
   mountFrame(name,FW_M,FH_M,x,y,DZ+.16,0,fs);
 });
 // Left lobby wall: 2 rows x 8 = 16 frames (spacious, cleanly clear of Projector Room door at z=-30.4)
 LEFT_WALL.forEach((item,i)=>{
   const [name,fs]=unpack(item);
   const row=Math.floor(i/8),col=i%8;
   const z=-15.4-col*1.88,y=4.55-row*2.08;
   mountFrame(name,FW_M,FH_M,-11.78,y,z,Math.PI/2,fs);
 });
 // Right lobby wall: 2 rows x 6 BEFORE Balcony door + 2 rows x 2 AFTER Balcony door = 16 frames
 const RIGHT_Z=[-15.3,-17.0,-18.7,-20.4,-22.1,-23.8,-30.4,-32.3];
 RIGHT_WALL.forEach((item,i)=>{
   const [name,fs]=unpack(item);
   const row=Math.floor(i/8),col=i%8;
   const z=RIGHT_Z[col],y=4.55-row*2.08;
   mountFrame(name,FW_M,FH_M,11.78,y,z,-Math.PI/2,fs);
 });
 // Front-Right Inside Wall: exact symmetrical 2 rows x 4 = 8 frames (matches Left & Right wall frame size & row heights!)
 FRONT_RIGHT_WALL.forEach((item,i)=>{
   const [name,fs]=unpack(item);
   const row=Math.floor(i/4),col=i%4;
   const x=4.1+col*2.0,y=4.55-row*2.08;
   mountFrame(name,FW_M,FH_M,x,y,FZ-.54,Math.PI,fs);
 });
 // Exact same single continuous brushed-brass gallery light bar style used on the other 3 lobby walls
 box(6.8,.08,.18,trimC,7.1,5.68,FZ-.62);
 glow(0xffdca0,4.5,7.1,5.48,FZ-.92).material.opacity=.32;
}
// Luxury Art-Deco Box Office Ticket Counter with marble top, brushed brass, glass partition, computer & printer
const counterZ=-22.5;
{const boBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24});
 const boWood=lam(0x280d14);
 const boMarble=lam(0xebe2d2);
 const boDark=lam(0x181a22);
 // Fluted mahogany & brushed-brass counter base
 box(6.5,1.12,1.32,boWood,0,.56,counterZ);
 box(6.62,.12,1.42,boBrass,0,.06,counterZ);
 for(let bx=-2.7;bx<=2.71;bx+=.9)box(.07,.98,.08,boBrass,bx,.58,counterZ+.66);
 // Cream marble countertop with gold lip trim
 box(6.8,.12,1.62,boMarble,0,1.16,counterZ);
 box(6.86,.05,1.68,boBrass,0,1.22,counterZ);
 // Tempered glass partition with brushed-brass mullions & center pass-through arch
 box(2.4,1.15,.06,lam(0xaad6eb,{transparent:true,opacity:.24}),-1.95,1.8,counterZ-.08);
 box(2.4,1.15,.06,lam(0xaad6eb,{transparent:true,opacity:.24}),1.95,1.8,counterZ-.08);
 [-3.2,-.75,.75,3.2].forEach(px=>box(.12,1.95,.14,boBrass,px,2.2,counterZ-.08));
 box(6.8,.16,.2,boBrass,0,3.22,counterZ-.08);
 box(6.6,.48,.42,boWood,0,3.46,counterZ-.55);
 // Luxury Box Office back wall with brass border trim
 box(6.0,3.6,.3,boWood,0,1.8,counterZ-1.9);
 box(6.2,.12,.36,boBrass,0,3.62,counterZ-1.9);
 // Rear of the Box Office wall: Art-Deco feature panel (one texture, one unlit plane)
 plane(5.7,3.3,bas(0xffffff,{toneMapped:false,map:canvasTex(1024,592,(g,w,h)=>{
   const gold='#e6b86a',cream='#f7e3b0',cx=w/2;
   const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a0a16');gr.addColorStop(1,'#12060c');
   g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.save();g.beginPath();g.rect(30,30,w-60,h-60);g.clip();g.fillStyle='rgba(230,184,106,.07)';
   for(let i=0;i<18;i+=2){g.beginPath();g.moveTo(cx,h);g.arc(cx,h,900,Math.PI+i*Math.PI/18,Math.PI+(i+1)*Math.PI/18);g.fill();}
   g.restore();
   g.strokeStyle=gold;g.lineWidth=6;g.strokeRect(14,14,w-28,h-28);g.lineWidth=2;g.strokeRect(28,28,w-56,h-56);
   [52,w-92].forEach(x=>{g.fillStyle=gold;g.fillRect(x,52,40,h-104);g.fillStyle='#1c0912';for(let y=62;y<h-70;y+=34)g.fillRect(x+9,y,22,20);});
   // film reel emblem
   g.fillStyle=gold;g.beginPath();g.arc(cx,132,62,0,7);g.fill();g.fillStyle='#220913';
   for(let i=0;i<5;i++){const a=i*Math.PI*.4-Math.PI/2;g.beginPath();g.arc(cx+Math.cos(a)*36,132+Math.sin(a)*36,16,0,7);g.fill();}
   g.beginPath();g.arc(cx,132,9,0,7);g.fill();
   g.textAlign='center';g.textBaseline='alphabetic';
   g.fillStyle=cream;g.font='700 92px Georgia,serif';g.fillText('KRISHNA CINEMA',cx,308,w-240);
   g.fillStyle=gold;g.fillRect(cx-280,338,560,4);
   g.font='italic 40px Georgia,serif';g.fillText('The magic of the big screen',cx,402,w-260);
   g.fillStyle=cream;g.font='600 32px Georgia,serif';g.fillText('DRESS CIRCLE  \u00B7  BALCONY',cx,490,w-260);
   for(let x=170;x<=w-170;x+=36){g.beginPath();g.arc(x,540,5,0,7);g.fill();}
 })}),0,1.8,counterZ-2.06,Math.PI);
 // Crisp luxury Art-Deco Box Office sign
 const boSignTex=canvasTex(1024,320,(g,w,h)=>{
   const gr=g.createLinearGradient(0,0,0,h);
   gr.addColorStop(0,'#1c0914');gr.addColorStop(1,'#0d060c');
   g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.strokeStyle='#e6b86a';g.lineWidth=8;g.strokeRect(12,12,w-24,h-24);
   g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=2;g.strokeRect(26,26,w-52,h-52);
   g.textAlign='center';g.fillStyle='#f7dc98';
   g.font='700 78px Georgia,serif';g.fillText('BOX OFFICE',w/2,118);
   g.fillStyle='rgba(230,184,106,.55)';g.fillRect(140,148,w-280,3);
   g.font='600 40px Georgia,serif';g.fillStyle='#f5efe2';
   g.fillText('DRESS CIRCLE  FREE     \u00B7     BALCONY  FREE',w/2,232);
 });
 plane(6.4,2.0,bas(0xffffff,{map:boSignTex,toneMapped:false}),0,4.72,counterZ-.56,0);
 glow(0xffd480,5.2,0,4.72,counterZ-.1).material.opacity=.36;
 // Desktop Computer Monitor, Keyboard & Ticket Printer inside the counter
 box(.16,.24,.16,boDark,-.95,1.34,counterZ+.12);
 box(.92,.58,.08,boDark,-.95,1.68,counterZ+.12);
 const posTex=canvasTex(256,160,(g,w,h)=>{
   g.fillStyle='#081521';g.fillRect(0,0,w,h);
   g.strokeStyle='#4ff58e';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
   g.fillStyle='#f6da95';g.font='700 22px monospace';g.textAlign='center';g.fillText('TICKET POS',w/2,44);
   g.fillStyle='#4ff58e';g.font='600 18px monospace';g.fillText('SYSTEM READY',w/2,82);
   g.fillStyle='#9ad4ff';g.font='500 15px monospace';g.fillText('DC FREE · BAL FREE',w/2,122);
 });
 plane(.82,.48,bas(0xffffff,{map:posTex}),-.95,1.68,counterZ+.07,Math.PI);
 // Keyboard + Thermal Ticket Printer beside monitor
 box(.68,.04,.26,boDark,-.95,1.24,counterZ-.2);
 box(.34,.22,.32,boDark,1.05,1.32,counterZ+.12);
 box(.22,.02,.08,bas(0xf4ead2),1.05,1.44,counterZ+.02);
 // Swivel Chair inside the Box Office for the seated cashier
 box(.54,.08,.54,boDark,0,.04,counterZ-1.38);
 box(.08,.62,.08,boDark,0,.38,counterZ-1.38);
 box(.6,.1,.56,lam(0x1f1d24),0,.67,counterZ-1.38);
 box(.6,.7,.1,lam(0x1f1d24),0,1.07,counterZ-1.64);}
add(stop,-3.6,3.6,-25,-21.3);
// ropes: they keep you at the counter until you have a ticket
const ropeMat=lam(0xa3162a),postMat=lam(0xc9a24a);
const ropes=[];
[[-1,-3.6,-11.4],[1,3.6,11.4]].forEach(([s,x0,x1])=>{
  const g=new T.Group();
  for(let x=x0;Math.abs(x)<=Math.abs(x1)+.01;x+=s*1.55){box(.1,1,.1,postMat,x,.5,counterZ);box(.3,.05,.3,postMat,x,.03,counterZ);add(stop,x-.05,x+.05,counterZ-.05,counterZ+.05);}
  const len=Math.abs(x1-x0);box(len,.07,.07,ropeMat,(x0+x1)/2,.85,counterZ,g);box(len,.07,.07,ropeMat,(x0+x1)/2,.6,counterZ,g);
  scene.add(g);ropes.push(g);
});
const ropeStops=[add(stop,-11.4,-3.5,-22.8,-22.2),add(stop,3.5,11.4,-22.8,-22.2)];
// the cashier behind the glass
// the hall door (premium mahogany & brushed-brass double doors)
const brassTrim=new T.MeshStandardMaterial({color:0xd8aa4c,metalness:0.72,roughness:0.28});
const doorPanelTex=canvasTex(512,1024,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,w,0);
  gr.addColorStop(0,'#2b0b11');gr.addColorStop(.5,'#4e1620');gr.addColorStop(1,'#27090e');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=6){g.fillStyle=x%18?'rgba(0,0,0,.06)':'rgba(255,190,150,.025)';g.fillRect(x,0,2,h)}
  [[58,74,w-116,410],[58,520,w-116,330]].forEach(([px,py,pw,ph])=>{
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(px,py,pw,ph);
    g.strokeStyle='#e0b45a';g.lineWidth=6;g.strokeRect(px+10,py+10,pw-20,ph-20);
    g.strokeStyle='rgba(246,216,142,.42)';g.lineWidth=2;g.strokeRect(px+22,py+22,pw-44,ph-44);
  });
  g.fillStyle='rgba(255,215,140,.22)';g.beginPath();g.arc(w/2,275,68,0,Math.PI*2);g.fill();
  g.strokeStyle='#e6b86a';g.lineWidth=7;g.stroke();
});
const leafMat=lam(0xffffff,{map:doorPanelTex}),leaves=[];
// Outer double-molded brass architrave + top cornice
box(.52,5.05,.68,brassTrim,-2.66,2.525,DZ-.12);box(.52,5.05,.68,brassTrim,2.66,2.525,DZ-.12);
box(.72,.38,.86,brassTrim,-2.66,.19,DZ-.12);box(.72,.38,.86,brassTrim,2.66,.19,DZ-.12);
box(5.95,.46,.80,brassTrim,0,4.92,DZ-.14);box(6.3,.18,.92,brassTrim,0,5.2,DZ-.08);
[-1,1].forEach(s=>{
  const g=new T.Group();g.position.set(s*2.4,0,DZ-.05);
  box(2.4,4.62,.22,leafMat,-s*1.2,2.31,0,g);
  box(2.42,.42,.26,brassTrim,-s*1.2,.24,0,g);
  box(.09,1.15,.09,brassTrim,-s*2.02,2.15,.22,g);
  box(.08,.08,.18,brassTrim,-s*2.02,2.62,.14,g);
  box(.08,.08,.18,brassTrim,-s*2.02,1.68,.14,g);
  [.9,2.3,3.7].forEach(hy=>box(.12,.22,.26,brassTrim,-s*.08,hy,0,g));
  scene.add(g);leaves.push([g,s]);
});
label('DRESS CIRCLE',4.0,.7,{bg:'#14091a',border:'#e0b45a',px:1024,size:64},0,5.8,DZ+.18,0);
glow(0xffd480,5.5,0,5.8,DZ+.58).material.opacity=.55;
// Matching premium double-molded brass frame on the Balcony doorway (right lobby wall)
box(.55,3.95,.42,brassTrim,11.9,1.975,dA+.18);box(.55,3.95,.42,brassTrim,11.9,1.975,dB-.18);
box(.68,.3,.54,brassTrim,11.9,.15,dA+.18);box(.68,.3,.54,brassTrim,11.9,.15,dB-.18);
box(.58,.38,LDW+.95,brassTrim,11.9,LDH+.22,LDZ);box(.7,.16,LDW+1.25,brassTrim,11.88,LDH+.46,LDZ);
// Dedicated PROJECTOR ROOM doorway on the left lobby wall (clear of all 14 left portraits!)
let prDoorG=null;
{const PDZ=-31.6,PDW=2.4,PDH=3.5;
 box(.52,PDH+.25,.38,brassTrim,-11.9,(PDH+.25)/2,PDZ+PDW/2+.16);
 box(.52,PDH+.25,.38,brassTrim,-11.9,(PDH+.25)/2,PDZ-PDW/2-.16);
 box(.56,.36,PDW+.84,brassTrim,-11.9,PDH+.18,PDZ);
 box(.68,.15,PDW+1.1,brassTrim,-11.88,PDH+.4,PDZ);
 // Door 1: Ultra-premium soundproof mahogany & brushed-brass Projector Room door on left lobby wall
 const prLeafTex=canvasTex(512,1024,(g,w,h)=>{
   const gr=g.createLinearGradient(0,0,w,0);
   gr.addColorStop(0,'#22090e');gr.addColorStop(.5,'#45141e');gr.addColorStop(1,'#1e080c');
   g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let x=0;x<w;x+=8){g.fillStyle=x%24?'rgba(0,0,0,.06)':'rgba(255,190,150,.025)';g.fillRect(x,0,2,h)}
   // Acoustic recessed panels with gold pinstripe
   [[52,66,w-104,420],[52,520,w-104,335]].forEach(([px,py,pw,ph])=>{
     g.fillStyle='rgba(0,0,0,.38)';g.fillRect(px,py,pw,ph);
     g.strokeStyle='#e0b45a';g.lineWidth=6;g.strokeRect(px+10,py+10,pw-20,ph-20);
     g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=2;g.strokeRect(px+22,py+22,pw-44,ph-44);
   });
   // Brass-rimmed circular amber observation porthole window
   g.fillStyle='rgba(255,212,128,.28)';g.beginPath();g.arc(w/2,240,76,0,Math.PI*2);g.fill();
   g.strokeStyle='#e8be6c';g.lineWidth=10;g.stroke();
   // Engraved brass plate inside upper panel
   g.fillStyle='#14080f';g.fillRect(108,358,w-216,66);
   g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(108,358,w-216,66);
   g.textAlign='center';g.fillStyle='#f6da95';g.font='700 26px Georgia,serif';g.fillText('PROJECTOR',w/2,399);
 });
 const prLeafMat=lam(0xffffff,{map:prLeafTex});
 prDoorG=new T.Group();prDoorG.position.set(-11.92,0,PDZ-PDW/2);
 box(.18,PDH-.06,PDW-.08,prLeafMat,0,(PDH-.06)/2,PDW/2,prDoorG);
 box(.22,.38,PDW-.16,brassTrim,0,.22,PDW/2,prDoorG);
 box(.09,1.05,.09,brassTrim,.18,1.65,PDW-.48,prDoorG);
 box(.16,.08,.08,brassTrim,.1,2.08,PDW-.48,prDoorG);
 box(.16,.08,.08,brassTrim,.1,1.22,PDW-.48,prDoorG);
 [.7,1.75,2.8].forEach(hy=>box(.22,.2,.1,brassTrim,0,hy,.06,prDoorG));
 scene.add(prDoorG);
 let prDoorOpen=0,boothDoorOpen=0;
 label('PROJECTOR ROOM \u2191',3.8,.62,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:768,size:48},-11.72,PDH+.95,PDZ,Math.PI/2);
 glow(0xffd480,3.8,-11.4,PDH+.35,PDZ).material.opacity=.44;
 // Real solid stop box for downstairs Projector Room door (prDoorG) — blocks until swung fully open
 const prDoorStop=add(stop,-12.25,-11.55,-32.8,-30.4,-1e9,3.5);
 // Frame-rate-independent 60/120fps door & button updater — opens early & briskly so player never clips the moving leaf
 window.__tickPrDoors=(dt)=>{
   const k=1-Math.exp(-12*dt);
   const nearD1=Math.abs(P.x+11.9)<5.5&&Math.abs(P.z-PDZ)<3.8&&P.y<2;
   prDoorOpen=Math.max(0,Math.min(1,prDoorOpen+(nearD1?2.8:-2.2)*dt));
   window.__prDoorOpen=prDoorOpen;
   prDoorG.rotation.y=-prDoorOpen*1.45;
   prDoorStop.on=prDoorOpen<.25;
   const nearD2=P.y>PRH-2&&Math.abs(P.x+6.2)<4.5&&P.z>-33.6&&P.z<-28.0;
   boothDoorOpen+=((nearD2?1:0)-boothDoorOpen)*k;
   window.__boothDoorOpen=boothDoorOpen;
   prDoor2.rotation.y=-boothDoorOpen*1.55;
 };
}
add(walk,-11.4,11.4,-33.4,-14.9);
const doorStop=add(stop,-2.6,2.6,-34.5,-33.7);
let doorOpen=0;

// ---------- the people ----------
function person(o){
  const g=new T.Group(),sk=lam(o.skin||0xd9a47a),shMat=lam(o.shirt),hrMat=lam(o.hair||0x1b1410);
  // [0] sculpted tapered torso (kept at index 0 for stride/breathing animations)
  const torso=new T.Mesh(new T.CylinderGeometry(.25,.22,.64,16),shMat);torso.scale.set(1.08,1,.64);torso.position.y=1.12;g.add(torso);
  // Natural neck & oval sculpted head with ears, nose, eyebrows & subtle eyes/mouth
  const neck=new T.Mesh(new T.CylinderGeometry(.07,.082,.18,12),sk);neck.position.set(0,1.46,0);g.add(neck);
  const head=new T.Mesh(new T.SphereGeometry(.165,20,16),sk);head.scale.set(.94,1.06,.98);head.position.y=1.62;g.add(head);
  // Modern cropped hairstyle set high & back — forehead, brows & eyes completely clear, sharp swept volume
  const hair=new T.Mesh(new T.SphereGeometry(.171,20,12,0,Math.PI*2,0,Math.PI*.44),hrMat);hair.scale.set(.96,1.02,1.0);hair.position.set(0,1.662,-.032);g.add(hair);
  const hBack=new T.Mesh(new T.SphereGeometry(.152,14,10),hrMat);hBack.scale.set(.98,.88,.72);hBack.position.set(0,1.63,-.068);g.add(hBack);
  const hCrown=new T.Mesh(new T.SphereGeometry(.132,14,8),hrMat);hCrown.scale.set(.95,.42,.95);hCrown.position.set(0,1.778,-.005);hCrown.rotation.x=-.16;g.add(hCrown);
  [-.155,.155].forEach(ex=>{const ear=new T.Mesh(new T.SphereGeometry(.032,8,6),sk);ear.scale.set(.55,1,.8);ear.position.set(ex,1.61,0);g.add(ear)});
  const nose=new T.Mesh(new T.ConeGeometry(.026,.07,8),sk);nose.rotation.x=Math.PI/2;nose.position.set(0,1.60,.168);g.add(nose);
  [-.056,.056].forEach(x=>{
    const sclera=new T.Mesh(new T.SphereGeometry(.021,10,8),bas(0xf4f2ee));sclera.scale.set(1.15,.85,.5);sclera.position.set(x,1.638,.148);g.add(sclera);
    const eye=new T.Mesh(new T.SphereGeometry(.013,8,6),bas(0x111114));eye.position.set(x,1.638,.159);g.add(eye);
    const brow=new T.Mesh(new T.BoxGeometry(.046,.013,.014),hrMat);brow.position.set(x,1.672,.15);g.add(brow);
  });
  const mouth=new T.Mesh(new T.BoxGeometry(.064,.013,.012),lam(0x8c4a46));mouth.position.set(0,1.548,.151);g.add(mouth);
  // Rounded shoulders + sculpted tapered cylindrical arms & legs with rounded shoes
  [-.27,.27].forEach(sx=>{const sh=new T.Mesh(new T.SphereGeometry(.095,12,8),shMat);sh.position.set(sx,1.38,0);g.add(sh)});
  const mk=(x,y,w,h,col,sh)=>{
    const p=new T.Group();p.position.set(x,y,0);
    if(sh){
      const th=h*.5,lm=lam(col),shoeM=lam(0x101014),soleM=lam(0x20222a);
      const thigh=new T.Mesh(new T.CylinderGeometry(w*.56,w*.48,th,12),lm);thigh.position.y=-th/2;p.add(thigh);
      const knee=new T.Group();knee.position.y=-th;p.add(knee);p.userData.knee=knee;
      const cap=new T.Mesh(new T.SphereGeometry(w*.47,10,8),lm);knee.add(cap);
      const shin=new T.Mesh(new T.CylinderGeometry(w*.47,w*.40,th,12),lm);shin.position.y=-th/2;knee.add(shin);
      const up=new T.Mesh(new T.SphereGeometry(w*.55,14,10),shoeM);up.scale.set(1.0,.52,1.68);up.position.set(0,-th+.045,.052);knee.add(up);
      const hl=new T.Mesh(new T.CylinderGeometry(w*.45,w*.49,.085,12),shoeM);hl.position.set(0,-th+.045,-.01);knee.add(hl);
      const sl=new T.Mesh(new T.CylinderGeometry(w*.57,w*.57,.026,14),soleM);sl.scale.set(1,1,1.72);sl.position.set(0,-th+.008,.052);knee.add(sl);
    }else{
      const seg=new T.Mesh(new T.CylinderGeometry(w*.54,w*.46,h,12),lam(col));seg.position.y=-h/2;p.add(seg);
    }
    g.add(p);return p;
  };
  const legL=mk(-.13,.82,.21,.8,o.pants,true),legR=mk(.13,.82,.21,.8,o.pants,true);
  const armL=mk(-.315,1.38,.135,.58,o.shirt),armR=mk(.315,1.38,.135,.58,o.shirt);
  [armL,armR].forEach(a=>{const h=new T.Mesh(new T.SphereGeometry(.068,12,8),sk);h.position.y=-.6;a.add(h)});
  // Tailored vest with brass badge & crisp belt line
  if(o.vest){
    const vest=new T.Mesh(new T.CylinderGeometry(.256,.228,.42,16),lam(o.vest));vest.scale.set(1.09,1,.66);vest.position.set(0,1.2,0);g.add(vest);
    const belt=new T.Mesh(new T.CylinderGeometry(.228,.228,.055,16),lam(0x111116));belt.scale.set(1.09,1,.66);belt.position.set(0,.88,0);g.add(belt);
    box(.09,.09,.035,lam(0xdcb052),-.12,1.34,.16,g);
    box(.055,.045,.02,lam(0xdcb052),0,.88,.156,g);
  }
  // Sculpted cap with visor peak
  if(o.cap){
    const cp=new T.Mesh(new T.CylinderGeometry(.175,.185,.085,16),lam(o.cap));cp.position.set(0,1.76,0);g.add(cp);
    const pk=new T.Mesh(new T.CylinderGeometry(.16,.16,.02,14,1,false,-Math.PI*.5,Math.PI),lam(o.cap));pk.position.set(0,1.72,.08);g.add(pk);
  }
  window.softPerson(g);scene.add(g);return{g,head,legL,legR,armL,armR,phase:0};
}
function stride(p,speed,dt){
  p.phase+=dt*speed*2.1;const k=Math.min(1,speed/3),s=Math.sin(p.phase)*.75*k;
  const step=(p.legL.userData.swing||.75)/.75;p.legL.rotation.x=s*step;p.legR.rotation.x=-s*step;p.armL.rotation.x=-s*.9;p.armR.rotation.x=s*.9;
  p.g.children[0].position.y=1.12+Math.abs(Math.cos(p.phase))*.03*k;
}
// Player avatar (man): yellow half-sleeve collared polo t-shirt, indigo blue jeans, crisp white & navy sneakers, black Classic Quiff hair with sideburns
// your own hair stays black under every lamp: it takes no light, so the top never turns grey
const blackHair=(root,colours)=>{const black=bas(0x08080a);root.traverse(o=>{const x=o.isMesh&&o.material;if(x&&x.color&&colours.includes(x.color.getHex()))o.material=black})};
const man=(()=>{
  const m=person({shirt:0xf4c430,pants:0x264c7d,hair:0x111115,skin:0xf0bfa0});
  const g=m.g,skinM=lam(0xf0bfa0),poloM=lam(0xf4c430),poloDk=lam(0xf4c430),jeanDk=lam(0x1b375c),
        beltM=lam(0x3b2618),buckM=lam(0xc8cdd4),btnM=lam(0xfff6d6),
        hairM=lam(0x111115),hairLt=lam(0x23232c),shoeM=lam(0xf5f4f0),soleM=lam(0xffffff),navyM=lam(0x1d3557),laceM=lam(0xe2e4e8);
  // Custom sculpted hairstyle (player only) matching reference: tight tapered sides/nape + layered swept-back textured quiff
  const scalp=new T.Mesh(new T.SphereGeometry(.169,16,12,0,Math.PI*2,0,Math.PI*.56),hairM);
  scalp.scale.set(.94,1.03,1.0);scalp.position.set(0,1.645,-.024);g.add(scalp);
  const nape=new T.Mesh(new T.SphereGeometry(.14,14,10),hairM);
  nape.scale.set(.96,.92,.78);nape.position.set(0,1.585,-.078);g.add(nape);
  // Swept-back textured top volume + 5 layered brushed ridges angled slightly back & side
  const topBase=new T.Mesh(new T.SphereGeometry(.128,16,12),hairM);
  topBase.scale.set(1.06,.56,1.18);topBase.rotation.x=-.14;topBase.position.set(0,1.762,.005);g.add(topBase);
  const frontLift=new T.Mesh(new T.SphereGeometry(.095,14,10),hairLt);
  frontLift.scale.set(1.16,.52,.82);frontLift.rotation.set(-.34,-.12,-.08);frontLift.position.set(.012,1.792,.068);g.add(frontLift);
  [[-.072,1.785,.022,.038,1.0,.62,2.8,-.14,-.18],
   [-.036,1.805,.028,.042,1.0,.64,2.9,-.16,-.15],
   [0,1.812,.024,.044,1.0,.64,3.0,-.15,-.12],
   [.038,1.806,.018,.042,1.0,.62,2.9,-.14,-.10],
   [.074,1.788,.010,.038,1.0,.58,2.7,-.12,-.08]]
    .forEach(([cx,cy,cz,r,sx,sy,sz,rx,ry],i)=>{
      const st=new T.Mesh(new T.SphereGeometry(r,12,8),i%2===0?hairLt:hairM);
      st.scale.set(sx,sy,sz);st.rotation.set(rx,ry,0);st.position.set(cx,cy,cz);g.add(st);
    });
  // Clean tapered sides, sharp front sideburns & behind-ear nape hugging skull (ears & forehead 100% clear)
  [-1,1].forEach(sd=>{
    const sideTop=new T.Mesh(new T.SphereGeometry(.078,12,10),hairM);
    sideTop.scale.set(.52,1.08,1.44);sideTop.position.set(sd*.13,1.695,-.006);sideTop.rotation.y=sd*.16;g.add(sideTop);
    const burn=new T.Mesh(new T.CylinderGeometry(.023,.013,.112,10),hairM);
    burn.scale.set(.7,1,1.32);burn.position.set(sd*.138,1.632,.042);burn.rotation.set(-.1,0,sd*-.12);g.add(burn);
    const behindEar=new T.Mesh(new T.SphereGeometry(.076,10,8),hairM);
    behindEar.scale.set(.58,1.2,1.08);behindEar.position.set(sd*.116,1.615,-.066);behindEar.rotation.x=.18;g.add(behindEar);
  });
  // Folded polo collar around neck + front collar flaps
  const colRing=new T.Mesh(new T.TorusGeometry(.112,.028,10,20),poloDk);
  colRing.rotation.x=Math.PI/2+.16;colRing.position.set(0,1.435,-.01);g.add(colRing);
  [-.068,.068].forEach((cx,i)=>{
    const flap=new T.Mesh(new T.BoxGeometry(.088,.044,.048),poloM);
    flap.position.set(cx,1.415,.088);
    flap.rotation.set(.32,i?-.38:.38,i?-.24:.24);
    g.add(flap);
  });
  // Front polo button placket + 2 buttons
  const placket=new T.Mesh(new T.BoxGeometry(.058,.19,.028),poloDk);
  placket.position.set(0,1.31,.152);g.add(placket);
  [1.355,1.275].forEach(by=>{
    const bt=new T.Mesh(new T.SphereGeometry(.011,8,6),btnM);
    bt.position.set(0,by,.168);g.add(bt);
  });
  // Subtle ribbed polo bottom hem
  const pHem=new T.Mesh(new T.CylinderGeometry(.232,.232,.045,16),poloDk);
  pHem.scale.set(1.09,1,.67);pHem.position.set(0,.845,0);g.add(pHem);
  // Half sleeves: bare skin forearms with crisp golden-yellow short sleeves & cuffed bands
  [m.armL,m.armR].forEach(a=>{
    if(a.children[0])a.children[0].material=skinM;
    const slv=new T.Mesh(new T.CylinderGeometry(.082,.072,.26,12),poloM);slv.position.set(0,-.11,0);a.add(slv);
    const cuff=new T.Mesh(new T.CylinderGeometry(.074,.071,.036,12),poloDk);cuff.position.set(0,-.235,0);a.add(cuff);
  });
  // Dark brown leather belt with brushed-silver buckle at the blue jeans waistband
  const belt=new T.Mesh(new T.CylinderGeometry(.231,.231,.05,16),beltM);
  belt.scale.set(1.09,1,.67);belt.position.set(0,.808,0);g.add(belt);
  const buckle=new T.Mesh(new T.BoxGeometry(.062,.048,.024),buckM);
  buckle.position.set(0,.808,.158);g.add(buckle);
  // Subtle cuffed blue-jeans ankle hems + crisp white low-top sneakers with navy heel tab & stripe
  [m.legL,m.legR].forEach(lg=>{
    const host=lg.userData.knee||lg,yOff=lg.userData.knee?-0.4:-0.8;
    // take off the plain dark shoes underneath (same size as the sneakers, so the two surfaces flickered)
    if(lg.userData.knee)host.children.slice(2,5).forEach(c=>host.remove(c));
    // slimmer at the hip, so the jeans stay inside the shirt while he walks
    const th=lg.children[0];th.geometry=new T.CylinderGeometry(.09,.1008,.4,12);
    const hem=new T.Mesh(new T.CylinderGeometry(.094,.094,.055,12),jeanDk);hem.position.set(0,yOff+.105,0);host.add(hem);
    const up=new T.Mesh(new T.SphereGeometry(.116,14,10),shoeM);up.scale.set(1.02,.52,1.68);up.position.set(0,yOff+.045,.054);host.add(up);
    const hl=new T.Mesh(new T.CylinderGeometry(.094,.10,.085,12),shoeM);hl.position.set(0,yOff+.045,-.012);host.add(hl);
    const tab=new T.Mesh(new T.BoxGeometry(.088,.048,.028),navyM);tab.position.set(0,yOff+.072,-.102);host.add(tab);
    const stripe=new T.Mesh(new T.CylinderGeometry(.121,.121,.012,16),navyM);stripe.scale.set(1.02,1,1.72);stripe.position.set(0,yOff+.028,.054);host.add(stripe);
    const sole=new T.Mesh(new T.CylinderGeometry(.12,.12,.03,16),soleM);sole.scale.set(1.02,1,1.72);sole.position.set(0,yOff+.005,.054);host.add(sole);
    const cap=new T.Mesh(new T.SphereGeometry(.108,12,8),soleM);cap.scale.set(1.02,.46,1.05);cap.position.set(0,yOff+.042,.155);host.add(cap);
    for(let l=0;l<3;l++){const lc=new T.Mesh(new T.CylinderGeometry(.01,.01,.105,6),laceM);lc.rotation.z=Math.PI/2;lc.position.set(0,yOff+.098,.045+l*.034);host.add(lc)}
  });
  // his shirt stays bright, clear yellow: it is left out of the softer finish used on people
  g.traverse(o=>{const x=o.isMesh&&o.material;if(x&&x.color&&x.color.getHex()===0xf4c430){x.onBeforeCompile=()=>{};x.needsUpdate=true}});
  blackHair(g,[0x111115,0x23232c]);
  return m;
})();
const cashier=person({shirt:0xf3f0e6,pants:0x222222,vest:0x7a1224,hair:0x2a1810,skin:0xe6b48c});
// Seat the cashier cleanly on the swivel chair matching the theatre's seated pose
cashier.g.position.set(0,-.02,counterZ-1.36);cashier.g.rotation.y=0;
cashier.legL.rotation.x=-1.45;cashier.legR.rotation.x=-1.45;
if(cashier.legL.userData.knee)cashier.legL.userData.knee.rotation.x=1.45;
if(cashier.legR.userData.knee)cashier.legR.userData.knee.rotation.x=1.45;
cashier.armL.rotation.x=-.45;cashier.armR.rotation.x=-.45;
const usher=person({shirt:0xf3f0e6,pants:0x151515,vest:0x14091a,cap:0x14091a,hair:0x151010,skin:0xc98f64});
usher.g.position.set(0,0,DZ+2.25);usher.g.rotation.y=0;
const ush=usher.g.position;
add(stop,-1,1,DZ+1.65,DZ+2.85);   // where the usher stands (switched off once he steps aside)
const usherStop=stop[stop.length-1];
// the popcorn man: stands behind the popcorn stand and hands over a bucket when you pay
const bucketTex=canvasTex(64,32,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff':'#d0202f';g.fillRect(i*8,0,8,h)}});
function makeBucket(){
  const b=new T.Group(),cup=new T.Mesh(new T.CylinderGeometry(.12,.085,.22,14,1,true),lam(0xffffff,{map:bucketTex,side:T.DoubleSide}));
  cup.position.y=.11;b.add(cup);
  const pc=lam(0xfff1b8);
  for(let i=0;i<10;i++){const a=i*2.4,r=.02+.07*((i*37%10)/10),k=new T.Mesh(new T.SphereGeometry(.045,8,6),pc);k.position.set(Math.cos(a)*r,.22+.03*((i*13%7)/7),Math.sin(a)*r);b.add(k)}
  return b;
}
const vendor=person({shirt:0xf6f1e4,pants:0x2a2a30,vest:0xd0202f,cap:0xd0202f,hair:0x1b1410,skin:0xd9a47a});
vendor.g.position.set(-7.2,0,-14.7);vendor.g.rotation.y=Math.PI;
add(stop,-7.7,-6.7,-15.2,-14.1);   // where he stands, behind the stand against the front purple wall
const vBucket=makeBucket();vendor.armR.add(vBucket);vBucket.position.set(0,-.62,.14);vBucket.visible=false;
// second popcorn seller: the stall on the landing at the foot of the Balcony stairs
const vendor2=person({shirt:0xf6f1e4,pants:0x2a2a30,vest:0xd0202f,cap:0xd0202f,hair:0x1b1410,skin:0xd9a47a});
vendor2.g.position.set(20.6,0,-24.5);vendor2.g.rotation.y=Math.PI;
const vBucket2=makeBucket();vendor2.armR.add(vBucket2);vBucket2.position.set(0,-.62,.14);vBucket2.visible=false;

// ---------- the hall ----------
// built by lib/hall.js, the very same room the 3D film view uses
const HZ0=DZ,HZ1=-80,HW=window.HALL_HW||12,HH=window.HALL_HH||13;
const hallRoom=buildHall(T,scene);
// the hall side of the door wall is finished like the ceiling (the lobby side keeps its own colour)
scene.children.forEach(o=>{const g=o.geometry&&o.geometry.parameters;if(!g)return;
  if(g.depth===.6&&Math.abs(o.position.z-(DZ-.2))<.01){const m=o.material;o.material=[m,m,m,m,m,hallRoom.M.ceil]}
  else if(o.geometry.type==='PlaneGeometry'&&Math.abs(o.position.z-(DZ-.5))<.01)o.material=hallRoom.M.ceil});
const ST=hallRoom.STAIR,HY=hallRoom.HY,OZ=hallRoom.OZ,BY=hallRoom.BY,BAL=hallRoom.BAL,TOP=HY+BY,TOPLO=TOP-1.5;
const BF=BAL.front+OZ,BB=BAL.back+OZ;   // balcony: front edge, back wall (world z)   // 16 steps up to a hall floor HY above the lobby
const RZ=hallRoom.RZ,ALLZ=hallRoom.ALLZ,BLOCKS=hallRoom.BLOCKS,SEATS=hallRoom.SEATS,CX=hallRoom.CX,TAKEN=hallRoom.TAKEN,seatMarks=hallRoom.marks;
const seatPos=(row,col)=>({x:CX[col],z:RZ[row]});
hallRoom.projection(DZ-.55);
// the projector window is clear glass
[hallRoom.M.black,hallRoom.M.pane].forEach(g=>{g.color.setHex(0xbfd8ff);g.transparent=true;g.opacity=.008;g.depthWrite=false});
hallRoom.steps();
hallRoom.side();
hallRoom.exits();
// washrooms below the Balcony exit landing (lib/washroom.js)
const washrooms=[],washDoors=[];
{const X=hallRoom.EXIT_ST,HY=hallRoom.HY;
  [// Balcony: stairs go straight on from the right end of the exit landing
   {SL:-X.x1,SR:-X.x0,ZB:X.zB,TOP:HY+hallRoom.BY},
   // Dress Circle: straight down from the end wall of the exit landing, under the Balcony entrance landing
   {SL:-3,SR:3,ZB:0,TOP:X.dcY,passage:3.2,turn:{x:(X.x0+X.x1)/2,z:X.dcZ+2.2}}
  ].forEach(o=>{try{washrooms.push(window.buildWashroom(T,scene,o,add,stop,walk))}catch(err){console.error('washroom',err)}});}
const SS=hallRoom.SIDE_ST,XS=hallRoom.EXIT_ST,EX=hallRoom.EX;
{const z0=XS.dcOutZ-1.5,z1=XS.dcOutZ+1.5,end=FZ-BL,wall=(za,zb,y0,y1)=>box(1,y1-y0,zb-za,wallC,TW,(y0+y1)/2,(za+zb)/2);
 // the doorway into the Dress Circle men's washroom (lib/washroom.js)
 const mw={z0:-54.42,z1:-52.42,y0:hallRoom.HY+.15-15*.24},y0=mw.y0,y1=y0+2.6;
 [[end,z0],[z1,FZ]].forEach(([a,b])=>{
   if(mw.z0>a&&mw.z1<b){wall(a,mw.z0,0,BH);wall(mw.z1,-51.62,0,BH);wall(-51.62,-41.9,0,y0-.25);wall(-51.62,-41.9,y0+3.6,BH);wall(-41.9,b,0,BH);wall(mw.z0,mw.z1,0,y0-.03);wall(mw.z0,mw.z1,y1,BH)}else wall(a,b,0,BH)});
 wall(z0,z1,3.8,BH);
 // left outer wall, with the doorway into the Balcony men's washroom (lib/washroom.js), z -67.55..-65.65
 {const y0=hallRoom.HY+hallRoom.BY-15*.24,w=(za,zb,a,b)=>box(1,b-a,zb-za,wallC,-TW,(a+b)/2,(za+zb)/2);
 w(FZ-BL,-78.52,0,BH);w(-78.52,-68.72,0,y0-.25);w(-78.52,-68.72,y0+3.6,BH);w(-68.72,-67.55,0,BH);w(-65.65,FZ,0,BH);w(-67.55,-65.65,0,y0-.03);w(-67.55,-65.65,y0+2.6,BH)}
 [[end,z0],[z1,FZ]].forEach(([a,b])=>box(.32,1.25,b-a,lam(0x1b1622),TW+.16,.625,(a+b)/2))}
const BDR=hallRoom.BD;   // the balcony door and the doorman beside it (built in lib/hall.js)
// ---------- projector stairs and room, behind balcony seat P13 ----------
const prDoor2=new T.Group();
{const H=PRH;
 const prCarpetTex=canvasTex(512,512,(g,w,h)=>{
   // Uniform deep royal-crimson woven plush carpet so every landing & corridor matches seamlessly edge-to-edge
   g.fillStyle='#6e0f20';g.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=4){g.fillStyle=y%8?'rgba(0,0,0,.07)':'rgba(255,180,180,.03)';g.fillRect(0,y,w,2)}
   for(let x=0;x<w;x+=4){g.fillStyle=x%8?'rgba(0,0,0,.04)':'rgba(255,200,200,.02)';g.fillRect(x,0,2,h)}
   for(let i=0;i<1800;i++){const v=Math.random()>.5?20:0;g.fillStyle=v?'rgba(255,140,150,.04)':'rgba(0,0,0,.09)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 });
 prCarpetTex.wrapS=prCarpetTex.wrapT=T.RepeatWrapping;
 const red=lam(0xffffff,{map:prCarpetTex}),gold=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.74,roughness:0.26});
 const skWood=lam(0x2a1a14),stepLed=bas(0xffdc92);
 const wall=lam(0x2a1420,{side:T.DoubleSide}),dark=lam(0x151218,{side:T.DoubleSide}),metal=new T.MeshStandardMaterial({color:0x3a3e49,metalness:0.6,roughness:0.35}),wood=lam(0x3a1018);
 const slab=(x0,x1,z0,z1,y,m)=>box(x1-x0,.2,z1-z0,m,(x0+x1)/2,y-.1,(z0+z1)/2);
 // the roof flight (last entry) goes through the same builder as the flights below it
 [...PRS,[-18.6,-17.1,-31.0,-17.6,ROOF_Y,PRH]].forEach((r,i)=>{const[x0,x1,z0,z1,a,b]=r,up=i===PRS.length;
  if(a===b){
    const sx0=Math.max(x0,i?x0:-18.6),sx1=i?x1:-11.9;
    // Slight per-slab Y offset eliminates coplanar overlap flicker between landing & corridor
    const yOff=i===8?0.036:i===9?0.025:0.02;
    slab(sx0,sx1,z0,z1,a+yOff,i===9?dark:red);
    // (Removed raised brass seam bars across the carpet landings so both carpets flow seamlessly as one)
    // Top landing after climbing all steps (i === 7): luxury balustrade grill along the open stairwell side (x = -14.1)
    if(i===7){
      const gx=-14.1,gLen=z1-z0-0.4,gzMid=(z0+z1)/2;
      const tGlass=new T.MeshStandardMaterial({color:0x3a2a1e,metalness:0.1,roughness:0.12,transparent:true,opacity:0.26});
      box(.08,.07,gLen,gold,gx,a+yOff+.04,gzMid);
      box(.075,.075,gLen,skWood,gx,a+yOff+1.06,gzMid);
      box(.045,.045,gLen,gold,gx,a+yOff+.98,gzMid);
      box(.045,.045,gLen,gold,gx,a+yOff+.54,gzMid);
      box(.018,.78,gLen-.1,tGlass,gx,a+yOff+.56,gzMid);
      for(let gz=z0+.35;gz<=z1-.35;gz+=.52){
        box(.03,.86,.03,gold,gx,a+yOff+.52,gz);
        const kn=new T.Mesh(new T.SphereGeometry(.028,8,6),gold);
        kn.position.set(gx,a+yOff+.54,gz);scene.add(kn);
      }
      for(let pz=z0+.25;pz<=z1-.2;pz+=3.6){
        box(.075,.98,.075,gold,gx,a+yOff+.54,pz);
        const ball=new T.Mesh(new T.SphereGeometry(.065,10,8),gold);
        ball.position.set(gx,a+yOff+1.13,pz);scene.add(ball);
      }
    }
    return;
  }
  const n=up?36:30,d=(z1-z0)/n,stepW=x1-x0,cx=(x0+x1)/2;
  const frontOff=b>a?-d/2:d/2;
  const wallSide=i===1?-18.12:x0+.12;   // the first stairs: their outer grill stands just clear of the wall, not inside it
  for(let k=0;k<n;k++){
    const y=a+(b-a)*(k+.5)/n,z=z0+d*(k+.5),zf=z+frontOff;
    box(stepW-.36,.28,Math.abs(d)+.03,red,cx,y-.12,z);
    box(stepW-.36,.045,.075,gold,cx,y+.015,zf);
    box(stepW-.62,.036,.03,stepLed,cx,y-.085,zf+(b>a?-.02:.02));
    [wallSide,x1-.12].forEach(sx=>{
      box(.24,.68,Math.abs(d)+.02,skWood,sx,y+.08,z);
      box(.26,.06,Math.abs(d)+.02,gold,sx,y+.45,z);
    });
  }
  // Continuous sloped brushed-brass handrails, smoked-glass balustrade infill & vertical balusters on both sides of the stair climb
  const run=z1-z0,rise=b-a,len=Math.hypot(run,rise),ang=-Math.atan2(rise,run);
  const sGlass=new T.MeshStandardMaterial({color:0x3a2a1e,metalness:0.1,roughness:0.12,transparent:true,opacity:0.26});
  [wallSide,x1-.12].forEach(x=>{
    const topRail=box(.075,.075,len+.2,skWood,x,(a+b)/2+1.06,(z0+z1)/2);topRail.rotation.x=ang;
    const underRail=box(.045,.045,len+.2,gold,x,(a+b)/2+.98,(z0+z1)/2);underRail.rotation.x=ang;
    const midRail=box(.045,.045,len+.2,gold,x,(a+b)/2+.54,(z0+z1)/2);midRail.rotation.x=ang;
    const panel=box(.018,.78,len-.1,sGlass,x,(a+b)/2+.56,(z0+z1)/2);panel.rotation.x=ang;
    for(let k=0;k<=n;k+=2){
      const py=a+(b-a)*(k/n),pz=z0+d*k;
      const isPost=k%6===0;
      box(isPost?.072:.03,isPost?.98:.86,isPost?.072:.03,gold,x,py+(isPost?.54:.52),pz);
      if(isPost){const ball=new T.Mesh(new T.SphereGeometry(.062,10,8),gold);ball.position.set(x,py+1.13,pz);scene.add(ball)}
      else{const kn=new T.Mesh(new T.SphereGeometry(.028,8,6),gold);kn.position.set(x,py+.54,pz);scene.add(kn)}
    }
  });
  // Warm stairwell sconces halfway up each flight
  glow(0xffd48a,3.4,cx,(a+b)/2+(up?1.2:2.4),(z0+z1)/2).material.opacity=.46;
 });
 // grills across the open edges of the landings: [from x, to x, z, floor height]
 {const glass=new T.MeshStandardMaterial({color:0x3a2a1e,metalness:0.1,roughness:0.12,transparent:true,opacity:0.26});
  [[-15.72,-13.88,-17.56,F],        // first landing, between the two flights
   [-18.7,-16.98,-29.64,2*F],       // second landing, the space beside the outer wall
   [-14.32,-13.88,-29.64,2*F]       // second landing, the slot between the two flights
  ].forEach(([x0,x1,z,h])=>{
    const w=x1-x0,mx=(x0+x1)/2,y=h+.02,n=Math.max(2,Math.round(w/.45));
    box(w,.07,.08,gold,mx,y+.04,z);box(w,.075,.075,skWood,mx,y+1.06,z);
    box(w,.045,.045,gold,mx,y+.98,z);box(w,.045,.045,gold,mx,y+.54,z);
    box(w-.08,.78,.018,glass,mx,y+.56,z);
    for(let k=1;k<n;k++){const x=x0+w*k/n;
      box(.03,.86,.03,gold,x,y+.52,z);
      const kn=new T.Mesh(new T.SphereGeometry(.028,8,6),gold);kn.position.set(x,y+.54,z);scene.add(kn);
    }
  });
 }
 const top=H+4;
 box(.2,top,19.4,wall,-18.8,top/2,-24.3);                       // outer wall
 box(6.8,top,.2,wall,-15.4,top/2,-14.6);box(6.8,top,.2,wall,-15.4,top/2,-33.8);
 const side=(z0,z1,y0,y1)=>box(.2,y1-y0,z1-z0,wall,-12.02,(y0+y1)/2,(z0+z1)/2);   // wall above the lobby
 side(-33.8,-14.6,6.6,H);side(-29.4,-14.6,H,top);side(-33.8,-32.6,H,top);side(-32.6,-29.4,H+3.4,top);
 [3,F+3,2*F+3,H+3].forEach(y=>{glow(0xffd48a,3,-15.4,y,-31.6);glow(0xffd48a,3,-15.4,y,-16.2)});
 // corridor to the room door (luxury Art-Deco cinema gallery corridor)
 box(5.8,3.4,.15,wall,-9.1,H+1.7,-32.6);box(5.8,3.4,.15,wall,-9.1,H+1.7,-29.4);
 {const cAmber=bas(0xffd280);
  // Baseboard, dado rail & crown brass trim + premium side grills along both corridor walls
  const cGlass=new T.MeshStandardMaterial({color:0x3a2a1e,metalness:0.1,roughness:0.12,transparent:true,opacity:0.26});
  [-32.51,-29.49].forEach(cz=>{
    const dir=cz<-31?1:-1;
    box(5.8,.18,.08,gold,-9.1,H+.1,cz);
    box(5.8,.08,.08,gold,-9.1,H+1.15,cz);
    box(5.8,.12,.1,gold,-9.1,H+3.32,cz);
    // Warm floor gold edge strip raised cleanly above slab top (zero z-fighting flicker)
    box(5.6,.024,.09,stepLed,-9.1,H+.058,cz+dir*.2);
    // Vertical walnut & brass pilasters framing the bays
    [-11.5,-9.1,-6.7].forEach(px=>{
      box(.24,3.4,.12,skWood,px,H+1.7,cz);
      box(.28,.08,.14,gold,px,H+1.15,cz);
      box(.28,.08,.14,gold,px,H+3.28,cz);
    });
    // Vertical Art-Deco amber glass wall sconces mounted cleanly on the pilasters (no overlap with plaques)
    [-11.5,-9.1,-6.7].forEach(sx=>{
      box(.22,1.1,.1,gold,sx,H+2.15,cz+(cz<-31?.08:-.08));
      box(.13,.9,.12,cAmber,sx,H+2.15,cz+(cz<-31?.12:-.12));
      glow(0xffcf78,2.6,sx,H+2.15,cz+(cz<-31?.42:-.42)).material.opacity=.36;
    });
  });
  // Framed Art-Deco cinema booth plaques centered in each corridor wall bay
  const mkPlaque=(t1,t2)=>canvasTex(512,256,(g,w,h)=>{
    g.fillStyle='#14080f';g.fillRect(0,0,w,h);
    g.strokeStyle='#e6b86a';g.lineWidth=6;g.strokeRect(10,10,w-20,h-20);
    g.strokeStyle='rgba(246,216,142,.38)';g.lineWidth=2;g.strokeRect(20,20,w-40,h-40);
    g.textAlign='center';g.fillStyle='#f6da95';g.font='700 38px Georgia,serif';g.fillText(t1,w/2,102);
    g.fillStyle='#e5dccb';g.font='500 22px Georgia,serif';g.fillText(t2,w/2,162);
  });
  plane(1.6,.8,bas(0xffffff,{map:mkPlaque('KRISHNA CINEMA','PROJECTION WING')}),-10.3,H+2.15,-32.49,0);
  plane(1.6,.8,bas(0xffffff,{map:mkPlaque('4K DIGITAL','SOUND & SYNC')}),-7.9,H+2.15,-32.49,0);
  plane(1.6,.8,bas(0xffffff,{map:mkPlaque('BOOTH ENTRY','AUTHORIZED STAFF')}),-10.3,H+2.15,-29.51,Math.PI);
  plane(1.6,.8,bas(0xffffff,{map:mkPlaque('NOW SHOWING','FEATURE FILM')}),-7.9,H+2.15,-29.51,Math.PI);
  // Matching brushed-brass architrave frame around Booth Door 2
  box(.22,3.42,.22,gold,-6.26,H+1.71,-32.46);
  box(.22,3.42,.22,gold,-6.26,H+1.71,-29.54);
  box(.26,.22,3.16,gold,-6.26,H+3.36,-31.0);
 }
 // the room
 slab(-6.2,6.2,-34,-27.8,H,dark);box(12.4,.15,6.2,dark,0,H+3.9,-30.9);
 box(12.4,3.9,.15,wall,0,H+1.95,-27.8);box(.15,3.9,6.2,wall,6.2,H+1.95,-30.9);
 const lw=(z0,z1,y0,y1)=>box(.15,y1-y0,z1-z0,wall,-6.2,H+(y0+y1)/2,(z0+z1)/2);
 lw(-34,-32.4,0,3.9);lw(-29.6,-27.8,0,3.9);lw(-32.4,-29.6,3.2,3.9);
 [-1,1].forEach(k=>box(2.7,3.9,.15,wall,k*4.85,H+1.95,-34));box(7,.8,.15,wall,0,H+.4,-34);box(7,1.4,.15,wall,0,H+3.2,-34);
// Door 2: Ultra-premium soundproof Projector Booth door with porthole, brass hardware & ON AIR beacon
const prDoor2Tex=canvasTex(512,1024,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,w,0);
  gr.addColorStop(0,'#22090e');gr.addColorStop(.5,'#45141e');gr.addColorStop(1,'#1e080c');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=8){g.fillStyle=x%24?'rgba(0,0,0,.06)':'rgba(255,190,150,.025)';g.fillRect(x,0,2,h)}
  [[52,66,w-104,420],[52,520,w-104,335]].forEach(([px,py,pw,ph])=>{
    g.fillStyle='rgba(0,0,0,.38)';g.fillRect(px,py,pw,ph);
    g.strokeStyle='#e0b45a';g.lineWidth=6;g.strokeRect(px+10,py+10,pw-20,ph-20);
    g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=2;g.strokeRect(px+22,py+22,pw-44,ph-44);
  });
  g.fillStyle='rgba(255,212,128,.32)';g.beginPath();g.arc(w/2,230,80,0,Math.PI*2);g.fill();
  g.strokeStyle='#e8be6c';g.lineWidth=11;g.stroke();
  g.fillStyle='#14080f';g.fillRect(92,354,w-184,72);
  g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(92,354,w-184,72);
  g.textAlign='center';g.fillStyle='#f6da95';g.font='700 24px Georgia,serif';g.fillText('BOOTH · STAFF ONLY',w/2,398);
});
prDoor2.position.set(-6.2,H,-29.6);
box(.18,3.2,2.8,lam(0xffffff,{map:prDoor2Tex}),0,1.6,-1.4,prDoor2);
box(.22,.36,2.68,gold,0,.2,-1.4,prDoor2);
box(.09,1.02,.09,gold,-.18,1.58,-2.38,prDoor2);
box(.16,.08,.08,gold,-.1,2.0,-2.38,prDoor2);
box(.16,.08,.08,gold,-.1,1.16,-2.38,prDoor2);
[.65,1.6,2.55].forEach(hy=>box(.22,.2,.1,gold,0,hy,-.06,prDoor2));
scene.add(prDoor2);
// Glowing amber-red ON AIR projection beacon above Booth Door 2 (live breathing pulse)
const onAirMat=bas(0xff4a4a);
box(.24,.28,1.15,gold,-6.36,H+3.18,-31.0);
box(.26,.18,1.0,onAirMat,-6.38,H+3.18,-31.0);
const onAirGlow=glow(0xff4a4a,2.4,-6.55,H+3.18,-31.0);onAirGlow.material.opacity=.42;
label('PROJECTOR ROOM',2.9,.56,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:58},-6.34,H+3.62,-31,-Math.PI/2);
 // roof overhead: a ceiling with beams and lamps over the room, its corridor and the stairs
 {const plaster=bas(0x4a3038),lamp=bas(0xffe9bc);
  const roof=(x0,x1,z0,z1,y,hole)=>{const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,n=Math.max(2,Math.round(Math.max(w,d)/3)),long=w>d;
   const piece=(xa,xb,za,zb)=>box(xb-xa,.12,zb-za,plaster,(xa+xb)/2,y+.06,(za+zb)/2);
   if(hole){const[a0,a1,b0,b1]=hole;piece(x0,x1,z0,b0);piece(x0,x1,b1,z1);piece(x0,a0,b0,b1);piece(a1,x1,b0,b1)}else piece(x0,x1,z0,z1);
   for(let i=0;i<=n;i++){const t=i/n,bz=z0+.08+(d-.16)*t;
     if(hole&&!long&&bz>hole[2]&&bz<hole[3]){box(x1-hole[1],.1,.16,gold,(hole[1]+x1)/2,y-.04,bz);continue}   // beam stops at the opening
     box(long?.16:w,.1,long?d:.16,gold,long?x0+.08+(w-.16)*t:cx,y-.04,long?cz:bz)}
   for(let i=0;i<n;i++){const t=(i+.5)/n;box(.9,.04,.9,lamp,long?x0+w*t:cx,y-.015,long?cz:z0+d*t)}};
  // Bright architectural coffered acoustic-tile ceiling for the Projector Room
  {const ceilTex=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#e4dfd6';g.fillRect(0,0,w,h);
    g.strokeStyle='#b9924b';g.lineWidth=14;g.strokeRect(7,7,w-14,h-14);
    g.strokeStyle='rgba(40,36,30,.12)';g.lineWidth=2;
    for(let i=24;i<w;i+=24){g.beginPath();g.moveTo(i,18);g.lineTo(i,h-18);g.stroke()}
    for(let j=24;j<h;j+=24){g.beginPath();g.moveTo(18,j);g.lineTo(w-18,j);g.stroke()}
   });
   ceilTex.wrapS=ceilTex.wrapT=T.RepeatWrapping;ceilTex.repeat.set(6,3);
   box(12.4,.12,6.2,bas(0xffffff,{map:ceilTex}),0,H+3.76,-30.9);
   // Crisp brass coffer beams dividing ceiling into clean architectural bays
   [-6.1,-3.05,0,3.05,6.1].forEach(bx=>box(.16,.14,6.2,gold,bx,H+3.67,-30.9));
   [-33.9,-30.9,-27.9].forEach(bz=>box(12.4,.14,.16,gold,0,H+3.67,bz));
   // Bright recessed LED daylight-warm panel lights in each bay
   const panelLit=bas(0xfff6e0);
   [-4.58,-1.52,1.52,4.58].forEach(lx=>[-32.4,-29.4].forEach(lz=>{
     box(1.75,.04,1.15,panelLit,lx,H+3.69,lz);
     box(1.88,.05,1.28,gold,lx,H+3.7,lz);
   }));
   // Matching luxury coffered ivory acoustic-tile & brushed-brass ceiling over the Projector Room approach corridor
   const cTex=ceilTex.clone();cTex.needsUpdate=true;cTex.repeat.set(3,1.6);
   box(5.9,.1,3.2,bas(0xffffff,{map:cTex}),-9.15,H+3.76,-31.0);
   // Longitudinal brushed-brass crown rails & transverse coffer ribs dividing corridor into 3 bays
   [-32.52,-29.48].forEach(cz=>box(5.9,.12,.14,gold,-9.15,H+3.68,cz));
   [-12.0,-10.05,-8.15,-6.25].forEach(bx=>box(.14,.12,3.2,gold,bx,H+3.68,-31.0));
   // 3 warm recessed LED ceiling panels framed in brushed brass guiding you straight to the booth door
   [-11.02,-9.1,-7.2].forEach(lx=>{
     box(1.38,.05,1.22,gold,lx,H+3.71,-31.0);
     box(1.26,.04,1.1,panelLit,lx,H+3.695,-31.0);
   });
  }
  roof(-12,-6.2,-32.6,-29.4,H+3.85);               // corridor to the door
  [-32.6,-29.4].forEach(z=>box(5.8,.5,.15,wall,-9.1,H+3.62,z));   // close the gap above the corridor walls
  roof(-18.9,-11.92,-33.9,-14.5,top,[-18.65,-17.05,-31.0,-20.5]);   // stairs, open above the roof flight
  // short shaft from the stairwell ceiling up to the terrace opening
  {const y=(top+BH+1)/2,h=BH+1-top;[-18.7,-17.0].forEach(x=>box(.1,h,10.5,wall,x,y,-25.75));[-31.05,-20.45].forEach(z=>box(1.6,h,.1,wall,-17.85,y,z))}
 }
 // Premium Projection Booth interior: tiled floor, acoustic slat walls, brass trim, port frame, side audio racks, AC, clock, film reels & control console
 {const darkRack=lam(0x14171e),ledG=bas(0x38e07a),ledA=bas(0xffc95a),ledR=bas(0xff4f4f);
  const matte=new T.MeshStandardMaterial({color:0x101218,metalness:0.45,roughness:0.65});
  // Anti-static dark technical booth floor + bordered aisle runner (raised cleanly to avoid z-fighting)
  const bFloorTex=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#242933';g.fillRect(0,0,w,h);
    const sz=128;
    for(let y=0;y<h;y+=sz)for(let x=0;x<w;x+=sz){
      g.fillStyle=((x+y)/sz)%2?'#2c323e':'#222730';g.fillRect(x+2,y+2,sz-4,sz-4);
      g.strokeStyle='rgba(224,180,90,.16)';g.lineWidth=1;g.strokeRect(x+2,y+2,sz-4,sz-4);
    }
    for(let i=0;i<600;i++){g.fillStyle='rgba(255,255,255,.03)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  });
  bFloorTex.wrapS=bFloorTex.wrapT=T.RepeatWrapping;bFloorTex.repeat.set(4,2);
  {const bf=plane(12.2,6.0,lam(0xffffff,{map:bFloorTex}),0,H+.014,-30.9,0);bf.rotation.x=-Math.PI/2}
  // Deep crimson & antique-gold booth walkway runner from doorway to projector & control area
  const runTex=canvasTex(512,256,(g,w,h)=>{
    g.fillStyle='#4a0914';g.fillRect(0,0,w,h);
    g.strokeStyle='#e0b45a';g.lineWidth=10;g.strokeRect(10,16,w-20,h-32);
    g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=3;g.strokeRect(26,32,w-52,h-64);
  });
  {const rn=plane(8.6,1.55,lam(0xffffff,{map:runTex}),-1.4,H+.022,-30.5,0);rn.rotation.x=-Math.PI/2}
  // Brushed-brass baseboard & crown molding around all booth walls
  box(12.2,.14,.12,gold,0,H+.07,-27.9);box(12.2,.1,.12,gold,0,H+3.6,-27.9);
  box(.12,.14,6.0,gold,6.1,H+.07,-30.9);box(.12,.1,6.0,gold,6.1,H+3.6,-30.9);
  box(.12,.14,1.6,gold,-6.1,H+.07,-33.2);box(.12,.14,1.8,gold,-6.1,H+.07,-28.7);
  // Optical Projection Port window frame, dark hood baffles & engraved brass spec plaque
  box(7.4,.14,.22,gold,0,H+2.46,-33.86);box(7.4,.14,.22,gold,0,H+.76,-33.86);
  box(.14,1.84,.22,gold,-3.64,H+1.61,-33.86);box(.14,1.84,.22,gold,3.64,H+1.61,-33.86);
  box(7.1,.06,.3,matte,0,H+2.39,-33.76);box(7.1,.06,.3,matte,0,H+.83,-33.76);
  // Optical glass pane (ultra-clear anti-reflective slight blue tint)
  const portGlass=new T.MeshBasicMaterial({color:0xbfd8ff,transparent:true,opacity:0.012,depthWrite:false,fog:false});
  plane(7.0,1.5,portGlass,0,H+1.61,-33.92,0);
  const portPlq=canvasTex(512,96,(g,w,h)=>{
    g.fillStyle='#101218';g.fillRect(0,0,w,h);
    g.strokeStyle='#e0b45a';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);
    g.textAlign='center';g.fillStyle='#f6da95';g.font='700 22px monospace';g.fillText('PORT 1 · OPTICAL AR GLASS · SURROUND ATMOS',w/2,58,w-40);
  });
  plane(3.2,.56,bas(0xffffff,{map:portPlq}),0,H+2.84,-33.9,0);
  // Overhead brushed-brass cable tray feeding both side audio channel racks + vertical drop conduits
  box(10.8,.08,.36,metal,0,H+3.45,-32.0);box(10.8,.04,.42,gold,0,H+3.49,-32.0);
  [-4.9,5.3].forEach(cx=>box(.12,1.0,.12,matte,cx,H+3.0,-32.0));
  // Subtle linear warm booth ceiling work-light bars flanking the main beams
  [-3.1,3.1].forEach(lx=>{box(.18,.04,4.2,bas(0xffe0a8),lx,H+3.65,-30.9)});
  // Ultra-detailed Barco/Christie-style 4K Laser Digital Cinema Projector on heavy steel pedestal
  {const px=0,pz=-32.3;
   const chassis=new T.MeshStandardMaterial({color:0x1b1e25,metalness:0.62,roughness:0.38});
   const anodized=new T.MeshStandardMaterial({color:0x101216,metalness:0.8,roughness:0.25});
   const glassLens=new T.MeshStandardMaterial({color:0x6ab4ff,emissive:0x2b6cb0,emissiveIntensity:0.65,metalness:0.2,roughness:0.08});
   // 1) Heavy steel pedestal with 4 leveling feet & integrated IMB server cabinet
   [[-.48,-.48],[.48,-.48],[-.48,.48],[.48,.48]].forEach(([fx,fz])=>box(.14,.08,.14,anodized,px+fx,H+.04,pz+fz));
   box(1.12,.96,1.12,chassis,px,H+.54,pz);
   box(1.18,.07,1.18,gold,px,H+1.03,pz);
   // Ventilated front rack bays & glowing status LEDs on pedestal
   for(let r=0;r<3;r++){
     box(.88,.18,.06,darkRack,px,H+.34+r*.24,pz+.57);
     box(.05,.04,.04,r===0?ledG:r===1?ledA:ledG,px+.34,H+.34+r*.24,pz+.61);
   }
   // 2) Main sculpted optical projector head
   box(1.42,.86,1.78,chassis,px,H+1.5,pz);
   box(1.48,.06,1.84,anodized,px,H+1.94,pz);
   box(1.48,.06,1.84,gold,px,H+1.09,pz);
   // Side louvered cooling vents + crisp "4K LASER" nameplate
   [-.72,.72].forEach(sx=>{
     box(.06,.48,1.18,darkRack,px+sx,H+1.5,pz);
     for(let l=0;l<5;l++)box(.08,.04,1.06,anodized,px+sx,H+1.34+l*.08,pz);
   });
   const npTex=canvasTex(256,64,(g,w,h)=>{
     g.fillStyle='#101216';g.fillRect(0,0,w,h);
     g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(4,4,w-8,h-8);
     g.textAlign='center';g.fillStyle='#f6da95';g.font='700 22px monospace';g.fillText('4K LASER PROJECTION',w/2,40);
   });
   plane(1.1,.27,bas(0xffffff,{map:npTex}),px+.73,H+1.82,pz,Math.PI/2);
   plane(1.1,.27,bas(0xffffff,{map:npTex}),px-.73,H+1.82,pz,-Math.PI/2);
   // Status LED row on right shoulder
   [0,1,2].forEach(i=>box(.06,.05,.06,i===0?ledG:i===1?ledA:ledG,px+.72,H+1.84,pz+.80-i*.09));   // past the end of the nameplate, so they never cover its text
   // 3) Multi-stage precision cinema lens barrel + telescoping brass focus rings + coated blue objective glass
   box(.66,.66,.22,anodized,px,H+1.52,pz-.96);
   const l1=new T.Mesh(new T.CylinderGeometry(.26,.28,.34,24),anodized);l1.rotation.x=Math.PI/2;l1.position.set(px,H+1.52,pz-1.22);scene.add(l1);
   const l2=new T.Mesh(new T.CylinderGeometry(.22,.24,.36,24),chassis);l2.rotation.x=Math.PI/2;l2.position.set(px,H+1.52,pz-1.52);scene.add(l2);
   [-1.12,-1.38,-1.68].forEach((oz,i)=>{
     const rng=new T.Mesh(new T.TorusGeometry(.265-i*.022,.022,10,24),gold);
     rng.position.set(px,H+1.52,pz+oz);scene.add(rng);
   });
   const lensGlass=new T.Mesh(new T.CircleGeometry(.19,24),glassLens);
   lensGlass.position.set(px,H+1.52,pz-1.71);lensGlass.rotation.y=Math.PI;scene.add(lensGlass);
   glow(0x9ac8ff,1.5,px,H+1.52,pz-1.74).material.opacity=.45;
   // 5) Rear touch-panel operator status screen facing back of booth
   const puiTex=canvasTex(256,160,(g,w,h)=>{
     g.fillStyle='#08131f';g.fillRect(0,0,w,h);
     g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
     g.fillStyle='#f6da95';g.font='700 20px monospace';g.fillText('LASER: 100%',22,42);
     g.fillStyle='#4ff58e';g.font='600 18px monospace';g.fillText('TEMP : 38\u00B0C OK',22,78);
     g.fillStyle='#9ad4ff';g.font='600 17px monospace';g.fillText('MODE : 4K 24FPS',22,114);
     g.fillStyle='#38e07a';g.font='700 16px monospace';g.fillText('\u25CF STATUS: READY',22,144);
   });
   box(.78,.48,.06,anodized,px,H+1.55,pz+.9);
   plane(.7,.4,bas(0xffffff,{map:puiTex}),px,H+1.55,pz+.94,0);
   // Floor power/fiber conduit linking projector pedestal to right control desk
   box(2.3,.05,.18,matte,1.3,H+.028,-31.4);
  }
  // Consolidated warm-white point lights for bright booth lighting at half the GPU shader cost
  warm(0,H+3.15,-31.2,2.8,22,0xfff2dc);
  warm(1.65,H+2.3,-32.2,1.5,14,0xfff0d4);
  glow(0xffe6b8,4.6,0,H+3.35,-30.8).material.opacity=.28;
  // Lightweight animated Side Audio Channel VU Meter Displays (256x160, alternating upload)
  const makeVu=(title)=>{
    const c=document.createElement('canvas');c.width=256;c.height=160;
    const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
    const draw=(t)=>{
      g.fillStyle='#090d14';g.fillRect(0,0,256,160);
      g.strokeStyle='#e0b45a';g.lineWidth=2;g.strokeRect(4,4,248,152);
      g.textAlign='center';g.fillStyle='#f6da95';g.font='700 11px monospace';g.fillText(title,128,22);
      const ch=['L','C','R','LS','RS','LFE'],barW=23,gap=12,x0=(256-(ch.length*barW+(ch.length-1)*gap))/2;
      ch.forEach((lbl,i)=>{
        const bx=x0+i*(barW+gap);
        const wave=Math.round((i===1||i===5?6.5:4.8)+Math.sin(t*(2.6+i*.47)+i*1.3)*2.2+Math.cos(t*(1.4+i*.31))*1.1);
        const lv=Math.max(2,Math.min(10,wave));
        for(let s=0;s<10;s++){
          const by=121-s*9;
          g.fillStyle=s>=lv?'#1b222e':s>7?'#ff4f4f':s>5?'#ffc95a':'#38e07a';
          g.fillRect(bx,by,barW,6);
        }
        g.fillStyle='#e5dccb';g.font='700 9px monospace';g.fillText(lbl,bx+barW/2,143);
      });
      tex.needsUpdate=true;
    };
    draw(0);
    return{mat:bas(0xffffff,{map:tex}),draw};
  };
  const vuLA=makeVu('LEFT AUDIO CHANNELS · AMP A'),vuRB=makeVu('RIGHT AUDIO CHANNELS · AMP B');
  const vuL=vuLA.mat,vuR=vuRB.mat;
  let vuFlip=0;
  window.__vuDraw=(t)=>{if((vuFlip^=1))vuLA.draw(t);else vuRB.draw(t)};
  // Left Side Audio Channel Rack (against left corner beside doorway)
  box(1.1,2.6,2.0,darkRack,-4.9,H+1.3,-33.0);
  box(1.16,.08,2.08,gold,-4.9,H+2.64,-33.0);
  plane(1.65,1.0,vuL,-4.34,H+1.95,-33.0,Math.PI/2);
  for(let i=0;i<6;i++){
    box(.06,.06,.1,i===4?ledA:ledG,-4.34,H+.55+i*.18,-33.6);
    box(.06,.06,.1,i%2?ledG:ledA,-4.34,H+.55+i*.18,-32.4);
  }
  // Right Side Audio Channel Rack (against right booth wall!)
  box(1.1,2.6,2.2,darkRack,5.3,H+1.3,-31.8);
  box(1.16,.08,2.28,gold,5.3,H+2.64,-31.8);
  plane(1.75,1.05,vuR,4.74,H+1.95,-31.8,-Math.PI/2);
  for(let i=0;i<6;i++){
    box(.06,.06,.1,i===5?ledR:ledG,4.74,H+.55+i*.18,-32.45);
    box(.06,.06,.1,i%2?ledA:ledG,4.74,H+.55+i*.18,-31.15);
  }
  // Ribbed Walnut-Slat Acoustic Wall Panels framed in brass along back & right booth walls
  const slatTex=canvasTex(256,512,(g,w,h)=>{
    g.fillStyle='#130d12';g.fillRect(0,0,w,h);
    for(let x=8;x<w;x+=20){
      const gr=g.createLinearGradient(x,0,x+11,0);
      gr.addColorStop(0,'#2b1a14');gr.addColorStop(.5,'#4f3224');gr.addColorStop(1,'#241510');
      g.fillStyle=gr;g.fillRect(x,0,11,h);
    }
    g.strokeStyle='#e0b45a';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);
  });
  const slatMat=lam(0xffffff,{map:slatTex});
  [-4.6,-3.2,-1.8,-.4,1.0,2.4,3.8].forEach(fx=>box(1.06,2.25,.08,slatMat,fx,H+1.65,-27.93));
  // Digital Booth Timecode Clock centered high on the back wall
  const clkTex=canvasTex(512,128,(g,w,h)=>{
    g.fillStyle='#090b10';g.fillRect(0,0,w,h);
    g.strokeStyle='#e0b45a';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
    g.textAlign='center';g.fillStyle='#ff5b5b';g.font='700 44px monospace';g.fillText('24 FPS · SYNC',w/2,66);
    g.fillStyle='#f6da95';g.font='600 20px monospace';g.fillText('SURROUND ATMOS BOOTH',w/2,102);
  });
  box(2.15,.54,.08,darkRack,0,H+3.18,-27.95);
  plane(2.0,.46,bas(0xffffff,{map:clkTex}),0,H+3.18,-28.0,Math.PI);
  // Wall-mounted Booth Climate Control AC Unit on back wall
  box(1.7,.44,.32,lam(0x1f232b),-3.4,H+3.16,-28.08);
  box(1.52,.06,.34,darkRack,-3.4,H+3.02,-28.09);
  box(.24,.12,.04,bas(0x38e07a),-2.82,H+3.2,-28.25);
  // Heritage 35mm Film Reel sculptures mounted on left-back acoustic wall
  [-4.6,-3.2].forEach((rx,idx)=>{
    const reel=new T.Mesh(new T.CylinderGeometry(.38,.38,.06,24),metal);
    reel.rotation.x=Math.PI/2;reel.position.set(rx,H+2.1+idx*.15,-28.02);scene.add(reel);
    const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.08,16),gold);
    hub.rotation.x=Math.PI/2;hub.position.set(rx,H+2.1+idx*.15,-28.03);scene.add(hub);
  });
  // (BOOTH SAFETY plaque removed per user request — fire extinguisher mounted cleanly in its place)
  // Corner TMS / Dolby Server Rack with detailed labeled front bays & brass cap
  const srvTex=canvasTex(256,512,(g,w,h)=>{
    g.fillStyle='#0d1016';g.fillRect(0,0,w,h);
    g.strokeStyle='#e0b45a';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
    ['DOLBY CP950','TMS SERVER','MATRIX AMP','UPS 3000VA','FIBER PATCH'].forEach((lbl,i)=>{
      const by=36+i*88;
      g.fillStyle='#171c26';g.fillRect(20,by,w-40,70);
      g.strokeStyle='#394152';g.lineWidth=2;g.strokeRect(20,by,w-40,70);
      g.fillStyle='#f6da95';g.font='700 18px monospace';g.fillText(lbl,34,by+32);
      g.fillStyle=i===3?'#ffc95a':'#38e07a';g.fillRect(34,by+46,16,8);g.fillRect(58,by+46,16,8);
      for(let v=0;v<8;v++){g.fillStyle='#0b0e14';g.fillRect(110+v*14,by+44,8,14)}
    });
  });
  box(1.3,2.4,.9,darkRack,4.6,H+1.2,-29);
  box(1.38,.08,.98,gold,4.6,H+2.44,-29);
  plane(1.16,2.16,bas(0xffffff,{map:srvTex}),4.6,H+1.22,-29.46,Math.PI);
  // Exact Balcony cinema chair taken directly from hallRoom.chair(...) beside the 4K projector (facing -Z toward the screen)
  {const balChair=new T.Group();balChair.position.set(1.65,H,-32.7);hallRoom.chair(1.65,-32.7,balChair);scene.add(balChair);}
  // Technician Control Desk with glowing dual monitors, fader mixer console & operator stool
  box(2.5,.12,1.0,skWood,2.6,H+.92,-28.9);
  box(.14,.92,.85,metal,1.55,H+.46,-28.9);box(.14,.92,.85,metal,3.65,H+.46,-28.9);
  const mixerTex=canvasTex(256,128,(g,w,h)=>{
    g.fillStyle='#101319';g.fillRect(0,0,w,h);
    g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(4,4,w-8,h-8);
    for(let i=0;i<8;i++){
      const x=22+i*28;
      g.fillStyle='#2a303c';g.fillRect(x,22,8,84);
      const fy=32+(i%3)*18;
      g.fillStyle=i<2?'#ff4f4f':'#e0b45a';g.fillRect(x-6,fy,20,10);
    }
  });
  box(1.1,.05,.46,darkRack,2.6,H+1.0,-29.05);
  {const mx=plane(1.02,.4,bas(0xffffff,{map:mixerTex}),2.6,H+1.032,-29.05,0);mx.rotation.x=-Math.PI/2}
  const monTex=canvasTex(256,160,(g,w,h)=>{
    g.fillStyle='#08131f';g.fillRect(0,0,w,h);
    g.strokeStyle='#38e07a';g.lineWidth=2;g.strokeRect(8,8,w-16,h-16);
    g.fillStyle='#f6da95';g.font='700 20px monospace';g.fillText('PROJECTOR LIVE',24,42);
    g.fillStyle='#4ff58e';g.font='600 15px monospace';g.fillText('AUDIO: 7.1 SYNC',24,74);
    for(let i=0;i<10;i++){const bh=14+Math.random()*36;g.fillStyle='#38e07a';g.fillRect(24+i*20,140-bh,12,bh)}
  });
  const monMat=bas(0xffffff,{map:monTex});
  [2.1,3.1].forEach(mx=>{box(.86,.56,.07,darkRack,mx,H+1.34,-28.65);plane(.78,.48,monMat,mx,H+1.34,-28.7,Math.PI)});
  // Compact operator stool neatly tucked in front of the control desk
  const stC=new T.Mesh(new T.CylinderGeometry(.04,.04,.54,12),metal);stC.position.set(2.6,H+.29,-29.75);scene.add(stC);
  const stB=new T.Mesh(new T.CylinderGeometry(.24,.26,.04,16),metal);stB.position.set(2.6,H+.02,-29.75);scene.add(stB);
  const stSeat=new T.Mesh(new T.CylinderGeometry(.24,.24,.09,18),lam(0x1f141a));stSeat.position.set(2.6,H+.58,-29.75);scene.add(stSeat);
  // Seated Projectionist / Booth Operator at the control desk facing the monitors (+Z)
  {const op=person({shirt:0x2b3648,pants:0x1a1c22,vest:0x14091a,hair:0x1d1410,skin:0xd9a47a,cap:0x14091a});
   op.g.position.set(2.6,H-.16,-29.72);op.g.rotation.y=0;
   op.legL.rotation.x=op.legR.rotation.x=-1.35;
   if(op.legL.userData.knee)op.legL.userData.knee.rotation.x=1.35;
   if(op.legR.userData.knee)op.legR.userData.knee.rotation.x=1.35;
   op.armL.rotation.x=op.armR.rotation.x=-1.47;
   window.__boothOp=op;
  }
  window.__onAir={mat:onAirMat,glow:onAirGlow};
  // 1) Fire Safety Gear: Red fire extinguisher mounted cleanly where BOOTH SAFETY plaque was (-28.65) + green glowing EXIT sign
  {const feX=-5.82,feZ=-28.65,feRed=lam(0xc81622),feBlk=lam(0x14161a);
   const feBody=new T.Mesh(new T.CylinderGeometry(.13,.13,.66,18),feRed);feBody.position.set(feX,H+.78,feZ);scene.add(feBody);
   const feTop=new T.Mesh(new T.SphereGeometry(.13,18,12),feRed);feTop.position.set(feX,H+1.11,feZ);scene.add(feTop);
   const feVal=new T.Mesh(new T.CylinderGeometry(.032,.04,.12,12),gold);feVal.position.set(feX,H+1.26,feZ);scene.add(feVal);
   box(.04,.04,.16,feBlk,feX,H+1.33,feZ+.05);
   box(.035,.32,.035,feBlk,feX+.12,H+.96,feZ+.04);
   box(.05,.09,.05,gold,feX-.03,H+1.2,feZ+.09);
   box(.08,.08,.22,gold,feX-.16,H+.92,feZ);
   const feSign=canvasTex(256,128,(g,w,h)=>{
     g.fillStyle='#b8101c';g.fillRect(0,0,w,h);
     g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
     g.textAlign='center';g.fillStyle='#fff';g.font='700 28px sans-serif';g.fillText('FIRE',w/2,52);
     g.font='700 22px sans-serif';g.fillText('EXTINGUISHER',w/2,92);
   });
   plane(.64,.32,bas(0xffffff,{map:feSign}),-6.08,H+1.68,-28.65,Math.PI/2);
   // Glowing green Emergency EXIT light inside above prDoor2
   const exTex=canvasTex(256,96,(g,w,h)=>{
     g.fillStyle='#0b7a3c';g.fillRect(0,0,w,h);
     g.strokeStyle='#c9ffd8';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);
     g.textAlign='center';g.fillStyle='#fff';g.font='700 44px sans-serif';g.fillText('EXIT',w/2,64);
   });
   box(.12,.32,.86,feBlk,-6.08,H+3.42,-31.0);
   plane(.8,.26,bas(0xffffff,{map:exTex}),-6.01,H+3.42,-31.0,Math.PI/2);
  }
  // 2) Wall-mounted Automation Controller Panel (lights, curtains, volume, show start) on back wall beside control desk
  {const autoTex=canvasTex(256,384,(g,w,h)=>{
     g.fillStyle='#0c1018';g.fillRect(0,0,w,h);
     g.strokeStyle='#e0b45a';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);
     g.textAlign='center';g.fillStyle='#f6da95';g.font='700 22px monospace';g.fillText('AUTOMATION',w/2,44);
     const btns=[['LIGHTS DIM','#3b82f6'],['CURTAINS OPEN','#22c55e'],['VOLUME 7.1','#eab308'],['SHOW START','#16a34a'],['PAUSE SHOW','#f59e0b'],['E-STOP','#dc2626']];
     btns.forEach(([lbl,col],i)=>{
       const by=72+i*48;
       g.fillStyle='#19202e';g.fillRect(24,by,w-48,38);
       g.fillStyle=col;g.fillRect(32,by+8,16,22);
       g.textAlign='left';g.fillStyle='#eef2f6';g.font='700 17px monospace';g.fillText(lbl,60,by+25);
     });
   });
   box(.84,1.22,.09,darkRack,.72,H+1.6,-27.94);
   plane(.74,1.12,bas(0xffffff,{map:autoTex}),.72,H+1.6,-27.99,Math.PI);
  }
  // 3) Recessed Return-Air Cooling / Exhaust Vent Grilles in the coffered ceiling
  {const ventTex=canvasTex(256,256,(g,w,h)=>{
     g.fillStyle='#2b303a';g.fillRect(0,0,w,h);
     g.strokeStyle='#e0b45a';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);
     for(let y=28;y<h-20;y+=18){g.fillStyle='#0e1116';g.fillRect(20,y,w-40,9)}
   });
   const ventMat=lam(0xffffff,{map:ventTex});
   [-32.4,-29.4].forEach(vz=>{const vt=plane(.95,.95,ventMat,0,H+3.69,vz,0);vt.rotation.x=Math.PI/2});
  }
  // 4) Standalone Floor UPS / Battery Backup Tower beside the corner server rack
  {const upsTex=canvasTex(256,384,(g,w,h)=>{
     g.fillStyle='#0f1218';g.fillRect(0,0,w,h);
     g.strokeStyle='#e0b45a';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
     g.fillStyle='#0a2216';g.fillRect(26,28,w-52,86);
     g.strokeStyle='#38e07a';g.lineWidth=2;g.strokeRect(26,28,w-52,86);
     g.textAlign='center';g.fillStyle='#4ff58e';g.font='700 22px monospace';g.fillText('UPS ONLINE',w/2,62);
     g.fillStyle='#f6da95';g.font='600 18px monospace';g.fillText('100% · 230V',w/2,96);
     for(let i=0;i<8;i++){g.fillStyle='#1c222e';g.fillRect(26,144+i*24,w-52,12)}
     g.fillStyle='#38e07a';g.fillRect(34,344,18,10);
     g.fillStyle='#ffc95a';g.fillRect(62,344,18,10);
   });
   box(.68,1.35,.78,darkRack,5.68,H+.675,-29.0);
   box(.74,.06,.84,gold,5.68,H+1.37,-29.0);
   plane(.58,1.18,bas(0xffffff,{map:upsTex}),5.68,H+.69,-29.4,Math.PI);
  }
 }
 // (Projector beam rays removed per user preference)
}
let balOpen=0,checkingB=false,checkB=0;
// how high the floor is under the man: the lobby is flat, then 16 steps up behind the door, then the raised hall floor
function groundY(x,z){
  for(const r of washrooms){const w=r.floor(x,z,P.y);if(w!==undefined)return w}
  {const p=prAt(x,z,P.y);if(p)return p.h}
  const xf=exitFloor(x,z);if(xf!==undefined)return xf;
  if(x>XS.x1+.1||x<-XS.x1-.1||z<FZ-BL+.2)return 0;   // left side, right side & rear compound yard are always at street level (y=0)
  if(z<=SS.zN&&x>12.2&&z>SS.z0)return 0;   // the corridor from the lobby door: flat
  if(x>SS.x0-.2&&z<=SS.z0&&z>=SS.zB){      // the climb beside the hall, then the landing at balcony height
    if(z>SS.zE)return SS.rh*Math.min(SS.n,Math.floor((SS.z0-z)/SS.td)+1);
    return SS.top;
  }
  if(P.y>TOPLO&&z>=BF&&z<=BB&&Math.abs(x)<=HW+.2){   // on the balcony deck: each row a step higher, with two half steps in the aisles
    const last=hallRoom.BALZ.length-1,z0=hallRoom.BALZ[0]-BAL.pitch/2;
    const k=Math.max(0,Math.min(last,Math.floor((z-z0)/BAL.pitch))),gap=z0+BAL.pitch*(k+1)-z;   // gap: distance to the next row's step
    const half=k<last&&Math.abs(Math.abs(x)-4.25)<.95?(gap<=.65?2:gap<=1?1:0):0;
    return TOP+BAL.th*(k+half/3);
  }
  // Angled screen apron slope: smoothly climb up toward the screen and walk back down
  if(P.y<TOPLO&&z>=HZ1+OZ&&z<=HZ1+OZ+6.5&&Math.abs(x)<=HW-.4)return HY+1.05*((HZ1+OZ+6.5-z)/6.5);
  if(Math.abs(x)>ST.w/2+.05&&Math.abs(x)<=HW+.2&&z>ST.zE&&z<=-33.9)return HY+hallRoom.tierAt(z);   // the raised side areas beside the stairs
  if(z<=ST.zE&&z>=HZ1+OZ&&Math.abs(x)<=HW+.2)return HY+hallRoom.tierAt(z);   // the hall floor: flat at the front, then a small step per row
  if(z<=ST.z0)return ST.rh*Math.min(ST.n,Math.floor((ST.z0-z)/ST.td)+1);
  return 0;
}
// floor height on the two exit stairways (undefined anywhere else)
function exitFloor(x,z){
  if(x<-(XS.hw+.2)&&x>-XS.x1-.4&&z>=XS.zB&&z<=-13.3){
    if(z<=XS.zE)return XS.top;
    return z<=XS.z0?XS.rh*Math.min(XS.n,Math.floor((XS.z0-z)/XS.td)+1):0;
  }
  if(x>XS.hw+.2&&x<27&&z>=XS.dcEnd&&z<=XS.dcZ+2.3){
    if(z>XS.dcTop)return XS.dcY;
    return Math.max(0,XS.dcY-XS.dcRh*(Math.floor((XS.dcTop-z)/XS.td)+1));
  }
}
const outSide=()=>Math.abs(P.x)>26.6||P.z<FZ-BL-.2||(Math.abs(P.x)>11.5&&P.z>-13.6&&P.z<8.5);
const exitWing=(x,z)=>x<-(XS.hw+.2)&&x>-26&&z<-14.4&&z>=XS.zB?'bal':x>XS.hw+.2&&x<25.7&&z<=XS.dcZ+2.3&&z>=XS.dcEnd?'dc':null;
// the screen (same size and curve as in the film view)
const SGAP=.5+(HH-1)*.05,SW=2*(HW-SGAP),SH=(HH-1)*.9,SR=(HW-SGAP)/Math.sin(.385),SZ=HZ1+OZ+3.2,SCY=HY+.5+(HH-1)/2-.8;   // same gap on all four sides
const screenCanvas=document.createElement('canvas');screenCanvas.width=1920;screenCanvas.height=862;
const sg=screenCanvas.getContext('2d');
function screenText(big,small){
  sg.setTransform(1.5,0,0,1.5,0,0);const g=sg,w=1280,h=595,r=g.createRadialGradient(w/2,h/2,40,w/2,h/2,w*.7);r.addColorStop(0,'#f4f5f7');r.addColorStop(1,'#c8ccd3');g.fillStyle=r;g.fillRect(0,0,w,h);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#14101a';g.font='bold 72px system-ui,sans-serif';g.fillText(big||'',w/2,235,w-100);
  g.fillStyle='#4a4352';g.font='34px system-ui,sans-serif';g.fillText(small||'',w/2,325,w-100);
  screenTex.needsUpdate=true;
}
const screenTex=new T.CanvasTexture(screenCanvas);screenTex.colorSpace=T.SRGBColorSpace;
screenTex.generateMipmaps=false;screenTex.minFilter=T.LinearFilter;   // no shrunken copies: they blur the film
screenTex.wrapS=T.RepeatWrapping;screenTex.repeat.x=-1;screenTex.offset.x=1;
const ang=2*Math.asin(SW/2/SR);
const screenMesh=new T.Mesh(new T.CylinderGeometry(SR,SR,SH,48,1,true,Math.PI-ang/2,ang),bas(0xffffff,{map:screenTex,side:T.BackSide,toneMapped:false,fog:false}));
screenMesh.position.set(0,SCY,SZ+SR);scene.add(screenMesh);
// plain black wall behind the screen, so the purple outer wall of the building does not show from inside the hall
{const w=new T.Mesh(new T.PlaneGeometry(HW*2,HH+.5),new T.MeshBasicMaterial({color:0x000000,fog:false}));w.position.set(0,HY+(HH-.5)/2,HZ1+OZ+.05);scene.add(w)}

screenText('KRISHNA CINEMA','Take your seat');
// warm light in the hall (bright before the movie starts so customers can clearly see seats, speakers, walls & Balcony)
const fullLight=new T.AmbientLight(0xffe6cc,0);scene.add(fullLight);
const hallLights=[
  [warm(0,TOP+5.2,(BF+BB)/2,2.2,44,0xfff0d4),2.2],
  [warm(-12,TOP+4.8,(BF+BB)/2,1.5,38,0xffe8c2),1.5],
  [warm(12,TOP+4.8,(BF+BB)/2,1.5,38,0xffe8c2),1.5],
  [warm(0,7+HY,-48+OZ,2.0,54,0xfff0d4),2.0],
  [warm(0,7+HY,-66+OZ,1.8,54,0xfff0d4),1.8],
  [warm(0,HY+4.8,-34+OZ,1.7,38,0xffe8c2),1.7],
  ...[-12,12].flatMap(x=>[[warm(x,7+HY,-52+OZ,1.45,44,0xffebd0),1.45],[warm(x,7+HY,-68+OZ,1.35,44,0xffebd0),1.35]])
];
// the stairway to the balcony is softly lit
[[-27,5],[-40,9.5],[-53,15]].forEach(([z,y])=>warm((SS.x0+SS.x1)/2,y,z,.42,14,0xffc98a));
warm(17,4.5,-27,.38,18,0xffc98a);
// a few warm lights climb the stairs with you
[.15,.5,.85].forEach(t=>warm(0,t*HY+3.2,ST.z0-t*ST.n*ST.td,1.1,15,0xffc98a));
// chair blocks stop you; you step in from the gap in front or behind
Object.keys(ALLZ).forEach(row=>BLOCKS.forEach(([a,b])=>add(stop,a,b,ALLZ[row]-.42,ALLZ[row]+.52,-1e9,HY+3)));
// the raised areas beside the stairs: walk on them, the new chair rows stop you
[-1,1].forEach(sd=>add(walk,sd>0?ST.w/2+.1:-HW+.6,sd>0?HW-.6:-ST.w/2-.1,ST.zE,-34.8));
Object.values(hallRoom.PLATZ).forEach(z=>BLOCKS.slice(1).forEach(([a,b])=>add(stop,a,b,z-.42,z+.52,-1e9,HY+3)));
// Solid collision on Dress Circle Q–T brass & smoked-glass balustrade grills beside the center stairs
[-1,1].forEach(sd=>add(stop,sd*2.6-.14,sd*2.6+.14,ST.zE+1.3,-34.0,-1e9,HY+3));
// the balcony: its chairs and the deck you walk on; you come in by the door in the right wall
hallRoom.BALZ.forEach(z=>BLOCKS.forEach(([a,b])=>add(stop,a,b,z-.42,z+.52,TOPLO)));
add(walk,-HW+.6,HW-.6,BF+.65,BB-.35,TOPLO);   // the whole balcony deck (padded cleanly inside front brass rail & back wall)
// the stairway beside the hall: through the lobby door, up the steps, across the landing and in through the balcony door
add(walk,11.0,12.8,LDZ-LDW/2+.2,LDZ+LDW/2-.2);
const stairStop=add(stop,11.0,12.8,LDZ-LDW/2,LDZ+LDW/2);   // shut for every ticket but a balcony one
// Balcony Stairs door (styled like the Projector Room door): opens inward, hinged on the left, only for a Balcony ticket
const balStairTex=canvasTex(512,640,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#22090e');gr.addColorStop(.5,'#45141e');gr.addColorStop(1,'#1e080c');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  [[40,34,w-80,350],[40,414,w-80,192]].forEach(([x,y,pw,ph])=>{g.fillStyle='rgba(0,0,0,.38)';g.fillRect(x,y,pw,ph);g.strokeStyle='#e0b45a';g.lineWidth=6;g.strokeRect(x+10,y+10,pw-20,ph-20);g.strokeStyle='rgba(246,216,142,.4)';g.lineWidth=2;g.strokeRect(x+22,y+22,pw-44,ph-44)});
  g.fillStyle='rgba(255,212,128,.28)';g.beginPath();g.arc(w/2,160,78,0,7);g.fill();g.strokeStyle='#e8be6c';g.lineWidth=10;g.stroke();
  g.fillStyle='#14080f';g.fillRect(100,278,w-200,66);g.strokeStyle='#e0b45a';g.lineWidth=3;g.strokeRect(100,278,w-200,66);
  g.textAlign='center';g.fillStyle='#f6da95';g.font='700 34px Georgia,serif';g.fillText('BALCONY',w/2,323);
});
const balStairDoor=new T.Group();balStairDoor.position.set(12.2,0,dB+.04);
{const gold=lam(0xc9a24a),m=(o,y,z,x)=>box(o[0],o[1],o[2],gold,x||0,y,z,balStairDoor);
 box(.14,LDH-.06,LDW-.08,lam(0xffffff,{map:balStairTex}),0,(LDH-.06)/2,(LDW-.08)/2,balStairDoor);
 m([.18,.36,LDW-.18],.22,(LDW-.08)/2);
 [-.14,.14].forEach(x=>m([.08,1.05,.09],1.65,LDW-.45,x));
 [.7,1.75,2.8].forEach(y=>m([.18,.2,.1],y,.06));}
scene.add(balStairDoor);
const balStairShut=add(stop,11.95,12.45,dB,dA,-1e9,3.5),balStairLeaf=add(stop,12.2,12.2+LDW-.08,dB-.06,dB+.14,-1e9,3.5);
balStairLeaf.on=false;
let balStairOpen=0;
window.__tickStairDoor=dt=>{
  const near=P.y<2&&Math.abs(P.x-12)<3.6&&Math.abs(P.z-LDZ)<2.6,may=!stairStop.on||P.x>12.3;
  balStairOpen+=((near&&may?1:0)-balStairOpen)*(1-Math.exp(-9*dt));
  balStairDoor.rotation.y=balStairOpen*1.55;
  balStairShut.on=balStairOpen<.85;balStairLeaf.on=balStairOpen>.85;
};
add(walk,12.8,SS.x1-.3,SS.z0+.05,SS.zN-.4);                 // the corridor from the lobby door
add(walk,SS.x0+.2,SS.x1-.3,SS.zB+.4,SS.z0+.3);              // the steps and the landing
add(walk,HW-.8,SS.x0+.3,SS.doorZ-SS.doorW/2+.15,SS.doorZ+SS.doorW/2-.15,TOPLO);   // the balcony door
const balStop=add(stop,HW-.8,SS.x0+.3,SS.doorZ-SS.doorW/2,SS.doorZ+SS.doorW/2,TOPLO);   // shut until the doorman opens it
add(stop,BDR.man.position.x-.4,BDR.man.position.x+.4,BDR.man.position.z-.4,BDR.man.position.z+.4,TOPLO);   // where he stands
add(walk,-HW+.6,HW-.6,HZ1+OZ+4.0,ST.zE,-1e9,TOPLO);         // the hall floor + climbable angled screen slope (curved screen guard in free() stops clipping)
add(walk,-ST.w/2+.1,ST.w/2-.1,ST.zE,-33.2); // the door and the 16 steps
add(walk,-ST.w/2-.2,ST.w/2+.2,ST.zE,ST.zE+1.3,HY-1,TOPLO);   // head of the stairs: step straight across to the Dress Circle on either side
// ---- the exits ----
const gapW=XS.doorW/2-.15;
// Balcony: deck -> door -> landing -> stairs -> ground passage -> front door -> street
add(walk,-XS.x0-.3,-XS.hw+.8,XS.balZ-gapW,XS.balZ+gapW,TOPLO);
add(walk,-XS.x1+.3,-XS.x0-.2,XS.zB+.4,XS.zE,TOPLO);
add(walk,-XS.x1+.3,-XS.x0-.3,XS.zE-.1,-14.5);
add(walk,XS.balOutX-1.2,XS.balOutX+1.2,-15,-13);
add(walk,-25,-12.6,-13.3,8);add(walk,-12.7,-11.2,2,8);
// Dress Circle: hall floor -> door -> landing -> stairs -> side door -> lane -> street
add(walk,XS.hw-.8,XS.x0+.3,XS.dcZ-gapW,XS.dcZ+gapW,HY-1,HY+2);
add(walk,XS.x0+.2,XS.x1-.3,XS.dcTop-.1,XS.dcZ+1.9,HY-1,HY+2);
add(walk,XS.x0+.2,XS.x1-.3,XS.dcEnd+.4,XS.dcTop,-1e9,HY+2);
add(walk,XS.x1-.4,27.8,XS.dcOutZ-1.35,XS.dcOutZ+1.35,-1e9,2);
add(walk,26.8,35.4,XS.dcOutZ-3,8,-1e9,2);add(walk,11.2,27.8,2,8,-1e9,2);
// Full walkable compound yard & front street cleanly inside the extended compound walls (ground level only)
add(walk,-37.6,-26.9,-106.8,33.2,-1e9,2);     // left courtyard & side lane all the way to front wall
add(walk,26.9,37.6,-106.8,33.2,-1e9,2);       // right courtyard & side lane all the way to front wall
add(walk,-37.6,37.6,-106.8,FZ-BL-1.4,-1e9,2); // rear courtyard behind the sealed rear wall
add(walk,-37.6,37.6,2.0,33.2,-1e9,2);         // full front tiled plaza connecting red carpet + both exit gates
add(walk,-27.4,-12.0,-13.0,8,-1e9,2);         // balcony exit front apron connecting to left yard & gate
add(walk,12.0,26.9,-13.0,8,-1e9,2);           // dress circle front apron seamlessly filled to gate
// pavement and lamps along the two ways out
{const pave=lam(0x4a4252);
 box(12.4,.05,21.5,pave,-18.8,.02,-2.6);box(3.8,.05,8-XS.dcOutZ+3,pave,29,.02,(8+XS.dcOutZ-3)/2);box(20,.05,6,pave,21,.015,5);
 [[-24,-4],[-14,4],[30.6,-70],[30.6,-42],[30.6,-16],[20,7]].forEach(([x,z])=>lampPost(x,z));
 warm(-18,5,-6,1,22);warm(30,5,-78,1,22);warm(30,5,-30,1,30);}
// lights on the exit stairs
warm(-22.4,TOP+3,XS.balZ,1,18,0xcfffe0);warm(-22.4,11,-36,1,20,0xcfffe0);warm(-22.4,4.5,-20,.9,18,0xcfffe0);
warm(22.4,HY+3.5,XS.dcZ-4,1,18,0xcfffe0);warm(22.4,4.5,XS.dcOutZ,1,18,0xcfffe0);
// the exit doors: they swing open when you come up to them. The street doors only open from inside, so nobody gets in that way.
const exitDoors=[
  {d:EX.balIn,x:-XS.hw,z:XS.balZ,y:TOP,stop:add(stop,-XS.x0-.1,-XS.hw+.4,XS.balZ-1.1,XS.balZ+1.1,TOPLO),near:()=>state.doorChecked},
  {d:EX.dcIn,x:XS.hw,z:XS.dcZ,y:XS.dcY,stop:add(stop,XS.hw-.4,XS.x0+.1,XS.dcZ-1.1,XS.dcZ+1.1,HY-1,HY+2),near:()=>state.doorChecked},
  {d:EX.balOut,x:XS.balOutX,z:-14,y:0,stop:add(stop,XS.balOutX-1.5,XS.balOutX+1.5,-14.4,-13.6,-1e9,2),near:()=>P.z<-14},
  {d:EX.dcOut,x:26,z:XS.dcOutZ,y:0,stop:add(stop,25.6,26.4,XS.dcOutZ-1.5,XS.dcOutZ+1.5,-1e9,2),near:()=>P.x<26}
];
exitDoors.forEach(e=>e.open=0);
// an opened door is solid too: nobody walks through its panel
exitDoors.forEach(e=>{
  const g=e.d.g,w=e.d===EX.balIn||e.d===EX.dcIn?XS.doorW:3,a=e.d.closed+e.d.swing,x=g.position.x,z=g.position.z,x2=x+w*Math.cos(a),z2=z-w*Math.sin(a);
  e.leaf=add(stop,Math.min(x,x2)-.09,Math.max(x,x2)+.09,Math.min(z,z2)-.09,Math.max(z,z2)+.09,g.position.y-1,g.position.y+1.5);
  e.leaf.on=false;e.leaf.leaf=true;
});
function moveExitDoors(dt){
  exitDoors.forEach(e=>{
    const d=Math.hypot(P.x-e.x,P.z-e.z),want=d<3.4&&Math.abs(P.y-e.y)<1.6&&(e.near()||(e.open>.9&&d<1.8))?1:0;
    if(want&&e.open===0)creak();
    e.open=Math.max(0,Math.min(1,e.open+(want?1.3:-1)*dt));
    e.d.g.rotation.y=e.d.closed+e.d.swing*ease(e.open);
    e.stop.on=e.open<.7;
    e.leaf.on=e.open>.9;
  });
}

// ---------- "support us" QR boards (lib/support.js) ----------
try{
  const roofZ=-53.8;   // the middle of the rooftop terrace
  window.buildSupport(T,scene,{root,cvs,cam,man:man.g,
    can:()=>!state.locked&&!state.done&&modal.style.display!=='flex',
    lock:v=>{const w=state.locked;state.locked=v;if(v)keys.up=keys.down=keys.left=keys.right=0;return w},
    places:[
      // Balcony exit and Dress Circle exit: on the landing wall, facing you as you come out of the door
      {title:'Liked the show? Support us',x:-XS.x1+.16,y:TOP+2.15,z:XS.balZ-.6,ry:Math.PI/2},
      {title:'Liked the show? Support us',x:XS.x1-.16,y:XS.dcY+2.15,z:XS.dcZ,ry:-Math.PI/2},
      {title:'Support Krishna Cinema',x:0,y:ROOF_Y+2.35,z:roofZ,ry:0,stand:ROOF_Y+.14,both:true},
      {title:'Extra support is welcome',x:-4.5,y:1.5,z:-21.2,ry:0,stand:0}
    ]});
  add(stop,-1.3,1.3,roofZ-.2,roofZ+.2,ROOF_Y-1.4);
  add(stop,-5.3,-3.7,-21.4,-21.0,-1e9,2);
}catch(err){console.error('support',err)}

const mk={a:new T.Mesh(new T.ConeGeometry(.22,.5,4),bas(0x4dff9a)),l:warm(0,1.4+HY,-60+OZ,0,7,0x4dff9a)};
mk.a.rotation.x=Math.PI;mk.a.visible=false;scene.add(mk.a);
// ---------- the film on the screen while you walk about ----------
const filmLoaded=()=>{const vid=$('video');return !!(vid&&vid.getAttribute('src'))};
function togglePlay(){const vid=$('video');if(!filmLoaded())return;if(vid.paused)vid.play().catch(()=>{});else vid.pause()}
function syncPlayBtn(){const vid=$('video'),b=$('wplay');if(!b||!vid)return;b.textContent=vid.paused?'\u25B6 Play film':'\u23F8 Pause film'}
let filmOn=false,filmKey='';
// copies the current picture of the film onto the screen of this hall (black bars where the shapes differ)
let filmAt=0,vidTex=null,vidTexKey='';
function screenMap(t){if(screenMesh.material.map!==t){screenMesh.material.map=t;screenMesh.material.needsUpdate=true}}
function dropVidTex(){screenMap(screenTex);if(vidTex){vidTex.dispose();vidTex=null;vidTexKey=''}}
function paintFilm(){
  const vid=$('video');
  if(onBreak&&filmLoaded()){   // interval: the same card as the film view, on this hall's screen
    dropVidTex();filmOn=true;filmKey='';
    const W=screenCanvas.width,H=screenCanvas.height,h=W*poster.height/poster.width;
    sg.setTransform(1,0,0,1,0,0);sg.fillStyle='#000';sg.fillRect(0,0,W,H);sg.drawImage(poster,0,(H-h)/2,W,h);
    screenTex.needsUpdate=true;return;
  }
  let ok=typeof hasFrame!=='undefined'&&hasFrame&&vid&&vid.readyState>=2;
  if(ok){
    const src=(typeof vsrc!=='undefined'&&vsrc)||vid,sw=src.videoWidth||src.width,sh=src.videoHeight||src.height;
    if(!sw||!sh)ok=false;
    else if(src===vid&&T.VideoTexture&&Math.max(sw,sh)<=ren.capabilities.maxTextureSize){
      const k=vid.src+':'+sw+'x'+sh;
      if(k!==vidTexKey){dropVidTex();vidTexKey=k;vidTex=new T.VideoTexture(vid);vidTex.colorSpace=T.SRGBColorSpace;vidTex.generateMipmaps=false;vidTex.minFilter=vidTex.magFilter=T.LinearFilter;vidTex.needsUpdate=true}
      // same trimming as before, done by choosing which part of the picture the screen shows (mirrored like screenTex)
      const c=typeof cropBox==='function'?cropBox():{x:0,y:0,w:1,h:1,as:sw/sh},sa=screenCanvas.width/screenCanvas.height;
      const w=c.w*Math.min(1,sa/c.as),h=c.h*Math.min(1,c.as/sa),x=c.x+(c.w-w)/2,y=c.y+(c.h-h)/2;
      vidTex.repeat.set(-w,h);vidTex.offset.set(x+w,1-y-h);
      screenMap(vidTex);filmOn=true;filmKey='';
    }
    else{
      dropVidTex();
      const key=(typeof vframe!=='undefined'?vframe:0)+':'+(vid.requestVideoFrameCallback&&typeof shownFrame!=='undefined'?shownFrame:vid.currentTime)+':'+src.width;
      if(!filmOn||key!==filmKey){   // one new picture for each new frame of the film
        filmKey=key;filmAt=performance.now();
        const c=typeof cropBox==='function'?cropBox():{x:0,y:0,w:1,h:1,as:sw/sh},W=screenCanvas.width,H=screenCanvas.height,sa=W/H;
        const dw=c.as>sa?H*c.as:W,dh=c.as>sa?H:W/c.as;   // fill the whole screen, trimming the edges of the picture
        sg.setTransform(1,0,0,1,0,0);sg.imageSmoothingQuality='high';
        sg.fillStyle='#000';sg.fillRect(0,0,W,H);
        sg.drawImage(src,c.x*sw,c.y*sh,c.w*sw,c.h*sh,(W-dw)/2,(H-dh)/2,dw,dh);
        screenTex.needsUpdate=true;
      }
      filmOn=true;
    }
  }
  // while the film skips or buffers it has no picture for a moment: keep the last one on the screen
  if(!ok&&filmOn&&!(filmLoaded()&&typeof hasFrame!=='undefined'&&hasFrame)){dropVidTex();filmOn=false;filmKey='';screenText('KRISHNA CINEMA','Press "Choose file" to start the film')}
}
// the sound follows the man: more echo towards the back, a little to one side when he is off centre
let soundAt=0;
function walkSound(){
  const t=performance.now();if(t-soundAt<150||typeof setHall!=='function'||!filmLoaded())return;soundAt=t;
  if(P.z>-35.2||inWing()||exitWing(P.x,P.z))return;   // in the lobby or on the stairs the sound stays as it was
  const rel=P.z-OZ+59.15;
  window.seatSound={echo:.6+clamp((rel+6.85)/14,0,1)*1.1,pan:clamp(-P.x/2.6*.25,-.45,.45)};
  setHall();
}
// ---------- ticket, hints, keys ----------
const state={pop:false,pops:0,popT:null,popCool:false,used:{},counterCool:false,ticket:null,stage:'walk',locked:false,seated:false,doorChecked:false,done:false};
window.ticketClass=()=>state.ticket&&state.ticket.cls;   // used by the Seat option (lib/view3d.js)
// switching to the other class: take out that ticket, if you have bought it
window.useTicket=cls=>{
  const t=state.tickets&&state.tickets[cls];if(!t)return false;
  state.ticket=t;$('wtix').textContent='\uD83C\uDFAB '+t.label+' \u00B7 '+t.id;
  return true;
};
const css=document.createElement('style');
css.textContent=`
#walk{position:fixed;inset:0;z-index:60;background:#000;transition:opacity .9s;font:14px Poppins,system-ui,sans-serif;color:#eee;user-select:none;-webkit-user-select:none}
#walk.out{opacity:0;pointer-events:none}
#walkcv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#walk .hint{position:absolute;top:18px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,rgba(28,16,32,.92),rgba(16,10,20,.92));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(227,186,95,.82);border-radius:16px;padding:11px 22px;color:#fff3d6;font:600 15px/1.35 system-ui,-apple-system,sans-serif;letter-spacing:.2px;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.52),0 0 18px rgba(227,186,95,.18);white-space:normal;max-width:min(92vw,560px);pointer-events:none;opacity:0;transition:opacity .35s ease;z-index:4}
#walk .hint:empty{display:none}
/* messages: a speech bubble that sits just above your avatar, with a pointer down to him or her */
body #walk #whint{zoom:1;left:50%;right:auto;top:auto;bottom:16px;transform:translateX(-50%);width:max-content;box-sizing:border-box;max-width:min(calc(640px * var(--k,1)),calc(100vw - 24px));background:rgba(14,9,18,.88);color:#fff3d6;border:1px solid rgba(227,186,95,.75);border-radius:10px;padding:8px 18px;font:600 calc(14.5px * var(--k,1))/1.35 system-ui,-apple-system,sans-serif;text-align:center;white-space:normal;box-shadow:0 6px 16px rgba(0,0,0,.4);pointer-events:none;z-index:6;transition:opacity .25s}
body #walk #whint:empty{display:none}
body #walk #whint::before{background:#e3ba5f;box-shadow:none}
@media (hover:none){body #walk #whint{bottom:182px}}
#walk .hint::before{content:'';display:inline-block;width:7px;height:7px;margin-right:9px;vertical-align:middle;border-radius:50%;background:#e3ba5f;box-shadow:0 0 8px rgba(227,186,95,.9)}
#walk .skip{position:absolute;top:14px;right:14px;z-index:3}
#walk .wview{position:absolute;top:92px;left:14px;z-index:3}
#walk .wplay{position:absolute;top:56px;right:14px;z-index:3;display:none}
#walk .tix{position:absolute;left:14px;top:14px;background:rgba(16,12,20,.82);border:1px solid #c9a24a;color:#f4d38c;border-radius:8px;padding:6px 10px;display:none}
#walk .keys{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);color:#b9b0c4;background:rgba(16,12,20,.6);border-radius:8px;padding:6px 12px;pointer-events:none;white-space:nowrap}
#walk .pad{position:absolute;right:16px;bottom:16px;display:none;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,56px);gap:6px}
#walk .pad button{font-size:22px;padding:0;background:rgba(40,32,46,.8)}
@media (hover:none){#walk .pad{display:grid}#walk .keys{display:none}}
#walk .modal{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(3,3,8,.55);z-index:2}
#walk .card{width:min(420px,94vw);max-height:94vh;overflow:auto;background:rgba(20,15,24,.97);border:1px solid #c9a24a;border-radius:16px;padding:20px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#walk .card h2{margin:0 0 4px;font:700 22px Georgia,serif;color:#f4d38c}
#walk .card p{margin:6px 0;color:#cfc6d8}
#walk .cls{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;margin:10px 0 0;padding:12px 10px}
#walk .cls:disabled{opacity:.38;cursor:not-allowed;filter:grayscale(.8)}
#walk .cls b{font:700 20px Georgia,serif;color:#f4d38c}
#walk .cls span{font-size:12px;color:#b9b0c4}
#walk .cls em{font:700 26px Georgia,serif;font-style:normal;color:#fff}
#walk .ticket .cname{font:700 24px Georgia,serif;letter-spacing:.06em;color:#a3162a;margin-top:6px}
#walk .price{font:700 44px Georgia,serif;color:#fff;margin:10px 0}
#walk .price small{font-size:16px;color:#b9b0c4;font-weight:400}
#walk .go{background:#a3162a;border-color:#c42a40;font-size:16px;padding:10px 22px;margin-top:10px}
#walk .go[disabled]{opacity:.45;cursor:not-allowed}
#walk .scr{letter-spacing:.4em;font-size:10px;color:#b9a77d;border-top:3px solid #b9a77d;border-radius:50% 50% 0 0/10px 10px 0 0;padding-top:6px;margin:10px 0 8px}
#walk .grid{display:grid;grid-template-columns:18px repeat(5,1fr);gap:6px;align-items:center}
#walk .grid button{padding:9px 0;font-size:13px}
#walk .grid button.taken{background:#17131a;color:#5b5262;border-color:#2a232e;cursor:not-allowed;text-decoration:line-through}
#walk .grid button.mine{background:#e0b45a;border-color:#f4d38c;color:#1a1208}
#walk .grid span{color:#b9b0c4}
#walk .card.wide{width:min(940px,96vw);display:flex;flex-direction:column;overflow:hidden}
#walk .card.wide>*{flex:none}
#walk .card.wide .seatwrap{flex:1 1 auto;min-height:120px;overflow:auto}
#walk .pop{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:12px;background:#1d1523;border:1px solid #e0b45a;border-radius:14px;padding:10px 12px 10px 16px;box-shadow:0 12px 40px rgba(0,0,0,.7);width:max-content;max-width:94vw}
#walk .pop .pi{display:flex;flex-direction:column;text-align:left}
#walk .pop .pi b{font:700 20px Georgia,serif;color:#f4d38c}
#walk .pop .pi span{font-size:12px;color:#b9b0c4}
#walk .pop .go{margin:0;padding:10px 18px}
#walk .pop .px{padding:6px 10px}
#walk .payfoot{border-top:1px solid #44394a;margin-top:6px;padding-top:4px}
#walk .backbar{text-align:left;margin:-6px 0 6px}
#walk .back{background:#2a232e;border:1px solid #c9a24a;color:#f4d38c;border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer}
#walk .back:hover{background:#3a303f}
#walk .seatwrap{overflow-x:auto;text-align:center;padding:2px 0 6px}
#walk .seatrows{display:inline-block;text-align:left}
#walk .srow{display:flex;align-items:center;gap:6px;margin:3px 0}
#walk .sline{display:flex;align-items:center}
#walk .rl{width:16px;text-align:center;font-weight:700;color:#f4d38c;font-size:13px}
#walk .sline button{width:26px;height:28px;margin:2px;padding:0;font-size:11px;flex:none}
#walk .sline button.taken{background:#17131a;color:#5b5262;border-color:#2a232e;cursor:not-allowed;text-decoration:line-through}
#walk .sline button.mine{background:#e0b45a;border-color:#f4d38c;color:#1a1208}
#walk .sline i.gap{display:block;height:28px;flex:none}
#walk .sline i.stairs{border:1px dashed #44394a;border-radius:6px;background:repeating-linear-gradient(135deg,#1b1520 0 6px,#251c2b 6px 12px);color:#7d7288;font:700 10px Poppins,system-ui;font-style:normal;letter-spacing:.3em;line-height:28px;text-align:center}
#walk .sec{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#b9a77d;margin:10px 0 2px 22px}
#walk .cnt{font-size:13px;color:#f4d38c;margin:2px 0}
#walk .swipe{display:none;font-size:11px;color:#8d8298;margin:2px 0}
@media(max-width:760px){#walk .swipe{display:block}}
#walk .legend{display:flex;gap:14px;justify-content:center;font-size:12px;color:#b9b0c4;margin:8px 0}
#walk .legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;background:#2a232e;border:1px solid #44394a}
#walk .legend i.m{background:#e0b45a}#walk .legend i.t{background:#17131a}
#walk .sline button.best:not(.taken):not(.mine){background:#0f766e;border-color:#5eead4;color:#fff}
#walk .legend i.b{background:#0f766e;border-color:#5eead4}
#walk .bestnote{border:1px solid #5eead4;background:rgba(15,118,110,.25);border-radius:10px;padding:8px 12px;color:#ccfbf1;font-size:13px}
#walk .demo{font-size:11px;color:#8d8496}
#walk .spin{width:38px;height:38px;border:4px solid #44394a;border-top-color:#e0b45a;border-radius:50%;margin:16px auto;animation:wspin .8s linear infinite}
@keyframes wspin{to{transform:rotate(360deg)}}
#walk .ticket{position:relative;display:flex;background:linear-gradient(135deg,#fbf2dc 0%,#f0e1be 100%);color:#23140e;border-radius:10px;overflow:visible;text-align:left;margin:14px 0;font-family:Georgia,"Times New Roman",serif;border:2px solid #c9963b;box-shadow:0 12px 32px rgba(0,0,0,.65),inset 0 0 0 4px rgba(163,22,42,.12)}
#walk .ticket::before,#walk .ticket::after{content:"";position:absolute;right:92px;width:22px;height:22px;border-radius:50%;background:#140f18;border:2px solid #c9963b;z-index:2}
#walk .ticket::before{top:-13px;clip-path:inset(50% 0 0 0)}
#walk .ticket::after{bottom:-13px;clip-path:inset(0 0 50% 0)}
#walk .ticket .l{flex:1;padding:0;overflow:hidden;border-radius:8px 0 0 8px}
#walk .ticket .top{background:linear-gradient(90deg,#7c1020 0%,#a3162a 55%,#7c1020 100%);color:#fbe7b5;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #d4a64a;letter-spacing:.12em}
#walk .ticket .top b{font-size:13px;font-weight:700;color:#ffe6a3}
#walk .ticket .top em{font-style:normal;font-size:9px;font-family:Poppins,system-ui,sans-serif;letter-spacing:.16em;color:#f5d896;border:1px solid rgba(255,230,163,.5);padding:2px 6px;border-radius:3px}
#walk .ticket .body{padding:11px 14px 12px}
#walk .ticket .cname{font:700 18px Georgia,serif;letter-spacing:.1em;color:#8e1224;margin:0 0 8px}
#walk .ticket .meta{display:flex;gap:14px;border-top:1px dashed #b9995a;border-bottom:1px dashed #b9995a;padding:7px 0;margin-bottom:8px}
#walk .ticket .meta div{display:flex;flex-direction:column}
#walk .ticket .meta small{font:700 9px Poppins,system-ui,sans-serif;letter-spacing:.14em;color:#7a6140;text-transform:uppercase}
#walk .ticket .meta strong{font:700 20px Georgia,serif;color:#1e110c;line-height:1.15}
#walk .ticket .meta .sbig{font-size:26px;color:#a3162a}
#walk .ticket .foot{display:flex;justify-content:space-between;font:600 10.5px Poppins,system-ui,sans-serif;color:#5a4632;letter-spacing:.04em}
#walk .ticket .r{width:104px;flex:none;border-left:2px dashed #9d7e42;background:rgba(163,22,42,.06);border-radius:0 8px 8px 0;padding:10px 8px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}
#walk .ticket .r .admit{font:800 10px Poppins,system-ui,sans-serif;letter-spacing:.2em;color:#8e1224;border:1.5px solid #8e1224;padding:2px 6px;border-radius:3px}
#walk .ticket .r .bc{width:82%;height:46px;background:repeating-linear-gradient(90deg,#1d120c 0 2px,transparent 2px 4px,#1d120c 4px 5px,transparent 5px 8px,#1d120c 8px 11px,transparent 11px 13px)}
#walk .ticket .r .sn{font:700 10px ui-monospace,monospace;color:#4a392a;letter-spacing:.08em}
#walk .ticket .r .stseat{font:700 14px Georgia,serif;color:#8e1224}
#walk .stand{position:absolute;left:50%;bottom:128px;transform:translateX(-50%);display:none;z-index:2;font-size:16px;padding:10px 22px}
#walk .big{position:absolute;left:50%;bottom:70px;transform:translateX(-50%);display:none;z-index:2;font-size:18px;padding:12px 28px}
`;
document.head.appendChild(css);
root.insertAdjacentHTML('beforeend',`
<div class="hint" id="whint"></div>
<button class="skip" id="wskip">Skip intro \u23ED</button>
<button class="wview" id="wview">\uD83D\uDC41 My eyes</button>
<button class="wplay" id="wplay">\u23F8 Pause film</button>
<div class="tix" id="wtix"></div>
<div class="tix" id="wpop" style="top:52px"></div>
<div class="keys">\u2191 walk &nbsp; \u2190 \u2192 turn &nbsp; \u2193 step back &nbsp; drag mouse: look around</div>
<div class="pad"><span></span><button data-k="up">\u25B2</button><span></span><button data-k="left">\u25C0</button><button data-k="down">\u25BC</button><button data-k="right">\u25B6</button></div>
<button class="stand" id="wsit" style="bottom:128px">\uD83E\uDE91 Sit here</button>
<button class="stand" id="weat" style="left:50%;top:auto;bottom:88px;transform:translateX(-50%);display:none;padding:9px 18px;border-radius:999px;border:1.5px solid #e3ba5f;background:rgba(18,11,24,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff2d0;font:700 14px/1.1 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.45),0 0 14px rgba(227,186,95,.28);white-space:nowrap;letter-spacing:.2px;transition:box-shadow .18s ease,background .18s ease">\uD83C\uDF7F Eat popcorn</button>
<button class="stand" id="wstand">\u2B06 Stand up</button>
<label id="wzoomrow" style="position:absolute;right:14px;top:100px;z-index:3;display:none;gap:6px;align-items:center">Zoom <input id="wzoom" type="range" min="1" max="4" step="0.05" value="1"></label>
<button class="main big" id="wfile">\uD83C\uDFAC Choose file</button>
<div class="modal" id="wmodal"><div class="card" id="wcard"></div></div>`);
const myBucket=makeBucket();man.armL.add(myBucket);myBucket.position.set(0,-.62,.12);myBucket.visible=false;

// ---- the girl avatar: takes the boy's place in the same object, so walking, sitting and popcorn work as before ----
function becomeGirl(){
  const n=person({shirt:0xd6336c,pants:0xf1e4c8,hair:0x15100e,skin:0xf0bfa0}),g=n.g;
  const hairM=lam(0x15100e),gold=lam(0xe0b45a),kurti=lam(0xe63676,{emissive:0x6e0e34,emissiveIntensity:.28}),sash=lam(0x6a2c91);
  // Match torso, shoulders & sleeves to the exact same vibrant rose-pink as her skirt
  g.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material.color.getHex()===0xd6336c)o.material=kurti});
  const add=(geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);g.add(q);return q};
  add(new T.SphereGeometry(.18,18,14),hairM,0,1.64,-.075).scale.set(1.02,1.1,.8);
  add(new T.CylinderGeometry(.13,.07,.46,14),hairM,0,1.4,-.19).scale.set(1.2,1,.6);      // long hair
  [-.15,.15].forEach(x=>add(new T.SphereGeometry(.07,10,10),hairM,x,1.6,-.03).scale.set(.6,1.7,1));
  [-.163,.163].forEach(x=>add(new T.SphereGeometry(.022,8,8),gold,x,1.56,.01));           // earrings
  add(new T.SphereGeometry(.009,6,6),lam(0xb00020),0,1.69,.157);                          // bindi
  add(new T.CylinderGeometry(.225,.34,.42,20,1,true),kurti,0,.7,0).scale.set(1.05,1,.75);  // the flare of her kurti
  add(new T.CylinderGeometry(.342,.346,.035,20,1,true),gold,0,.5,0).scale.set(1.05,1,.75);
  add(new T.BoxGeometry(.09,.72,.02),sash,0,1.14,.17).rotation.z=.6;                       // dupatta
  kurti.side=T.DoubleSide;gold.side=T.DoubleSide;
  n.armL.add(myBucket);
  // her pants stay under the dress: the upper legs match the kurti, and she takes shorter steps
  [n.legL,n.legR].forEach(l=>{l.children[0].material=kurti;l.userData.swing=.36});
  blackHair(g,[0x15100e]);
  man.g.clear();[...g.children].forEach(c=>man.g.add(c));scene.remove(g);
  Object.assign(man,{head:n.head,legL:n.legL,legR:n.legR,armL:n.armL,armR:n.armR});
}
// ---- on the red carpet, before anything else: boy or girl, and a name ----
function chooseAvatar(){
  state.choosing=true;state.locked=true;modal.style.display='flex';
  // step 1: Men or Women, step 2: a name, step 3: Start
  const face=girl=>`<svg viewBox="0 0 80 96" width="84" height="100" aria-hidden="true">
    ${girl?'<path d="M22 30Q22 6 40 6T58 30L62 62H18Z" fill="#15100e"/>':''}
    <path d="M${girl?'24 52H56L64 96H16Z':'18 58Q40 44 62 58V96H18Z'}" fill="${girl?'#d6336c':'#f2b632'}"/>
    <circle cx="40" cy="30" r="17" fill="${girl?'#f0bfa0':'#d9a47a'}"/>
    <path d="${girl?'M23 28Q26 10 40 11T57 28Q46 25 40 16Q34 25 23 28Z':'M22 29Q20 9 40 9T58 29Q50 17 36 20Q26 21 22 29Z'}" fill="#15100e"/>
    <circle cx="34" cy="31" r="2" fill="#23140e"/><circle cx="46" cy="31" r="2" fill="#23140e"/><path d="M34 39Q40 43 46 39" stroke="#8e3b2a" stroke-width="2" fill="none"/>
    ${girl?'<circle cx="40" cy="23" r="1.6" fill="#b00020"/><path d="M27 54L55 96H44L22 62Z" fill="#6a2c91"/>':''}</svg>`;
  const opt=(id,girl,label)=>`<button type="button" class="avopt" id="${id}" aria-pressed="false">${face(girl)}<b>${label}</b></button>`;
  card.innerHTML=`<style>
    #wcard .avtop{font:700 11px Poppins,system-ui;letter-spacing:.35em;color:#c9a24a}
    #wcard .avtitle{font:700 28px Georgia,serif;color:#ffe6a8;margin:6px 0 4px}
    #wcard .avstep{font:600 13px Poppins,system-ui;color:#b9b0c4;margin:16px 0 8px;text-align:left}
    #wcard .avrow{display:flex;gap:12px}
    #wcard .avopt{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 8px;border-radius:14px;border:2px solid #4a3a52;background:linear-gradient(180deg,#2a1830,#14091a);color:#ffe6a8;font:700 16px Poppins,system-ui;cursor:pointer}
    #wcard .avopt.on{border-color:#e0b45a;background:linear-gradient(180deg,#5a1426,#24070f);box-shadow:0 0 18px rgba(224,180,90,.45)}
    #wcard #avname{width:100%;box-sizing:border-box;padding:13px;border-radius:10px;border:1px solid #e0b45a;background:#14091a;color:#ffe6a8;font-size:16px;text-align:center}
    #wcard #avstart{width:100%;margin-top:16px;padding:13px;border-radius:10px;border:1px solid #ffe6a8;background:linear-gradient(180deg,#f4d38c,#c9963b);color:#23140e;font:800 17px Poppins,system-ui;letter-spacing:.12em;cursor:pointer}
    #wcard #avname:disabled,#wcard #avstart:disabled{opacity:.4;cursor:default}
    </style>
    <div class="avtop">\u2605 KRISHNA CINEMA \u2605</div><div class="avtitle">Create your avatar</div>
    <div class="avstep">1. Select your avatar</div><div class="avrow">${opt('avboy',false,'Men')}${opt('avgirl',true,'Women')}</div>
    <div class="avstep">2. Name your avatar</div><input id="avname" type="text" maxlength="20" placeholder="Choose Men or Women first" autocomplete="off" disabled>
    <button type="button" id="avstart" disabled>START</button>`;
  const name=$('avname'),start=$('avstart');let girl=null;
  const ready=()=>{start.disabled=girl===null||!name.value.trim()};
  const select=g=>{
    girl=g;[['avboy',false],['avgirl',true]].forEach(([id,v])=>{$(id).classList.toggle('on',v===g);$(id).setAttribute('aria-pressed',String(v===g))});
    name.disabled=false;name.placeholder='Type a name';name.focus();ready();
  };
  const go=()=>{
    if(start.disabled)return;
    avName=name.value.trim();
    avGirl=girl;window.AVATAR_GIRL=girl;if(girl)becomeGirl();
    state.choosing=false;state.locked=false;modal.style.display='none';
    said=null;say('Welcome to Krishna Cinema');
  };
  $('avboy').onclick=()=>select(false);$('avgirl').onclick=()=>select(true);
  name.addEventListener('input',ready);
  name.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go()});
  start.onclick=go;
}
// eating: click "Eat popcorn" and he eats slowly, a handful at a time; the bucket takes 10 to 15 seconds to empty
const kernels=myBucket.children.slice(1);
// the eating arm: a straight arm cannot reach the mouth, so while eating a jointed one (with an elbow) takes its place
let eatRig=null;
function eatArm(lift){
  if(!eatRig){
    const [sleeve,hand]=man.armR.children,g=new T.Group(),seg=()=>new T.Mesh(new T.CylinderGeometry(.052,.062,.3,12),sleeve.material);
    eatRig={g,up:seg(),fore:seg(),elbow:new T.Mesh(new T.SphereGeometry(.062,12,8),sleeve.material),
      hand:new T.Mesh(new T.SphereGeometry(.068,12,8),hand.material),corn:new T.Mesh(new T.SphereGeometry(.035,8,6),lam(0xfff1c4))};
    g.add(eatRig.up,eatRig.fore,eatRig.elbow,eatRig.hand,eatRig.corn);man.g.add(g);
    const slv=man.armR.children.find((c,i)=>i>1&&c.geometry.type==='CylinderGeometry');   // his short polo sleeve
    if(slv){const q=new T.Mesh(new T.CylinderGeometry(.072,.082,.24,12),slv.material);q.position.y=-.05;eatRig.up.add(q)}
  }
  const r=eatRig,S=new T.Vector3(.315,1.38,0),H=new T.Vector3(.03,1.2,.38).lerp(new T.Vector3(.02,1.555,.215),lift);   // bucket -> mouth
  const d=H.clone().sub(S),len=Math.min(.599,d.length());d.normalize();H.copy(S).addScaledVector(d,len);
  const n=new T.Vector3(1,-.6,0);n.addScaledVector(d,-n.dot(d)).normalize();   // the elbow points out and down
  const E=S.clone().addScaledVector(d,len/2).addScaledVector(n,Math.sqrt(.09-len*len/4));
  [[r.up,S,E],[r.fore,E,H]].forEach(([m,a,b])=>{m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())});
  r.elbow.position.copy(E);r.hand.position.copy(H);r.corn.position.copy(H).add(new T.Vector3(-.045,.035,.01));r.corn.visible=lift>.05&&lift<.97;
  r.g.visible=true;man.armR.visible=false;
}
const eatArmOff=()=>{if(eatRig)eatRig.g.visible=false;man.armR.visible=true;man.armL.rotation.z=0};
const fillBucket=()=>kernels.forEach(k=>k.visible=true);
function startEating(){
  if(!state.pop||state.eat||state.popT!==null||modal.style.display==='flex')return;
  state.eat={t:0,dur:10+Math.random()*5,crunch:0};
}
$('weat').onclick=startEating;
const hint=$('whint'),modal=$('wmodal'),card=$('wcard');
let said=null;
// his or her name, chosen at the start: every message speaks to the avatar by name
let avName='',avGirl=false;
const named=t=>avName?avName+', '+t.replace(/^(Please|Walk|Your|You|Enjoy|Press|Buy|The|To|Go|Choose|Head|Follow|Take|Tap|Click|Sit|Stand|Show|Come|That|This|Now|Welcome)\b/,w=>w.toLowerCase()):t;
const say=t=>{if(t===said)return;said=t;hint.style.opacity=t?1:0;if(t)hint.textContent=named(t)};
new MutationObserver(()=>{
  if(!avName||!card.firstElementChild||card.querySelector('.avhello'))return;
  const p=document.createElement('p');p.className='avhello';p.style.cssText='margin:0 0 6px;font-weight:700;color:#ffe6a8';p.textContent=avName+',';card.prepend(p);
}).observe(card,{childList:true});

// a tiny sound or two
let actx=null;
const tone=(f,len,type,gain,when)=>{try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.value=gain||.05;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+(when||0);g.gain.setValueAtTime(gain||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);o.stop(t+len+.02)}catch(e){}};
const ding=()=>{tone(880,.5,'sine',.06);tone(1318,.7,'sine',.05,.12)};
const creak=()=>{tone(90,.9,'sawtooth',.03);tone(130,.9,'sawtooth',.02,.1)};

// ---------- the ticket window ----------
const PRICE={dress:0,balcony:0},CLASS={dress:'Dress Circle',balcony:'Balcony'};   // change the prices here
const rupee=n=>n?'\u20B9'+n:'FREE';
const BALROWS='JKLMNP'.split('');
// where a balcony seat is (row J is the front of the balcony)
const balconySeat=(row,col)=>SEATS.find(c=>c.row===row&&Math.abs(c.x-CX[col])<.01&&c.y>HY+1);
const CR=hallRoom.CLASSROWS,seatsOf=cls=>SEATS.filter(c=>CR[cls].includes(c.row));
const spotOf=(cls,id)=>{const c=SEATS.find(t=>t.id===id);return{spot:{x:c.x,z:c.z,y:c.y},seat:c}};
function counterFlow(opt){
  const skip=!!(opt&&opt.skip);   // opened from "Skip intro": after paying, the man goes straight to his seat and sits
  root.querySelector('.keys').style.display='none';   // reached the box office: no more arrow-key help
  state.locked=true;modal.style.display='flex';say('');
  let pick=null,cls=null;
  const step1=()=>{
    const again=!!state.ticket,dU=!!state.used.dress,bU=!!state.used.balcony;
    card.classList.remove('wide');card.innerHTML=`<h2>\uD83C\uDFAB Ticket counter</h2><p>Krishna Cinema \u00B7 ${again?'you have already used your '+(dU&&!bU?'Dress Circle':bU&&!dU?'Balcony':'')+' ticket':'choose your class'}</p>
      <button class="cls" id="c1" ${dU?'disabled':''}><b>Dress Circle</b><span>${dU?'Already used: not available':'Rows A to H and Q to T \u00B7 '+seatsOf('dress').length+' seats'}</span><em>${dU?'\u2014':rupee(PRICE.dress)}</em></button>
      <button class="cls" id="c2" ${bU?'disabled':''}><b>Balcony</b><span>${bU?'Already used: not available':'Up the stairs, rows J to P \u00B7 '+seatsOf('balcony').length+' seats'}</span><em>${bU?'\u2014':rupee(PRICE.balcony)}</em></button><p class="demo"><a href="#" id="cnot" style="color:#b9b0c4">${skip?'Keep walking instead':'Not now'}</a></p>`;
    if(!dU)$('c1').onclick=()=>step2('dress');if(!bU)$('c2').onclick=()=>step2('balcony');
    $('cnot').onclick=e=>{e.preventDefault();modal.style.display='none';state.locked=false;state.counterCool=true;if(state.stage==='buy')state.stage='walk'};
  };
  const step2=c=>{
    cls=c;pick=null;const price=PRICE[cls],name=CLASS[cls];
    const list=seatsOf(cls),free=list.filter(t=>!t.taken).length,U=30;   // U: width of one seat slot in px
    const rowsList=[...new Set(list.map(t=>t.row))].sort((p,q)=>list.find(t=>t.row===p).z-list.find(t=>t.row===q).z);
    let rows='',sec='';
    rowsList.forEach(r=>{
      const rs=list.filter(t=>t.row===r).sort((p,q)=>p.x-q.x);let line='',prev=null;
      rs.forEach(t=>{
        if(prev!==null){const gap=t.x-prev;if(gap>1.5)line+=`<i class="gap${gap>8?' stairs':''}" style="width:${Math.round((gap/1.3-1)*U)}px">${gap>8?'STAIRS':''}</i>`}
        line+=`<button data-id="${t.id}" title="Seat ${t.id}" class="${t.taken?'taken':cls==='balcony'&&'JK'.includes(r)?'best':''}" ${t.taken?'disabled':''}>${t.id.slice(1)}</button>`;prev=t.x;
      });
      const want=cls==='balcony'?'':rs.length<25?'Raised side areas beside the stairs':'Main hall';
      if(want&&want!==sec){rows+=`<div class="sec">${want}</div>`;sec=want}
      rows+=`<div class="srow"><span class="rl">${r}</span><div class="sline">${line}</div><span class="rl">${r}</span></div>`;
    });
    card.classList.add('wide');
    card.innerHTML=`<div class="backbar"><button class="back" id="gback2">\u2190 Change class</button></div><h2>${name} \u00B7 ${rupee(price)}</h2><p class="cnt">${list.length} seats \u00B7 ${free} free \u00B7 rows ${rowsList[0]} to ${rowsList[rowsList.length-1]}</p>${cls==='balcony'?'<p class="bestnote">\u2B50 <b>Rows J and K: best view experience.</b> Only these two rows give the centre-angle view of the screen.</p>':''}<div class="scr">SCREEN</div><div class="seatwrap" id="wgrid"><div class="seatrows">${rows}</div></div>
      <p class="swipe">Swipe sideways to see every seat</p>
      <div class="payfoot"><div class="legend"><span><i></i>Free</span>${cls==='balcony'?'<span><i class="b"></i>J, K best view</span>':''}<span><i class="m"></i>Yours</span><span><i class="t"></i>Taken</span></div>
      <p id="wsum">Choose a seat. Row ${rowsList[0]} is closest to the screen. Seat numbers run left to right as you face the screen.</p>
      <p class="demo"><a href="#" id="gback" style="color:#b9b0c4">\u2190 Change class</a> \u00B7 Tickets are free.</p></div>`;
    const grid=$('wgrid');
    $('gback').onclick=e=>{e.preventDefault();step1()};
    $('gback2').onclick=e=>{e.preventDefault();step1()};
    const pop=document.createElement('div');pop.className='pop';pop.style.display='none';card.appendChild(pop);
    const clear=()=>{pick=null;pop.style.display='none';grid.querySelectorAll('button').forEach(x=>x.classList.remove('mine'));$('wsum').textContent='Choose a seat.'};
    grid.querySelectorAll('button:not(.taken)').forEach(b=>b.onclick=()=>{
      pick=b.dataset.id;grid.querySelectorAll('button').forEach(x=>x.classList.toggle('mine',x===b));
      $('wsum').textContent=`${name} \u00B7 Seat ${pick} \u00B7 ${rupee(price)}`;
      pop.innerHTML=`<div class="pi"><b>Seat ${pick}</b><span>${name} \u00B7 ${rupee(price)}${cls==='balcony'&&'JK'.includes(pick[0])?' \u00B7 \u2B50 Best view':''}</span></div><button class="go" id="g2">Book seat</button><button class="px" id="px" title="Choose another seat">\u2715</button>`;
      pop.style.display='flex';$('g2').onclick=()=>{if(pick)step3()};$('px').onclick=clear;
    });
  };
  const step3=()=>{card.classList.remove('wide');card.innerHTML=`<h2>Booking your seat\u2026</h2><div class="spin"></div><p>${CLASS[cls]} \u00B7 Seat ${pick}</p>`;setTimeout(step4,1300)};
  const step4=()=>{
    const d=new Date(),no=String(Math.floor(100000+Math.random()*900000)),name=CLASS[cls],price=PRICE[cls];
    const w=spotOf(cls,pick);
    state.ticket={cls,label:name,price,id:pick,row:pick[0],col:+pick.slice(1)-1,no,spot:w.spot,seat:w.seat};
    state.used[cls]=true;
    (state.tickets||(state.tickets={}))[cls]=state.ticket;   // both tickets are kept
    stairStop.on=!state.used.balcony;                        // a Balcony ticket keeps the stairs openstate.left=false;state.doorChecked=false;state.sat=null;state.seated=false;state.stood=false;state.noSit=false;state.nearSeat=null;state.stage='ticketed';
    ding();
    const dtStr=d.toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}).toUpperCase();
    const tmStr=d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}).toUpperCase();
    card.innerHTML=`<h2>\uD83C\uDFAB Your Cinema Ticket</h2><div class="ticket"><div class="l"><div class="top"><b>\u2605 KRISHNA CINEMA \u2605</b><em>4K LASER \u00B7 ATMOS</em></div><div class="body"><div class="cname">${name.toUpperCase()}</div><div class="meta"><div><small>Screen</small><strong>01</strong></div><div><small>Row</small><strong class="sbig">${pick[0]}</strong></div><div><small>Seat</small><strong class="sbig">${pick.slice(1)}</strong></div><div><small>Price</small><strong>${rupee(price)}</strong></div></div><div class="foot"><span>${dtStr} \u00B7 ${tmStr}</span><span>NO. ${no}</span></div></div></div><div class="r"><div class="admit">ADMIT ONE</div><div class="stseat">${pick}</div><div class="bc"></div><div class="sn">#${no}</div></div></div><button class="go" id="g4">${skip?'Take ticket and go to my seat':'Take ticket'}</button>`;
    $('g4').onclick=()=>{modal.style.display='none';$('wtix').style.display='block';$('wtix').textContent='\uD83C\uDFAB '+name+' \u00B7 '+pick;
      // the ropes drop, the way to the hall is open
      ropes.forEach(r=>scene.remove(r));ropeStops.forEach(r=>r.on=false);
      state.locked=false;state.stage='ticketed';say(cls==='balcony'?'Ticket in hand. Balcony: take the doorway on the right wall to the stairs':'Ticket in hand. Dress Circle: walk to the hall door behind the counter, then forward \u2191');
      cashier.waving=1.2;
      if(skip){   // straight to the seat: the doors are open, the man steps in front of his seat and sits down on it
        doorOpen=1;ush.x=-3.65;ush.z=DZ+2.65;usherStop.on=false;checking=false;
        if(cls==='balcony'){balOpen=1;balStop.on=false}
        const sp=state.ticket.spot;
        state.doorChecked=true;state.stood=false;state.noSit=false;
        P.x=sp.x;P.z=sp.z-1.35;P.y=sp.y;P.ry=0;man.g.position.set(P.x,P.y,P.z);man.g.rotation.y=0;
        introT=9;camPos.set(P.x,2.3+P.y,P.z-3.2);camLook.set(P.x,1.4+P.y,P.z);
        sitAt(state.ticket.seat||{x:sp.x,z:sp.z,id:state.ticket.id});
      }};
  };
  step1();
}

// ---------- the popcorn stand ----------
function popFlow(){
  state.locked=true;modal.style.display='flex';say('');
  card.innerHTML=`<h2>\uD83C\uDF7F Popcorn stand</h2><p>Hot, salted and buttery</p>
    <button class="cls" id="pp"><b>Popcorn</b><span>A big bucket, fresh from the machine</span><em>FREE</em></button>
    <p class="demo"><a href="#" id="pnot" style="color:#b9b0c4">Not now</a></p>`;
  $('pnot').onclick=e=>{e.preventDefault();modal.style.display='none';state.locked=false;state[state.popAt===2?'popCool2':'popCool']=true};
  // popcorn is free: the bucket is handed over at once, with no payment step
  $('pp').onclick=()=>{modal.style.display='none';ding();state.popGiven=false;state.popT=0;state[state.popAt===2?'popCool2':'popCool']=true};
}

// ---------- the walking itself ----------
const keys={up:0,down:0,left:0,right:0,fast:0};
const map={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyQ:'fast'};
const onKey=(e,v)=>{
  if(state.done||(e.target&&e.target.id==='avname'))return;   // typing the avatar's name
  const k=map[e.code];
  if(k){if(v&&state.seated)standUp();if(!v||!(state.seated||state.standing))keys[k]=v;e.preventDefault();e.stopPropagation()}
  else if(v&&e.code==='KeyN'&&modal.style.display!=='flex'){cheersBlast();e.preventDefault();e.stopPropagation()}
  else if(v&&e.code==='KeyC'&&(state.seated||P.z<-35.2)){screenCheersBlast();e.preventDefault();e.stopPropagation()}
  else if(v&&(e.code==='Enter'||e.code==='KeyE')&&state.nearSeat){takeSeat(state.nearSeat);e.preventDefault();e.stopPropagation()}
  else if(e.code==='Space'||e.code==='Enter'||e.key==='Escape'||e.code==='KeyF'||e.code==='KeyL'||e.code==='KeyM'){if(v&&e.code==='Space'&&state.resumed){togglePlay();e.preventDefault()}e.stopPropagation()}
  if(v&&k&&!actx)try{actx=new(window.AudioContext||window.webkitAudioContext)()}catch(err){}
};
addEventListener('keydown',e=>onKey(e,1),true);addEventListener('keyup',e=>onKey(e,0),true);
root.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k;const on=e=>{if(state.seated){standUp();e.preventDefault();return}if(state.standing){e.preventDefault();return}keys[k]=1;e.preventDefault()},off=()=>keys[k]=0;b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off))});
addEventListener('blur',()=>{keys.up=keys.down=keys.left=keys.right=keys.fast=0});

const P={x:0,y:0,z:27,ry:Math.PI,sp:0};
// looking around with the mouse (or a finger): drag to turn your head all the way round, double-click to face forward again
let lookYaw=0,lookPitch=0,fpOverride=null,lookDrag=null;
const wrapTurn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const fpOn=()=>fpOverride!==null?fpOverride:!!state.resumed;   // after the film starts you see through the man's own eyes; the button switches to a view from behind him
const lookTmp=new T.Vector3();
const eye=new T.Vector3(),look=new T.Vector3();
const camPos=new T.Vector3(0,2.6,32),camLook=new T.Vector3(0,1.4,20);
let introT=0,viewY=0;   // viewY: the height the view is at; it glides after his feet

function place(x,z,ry){P.x=x;P.z=z;P.ry=ry;man.g.position.set(x,0,z);man.g.rotation.y=ry}
place(P.x,P.z,P.ry);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
let seatTarget=null,sitT=0,checkT=0,checking=false;

// ---------- "please give me this seat": the person gets up, walks to a free chair and sits there ----------
let mover=null;
const PLAT='QRST';
const clsOf=c=>CR.balcony.includes(c.row)?'balcony':'dress';
function freeSeatFor(from){
  let best=null,bs=1e9;
  SEATS.forEach(c=>{
    if(c.taken||c===from||clsOf(c)!==clsOf(from))return;
    if(state.ticket&&c.id===state.ticket.id)return;                    // never your own ticket seat
    // rows Q-T are split by the stairs: nobody crosses them
    if((PLAT.includes(c.row)||PLAT.includes(from.row))&&from.x*c.x<0)return;
    const s=(c.row===from.row?0:1000)+Math.abs(c.x-from.x)+Math.abs(c.z-from.z)*3;   // same row first, nearest first
    if(s<bs){bs=s;best=c}
  });
  return best;
}
// takes a person out of the joined audience mesh and puts their own copy in the same place
function lift(g){
  const u=g.userData;if(!u.spare)return g;                             // already a separate figure
  u.parts.forEach(o=>{o.userData.gone=true;const b=o.userData.baked;if(!b)return;const a=b.geo.built.attributes.position;a.array.fill(0,b.from*3,(b.from+b.n)*3);a.needsUpdate=true});
  // copying a figure loses the link from each leg to its knee: join them again, or getting up stops the game
  [3,4].forEach(i=>{const leg=u.spare.children[i];leg.userData.knee=leg.children.find(o=>o.isGroup)});
  hallRoom.crowd.add(u.spare);return u.spare;
}
function askToMove(from){
  if(mover)return;
  const to=freeSeatFor(from);
  if(!to){say('There is no free seat for them to move to');return}
  const w=lift(from.who),at=(c,dz)=>({x:c.x,y:c.y,z:c.z+(dz||0)});
  const a=at(from,-1.35),b=at(to,-1.35),path=[at(from),a];             // the walk goes along the gap in front of a row
  if(from.row!==to.row){                                               // another row: go by the side aisle
    const side=Math.sign(PLAT.includes(to.row)?to.x:from.x)||Math.sign(to.x)||1;
    path.push({x:side*4.1,y:a.y,z:a.z},{x:side*4.1,y:b.y,z:b.z});
  }
  path.push(b,at(to));
  mover={from,to,w,path,i:1,t:0,p:at(from),base:{y:w.position.y-from.y,z:w.position.z-from.z}};
  from.who=null;to.taken=true;                                         // the new chair is reserved at once
  state.locked=true;keys.up=keys.down=keys.left=keys.right=0;state.nearSeat=null;$('wsit').style.display='none';
  say('\u201CSure, you can sit here.\u201D They are moving to seat '+to.id);
}
function poseSitter(sit){                                             // 1 = seated, 0 = standing
  const m=mover,q=m.w.children,p=m.p;
  q[3].rotation.x=q[4].rotation.x=-1.45*sit;
  if(q[3].userData&&q[3].userData.knee)q[3].userData.knee.rotation.x=1.45*sit;
  if(q[4].userData&&q[4].userData.knee)q[4].userData.knee.rotation.x=1.45*sit;
  q[5].rotation.x=q[6].rotation.x=-.48*sit;
  m.w.position.set(p.x,p.y+m.base.y+.28*(1-sit),p.z+m.base.z);
}
function arriveSitter(){
  const m=mover;m.p={x:m.to.x,y:m.to.y,z:m.to.z};poseSitter(1);m.w.rotation.set(0,Math.PI,0);
  m.to.who=m.w;m.from.taken=false;
  if(window.view3d&&view3d.moveSitter)view3d.moveSitter(m.from.id,m.to.id);
  mover=null;
}
function moveStep(dt){
  const m=mover;m.t+=dt;
  if(m.t<.6){poseSitter(1-ease(m.t/.6));return}                        // getting up
  let step=2.6*dt;
  while(step>0&&m.i<m.path.length){
    const n=m.path[m.i],dx=n.x-m.p.x,dy=n.y-m.p.y,dz=n.z-m.p.z,d=Math.hypot(dx,dz);
    if(d>.01)m.w.rotation.set(0,Math.atan2(dx,dz),0);
    if(d<=step){m.p={x:n.x,y:n.y,z:n.z};step-=d;m.i++}
    else{const k=step/d;m.p.x+=dx*k;m.p.y+=dy*k;m.p.z+=dz*k;step=0}
  }
  if(m.i<m.path.length){
    poseSitter(0);
    const sw=Math.sin(m.t*9)*.55,q=m.w.children;q[3].rotation.x=sw;q[4].rotation.x=-sw;q[5].rotation.x=-sw;q[6].rotation.x=sw;
  }else{                                                                // at the new chair: sit down
    m.w.rotation.set(0,Math.PI,0);m.sit=(m.sit||0)+dt;poseSitter(ease(Math.min(1,m.sit/.6)));
    if(m.sit>=.6){const seat=m.from;arriveSitter();state.locked=false;sitAt(seat)}   // now the chair is yours
  }
}
const prSeat={id:'PR1',x:1.65,y:PRH,z:-32.7,taken:false,who:null,isBooth:true};
// the lounge sofa: sit and stand like a chair; he faces out from the wall, wherever along the sofa he walked up to
const sofaSeat={x:-12.8,y:0,z:-23,taken:false,who:null,isBooth:true,isSofa:true,ry:-Math.PI/2},SOFA_FRONT=.95;
const roofSeats=[];
[-6.2,6.2].forEach((sx,si)=>{
  [-2.1,2.1].forEach((dz,di)=>{
    [-.75,.75].forEach((dx,ci)=>{
      roofSeats.push({id:`RF${si*4+di*2+ci+1}`,x:sx+dx,y:ROOF_Y+.22,z:-25+dz,taken:false,who:null,isBooth:true,isRoof:true,ry:dz<0?0:Math.PI});
    });
  });
});
const takeSeat=c=>{if(!c||state.locked||(!state.doorChecked&&!c.isBooth))return;c.taken&&c.who?askToMove(c):sitAt(c)};
// the chair beside the projector: walk round its side and sit from the front, never through the backrest
const prChair=c=>!!(c&&c.isBooth&&!c.isRoof&&!c.isSofa),PR_SIDE=2.6,PR_FRONT=-33.35;
function walkPath(path,dt){   // true when the last point is reached
  if(!path.length)return true;
  const [x,z]=path[0],dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz),go=Math.min(d,1.8*dt);
  if(d>.03){P.x+=dx/d*go;P.z+=dz/d*go;const a=Math.atan2(dx,dz)-P.ry;P.ry+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*10);stride(man,1.8,dt)}
  else path.shift();
  return !path.length;
}
function sitAt(c){
  if(!c||seatTarget||state.locked||(!state.doorChecked&&!c.isBooth))return;
  if(c.isBooth){if(c.y!==undefined)P.y=c.y;else P.y=groundY(c.x,c.z)}
  seatTarget={x:c.x,z:c.z};state.sat=c;state.path=null;
  // Dress Circle and Balcony chairs: never through the backrest. Unless he is already in the gap in front, go by the aisle.
  if(!c.isBooth){
    const fz=c.z-1.35,ax=(Math.sign(c.x)||Math.sign(P.x)||1)*4.25,inFront=P.z<c.z-.6&&P.z>c.z-2.1;
    state.path=inFront?[[c.x,fz]]:[[ax,P.z],[ax,fz],[c.x,fz]];
  }
  if(c.isSofa)state.path=[[c.x-SOFA_FRONT,c.z]];
  if(prChair(c))state.path=P.z<c.z-.4?[[c.x,PR_FRONT]]:[[PR_SIDE,Math.max(P.z,c.z+1.1)],[PR_SIDE,PR_FRONT],[c.x,PR_FRONT]];lookYaw=lookPitch=0;state.holdZ=null;sitT=0;state.locked=true;keys.up=keys.down=keys.left=keys.right=0;say('');$('wsit').style.display='none';
}
const inWing=()=>P.z<SS.zN&&((P.x>12.4&&P.z>SS.z0)||(P.x>SS.x0+.2&&P.z<=SS.z0));   // in the corridor or on the stairs beside the hall
// true when the man stands in front of the balcony doorman, close to him (not beside or behind him)
function facingDoorman(){const d=BDR.man,dx=P.x-d.position.x,dz=P.z-d.position.z,r=Math.hypot(dx,dz);return r<1.6&&dx*Math.sin(.62)+dz*Math.cos(.62)>r*.6}
// out through an exit door to the street: that visit is over, and going back in needs a new ticket from the box office
function leaveCinema(){
  state.ticket=null;state.tickets={};state.stage='walk';state.used={};state.doorChecked=false;state.sat=null;state.seated=false;state.stood=false;state.noSit=false;state.nearSeat=null;state.counterCool=false;state.left=true;
  ropes.forEach(r=>scene.add(r));ropeStops.forEach(r=>r.on=true);                // the counter ropes are back
  passed.dress=passed.balcony=false;stairStop.on=true;balOpen=0;balStop.on=true;  // both ticket doors are shut again
  doorOpen=0;checking=false;ush.set(0,0,DZ+2.25);usher.g.rotation.y=0;usherStop.on=true;
  $('wtix').style.display='none';$('wfile').style.display='none';
}
function triggers(){
  if(state.ticket&&state.doorChecked&&P.y<3&&outSide()&&!state.locked&&!seatTarget)leaveCinema();
  // the gate swings open as you come near
  if(P.z<10&&gateOpen===0)gateOpen=.001;
  // the counter
  if(state.stage==='walk'&&P.y<3&&P.z>-22.2&&P.z<-19&&Math.abs(P.x)<2.4&&!state.locked&&!state.counterCool){
    state.stage='buy';state.locked=true;keys.up=keys.down=keys.left=keys.right=0;
    state.turn={to:Math.PI,t:0};
    setTimeout(counterFlow,700);
  }
  // back at the counter after a visit to the hall: the class you already used is shut, the other one is on sale
  {const left=!(state.used.dress&&state.used.balcony);
   const zone=P.y<3&&P.z>-22.2&&P.z<-19&&Math.abs(P.x)<2.4;   // anywhere in front of the ticket window
   if(!zone&&(P.z<-23||P.z>-18||Math.abs(P.x)>3.2))state.counterCool=false;   // step away and come back: the popup opens again
   if(state.ticket&&state.stage==='ticketed'&&state.doorChecked&&left&&zone&&!state.counterCool&&!state.locked&&!seatTarget&&!state.seated&&!state.standing&&!checking&&modal.style.display!=='flex'){
     state.locked=true;keys.up=keys.down=keys.left=keys.right=0;state.turn={to:Math.PI,t:0};setTimeout(counterFlow,500)}}
  // the popcorn stand: walk up to the front of it (front-left purple wall, facing into lobby)
  {const zone=P.y<3&&P.z>-17.9&&P.z<-16.6&&P.x>-8.9&&P.x<-5.5;
   if(!zone&&(P.z<-19.5||P.z>-15.2||P.x<-10.2||P.x>-4.2))state.popCool=false;
   if(zone&&!state.popCool&&state.popT===null&&!state.locked&&!seatTarget&&!state.seated&&!state.standing&&!checking&&!checkingB&&modal.style.display!=='flex'){
     state.popAt=1;state.locked=true;keys.up=keys.down=keys.left=keys.right=0;state.turn={to:0,t:0};setTimeout(popFlow,500)}}
  {const zone=P.y<1&&P.z>-26.8&&P.z<-25.7&&Math.abs(P.x-20.6)<1.6;
   if(!zone&&(P.y>=3||P.z<-28.4||Math.abs(P.x-20.6)>3))state.popCool2=false;
   if(zone&&!state.popCool2&&state.popT===null&&!state.locked&&!seatTarget&&!state.seated&&!state.standing&&!checking&&!checkingB&&modal.style.display!=='flex'){
     state.popAt=2;state.locked=true;keys.up=keys.down=keys.left=keys.right=0;state.turn={to:0,t:0};setTimeout(popFlow,500)}}
  // the hall door: the usher checks the ticket (ground floor only — never fires upstairs in the Projector Room!)
  if(state.ticket&&state.ticket.cls==='dress'&&!state.doorChecked&&!checking&&P.y<3&&Math.abs(P.x-ush.x)<1&&P.z>ush.z&&P.z-ush.z<1.7){
    checking=true;state.locked=true;checkT=0;keys.up=keys.down=keys.left=keys.right=0;state.turn={to:Math.PI,t:0};say('Showing the ticket\u2026');
  }
  // the balcony door: at the top of the stairs the doorman looks at the ticket and opens the door
  if(state.ticket&&state.ticket.cls==='balcony'&&!state.doorChecked&&!checkingB){
    if(balOpen>=1){if(inWing()&&P.y>SS.top-.5){state.doorChecked=true;say('Ticket checked \u2713')}}   // the door was opened earlier
    else if(P.y>SS.top-.4&&facingDoorman()){
      checkingB=true;checkB=0;state.locked=true;keys.up=keys.down=keys.left=keys.right=0;say('Showing the ticket\u2026');
    }
  }
  // sitting down
  if(state.noSit&&state.ticket){const s0=state.ticket.spot;if(Math.hypot(P.x-s0.x,P.z-s0.z)>2.4)state.noSit=false}
  if(state.doorChecked&&!seatTarget&&!mover&&!state.noSit&&state.ticket&&!state.sat){
    const s=state.ticket.spot;
    if(Math.hypot(P.x-s.x,P.z-s.z)<1.05&&Math.abs(P.y-s.y)<.35&&!(Math.abs(P.x)<=ST.w/2+.1&&P.z>ST.zE))sitAt(state.ticket.seat||{x:s.x,z:s.z,id:state.ticket.id});
  }
  // any empty chair can be taken: walk up to it, then Sit here (button or Enter)
  state.nearSeat=null;
  if(!seatTarget&&!state.locked&&!state.standing){
    if(P.y>=ROOF_Y-1.0){
      let bd=2.1;
      roofSeats.forEach(c=>{const d=Math.hypot(P.x-c.x,P.z-c.z);if(d<bd){bd=d;state.nearSeat=c}});
    }else if(Math.abs(P.y)<.6&&P.x<-13.1&&P.x>-14.6&&Math.abs(P.z-sofaSeat.z)<1.5){
      sofaSeat.z=clamp(P.z,-23.8,-22.2);state.nearSeat=sofaSeat;
    }else if(Math.abs(P.y-prSeat.y)<1.6&&Math.hypot(P.x-prSeat.x,P.z-prSeat.z)<2.3&&P.x>0.4){
      state.nearSeat=prSeat;
    }else if(state.doorChecked){
      let bd=1.6;
      SEATS.forEach(c=>{if((c.taken&&!c.who)||Math.abs(c.y-P.y)>1.6)return;const d=Math.hypot(P.x-c.x,P.z-c.z);if(d<bd){bd=d;state.nearSeat=c}});
    }
  }
  $('wsit').style.display=state.nearSeat?'block':'none';
}
function hintFor(){
  if(state.locked||seatTarget)return;
  {const w=exitWing(P.x,P.z);if(w){say(P.y>.3?'Exit: go down the stairs':'Walk through the green door to the street');return}}
  if(stairStop.on&&P.y<2&&P.x>9.2&&P.x<12&&Math.abs(P.z-LDZ)<1.9){say('Please book a Balcony ticket');return}
  if(!passed.dress&&!(state.ticket&&state.ticket.cls==='dress')&&!state.used.dress&&P.y<2&&Math.abs(P.x)<4.2&&P.z<=-28&&P.z>DZ){say('Please book a Dress Circle ticket at the box office');return}
  if(state.left&&!state.ticket&&state.stage==='walk'&&(outSide()||P.z>-20.1)){say('To go back in, book a new ticket at the box office');return}
  if(state.doorChecked&&outSide()){say('You are outside. Walk back to the red carpet');return}
  if(state.stage==='walk'){say(P.z>12?'Press \u2191 to walk to the theatre':P.z>-12?'Go in through the gate and up the red carpet':P.z>-20.1?'Stand on the carpet in front of the ticket seller':'')}
  else if(state.stage==='ticketed'&&!state.doorChecked){
    const bal=state.ticket.cls==='balcony';
    if(!bal&&P.x>8&&P.z<-24&&P.z>-31)say('That stairway is for Balcony tickets. Your seat is in the Dress Circle: use the hall door at the back');
    else if(bal&&Math.abs(P.x)<5&&P.z<-28)say('The hall door is for the Dress Circle. Your Balcony seat is up the stairway on the right wall');
    else if(bal&&inWing())say(P.y<SS.top-1?'Climb the '+SS.n+' steps up to the balcony':'Stand in front of the ticket checker at the balcony door')
    else say(P.z>-25?(bal?'Balcony: go through the doorway on the right wall and up the stairs':'Dress Circle: go to the hall door at the back'):bal?'':'Stand in front of the ticket checker to show your ticket')
  }
  else if(state.doorChecked&&state.ticket&&!(state.used.dress&&state.used.balcony)&&P.z>-29.5&&P.z<-14.7&&Math.abs(P.x)<11){say('Your '+state.ticket.label+' ticket is used. Walk up to the ticket counter to book a '+(state.used.dress?'Balcony':'Dress Circle')+' ticket')}
  else if(state.doorChecked&&state.nearSeat){say(state.nearSeat.taken?'Someone is sitting here: tap "Sit here" and they will move':'Empty chair: tap "Sit here" or press Enter')}
  else if(state.doorChecked&&inWing()){say(P.y<SS.top-1?'Climb the '+SS.n+' steps up to the balcony':'Walk through the balcony door into the balcony')}
  else if(state.doorChecked&&!state.stood&&P.y<HY-.3&&P.z>ST.zE+.5){say('Climb the '+ST.n+' steps up to the theatre hall')}
  else if(state.doorChecked&&state.stood){say(filmLoaded()?`The film keeps playing. Walk anywhere, or sit in any empty chair (your seat ${state.ticket.id} glows)`:`Walk to any empty chair and sit, or go back to seat ${state.ticket.id} (glowing)`)}
    else if(state.doorChecked){say(`Your ${state.ticket.label} seat ${state.ticket.id} glows. Or sit in any empty chair`)}
}

// keeps the head turned and tipped towards the screen, as it was in the seat (x, y, z: where the man will stand)
function faceTheScreen(x,y,z){
  const dx=-x,dz=SZ-z;lookYaw=wrapTurn(Math.atan2(dx,dz)-Math.PI);lookPitch=Math.atan2(SCY-1.55-y,Math.hypot(dx,dz));fpOverride=true;
}
function standUp(){
  if(!state.seated||state.standing||!seatTarget)return;
  keys.up=keys.down=keys.left=keys.right=0;faceTheScreen(P.x,P.y,P.z);fpOverride=false;lookYaw=lookPitch=0;state.holdZ=seatTarget.z-.02;
  const stepZ=state.sat&&state.sat.isSofa?seatTarget.z:state.sat&&state.sat.isBooth?seatTarget.z+1.15:seatTarget.z-1.35;
  state.standing={t:0,x0:P.x,z0:P.z,x1:seatTarget.x,z1:stepZ,path:state.sat&&state.sat.isSofa?[[seatTarget.x-SOFA_FRONT,seatTarget.z]]:prChair(state.sat)?[[seatTarget.x,PR_FRONT],[PR_SIDE,PR_FRONT],[PR_SIDE,stepZ]]:null};   // booth chair steps back into room; hall chairs step forward into row gap
  if(state.sat&&state.sat.isBooth){if(!state.resumed)$('wplay').style.display='none'}
  if(state.sat&&state.sat.isSofa)state.holdZ=null;
  $('wfile').style.display='none';
  state.seated=false;state.stood=true;man.g.visible=true;
  $('wstand').style.display='none';say('');
}
$('wstand').onclick=standUp;
$('wsit').onclick=()=>takeSeat(state.nearSeat);
// the two ticket doors: after your ticket is checked they close behind you, and open again when you come near
const passed={dress:false,balcony:false};
function moveTicketDoors(dt){
  if(state.doorChecked&&state.ticket)passed[state.ticket.cls]=true;
  const step=(open,want)=>{if(want&&open===0)creak();return Math.max(0,Math.min(1,open+(want?1.6:-1)*dt))};
  if(!checking){   // Dress Circle: from the hall side it always opens, so you can get out
    const near=Math.abs(P.x)<3.6&&Math.abs(P.z-DZ)<4.5&&P.y<HY-1;
    doorOpen=step(doorOpen,near&&(passed.dress||P.z<DZ));
  }
  if(!checkingB){  // Balcony
    const near=Math.hypot(P.x-HW,P.z-SS.doorZ)<4&&P.y>TOPLO;
    balOpen=step(balOpen,near&&(passed.balcony||P.x<HW));
    balStop.on=balOpen<.7;
  }
}
// keeps the avatar's shoes on top of the steps: each shoe is checked at its heel, middle and toe
const soleV=new T.Vector3();
function shoesOnSteps(){
  const legs=[man.legL,man.legR];
  legs.forEach(l=>l.position.y=.82);
  if(state.seated||!man.g.visible||legs.some(l=>l.userData.knee&&Math.abs(l.userData.knee.rotation.x)>.05))return;   // not while sitting
  const here=groundY(P.x,P.z),y=here>P.y&&here-P.y<.5?here:P.y;   // the body is never below the step he is on
  man.g.position.y=y;man.g.updateMatrixWorld(true);
  legs.forEach(l=>{
    const knee=l.userData.knee;if(!knee)return;
    let lift=0;
    [-.17,-.05,.06,.17,.29].forEach(z=>{
      knee.localToWorld(soleV.set(0,-.41,z));
      const d=groundY(soleV.x,soleV.z)-soleV.y;
      if(d>lift&&d<.5)lift=d;   // anything taller is a wall or another floor, not a step
    });
    l.position.y=.82+lift;
  });
}
function update(dt){
  if(Math.abs(P.y-viewY)>1.5)viewY=P.y;else viewY+=(P.y-viewY)*Math.min(1,dt*7);   // jumps (to the booth, the roof) are not glided
  moveExitDoors(dt);
  moveTicketDoors(dt);
  if(curtain)curtain(dt,Math.abs(P.x)<HW+.2&&P.z<DZ-.6&&P.z>HZ1+OZ&&P.y>HY-1.5&&P.y<ROOF_Y-1.2&&!inPR(),
    document.getElementById('hall').classList.contains('playing'),modal.style.display==='flex',state.seated&&inProjSeat());
  washDoors.forEach(f=>f(dt,P));
  // gate and door animations
  if(gateOpen>0&&gateOpen<1){gateOpen=Math.min(1,gateOpen+dt*.9);}
  const ga=ease(gateOpen)*1.7;gateL.rotation.y=ga;gateR.rotation.y=-ga;gateStop.on=gateOpen<.75;
  const da=ease(doorOpen)*1.75;leaves.forEach(([g,s])=>g.rotation.y=s*da);
  doorStop.on=doorOpen<.7;

  // turning to face the counter or door, and the ticket check
  let move=0,turn=0;
  if(state.turn){state.turn.t+=dt;const d=Math.atan2(Math.sin(state.turn.to-P.ry),Math.cos(state.turn.to-P.ry));P.ry+=d*Math.min(1,dt*6);if(Math.abs(d)<.02)state.turn=null}
  const free2=!state.locked&&!seatTarget;
  if(free2){
    turn=(keys.left?1:0)-(keys.right?1:0);
    move=keys.up?1:keys.down?-.5:0;
  }
  // pressing forward walks the way you are looking: the body turns to face it
  if(free2&&keys.up){const d=lookYaw*Math.min(1,dt*8);P.ry+=d;lookYaw-=d;lookPitch*=1-Math.min(1,dt*3)}
  if(move||turn)state.holdZ=null;
  P.ry+=turn*dt*2.3;
  const speed=move*(keys.fast&&keys.up?10.4:5.2);
  if(move){
    const nx=P.x+Math.sin(P.ry)*speed*dt,nz=P.z+Math.cos(P.ry)*speed*dt;
    if(free(nx,nz)){P.x=nx;P.z=nz}else if(free(nx,P.z))P.x=nx;else if(free(P.x,nz))P.z=nz;else move=0;
  }
  P.sp+=((move?Math.abs(speed):0)-P.sp)*Math.min(1,dt*10);
  triggers();

  if(checking){
    checkT+=dt;
    man.armR.rotation.x=-Math.min(1.5,checkT*3);       // holds out the ticket
    if(checkT>.2&&!man.tk){const t=box(.14,.2,.02,bas(0xf4ead2),0,-.66,.06,man.armR);man.tk=t}
    usher.head.rotation.x=checkT>1.1&&checkT<1.7?.35:0;
    if(checkT>1.7&&doorOpen===0){doorOpen=.001;creak();say('Ticket checked \u2713')}
    if(doorOpen>0&&doorOpen<1)doorOpen=Math.min(1,doorOpen+dt*.7);
    if(checkT>2.6){ush.x+=(-3.65-ush.x)*Math.min(1,dt*2.2);ush.z+=(DZ+2.65-ush.z)*Math.min(1,dt*2.2);stride(usher,Math.hypot(-3.65-ush.x,DZ+2.65-ush.z)>.15?2.5:0,dt);usher.g.rotation.y=Math.hypot(-3.65-ush.x,DZ+2.65-ush.z)>.15?-Math.PI/2:.5}
    if(checkT>2.6&&ush.x<-2.8)usherStop.on=false;
    if(checkT>4.2){checking=false;state.doorChecked=true;state.locked=false;man.armR.rotation.x=0;if(man.tk){man.armR.remove(man.tk);man.tk=null}}
  }else if(!state.locked&&man.armR.rotation.x<0&&!seatTarget){man.armR.rotation.x=0}

  if(checkingB){
    checkB+=dt;const dm=BDR.man,turnTo=(o,a,k)=>{o.rotation.y+=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y))*Math.min(1,k)};
    // step up to him, face him, hold out the ticket
    const tx=dm.position.x+.8,tz=dm.position.z+1.3,k=Math.min(1,dt*2.5);
    if(checkB<1.2){P.x+=(tx-P.x)*k;P.z+=(tz-P.z)*k}
    P.ry+=Math.atan2(Math.sin(Math.atan2(dm.position.x-P.x,dm.position.z-P.z)-P.ry),Math.cos(Math.atan2(dm.position.x-P.x,dm.position.z-P.z)-P.ry))*Math.min(1,dt*6);
    man.armR.rotation.x=-Math.min(1.5,checkB*3);
    if(checkB>.2&&!man.tk){man.tk=box(.14,.2,.02,bas(0xf4ead2),0,-.66,.06,man.armR)}
    if(checkB<2.3)turnTo(dm,Math.atan2(P.x-dm.position.x,P.z-dm.position.z),dt*6);
    BDR.up.rotation.x=checkB>1.1&&checkB<1.7?.2:0;                       // he looks at the ticket
    if(checkB>2.3&&checkB<4.3){turnTo(dm,Math.atan2(SS.x0-.6-dm.position.x,SS.doorZ-dm.position.z),dt*5);   // he turns to the door
      if(balOpen===0){balOpen=.001;creak()}}
    if(balOpen>0&&balOpen<1)balOpen=Math.min(1,balOpen+dt*.7);
    if(balOpen>=1)balStop.on=false;
    if(checkB>4.3){turnTo(dm,Math.atan2(P.x-dm.position.x,P.z-dm.position.z),dt*5)}
    if(checkB>5.2){checkingB=false;state.doorChecked=true;state.locked=false;man.armR.rotation.x=0;if(man.tk){man.armR.remove(man.tk);man.tk=null}say('Ticket checked \u2713')}
  }
  BDR.leaf.rotation.y=(1-ease(balOpen))*Math.PI/2;
  if(!checking&&!checkingB)stride(man,seatTarget?0:P.sp,dt);else{stride(man,0,dt);man.armR.rotation.x=checkingB?-Math.min(1.5,checkB*3):-1.5}
  // on his feet: the knees are always straight, however he left the chair
  if(!seatTarget&&!state.standing)[man.legL,man.legR].forEach(l=>{if(l.userData.knee)l.userData.knee.rotation.x=0});
  // Keep cashier seated (do not call stride(cashier), which resets legs to standing!)
  cashier.legL.rotation.x=cashier.legR.rotation.x=-1.45;
  if(cashier.legL.userData.knee)cashier.legL.userData.knee.rotation.x=1.45;
  if(cashier.legR.userData.knee)cashier.legR.userData.knee.rotation.x=1.45;
  stride(vendor,0,dt);stride(vendor2,0,dt);
  // the popcorn man hands the bucket over
  if(state.popT!==null){
    state.popT+=dt;const t=state.popT;state.locked=true;
    const vendorNow=state.popAt===2?vendor2:vendor,bucketNow=state.popAt===2?vBucket2:vBucket;
    bucketNow.visible=t<1.6;vendorNow.armR.rotation.x=-1.4*(t<1.6?ease(Math.min(1,t/.6)):1-ease(Math.min(1,(t-1.6)/.6)));bucketNow.rotation.x=-vendorNow.armR.rotation.x;
    man.armL.rotation.x=t<.5?0:-1.2*ease(Math.min(1,(t-.5)/.5));
    if(t>1.6&&!state.popGiven){state.popGiven=true;state.pop=true;state.eat=null;fillBucket();ding();myBucket.visible=true;state.pops++;$('wpop').style.display='block';$('wpop').textContent='\uD83C\uDF7F Popcorn'+(state.pops>1?' \u00D7'+state.pops:'')}
    if(t>2.6){state.popT=null;state.locked=false;vendorNow.armR.rotation.x=0;say('Enjoy your popcorn \uD83C\uDF7F')}
  }else{
    if(state.pop&&!seatTarget&&!state.standing&&!state.seated)man.armL.rotation.x=-1.0;
  }
  myBucket.rotation.set(-man.armL.rotation.x,0,0);
  if(cashier.waving>0){cashier.waving-=dt;cashier.armR.rotation.x=-2.4+Math.sin(cashier.waving*12)*.4}else cashier.armR.rotation.x=-.45;
  cashier.armL.rotation.x=-.45;
  if(!(checkT>2.6&&checking))stride(usher,0,dt);

  if(mover)moveStep(dt);

  // getting up from the seat
  if(state.standing){
    const st=state.standing;st.t+=dt;
    const s=1-ease(clamp(st.t/.5,0,1));
    man.legL.rotation.x=man.legR.rotation.x=-1.45*s;
    if(man.legL.userData.knee)man.legL.userData.knee.rotation.x=1.45*s;
    if(man.legR.userData.knee)man.legR.userData.knee.rotation.x=1.45*s;
    man.g.position.y=P.y-.14*s;man.armL.rotation.x=man.armR.rotation.x=-.42*s;
    if(st.path){if(st.t>.5)walkPath(st.path,dt)}
    else if(st.t>.4){const k=ease(clamp((st.t-.4)/.9,0,1));P.x=st.x0+(st.x1-st.x0)*k;P.z=st.z0+(st.z1-st.z0)*k}
    const targetRy=(state.sat&&state.sat.ry!==undefined)?state.sat.ry:Math.PI;
    const d=Math.atan2(Math.sin(targetRy-P.ry),Math.cos(targetRy-P.ry));if(!st.path)P.ry+=d*Math.min(1,dt*5);
    if(st.path?!st.path.length:st.t>1.4){state.standing=null;seatTarget=null;state.locked=false;state.noSit=true;man.g.position.y=P.y;if(state.sat&&state.sat.isSofa)state.sat=null}
  }else
  // sitting down in the chosen seat
  if(seatTarget&&state.path&&state.path.length){
    walkPath(state.path,dt);
    if(state.sat&&!state.sat.isBooth){P.y+=(groundY(P.x,P.z)-P.y)*Math.min(1,dt*12);man.g.position.y=P.y}   // follow the steps on the way
  }
  else if(seatTarget){
    if(!sitT&&state.sat&&!state.sat.isBooth&&state.sat.y!==undefined)P.y=state.sat.y;
    sitT+=dt;const k=ease(clamp(sitT/1.4,0,1));
    const sx=seatTarget.x,sz=seatTarget.z;
    P.x+=(sx-P.x)*k*.25;P.z+=(sz-.02-P.z)*k*.25;
    const targetRy=(state.sat&&state.sat.ry!==undefined)?state.sat.ry:Math.PI;
    const d=Math.atan2(Math.sin(targetRy-P.ry),Math.cos(targetRy-P.ry));P.ry+=d*Math.min(1,dt*5);
    if(sitT>1.2){const s=clamp((sitT-1.2)/.5,0,1);man.legL.rotation.x=man.legR.rotation.x=-1.45*s;if(man.legL.userData.knee)man.legL.userData.knee.rotation.x=1.45*s;if(man.legR.userData.knee)man.legR.userData.knee.rotation.x=1.45*s;man.g.position.y=P.y-.14*s;man.armL.rotation.x=man.armR.rotation.x=-.42*s}
    if(sitT>2.4&&!state.seated){state.seated=true;seated()}
  }
  man.g.position.x=P.x;man.g.position.z=P.z;man.g.rotation.y=P.ry;
  if(!seatTarget){P.y+=(groundY(P.x,P.z)-P.y)*Math.min(1,dt*12);man.g.position.y=P.y}
  // eating popcorn: the right hand goes bucket -> mouth -> bucket, and the kernels run out
  {
    const eb=$('weat'),e=state.eat;
    if(e&&state.pop){
      e.t+=dt;const prog=Math.min(1,e.t/e.dur),p=(e.t%1.7)/1.7;
      const lift=p<.4?ease(p/.4):p<.6?1:1-ease((p-.6)/.4);   // 0 = hand in the bucket, 1 = hand at the mouth
      man.armL.rotation.x=-.6;man.armL.rotation.z=.45;       // the other hand holds the bucket in front of the body
      myBucket.quaternion.copy(man.armL.quaternion).invert();myBucket.visible=true;
      eatArm(lift);
      const left=Math.ceil(kernels.length*(1-prog));kernels.forEach((k,i)=>k.visible=i<left);
      e.crunch-=dt;if(p>.4&&p<.6&&e.crunch<=0){e.crunch=.28;tone(170+Math.random()*120,.05,'square',.018)}   // crunch crunch
      eb.disabled=true;eb.style.display='block';eb.textContent='\uD83C\uDF7F Eating\u2026 '+Math.max(1,Math.ceil(e.dur-e.t))+'s';
      const pct=Math.round(prog*100);eb.style.background=`linear-gradient(90deg,rgba(227,186,95,.42) ${pct}%,rgba(18,11,24,.88) ${pct}%)`;
      if(e.t>=e.dur){
        state.eat=null;state.pop=false;state.pops=0;myBucket.visible=false;fillBucket();eatArmOff();
        man.armL.rotation.x=man.armR.rotation.x=0;
        const w=$('wpop');w.style.display='block';w.textContent='\uD83C\uDF7F Popcorn finished \u2713';
        setTimeout(()=>{if(!state.pop)w.style.display='none'},3000);
      }
    }else{
      if(eatRig&&eatRig.g.visible)eatArmOff();
      const show=state.pop&&state.popT===null&&modal.style.display!=='flex';
      eb.disabled=false;eb.style.display=show?'block':'none';if(eb.textContent!=='\uD83C\uDF7F Eat popcorn')eb.textContent='\uD83C\uDF7F Eat popcorn';
      if(!show||eb.style.background!=='rgba(18, 11, 24, 0.88)')eb.style.background='rgba(18,11,24,.88)';
    }
  }

  // the camera follows from behind; once seated it becomes the man's eyes
  const isOut=outSide(),inLobby=!isOut&&P.z<-14.6,inHall=!isOut&&P.z<-35.2;
  if(inLobby)hideSkip();
  introT+=dt;const open=Math.max(0,1-introT/5),oe=open*open*(3-2*open);
  const dist=(isOut?4.5:inHall?3.1:inLobby?3.4:6)+oe*4,hgt=(isOut?2.8:inHall?2.65:inLobby?2.25:3.4)+oe*4;
  const fp=fpOn(),inWash=washrooms.some(r=>r.inside(P.x,P.z,P.y));
  if(state.seated){
    const k=Math.min(1,(sitT-2.4)*.8);
    eye.set(P.x,1.55+P.y,P.z-.02);
    if(state.sat&&(state.sat.isRoof||state.sat.isSofa)){const r=state.sat.ry||0;look.set(P.x+Math.sin(r)*6,1.45+P.y,P.z+Math.cos(r)*6)}
    else look.set(0,SCY,SZ);
    camPos.lerp(eye,Math.min(1,dt*3));camLook.lerp(look,Math.min(1,dt*3));man.g.visible=k<.5;
  }else if(fp){
    // through the man's own eyes: the mouse turns his head
    man.g.visible=false;
    const c=P.ry+lookYaw;
    const ez=state.holdZ==null?P.z:state.holdZ;
    eye.set(P.x,1.55+viewY,ez);look.set(P.x+Math.sin(c)*7,1.55+viewY+Math.tan(lookPitch)*7,ez+Math.cos(c)*7);
    camPos.lerp(eye,Math.min(1,dt*12));camLook.copy(look);
  }else{
    // from behind him: the mouse swings the camera round him
    man.g.visible=true;
    const c=P.ry+lookYaw,fx=Math.sin(c),fz=Math.cos(c);
    eye.set(P.x-fx*dist,hgt+viewY,P.z-fz*dist);
    const xw=exitWing(P.x,P.z),pr=inPR()&&prAt(P.x,P.z,P.y);
    if(P.y>=ROOF_Y-1.2){   // open-sky rooftop terrace: free camera inside parapet rails
      eye.x=clamp(eye.x,-24.8,24.8);eye.z=clamp(eye.z,-91.8,-15.6);eye.y=Math.max(eye.y,ROOF_Y+2.0);
    }else if(pr){   // projector stairs and room: keep camera tightly inside finished walls & below ceiling soffit on rooftop stairs
      const r=pr.r,onRoofSt=P.y>=PRH-.5&&P.x>=-18.6&&P.x<=-17.0&&P.z>=-31.0&&P.z<=-17.4;
      const camH=onRoofSt?(P.z>-20.5?Math.min(P.y+1.85,ROOF_Y-.38):P.y+1.95):P.y+2.7;
      const camDist=onRoofSt?2.0:2.6;
      eye.set(clamp(P.x-fx*camDist,r[0]+.24,r[1]-.24),camH,clamp(P.z-fz*camDist,r[2]+.2,r[3]-.2));
    }else if(xw){   // on an exit stairway: the camera stays inside its walls and above the steps behind the man
      const sd=xw==='bal'?-1:1;eye.x=sd*clamp(eye.x*sd,XS.x0+.4,XS.x1-.4);
      eye.z=xw==='bal'?clamp(eye.z,XS.zB+.5,-14.8):clamp(eye.z,XS.dcEnd+.5,XS.dcZ+1.9);
      eye.y=Math.max(eye.y,exitFloor(eye.x,eye.z)+1.8);
    }else if(isOut){   // outside: keep camera smoothly behind player inside the compound & clear of building walls
      const inBldg=eye.x>-26.8&&eye.x<26.8&&eye.z>FZ-BL-1.0&&eye.z<-13.2;
      if(inBldg){
        if(P.x>26.2)eye.x=27.0;
        else if(P.x<-26.2)eye.x=-27.0;
        else if(P.z<FZ-BL)eye.z=FZ-BL-1.2;
        else eye.z=-13.0;
      }
      eye.x=clamp(eye.x,-37.6,37.6);
      eye.z=clamp(eye.z,-106.8,33.1);
    }else if(inWing()){   // in the stairway beside the hall: the camera stays inside its walls and above the steps behind the man
      eye.x=clamp(eye.x,P.z<=SS.z0?SS.x0+.4:12.9,SS.x1-.3);
      eye.z=clamp(eye.z,SS.zB+.4,SS.zN-.5);
      const wingFloor=eye.z>SS.z0?0:eye.z>SS.zE?SS.rh*Math.min(SS.n,Math.floor((SS.z0-eye.z)/SS.td)+1):SS.top;
      eye.y=Math.max(eye.y,wingFloor+1.85);
    }else{
      if(inHall&&eye.z>-34.2&&!(Math.abs(eye.x)<2.2&&doorOpen>.5))eye.z=-34.2;
      else if(inLobby&&!inHall&&eye.z>-14.7&&!(Math.abs(eye.x)<2.2))eye.z=-14.7;
      const lim=P.z>-13?34.8:P.z<-34.5?HW-.8:11.2;eye.x=clamp(eye.x,-lim,lim);
    }
    if(inWash)eye.set(P.x-fx*2.4,viewY+2.05,P.z-fz*2.4);   // washrooms: close behind, just above his head
    for(const r of washrooms){const s=r.stairEye(P.x,P.z,P.y,fx,fz);if(s){eye.set(s.x,s.y,s.z);break}}   // washroom stairs: not from the top
    // Spring-arm camera collision: never clip inside seated people, staff, counters, walls, pillars, or doors
    {
      const ox=P.x,oy=P.y+1.65,oz=P.z,dx=eye.x-ox,dy=eye.y-oy,dz=eye.z-oz;
      const hitStaff=(cx,cy,cz,p)=>p&&p.g&&Math.abs(cy-(p.g.position.y+1.25))<1.1&&Math.hypot(cx-p.g.position.x,cz-p.g.position.z)<.58;
      const camBlocked=(cx,cy,cz)=>{
        if(stop.some(r=>r.on&&cy>=r.lo-.15&&cy<=r.hi+.6&&cx>=r.x0-.26&&cx<=r.x1+.26&&cz>=r.z0-.26&&cz<=r.z1+.26))return true;
        if(inHall){for(let i=0;i<SEATS.length;i++){const s=SEATS[i];if(s.who&&Math.abs(cy-(s.y+1.15))<.95&&Math.hypot(cx-s.x,cz-s.z)<.54)return true}}
        if(hitStaff(cx,cy,cz,cashier)||hitStaff(cx,cy,cz,vendor)||hitStaff(cx,cy,cz,vendor2)||hitStaff(cx,cy,cz,usher))return true;
        return false;
      };
      if(camBlocked(eye.x,eye.y,eye.z)){
        // First try pulling smoothly up slightly in the hall (looks cleanly over seated heads)
        if(inHall&&!inWash&&!camBlocked(eye.x,eye.y+.65,eye.z)){eye.y+=.65}
        else{
          let safe=0.25;
          for(let step=1;step<=6;step++){
            const t=step/6;
            if(camBlocked(ox+dx*t,oy+dy*t,oz+dz*t))break;
            safe=t;
          }
          eye.set(ox+dx*safe,oy+dy*safe,oz+dz*safe);
        }
      }
    }
    cameraClear(eye);
    look.set(P.x+fx*(inLobby||inWash?2.4:7),(inWash?1.4:inLobby?1.15:2.4+oe*2.5)+viewY+lookPitch*5,P.z+fz*(inLobby?2.4:7));
    camPos.lerp(eye,Math.min(1,dt*8));camLook.lerp(look,Math.min(1,dt*8));
    if(!state.seated&&!seatTarget){cameraClear(camPos);if(Math.hypot(camPos.x-P.x,camPos.z-P.z)<.5)man.g.visible=false}   // too close: don't look from inside him
  }
  // seated in row J or K: each seat has its own angle
  const balcFront=state.seated&&!!(state.sat&&state.sat.id&&window.FRONT_ROWS.includes(state.sat.id[0]));
  if(balcFront){const j=hallRoom.SEATS.find(c=>c.id===state.sat.id),e=j.y-BY+12;camPos.set(j.x*.82,e,j.z-10);camLook.set(0,SCY,SZ)}
  // sitting: turn the head from the seat as well
  let aim=camLook;
  if(state.seated&&(lookYaw||lookPitch)){
    const lx=camLook.x-camPos.x,ly=camLook.y-camPos.y,lz=camLook.z-camPos.z,c=Math.cos(lookYaw),sn=Math.sin(lookYaw);
    const nx=lx*c+lz*sn,nz=lz*c-lx*sn;
    aim=lookTmp.set(camPos.x+nx,camPos.y+ly+Math.hypot(nx,nz)*Math.tan(lookPitch),camPos.z+nz);
  }
  const shape=(root.clientWidth||innerWidth)/(root.clientHeight||innerHeight),lens=window.seatFov?window.seatFov(shape):shape<.9?72:58;   // one lens: sitting, standing, walking
  if(cam.fov!==lens){cam.fov=lens;cam.updateProjectionMatrix()}
  const vlabel=fp?'\uD83D\uDEB6 Behind me':'\uD83D\uDC41 My eyes';if($('wview').textContent!==vlabel)$('wview').textContent=vlabel;
  const zm=state.seated?window.viewZoom||1:1;               // zoom works while you are sitting
  if(cam.zoom!==zm){cam.zoom=zm;cam.updateProjectionMatrix()}
  $('wzoomrow').style.display=state.seated?'flex':'none';
  cam.position.copy(camPos);cam.lookAt(balcFront?camLook:aim);
  if(balcFront){const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;cam.clearViewOffset();cam.updateMatrixWorld();screenMesh.updateMatrixWorld();let lo=1e9,hi=-1e9;{const a=screenMesh.geometry.attributes.position,q=new T.Vector3();for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).applyMatrix4(screenMesh.matrixWorld).project(cam);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}}cam.setViewOffset(w,h,0,-(lo+hi)*h/4,w,h);cam.lookAt(aim)}else if(cam.view&&cam.view.enabled){cam.clearViewOffset()}
  // sitting: drag the view and the camera goes round you, so you see yourself in your chair (double-click to face the screen again)
  if(state.seated){
    const k=Math.max(0,Math.min(1,(Math.max(Math.abs(lookYaw),-lookPitch*1.6)-.3)/.8)),o=k*k*(3-2*k);
    man.g.visible=o>.35;
    if(o>0){
      const c=new THREE.Vector3(P.x,P.y+.96,P.z),h=Math.atan2(aim.x-camPos.x,aim.z-camPos.z),q=cam.quaternion.clone();
      const el=Math.max(.05,Math.min(1.4,.5-lookPitch)),d=2.4*Math.cos(el),lift=Math.max(0,lookPitch-.45)*2.4;   // drag up or down: the camera rises over you or drops low and looks up
      cam.position.lerp(new THREE.Vector3(c.x-Math.sin(h)*d,c.y+2.4*Math.sin(el),c.z-Math.cos(h)*d),o);
      cameraClear(cam.position);
      c.y+=lift;
      const e=cam.position.clone();cam.lookAt(c);const to=cam.quaternion.clone();cam.quaternion.copy(q).slerp(to,o);cam.position.copy(e);
      if(cam.view&&cam.view.enabled)cam.clearViewOffset();
    }
  }
  if(Math.hypot(cam.position.x-P.x,cam.position.y-(P.y+1.45),cam.position.z-P.z)<.8)man.g.visible=false;   // never see inside his own head
  showBoothBar();
  // the message is a subtitle at the bottom centre; it sits above the arrow-key help while that shows,
  // and is hidden while you sit and the film is playing
  {
    const help=root.querySelector('.keys'),vid=$('video');
    if(state.ticket)help.style.display='none';
    hint.style.bottom=help.offsetHeight?(help.offsetHeight+26)+'px':'';
    hint.style.display=state.seated&&filmLoaded()&&!vid.paused?'none':'';
  }
  // Keep the floating "Eat popcorn" pill anchored smoothly beside the avatar in screen space
  {
    const eb=$('weat');
    if(eb&&eb.style.display==='block'){
      if(state.seated||fp||!man.g.visible){
        eb.style.left='50%';eb.style.top='auto';eb.style.bottom='88px';eb.style.transform='translateX(-50%)';
      }else{
        const pv=new T.Vector3(P.x,P.y+1.52,P.z);
        cam.updateMatrixWorld();pv.project(cam);
        if(pv.z>=-1&&pv.z<=1){
          const vw=root.clientWidth||window.innerWidth,vh=root.clientHeight||window.innerHeight;
          const bw=eb.offsetWidth||138,bh=eb.offsetHeight||36;
          let sx=(pv.x*.5+.5)*vw+58;
          let sy=(-pv.y*.5+.5)*vh-bh*.5;
          if(sx+bw>vw-14)sx=(pv.x*.5+.5)*vw-bw-58;
          sx=Math.max(12,Math.min(vw-bw-12,sx));
          sy=Math.max(64,Math.min(vh-bh-24,sy));
          eb.style.left=Math.round(sx)+'px';eb.style.top=Math.round(sy)+'px';
          eb.style.bottom='auto';eb.style.transform='none';
        }else{
          eb.style.left='50%';eb.style.top='auto';eb.style.bottom='88px';eb.style.transform='translateX(-50%)';
        }
      }
    }
  }
  paintFilm();walkSound();
  // the hall ceiling: plain and dark, with its lights seen only when Lights is On
  // seat numbers and row letters: always there while you walk; hidden once you sit with the lights Off
  {const tags=!state.seated||lamp!=='off';hallRoom.seatTags.forEach(m=>m.visible=tags)}
  {const dim=lamp==='dim'&&!onBreak;hallRoom.dimHide.forEach(m=>m.visible=!dim);const watch=dim&&state.seated&&filmLoaded();hallRoom.dimWatch.forEach(m=>m.visible=!watch)}
  // and the chairs turn black while you sit with the lights Off
  {const dk=state.seated&&lamp==='off',m=hallRoom.M;m.velvet.color.setHex(dk?0x17151a:0x4e0b1c);m.velvetDk.color.setHex(dk?0x0d0c0f:0x2c0610);m.leather.color.setHex(dk?0x17151a:0x36040b);m.leatherDk.color.setHex(dk?0x0d0c0f:0x210307);
   hallRoom.fade.forEach(([f,c])=>f.color.setHex(c).multiplyScalar(dk?.12:1));
   [hallRoom.lit,hallRoom.seatLit,hallRoom.lobbyLit].forEach(l=>l.forEach(([f,c])=>{if(c===0xffc98a||c===0xffd58a)f.color.setHex(dk?0:c)}))}
  {const vid=$('video'),playing=!!(filmLoaded()&&vid&&!vid.paused);
   const bright=lit()||!playing,m=hallRoom.M;
   hallRoom.ceilLights.visible=bright;
   m.beam.color.setHex(bright?0x091122:0x020408);
   m.tile.color.setHex(bright?0x060b16:0x020306);
   m.ceil.color.setHex(bright?0x040812:0x010206);
   const lScale=bright?1:(state.seated&&lamp==='off'?.18:.42);
   for(const [l,base] of hallLights)l.intensity=base*lScale;}
  // Lights: Full (only inside the hall or projector room, so the street stays as it is)
  {const full=lamp==='walk',inside=state.seated||(P.z<DZ&&Math.abs(P.x)<HW)||inPR();
   window.hallFull(hallRoom,full);
   fullLight.intensity=full&&inside?.8:0;
   if(full)for(const [l,base] of hallLights)l.intensity=base;}
  hintFor();
  // the seat glows once you are inside the hall
  if(state.ticket){const sp=state.ticket.spot,on=state.doorChecked&&!seatTarget;
    mk.a.visible=on;mk.l.intensity=on?1.3:0;
    if(on){mk.a.position.set(sp.x,2.4+sp.y+Math.sin(performance.now()/300)*.15,sp.z+.2);mk.l.position.set(sp.x,1.5+sp.y,sp.z+.3);mk.a.rotation.y+=dt*2}}
}

// sitting (or sitting down) in the chair beside the projector
function inProjSeat(){return !!((state.seated||seatTarget)&&state.sat&&state.sat.isBooth&&!state.sat.isRoof&&!state.sat.isSofa)}
function seated(){
  if(state.sat&&state.sat.isSofa){   // only resting: no film buttons, just Stand up
    hideSkip();
    $('wfile').style.display='none';$('wstand').style.display='block';say('Relaxing on the sofa. Tap Stand up, or any arrow key');return}
  say('');if(!filmLoaded())screenText('KRISHNA CINEMA','Press "Choose file" to start the film');
  hideSkip();
  const canPick=!(state.sat&&state.sat.isRoof);   // no file button on the rooftop
  $('wfile').style.display=canPick?'block':'none';$('wstand').style.display='block';say(filmLoaded()?'Enjoy the film. Press any arrow key to stand up':canPick?'Press "Choose file" to start, or any arrow key to stand up':'Press any arrow key to stand up');$('wskip').textContent='Skip intro \u23ED';
  if(inProjSeat()){$('wskip').style.display='none';$('wplay').style.display=filmLoaded()?'block':'none';syncPlayBtn()}
  $('wfile').onclick=()=>{const f=$('file');if(f)f.click()};
  // a film is already on: sitting down in a Dress Circle or Balcony chair brings back the full controls
  if(canPick&&filmLoaded()&&!inProjSeat())finish();
}
// beside the projector the same control bar is laid over the booth, so you can still turn and see yourself
let boothBar=false;
function showBoothBar(){
  const on=!state.done&&!!state.seated&&inProjSeat()&&filmLoaded();
  if(on===boothBar)return;boothBar=on;
  $('hall').classList.toggle('boothbar',on);root.classList.toggle('boothbar',on);
  if(typeof wake==='function')wake();
}
root.addEventListener('pointermove',()=>{if(boothBar&&typeof wake==='function')wake()});
$('standbtn').addEventListener('click',()=>{if(boothBar)standUp()});

// ---------- hand over to the cinema ----------
function finish(){
  if(state.done||(state.left&&!state.ticket))return;state.done=true;lookYaw=lookPitch=0;
  if(mover){arriveSitter();state.locked=false}                       // leaving for the film: they are already settled
  if(window.view3d){
    if(view3d.use3D)view3d.use3D();   // sitting down always starts in 3D
    const c=state.sat;
    const tk=state.ticket,mine=tk&&tk.seat&&(!c||c===tk.seat);
    if(prChair(c)&&view3d.setSpot){const t=hallRoom.SEATS.find(q=>q.id==='P13');view3d.setSpot(t.x,t.z-OZ,'Projector room',t.y-HY)}   // beside the projector: the view from the top of the balcony, just in front of its window
    else if(mine&&view3d.setSpot)view3d.setSpot(tk.seat.x,tk.seat.z-OZ,tk.id,tk.seat.y-HY);
    else if(c&&!c.id&&view3d.setSpot)view3d.setSpot(c.x,c.z-OZ,c.row+' (free chair)',(c.y||HY)-HY);
    else if((c&&c.id||tk)&&view3d.setSeat)view3d.setSeat(c&&c.id||tk.id);
    if((state.seated||state.resumed)&&view3d.arrive)view3d.arrive();else if(view3d.walkIn)view3d.walkIn();
  }
  if(window.filmRoom)window.filmRoom(1,20000);   // watching from a seat: full theatre sound
  hideSkip();
  $('wplay').style.display='none';
  // draw the new seat's view while it is still covered, then stop walking and fade across; "Stand up" wakes the walk
  if(window.view3d)view3d.draw();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!state.done)return;cancelAnimationFrame(raf);root.classList.add('out')}));
}
// back from the film: the man gets up from his seat and can walk anywhere in the hall again
function resume(){
  if(!state.done)return;
  {const vid=$('video');if(filmLoaded()&&!vid.paused)[300,1500].forEach(t=>setTimeout(()=>{if(vid.paused&&!vid.ended&&!onBreak&&filmLoaded())vid.play().catch(()=>{})},t))}
  if(!state.ticket){const w=spotOf('dress','C13');state.ticket={cls:'dress',label:CLASS.dress,price:PRICE.dress,id:'C13',row:'C',col:12,no:'000000',spot:w.spot,seat:w.seat};stairStop.on=true;state.used.dress=true;(state.tickets||(state.tickets={})).dress=state.ticket;state.stage='ticketed';state.doorChecked=true;state.locked=false;
    ropes.forEach(r=>scene.remove(r));ropeStops.forEach(r=>r.on=false);$('wtix').style.display='block';$('wtix').textContent='\uD83C\uDFAB Dress Circle \u00B7 C13'}
  // if the seat was switched with the Seat option while watching, you get up from that new seat
  {const id=window.view3d&&view3d.seatId&&view3d.seatId(),c=id&&hallRoom.SEATS.find(q=>q.id===id);if(c)state.sat=c}
  const s=state.sat?{x:state.sat.x,z:state.sat.z}:state.ticket.spot;
  keys.up=keys.down=keys.left=keys.right=0;lookYaw=lookPitch=0;
  state.done=false;state.resumed=true;state.seated=false;state.standing=null;seatTarget=null;state.locked=false;state.stood=true;state.noSit=true;
  state.doorChecked=true;state.turn=null;
  P.x=s.x;P.z=s.z-1.35;P.y=(state.sat&&state.sat.y)||state.ticket.spot.y||HY;P.ry=Math.PI;man.g.visible=true;man.g.position.y=P.y;
  faceTheScreen(P.x,P.y,P.z);fpOverride=false;lookYaw=lookPitch=0;state.holdZ=s.z-.02;if(prChair(state.sat)){P.x=s.x;P.z=PR_FRONT;state.holdZ=null;man.g.position.set(P.x,P.y,P.z)}camPos.set(P.x,1.55+P.y,state.holdZ);camLook.set(P.x-Math.sin(lookYaw)*7,1.55+P.y+Math.tan(lookPitch)*7,P.z-Math.cos(lookYaw)*7);
  $('wstand').style.display='none';$('wfile').style.display='none';
  $('wplay').style.display=filmLoaded()?'block':'none';syncPlayBtn();filmKey='';
  root.classList.remove('out');say('');
  cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(loop);
}
// you, as seen from your seat while the film plays: a seated copy of your own avatar (same face, hair and clothes)
function selfFigure(){
  const skip=new Set([myBucket,man.tk,eatRig&&eatRig.g].filter(Boolean)),kept=[];
  man.g.traverse(o=>{kept.push([o,o.userData]);o.userData={}});   // userData points at other parts: set it aside while copying
  const g=man.g.clone(true);
  kept.forEach(([o,u])=>o.userData=u);
  const strip=(a,b)=>{for(let i=a.children.length-1;i>=0;i--){const x=a.children[i],y=b.children[i];if(skip.has(x))b.remove(y);else strip(x,y)}};
  const legs=[man.legL,man.legR].map(l=>({i:man.g.children.indexOf(l),k:l.children.indexOf(l.userData.knee)}));
  const arms=[man.armL,man.armR].map(a=>man.g.children.indexOf(a));
  const c=g.children.slice();
  strip(man.g,g);
  legs.forEach(({i,k})=>{const l=c[i],knee=l.children[k];l.userData.knee=knee;l.rotation.set(-1.45,0,0);knee.rotation.set(1.45,0,0)});
  arms.forEach(i=>{c[i].rotation.set(-.42,0,0);c[i].visible=true});
  g.children.forEach(x=>x.userData.isHead=x.position.y>=1.5);
  g.traverse(x=>x.visible=true);
  g.position.set(0,0,0);g.rotation.set(0,Math.PI,0);
  return g;
}
window.cinemaWalk={selfFigure,inBalcony(){return !window.__inBooth&&P.y>=TOPLO&&P.y<TOP+6},inBooth:inProjSeat,seatedId(){return state.seated&&state.sat?state.sat.id:null},resume,active:()=>!state.done,screenRect(){
  if(!(P.z<DZ&&Math.abs(P.x)<HW))return null;   // only inside the hall
  const c=cam,p=screenMesh.geometry.attributes.position,q=new T.Vector3(),r=$('walkcv').getBoundingClientRect();
  cam.updateMatrixWorld();screenMesh.updateMatrixWorld();
  let l=1e9,t=1e9,R=-1e9,b=-1e9;
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(screenMesh.matrixWorld).applyMatrix4(c.matrixWorldInverse);
    if(q.z>-.3)continue;
    q.applyMatrix4(c.projectionMatrix);
    const x=r.left+(q.x+1)/2*r.width,y=r.top+(1-q.y)/2*r.height;
    l=Math.min(l,x);R=Math.max(R,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  return R>l&&R>0&&l<innerWidth&&b>0&&t<innerHeight?{left:l,top:t,width:R-l,height:b-t}:null;
}};
cvs.style.cursor='grab';
cvs.addEventListener('pointerdown',e=>{if(modal.style.display==='flex')return;lookDrag=[e.clientX,e.clientY];cvs.style.cursor='grabbing';try{cvs.setPointerCapture(e.pointerId)}catch(_){}});
cvs.addEventListener('pointermove',e=>{if(!lookDrag)return;const dx=e.clientX-lookDrag[0],dy=e.clientY-lookDrag[1];lookDrag=[e.clientX,e.clientY];lookYaw=wrapTurn(lookYaw+dx*.0055);lookPitch=clamp(lookPitch+dy*.0045,-1,1.1)});
['pointerup','pointercancel'].forEach(n=>cvs.addEventListener(n,()=>{lookDrag=null;cvs.style.cursor='grab'}));
cvs.addEventListener('dblclick',()=>{lookYaw=0;lookPitch=0});
$('wview').onclick=()=>{fpOverride=!fpOn()};
$('wplay').onclick=togglePlay;
$('wzoom').oninput=e=>{if(typeof setZoom==='function')setZoom(+e.target.value)};
cvs.addEventListener('wheel',e=>{e.preventDefault();if(state.seated&&typeof setZoom==='function')setZoom(window.viewZoom*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)))},{passive:false});
{const vid=$('video');if(vid)['play','pause','ended','emptied'].forEach(n=>vid.addEventListener(n,syncPlayBtn))}
// a new film picked while walking shows the pause button too
{const vid=$('video');if(vid)vid.addEventListener('loadstart',()=>{if((state.resumed||inProjSeat())&&!state.done)$('wplay').style.display=filmLoaded()?'block':'none'})}
// beside the projector you stay in the booth while the film plays, so turning the view shows you in that chair
// "Skip intro": first offer to see the view of the theatre from a seat of your own (choose and pay as at the counter)
function skipFlow(){
  state.locked=true;keys.up=keys.down=keys.left=keys.right=0;modal.style.display='flex';say('');
  card.innerHTML=`<h2>\uD83C\uDFAC See the view of the theatre</h2><p>Go straight inside and sit in your own seat to see the theatre from there. Choose your ticket first: Dress Circle or Balcony.</p>
    <button class="go" id="sk1">Choose my ticket</button><p class="demo"><a href="#" id="sk2" style="color:#b9b0c4">Keep walking instead</a></p>`;
  $('sk1').onclick=()=>counterFlow({skip:true});
  $('sk2').onclick=e=>{e.preventDefault();modal.style.display='none';state.locked=false};
}
$('wskip').onclick=()=>{if(state.choosing||state.locked||modal.style.display==='flex')return;if(!state.ticket&&!state.sat&&!state.seated&&!seatTarget&&!state.done)skipFlow();else finish()};
const fileEl=$('file');
// capture phase: the page's own handler empties the picker, so look first
if(fileEl)fileEl.addEventListener('change',()=>{if(fileEl.files&&fileEl.files.length&&!inProjSeat())finish()},true);
addEventListener('drop',()=>{if(!state.done&&!inProjSeat())finish()});

// ---------- smooth walking: the building never moves, so its thousands of little boxes are joined into a few big meshes ----------
// (every chair is many boxes; drawing them one by one was what made the walk stutter while a film played)
function mergeStatic(){
  const skip=new Set([window.__boothOp&&window.__boothOp.g,gateL,gateR,man.g,cashier.g,usher.g,vendor.g,vendor2.g,hallRoom.BD.man,hallRoom.BD.leaf,hallRoom.BD.boothDoor,prDoorG,prDoor2,balStairDoor,mk.a,screenMesh,...washrooms.flatMap(r=>r.mirrors||[]),...exitDoors.map(e=>e.d.g),...ropes,...leaves.map(l=>l[0]),hallRoom.ceilLights]);
  scene.updateMatrixWorld(true);
  const groups=new Map(),list=[];
  const collect=o=>{
    o.children.slice().forEach(c=>{
      if(skip.has(c))return;
      if(c.isMesh&&!c.isInstancedMesh&&!c.isSkinnedMesh&&c.visible&&!Array.isArray(c.material)&&!c.material.transparent&&c.renderOrder===0&&c.geometry&&c.geometry.attributes.position){
        const a=c.geometry.attributes,w=c.matrixWorld.elements,key=c.material.uuid+'|'+Math.floor(w[12]/30)+','+Math.floor(w[14]/30)+'|'+   // by area too, so what is behind the camera is not drawn
          ['normal','uv','color'].filter(n=>a[n]).join();
        if(!groups.has(key))groups.set(key,{mat:c.material,items:[],n:!!a.normal,u:!!a.uv,c:a.color?a.color.itemSize:0});
        groups.get(key).items.push(c);list.push(c);
      }
      collect(c);
    });
  };
  // the audience is joined too, so keep a spare copy of each person for when they are asked to move
  SEATS.forEach(c=>{const g=c.who;if(!g)return;const parts=[];g.traverse(o=>{if(o.isMesh)parts.push(o)});const spare=g.clone();g.userData={parts,spare}});
  collect(scene);
  const m4=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
  groups.forEach(gr=>{
    let vc=0,ic=0;
    gr.items.forEach(o=>{const g=o.geometry;vc+=g.attributes.position.count;ic+=g.index?g.index.count:g.attributes.position.count});
    const pos=new Float32Array(vc*3),nor=gr.n?new Float32Array(vc*3):null,uv=gr.u?new Float32Array(vc*2):null,col=gr.c?new Float32Array(vc*gr.c):null;
    const idx=vc>65535?new Uint32Array(ic):new Uint16Array(ic);
    let vo=0,io=0;
    gr.items.forEach(o=>{
      const g=o.geometry,a=g.attributes,n=a.position.count;
      m4.copy(o.matrixWorld);nm.getNormalMatrix(m4);const flip=m4.determinant()<0;
      for(let i=0;i<n;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(m4);pos[(vo+i)*3]=v.x;pos[(vo+i)*3+1]=v.y;pos[(vo+i)*3+2]=v.z;
        if(nor){v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();nor[(vo+i)*3]=v.x;nor[(vo+i)*3+1]=v.y;nor[(vo+i)*3+2]=v.z}
        if(uv){uv[(vo+i)*2]=a.uv.getX(i);uv[(vo+i)*2+1]=a.uv.getY(i)}
        if(col){col[(vo+i)*gr.c]=a.color.getX(i);col[(vo+i)*gr.c+1]=a.color.getY(i);col[(vo+i)*gr.c+2]=a.color.getZ(i);if(gr.c>3)col[(vo+i)*gr.c+3]=a.color.getW(i)}
      }
      const cnt=g.index?g.index.count:n;
      for(let k=0;k<cnt;k+=3){
        const i0=g.index?g.index.getX(k):k,i1=g.index?g.index.getX(k+1):k+1,i2=g.index?g.index.getX(k+2):k+2;
        idx[io++]=vo+i0;idx[io++]=vo+(flip?i2:i1);idx[io++]=vo+(flip?i1:i2);
      }
      o.userData.baked={geo:gr,from:vo,n};
      vo+=n;
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    if(nor)geo.setAttribute('normal',new T.BufferAttribute(nor,3));
    if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(col)geo.setAttribute('color',new T.BufferAttribute(col,gr.c));
    geo.setIndex(new T.BufferAttribute(idx,1));geo.computeBoundingSphere();gr.built=geo;
    const m=new T.Mesh(geo,gr.mat);m.matrixAutoUpdate=false;scene.add(m);
  });
  list.forEach(o=>{o.userData.home=o.parent;if(o.parent)o.parent.remove(o);o.geometry.dispose()});
}
// ---------- solid things: neither the man nor the camera behind him may go inside any object ----------
const BODY=.24,CELL=4,solids=new Map(),inv=new T.Vector3();
function addSolid(matrix,box,camOnly){
  const e=matrix.elements,c={inv:matrix.clone().invert(),min:box.min.clone(),max:box.max.clone(),
    s:[Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10])]};
  c.camOnly=camOnly;if(c.s.some(v=>v<1e-4))return;
  const w=box.clone().applyMatrix4(matrix);c.top=w.max.y;c.w=w;
  for(let i=Math.floor((w.min.x-.5)/CELL);i<=Math.floor((w.max.x+.5)/CELL);i++)for(let j=Math.floor((w.min.z-.5)/CELL);j<=Math.floor((w.max.z+.5)/CELL);j++){
    const k=i+','+j;if(!solids.has(k))solids.set(k,[]);solids.get(k).push(c)}
}
const near=(x,z)=>solids.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[];
// the Dress Circle doors move, so their panels are measured where they are now (hall door and both exit doors)
let doorCache=null;   // measured once per picture, not again for every step and camera check
function doorSolids(x,z){
  if(doorCache&&Math.abs(x-doorCache.x)<.5&&Math.abs(z-doorCache.z)<.5)return doorCache.out;
  const out=[];doorCache={x,z,out};
  [...leaves.map(l=>l[0]),EX.dcIn.g,EX.dcOut.g].forEach(d=>{
    d.updateWorldMatrix(true,true);const q=d.matrixWorld.elements;if(Math.hypot(x-q[12],z-q[14])>8)return;
    d.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
      const m=o.matrixWorld,e=m.elements,b=g.boundingBox,w=b.clone().applyMatrix4(m);
      out.push({inv:m.clone().invert(),min:b.min,max:b.max,w,top:w.max.y,s:[Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10])]})})});
  return out;
}
// is the point inside this thing, grown sideways by r and up and down by v
function inside(c,x,y,z,r,v){
  const w=c.w;if(x<w.min.x-r*1.5||x>w.max.x+r*1.5||z<w.min.z-r*1.5||z>w.max.z+r*1.5||y<w.min.y-v||y>w.max.y+v)return false;
  inv.set(x,y,z).applyMatrix4(c.inv);const a=r/c.s[0],b=v/c.s[1],d=r/c.s[2];
  return inv.x>c.min.x-a&&inv.x<c.max.x+a&&inv.y>c.min.y-b&&inv.y<c.max.y+b&&inv.z>c.min.z-d&&inv.z<c.max.z+d;
}
// the floor or step he is standing on there; his own height trails a little behind while he climbs
const footAt=(x,z)=>Math.max(P.y,Math.min(groundY(x,z),P.y+.9));
// his body from knee to head; anything that ends below the knee is a step he can climb
const bodyIn=(c,x,z)=>{if(c.camOnly)return false;const y=footAt(x,z);return c.top>y+.5&&[.5,.75,1,1.25,1.5].some(h=>inside(c,x,y+h,z,BODY,.12))};
// only going further INTO something is stopped, so he can always walk back out
function hitsSolid(x,z){
  if([...near(x,z),...doorSolids(x,z)].some(c=>bodyIn(c,x,z)&&!bodyIn(c,P.x,P.z)))return true;
  return [cashier,vendor,vendor2,usher,{g:hallRoom.BD.man}].some(p=>{const q=p&&p.g&&p.g.position;if(!q||Math.abs(q.y-P.y)>1.2)return false;
    const d=Math.hypot(x-q.x,z-q.z);return d<.6&&d<Math.hypot(P.x-q.x,P.z-q.z)});
}
// the camera stops just in front of the first thing between his head and where it wants to be
function cameraClear(v){
  const ox=P.x,oy=P.y+1.6,oz=P.z,dx=v.x-ox,dy=v.y-oy,dz=v.z-oz,len=Math.hypot(dx,dy,dz);if(len<.1)return;
  const n=Math.ceil(len/.1),doors=doorSolids(ox,oz);let safe=0;
  for(let i=1;i<=n;i++){const t=i/n,x=ox+dx*t,y=oy+dy*t,z=oz+dz*t;
    const hit=c=>inside(c,x,y,z,.24,.24)&&!inside(c,ox,oy,oz,0,0)&&(!inside(c,ox,oy,oz,.24,.24)||inside(c,x,y,z,0,0));if(near(x,z).some(hit)||doors.some(hit))break;safe=t}
  if(safe<1)v.set(ox+dx*safe,oy+dy*safe,oz+dz*safe);
}
function buildSolids(){
  // moving things (doors, gate, people, ropes) have their own rules
  const skip=new Set([window.__boothOp&&window.__boothOp.g,gateL,gateR,man.g,cashier.g,usher.g,vendor.g,vendor2.g,hallRoom.BD.man,hallRoom.BD.leaf,hallRoom.BD.boothDoor,prDoorG,prDoor2,balStairDoor,mk.a,screenMesh,...exitDoors.map(e=>e.d.g),...ropes,...leaves.map(l=>l[0]),hallRoom.ceilLights,...SEATS.map(c=>c.who)]);
  scene.updateMatrixWorld(true);
  const size=new T.Vector3();
  const collect=o=>o.children.forEach(c=>{
    if(skip.has(c)||!c.visible||c.userData.soft)return;
    const g=c.isMesh&&c.geometry,m=c.material;
    if(g&&/^(Box|Cylinder|Sphere|Cone)Geometry$/.test(g.type)&&!(m.transparent&&m.opacity<.2)){
      if(!g.boundingBox)g.computeBoundingBox();
      g.boundingBox.getSize(size).multiply(c.scale);
      const big=Math.max(Math.abs(size.x),Math.abs(size.y),Math.abs(size.z));
      if(big>.08&&(g.type==='BoxGeometry'||big<30))addSolid(c.matrixWorld,g.boundingBox);
    }
    else if(g&&g.type==='PlaneGeometry'&&!m.transparent){g.computeBoundingBox();g.boundingBox.getSize(size).multiply(c.scale);
      if(Math.abs(size.x)>1.5&&Math.abs(size.y)>1.5)addSolid(c.matrixWorld,g.boundingBox,true)}
    collect(c);
  });
  collect(scene);
  // every chair, with whoever is in it
  SEATS.forEach(c=>addSolid(new T.Matrix4().makeTranslation(c.x,c.y,c.z),new T.Box3(new T.Vector3(-.45,0,-.35),new T.Vector3(.45,1.4,.5))));
}
buildSolids();
mergeStatic();
// the red curtain in front of the screen (lib/curtain.js)
let curtain=null;
try{
  scene.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(screenMesh),w=Math.min(HW-.4,Math.max(-b.min.x,b.max.x)+.9);
  curtain=window.buildCurtain(T,scene,root,{x:w,top:HY+hallRoom.HH-.1,bottom:b.min.y-.4,z:x=>SZ+SR-Math.sqrt(Math.max(0,SR*SR-x*x))+.75});
}catch(err){console.error('curtain',err)}
washrooms.forEach(r=>washDoors.push(r.doors(root,()=>({girl:avGirl,name:avName}))));

// ---------- Cheers Paper Blast (celebration confetti burst from both hands inside the hall) ----------
const cheersBtn=document.createElement('button');
cheersBtn.className='stand';cheersBtn.id='cheersbtn';
cheersBtn.style.cssText='right:14px;bottom:164px;left:auto;transform:none;display:none';
cheersBtn.textContent='\uD83C\uDF89 Cheers Paper Blast (N)';
root.appendChild(cheersBtn);
const cheersList=[],cheersGeo=new T.PlaneGeometry(.38,.12);
const cheersCols=[0xffd45a,0xff3b5c,0xff8a24,0xffffff,0x38d8ff,0xd95aff,0x4ef080];
const cheersMats=cheersCols.map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
let cheerArmT=0;
const boothMats=cheersCols.map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,fog:false}));
// film playing with the lights Dim or Off: black paper; otherwise its own colours
function cheersTint(){const d=document.getElementById('hall').classList.contains('playing')&&lamp!=='on';cheersMats.forEach((m,i)=>m.color.setHex(d?0:cheersCols[i]))}
// the paper stops at walls, doors and the ceiling, then flutters down on the side it was thrown from
function cheersBlocked(x,y,z){
  if(Math.abs(P.x)<HW&&Math.abs(x)>HW-.25&&z<-35.2)return true;
  const hit=c=>inside(c,x,y,z,.18,0);
  return near(x,z).some(hit)||doorSolids(P.x,P.z).some(hit);
}
function cheersMove(pos,dx,dz){
  const n=Math.ceil(Math.hypot(dx,dz)/.12)||1;
  if(cheersBlocked(pos.x,pos.y,pos.z)){   // already touching something: only let it move back towards the man
    if((P.x-pos.x)*dx+(P.z-pos.z)*dz<=0)return false;
    pos.x+=dx;pos.z+=dz;return true;
  }
  for(let i=0;i<n;i++){
    if(cheersBlocked(pos.x+dx/n,pos.y,pos.z+dz/n))return false;
    pos.x+=dx/n;pos.z+=dz/n;
  }
  return true;
}
function cheersBlast(){
  if(state.done)return;
  const seatedMode=!!state.seated,booth=inProjSeat();
  // the big throw up to the screen is only for the hall; everywhere else it is a small toss just above him
  const inHall=Math.abs(P.x)<HW&&P.z<-35.2&&P.z>SZ-3.2&&P.y<ROOF_Y-1.2&&!washrooms.some(r=>r.inside(P.x,P.z,P.y));
  const small=!booth&&!inHall;
  if(!seatedMode)cheerArmT=1.2;
  // Aim forward towards screen when seated, otherwise along player facing direction
  const ang=seatedMode&&!small?Math.atan2(-P.x,SZ-P.z):P.ry;
  const fwdX=Math.sin(ang),fwdZ=Math.cos(ang),rtX=Math.cos(ang),rtZ=-Math.sin(ang);
  // N: the paper flies up and forward until, from where you look, it is as high as the top of the screen
  const top=screenMesh.position.y+SH*screenMesh.scale.y/2,dist=Math.max(6,cam.position.z-SZ);
  for(const side of [-1,1]){
    const hx=P.x+rtX*side*.34+fwdX*(seatedMode?.55:.32),hy=P.y+(seatedMode?1.22:1.48),hz=P.z+rtZ*side*.34+fwdZ*(seatedMode?.55:.32);
    for(let i=0;i<(booth?35:70);i++){
      const way=.2+Math.random()*.4,go=way*dist*1.2;   // way: how far towards the screen
      const rise=Math.max(3,cam.position.y+(top-cam.position.y)*way*(.8+Math.random()*.3)-hy);
      const m=new T.Mesh(cheersGeo,(booth||small?boothMats:cheersMats)[i%cheersMats.length]);
      if(booth)m.scale.setScalar(.18);else if(small)m.scale.setScalar(.34);
      m.position.set(P.x,hy,P.z);cheersMove(m.position,hx-P.x,hz-P.z);   // never start behind a wall
      m.rotation.set(Math.random()*6.28,Math.random()*6.28,Math.random()*6.28);
      scene.add(m);
      const sp=1.8+Math.random()*4.2,a=Math.random()*Math.PI*2;
      // in the projector room the paper stays close: a small toss that falls inside the room
      const k=booth?.12:.35,ahead=booth?.2+Math.random()*.5:small?.5+Math.random()*1.2:go,out=booth?.25:.5;
      cheersList.push({
        m,
        vx:Math.cos(a)*sp*k+fwdX*ahead+rtX*side*out,
        vy:booth||small?2.5+Math.random()*1.8:Math.sqrt(13.6*rise),
        vz:Math.sin(a)*sp*k+fwdZ*ahead+rtZ*side*out,
        rx:(Math.random()-.5)*11,ry:(Math.random()-.5)*11,rz:(Math.random()-.5)*11,
        life:0,landed:false,rest:0,stay:6+Math.random()*2,seed:Math.random()*6.28
      });
    }
  }
  if(actx)try{
    const buf=actx.createBuffer(1,actx.sampleRate*.18,actx.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.5)*.35;
    const src=actx.createBufferSource();src.buffer=buf;src.connect(actx.destination);src.start();
  }catch(_){}
  say('\uD83C\uDF89 Cheers! Your paper blast!');
}
// Press C: confetti cannon cheer blast from near & both sides of the screen
function screenCheersBlast(){
  if(state.done)return;
  const booth=inProjSeat();   // far from the screen: bigger, coloured paper
  const cannons=[
    {x:-(HW-1.5),y:HY+1.0,z:SZ+2.6,inX:5.5},
    {x:(HW-1.5),y:HY+1.0,z:SZ+2.6,inX:-5.5},
    {x:-HW*.42,y:HY+.85,z:SZ+2.2,inX:1.8},
    {x:HW*.42,y:HY+.85,z:SZ+2.2,inX:-1.8}
  ];
  for(const cn of cannons){
    for(let i=0;i<45;i++){
      const m=new T.Mesh(cheersGeo,(booth?boothMats:cheersMats)[(i+(cn.x>0?2:0))%cheersMats.length]);
      if(booth)m.scale.setScalar(3.5);
      m.position.set(cn.x+(Math.random()-.5)*.9,cn.y,cn.z+(Math.random()-.5)*.8);
      m.rotation.set(Math.random()*6.28,Math.random()*6.28,Math.random()*6.28);
      scene.add(m);
      const sp=1.2+Math.random()*3.4,a=Math.random()*Math.PI*2;
      cheersList.push({
        m,
        vx:cn.inX*(.6+Math.random()*.7)+Math.cos(a)*sp*.65,
        vy:12.0+Math.random()*6.2,
        vz:2.4+Math.random()*4.8+Math.sin(a)*sp*.45,
        rx:(Math.random()-.5)*11,ry:(Math.random()-.5)*11,rz:(Math.random()-.5)*11,
        life:0,landed:false,rest:0,stay:6+Math.random()*2,seed:Math.random()*6.28
      });
    }
  }
  if(actx)try{
    const buf=actx.createBuffer(1,actx.sampleRate*.22,actx.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.2)*.38;
    const src=actx.createBufferSource();src.buffer=buf;src.connect(actx.destination);src.start();
  }catch(_){}
  say('\uD83C\uDF8A Screen Cheers Blast! (C)');
}
// Subtle Rooftop quick-access button (only visible when in Projector Room or on the Rooftop)
const roofBtn=document.createElement('button');
roofBtn.className='stand';roofBtn.id='roofbtn';
roofBtn.style.cssText='right:14px;bottom:212px;left:auto;transform:none;display:none';
roofBtn.textContent='\u2601 Rooftop Terrace';
root.appendChild(roofBtn);
roofBtn.onclick=()=>{
  if(P.y>=ROOF_Y-1.2){P.x=-16.85;P.z=-16.8;P.y=PRH;P.ry=0;say('Back on Projector Room landing')}
  else{P.x=-16.85;P.z=-32.5;P.y=ROOF_Y;P.ry=0;say('Welcome to the Krishna Cinema Rooftop Terrace!')}
  man.g.position.set(P.x,P.y,P.z);man.g.rotation.y=P.ry;
};
cheersBtn.onclick=cheersBlast;

// ---------- loop ----------
let last=performance.now(),raf=0,drawnKey='',drawnAt=0,drawnZoom=1;
const MAX_PR=Math.min(devicePixelRatio||1,2);
let pr=MAX_PR,ema=.0167,frames=0,calm=0;
function resize(){const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;drawnKey='';ren.setPixelRatio(pr);ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.9?72:58;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
// in the projector room and on its stairs, lamps far from it are switched off and the picture is drawn at normal sharpness
let prLight=false;
function lightenBooth(on){
  if(on===prLight)return;prLight=on;
  scene.children.forEach(l=>{if(l.isPointLight&&!(Math.abs(l.position.x)<=12.5&&l.position.z<=-20))l.visible=!on});
}
// theatre sound: full inside the hall (Dress Circle, Balcony) and the projector room, faint and dull outside; an open door lets more through
function roomSound(){
  if(!window.filmRoom||state.done)return;   // back at the film: keep the full sound of your seat
  if(P.y>=ROOF_Y-1.2){window.filmRoom(0,420);return}   // on the roof: no theatre sound at all
  const up=P.y>PRH-2;
  const inside=up?(P.y<ROOF_Y-1.2&&inPR()&&P.x>-6.25):(Math.abs(P.x)<HW&&P.z<DZ);
  if(inside){window.filmRoom(1,20000);return}
  const near=(open,x,z,y)=>open*Math.max(0,1-Math.hypot(P.x-x,P.z-z)/8)*(Math.abs(P.y-y)<4?1:0);
  const leak=Math.max(near(doorOpen,0,DZ,0),near(balOpen,HW,SS.doorZ,TOPLO+1.5),near(window.__boothDoorOpen||0,-6.2,-31,PRH));
  // the film comes through the walls: bass and a little of the voices, strongest just outside the doors, fading as you walk away
  const close=Math.max(0,1-Math.hypot(Math.max(0,Math.abs(P.x)-HW),Math.max(0,P.z-DZ))/40)*(P.y>=ROOF_Y-1.2?.3:1);
  window.filmRoom(.14+.18*close+.4*leak,420+330*close+2700*leak*leak);
}
// "Skip intro" belongs to the start only: once he has been inside the hall or taken a seat, it stays away
function hideSkip(){const b=$('wskip');if(b.style.display!=='none'||!b.hidden){b.hidden=true;b.style.display='none'}}
let due=0,filmEma=.0167,filmFrames=0,filmSlow=false;
function loop(now){
  raf=requestAnimationFrame(loop);
  if(now<due-3)return;due=Math.max(due+1000/60,now);doorCache=null;   // 60 pictures a second, also on 120/144 Hz screens
  // while a film plays, draw the walking view on every screen refresh (up to 60 fps) at normal sharpness
  const playing=(()=>{const x=$('video');return !!(x&&!x.paused&&filmLoaded())})();
  const booth=inPR()&&P.y<ROOF_Y-1.2;lightenBooth(booth);
  roomSound();
  if(state.seated||(Math.abs(P.x)<HW&&P.z<DZ))hideSkip();
  const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;
  const least=Math.min(MAX_PR,1.5);   // keep crisp HD resolution
  if(playing||booth){
    // stay sharp during the film; only if this computer cannot hold a smooth rate, go back to normal sharpness for good
    if(!filmSlow&&raw<.5){filmEma+=(raw-filmEma)*.05;if(++filmFrames>120&&filmEma>.021)filmSlow=true}
    const cap=Math.min(MAX_PR,filmSlow?1:1.5);if(pr!==cap){pr=cap;resize()}}
  else if(pr<least){pr=least;resize()}
  if(!playing&&!booth&&raw<.5){ema+=(raw-ema)*.06;if(++frames%45===0){
    if(ema>.032&&pr>least){pr=Math.max(least,pr*.9);resize();ema=.0167;calm=0}
    else if(ema<.016&&pr<MAX_PR&&++calm>4){pr=Math.min(MAX_PR,pr*1.12);resize();ema=.0167;calm=0}
    else if(ema>=.016)calm=0}}
  if(!scene.userData.real){scene.userData.real=true;if(window.realize)window.realize(T,scene)}
  if(marqueeBulbs.length){const phase=Math.floor(now/260);for(let i=0;i<marqueeBulbs.length;i++){const litBulb=((Math.floor(i/2)+phase)%3)===0;marqueeBulbs[i].color.setHex(litBulb?0xfff0be:0xc98a2e)}}
  if(popGlows.length)popGlows[0].material.opacity=.38;
  // Live realistic animations: ON AIR beacon pulse, dancing audio VU meters in booth, subtle staff breathing/idle motion
  {const t=now*.001;
   if(window.__tickPrDoors)window.__tickPrDoors(dt);if(window.__tickStairDoor)window.__tickStairDoor(dt);
   if(window.__onAir){const p=.68+.32*Math.sin(t*3.2);window.__onAir.glow.material.opacity=.28+.24*p;window.__onAir.mat.color.setRGB(p,.22*p,.22*p)}
   if(window.__vuDraw&&P.y>PRH-2&&P.z<-26&&(!loop._vuAt||now-loop._vuAt>280)){loop._vuAt=now;window.__vuDraw(t)}
   if(window.__boothOp){
     const op=window.__boothOp,cy=t%10,slide=Math.sin(t*1.4),tap=Math.sin(t*8.0);
     // Clearly turns torso & head between dual monitors, audio mixer faders & 4K projector
     op.g.rotation.y=cy>7.6?-0.34+Math.sin(t*1.8)*.08:Math.sin(t*.75)*.22;
     op.head.rotation.y=cy>7.6?-0.32+Math.sin(t*2.0)*.14:Math.sin(t*1.05)*.38;
     op.head.rotation.x=cy>7.6?-.06:.14+Math.sin(t*1.8)*.08;
     // Lively visible arm motions: typing on keyboard & sliding mixer console faders
     if(op.armL){op.armL.rotation.x=-1.47+Math.max(0,tap)*.07+Math.sin(t*2.2)*.02;op.armL.rotation.z=.10+slide*.22}
     if(op.armR){op.armR.rotation.x=-1.47+Math.max(0,-tap)*.07+Math.cos(t*1.9)*.02;op.armR.rotation.z=-.10+Math.cos(t*1.35)*.26}
     op.g.children[0].position.y=1.12+Math.sin(t*2.4)*.018;
     op.g.children[0].rotation.x=.09+Math.sin(t*1.2)*.05;
   }
   if(cashier&&cashier.head&&!cashier.waving){cashier.head.rotation.y=Math.sin(t*.55)*.14;cashier.g.children[0].position.y=1.12+Math.sin(t*1.9)*.01}
   if(vendor&&vendor.head){vendor.head.rotation.y=Math.sin(t*.48+1.2)*.16;vendor.g.children[0].position.y=1.12+Math.sin(t*2.0+.8)*.01}
   if(usher&&usher.head&&!checking){usher.head.rotation.y=Math.sin(t*.45+2.1)*.12;usher.g.children[0].position.y=1.12+Math.sin(t*1.85+1.4)*.01}
  }
  update(dt);shoesOnSteps();
  // Cheers button visibility & fluttering confetti physics
  if(cheersList.length)cheersTint();
  cheersBtn.style.display=(!state.seated&&!state.done&&modal.style.display!=='flex')?'block':'none';
  roofBtn.style.display=(P.y>=ROOF_Y-1.2&&!state.seated&&!state.done)?'block':'none';
  {const t=P.y>=ROOF_Y-1.2?'\u2B07 Back to Booth':'\u2601 Rooftop Terrace';if(roofBtn.textContent!==t)roofBtn.textContent=t}
  if(cheerArmT>0){cheerArmT=Math.max(0,cheerArmT-dt);const k=Math.min(1,cheerArmT*2.2);man.armL.rotation.x=-2.4*k;man.armR.rotation.x=-2.4*k}
  for(let i=cheersList.length-1;i>=0;i--){
    const p=cheersList[i];p.life+=dt;
    if(p.landed){
      p.rest+=dt;
      if(p.rest>=p.stay){scene.remove(p.m);cheersList.splice(i,1);continue}
      const fade=p.stay-p.rest;if(fade<1.5)p.m.scale.setScalar(Math.max(.01,fade/1.5)*(p.s0||(p.s0=p.m.scale.x)));
      continue;
    }
    if(p.life>30){scene.remove(p.m);cheersList.splice(i,1);continue}
    p.vy-=6.8*dt;p.vx*=.985;p.vz*=.985;
    if(p.vy<-2.6)p.vy=-2.6;
    if(!cheersMove(p.m.position,p.vx*dt+Math.sin(p.life*5+p.seed)*.012,p.vz*dt+Math.cos(p.life*4.5+p.seed)*.012))p.vx=p.vz=0;
    if(p.vy>0&&cheersBlocked(p.m.position.x,p.m.position.y+p.vy*dt,p.m.position.z))p.vy=0;
    p.m.position.y+=p.vy*dt;
    const fl=groundY(p.m.position.x,p.m.position.z)+.04;
    if(p.m.position.y<=fl){p.m.position.y=fl;p.vy=0;p.vx=0;p.vz=0;p.m.rotation.set(-Math.PI/2,0,p.seed);p.landed=true;p.rest=0}
    else{p.m.rotation.x+=p.rx*dt;p.m.rotation.y+=p.ry*dt;p.m.rotation.z+=p.rz*dt}
  }
  // Subtle grounded head-bob while walking in 1st-person
  if(!state.seated&&P.sp>.3&&fpOn()){cam.position.y+=Math.sin(now*.012)*.018}
  const rk=state.seated&&window.recline?recline.t:0,ry=cam.position.y,rz=cam.position.z;   // reclined: the head sinks back
  cam.position.y-=.22*rk;cam.position.z+=.3*rk;
  // on a recliner you lie back with your legs up, like the others: posed for this picture only, so walking is untouched
  const lie=state.seated&&window.recline&&recline.pose&&recline.t>.001?recline.t:0;
  let upright=null;
  if(lie){
    upright=man.g.children.map(c=>{delete c.userData.upright;return[c,c.position.clone(),c.quaternion.clone(),c.userData.knee?c.userData.knee.rotation.x:0]});
    recline.pose(man.g,lie);
    man.g.children.forEach(c=>{if(c.userData.knee){c.position.y+=.05*lie;c.position.z+=.1*lie}});
  }
  // Live washroom mirror reflection: optimized single active mirror, resets idle mirrors immediately
  {
    const list=window.__mirList||(window.__mirList=washrooms.flatMap(r=>r.mirrors||[]));
    const mw=window.__mirW||(window.__mirW=new T.Vector3()),mn=window.__mirN||(window.__mirN=new T.Vector3());
    let best=null,bestD=3.4;
    for(let i=0;i<list.length;i++){
      const m=list[i];m.getWorldPosition(mw);
      const d=Math.hypot(mw.x-P.x,mw.z-P.z);
      if(Math.abs(mw.y-(P.y+1.8))<2.0&&d<bestD){best=m;bestD=d}
    }
    const prev=window.__mirPrev;
    if(prev&&prev!==best)prev.material=prev.userData.idleMat;
    window.__mirPrev=best;
    if(best){
      makeMirror();
      if(best!==prev||((window.__mirTick=(window.__mirTick+1)%2)===0)){
        best.getWorldPosition(mw);best.getWorldDirection(mn);
        const mc=window.__mirCam;
        mc.position.set(mw.x,Math.max(mw.y-.35,P.y+1.45),mw.z+mn.z*.08);
        mc.lookAt(P.x,P.y+1.42,P.z);
        const wasVis=man.g.visible;
        man.g.visible=true;best.visible=false;
        const prevRT=ren.getRenderTarget();
        ren.setRenderTarget(window.__mirRT);
        ren.render(scene,mc);
        ren.setRenderTarget(prevRT);
        best.visible=true;man.g.visible=wasVis;
      }
      if(best.material!==window.__mirMat)best.material=window.__mirMat;
    }
  }
  {const film=typeof shownFrame!=='undefined'&&!!$('video').requestVideoFrameCallback;
   const key=[...cam.position.toArray(),...cam.quaternion.toArray()].map(n=>n.toFixed(3)).join()+[cam.fov,cvs.width,cvs.height,typeof vframe!=='undefined'?vframe:0,film?shownFrame:now].join();
   if(!playing||!film||cheersList.length||key!==drawnKey||now-drawnAt>(cam.zoom===drawnZoom?100:30)){drawnZoom=cam.zoom;drawnKey=key;drawnAt=now;ren.render(scene,cam)}}
  if(upright)upright.forEach(([c,p,q,knee])=>{c.position.copy(p);c.quaternion.copy(q);if(c.userData.knee)c.userData.knee.rotation.x=knee;delete c.userData.upright});
  cam.position.y=ry;cam.position.z=rz;
}
function makeMirror(){
      if(!window.__mirRT){
        const rt=new T.WebGLRenderTarget(384,318,{depthBuffer:true,stencilBuffer:false});
        rt.texture.wrapS=T.RepeatWrapping;rt.texture.repeat.x=-1;rt.texture.offset.x=1;
        window.__mirRT=rt;
        window.__mirMat=new T.MeshBasicMaterial({map:rt.texture});
        window.__mirCam=new T.PerspectiveCamera(56,1.18/.98,.1,32);
        window.__mirTick=0;
      }
}
raf=requestAnimationFrame(loop);
chooseAvatar();
// build the washroom mirror and its shaders while the page loads, so walking in doesn't freeze the screen
try{
  makeMirror();
  const prevRT=ren.getRenderTarget();
  ren.setRenderTarget(window.__mirRT);ren.compile(scene,window.__mirCam);
  ren.setRenderTarget(prevRT);ren.compile(scene,cam);
  // the projector-door lobby switches far lamps off, which needs its own shaders: build those now as well, or walking in freezes
  lightenBooth(true);
  ren.setRenderTarget(window.__mirRT);ren.compile(scene,window.__mirCam);
  ren.setRenderTarget(prevRT);ren.compile(scene,cam);
  lightenBooth(false);
  // draw everything once, hidden and far away things too, so doorways and washrooms have nothing left to load when you walk in
  const saved=[];
  scene.traverse(o=>{let lamp=false;o.traverse(c=>{if(c.isLight)lamp=true});saved.push([o,o.visible,o.frustumCulled]);o.frustumCulled=false;if(!lamp)o.visible=true});
  [false,true].forEach(dark=>{lightenBooth(dark);ren.setRenderTarget(window.__mirRT);ren.render(scene,window.__mirCam);ren.setRenderTarget(prevRT);ren.render(scene,cam)});
  lightenBooth(false);
  saved.forEach(([o,v,f])=>{o.visible=v;o.frustumCulled=f});
  scene.traverse(o=>{const mm=o.material;if(mm)[].concat(mm).forEach(x=>{if(x.map&&x.map.image&&!x.map.isVideoTexture&&!x.map.isRenderTargetTexture&&!(x.map.image instanceof HTMLVideoElement))ren.initTexture(x.map)})});
}catch(err){console.error('warm-up',err)}
// for testing only: ?walkdebug lets a test teleport the man
if(/walkdebug/.test(location.search))window.__walk={P,state,place,keys,counterFlow,finish,seatMarks,free,groundY,ren,scene,intro(v){introT=v}};
})();

;Object.defineProperty(window,'__kcSignature',{value:'KC-NP-7Q4X9M2'});
