/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* The hall, built in one place so the walk-through and the 3D film view show the very same room.
   Local coordinates: floor y=0, the door wall at z=-34, the screen end at z=-80, seats in the middle. */
(function(){
// the climb from the hall door to the hall: NS steps up, each RH high and TD deep, so the hall floor is HY above the lobby
// Keep original stair footprint (TD=.28, SWD=4.8) so stairs clear Row H seats 11-15 cleanly while keeping luxury finishes
const NS=50,RH=.18,TD=.28,STZ=-35.2,SWD=4.8,HY=NS*RH,ZE=STZ-NS*TD;
// the hall itself (seats, screen) was laid out for a 16-step climb ending at ZEL; more steps push it back by OZ
const ZEL=STZ-16*TD,OZ=ZE-ZEL;
// the balcony: a deck BY above the hall floor over the back of the hall (R-local z from BF back to the door wall), reached by NB steps up each side wall
const NB=25,BY=8.8,BF=-44.6,BMID=-38.7,TH=.9;
// the way up to the balcony: a stairway beside the hall, entered from a door in the right wall of the lobby.
// It climbs SN steps (the hall's NS plus the balcony's NB, so it ends level with the balcony deck) and ends on a landing
// that has a door into the balcony, in the front row on the right. All of this is in door-wall (world) z.
const HWID=19,HHID=19;   // half the width of the hall and the height of its walls (they were 12 and 13)
window.HALL_HW=HWID;window.HALL_HH=HHID;
const SN=NS+NB,SX0=HWID+.4,SX1=SX0+6,SZ0=-30.6,SZE=SZ0-SN*TD,SZB=SZE-7;   // x of the stair walls, first riser, top of the climb, back wall of the landing
const LDZ=-27.5,LDW=3,LDH=3.6;                  // the door in the lobby wall: centre z, width, height
const BDZ=-43.4+OZ,BDW=2.2,BDH=3.5;             // the door into the balcony: centre z (front row), width, height
const STAIRTOP=HY+BY,SRH=STAIRTOP/SN;
// ---- the two exits (all in door-wall world z) ----
// Balcony exit: a door in the LEFT wall opposite the entry door, its own stairs down towards the street, a door in the front of the building.
// Dress Circle exit: a door in the RIGHT wall near the screen, its own stairs down, a door in the side of the building.
const XDZ=-53.7+OZ,XDY=HY+.15;                     // Dress Circle exit door: centre z (the gap between rows D and E) and its sill height
const XZT=XDZ-2.8,XZB=XZT-NS*TD,XZE=XZB-6;         // top of its stairs, foot of its stairs, far wall
const XSD=XZB-3;                                   // centre z of the Dress Circle street door (side of the building)
const XFX=-(SX0+SX1)/2;                            // centre x of the Balcony street door (centered in corridor)
// the dress circle rises in small steps from row E to row T (rows A-D stay flat): each row is TSTEP higher than the one in front.
// The top of the stairs is level with row Q, so from there you step down row by row towards the screen.
// people and the avatar: deeper, matte colours with gentle highlights (only their own materials; the theatre lighting is unchanged)
const personTone=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
{vec3 c=gl_FragColor.rgb*.82;float l=dot(c,vec3(.299,.587,.114));c=max(mix(vec3(l),c,1.06),0.0);
gl_FragColor.rgb=mix(c,.46+(c-.46)*.45,step(.46,c));}`)};
window.softPerson=g=>g.traverse(o=>{const m=o.isMesh&&o.material;if(m&&!m.userData.soft){m.userData.soft=1;m.onBeforeCompile=personTone;m.needsUpdate=true}});
const TSTEP=.15,TZ0=-53.75,TN=8,SLIFT=TSTEP*5,RHS=(HY+SLIFT)/NS,STD=(STZ-ZE-1.3)/NS;   // STD: tread of the centre stairs, so they end at the last grill post
const tierH=zl=>TSTEP*(zl<TZ0?0:Math.min(TN,1+Math.floor((zl-TZ0)/3.5)));   // zl: hall-local z
window.HALL_TIERH=tierH;
// rows listed here share one fixed view: the view from seat J13
window.FRONT_ROWS='JK';
// lens angle that keeps the same width of hall in any window shape
window.frontFov=asp=>Math.max(58,2*Math.atan(Math.tan(29*Math.PI/180)*1.48/asp)*180/Math.PI);
   // the balcony stairway climbs SN equal steps up to the balcony level
   // TH: each balcony row sits this much higher than the one in front
window.HALL_RISE=HY;window.HALL_SHIFT=OZ;
window.buildHall=function(T,parent,opt){
  // speed, same picture: a lamp that is out of range adds no light, so skip its shading work (before any material compiles)
  {const C=T.ShaderChunk,s=C.lights_fragment_begin;
   if(!s.includes('if ( directLight.visible ) RE_Direct'))C.lights_fragment_begin=s.replace(/(getPointLightInfo\( pointLight,[\s\S]*?)RE_Direct\(/,'$1if ( directLight.visible ) RE_Direct(');}
  // view=true: the 3D film view keeps the seats where they are and moves the stairs and lobby instead
  const view=!!(opt&&opt.view);
  const BD={};   // the balcony door: BD.leaf (the door), BD.man (the doorman) and BD.up (his upper body, to nod)
  const Z0=-34,Z1=-80,HW=HWID,HH=HHID,mid=(Z0+Z1)/2,len=Z0-Z1;
  const ln=Z0-(Z1+OZ),mid2=(Z0+Z1+OZ)/2;   // length and middle of the whole room, stairs included
  const N=new T.Group();N.position.z=view?-OZ:0;parent.add(N);   // door wall, stairs, lobby, side walls, ceiling
  // everything inside the hall sits in one group lifted to the top of the stairs; the door wall, lobby and stairs stay on the ground
  const R=new T.Group();R.position.set(0,HY,view?0:OZ);parent.add(R);let tgt=R;
  const lam=(c,x)=>new T.MeshLambertMaterial(Object.assign({color:c},x||{}));
  const bas=(c,x)=>new T.MeshBasicMaterial(Object.assign({color:c},x||{}));
  const box=(w,h,d,m,x,y,z,p)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);(p||tgt).add(q);return q};
  const plane=(w,h,m,x,y,z,ry,p)=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),m);q.position.set(x,y,z);q.rotation.y=ry||0;(p||tgt).add(q);return q};
  const canvasTex=(w,h,paint)=>{const c=document.createElement('canvas'),k=window.CINEMA_LITE&&w>64?.5:1;c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.scale(k,k);paint(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const peacockCbs=[];let peacockImg=null;
  {const im=new Image();im.onload=()=>{peacockImg=im;peacockCbs.splice(0).forEach(fn=>fn(im))};im.src=window.PEACOCK_IMG||'photos/peacock-logo.jpg?v=1';}
  const drawPeacock=(g,cw,ch,im,tex)=>{
    const cx=cw/2,cy=ch*.36,sz=290;
    g.save();g.beginPath();g.arc(cx,cy,sz*.47,0,Math.PI*2);g.clip();
    g.drawImage(im,im.width*.163,im.height*.158,im.width*.684,im.height*.684,cx-sz/2,cy-sz/2,sz,sz);   // trim the plain border round the featherg.restore();
    g.strokeStyle='rgba(230,190,106,.75)';g.lineWidth=4;
    g.beginPath();g.arc(cx,cy,sz*.47,0,Math.PI*2);g.stroke();
    if(tex)tex.needsUpdate=true;
  };
  const dimWatch=[];   // side-wall bars and chair-back numbers: not shown in Dim while you sit and watch a film
  // lists the 3D view uses to dim things with the house lights: [material, colour]
  const lit=[],seatLit=[],lobbyLit=[],fade=[],glows=[],lobbyGlows=[];
  const halo=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const glow=(color,size,x,y,z,list)=>{const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.set(size,size,1);s.position.set(x,y,z);tgt.add(s);(list||glows).push(s);return s};
  function label(text,w,h,o,x,y,z,ry,p,list){
    const px=o.px||1024,t=canvasTex(px,Math.round(px*h/w),(g,cw,ch)=>{
      if(o.bg){g.fillStyle=o.bg;g.fillRect(0,0,cw,ch)}
      if(o.border){g.strokeStyle=o.border;g.lineWidth=Math.max(2,cw/90);g.strokeRect(g.lineWidth,g.lineWidth,cw-2*g.lineWidth,ch-2*g.lineWidth)}
      g.fillStyle=o.fg||'#f4d38c';g.textAlign='center';g.textBaseline='middle';
      const fs=o.size||ch/1.6;g.font='700 '+fs+'px '+(o.font||'system-ui,sans-serif');g.fillText(String(text),cw/2,ch/2);
    });
    const m=bas(0xffffff,{map:t,toneMapped:false});(list||lit).push([m,0xffffff]);
    return plane(w,h,m,x,y,z,ry,p);
  }
  // Rich woven dark black-navy cinema carpet & brushed dark stage plank textures
  const navCarpetTex=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#050a16';g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=4){
      g.fillStyle=y%8?'rgba(255,255,255,.018)':'rgba(0,0,0,.16)';
      g.fillRect(0,y,w,2);
    }
    for(let i=0;i<9000;i++){
      const b=18+(Math.random()*28|0);
      g.fillStyle=`rgba(${b},${b+10},${b+34},0.16)`;
      g.fillRect(Math.random()*w,Math.random()*h,2,2);
    }
  });
  navCarpetTex.wrapS=navCarpetTex.wrapT=T.RepeatWrapping;navCarpetTex.repeat.set(8,10);
  const stageTex=canvasTex(512,256,(g,w,h)=>{
    g.fillStyle='#03060f';g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=32){
      g.fillStyle=y%64?'#050916':'#030610';g.fillRect(0,y,w,31);
      g.fillStyle='rgba(120,150,210,.05)';g.fillRect(0,y+30,w,2);
    }
  });
  stageTex.wrapS=stageTex.wrapT=T.RepeatWrapping;stageTex.repeat.set(6,1);
  const M={floor:lam(0xffffff,{map:navCarpetTex}),ceil:lam(0x040710),stage:lam(0xffffff,{map:stageTex})};
  fade.push([M.floor,0xffffff],[M.stage,0xffffff]);
  // the Balcony floor mat, used in the Balcony and the Dress Circle. tile: how deep one repeat is on the Balcony walkway,
  // so the ribs show at that same size on the Dress Circle floor and its steps
  const matOn=rz=>{const t=navCarpetTex.clone();t.needsUpdate=true;t.repeat.set(8,rz);return lam(0xffffff,{map:t})},tile=(Z0-.5-OZ-BF)/4;
  M.mat=matOn(4);M.matDC=matOn((ZEL-Z1)/tile);M.matRow=matOn(3.5/tile);
  fade.push([M.mat,0xffffff],[M.matDC,0xffffff],[M.matRow,0xffffff]);

  // floor, ceiling, side walls with acoustic panels, the low stage
  const floor=plane(HW*2,ZEL-Z1,M.matDC,0,.03,(ZEL+Z1)/2);floor.rotation.x=-Math.PI/2;   // starts where the stairs end
  const ceil=plane(HW*2,ln,M.ceil,0,HH+HY,mid2,0,N);ceil.rotation.x=Math.PI/2;
  const panel=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#040812';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=32){const gr=g.createLinearGradient(i,0,i+28,0);gr.addColorStop(0,'#02040a');gr.addColorStop(.5,i%128?'#091225':'#050b18');gr.addColorStop(1,'#02040a');g.fillStyle=gr;g.fillRect(i,0,28,h)}g.fillStyle='rgba(110,150,230,.028)';for(let y=0;y<h;y+=64)g.fillRect(0,y,w,2);for(let i=0;i<6000;i++){g.fillStyle='rgba(130,170,255,.025)';g.fillRect(Math.random()*w,Math.random()*h,1,2)}});
  panel.wrapS=panel.wrapT=T.RepeatWrapping;panel.repeat.set(ln/6,2*(HH+HY)/HH);
  M.wall=lam(0xffffff,{map:panel,side:T.DoubleSide});M.wallAll=[];M.ceil.side=T.DoubleSide;   // the side and door walls are finished like the ceiling
  {   // the side walls have doorways in them, so each is cut into pieces that carry on the same panelling
    const W=HH+HY,zA=Z1+OZ,side=(x,ry,holes)=>{
      const piece=(za,zb,y0,y1)=>{
        plane(zb-za,y1-y0,M.ceil,x,(y0+y1)/2,(za+zb)/2,ry,N);
      };
      let z=zA;
      holes.sort((p,q)=>p[0]-q[0]).forEach(([a,b,y0,y1])=>{piece(z,a,0,W);piece(a,b,0,y0);piece(a,b,y1,W);z=b});
      piece(z,Z0,0,W);
    };
    const door=(c,y)=>[c-BDW/2,c+BDW/2,y,y+BDH];
    side(HW,-Math.PI/2,[door(BDZ,STAIRTOP),door(XDZ,XDY)]);   // right: balcony way in, Dress Circle way out
    side(-HW,Math.PI/2,[door(BDZ,STAIRTOP)]);                 // left: balcony way out
  }
  // Smooth angled cinema screen apron slope (replaces the flat stage box; runs flush from screen wall down to hall carpet)
  {const sw=HW*2-1,sShape=new T.Shape();
   sShape.moveTo(0,0);sShape.lineTo(6.5,0);sShape.lineTo(0,1.05);sShape.closePath();
   const sGeo=new T.ExtrudeGeometry(sShape,{depth:sw,bevelEnabled:false});
   sGeo.rotateY(-Math.PI/2);sGeo.translate(sw/2,0,Z1);
   const slope=new T.Mesh(sGeo,M.stage);R.add(slope);
  }

  // Flagship side & back wall architecture: Ceiling-style Horizontal Wall Light Bars + L1 Brushed-Gold Framed Linear AC Grilles
  {
    const brassW=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.8,roughness:0.24});
    const barMat=bas(0xffc98a);lit.push([barMat,0xffc98a]);
    fade.push([brassW,0xdcb052]);
    const sideBar=bas(0xffc98a);lit.push([sideBar,0xffc98a]);dimWatch.push(sideBar);

    const addWallBar=(x,y,z,ry)=>{
      const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;R.add(g);
      box(.24,2.4,.1,barMat,0,0,.05,g);
    };

    const BACK_WALL=Z0-.5-OZ-.08;
    [-1,1].forEach(sd=>{
      const xP=sd*(HW-.09),ry=sd>0?-Math.PI/2:Math.PI/2;
      // Dress Circle side walls Rows F to A: clean horizontal warm light bars aligned with every row (y=9.4)
      [-48.5,-52.0,-55.5,-59.0,-62.5,-66.0].forEach(z=>{const gh=new T.Group();gh.position.set(xP,9.4,z);gh.rotation.y=ry;R.add(gh);box(2.4,.32,.1,sideBar,0,0,.05,gh)});
      // Dress Circle under-Balcony bays: alternating cleanly between the AC grilles (-39.75,-32.75)
      [-43.25,-36.25,-29.25].forEach(z=>addWallBar(xP,6.9,z,ry));
      // Balcony side walls: centered between Balcony AC grilles (-38.9,-32.1), clear above speakers (y<=16.45)
      [-35.5,-28.7].forEach(z=>addWallBar(xP,16.95,z,ry));
    });
    // Back wall — Balcony (single balanced pair flanking projection window) & Dress Circle (aligned with AC grilles)
    [-10.0,10.0].forEach(bx=>addWallBar(bx,16.95,BACK_WALL,Math.PI));
    [-14.2,-4.5,4.5,14.2].forEach(bx=>addWallBar(bx,6.9,BACK_WALL,Math.PI));
    // Dress Circle H–T underside ceiling: 3x3 grid aligned cleanly with the aisles (x=-12, 0, 12)
    [-12.0,0,12.0].forEach(cx=>[-42.0,-35.0,-28.0].forEach(cz=>box(.32,.08,2.4,barMat,cx,BY-.54,cz,R)));
    // L1: Brushed-Gold Framed Linear AC Grilles (evenly spaced at exact midpoints between wall speakers)
    const acGrilleTex=canvasTex(512,192,(g,w,h)=>{
      g.fillStyle='#0d1729';g.fillRect(0,0,w,h);
      g.strokeStyle='#dfb458';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
      g.fillStyle='#050a14';g.fillRect(22,22,w-44,h-44);
      g.strokeStyle='rgba(255,228,166,.22)';g.lineWidth=2;g.strokeRect(22,22,w-44,h-44);
      for(let i=0;i<4;i++){
        g.fillStyle='#2a3b56';
        g.fillRect(38,38+i*32,w-76,14);
        g.fillStyle='#465d82';
        g.fillRect(38,38+i*32,w-76,3);
      }
      g.fillStyle='#4ade80';g.beginPath();g.arc(w-40,h-32,5,0,Math.PI*2);g.fill();
    });
    const acGrilleMat=lam(0xffffff,{map:acGrilleTex});
    fade.push([acGrilleMat,0xffffff]);
    const addGrille=(x,y,z,w,h,ry)=>{
      const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;R.add(g);
      box(w,h,.1,brassW,0,0,0,g);
      plane(w-.08,h-.08,acGrilleMat,0,0,.056,0,g);
    };
    [-1,1].forEach(sd=>{
      const xG=sd*(HW-.12),ry=sd>0?-Math.PI/2:Math.PI/2;
      // Dress Circle upper supply grilles: exact midpoints between side-wall speakers (uniform 6.8–7.0m rhythm)
      [-66.3,-59.5,-46.75,-39.75,-32.75].forEach(z=>addGrille(xG,6.9,z,2.3,.82,ry));
      // Dress Circle lower return-air grilles: aligned directly under supply grilles
      [-66.3,-46.75,-32.75].forEach(z=>addGrille(xG,1.6,z,1.8,.68,ry));
      // Balcony upper supply grilles: exact midpoints of Balcony speakers (-40.6/-37.2 and -33.8/-30.4)
      [-38.9,-32.1].forEach(z=>addGrille(xG,BY+6.1,z,2.2,.78,ry));
    });
    // Back wall Dress Circle grilles: exact midpoints between (-11.5,-7) and (7,11.5)
    [-9.25,9.25].forEach(bx=>addGrille(bx,7.3,Z0-.5-OZ-.18,2.4,.85,Math.PI));
  }

  // ceiling group (landscape long beams and tile bars removed per user request)
  const overhead=new T.Group();R.add(overhead);
  M.beam=bas(0x2a2229);M.tile=bas(0x17121a);
  M.rim=lam(0x8d8598);M.cone=lam(0x0b0a0e);

  // hall lights, exit signs
  M.strip=bas(0xffc98a);lit.push([M.strip,0xffc98a]);
  const ceilLights=new T.Group();R.add(ceilLights);ceilLights.visible=false;   // seen only with the Lights button On
  [-15,-8,8,15].forEach(x=>{for(let z=-26;z>-76;z-=9){box(.5,.1,2.4,M.strip,x,HH-.5,z,ceilLights)}});
  const exit={bg:'#05200f',fg:'#38e07a',border:'#38e07a',px:256,size:44};
  label('EXIT \u2192',2.2,.6,exit,-HW+.08,STAIRTOP+BDH+.55,BDZ,Math.PI/2,N);    // balcony way out
  label('EXIT \u2192',2.2,.6,exit,HW-.08,XDY+BDH+.78,XDZ,-Math.PI/2,N);          // Dress Circle way out

  // surround speakers all round the room (360): the hall side walls, high up on the side walls, the balcony side walls,
  // and the back (door) wall. Nothing is placed beside the screen. Each is a small tweeter over a big woofer.
  const cabinet=lam(0x050506);
  const disc=(r,mat,x,y,z,p)=>{const m=new T.Mesh(new T.CircleGeometry(r,20),mat);m.position.set(x,y,z);p.add(m)};
  // ultra-luxury all-black stealth speaker front: obsidian matte baffle, piano-black outline & rings, woven black cone, jet-black dust cap.
  const faceTex=canvasTex(384,624,(g,w,h)=>{
    const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#0c0c0e');bg.addColorStop(.45,'#020203');bg.addColorStop(1,'#08080a');g.fillStyle=bg;g.fillRect(0,0,w,h);
    const blk=(x0,y0,x1,y1)=>{const q=g.createLinearGradient(x0,y0,x1,y1);[[0,'#060607'],[.28,'#1b1b1f'],[.52,'#08080a'],[.78,'#202025'],[1,'#050506']].forEach(([a,c])=>q.addColorStop(a,c));return q};
    const circle=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill()};
    const line=(x,y,r,t,st)=>{g.beginPath();g.arc(x,y,r,0,7);g.lineWidth=t;g.strokeStyle=st;g.stroke()};
    // double stepped piano-black outer outline & recessed black inner bevel
    g.strokeStyle=blk(0,0,w,h);g.lineWidth=14;g.strokeRect(8,8,w-16,h-16);
    g.strokeStyle='#010102';g.lineWidth=4;g.strokeRect(18,18,w-36,h-36);
    g.strokeStyle='#18181c';g.lineWidth=2;g.strokeRect(26,26,w-52,h-52);
    const dome=(x,y,r,a,b,c)=>{const q=g.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);q.addColorStop(0,a);q.addColorStop(.48,b);q.addColorStop(1,c);circle(x,y,r,q)};
    const driver=(x,y,r)=>{
      circle(x,y,r+10,'#010102');                                                      // recessed shadow groove
      circle(x,y,r,blk(x-r,y-r,x+r,y+r));                                              // glossy jet-black bezel ring
      circle(x,y,r*.88,'#040405');                                                     // inner black lip
      dome(x,y,r*.82,'#17171a','#09090b','#020203');                                   // matte black rubber surround
      dome(x,y,r*.68,'#020203','#070709','#141417');                                   // deep black concave cone
      // subtle black-on-black woven carbon-fiber cone pattern
      g.strokeStyle='rgba(36,36,42,.38)';g.lineWidth=1.1;
      for(let i=0;i<72;i++){const t=i/72*Math.PI*2;g.beginPath();g.moveTo(x+Math.cos(t)*r*.27,y+Math.sin(t)*r*.27);g.lineTo(x+Math.cos(t+.35)*r*.66,y+Math.sin(t+.35)*r*.66);g.stroke()}
      for(let i=0;i<72;i++){const t=i/72*Math.PI*2;g.beginPath();g.moveTo(x+Math.cos(t)*r*.27,y+Math.sin(t)*r*.27);g.lineTo(x+Math.cos(t-.35)*r*.66,y+Math.sin(t-.35)*r*.66);g.stroke()}
      line(x,y,r*.69,2.2,'#1b1b1f');
      line(x,y,r*.27,5.5,blk(x-r*.3,y-r*.3,x+r*.3,y+r*.3));
      dome(x,y,r*.24,'#1e1e23','#09090b','#010102');                                   // satin jet-black dust cap
      for(let i=0;i<8;i++){const t=(i+.5)/8*Math.PI*2,sx=x+Math.cos(t)*r*.935,sy=y+Math.sin(t)*r*.935;dome(sx,sy,r*.034,'#222227','#0c0c0e','#020203')}
    };
    driver(w/2,h*.69,139);driver(w/2,h*.235,67);
    // subtle embossed black-on-black badge detail
    g.fillStyle='#19191e';g.textAlign='center';g.textBaseline='middle';g.font='600 18px Georgia,serif';g.fillText('K R I S H N A',w/2,h*.43);
    g.fillRect(w/2-48,h*.452,96,2);
    // corner anodized black hex bolts
    [[42,42],[w-42,42],[42,h-42],[w-42,h-42]].forEach(([x,y])=>{dome(x,y,8,'#202025','#0d0d10','#020203')});
  });
  faceTex.anisotropy=8;
  const faceM=new T.MeshLambertMaterial({map:faceTex,emissive:0xffffff,emissiveMap:faceTex,emissiveIntensity:.08});
  const spGold=lam(0x050506);
  fade.push([faceM,0xffffff],[spGold,0x050506]);
  const faceG=new T.PlaneGeometry(.8,1.3),ringBig=new T.TorusGeometry(.29,.02,10,40),ringSmall=new T.TorusGeometry(.14,.013,8,32);
  const speakerFace=u=>{
    const put=(geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);u.add(q)};
    put(faceG,faceM,0,0,.202);
    put(ringBig,spGold,0,-.247,.21);put(ringSmall,spGold,0,.345,.208);                    // matte black raised rings round both drivers
  };
  // turn: which way it faces (0 = +z); tilt: angle it points down towards the audience
  function speaker(x,y,z,turn,tilt){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=turn;R.add(g);
    const u=new T.Group();u.rotation.x=tilt||0;g.add(u);
    box(.8,1.3,.4,cabinet,0,0,0,u);
    speakerFace(u);
  }
  const SPZ0=-68,SPZ1=-27.5,SPSTEP=3.4,BACKZ=Z0-.5-OZ-.25;   // first and last speaker along the side walls; the door wall's inner face
  // 1) hall side walls, ear level (as before)
  for(let z=-68;z<=-51;z+=SPSTEP){speaker(-HW+.25,5,z,Math.PI/2);speaker(HW-.25,5,Math.abs(z+54.4)<.01?-55.6:z,-Math.PI/2)}
  // 2) side walls, top of the wall, all the way from the front of the hall to the back of the balcony, tilted down at the seats
  for(let z=SPZ0;z<=SPZ1;z+=SPSTEP){speaker(-HW+.25,HH-3.2,z,Math.PI/2,.3);speaker(HW-.25,HH-3.2,z,-Math.PI/2,.3)}
  // 3) balcony side-wall lower speakers (J–P) removed per user request; upper row (HH-3.2), back wall & ceiling speakers kept
  // 4) back (door) wall: a high row and a balcony-level row, facing the screen (removed -3 and 3 behind Balcony P11/P15)
  [-15,-9,9,15].forEach(x=>speaker(x,HH-3.2,BACKZ,Math.PI,.3));
  [-13,-7,7,13].forEach(x=>speaker(x,BY+5.4,BACKZ,Math.PI,.12));
  // 5) ceiling speakers: hung from the ceiling beside the side walls and along the back wall, pointing straight down at the seats
  function ceilingSpeaker(x,z,turn){
    const g=new T.Group();g.position.set(x,HH-.2,z);g.rotation.y=turn||0;R.add(g);
    const u=new T.Group();u.rotation.x=Math.PI/2;g.add(u);   // turns the front face to point down
    box(.8,1.3,.4,cabinet,0,0,0,u);
    speakerFace(u);
  }
    // Full 360° overhead Dolby Atmos ceiling speaker array (Dress Circle to Balcony Row P, clear of light strips at x=±15,±8)
    [-68,-59,-50,-41,-32,-26].forEach(z=>{ceilingSpeaker(-5.0,z);ceilingSpeaker(5.0,z)});
    [-64,-52,-40,-29].forEach(z=>{ceilingSpeaker(-13.5,z);ceilingSpeaker(13.5,z)});
    [-60,-46,-32].forEach(z=>ceilingSpeaker(0,z));

  // 6) Dress Circle rows F to T, under the balcony: one on each side wall beside every row, and a row along the back wall
  [-48.5,-45,-41.5,-38,-34.5,-31,-27.5].forEach(z=>{const y=5+tierH(z);speaker(-HW+.25,y,z,Math.PI/2);speaker(HW-.25,y,z,-Math.PI/2)});   // rows F G H Q R S T
  [-16,-11.5,-7,-2.5,2.5,7,11.5,16].forEach(x=>speaker(x,6.2,BACKZ,Math.PI,.1));

  // seats: row A is the front. Left to right as you face the screen: 1..5
  const RZ={A:-66,B:-62.5,C:-59,D:-55.5,E:-52},CX=[-2.6,-1.3,0,1.3,2.6];
  // who is already sitting: about half of every row, Dress Circle and Balcony. Fresh random booking every time you open/book, shared between walk hall & 3D seat view.
  if(window.BOOKING_SEED===undefined){window.BOOKING_SEED=(Date.now()^((Math.random()*0xffffffff)>>>0))>>>0}
  const TAKEN=new Set(),FULL=.5;   // FULL: the share of seats that have people in them (0 to 1)
  const busy=id=>{if(window.CINEMA_LITE)return false;/* phones: no other people in the chairs */let h=(2166136261^window.BOOKING_SEED)>>>0;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;
    const t=id!=='C13'&&(h>>>0)/4294967296<FULL;if(t)TAKEN.add(id);return t};   // C13 (the centre of row C) is always kept free
  // velvet cloth: fine woven grain, drawn once and shared by all chairs
  const cloth=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#e4e4e4';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=150+Math.random()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*w,Math.random()*h,1,1+Math.random()*2)}});
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(4,4);
  const soft=(c,sp,sh)=>new T.MeshPhongMaterial({color:c,specular:sp,shininess:sh,side:T.DoubleSide});
  // Photographic matte plush velvet & soft satin armrests (no toy-like glossy highlights)
  M.velvet=soft(0x4e0b1c,0x2a121e,14);M.velvet.map=cloth;M.velvetDk=lam(0x2c0610);M.arm=soft(0x1f2026,0x2e3038,22);M.hole=bas(0x030303);
  fade.push([M.arm,0x1f2026]);
  M.skin=lam(0xd9a47a);M.hair=lam(0x111115);M.pants=lam(0x222831);M.shoe=bas(0x0e0e0e);
  // 12 authentic Indian men's outfit colorways [top, bottom, accent/trim, style]
  const MEN_OUTFITS=[
    [0x1e6f6a,0xf0ece2,0xe0b45a,'kurta'],     // 1. Classic Teal Kurta Pajama
    [0xf3efe4,0xefe9dc,0x7a162b,'nehru'],     // 2. Maroon Nehru Jacket & White Kurta
    [0xf5ecd6,0xf8f4e8,0xdfb458,'veshti'],    // 3. South Indian Silk Shirt & Panche/Veshti
    [0xd98a2b,0x1e2f4f,0xfff3d2,'kurta'],     // 4. Mustard Short Kurta & Jeans
    [0x101f3d,0x151822,0xe0b45a,'bandhgala'], // 5. Royal Navy Bandhgala Suit
    [0xb84a2a,0xc4b292,0xf6da95,'kurta'],     // 6. Saffron Festive Shirt & Chinos
    [0xefe4cb,0xdccca8,0xdfb458,'sherwani'],  // 7. Cream Gold Sherwani
    [0xf3e9d2,0xf8f4e8,0x8f182c,'mysore'],    // 8. Mysore Silk Kurta & Angavastram
    [0x1c3b6e,0xf0ece2,0x9ec0f5,'kurta'],     // 9. Indigo Printed Kurta
    [0x1c5c3c,0xf3ede0,0xe0b45a,'kurta'],     // 10. Emerald Green Silk Kurta
    [0xb86b1a,0x222630,0xf6da95,'bandhgala'], // 11. Saffron Jodhpuri Achkan
  ].map(([t,b,a,s])=>{const tm=lam(t),bm=lam(b),am=lam(a);fade.push([tm,t],[bm,b],[am,a]);return{t:tm,b:bm,a:am,s}});
  // 12 authentic Indian women's outfit colorways [top/blouse, bottom/skirt/saree, accent/dupatta, style]
  const WOMEN_OUTFITS=[
    [0x8f182c,0x1b5c4f,0xdfb458,'saree'],     // 1. Mysore Silk Saree (Karnataka)
    [0xd99a26,0xa81242,0xf6da95,'saree'],     // 2. Kanjeevaram Silk Saree
    [0x5e236c,0x5e236c,0xe0b45a,'anarkali'],  // 3. Royal Plum Anarkali
    [0xc41e3a,0xd98a2b,0xf6da95,'lehenga'],   // 4. Festive Lehenga Choli
    [0x1d6fa5,0xf0ece2,0xf6da95,'salwar'],    // 5. Classic Salwar Kameez
    [0x1e7f7a,0xf0e8d6,0xf6da95,'kurti'],     // 6. Teal Kurti & Palazzo
    [0x1b5e3c,0xb81d4e,0xe0b45a,'halfsaree'], // 7. Half Saree / Langa Voni
    [0xf0c8d0,0xf8f8f8,0xffffff,'kurti'],     // 8. Pastel Rose Chikankari
    [0xd95a2b,0xf6da95,0xf6da95,'cleanKurti'],// 9. Saffron Bandhani Kurti (clean solid — NO yellow circles)
    [0xc41e3a,0xf8f4e8,0xdfb458,'saree'],     // 10. Ivory Kasavu Saree
    [0x9a6b18,0x7a182c,0xf6da95,'kurti'],     // 11. Gold & Maroon Gharara
    [0x1c3566,0xe0b45a,0x2c4e8a,'cape'],      // 12. Royal Navy Cape Kurti
  ].map(([t,b,a,s])=>{const tm=lam(t),bm=lam(b),am=lam(a);fade.push([tm,t],[bm,b],[am,a]);return{t:tm,b:bm,a:am,s}});
  const goldAcc=lam(0xdcb052);
  const hairBlack=lam(0x111115),hairSheen=lam(0x1d1d24);
  fade.push([M.skin,0xd9a47a],[M.hair,0x111115],[M.pants,0x222831],[hairBlack,0x111115],[hairSheen,0x1d1d24]);
  const chairs=new T.Group(),crowd=new T.Group();R.add(chairs,crowd);
  const marks={},SEATS=[];
  // Smooth rounded 3D shoe builder (replaces boxy rectangles)
  const makeShoe=(w,mat,soleMat,p,yOff)=>{
    const up=new T.Mesh(new T.SphereGeometry(w*.56,12,8),mat);up.scale.set(1.0,.52,1.65);up.position.set(0,yOff+.045,.05);p.add(up);
    const hl=new T.Mesh(new T.CylinderGeometry(w*.46,w*.5,.085,12),mat);hl.position.set(0,yOff+.045,-.01);p.add(hl);
    const sl=new T.Mesh(new T.CylinderGeometry(w*.58,w*.58,.026,12),soleMat||mat);sl.scale.set(1,1,1.68);sl.position.set(0,yOff+.008,.05);p.add(sl);
  };
  const limb=(x,y,w,h,mat,shoe,g)=>{
    const p=new T.Group();p.position.set(x,y,0);
    if(shoe){
      // Hinged 2-part leg: thigh + knee pivot + vertical lower shin + rounded shoe (folds naturally when seated!)
      const th=h*.5;
      const thigh=new T.Mesh(new T.CylinderGeometry(w*.56,w*.48,th,10),mat);thigh.position.y=-th/2;p.add(thigh);
      const knee=new T.Group();knee.position.y=-th;p.add(knee);p.userData.knee=knee;
      const cap=new T.Mesh(new T.SphereGeometry(w*.47,8,6),mat);knee.add(cap);
      const shin=new T.Mesh(new T.CylinderGeometry(w*.47,w*.40,th,10),mat);shin.position.y=-th/2;knee.add(shin);
      makeShoe(w,M.shoe,lam(0x1b1c22),knee,-th);
    }else{
      const seg=new T.Mesh(new T.CylinderGeometry(w*.54,w*.46,h,10),mat);seg.position.y=-h/2;p.add(seg);
    }
    g.add(p);return p;
  };
  let sIdx=0;
  function sitter(shirt,x,z,ty){
    const idx=sIdx++,isWoman=(idx%2)===1;
    const g=new T.Group();
    const mO=MEN_OUTFITS[Math.floor(idx/2)%MEN_OUTFITS.length];
    const wO=WOMEN_OUTFITS[Math.floor(idx/2)%WOMEN_OUTFITS.length];
    const topMat=isWoman?wO.t:mO.t;
    const legMat=isWoman?wO.b:mO.b;
    // Keep exact child indices 0..6 for poseSitter/moveStep compatibility
    const torso=new T.Mesh(new T.CylinderGeometry(isWoman?.215:.25,isWoman?.20:.22,.62,12),topMat);
    torso.scale.set(isWoman?.98:1.08,1,isWoman?.58:.64);torso.position.y=1.12;g.add(torso);                                              // [0] torso
    const head=new T.Mesh(new T.SphereGeometry(.162,12,10),M.skin);head.scale.set(isWoman?.9:.94,1.06,.98);head.position.y=1.61;g.add(head); // [1] head
    // Black natural hair cap set high & back so forehead, eyebrows & eyes are 100% clear
    const hair=new T.Mesh(new T.SphereGeometry(.17,12,8,0,Math.PI*2,0,Math.PI*.44),hairBlack);hair.scale.set(.95,1.02,1.0);hair.position.set(0,1.652,-.032);g.add(hair); // [2] hair
    const legL=limb(-.125,.82,isWoman?.185:.2,.78,legMat,true,g),legR=limb(.125,.82,isWoman?.185:.2,.78,legMat,true,g);                  // [3],[4] legs
    const armL=limb(isWoman?-.275:-.31,1.38,isWoman?.115:.135,.58,topMat,false,g),armR=limb(isWoman?.275:.31,1.38,isWoman?.115:.135,.58,topMat,false,g); // [5],[6] arms
    [armL,armR].forEach(a=>{const h=new T.Mesh(new T.SphereGeometry(.062,8,6),M.skin);h.position.y=-.59;a.add(h)});
    // Natural anatomical details: neck, rounded shoulders, ears, eyes, eyebrows, nose & mouth
    const neck=new T.Mesh(new T.CylinderGeometry(.064,.074,.16,8),M.skin);neck.position.set(0,1.45,0);g.add(neck);
    [-1,1].forEach(sd=>{const sx=sd*(isWoman?.235:.27);const sh=new T.Mesh(new T.SphereGeometry(isWoman?.08:.095,8,6),topMat);sh.position.set(sx,1.37,0);g.add(sh)});
    [-.152,.152].forEach(ex=>{const ear=new T.Mesh(new T.SphereGeometry(.03,6,5),M.skin);ear.scale.set(.6,1,.8);ear.position.set(ex,1.60,0);g.add(ear)});
    // Women get the soft Cute Button Nose; men keep the sculpted nose
    const ns=isWoman
      ?new T.Mesh(new T.SphereGeometry(.024,10,8),M.skin)
      :new T.Mesh(new T.ConeGeometry(.023,.058,6),M.skin);
    if(isWoman){ns.scale.set(1.12,.76,.88);ns.position.set(0,1.592,.158)}
    else{ns.rotation.x=Math.PI/2;ns.position.set(0,1.59,.158)}
    g.add(ns);
    [-.053,.053].forEach(fx=>{
      const wt=new T.Mesh(new T.SphereGeometry(.019,6,5),bas(0xf4f2ee));wt.scale.set(1.1,.85,.5);wt.position.set(fx,1.628,.146);g.add(wt);
      const ey=new T.Mesh(new T.SphereGeometry(.013,6,5),bas(0x111114));ey.position.set(fx,1.628,.155);g.add(ey);
      const br=new T.Mesh(new T.BoxGeometry(.044,.012,.012),hairBlack);br.position.set(fx,1.66,.146);g.add(br);
    });
    const mth=new T.Mesh(new T.BoxGeometry(.056,.012,.012),lam(isWoman?0xb33b4a:0x8c4a46));mth.position.set(0,1.545,.144);g.add(mth);
    if(isWoman){
      // Women: all 10 authentic Indian black hairstyles (+ white jasmine mallige gajra & crimson bindi)
      const ws=Math.floor(idx/2)%10;
      const gajraM=lam(0xfaf8f2),bindiM=bas(0xc41e3a);
      const addW=(geo,mat,x,y,z,sx,sy,sz,rx,rz)=>{const p=new T.Mesh(geo,mat);if(sx)p.scale.set(sx,sy,sz);if(rx)p.rotation.x=rx;if(rz)p.rotation.z=rz;p.position.set(x,y,z);g.add(p)};
      const addBindi=()=>addW(new T.SphereGeometry(.016,6,5),bindiM,0,1.655,.152,1,1,.45);
      // Full scalp & side-swept side hair coverage matching reference: zero bare scalp on top, sides, or back
      addW(new T.SphereGeometry(.168,14,10,0,Math.PI*2,0,Math.PI*.6),hairBlack,0,1.622,-.024,.93,1.06,1.01);
      addW(new T.SphereGeometry(.146,12,9),hairBlack,0,1.565,-.072,1.02,.96,.84);
      [-1,1].forEach(sd=>{
        // Smooth side-swept upper temple covering side scalp cleanly (forehead, brows & eyes stay clear)
        addW(new T.SphereGeometry(.082,12,9),hairSheen,sd*.124,1.692,-.008,.56,1.15,1.46,.08,sd*-.12);
        // Sweeping side hair curving smoothly down past the ear toward neck/nape
        addW(new T.SphereGeometry(.078,12,9),hairBlack,sd*.128,1.595,-.022,.54,1.38,1.22,.16,sd*-.08);
        // Soft face-framing front temple lock hugging the outer hairline
        addW(new T.SphereGeometry(.044,10,8),hairSheen,sd*.118,1.652,.068,.55,1.65,.78,-.18,sd*-.18);
      });
      if(ws===0){addW(new T.CylinderGeometry(.052,.042,.58,8),hairSheen,-.135,1.38,.02,1,1,1,.08,.12);addW(new T.TorusGeometry(.052,.018,6,10),gajraM,-.125,1.62,.02,1,1,1,Math.PI/2);addBindi()} // 1. Long Jada Braid + Gajra
      else if(ws===1){addW(new T.SphereGeometry(.108,10,8),hairBlack,0,1.50,-.155);for(let a=0;a<7;a++){const ag=a/7*Math.PI*2;addW(new T.SphereGeometry(.024,6,5),gajraM,Math.cos(ag)*.105,1.50+Math.sin(ag)*.105,-.135)}addBindi()} // 2. Low Bun + Jasmine Gajra
      else if(ws===2){addW(new T.CylinderGeometry(.15,.20,.6,10),hairBlack,0,1.38,-.09,1.12,1,.62);[-.145,.145].forEach(hx=>addW(new T.SphereGeometry(.058,8,6),hairSheen,hx,1.46,-.02,.85,2.2,.9));addBindi()} // 3. Open Wavy Saree Hair
      else if(ws===3){addW(new T.CylinderGeometry(.145,.18,.52,10),hairBlack,0,1.39,-.09,1.04,1,.56);addW(new T.SphereGeometry(.095,8,6),hairSheen,0,1.81,-.02,1.1,.65,1.0)} // 4. Puff Half-Up Half-Down
      else if(ws===4){addW(new T.CylinderGeometry(.085,.095,.54,10),hairSheen,-.135,1.40,-.02,1.15,1,.85,.06,.16)}                                   // 5. Side-Swept Festive Curls
      else if(ws===5){[-.145,.145].forEach(hx=>addW(new T.CylinderGeometry(.042,.034,.52,8),hairSheen,hx,1.39,-.01))}                                 // 6. Traditional Twin Braids
      else if(ws===6){addW(new T.CylinderGeometry(.048,.07,.48,8),hairSheen,0,1.52,-.19,1,1,1,.32)}                                                   // 7. High Festive Ponytail
      else if(ws===7){addW(new T.SphereGeometry(.095,10,8),hairSheen,0,1.84,-.045);addBindi()}                                                        // 8. Center-Part Top Bun
      else if(ws===8){addW(new T.CylinderGeometry(.145,.185,.58,10),hairBlack,0,1.38,-.09,1.06,1,.58)}                                                // 9. Long Silky Straight
      else{addW(new T.CylinderGeometry(.155,.175,.34,10),hairBlack,0,1.50,-.055,1.06,1,.88)}                                                          // 10. Chic Layered Bob
      [-.145,.145].forEach(hx=>{const eg=new T.Mesh(new T.SphereGeometry(.02,6,5),goldAcc);eg.position.set(hx*1.08,1.56,.01);g.add(eg)});
      // 3D tailored Indian women's outfit details (saree pallu, anarkali flare, lehenga, half-saree voni, dupatta, zari borders, cape)
      if(wO.s==='saree'||wO.s==='halfsaree'){
        const drape=wO.s==='halfsaree'?wO.a:wO.b;
        const pallu=new T.Mesh(new T.BoxGeometry(.13,.66,.045),drape);pallu.position.set(-.03,1.14,.145);pallu.rotation.z=-.46;g.add(pallu);
        const zb=new T.Mesh(new T.BoxGeometry(.024,.66,.05),wO.a);zb.position.set(0,1.14,.148);zb.rotation.z=-.46;g.add(zb);
        const sk=new T.Mesh(new T.CylinderGeometry(.21,.26,.16,12),wO.b);sk.scale.set(1.06,1,.66);sk.position.set(0,.82,0);g.add(sk);
        const sr=new T.Mesh(new T.CylinderGeometry(.26,.26,.04,12),wO.a);sr.scale.set(1.06,1,.66);sr.position.set(0,.76,0);g.add(sr);
      }else if(wO.s==='anarkali'||wO.s==='lehenga'){
        const sk=new T.Mesh(new T.CylinderGeometry(.20,.28,.22,14),wO.b);sk.scale.set(1.06,1,.68);sk.position.set(0,.82,0);g.add(sk);
        const zb=new T.Mesh(new T.CylinderGeometry(.28,.28,.045,14),wO.a);zb.scale.set(1.06,1,.68);zb.position.set(0,.73,0);g.add(zb);
        const dp=new T.Mesh(new T.TorusGeometry(.16,.028,8,14),wO.a);dp.rotation.x=Math.PI/2+.35;dp.position.set(0,1.38,.03);g.add(dp);
      }else if(wO.s==='salwar'){
        const hem=new T.Mesh(new T.CylinderGeometry(.21,.245,.14,12),wO.t);hem.scale.set(1.04,1,.65);hem.position.set(0,.84,0);g.add(hem);
        const dp=new T.Mesh(new T.TorusGeometry(.16,.026,8,14),wO.a);dp.rotation.x=Math.PI/2+.32;dp.position.set(0,1.38,.03);g.add(dp);
      }else if(wO.s==='cape'){
        const cp=new T.Mesh(new T.CylinderGeometry(.22,.28,.36,12),wO.a);cp.scale.set(1.12,1,.72);cp.position.set(0,1.26,0);g.add(cp);
      }else{
        // Kurti, Chikankari, Gharara & clean Saffron Kurti (NO yellow round circles)
        const pl=new T.Mesh(new T.BoxGeometry(.032,.34,.035),wO.a);pl.position.set(0,1.22,.145);g.add(pl);
        const hem=new T.Mesh(new T.CylinderGeometry(.21,.24,.14,12),wO.t);hem.scale.set(1.04,1,.65);hem.position.set(0,.84,0);g.add(hem);
      }
      const nk=new T.Mesh(new T.TorusGeometry(.085,.01,6,14),goldAcc);nk.rotation.x=Math.PI/2+.3;nk.position.set(0,1.41,.02);g.add(nk);
    }else{
      // Boys/Men: all 10 iconic Indian men's black hairstyles (clean-shaven so no black clips near mouth)
      const hs=Math.floor(idx/2)%10;
      const addH=(r,sx,sy,sz,x,y,z,rx,sheen)=>{const p=new T.Mesh(new T.SphereGeometry(r,9,7),sheen?hairSheen:hairBlack);p.scale.set(sx,sy,sz);if(rx)p.rotation.x=rx;p.position.set(x,y,z);g.add(p)};
      // hair over the back of the head, down to the nape (every men's style)
      addH(.156,.99,.92,.76,0,1.625,-.062,0,false);
      // Natural tapered side hair matching reference: curved temple/upper side sweep, sharp front sideburn & behind-ear nape
      [-1,1].forEach(sd=>{
        const sideTop=new T.Mesh(new T.SphereGeometry(.076,10,8),hairBlack);
        sideTop.scale.set(.56,1.05,1.42);sideTop.position.set(sd*.126,1.692,-.008);sideTop.rotation.y=sd*.16;g.add(sideTop);
        const burn=new T.Mesh(new T.CylinderGeometry(.023,.014,.11,8),hairBlack);
        burn.scale.set(.72,1,1.35);burn.position.set(sd*.134,1.628,.04);burn.rotation.set(-.1,0,sd*-.12);g.add(burn);
        const behindEar=new T.Mesh(new T.SphereGeometry(.072,9,7),hairBlack);
        behindEar.scale.set(.62,1.16,1.05);behindEar.position.set(sd*.112,1.618,-.068);behindEar.rotation.x=.18;g.add(behindEar);
      });
      if(hs===0){addH(.125,1.08,1.15,.72,0,1.52,-.085,0,false);[-.135,.135].forEach(hx=>addH(.055,.85,1.7,.9,hx,1.56,-.02,.05,true))} // 1. Long Wavy Mass Hero
      else if(hs===1){addH(.12,1.1,.5,.95,.03,1.76,-.01,-.18,true);addH(.095,1,.7,.9,-.04,1.73,-.06,0,false)}                                         // 2. Classic Side-Part Wave
      else if(hs===2){addH(.088,1.18,.62,1.25,-.03,1.78,.04,-.36,true);addH(.11,1.05,.72,.92,0,1.74,-.07,.1,false)}                                 // 3. Modern Taper Quiff
      else if(hs===3){addH(.115,1.1,.72,1.22,0,1.81,.045,-.24,true);addH(.1,1.02,.7,.9,0,1.73,-.075,0,false)}                                       // 4. Royal Pompadour
      else if(hs===4){[[-.09,1.75,0,.06],[.09,1.75,0,.06],[0,1.78,-.01,.068],[0,1.72,-.07,.065]].forEach(([x,y,z,r],ci)=>addH(r,1.05,.85,1,x,y,z,0,ci%2))} // 5. Soft Curly Top Fade
      else if(hs===5){addH(.135,1.05,.52,1.15,0,1.75,-.04,.22,true);addH(.1,1,.75,.85,0,1.67,-.08,0,false)}                                         // 6. Classic Swept Back
      else if(hs===6){[-.08,0,.08].forEach((sx,ci)=>{const sp=new T.Mesh(new T.ConeGeometry(.045,.13,6),ci===1?hairSheen:hairBlack);sp.position.set(sx,1.81,.01);sp.rotation.z=-sx*2.5;g.add(sp)})} // 7. Spiky Youth Style
      else if(hs===7){[-.085,.085].forEach((sx,ci)=>addH(.088,.82,.65,1.15,sx,1.75,.02,-.2,ci===0))}                                                // 8. Layered Middle Part
      else if(hs===8){addH(.15,1.0,.44,.98,0,1.69,-.02,0,true)}                                                                                     // 9. Clean Short Buzz
      else{addH(.072,1,1,1,0,1.85,-.04,0,true);addH(.11,1.0,.62,.95,0,1.73,-.06,0,false)}                                                           // 10. Man Bun
      // 3D tailored Indian men's outfit details (mandarin collar, placket, Nehru jacket, angavastram, zari border, sherwani, pathani)
      const colr=new T.Mesh(new T.CylinderGeometry(.11,.12,.085,12),mO.s==='nehru'?mO.a:topMat);colr.position.set(0,1.43,.01);g.add(colr);
      if(mO.s==='nehru'){
        const jkt=new T.Mesh(new T.CylinderGeometry(.256,.23,.48,12),mO.a);jkt.scale.set(1.09,1,.66);jkt.position.set(0,1.15,0);g.add(jkt);
        [.98,1.12,1.26].forEach(by=>{const bt=new T.Mesh(new T.SphereGeometry(.018,6,5),goldAcc);bt.position.set(0,by,.168);g.add(bt)});
      }else if(mO.s==='mysore'){
        // Draped maroon-gold angavastram silk shawl across shoulder & chest
        const shl=new T.Mesh(new T.BoxGeometry(.12,.68,.045),mO.a);shl.position.set(-.04,1.14,.155);shl.rotation.z=-.42;g.add(shl);
        const zb=new T.Mesh(new T.BoxGeometry(.024,.68,.05),goldAcc);zb.position.set(-.01,1.14,.158);zb.rotation.z=-.42;g.add(zb);
      }else if(mO.s==='veshti'){
        // Crisp gold zari border line along panche hem + shirt placket
        const pl=new T.Mesh(new T.BoxGeometry(.035,.46,.04),goldAcc);pl.position.set(0,1.16,.155);g.add(pl);
        const zr=new T.Mesh(new T.CylinderGeometry(.23,.23,.05,12),goldAcc);zr.scale.set(1.09,1,.66);zr.position.set(0,.83,0);g.add(zr);
      }else if(mO.s==='bandhgala'){
        const pl=new T.Mesh(new T.BoxGeometry(.03,.54,.04),mO.a);pl.position.set(0,1.14,.155);g.add(pl);
        const pq=new T.Mesh(new T.BoxGeometry(.068,.038,.02),mO.a);pq.position.set(-.11,1.26,.162);g.add(pq);
      }else if(mO.s==='sherwani'){
        const pl=new T.Mesh(new T.BoxGeometry(.045,.66,.045),mO.a);pl.position.set(0,1.08,.156);g.add(pl);
        const hem=new T.Mesh(new T.CylinderGeometry(.235,.265,.18,12),topMat);hem.scale.set(1.08,1,.65);hem.position.set(0,.80,0);g.add(hem);
      }else{
        // Classic Kurta embroidered gold/cream placket & kurta hem
        const pl=new T.Mesh(new T.BoxGeometry(.04,.38,.04),mO.a);pl.position.set(0,1.22,.155);g.add(pl);
        const hem=new T.Mesh(new T.CylinderGeometry(.228,.245,.12,12),topMat);hem.scale.set(1.08,1,.65);hem.position.set(0,.84,0);g.add(hem);
      }
    }
    legL.rotation.x=legR.rotation.x=-1.45;armL.rotation.x=armR.rotation.x=-.48;
    // Bend knees straight down toward floor so legs fold naturally over the seat edge
    if(legL.userData.knee)legL.userData.knee.rotation.x=1.45;
    if(legR.userData.knee)legR.userData.knee.rotation.x=1.45;
    // Seated cleanly ON TOP of cushion (y=-0.14 => hip y=0.68 > cushion top 0.605) & clear of backrest (z-0.02)
    g.position.set(x,-.14+(ty||0),z-.02);g.rotation.y=Math.PI;g.scale.setScalar(.98);crowd.add(g);
    window.softPerson(g);return g;
  }
  M.aisle=bas(0xffc98a);seatLit.push([M.aisle,0xffc98a]);
  const dimHide=[M.aisle];   // floor strips: not shown when the lights are Dim
  const rowTag={bg:'#14091a',fg:'#ffe6a8',border:'#c9a24a',px:96,size:60};
  const numTag={bg:'#14091a',fg:'#ffe6a8',border:'#c9a24a',px:64,size:40};
  let n=0;
  // every chair of the hall: the 5 x 5 block in the middle is bookable, the rest fills the room
  const EXTRA={F:-48.5,G:-45,H:-41.5};                      // more rows towards the back
  const ALLZ=Object.assign({},RZ,EXTRA);
  const SIDE=[1,-1].map(sd=>Array.from({length:10},(_,i)=>sd*(17.6-1.3*i)));   // ten seats each side of the middle block, unbroken up to the side wall
  const BLOCKS=[[-3.3,3.3],[-18.25,-5.2],[5.2,18.25]];         // floor areas the chairs occupy (for walking)
  // the chair: modern multiplex seat in red leatherette with a dark shell. Its shape is made once and shared by every chair. The front faces the screen (-z).
  const CH=(()=>{
    // extrudes an outline (drawn by path) to a thickness d, centred, with soft edges
    function solid(path,d,bv){
      const s=new T.Shape();path(s);
      const g=new T.ExtrudeGeometry(s,{depth:d-2*bv,bevelThickness:bv,bevelSize:bv,bevelOffset:-bv,bevelSegments:window.CINEMA_LITE?1:2,curveSegments:window.CINEMA_LITE?2:5});
      return g.translate(0,0,-(d-2*bv)/2);
    }
    const box2=(w,h,r)=>s=>{const x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y)};
    // the backrest outline: narrow at the seat, wider at the shoulders, rounded on top
    const backLine=(w,y0,y1)=>s=>{const b=w*.43,t=w/2;s.moveTo(-b,y0);s.lineTo(b,y0);s.quadraticCurveTo(t,1.0,t,y1-.2);s.quadraticCurveTo(t-.02,y1,t-.2,y1);s.quadraticCurveTo(0,y1+.05,-t+.2,y1);s.quadraticCurveTo(-t+.02,y1,-t,y1-.2);s.quadraticCurveTo(-t,1.0,-b,y0)};
    // a side view outline (z,y) turned into a slab d thick across x
    const side=(pts,d,bv)=>solid(s=>{s.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>p.length>2?s.quadraticCurveTo(p[2],p[3],p[0],p[1]):s.lineTo(p[0],p[1]))},d,bv).rotateY(-Math.PI/2);
    const bx=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
    // a thin stitched line on the back from (x0,y0) to (x1,y1)
    const stitch=(x0,y0,x1,y1)=>new T.BoxGeometry(.018,Math.hypot(x1-x0,y1-y0),.008).rotateZ(Math.atan2(x0-x1,y1-y0)).translate((x0+x1)/2,(y0+y1)/2,.232);
    const join=list=>{
      const parts=list.map(g=>g.index?g.toNonIndexed():g),out=new T.BufferGeometry();
      [['position',3],['normal',3],['uv',2]].forEach(([k,n])=>{
        const a=new Float32Array(parts.reduce((t,g)=>t+g.attributes[k].array.length,0));let o=0;
        parts.forEach(g=>{a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length});
        out.setAttribute(k,new T.BufferAttribute(a,n));
      });
      return out;
    };
    const tilt=g=>g.translate(0,-.58,-.32).rotateX(.09).translate(0,.58,.32);   // the back leans a little
    // a stuffed cushion: rounded edges and a face that swells in the middle (w wide, h tall, d thick)
    const pillow=(w,h,d,r,puff)=>{
      const [sx,sy,sz]=window.CINEMA_LITE?[4,4,2]:[10,10,3];   // phones: fewer pieces in each cushion
      const g=new T.BoxGeometry(w,h,d,sx,sy,sz),p=g.attributes.position,n=g.attributes.normal;
      const half=[w/2,h/2,d/2],v=new T.Vector3(),c=new T.Vector3(),o=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        c.set(...['x','y','z'].map((k,j)=>Math.max(r-half[j],Math.min(half[j]-r,v[k]))));
        o.subVectors(v,c).normalize();v.copy(c).addScaledVector(o,r);
        const x=v.x/half[0],y=v.y/half[1],s=Math.sign(o.z),front=Math.abs(o.z);
        v.z+=s*puff*(1-x**4)*(1-y**4)*front;
        o.x+=puff*4*x**3/half[0]*(1-y**4)*front*front;o.y+=puff*4*y**3/half[1]*(1-x**4)*front*front;o.normalize();
        p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,o.x,o.y,o.z);
      }
      return g;
    };
    // modern multiplex seat: one tall curved back, winged headrest, side bolsters, slab sides down to the floor
    const bend=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.3*p.getX(i)**2);g.computeBoundingSphere();return g};   // wraps the back round the sitter
    const back=(w,h,d,r,puff,x,y,z)=>tilt(bend(pillow(w,h,d,r,puff).translate(x,y,z)));
    const red=[pillow(.88,.7,.21,.095,.03).rotateX(Math.PI/2).translate(0,.5,-.09),      // seat
               back(.62,.56,.13,.06,.02,0,.89,.29),                                      // middle of the back
               back(.72,.3,.16,.075,.035,0,1.34,.285),                                   // headrest
               ...[-1,1].map(i=>back(.17,.6,.17,.082,.015,i*.39,.9,.275))];              // side bolsters
    const dark=[back(.98,1.02,.14,.069,0,0,1.02,.4),                                     // smooth moulded shell
                pillow(.9,.72,.11,.05,0).rotateX(Math.PI/2).translate(0,.35,-.07)];      // under the seat
    const seam=[],metal=[];
    [-1,1].forEach(sd=>{const x=sd*.535;
      dark.push(side([[-.4,.02],[.36,.02],[.42,.74],[-.45,.74],[-.4,.02,-.47,.4]],.11,.035).translate(x,0,0),   // slab side
        pillow(.18,.92,.085,.04,.005).rotateX(Math.PI/2).translate(x,.782,-.04),          // wide flat armrest
        new T.CylinderGeometry(.092,.078,.1,18).translate(x,.77,-.43));                   // cup holder
      metal.push(new T.TorusGeometry(.078,.012,6,18).rotateX(Math.PI/2).translate(x,.828,-.43),
        bx(.008,.018,.66,x+sd*.058,.66,0));                                               // slim accent line
    });
    const pipe=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]))),24,r,5,false);
    seam.push(pipe([[-.41,.585,.17],[-.42,.59,-.3],[-.35,.59,-.405],[0,.592,-.42],[.35,.59,-.405],[.42,.59,-.3],[.41,.585,.17]],.009),
      tilt(bend(pipe([[-.3,1.18,.222],[0,1.18,.222],[.3,1.18,.222]],.01))));
    // soft shading painted into the chair: darker low down, underneath, on the sides of the folds and where the back meets the seat
    const shade=(geo,fold)=>{
      const p=geo.attributes.position,n=geo.attributes.normal,c=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),ny=n.getY(i),join_=Math.min(1,Math.hypot(y-.6,p.getZ(i)-.24)/.34);
        const f=(.66+.34*Math.min(1,Math.max(0,(y-.1)/1.1)))*(.58+.42*join_)*(1+.16*Math.max(0,ny)-.34*Math.max(0,-ny))*(1-fold*Math.abs(n.getX(i)));
        c.fill(f,i*3,i*3+3);
      }
      geo.setAttribute('color',new T.BufferAttribute(c,3));return geo;
    };
    // balcony only: deep red leather recliner with gold trim (same seat height and pitch as the hall chair)
    const lr=[pillow(.84,.78,.24,.11,.035).rotateX(Math.PI/2).translate(0,.49,-.07),      // seat
      back(.8,.58,.19,.09,.018,0,.9,.29),                                                     // one smooth backrest
      back(.74,.34,.23,.112,.05,0,1.38,.28), back(.54,.13,.13,.062,.02,0,1.25,.19),          // headrest and neck roll
      pillow(.84,.4,.11,.05,.025).rotateX(.08).translate(0,.25,-.36)];                    // folded footrest
    const lb=[back(.96,1.08,.13,.064,0,0,1.03,.4), pillow(.92,.74,.12,.05,0).rotateX(Math.PI/2).translate(0,.3,-.04)];
    const lg=[], lh=[], lw=[];
    [-1,1].forEach(sd=>{const x=sd*.52;
      lr.push(pillow(.21,.94,.14,.068,.012).rotateX(Math.PI/2).translate(x,.75,-.05),        // padded armrest
        back(.14,.72,.17,.082,.025,sd*.43,1.02,.29));                                        // wrap-around side wing
      lw.push(bx(.012,.36,.66,x+sd*.104,.39,-.03));                                          // walnut side panel
      lb.push(side([[-.45,.02],[.4,.02],[.44,.68],[-.48,.68],[-.45,.02]],.2,.06).translate(x,0,0));
      lg.push(bx(.014,.018,.82,x+sd*.103,.68,-.04), bx(.2,.028,.02,x,.055,-.41),
        new T.TorusGeometry(.07,.013,8,20).rotateX(Math.PI/2).translate(x,.826,-.41));
      lh.push(new T.CircleGeometry(.062,16).rotateX(-Math.PI/2).translate(x,.824,-.41));
    });
    lg.push(pipe([[-.38,.6,.2],[-.4,.605,-.3],[-.33,.605,-.42],[0,.608,-.44],[.33,.605,-.42],[.4,.605,-.3],[.38,.6,.2]],.014),
      tilt(bend(pipe([[-.33,1.21,.17],[0,1.21,.16],[.33,1.21,.17]],.014))),
      tilt(bend(pipe([[-.47,1.3,.33],[-.42,1.52,.33],[-.25,1.57,.33],[0,1.59,.33],[.25,1.57,.33],[.42,1.52,.33],[.47,1.3,.33]],.02))),
      bx(.82,.016,.016,0,.43,-.435), bx(.03,.09,.14,.632,.54,-.15));                       // footrest line, recline lever
    // gold frame round each walnut panel, a plinth with gold feet, and stitched seams on seat and footrest
    [-1,1].forEach(sd=>{const x=sd*.628;
      lg.push(bx(.008,.014,.68,x,.575,-.03), bx(.008,.014,.68,x,.205,-.03), bx(.008,.38,.014,x,.39,-.37), bx(.008,.38,.014,x,.39,.31));
      [-.42,.34].forEach(z=>lg.push(new T.CylinderGeometry(.035,.025,.07,12).translate(sd*.52,.035,z)));
    });
    const seam2=[-.14,.14].flatMap(x=>[pipe([[x,.62,.16],[x,.645,-.12],[x,.62,-.42]],.006), pipe([[x,.4,-.442],[x,.26,-.456],[x,.12,-.418]],.006)]);
    // royal trim: crown emblem front and back, gold borders, tufting buttons and a crest on top
    const crown=(y,z)=>{const g=solid(c=>{[[-.11,0],[.11,0],[.135,.11],[.06,.06],[0,.14],[-.06,.06],[-.135,.11]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))},.024,.006).translate(0,y,z);return[g,
      ...[[-.135,.118],[0,.15],[.135,.118]].map(([x,h])=>new T.SphereGeometry(.017,8,6).translate(x,y+h,z))]};
    const edge=z=>tilt(bend(pipe([[-.42,.6,z],[-.46,1.05,z],[-.45,1.46,z],[-.36,1.54,z],[0,1.57,z],[.36,1.54,z],[.45,1.46,z],[.46,1.05,z],[.42,.6,z]],.016)));
    lg.push(edge(.475),edge(.33),
      ...crown(1.39,.11).map(g=>tilt(g)), ...crown(1.39,.48).map(g=>tilt(g)));
    const part=g=>{g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());
      return c.z<-.3&&c.y<.45&&Math.abs(c.x)<.3?'foot':c.y>.85&&c.z>0?'back':'base'};
    const lists={red:lr,dark:lb,gold:lg,hole:lh,wood:lw,seam:seam2},fold={red:.22,dark:.14,wood:0,seam:0},lux={};
    ['base','back','foot'].forEach(n=>{lux[n]={};Object.keys(lists).forEach(k=>{const l=lists[k].filter(g=>part(g)===n);
      if(l.length)lux[n][k]=k in fold?shade(join(l),fold[k]):join(l)})});
    const hole=[-1,1].map(sd=>new T.CircleGeometry(.068,14).rotateX(-Math.PI/2).translate(sd*.535,.826,-.43));
    return{red:shade(join(red),.28),seam:shade(join(seam),0),dark:shade(join(dark),.12),metal:shade(join(metal),0),hole:join(hole),lux};
  })();
  // chair materials use the painted shading; velvet also catches light along its edges, the way real pile does
  M.chrome=soft(0x9a9ca6,0xffffff,120);
  fade.push([M.chrome,0x9a9ca6]);
  M.velvet.bumpMap=cloth;M.velvet.bumpScale=.2;
  [M.velvet,M.velvetDk,M.arm,M.chrome].forEach(m=>m.vertexColors=true);
  M.velvet.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0)*.6;\n#include <opaque_fragment>')};
  M.leather=soft(0x36040b,0x241012,18);M.leatherDk=soft(0x210307,0x180a0b,16);
  M.leather.vertexColors=M.leatherDk.vertexColors=true;
  // real leather: a fine pebbled grain, and light catching the rounded edges
  const grain=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const x=Math.random()*w,y=Math.random()*h,r=1+Math.random()*2.2;g.fillStyle=Math.random()<.5?'rgba(255,255,255,.22)':'rgba(0,0,0,.25)';g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,2);
  M.leather.bumpMap=M.leatherDk.bumpMap=grain;M.leather.bumpScale=M.leatherDk.bumpScale=.35;
  M.leather.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0)*.12;\n#include <opaque_fragment>')};
  M.wood=soft(0x3b1d0e,0x6b4a2a,60);M.wood.vertexColors=true;fade.push([M.wood,0x3b1d0e]);
  M.gold=new T.MeshStandardMaterial({color:0x856733,metalness:.6,roughness:.5});fade.push([M.gold,0x856733]);
  function recliner(g,id){
    const mats={red:M.leather,dark:M.leatherDk,gold:M.gold,hole:M.hole,wood:M.wood,seam:M.leatherDk};
    const add=(to,set)=>Object.keys(set).forEach(k=>to.add(new T.Mesh(set[k],mats[k])));
    // a hinged part: turns about the point (y,z); what goes into the returned group keeps chair coordinates
    const hinge=(y,z)=>{const p=new T.Group(),q=new T.Group();p.position.set(0,y,z);q.position.set(0,-y,-z);p.add(q);g.add(p);return[p,q]};
    const [back,bq]=hinge(.55,.3),[foot,fq]=hinge(.45,-.36);
    add(g,CH.lux.base);add(bq,CH.lux.back);add(fq,CH.lux.foot);
    (window.RECLINERS=window.RECLINERS||[]).push({id,back,foot});
    return bq;
  }
  function reclinerLegs(p){
    p.children.filter(c=>c.userData.knee).forEach(leg=>{const knee=leg.userData.knee,thigh=leg.children[0];
      leg.position.y=.87;leg.position.z=.1;
      thigh.scale.y=1.2;thigh.position.y*=1.2;knee.position.y*=1.2;
      knee.children.forEach((c,j)=>{if(j===1){c.scale.y=1.2;c.position.y*=1.2}else if(j>1)c.position.y-=.078});});
    return p;
  }
  function chair(x,z,g){
    const put=(geo,m)=>g.add(new T.Mesh(geo,m));
    put(CH.red,M.velvet);put(CH.seam,M.velvetDk);put(CH.dark,M.arm);put(CH.metal,M.chrome);put(CH.hole,M.hole);
  }
  // one low step: a slab under a row of chairs, with a thin light along its front edge
  const slab=(x0,x1,z,ty)=>{const z0=z-1.75,z1=Math.min(z+1.75,-25),cx=(x0+x1)/2,cz=(z0+z1)/2;box(x1-x0,ty,z1-z0,M.matRow,cx,ty/2,cz,chairs);box(x1-x0,.03,.05,M.aisle,cx,ty+.01,z0+.03,chairs)};
  // every seat has a number: left to right as you face the screen, 1..25 in the full rows, 1..20 in rows Q-T (the stairs are in the middle)
  const MAINX=[].concat(CX,...SIDE).sort((p,q)=>p-q),PLATX=[].concat(...SIDE).sort((p,q)=>p-q);
  const numMat={},seatTags=[];   // seat numbers and row letters: hidden from your seat when the lights are Off
  const tag=m=>{seatTags.push(m);return m};
  function numPlate(k,g){
    if(!numMat[k]){
      const t=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#14091a';c.fillRect(0,0,w,h);c.strokeStyle='#c9a24a';c.lineWidth=3;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#ffe6a8';c.textAlign='center';c.textBaseline='middle';c.font='700 '+(k>9?32:40)+'px system-ui,sans-serif';c.fillText(String(k),w/2,h/2+2)});
      const m=bas(0xffffff,{map:t,toneMapped:false});seatLit.push([m,0xffffff]);numMat[k]=m;dimWatch.push(m);
    }
    return tag(plane(.34,.34,numMat[k],0,1.2,.61,0,g));
  }
  Object.keys(ALLZ).forEach(row=>{
    const z=ALLZ[row],ty=tierH(z);
    if(ty>0)slab(-HW+.02,HW-.02,z,ty);
    MAINX.forEach((x,i)=>{
      const id=row+(i+1),taken=busy(id),g=new T.Group();g.position.set(x,ty,z);chairs.add(g);
      chair(x,z,g);numPlate(i+1,g);
      const who=taken?sitter(null,x,z,ty):null;
      marks[id]=g;SEATS.push({x,z,id,row,taken,who,y:HY+ty});
    });
    tag(label(row,.38,.38,rowTag,-5.29,.44+ty,z,Math.PI/2,chairs,seatLit));
    tag(label(row,.38,.38,rowTag,-3.21,.44+ty,z,-Math.PI/2,chairs,seatLit));
    tag(label(row,.38,.38,rowTag,3.21,.44+ty,z,Math.PI/2,chairs,seatLit));
    tag(label(row,.38,.38,rowTag,5.29,.44+ty,z,-Math.PI/2,chairs,seatLit));
    box(.1,.05,1.2,M.aisle,-4.4,.07+ty,z,chairs);box(.1,.05,1.2,M.aisle,4.4,.07+ty,z,chairs);
  });

  // the raised areas on both sides of the stairs (dress circle level): four more rows of chairs facing the screen,
  // with a walkway along the stairs. The balcony above is high enough for every one of these chairs to see the whole screen.
  const PLATZ={Q:-38,R:-34.5,S:-31,T:-27.5};
  Object.keys(PLATZ).forEach(row=>{
    const z=PLATZ[row],ty=tierH(z);
    slab(2.6,HW-.02,z,ty);slab(-HW+.02,-2.6,z,ty);
    PLATX.forEach((x,i)=>{const id=row+(i+1),taken=busy(id),g=new T.Group();g.position.set(x,ty,z);chairs.add(g);chair(x,z,g);numPlate(i+1,g);const who=taken?sitter(null,x,z,ty):null;marks[id]=g;SEATS.push({x,z,id,row,taken,who,y:HY+ty})});
    tag(label(row,.38,.38,rowTag,-5.29,.44+ty,z,Math.PI/2,chairs,seatLit));tag(label(row,.38,.38,rowTag,5.29,.44+ty,z,-Math.PI/2,chairs,seatLit));
    box(.1,.05,1.2,M.aisle,-4.4,.07+ty,z,chairs);box(.1,.05,1.2,M.aisle,4.4,.07+ty,z,chairs);
  });

  // Ultra-premium Art-Deco brass & smoked-glass balustrade grills for Dress Circle rows Q-T
  {
    const brass=new T.MeshStandardMaterial({color:0xdfb354,metalness:0.82,roughness:0.22});
    const brassDk=new T.MeshStandardMaterial({color:0x9e7426,metalness:0.78,roughness:0.3});
    const wood=new T.MeshStandardMaterial({color:0x36180d,metalness:0.15,roughness:0.35});
    const glass=new T.MeshStandardMaterial({color:0x3a2a1e,metalness:0.1,roughness:0.12,transparent:true,opacity:0.28});
    fade.push([brass,0xdfb354],[brassDk,0x9e7426],[wood,0x36180d]);
    const glow=bas(0xffd990);lit.push([glow,0xffd990]);
    const footGlow=bas(0xffd990);lit.push([footGlow,0xffd990]);dimHide.push(footGlow);
    const G={top:new T.CylinderGeometry(.068,.068,1,20),rod:new T.CylinderGeometry(.032,.032,1,14),bar:new T.CylinderGeometry(.02,.02,1,10),
      post:new T.CylinderGeometry(.062,.072,1,16),col:new T.CylinderGeometry(.105,.105,.055,18),ball:new T.SphereGeometry(.1,18,14),
      knot:new T.SphereGeometry(.042,10,8),foot:new T.CylinderGeometry(.12,.14,.11,18),sq:new T.BoxGeometry(1,1,1)};
    const add=(g,m,x,y,z,sx,sy,sz,rx)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);if(rx)o.rotation.x=rx;chairs.add(o);return o};
    const along=(g,m,x,y,za,zb)=>add(g,m,x,y,(za+zb)/2,1,zb-za,1,Math.PI/2);
    const up=(g,m,x,y0,h,z)=>add(g,m,x,y0+h/2,z,1,h,1);
    const HT=1.06;
    Object.keys(PLATZ).forEach(row=>{
      const z=PLATZ[row],ty=tierH(z),za=z-1.75+.02+(row==='Q'?1.3:0),zb=Math.min(z+1.75,-25)-.02,span=zb-za,zMid=(za+zb)/2;
      [-1,1].forEach(sd=>{
        const x=sd*2.66;
        // Plinth rail + warm floor LED strip
        add(G.sq,brassDk,x,ty+.045,zMid,.12,.09,span);
        add(G.sq,footGlow,x-sd*.065,ty+.095,zMid,.014,.014,span-.16);
        // Smoked tempered glass infill panel
        add(G.sq,glass,x,ty+HT*.5,zMid,.018,HT-.22,span-.18);
        // Handrail + brass underline + mid-rail + under-rail LED glow
        add(G.sq,glow,x-sd*.06,ty+HT-.1,zMid,.014,.016,span-.18);
        along(G.top,wood,x,ty+HT,za,zb);
        along(G.rod,brass,x,ty+HT-.065,za+.04,zb-.04);
        along(G.rod,brass,x,ty+HT*.5,za,zb);
        // Vertical brass balusters with ornamental diamond collars
        for(let zz=za+.24;zz<zb-.14;zz+=.38){
          up(G.bar,brass,x,ty+.09,HT-.16,zz);
          add(G.knot,brass,x,ty+HT*.5,zz,1,1,1);
        }
        // Heavy turned corner posts with bases, collars, and brass sphere finials
        [za+.05,zb-.05].forEach(pz=>{
          add(G.foot,brassDk,x,ty+.055,pz,1,1,1);
          up(G.post,brass,x,ty+.11,HT+.02,pz);
          add(G.col,brass,x,ty+HT*.5,pz,1,1,1);
          add(G.col,brass,x,ty+HT-.065,pz,1,1,1);
          add(G.ball,brass,x,ty+HT+.16,pz,1,1,1);
        });
      });
    });
  }

  // ---- the balcony ----
  const BB=Z0-.5-OZ,BP=3.0,BALZ=[0,1,2,3,4,5].map(k=>-41.2+BP*k);   // row pitch BP; row J sits well back from the front rail, so there is a wide walkway between the rail and the first row
  {
    const bslab=lam(0x040812),bcar=M.mat,btrim=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24}),bwood=lam(0x050a16),bstrip=bas(0xffd58a);
    fade.push([bslab,0x040812],[btrim,0xdcb052],[bwood,0x050a16]);lit.push([bstrip,0xffd58a]);
    // the deck: a narrower part over the back rows, full width behind it
    const deck=(x0,x1,za,zb)=>{const w=x1-x0,d=zb-za,cx=(x0+x1)/2,cz=(za+zb)/2;box(w,.5,d,bslab,cx,BY-.25,cz);const c=plane(w,d,bcar,cx,BY+.015,cz);c.rotation.x=-Math.PI/2};
    deck(-HW,HW,BF,BB);
    // Front Balcony balustrade: ultra-minimal smoked tempered glass + slim rounded brass handrail (exact same height BY+0.6)
    const bGlass=new T.MeshStandardMaterial({color:0x1b2840,metalness:0.12,roughness:0.08,transparent:true,opacity:0.24});
    box(HW*2,.075,.14,btrim,0,BY+.035,BF+.08);                                    // slim base shoe channel
    box(HW*2-.2,.52,.024,bGlass,0,BY+.32,BF+.09);                                 // frameless smoked glass
    const bCap=new T.Mesh(new T.CylinderGeometry(.032,.032,HW*2,16),btrim);        // slim rounded brass top cap
    bCap.rotation.z=Math.PI/2;bCap.position.set(0,BY+.595,BF+.09);R.add(bCap);
    box(HW*2-1,.045,.045,bstrip,0,BY-.52,BF-.02);                                 // warm edge strip underneath
    // Minimal wider-spaced slender vertical stanchion posts (4.2m rhythm for clean sightlines)
    for(let x=-(HW-1.0);x<=HW-0.9;x+=4.2){
      const sp=new T.Mesh(new T.CylinderGeometry(.024,.028,.56,12),btrim);sp.position.set(x,BY+.32,BF+.09);R.add(sp);
      const cl=new T.Mesh(new T.CylinderGeometry(.055,.06,.04,12),btrim);cl.position.set(x,BY+.07,BF+.09);R.add(cl);
    }
    // the seats: six rows facing the screen, each row a big step higher than the one in front so everyone sees over the heads ahead
    const bal=new T.Group();bal.position.y=BY;chairs.add(bal);
    const stepStrip=bas(0xffd58a);lit.push([stepStrip,0xffd58a]);dimHide.push(stepStrip);
    const stepTrim=btrim.clone();fade.push([stepTrim,0xdcb052]);dimHide.push(stepTrim);   // gold edge on each balcony step
    for(let k=1;k<BALZ.length;k++){
      const ty=TH*k,zmin=BALZ[k]-BP/2,zmax=k===BALZ.length-1?BB:BALZ[k]+BP/2,w=HW*2,zc=(zmin+zmax)/2;
      box(w,ty,zmax-zmin,bcar,0,BY+ty/2,zc);
      const c=plane(w,zmax-zmin,bcar,0,BY+ty+.015,zc);c.rotation.x=-Math.PI/2;
    }
    // two half steps between each row, running straight from wall to wall, carpeted like the balcony floor
    const tread=lam(0xb08850),nose=bas(0xffe2a0);fade.push([tread,0xb08850]);lit.push([nose,0xffe2a0]);
    for(let k=1;k<BALZ.length;k++){
      const low=TH*(k-1),edge=BALZ[k]-BP/2;
      [0].forEach(x=>{
        [[TH/3,edge-1.0,edge-.65],[TH*2/3,edge-.65,edge]].forEach(([h,a,b])=>{
          box(HW*2,h,b-a,bcar,x,BY+low+h/2,(a+b)/2);
        });
      });
    }
    'JKLMNP'.split('').forEach((row,k)=>{
      const z=BALZ[k],ty=TH*k,put=(x,i)=>{const id=row+(i+1),taken=busy(id),g=new T.Group();g.position.set(x,ty,z);bal.add(g);const bq=recliner(g,id);numPlate(i+1,bq);{const rig=RECLINERS[RECLINERS.length-1];rig.parts=[];[rig.back,rig.foot].forEach(h=>h.traverse(o=>{if(o.isMesh)rig.parts.push(o)}))}const who=taken?reclinerLegs(sitter(null,x,z,BY+ty)):null;marks[id]=g;SEATS.push({x,z,id,row,taken,who,y:HY+BY+ty});RECLINERS[RECLINERS.length-1].seat=SEATS[SEATS.length-1]};
      MAINX.forEach(put);
      tag(label(row,.38,.38,rowTag,-5.245,.44+ty,z,Math.PI/2,bal,seatLit));tag(label(row,.38,.38,rowTag,-3.255,.44+ty,z,-Math.PI/2,bal,seatLit));
      tag(label(row,.38,.38,rowTag,3.255,.44+ty,z,Math.PI/2,bal,seatLit));tag(label(row,.38,.38,rowTag,5.245,.44+ty,z,-Math.PI/2,bal,seatLit));
    });
  }

  // Clean rectangle glass projection window aligned with the raised Projector Room (only element shown on back wall)
  function projection(z){
    const old=tgt;tgt=N;
    M.black=bas(0x050406);
    M.pane=new T.MeshBasicMaterial({color:0x9eb4d4,transparent:true,opacity:0.42,fog:false});
    const py=PR_FLOOR+1.6;
    box(7.0,1.7,.08,M.pane,0,py,z-.04);
    tgt=old;
  }

  // steps: sixteen going up behind the hall door, with the hall at the top
  function steps(){
    const old=tgt;tgt=N;
    const carpet=lam(0x6e1020),brass=lam(0xc9a24a),wood=lam(0x2a1a14),strip=bas(0xffd58a);
    fade.push([carpet,0x6e1020],[brass,0xc9a24a],[wood,0x2a1a14]);lobbyLit.push([strip,0xffd58a]);
    const L=SWD/2,DW=-33.9;
    // a small landing just inside the door
    // Woven crimson velvet carpet runner + polished brass nosing & continuous sloped brass handrails
    const stairCarpetTex=canvasTex(512,512,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,w,0);
      gr.addColorStop(0,'#420912');gr.addColorStop(.1,'#7c1124');gr.addColorStop(.5,'#8d152a');gr.addColorStop(.9,'#7c1124');gr.addColorStop(1,'#420912');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=6){g.fillStyle=y%12?'rgba(0,0,0,.08)':'rgba(255,200,190,.03)';g.fillRect(0,y,w,3)}
      g.fillStyle='rgba(230,184,106,.58)';g.fillRect(14,0,8,h);g.fillRect(w-22,0,8,h);
    });
    const dcCarpet=lam(0xffffff,{map:stairCarpetTex});
    const dcBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.74,roughness:0.26});
    box(SWD,.06,DW-STZ,dcCarpet,0,.03,(DW+STZ)/2);
    for(let i=0;i<NS;i++){
      const h=RHS*(i+1),zf=STZ-STD*i,zc=zf-STD/2;
      box(SWD,h,STD,dcCarpet,0,h/2,zc);
      box(SWD,.045,.075,dcBrass,0,h+.015,zf-.038);
      box(SWD-.32,.038,.032,strip,0,h-.085,zf+.016);
      [-1,1].forEach(sd=>{
        const sw=Math.min(h+.44,RHS*NS);box(.24,sw,STD,wood,sd*(L+.12),sw/2,zc);   // never above the floor at the top
        box(.26,.06,STD,dcBrass,sd*(L+.12),Math.min(h+.47,RHS*NS-.025),zc);
      });
    }
    // Sloped brushed-brass handrails & vertical posts on both sides of the Dress Circle stairs
    {const run=STD*NS,rise=RHS*NS,slopeLen=Math.hypot(run,rise),ang=Math.atan2(rise,run);
     const zMid=STZ-run/2,yMid=rise/2+1.08;
     [-1,1].forEach(sd=>{
       const rx=sd*(L+.12);
       const rail=new T.Mesh(new T.BoxGeometry(.075,.075,slopeLen),dcBrass);
       rail.position.set(rx,yMid,zMid);rail.rotation.x=ang;tgt.add(rail);
       for(let i=0;i<=NS;i+=5){
         const ph=RHS*i,pz=STZ-STD*i;
         box(.065,.78,.065,dcBrass,rx,ph+.7,pz);
       }
     });}
    // solid ground on both sides of the stairs, level with the hall floor
    [-1,1].forEach(sd=>box(HW-L-.2,HY+.03,DW-ZE,M.matRow,sd*((L+.2+HW)/2),(HY+.03)/2,(DW+ZE)/2));
    box(SWD+.48,RHS*NS,1.3,M.matRow,0,RHS*NS/2,ZE+.65);   // level floor from the head of the stairs
    tgt=old;
  }

  // the stairway to the balcony: beside the hall, from a door in the lobby wall up to a door into the balcony
  function side(){
    const old=tgt;tgt=N;
    const stairTex=canvasTex(512,512,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,w,0);
      gr.addColorStop(0,'#420912');gr.addColorStop(.1,'#7c1124');gr.addColorStop(.5,'#8d152a');gr.addColorStop(.9,'#7c1124');gr.addColorStop(1,'#420912');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=6){g.fillStyle=y%12?'rgba(0,0,0,.08)':'rgba(255,200,190,.03)';g.fillRect(0,y,w,3)}
      g.fillStyle='rgba(230,184,106,.58)';g.fillRect(14,0,8,h);g.fillRect(w-22,0,8,h);
    });
    const carpet=lam(0xffffff,{map:stairTex}),brass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.74,roughness:0.26}),wood=lam(0x2a1a14),strip=bas(0xffdc92),wallm=lam(0x3a1220,{side:T.DoubleSide}),leaf=lam(0x4a1a1e);
    fade.push([carpet,0xffffff],[wood,0x2a1a14],[wallm,0x3a1220],[leaf,0x4a1a1e]);lobbyLit.push([strip,0xffdc92]);
    const W=SX1-SX0,cx=(SX0+SX1)/2,ZN=-24,CH=STAIRTOP+4,X0=12.4,zc0=(ZN+SZB)/2;
    // floor of the corridor from the lobby door, the steps, the landing
    box(SX1-X0,.06,ZN-SZ0,carpet,(X0+SX1)/2,.03,(ZN+SZ0)/2);
    for(let i=0;i<SN;i++){
      const h=SRH*(i+1),zf=SZ0-TD*i,zc=zf-TD/2;
      const lo=i>=40?9.4:0;   // hollow under the upper steps: the Dress Circle women's washroom is there
      box(W,h-lo,TD,carpet,cx,(h+lo)/2,zc);box(W,.045,.075,brass,cx,h+.015,zf-.038);box(W-.32,.038,.032,strip,cx,h-.085,zf+.016);
      [SX0+.12,SX1-.12].forEach(x=>{
        box(.24,h+.44-lo,TD,wood,x,(h+.44+lo)/2,zc);
        box(.26,.06,TD,brass,x,h+.47,zc);
      });
    }
    // Continuous sloped brushed-brass handrails & stanchion posts up the Balcony stairway
    {const run=TD*SN,rise=SRH*SN,slopeLen=Math.hypot(run,rise),ang=Math.atan2(rise,run);
     const zMid=SZ0-run/2,yMid=rise/2+1.08;
     [SX0+.12,SX1-.12].forEach(rx=>{
       const rail=new T.Mesh(new T.BoxGeometry(.075,.075,slopeLen),brass);
       rail.position.set(rx,yMid,zMid);rail.rotation.x=ang;tgt.add(rail);
       for(let i=0;i<=SN;i+=6){
         const ph=SRH*i,pz=SZ0-TD*i;
         box(.065,.78,.065,brass,rx,ph+.7,pz);
       }
     });
     // Subtle warm stairwell wall glow accents along the climb
     for(let i=8;i<SN;i+=14){
       const sy=SRH*i+2.4,sz=SZ0-TD*i;
       const sg=glow(0xffc978,1.8,SX1-.25,sy,sz,lobbyGlows);if(sg&&sg.material)sg.material.opacity=.18;
     }}
    box(W,.3,SZE-SZB,carpet,cx,STAIRTOP-.15,(SZE+SZB)/2);   // hollow underneath: the Dress Circle washroom stairs pass here
    // walls and ceiling
    {const lz0=LDZ-LDW/2,lz1=LDZ+LDW/2;   // west wall, beside the lobby, with the lobby door gap in it
     box(.3,CH,ZN-lz1,wallm,12.15,CH/2,(ZN+lz1)/2);box(.3,CH,lz0-SZ0,wallm,12.15,CH/2,(lz0+SZ0)/2);box(.3,CH-LDH,lz1-lz0,wallm,12.15,LDH+(CH-LDH)/2,LDZ)}
    box(SX0-X0,CH,.3,wallm,(X0+SX0)/2,CH/2,SZ0-.15);                           // closes the corridor beside the stairs
    box(.3,CH,SZ0-Z0,wallm,SX0-.15,CH/2,(SZ0+Z0)/2);                           // west wall of the stairs, up to the hall wall
    box(.3,CH,ZN+41.9,wallm,SX1+.15,CH/2,(ZN-41.9)/2);[[0,5.3],[9.15,CH]].forEach(([a,b])=>box(.3,b-a,-41.9-SZE,wallm,SX1+.15,(a+b)/2,(SZE-41.9)/2));box(.3,CH-STAIRTOP+.3,SZE-SZB,wallm,SX1+.15,(CH+STAIRTOP-.3)/2,(SZE+SZB)/2);                                  // east wall
    // Match the west climbing wall (hall outer face, z < Z0) to the exact same crimson wallm color, cut cleanly around the Balcony door
    {const wd0=BDZ-BDW/2-.18,wd1=BDZ+BDW/2+.18;
     box(.08,CH,Z0-wd1,wallm,SX0-.04,CH/2,(Z0+wd1)/2);
     box(.08,CH,wd0-SZB,wallm,SX0-.04,CH/2,(wd0+SZB)/2);
     box(.08,STAIRTOP,wd1-wd0,wallm,SX0-.04,STAIRTOP/2,BDZ);
     box(.08,CH-(STAIRTOP+BDH),wd1-wd0,wallm,SX0-.04,STAIRTOP+BDH+(CH-(STAIRTOP+BDH))/2,BDZ);}
    box((SX1-X0)+.6,CH,.3,wallm,(X0+SX1)/2,CH/2,ZN+.15);box(W+.6,CH-STAIRTOP+.3,.3,wallm,cx,(CH+STAIRTOP-.3)/2,SZB-.15);   // ends
    // ceiling over the corridor, and over the stairs and landing beyond the hall wall (it must not reach in over the balcony)
    const cm=lam(0x1b1018);
    const ce=plane(SX1-X0,ZN-SZ0,cm,(X0+SX1)/2,CH,(ZN+SZ0)/2,0,N);ce.rotation.x=Math.PI/2;
    const ce2=plane(SX1-SX0,SZ0-SZB,cm,(SX0+SX1)/2,CH,(SZ0+SZB)/2,0,N);ce2.rotation.x=Math.PI/2;
    // sign over the landing door, on the stairwell side (crisp 1024px brass sign)
    label('BALCONY',2.8,.58,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:64},SX0+.06,STAIRTOP+BDH+.55,BDZ,Math.PI/2,N);
    // ---- Luxury Art-Deco wall, wainscoting, pilasters, sconces & framed posters for Balcony Stairs ----
    {
      const dadoM=lam(0x230d16),sconceGlass=bas(0xb88642);
      const artFrame=(title,sub,w,h,x,y,z,ry)=>{
        const paintArt=(g,cw,ch,im)=>{
          const bg=g.createLinearGradient(0,0,0,ch);
          bg.addColorStop(0,'#2b0d1b');bg.addColorStop(.5,'#190811');bg.addColorStop(1,'#2c0e1c');
          g.fillStyle=bg;g.fillRect(0,0,cw,ch);
          g.strokeStyle='#e0b45a';g.lineWidth=18;g.strokeRect(12,12,cw-24,ch-24);
          g.strokeStyle='rgba(243,216,143,.55)';g.lineWidth=4;g.strokeRect(32,32,cw-64,ch-64);
          if(im)drawPeacock(g,cw,ch,im);
          else{g.strokeStyle='rgba(230,190,106,.6)';g.lineWidth=4;g.beginPath();g.arc(cw/2,ch*.36,136,0,Math.PI*2);g.stroke()}
          g.fillStyle='#14080e';g.fillRect(46,ch*.68,cw-92,134);
          g.strokeStyle='rgba(224,180,90,.65)';g.lineWidth=3;g.strokeRect(46,ch*.68,cw-92,134);
          g.fillStyle='#ffe6a8';g.textAlign='center';g.textBaseline='middle';
          g.font='700 34px Georgia,serif';g.fillText(title,cw/2,ch*.68+48,cw-114);
          g.fillStyle='#d8b56c';g.font='600 22px Georgia,serif';g.fillText(sub,cw/2,ch*.68+96,cw-114);
        };
        const tx=canvasTex(512,640,(g,cw,ch)=>paintArt(g,cw,ch,peacockImg));
        if(!peacockImg)peacockCbs.push(im=>drawPeacock(tx.image.getContext('2d'),512,640,im,tx));
        const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
        box(w+.14,h+.14,.06,brass,0,0,-.02,grp);
        const art=new T.Mesh(new T.PlaneGeometry(w,h),bas(0xffffff,{map:tx,toneMapped:false}));
        art.position.z=.018;grp.add(art);
        // Tiny overhead picture light bar
        box(w*.58,.05,.12,brass,0,h/2+.16,.06,grp);
        box(w*.5,.02,.04,sconceGlass,0,h/2+.135,.07,grp);
      };
      const peacockPanel=(s,x,y,z,ry)=>{
        const paint=(g,im)=>{g.drawImage(im,im.width*.163,im.height*.158,im.width*.684,im.height*.684,0,0,512,512)};
        const tx=canvasTex(512,512,g=>{g.fillStyle='#190811';g.fillRect(0,0,512,512);if(peacockImg)paint(g,peacockImg)});
        if(!peacockImg)peacockCbs.push(im=>{paint(tx.image.getContext('2d'),im);tx.needsUpdate=true});
        plane(s,s,bas(0xffffff,{map:tx,toneMapped:false}),x,y,z,ry,N);
      };
      const decoSconce=(x,y,z,ry)=>{
        const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
        box(.28,.62,.06,brass,0,0,0,grp);
        box(.16,.44,.1,sconceGlass,0,.02,.06,grp);
        box(.24,.06,.13,brass,0,.26,.06,grp);
        box(.24,.06,.13,brass,0,-.22,.06,grp);
        const g=glow(0xffc870,1.05,x+Math.sin(ry)*.18,y,z+Math.cos(ry)*.18,lobbyGlows);
        if(g&&g.material)g.material.opacity=.14;
      };
      const pilaster=(x,y0,h,z,ry)=>{
        const grp=new T.Group();grp.position.set(x,y0,z);grp.rotation.y=ry;N.add(grp);
        box(.22,h,.1,brass,0,h/2,0,grp);
        box(.32,.14,.14,brass,0,.07,0,grp);
        box(.32,.14,.14,brass,0,h-.07,0,grp);
      };
      // 1) Entry Corridor (x: 12.4..25.4, z: -30.6..-24.0, floor y=0)
      const cH=CH,sZ=-24.0,nZ=-30.6;
      // South wall dado, baseboard, chair rail & crown
      box(SX1-X0,1.25,.08,dadoM,(X0+SX1)/2,.625,sZ-.04);
      box(SX1-X0,.14,.11,brass,(X0+SX1)/2,.07,sZ-.05);
      box(SX1-X0,.08,.11,brass,(X0+SX1)/2,1.27,sZ-.05);
      box(SX1-X0,.16,.14,brass,(X0+SX1)/2,cH-.12,sZ-.06);
      // North corridor wall (beside stairs, x: 12.4..19.4)
      const nw=SX0-X0,ncx=(X0+SX0)/2;
      box(nw,1.25,.08,dadoM,ncx,.625,nZ+.04);
      box(nw,.14,.11,brass,ncx,.07,nZ+.05);
      box(nw,.08,.11,brass,ncx,1.27,nZ+.05);
      box(nw,.16,.14,brass,ncx,cH-.12,nZ+.06);
      // Corridor pilasters (south + north)
      [13.6,16.4,19.2,22.0,24.6].forEach(px=>pilaster(px,0,cH,sZ-.04,Math.PI));
      [13.6,16.4,19.0].forEach(px=>pilaster(px,0,cH,nZ+.04,0));
      // East corridor end wall directly ahead as you enter from lobby (x = SX1, z: -30.6..-24.0)
      {const ezMid=(sZ+nZ)/2,ezLen=sZ-nZ;
       box(.08,1.25,ezLen,dadoM,SX1-.04,.625,ezMid);
       box(.11,.14,ezLen,brass,SX1-.05,.07,ezMid);
       box(.11,.08,ezLen,brass,SX1-.05,1.27,ezMid);
       box(.14,.16,ezLen,brass,SX1-.06,cH-.12,ezMid);
       pilaster(SX1-.04,0,cH,nZ+.55,-Math.PI/2);
       pilaster(SX1-.04,0,cH,sZ-.55,-Math.PI/2);
       // Grand centered focal poster + directional banner toward the stairs
       artFrame('ROYAL BALCONY','\u2190 STAIRS UP',2.35,2.95,SX1-.08,3.25,ezMid,-Math.PI/2);
       // Upper Art-Deco brass geometric double frame filling the tall wall cleanly
       box(.07,4.2,.12,brass,SX1-.06,7.6,ezMid-2.0);
       box(.07,4.2,.12,brass,SX1-.06,7.6,ezMid+2.0);
       box(.07,.12,4.12,brass,SX1-.06,9.7,ezMid);
       box(.07,.12,4.12,brass,SX1-.06,5.5,ezMid);
       box(.07,3.6,.08,brass,SX1-.06,7.6,ezMid-1.7);
       box(.07,3.6,.08,brass,SX1-.06,7.6,ezMid+1.7);
       box(.07,.08,3.48,brass,SX1-.06,9.4,ezMid);
       box(.07,.08,3.48,brass,SX1-.06,5.8,ezMid);
       peacockPanel(2.6,SX1-.08,7.95,ezMid,-Math.PI/2);
       label('KRISHNA CINEMA',3.0,.56,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:56},SX1-.08,6.25,ezMid,-Math.PI/2,N);}
      // Corridor framed cinema art posters & sconces
      artFrame('BALCONY LOUNGE','ROYAL SEATING',1.35,1.72,15.0,2.85,sZ-.08,Math.PI);
      artFrame('KRISHNA CINEMA','GRAND PREMIERE',1.35,1.72,17.8,2.85,sZ-.08,Math.PI);
      // (SURROUND ATMOS frame behind the popcorn cart removed: the menu board is there, see lib/lobby.js)
      artFrame('CLASSIC HERITAGE','EST. 1995',1.35,1.72,23.3,2.85,sZ-.08,Math.PI);
      [14.0,19.6].forEach(sx=>decoSconce(sx,2.85,sZ-.07,Math.PI));
      artFrame('ROYAL BALCONY','STAIRS UP \u2191',1.32,1.68,15.0,2.85,nZ+.08,0);
      artFrame('SURROUND ATMOS','PREMIUM SOUND',1.32,1.68,17.7,2.85,nZ+.08,0);
      decoSconce(16.35,2.85,nZ+.07,0);
      // Lobby doorway brass casing on the inside (east) face + matching Art-Deco wall treatment
      box(.12,LDH+.12,.14,brass,12.32,(LDH+.12)/2,LDZ-LDW/2-.06);
      box(.12,LDH+.12,.14,brass,12.32,(LDH+.12)/2,LDZ+LDW/2+.06);
      box(.14,.22,LDW+.38,brass,12.32,LDH+.11,LDZ);
      {const wz0=nZ,wz1=sZ,wd0=LDZ-LDW/2-.15,wd1=LDZ+LDW/2+.15;
       [[wz0,wd0],[wd1,wz1]].forEach(([a,b])=>{
         const l=b-a,m=(a+b)/2;
         box(.08,1.25,l,dadoM,12.34,.625,m);
         box(.11,.14,l,brass,12.35,.07,m);
         box(.11,.08,l,brass,12.35,1.27,m);
       });
       box(.14,.16,wz1-wz0,brass,12.36,cH-.12,(wz0+wz1)/2);
       pilaster(12.34,0,cH,wz0+.5,Math.PI/2);
       pilaster(12.34,0,cH,wz1-.5,Math.PI/2);
       label('\u2190 MAIN LOBBY',2.8,.52,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:52},12.38,LDH+.72,LDZ,Math.PI/2,N);
       // Upper double-framed Art-Deco brass geometric panel filling the tall wall cleanly
       box(.07,5.2,.12,brass,12.36,8.2,LDZ-1.9);
       box(.07,5.2,.12,brass,12.36,8.2,LDZ+1.9);
       box(.07,.12,3.92,brass,12.36,10.8,LDZ);
       box(.07,.12,3.92,brass,12.36,5.6,LDZ);
       box(.07,4.5,.08,brass,12.36,8.2,LDZ-1.6);
       box(.07,4.5,.08,brass,12.36,8.2,LDZ+1.6);
       box(.07,.08,3.28,brass,12.36,10.45,LDZ);
       box(.07,.08,3.28,brass,12.36,5.95,LDZ);
       peacockPanel(2.9,12.38,8.65,LDZ,Math.PI/2);
       label('KRISHNA CINEMA',2.8,.54,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:54},12.38,6.55,LDZ,Math.PI/2,N);}
      // Corridor ceiling brass coffer ribs & warm recessed strips
      for(let rx=14.4;rx<=24.2;rx+=2.4)box(.14,.14,ZN-SZ0,brass,rx,CH-.08,(ZN+SZ0)/2);
      for(let rz=-29.0;rz<=-25.2;rz+=2.0)box(SX1-X0,.14,.14,brass,(X0+SX1)/2,CH-.08,rz);
      // 2) Stairway Climbing Walls (East x=25.4 & West x=19.4, z: SZ0 -> SZE) — trimmed cleanly flush at first riser z=SZ0
      {const run=TD*SN,rise=SRH*SN,slLen=Math.hypot(run,rise),sAng=Math.atan2(rise,run);
       const zm=SZ0-run/2,ym=rise/2;
       const trimLen=Math.max(1,slLen-1.1),zOff=.55,yOff=zOff*(rise/run);
       [SX0+.04,SX1-.04].forEach((wx,side)=>{
         const cut=side?0:1.2,len=trimLen-cut,cy=ym+yOff-cut/2*Math.sin(sAng),cz=zm-zOff+cut/2*Math.cos(sAng);   // door side: stop short of the open Balcony door
         // Diagonal wainscot dado panel + gold chair rail + base molding stopping cleanly inside the stairwell (no overhang into corridor)
         const dado=new T.Mesh(new T.BoxGeometry(.08,1.05,len),dadoM);
         dado.position.set(wx,cy+.82,cz);dado.rotation.x=sAng;N.add(dado);
         const rail=new T.Mesh(new T.BoxGeometry(.12,.09,len+.04),brass);
         rail.position.set(wx,cy+1.36,cz);rail.rotation.x=sAng;N.add(rail);
         const base=new T.Mesh(new T.BoxGeometry(.11,.14,len+.04),brass);
         base.position.set(wx,cy+.28,cz);rail.rotation.x=sAng;base.rotation.x=sAng;N.add(base);
       });
       // Ascending pilasters on both walls, gentle sconces spaced every 14 steps
       for(let i=4;i<SN;i+=7){
         const py=SRH*i,pz=SZ0-TD*i,ph=Math.max(4.5,CH-py);
         pilaster(SX1-.03,py,ph,pz,-Math.PI/2);
         pilaster(SX0+.03,py,ph,pz,Math.PI/2);
         if(i%14===4){
           const k=i===4?8:i===32?27.6:i;decoSconce(SX1-.07,SRH*k+2.9,SZ0-TD*k-1.1,-Math.PI/2); // lamps sit between the frames
           if(Math.abs(pz-1.1-BDZ)>BDW/2+.4||py+2.9<STAIRTOP)decoSconce(SX0+.07,py+2.9,pz-1.1,Math.PI/2);
         }
       }
       // Stepped cinema posters along the East climbing wall
       const stArt=[
         [7,'GRAND HALL','KRISHNA CINEMA'],
         [17,'ROYAL BALCONY','PANORAMIC VIEW'],
         [27,'4K LASER','CRYSTAL CLARITY'],
         [36,'SURROUND ATMOS','IMMERSIVE AUDIO']
       ];
       stArt.forEach(([idx,t,s])=>{
         const ay=SRH*idx+2.95,az=SZ0-TD*idx;
         artFrame(t,s,1.38,1.76,SX1-.08,ay,az,-Math.PI/2);
       });
      }
      // 3) Top Landing Walls (y = STAIRTOP, z: SZE -> SZB, x: SX0 -> SX1)
      const lzMid=(SZE+SZB)/2,lzLen=SZE-SZB;
      // Back north wall wainscot, trim, pilasters & centerpiece art
      box(W,1.25,.08,dadoM,cx,STAIRTOP+.625,SZB+.04);
      box(W,.14,.11,brass,cx,STAIRTOP+.07,SZB+.05);
      box(W,.08,.11,brass,cx,STAIRTOP+1.27,SZB+.05);
      box(W,.16,.14,brass,cx,CH-.12,SZB+.06);
      pilaster(SX0+.22,STAIRTOP,CH-STAIRTOP,SZB+.04,0);
      pilaster(SX1-.22,STAIRTOP,CH-STAIRTOP,SZB+.04,0);
      artFrame('KRISHNA CINEMA','BALCONY ENTRANCE',1.75,2.1,cx,STAIRTOP+2.52,SZB+.08,0);
      decoSconce(cx-1.75,STAIRTOP+2.52,SZB+.07,0);
      decoSconce(cx+1.75,STAIRTOP+2.52,SZB+.07,0);
      // East landing wall wainscot & trim
      box(.08,1.25,lzLen+.6,dadoM,SX1-.04,STAIRTOP+.625,lzMid);
      box(.11,.14,lzLen+.6,brass,SX1-.05,STAIRTOP+.07,lzMid);
      box(.11,.08,lzLen+.6,brass,SX1-.05,STAIRTOP+1.27,lzMid);
      box(.14,.16,lzLen+.6,brass,SX1-.06,CH-.12,lzMid);
      artFrame('ROYAL SUITE','ENJOY THE SHOW',1.35,1.72,SX1-.08,STAIRTOP+2.52,lzMid,-Math.PI/2);
      // Ceiling brass coffer ribs over top landing
      for(let rx=SX0+1.5;rx<=SX1-1.2;rx+=1.8)box(.12,.12,SZ0-SZB,brass,rx,CH-.08,(SZ0+SZB)/2);
      for(let rz=SZB+1.8;rz<=SZE+2;rz+=2.6)box(W,.12,.12,brass,cx,CH-.08,rz);
      // Flanking sconces beside the BALCONY door on the west landing wall
      decoSconce(SX0+.07,STAIRTOP+2.45,BDZ-BDW/2-.75,Math.PI/2);
      decoSconce(SX0+.07,STAIRTOP+2.45,BDZ+BDW/2+.75,Math.PI/2);
    }
    // the door itself: premium brass frame, kickplate & handle bar
    const dz0=BDZ-BDW/2,dz1=BDZ+BDW/2;
    box(.38,BDH+.15,.38,brass,HW,STAIRTOP+(BDH+.15)/2,dz0-.18);box(.38,BDH+.15,.38,brass,HW,STAIRTOP+(BDH+.15)/2,dz1+.18);box(.42,.38,BDW+.76,brass,HW,STAIRTOP+BDH+.2,BDZ);
    {const g=new T.Group();g.position.set(HW+.08,STAIRTOP,dz1);g.rotation.y=Math.PI/2;N.add(g);BD.leaf=g;
     box(BDW,BDH+.04,.12,leaf,BDW/2,(BDH+.04)/2,.06,g);
     box(BDW-.04,.36,.15,brass,BDW/2,.2,.06,g);
     box(.09,.95,.1,brass,BDW-.38,1.75,.16,g)}
    // the doorman: matching Dress Circle ticket checker uniform (cream shirt, dark vest, black pants & cap)
    {const g=new T.Group();g.position.set(HW+1.3,STAIRTOP,BDZ-1.75);g.rotation.y=.62;N.add(g);
     const shirt=lam(0xf3f0e6),vest=lam(0x14091a),pant=lam(0x151515),skin=lam(0xc98f64),cap=lam(0x14091a),paper=lam(0xf4ecd6,{emissive:0x332d1e}),shoe=lam(0x0b0b0b);
     [[shirt,0xf3f0e6],[vest,0x14091a],[pant,0x151515],[skin,0xc98f64],[cap,0x14091a],[paper,0xf4ecd6],[shoe,0x0b0b0b]].forEach(([m,c])=>fade.push([m,c]));
     [-.14,.14].forEach(sx=>{
       const su=new T.Mesh(new T.SphereGeometry(.105,12,8),shoe);su.scale.set(1,.5,1.6);su.position.set(sx,.05,.04);g.add(su);
       const sh=new T.Mesh(new T.CylinderGeometry(.088,.094,.08,12),shoe);sh.position.set(sx,.045,-.02);g.add(sh);
       const sl=new T.Mesh(new T.CylinderGeometry(.11,.11,.024,12),shoe);sl.scale.set(1,1,1.62);sl.position.set(sx,.012,.04);g.add(sl);
     });       // rounded dress shoes
     box(.2,.85,.22,pant,-.14,.52,0,g);box(.2,.85,.22,pant,.14,.52,0,g);         // legs
     const up=new T.Group();up.position.y=1.0;g.add(up);                          // everything above the hips, so he can nod
     box(.52,.64,.3,shirt,0,.3,0,up);                                            // cream shirt
     box(.56,.46,.33,vest,0,.22,0,up);                                           // dark vest
     box(.52,.06,.34,brass,0,0,0,up);box(.1,.14,.02,brass,.14,.42,.18,up);       // belt, name badge
     box(.15,.62,.15,shirt,-.34,.3,0,up);                                        // left arm (cream sleeve)
     box(.15,.4,.15,shirt,.34,.45,.1,up).rotation.x=-.9;                         // right arm raised, holding ticket
     const h=new T.Mesh(new T.SphereGeometry(.15,16,12),skin);h.scale.set(.94,1.06,.98);h.position.set(0,.83,0);up.add(h);   // head
     const nk=new T.Mesh(new T.CylinderGeometry(.065,.075,.14,10),skin);nk.position.set(0,.68,0);up.add(nk);
     [-.145,.145].forEach(ex=>{const er=new T.Mesh(new T.SphereGeometry(.028,8,6),skin);er.scale.set(.55,1,.8);er.position.set(ex,.82,0);up.add(er)});
     const ns=new T.Mesh(new T.ConeGeometry(.024,.06,6),skin);ns.rotation.x=Math.PI/2;ns.position.set(0,.80,.155);up.add(ns);
     box(.34,.07,.34,cap,0,.97,0,up);box(.3,.03,.16,cap,0,.94,.2,up);            // matching dark cap and peak
     box(.2,.26,.03,paper,.2,.62,.36,up);                                        // the ticket in his hand
     const eye=bas(0x111111),ew=bas(0xf4f2ee);
     [-.055,.055].forEach(x=>{
       const scl=new T.Mesh(new T.SphereGeometry(.019,8,6),ew);scl.scale.set(1.1,.85,.5);scl.position.set(x,.85,.138);up.add(scl);
       const pup=new T.Mesh(new T.SphereGeometry(.012,8,6),eye);pup.position.set(x,.85,.148);up.add(pup);
       box(.044,.012,.015,cap,x,.885,.14,up);
     });
     box(.058,.012,.012,lam(0x8c4a46),0,.755,.142,up);
     BD.man=g;BD.up=up;
    }
    tgt=old;
  }

  // the two exit stairways, their doors and the signs
  const EX={};
  function exits(){
    const old=tgt;tgt=N;
    // Woven deep-emerald velvet runner carpet with gold safety edge borders
    const exCarpetTex=canvasTex(512,512,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,w,0);
      gr.addColorStop(0,'#0c2a1d');gr.addColorStop(.1,'#195038');gr.addColorStop(.5,'#206246');gr.addColorStop(.9,'#195038');gr.addColorStop(1,'#0c2a1d');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=6){g.fillStyle=y%12?'rgba(0,0,0,.09)':'rgba(180,255,210,.035)';g.fillRect(0,y,w,3)}
      g.fillStyle='rgba(230,184,106,.55)';g.fillRect(14,0,8,h);g.fillRect(w-22,0,8,h);
    });
    const carpet=lam(0xffffff,{map:exCarpetTex}),brass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24}),wood=lam(0x2a1a14),strip=bas(0x6dffa8),wallm=lam(0x3a1220,{side:T.DoubleSide}),leaf=lam(0x164d32),cm=lam(0x1b1018,{side:T.DoubleSide});
    fade.push([carpet,0xffffff],[wood,0x2a1a14],[wallm,0x3a1220],[leaf,0x164d32]);lobbyLit.push([strip,0x6dffa8]);
    const sign={bg:'#05200f',fg:'#4ff58e',border:'#4ff58e',px:1024,size:56};
    const ceil=(w,d,x,y,z)=>{const c=plane(w,d,cm,x,y,z,0,N);c.rotation.x=Math.PI/2};
    // Premium brass-framed emerald exit doorway with full-coverage leaf, kickplate & mounted push bar
    const door=(x,y,z,along,swing,h)=>{
      const w=along==='z'?BDW:3,g=new T.Group();
      if(along==='z'){
        [-1,1].forEach(s=>{box(.38,h+.12,.38,brass,x,y+(h+.12)/2,z+s*(w/2+.18));box(.48,.24,.48,brass,x,y+.12,z+s*(w/2+.18))});
        box(.44,.38,w+.78,brass,x,y+h+.2,z);g.position.set(x,y,z+w/2);g.rotation.y=Math.PI/2;
      }else{
        [-1,1].forEach(s=>{box(.38,h+.12,1.26,brass,x+s*(w/2+.18),y+(h+.12)/2,z);box(.48,.24,1.38,brass,x+s*(w/2+.18),y+.12,z)});
        box(w+.78,.38,1.32,brass,x,y+h+.2,z);g.position.set(x-w/2,y,z+.48); // flush to left brass frame, clear of wall face
      }
      box(w,h,.14,leaf,w/2,h/2,0,g);
      box(w-.08,.38,.18,brass,w/2,.22,0,g);
      // Snugly mounted push bar with end brackets attached directly to both faces of the door leaf
      box(w-.52,.09,.22,brass,w/2,1.52,0,g);
      [-1,1].forEach(bs=>box(.12,.22,.19,brass,w/2+bs*(w/2-.34),1.52,0,g));
      N.add(g);return{g,closed:g.rotation.y,swing};
    };

    // ---- Balcony exit (left side) ----
    {
      const W=SX1-SX0,cx=-(SX0+SX1)/2,CH=STAIRTOP+4,END=-13.9;
      box(W,STAIRTOP,SZE-SZB,carpet,cx,STAIRTOP/2,(SZE+SZB)/2);
      for(let i=0;i<SN;i++){
        const h=SRH*(i+1),zf=SZ0-TD*i,zc=zf-TD/2;
        box(W,h,TD,carpet,cx,h/2,zc);box(W,.045,.075,brass,cx,h+.015,zf-.038);box(W-.32,.038,.032,strip,cx,h-.085,zf+.016);
        // on the door side the side trim and the rail stop 3 steps short, so they do not run into the open balcony door
        [-SX1+.12,-SX0-.12].forEach((x,side)=>{if(side&&i>=SN-3)return;box(.24,h+.44,TD,wood,x,(h+.44)/2,zc);box(.26,.06,TD,brass,x,h+.47,zc)});
      }
      // Continuous sloped brushed-brass handrails & subtle stairwell glow accents
      {const ang=Math.atan2(SRH,TD);
       [-SX1+.12,-SX0-.12].forEach((rx,side)=>{
         const n=side?SN-3:SN,run=TD*n,rise=SRH*n,slopeLen=Math.hypot(run,rise),zMid=SZ0-run/2,yMid=rise/2+1.08;
         const rail=new T.Mesh(new T.BoxGeometry(.075,.075,slopeLen),brass);
         rail.position.set(rx,yMid,zMid);rail.rotation.x=ang;tgt.add(rail);
         for(let i=0;i<=n;i+=6){const ph=SRH*i,pz=SZ0-TD*i;box(.065,.78,.065,brass,rx,ph+.7,pz)}
       });
       for(let i=8;i<SN;i+=14){const eg=glow(0x98e6b8,1.5,-SX1+.28,SRH*i+2.4,SZ0-TD*i,lobbyGlows);if(eg&&eg.material)eg.material.opacity=.16}}
      box(W,.06,END-SZ0,carpet,cx,.03,(END+SZ0)/2);
      box(.3,CH,END-SZB,wallm,-SX1-.15,CH/2,(END+SZB)/2);
      box(W+.6,STAIRTOP,.3,wallm,cx,STAIRTOP/2,SZB-.15);   // only up to the landing floor: open above, to the washroom stairs
      box(.3,CH,END-Z0,wallm,-18.35,CH/2,(END+Z0)/2); // shifted outside EX.balOut frame (-18.5) so wall never cuts through exit door
      // Match the east (inner hall) climbing wall (z < Z0) to the exact same crimson wallm finish, cut cleanly around the Balcony Exit door
      {const wd0=BDZ-BDW/2-.18,wd1=BDZ+BDW/2+.18;
       box(.08,CH,Z0-wd1,wallm,-SX0+.04,CH/2,(Z0+wd1)/2);
       box(.08,CH,wd0-SZB,wallm,-SX0+.04,CH/2,(wd0+SZB)/2);
       box(.08,STAIRTOP,wd1-wd0,wallm,-SX0+.04,STAIRTOP/2,BDZ);
       box(.08,CH-(STAIRTOP+BDH),wd1-wd0,wallm,-SX0+.04,STAIRTOP+BDH+(CH-(STAIRTOP+BDH))/2,BDZ);}
      ceil(W,END-SZB,cx,CH,(END+SZB)/2);
      EX.balIn=door(-HW-.08,STAIRTOP,BDZ,'z',1.5,BDH);
      EX.balOut=door(XFX,0,-14,'x',-1.5,3.8);
      label('EXIT TO STREET',3.6,.68,sign,XFX,4.5,-14.65,Math.PI,N);
      label('BALCONY EXIT \u00B7 NO ENTRY',4.1,.66,sign,XFX,4.6,-13.44,0,N);
      // Premium Art-Deco stairwell finishes matching the Balcony Entry stairs (comfortable warm lighting)
      {const dadoM=lam(0x230d16),sconceG=bas(0xb88642);
       const exArt=(title,sub,w,h,x,y,z,ry)=>{
         const tx=canvasTex(512,640,(g,cw,ch)=>{
           const bg=g.createLinearGradient(0,0,0,ch);
           bg.addColorStop(0,'#2b0d1b');bg.addColorStop(.5,'#190811');bg.addColorStop(1,'#2c0e1c');
           g.fillStyle=bg;g.fillRect(0,0,cw,ch);
           g.strokeStyle='#e0b45a';g.lineWidth=18;g.strokeRect(12,12,cw-24,ch-24);
           g.strokeStyle='rgba(243,216,143,.55)';g.lineWidth=4;g.strokeRect(32,32,cw-64,ch-64);
           if(peacockImg)drawPeacock(g,cw,ch,peacockImg);
           else{g.strokeStyle='rgba(230,190,106,.6)';g.lineWidth=4;g.beginPath();g.arc(cw/2,ch*.36,136,0,Math.PI*2);g.stroke()}
           g.fillStyle='#14080e';g.fillRect(46,ch*.68,cw-92,134);
           g.strokeStyle='rgba(224,180,90,.65)';g.lineWidth=3;g.strokeRect(46,ch*.68,cw-92,134);
           g.fillStyle='#ffe6a8';g.textAlign='center';g.textBaseline='middle';
           g.font='700 32px Georgia,serif';g.fillText(title,cw/2,ch*.68+48,cw-114);
           g.fillStyle='#d8b56c';g.font='600 22px Georgia,serif';g.fillText(sub,cw/2,ch*.68+96,cw-114);
         });
         if(!peacockImg)peacockCbs.push(im=>drawPeacock(tx.image.getContext('2d'),512,640,im,tx));
         const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
         box(w+.14,h+.14,.06,brass,0,0,-.02,grp);
         const art=new T.Mesh(new T.PlaneGeometry(w,h),bas(0xffffff,{map:tx,toneMapped:false}));art.position.z=.018;grp.add(art);
         box(w*.58,.05,.12,brass,0,h/2+.16,.06,grp);box(w*.5,.02,.04,sconceG,0,h/2+.135,.07,grp);
       };
       const exSconce=(x,y,z,ry)=>{
         const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
         box(.28,.62,.06,brass,0,0,0,grp);box(.16,.44,.1,sconceG,0,.02,.06,grp);
         box(.24,.06,.13,brass,0,.26,.06,grp);box(.24,.06,.13,brass,0,-.22,.06,grp);
         const sg=glow(0xffc870,1.05,x+Math.sin(ry)*.18,y,z+Math.cos(ry)*.18,lobbyGlows);if(sg&&sg.material)sg.material.opacity=.14;
       };
       // Ground corridor horizontal dado, brass baseboard, chair rail & crown molding
       [-SX1+.04,-18.54].forEach(wx=>{
         box(.06,1.2,END-SZ0-.3,dadoM,wx,.6,(END+SZ0)/2);
         box(.09,.12,END-SZ0-.3,brass,wx,.06,(END+SZ0)/2);
         box(.09,.07,END-SZ0-.3,brass,wx,1.22,(END+SZ0)/2);
         box(.12,.14,END-SZ0-.3,brass,wx,CH-.12,(END+SZ0)/2);
       });
       // Sloped wainscot, chair rail & base molding on both climbing walls (flush inside stairwell — zero overhang)
       {const run=TD*SN,rise=SRH*SN,slLen=Math.hypot(run,rise),sAng=Math.atan2(rise,run);
        const zm=SZ0-run/2,ym=rise/2,trimLen=Math.max(1,slLen-1.1),zOff=.55,yOff=zOff*(rise/run);
        [-SX1+.04,-SX0-.04].forEach((wx,side)=>{
          // on the door side these stop short of the open balcony door too
          const cut=side?Math.hypot(TD,SRH)*4:0,len=trimLen-cut,back=Math.cos(sAng)*cut/2,drop=Math.sin(sAng)*cut/2;
          const dado=new T.Mesh(new T.BoxGeometry(.08,1.05,len),dadoM);
          dado.position.set(wx,ym+yOff-drop+.82,zm-zOff+back);dado.rotation.x=sAng;N.add(dado);
          const rail=new T.Mesh(new T.BoxGeometry(.12,.09,len+.04),brass);
          rail.position.set(wx,ym+yOff-drop+1.36,zm-zOff+back);rail.rotation.x=sAng;N.add(rail);
          const base=new T.Mesh(new T.BoxGeometry(.11,.14,len+.04),brass);
          base.position.set(wx,ym+yOff-drop+.28,zm-zOff+back);base.rotation.x=sAng;N.add(base);
        });}
       // Vertical brushed-brass pilasters along outer & inner walls + gentle sconces
       for(let pz=SZB+2.2;pz<END-1.2;pz+=4.2){
         box(.08,CH-.2,.18,brass,-SX1+.05,CH/2,pz);
         if(pz>-48&&pz<-18&&Math.round((pz-SZB)/4.2)%2===0)exSconce(-SX1+.08,2.9,pz+1.1,Math.PI/2);
       }
       for(let i=4;i<SN;i+=7){
         const py=SRH*i,pz=SZ0-TD*i,ph=Math.max(4.5,CH-py);
         box(.08,ph,.18,brass,-SX0-.05,py+ph/2,pz);
         if(i%14===4){const k=i===4?8:i===32?27.6:i;exSconce(-SX1+.08,SRH*k+2.9,SZ0-TD*k-1.1,Math.PI/2);if(Math.abs(pz-1.1-BDZ)>BDW/2+.4||py+2.9<STAIRTOP)exSconce(-SX0-.08,py+2.9,pz-1.1,-Math.PI/2)}
       }
       // Stepped Art-Deco posters along the west outer climbing wall
       [[7,'BALCONY EXIT','THANK YOU'],[17,'KRISHNA CINEMA','EST. 1995'],[27,'SURROUND ATMOS','4K LASER'],[36,'STREET EXIT','STAIRS DOWN \u2193']].forEach(([idx,t,s])=>{
         exArt(t,s,1.38,1.76,-SX1+.08,SRH*idx+2.95,SZ0-TD*idx,Math.PI/2);
       });
       // (the landing's back wall is open: stairs to the washrooms, see lib/washroom.js)
       // Ground corridor upper geometric brass panel over street exit door
       box(3.8,.12,.07,brass,XFX,10.2,-14.08);box(3.8,.12,.07,brass,XFX,5.5,-14.08);
       box(.12,4.82,.07,brass,XFX-1.84,7.85,-14.08);box(.12,4.82,.07,brass,XFX+1.84,7.85,-14.08);
       label('KRISHNA CINEMA',2.8,.58,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:1024,size:54},XFX,7.85,-14.1,Math.PI,N);
       // Coffered ceiling brass transverse ribs (soft warm lighting, no harsh bars)
       for(let pz=SZB+2;pz<END-1;pz+=4.2){box(W-.2,.16,.2,brass,cx,CH-.08,pz)}
       {const stZ=SZB+2.2+Math.floor((-24-(SZB+2.2))/4.2)*4.2+2.1;
        label('\u2190 STREET EXIT',3.0,.54,sign,-SX1+.08,2.05,stZ,Math.PI/2,N);}}
    }
    // ---- Dress Circle exit (right side, near the screen) ----
    {
      const W=SX1-SX0,cx=(SX0+SX1)/2,CH=XDY+4.4,Z=XDZ+2.2,rh=XDY/NS;
      box(W,XDY,Z-XZT,carpet,cx,XDY/2,(Z+XZT)/2);
      for(let i=0;i<NS;i++){
        const h=XDY-rh*(i+1),zf=XZT-TD*i,zc=zf-TD/2;
        if(h>.01){
          box(W,h,TD,carpet,cx,h/2,zc);box(W,.045,.075,brass,cx,h+.015,zf-.038);box(W-.32,.038,.032,strip,cx,h-.085,zf-TD-.016);
          [SX0+.12,SX1-.12].forEach(x=>{box(.24,h+.44,TD,wood,x,(h+.44)/2,zc);box(.26,.06,TD,brass,x,h+.47,zc)});
        }
      }
      // Continuous sloped brushed-brass handrails & subtle stairwell glow accents
      {const run=TD*NS,rise=XDY,slopeLen=Math.hypot(run,rise),ang=-Math.atan2(rise,run);
       const zMid=XZT-run/2,yMid=rise/2+1.08;
       [SX0+.12,SX1-.12].forEach(rx=>{
         const rail=new T.Mesh(new T.BoxGeometry(.075,.075,slopeLen),brass);
         rail.position.set(rx,yMid,zMid);rail.rotation.x=ang;tgt.add(rail);
         for(let i=0;i<=NS;i+=6){const ph=Math.max(0,XDY-rh*i),pz=XZT-TD*i;box(.065,.78,.065,brass,rx,ph+.7,pz)}
       });
       for(let i=8;i<NS;i+=14){const eg=glow(0x98e6b8,1.5,SX1-.28,Math.max(1.8,XDY-rh*i+2.4),XZT-TD*i,lobbyGlows);if(eg&&eg.material)eg.material.opacity=.16}}
      box(W,.06,XZB-XZE,carpet,cx,.03,(XZB+XZE)/2);
      {const dz0=XDZ-BDW/2,dz1=XDZ+BDW/2,x=SX0-.3,seg=(za,zb,y0,y1)=>box(.1,y1-y0,zb-za,wallm,x,(y0+y1)/2,(za+zb)/2);
       seg(XZE,dz0,0,CH);seg(dz1,Z,0,CH);seg(dz0,dz1,0,XDY);seg(dz0,dz1,XDY+BDH,CH)}
      {const sz0=XSD-1.5,sz1=XSD+1.5,x=SX1+.15,seg=(za,zb,y0,y1)=>box(.3,y1-y0,zb-za,wallm,x,(y0+y1)/2,(za+zb)/2);
       seg(XZE,sz0,0,CH);seg(sz1,Z,0,CH);seg(sz0,sz1,3.8,CH);}
      box(W+.6,XDY,.3,wallm,cx,XDY/2,Z+.15);box(W+.6,CH-XDY-3.6,.3,wallm,cx,(CH+XDY+3.6)/2,Z+.15);box(W+.6,CH,.3,wallm,cx,CH/2,XZE-.15);
      ceil(W,Z-XZE,cx,CH,(Z+XZE)/2);
      EX.dcIn=door(HW+.08,XDY,XDZ,'z',-1.5,BDH);
      {const g=new T.Group();g.position.set(26,0,XSD+1.5);g.rotation.y=Math.PI/2;N.add(g);
       box(3,3.8,.14,leaf,1.5,1.9,0,g);box(2.92,.38,.18,brass,1.5,.22,0,g);box(2.48,.09,.22,brass,1.5,1.52,0,g);
       [-1,1].forEach(bs=>box(.12,.22,.19,brass,1.5+bs*1.16,1.52,0,g));EX.dcOut={g,closed:Math.PI/2,swing:-1.5}}
      [-1,1].forEach(s=>{box(1.26,3.92,.38,brass,26,1.96,XSD+s*1.68);box(1.38,.24,.48,brass,26,.12,XSD+s*1.68)});box(1.32,.38,3.78,brass,26,4.02,XSD);
      {const exZ=XZE+2.2+Math.floor((XDZ-(XZE+2.2))/4.2)*4.2+2.1;
       label('\u2190 EXIT',2.6,.68,sign,SX1-.08,XDY+3.6,XDZ,-Math.PI/2,N);}
      label('EXIT TO STREET',3.6,.68,sign,SX1-.02,4.5,XSD,-Math.PI/2,N);
      label('DRESS CIRCLE EXIT \u00B7 NO ENTRY',4.8,.74,sign,26.55,4.6,XSD,Math.PI/2,N);
      // Premium Art-Deco finishes matching Balcony Entry & Exit stairs (warm comfortable lighting)
      {const dadoM=lam(0x230d16),sconceG=bas(0xb88642);
       const dcArt=(title,sub,w,h,x,y,z,ry)=>{
         const tx=canvasTex(512,640,(g,cw,ch)=>{
           const bg=g.createLinearGradient(0,0,0,ch);
           bg.addColorStop(0,'#2b0d1b');bg.addColorStop(.5,'#190811');bg.addColorStop(1,'#2c0e1c');
           g.fillStyle=bg;g.fillRect(0,0,cw,ch);
           g.strokeStyle='#e0b45a';g.lineWidth=18;g.strokeRect(12,12,cw-24,ch-24);
           g.strokeStyle='rgba(243,216,143,.55)';g.lineWidth=4;g.strokeRect(32,32,cw-64,ch-64);
           if(peacockImg)drawPeacock(g,cw,ch,peacockImg);
           else{g.strokeStyle='rgba(230,190,106,.6)';g.lineWidth=4;g.beginPath();g.arc(cw/2,ch*.36,136,0,Math.PI*2);g.stroke()}
           g.fillStyle='#14080e';g.fillRect(46,ch*.68,cw-92,134);
           g.strokeStyle='rgba(224,180,90,.65)';g.lineWidth=3;g.strokeRect(46,ch*.68,cw-92,134);
           g.fillStyle='#ffe6a8';g.textAlign='center';g.textBaseline='middle';
           g.font='700 32px Georgia,serif';g.fillText(title,cw/2,ch*.68+48,cw-114);
           g.font='600 22px Georgia,serif';g.fillStyle='#d8b56c';g.fillText(sub,cw/2,ch*.68+96,cw-114);
         });
         if(!peacockImg)peacockCbs.push(im=>drawPeacock(tx.image.getContext('2d'),512,640,im,tx));
         const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
         box(w+.14,h+.14,.06,brass,0,0,-.02,grp);
         const art=new T.Mesh(new T.PlaneGeometry(w,h),bas(0xffffff,{map:tx,toneMapped:false}));art.position.z=.018;grp.add(art);
         box(w*.58,.05,.12,brass,0,h/2+.16,.06,grp);box(w*.5,.02,.04,sconceG,0,h/2+.135,.07,grp);
       };
       const dcSconce=(x,y,z,ry)=>{
         const grp=new T.Group();grp.position.set(x,y,z);grp.rotation.y=ry;N.add(grp);
         box(.28,.62,.06,brass,0,0,0,grp);box(.16,.44,.1,sconceG,0,.02,.06,grp);
         box(.24,.06,.13,brass,0,.26,.06,grp);box(.24,.06,.13,brass,0,-.22,.06,grp);
         const sg=glow(0xffc870,1.05,x+Math.sin(ry)*.18,y,z+Math.cos(ry)*.18,lobbyGlows);if(sg&&sg.material)sg.material.opacity=.14;
       };
       // Lower corridor dado, baseboard, chair rail (split cleanly around the street exit doorway XSD) & crown molding
       [SX1-.04,SX0-.22].forEach((wx,idx)=>{
         if(idx===0){
           [[XZE+.15,XSD-1.78],[XSD+1.78,XZB-.15]].forEach(([a,b])=>{
             const l=b-a,m=(a+b)/2;if(l<=.1)return;
             box(.06,1.2,l,dadoM,wx,.6,m);
             box(.09,.12,l,brass,wx,.06,m);
             box(.09,.07,l,brass,wx,1.22,m);
           });
         }else{
           box(.06,1.2,XZB-XZE-.3,dadoM,wx,.6,(XZB+XZE)/2);
           box(.09,.12,XZB-XZE-.3,brass,wx,.06,(XZB+XZE)/2);
           box(.09,.07,XZB-XZE-.3,brass,wx,1.22,(XZB+XZE)/2);
         }
         box(.12,.14,Z-XZE-.3,brass,wx,CH-.12,(Z+XZE)/2);
       });
       // Sloped wainscot, chair rail & base molding on both climbing walls (flush inside stairwell)
       {const run=TD*NS,rise=XDY,slLen=Math.hypot(run,rise),sAng=-Math.atan2(rise,run);
        const zm=XZT-run/2,ym=rise/2,trimLen=Math.max(1,slLen-.8),zOff=.4,yOff=zOff*(rise/run);
        [SX1-.04,SX0-.22].forEach(wx=>{
          const dado=new T.Mesh(new T.BoxGeometry(.08,1.0,trimLen),dadoM);
          dado.position.set(wx,ym+yOff+.8,zm-zOff);dado.rotation.x=sAng;N.add(dado);
          const rail=new T.Mesh(new T.BoxGeometry(.12,.09,trimLen+.04),brass);
          rail.position.set(wx,ym+yOff+1.32,zm-zOff);rail.rotation.x=sAng;N.add(rail);
          const base=new T.Mesh(new T.BoxGeometry(.11,.14,trimLen+.04),brass);
          base.position.set(wx,ym+yOff+.28,zm-zOff);base.rotation.x=sAng;N.add(base);
        });}
       // Vertical brushed-brass pilasters along outer wall & gentle warm sconces (clear of street exit door & EXIT signs)
       for(let pz=XZE+2.2;pz<Z-1.2;pz+=4.2){
         if(Math.abs(pz-XSD)>=2.1&&Math.abs(pz-XDZ)>=1.6)box(.08,CH-.2,.18,brass,SX1-.05,CH/2,pz);
         if(Math.abs(pz-XSD)>2.4&&Math.abs(pz-XDZ)>2.4&&Math.round((pz-XZE)/4.2)%2===0){
           const sy=pz<XZB?2.85:pz>XZT?XDY+2.85:Math.max(1.8,XDY-rh*Math.max(0,(XZT-pz)/TD)+2.85);
           dcSconce(SX1-.08,sy,pz,-Math.PI/2);
         }
       }
       // Top landing accent trim + back south wall focal frame
       for(let pz=XZT+1.2;pz<Z-1;pz+=2.8){box(.08,CH-XDY-.2,.16,brass,SX0-.22,XDY+(CH-XDY)/2,pz)}
       // North far end wall (z = XZE) wainscoting & focal poster
       box(W,1.2,.08,dadoM,cx,.6,XZE+.04);box(W,.14,.11,brass,cx,.07,XZE+.05);box(W,.08,.11,brass,cx,1.22,XZE+.05);
       box(W,.16,.14,brass,cx,CH-.12,XZE+.06);
       dcArt('THANK YOU','STREET EXIT \u2192',1.95,2.35,cx,3.05,XZE+.08,0);
       // Coffered ceiling brass transverse ribs (soft warm finish)
       for(let pz=XZE+2;pz<Z-1;pz+=4.2){box(W-.2,.16,.2,brass,cx,CH-.08,pz)}
       label('STAIRS \u2193',2.8,.52,sign,cx,XDY+4.6,Z-.08,Math.PI,N);}
    }
    tgt=old;
  }

  // the door wall as seen from inside: the open door and the lit lobby beyond it
  function backWall(){
    const old=tgt;tgt=N;
    const DZ=Z0,LH=6.6,m=M.ceil,trim=lam(0xc9a24a),leaf=lam(0x4a1a1e);
    box(HW-2.4,LH,.6,m,-(HW+2.4)/2,LH/2,DZ-.2);box(HW-2.4,LH,.6,m,(HW+2.4)/2,LH/2,DZ-.2);box(4.8,LH-4.6,.6,m,0,4.6+(LH-4.6)/2,DZ-.2);
    plane(HW*2,HH+HY-LH,M.ceil,0,LH+(HH+HY-LH)/2,DZ-.5);
    box(.4,4.8,.6,trim,-2.6,2.4,DZ-.15);box(.4,4.8,.6,trim,2.6,2.4,DZ-.15);box(5.6,.4,.6,trim,0,4.8,DZ-.15);
    [-1,1].forEach(s=>{const g=new T.Group();g.position.set(s*2.4,0,DZ-.05);box(2.4,4.5,.2,leaf,-s*1.2,2.25,0,g);box(.1,.7,.1,trim,-s*2.1,2.2,.18,g);box(.12,3.8,.05,trim,-s*1.2,2.2,.12,g);N.add(g)});
    projection(DZ-.55);
    // projRoom() disabled here: the old straight stairwell ran into the left side of the Balcony (z=-33.6..-51.6).
    // The real Projector Room & switchback stairs live outside the hall in lib/lobby.js (behind z=-34).
    steps();
    side();
    exits();
    // the lobby: same floor, wallpaper and ceiling lights as in the walk-through
    const LZ0=-14.5,cz=(DZ+LZ0)/2,ll=LZ0-DZ;
    const checker=canvasTex(256,256,g=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#e8dcc2':'#2a1d22';g.fillRect(x*64,y*64,64,64)}});
    checker.wrapS=checker.wrapT=T.RepeatWrapping;checker.repeat.set(7,8);
    const paper=canvasTex(256,256,g=>{g.fillStyle='#4a1420';g.fillRect(0,0,256,256);g.strokeStyle='#7a2434';g.lineWidth=3;for(let i=0;i<=256;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.stroke()}g.fillStyle='#b8902f';for(let y=16;y<256;y+=32)for(let x=16;x<256;x+=32){g.beginPath();g.arc(x,y,2.5,0,7);g.fill()}});
    paper.wrapS=paper.wrapT=T.RepeatWrapping;
    const mat=(map,c)=>{const q=bas(c,{map,side:T.DoubleSide});lobbyLit.push([q,c]);return q};
    const lf=plane(24,ll,mat(checker,0xffffff),0,.03,cz);lf.rotation.x=-Math.PI/2;
    const lc=plane(24,ll,lobbyLit[lobbyLit.push([bas(0x1b1018),0x1b1018])-1][0],0,LH,cz);lc.rotation.x=Math.PI/2;
    const pw=mat(paper.clone(),0xffffff);pw.map.needsUpdate=true;pw.map.repeat.set(ll/4,LH/4);
    plane(ll,LH,pw,-HW+.1,LH/2,cz,Math.PI/2);plane(ll,LH,pw,HW-.1,LH/2,cz,-Math.PI/2);
    const ew=mat(paper.clone(),0xffffff);ew.map.needsUpdate=true;ew.map.repeat.set(6,LH/4);
    plane(24,LH,ew,0,LH/2,LZ0,Math.PI);
    const lb=bas(0xfff0cc);lobbyLit.push([lb,0xfff0cc]);
    [[-6,-19],[6,-19],[-6,-28],[6,-28],[0,-23.5]].forEach(([x,z])=>{box(1.4,.12,1.4,lb,x,LH-.08,z);glow(0xffe0a0,6,x,LH-.7,z,lobbyGlows)});
    tgt=old;
  }

  // Dedicated 3D Projection Room behind the Balcony back wall, aligned to the existing projection window
  const PR_FLOOR=HY+BY+TH*5+2.2,PR_Z0=-27.8,PR_Z1=-34.0,PR_X=6.2,PR_H=4.0;
  function projRoom(){
    const old=tgt;tgt=N;
    const brass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.78,roughness:0.24});
    const wallm=lam(0x26121b,{side:T.DoubleSide});
    const floorMat=lam(0x16141a);
    const ceilMat=lam(0x110e15,{side:T.DoubleSide});
    const metal=new T.MeshStandardMaterial({color:0x2b2e36,metalness:0.65,roughness:0.35});
    const rackMat=lam(0x171a20);
    const ledGreen=bas(0x38e07a),ledAmber=bas(0xffc95a),lensGlow=bas(0xdcebff);
    const cz=(PR_Z0+PR_Z1)/2,depth=PR_Z0-PR_Z1;
    // Booth floor, ceiling & soundproof walls sitting cleanly ABOVE the lobby ceiling
    box(PR_X*2,.25,depth,floorMat,0,PR_FLOOR-.125,cz);
    box(PR_X*2,.2,depth,ceilMat,0,PR_FLOOR+PR_H,cz);
    box(.25,PR_H,depth,wallm,-PR_X,PR_FLOOR+PR_H/2,cz);
    box(.25,PR_H,depth,wallm,PR_X,PR_FLOOR+PR_H/2,cz);
    box(PR_X*2,PR_H,.25,wallm,0,PR_FLOOR+PR_H/2,PR_Z0);
    // Warm brushed-brass frame around the projection windows on the balcony wall
    box(7.4,.14,.2,brass,0,PR_FLOOR+2.45,PR_Z1+.08);
    box(7.4,.14,.2,brass,0,PR_FLOOR+.75,PR_Z1+.08);
    // Heavy pedestal + Digital 4K Cinema Projector aimed straight through the center window
    box(.95,1.25,.95,metal,0,PR_FLOOR+.625,-32.5);
    box(1.15,.1,1.15,brass,0,PR_FLOOR+1.26,-32.5);
    box(1.35,.72,1.65,metal,0,PR_FLOOR+1.66,-32.5);
    // Side vents & glowing status LEDs
    box(.08,.35,.9,rackMat,.7,PR_FLOOR+1.66,-32.5);
    box(.08,.08,.08,ledGreen,.72,PR_FLOOR+1.92,-31.95);
    box(.08,.08,.08,ledAmber,.72,PR_FLOOR+1.92,-32.15);
    // Glowing projection lens barrel aimed directly at z = -34.55 window
    const barrel=new T.Mesh(new T.CylinderGeometry(.22,.26,.55,18),metal);
    barrel.rotation.x=Math.PI/2;barrel.position.set(0,PR_FLOOR+1.65,-33.5);N.add(barrel);
    const lens=new T.Mesh(new T.CircleGeometry(.19,18),lensGlow);
    lens.position.set(0,PR_FLOOR+1.65,-33.79);lens.rotation.y=Math.PI;N.add(lens);
    glow(0xbfd8ff,2.4,0,PR_FLOOR+1.65,-33.7,lobbyGlows).material.opacity=.42;
    // Cinema audio/server rack on the left side of the booth
    box(1.3,2.5,.9,rackMat,-3.9,PR_FLOOR+1.25,-30.8);
    box(1.38,.08,.96,brass,-3.9,PR_FLOOR+2.54,-30.8);
    for(let i=0;i<5;i++){
      box(.08,.06,.04,i%2?ledGreen:ledAmber,-3.45,PR_FLOOR+.7+i*.38,-30.33);
    }
    // Technician control desk with glowing dual monitors on the right side
    box(2.6,.12,1.1,lam(0x2a1812),3.8,PR_FLOOR+.92,-30.7);
    box(.16,.92,.9,metal,2.7,PR_FLOOR+.46,-30.7);
    box(.16,.92,.9,metal,4.9,PR_FLOOR+.46,-30.7);
    const monTex=canvasTex(256,160,(g,w,h)=>{
      g.fillStyle='#08131f';g.fillRect(0,0,w,h);
      g.strokeStyle='#38e07a';g.lineWidth=2;g.strokeRect(8,8,w-16,h-16);
      g.fillStyle='#e6b86a';g.font='700 20px monospace';g.fillText('PROJECTOR LIVE',24,42);
      g.fillStyle='#4ff58e';g.font='600 16px monospace';g.fillText('AUDIO: OK · SYNC',24,78);
      for(let i=0;i<10;i++){const bh=16+Math.random()*38;g.fillStyle='#38e07a';g.fillRect(24+i*20,142-bh,12,bh)}
    });
    const monMat=bas(0xffffff,{map:monTex});
    [3.2,4.4].forEach(mx=>{
      box(.96,.62,.08,rackMat,mx,PR_FLOOR+1.38,-30.45);
      plane(.86,.52,monMat,mx,PR_FLOOR+1.38,-30.51,Math.PI,N);
    });
    // Seated projectionist technician man at the control desk watching the monitors
    {const chairMat=lam(0x1e2028),shirt=lam(0x28476e),pant=lam(0x15171e),skin=lam(0xc98f64),hair=lam(0x1a120e);
     const tx=3.8,tz=-29.52;
     // Swivel chair base, stem, seat & backrest
     box(.56,.08,.56,metal,tx,PR_FLOOR+.04,tz);
     box(.08,.48,.08,metal,tx,PR_FLOOR+.28,tz);
     box(.62,.1,.58,chairMat,tx,PR_FLOOR+.54,tz);
     box(.62,.76,.1,chairMat,tx,PR_FLOOR+.92,tz+.26);
     // Seated man facing -Z toward the dual glowing monitors
     const pg=new T.Group();pg.position.set(tx,PR_FLOOR+.58,tz);N.add(pg);
     box(.2,.16,.52,pant,-.14,.08,-.22,pg);box(.2,.16,.52,pant,.14,.08,-.22,pg);   // thighs
     box(.18,.48,.18,pant,-.14,-.18,-.44,pg);box(.18,.48,.18,pant,.14,-.18,-.44,pg); // lower legs
     box(.52,.62,.3,shirt,0,.42,0,pg);                                            // torso
     box(.14,.46,.14,shirt,-.32,.36,-.18,pg).rotation.x=.72;                      // left arm on desk
     box(.14,.46,.14,shirt,.32,.36,-.18,pg).rotation.x=.72;                       // right arm on desk
     const ph=new T.Mesh(new T.SphereGeometry(.16,14,12),skin);ph.position.set(0,.88,0);pg.add(ph);
     box(.34,.12,.34,hair,0,.99,.02,pg);                                          // hair
     box(.06,.1,.08,metal,-.16,.88,0,pg);box(.06,.1,.08,metal,.16,.88,0,pg);      // headset earcups
    }
    // Overhead booth sign & warm ceiling light
    label('PROJECTOR ROOM',3.2,.56,{bg:'#14091a',fg:'#ffe6a8',border:'#e0b45a',px:768,size:52},0,PR_FLOOR+3.25,PR_Z0-.16,Math.PI,N);
    glow(0xffd48a,6.0,0,PR_FLOOR+3.3,cz,lobbyGlows).material.opacity=.48;
    // Door 2: Swinging brushed-brass & mahogany Projector Booth entry door at top landing (PR_Z0)
    const boothDoorG=new T.Group();
    boothDoorG.position.set(-1.3,PR_FLOOR,PR_Z0+.12);
    box(2.4,3.4,.14,lam(0x3a1018),1.2,1.7,0,boothDoorG);
    box(2.26,.34,.18,brass,1.2,.2,0,boothDoorG);
    box(.08,.85,.18,brass,2.05,1.65,0,boothDoorG);
    N.add(boothDoorG);
    box(.28,3.6,.28,brass,-1.44,PR_FLOOR+1.8,PR_Z0+.12);
    box(.28,3.6,.28,brass,1.44,PR_FLOOR+1.8,PR_Z0+.12);
    box(3.16,.28,.32,brass,0,PR_FLOOR+3.65,PR_Z0+.12);
    // Dedicated Balcony-style luxury enclosed stairway on the left exterior (64 real gentle steps!)
    const stX0=-18.4,stX1=-12.2,stZ0=-33.6,stZ1=-51.6,stN=64;
    const stairTex=canvasTex(512,512,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,w,0);
      gr.addColorStop(0,'#420912');gr.addColorStop(.1,'#7c1124');gr.addColorStop(.5,'#8d152a');gr.addColorStop(.9,'#7c1124');gr.addColorStop(1,'#420912');
      g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=6){g.fillStyle=y%12?'rgba(0,0,0,.08)':'rgba(255,200,190,.03)';g.fillRect(0,y,w,3)}
      g.fillStyle='rgba(230,184,106,.58)';g.fillRect(14,0,8,h);g.fillRect(w-22,0,8,h);
    });
    const stCarpet=lam(0xffffff,{map:stairTex});
    const stWood=lam(0x2a1a14);
    const stStrip=bas(0xffdc92);
    const stBrass=new T.MeshStandardMaterial({color:0xdcb052,metalness:0.74,roughness:0.26});
    fade.push([stCarpet,0xffffff],[stWood,0x2a1a14]);lobbyLit.push([stStrip,0xffdc92]);
    const stW=stX1-stX0,stLen=stZ0-stZ1,stTd=stLen/stN,stRh=PR_FLOOR/stN,stCx=(stX0+stX1)/2;
    // 1) Flat ground-floor entry corridor right behind Lobby Door 1
    box(stW,.12,4.4,stCarpet,stCx,.06,-31.4);
    glow(0xffd48a,4.2,stCx,3.2,-31.4,lobbyGlows).material.opacity=.46;
    // 2) 64 gentle crimson velvet steps with walnut skirt walls, brushed-brass caps, nosing & LED risers
    for(let i=0;i<stN;i++){
      const h=stRh*(i+1),sz=stZ0-stTd*i,zc=sz-stTd/2;
      box(stW-.4,h,stTd+.02,stCarpet,stCx,h/2,zc);
      box(stW-.4,.045,.075,stBrass,stCx,h+.015,sz-.038);
      box(stW-.7,.038,.032,stStrip,stCx,h-.085,sz+.016);
      [stX0+.12,stX1-.12].forEach(x=>{
        box(.24,h+.44,stTd,stWood,x,(h+.44)/2,zc);
        box(.26,.06,stTd,stBrass,x,h+.47,zc);
      });
    }
    // Continuous sloped brushed-brass handrails & vertical stanchion posts on both sides (matching Balcony stairs)
    {const sLen=Math.hypot(stLen,PR_FLOOR),ang=Math.atan2(PR_FLOOR,stLen);
     const zMid=(stZ0+stZ1)/2,yMid=PR_FLOOR/2+1.08;
     [stX0+.12,stX1-.12].forEach(rx=>{
       const rail=new T.Mesh(new T.BoxGeometry(.075,.075,sLen+.25),stBrass);
       rail.position.set(rx,yMid,zMid);rail.rotation.x=ang;N.add(rail);
       for(let i=0;i<=stN;i+=6){
         const ph=stRh*i,pz=stZ0-stTd*i;
         box(.065,.78,.065,stBrass,rx,ph+.7,pz);
       }
     });}
    // Warm stairwell lights along both walls of the climb (matching Balcony stairs!)
    for(let i=8;i<stN;i+=12){
      const sy=stRh*i+2.6,sz=stZ0-stTd*i;
      glow(0xffd48a,3.4,stX0+.25,sy,sz,lobbyGlows).material.opacity=.46;
      glow(0xffd48a,3.4,stX1-.25,sy,sz,lobbyGlows).material.opacity=.42;
    }
    // 3) Flat top landing + upper sky-bridge straight across to Booth Door 2 (z = -27.8) with brass side rails
    box(stW,.24,4.2,stCarpet,stCx,PR_FLOOR-.12,stZ1-2.0);
    box(3.8,.24,27.6,stCarpet,-14.1,PR_FLOOR-.12,-39.6);
    box(18.0,.24,3.4,stCarpet,-7.0,PR_FLOOR-.12,-26.1);
    box(18.0,.08,.08,stBrass,-7.0,PR_FLOOR+1.05,-24.48);
    for(let bx=-15.5;bx<=1.5;bx+=3.4){box(.07,1.05,.07,stBrass,bx,PR_FLOOR+.52,-24.48)}
    glow(0xffd48a,4.5,-14.1,PR_FLOOR+2.8,-39.6,lobbyGlows).material.opacity=.42;
    glow(0xffd48a,4.5,-7.0,PR_FLOOR+2.8,-26.1,lobbyGlows).material.opacity=.46;
    // Enclosed stairwell walls (both sides!) & ceiling
    box(.3,PR_FLOOR+PR_H,stLen+9,wallm,stX0,(PR_FLOOR+PR_H)/2,(stZ0+stZ1)/2-0.5);
    box(.3,PR_FLOOR+PR_H,stLen+9,wallm,stX1,(PR_FLOOR+PR_H)/2,(stZ0+stZ1)/2-0.5);
    box(stW,.3,stLen+9,ceilMat,stCx,PR_FLOOR+PR_H,(stZ0+stZ1)/2-0.5);
    box(stW,PR_FLOOR+PR_H,.3,wallm,stCx,(PR_FLOOR+PR_H)/2,-29.2);
    box(stW,PR_FLOOR+PR_H,.3,wallm,stCx,(PR_FLOOR+PR_H)/2,stZ1-4.1);
    // Expose boothDoorG so lobby.js smoothly swings Door 2 open!
    BD.boothDoor=boothDoorG;
    tgt=old;
  }

  const sh=view?0:OZ,mv=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v+sh]));   // seat rows in world z
  // your own seated figure, shown when you look round from your seat
  const makeSelf=(girl,balcony)=>{const keep=sIdx;sIdx=girl?9:8;const p=sitter(null,0,0,0);sIdx=keep;R.add(p);
    p.children.forEach(c=>c.userData.isHead=c.position.y>=1.5);return balcony?reclinerLegs(p):p};
  return{makeSelf,reclinerLegs,allSeats:SEATS,dimHide,dimWatch,CLASSROWS:{dress:'ABCDEFGHQRST',balcony:'JKLMNP'},BD,HY,BY,OZ:sh,chair,PR:{floor:PR_FLOOR,z0:PR_Z0,z1:PR_Z1,x:PR_X,stX0:-18.4,stX1:-12.2,stZ0:-33.6,stZ1:-51.6,stN:64},BAL:{n:NB,rh:RH,td:TD,front:BF,mid:BMID,back:BB,th:TH,pitch:BP},BALZ:BALZ.map(z=>z+sh),STAIR:{n:NS,rh:RHS,td:STD,z0:STZ,zE:ZE,w:SWD},M,HW,HH,Z0,Z1,RZ:mv(RZ),CX,TAKEN,ALLZ:mv(ALLZ),PLATZ:mv(PLATZ),tierAt:zw=>tierH(zw-sh),BLOCKS,SEATS:SEATS.map(c=>Object.assign({},c,{z:c.z+sh,y:c.y===undefined?HY:c.y})),marks,chairs,crowd,overhead,ceilLights,lit,seatLit,seatTags,lobbyLit,fade,glows,lobbyGlows,projection,projRoom,backWall,steps,side,exits,EX,EXIT_ST:{hw:HW,x0:SX0,x1:SX1,z0:SZ0,zE:SZE,zB:SZB,n:SN,rh:SRH,td:TD,top:STAIRTOP,balZ:BDZ,dcZ:XDZ,dcY:XDY,dcTop:XZT,dcFoot:XZB,dcEnd:XZE,dcN:NS,dcRh:XDY/NS,dcOutZ:XSD,balOutX:XFX,doorW:BDW},SIDE_ST:{x0:SX0,cx0:12.4,x1:SX1,z0:SZ0,zE:SZE,zB:SZB,n:SN,rh:SRH,td:TD,top:STAIRTOP,doorZ:BDZ,doorW:BDW,lobbyDoorZ:LDZ,lobbyDoorW:LDW,lobbyDoorH:LDH,zN:-24}};
};
})();

/* Surface realism (looks only): carpet pile, fine grain, fabric wall ribs. Delete the window.realize calls to undo. */
window.realize=function(T,root){
  const patch=sh=>{
    sh.vertexShader='varying vec3 vRW;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 rw=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        rw=instanceMatrix*rw;
      #endif
      vRW=(modelMatrix*rw).xyz;`);
    sh.fragmentShader=`varying vec3 vRW;
      float rh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
      float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
        return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 rN=abs(normalize(cross(dFdx(vRW),dFdy(vRW))));
      float near=1.0-smoothstep(0.02,0.09,length(fwidth(vRW)));
      float grain=(rn(vRW*38.0)-0.5)*near;
      float patchy=rn(vRW*1.7)-0.5;
      float flat_=step(0.7,rN.y);
      float along=rN.x>rN.z?vRW.z:vRW.x;
      float rib=(1.0-flat_)*(smoothstep(0.0,0.5,abs(fract(along*2.2)-0.5))-0.5)*(1.0-smoothstep(0.05,0.2,fwidth(along)));
      diffuseColor.rgb*=1.0+grain*mix(0.22,0.5,flat_)+patchy*0.18+rib*0.14;`);
  };
  root.traverse(o=>{[].concat(o.material||[]).forEach(m=>{
    if(!(m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.map||m.userData.real||Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))return;
    m.userData.real=true;m.onBeforeCompile=patch;m.needsUpdate=true;
  })});
};

// Lights: Full. Walls, carpet and ceiling get their own light, so every part of the hall can be seen.
window.hallFull=function(H,on,seatView){
  const M=H.M,glow=[[M.wall,0xffffff,.1],[M.floor,0xffffff,.3],[M.ceil,0x8a6f66,.1]];
  const seats=[[M.velvet,0x2a0610],[M.velvetDk,0x190309],[M.leather,0x2c040a],[M.leatherDk,0x1b0206],[M.arm,0x0e0f13]];
  if(on!==!!H.isFull){
    seats.forEach(([m,c])=>m.emissive.setHex(on?c:0));
    H.isFull=on;
    glow.forEach(([m])=>{m.emissiveMap=on?m.map:null;m.needsUpdate=true;if(!on){m.emissive.setHex(0);m.emissiveIntensity=1}});
    M.wallAll.forEach(m=>{if(on)m.userData.was=m.color.getHex();else m.color.setHex(m.userData.was)});
  }
  if(!on)return;
  glow.forEach(([m,c,k])=>{m.emissive.setHex(c);m.emissiveIntensity=k*(seatView?2.6:1)});
  [M.velvet,M.velvetDk,M.leather,M.leatherDk].forEach(m=>m.color.multiplyScalar(2.4));   // the chairs are set afresh every picture
  M.wallAll.forEach(m=>m.color.setScalar(1.2));
  M.ceil.color.setHex(0x54443e);M.beam.color.setHex(0x8a6c58);M.tile.color.setHex(0x756058);
  H.ceilLights.visible=true;
};
