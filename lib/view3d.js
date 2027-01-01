/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* 3D hall: the viewer sits level with the middle of the screen, so top and bottom curve alike */
(function(){
if(!window.THREE||window.CINEMA_LITE)return;   // phones: seated films use the lighter Simple view
const T=THREE,cv3=document.getElementById('three');
// what you see from a seat is what a person sitting there would see: one fixed lens, about 100 degrees across, never fitted to the screen
window.seatFov=asp=>Math.max(58,Math.min(92,2*Math.atan(Math.tan(50*Math.PI/180)/asp)*180/Math.PI));
let ren;
try{ren=new T.WebGLRenderer({canvas:cv3,antialias:true,powerPreference:'high-performance'})}catch(e){return}
ren.setPixelRatio(Math.min(devicePixelRatio||1,2));
if('ACESFilmicToneMapping' in T){ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.14}
const MAX_ANISO=(ren.capabilities&&ren.capabilities.getMaxAnisotropy)?Math.min(8,ren.capabilities.getMaxAnisotropy()):4;
const scene=new T.Scene();scene.background=new T.Color(0x000000);scene.fog=new T.Fog(0x000000,40,120);
const cam=new T.PerspectiveCamera(50,1,.25,200);cam.rotation.order='YXZ';
// the room is the same one the man walks into (lib/hall.js): row C is at z=0, the eye is 1.55 above the floor, the screen's lower edge 2.2 above it
const TALLER=1.07; // the screen is this much taller, all of it added at the top
const D=17.8,W=31,SC=1.4,EYE=1.55,BOT=2.2-EYE,ZR=59,TALLK=1.22,FULL=2; // FULL: width of the screen divided by its height

const canvasTex=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=MAX_ANISO;return t};
const halo=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const glowSprite=(color,size,x,y,z,parent)=>{const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.scale.set(size,size,1);s.position.set(x,y,z);(parent||scene).add(s);return s};
const box=(w,h,d,mat,x,y,z,parent)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);(parent||scene).add(m);return m};

// lights: dim house lights plus light thrown by the screen
const hemi=new T.HemisphereLight(0xffe2c0,0x0c1428,1.05);scene.add(hemi);
const screenLight=new T.DirectionalLight(0xffffff,1);screenLight.position.set(0,6,-D);screenLight.target.position.set(0,-1,0);scene.add(screenLight,screenLight.target);

// the hall comes from lib/hall.js: the very same room the man walks into
const hallG=new T.Group();hallG.position.set(0,-EYE-(window.HALL_RISE||0),ZR);scene.add(hallG);
const H=buildHall(T,hallG,{view:true});H.backWall();if(window.realize)window.realize(T,hallG);
const frontWall=new T.MeshBasicMaterial({color:0x000000,fog:false});
box((window.HALL_HW||12)*2+2,30,.4,frontWall,0,9,-D-3.5);
const room=new T.AmbientLight(0xffe6cc,0);scene.add(room); // even light everywhere when the lights are on
const lamps=[];
const wallMat=H.M.wall,dark=H.M.ceil,velvet=H.M.velvet,velvetDk=H.M.velvetDk,beam=H.M.beam,tile=H.M.tile,pane=H.M.pane,black=H.M.black;

// the screens you can choose from
const icon=d=>`<svg viewBox="0 0 48 30" aria-hidden="true">${d}</svg>`;
const SCREENS=[
  {id:'classic',name:'Classic curve',curve:.75,icon:'<path d="M3 5Q24 10 45 5V25Q24 20 3 25Z"/>'},
  {id:'round',name:'Rounded',curve:.75,radius:.85,icon:'<path d="M7 6Q24 10 41 6Q45 5 45 9V21Q45 25 41 24Q24 20 7 24Q3 25 3 21V9Q3 5 7 6Z"/>'},
  {id:'flat',name:'Flat',curve:0,icon:'<path d="M4 6H44V24H4Z"/>'},
  {id:'retro',name:'Old talkies',curve:.2,ar:4/3,radius:1.5,icon:'<path d="M14 3H34Q40 3 40 9V21Q40 27 34 27H14Q8 27 8 21V9Q8 3 14 3Z"/>'},
  {id:'imax',name:'IMAX',curve:.55,icon:'<path d="M6 1Q24 5 42 1V29Q24 25 6 29Z"/>'}
];
let scr=SCREENS[0];
try{scr=SCREENS.find(x=>x.id===localStorage.getItem('cinema.screen'))||scr}catch(e){}

// Rounded screen: the Corner slider sets how round the corners are (remembered for next time)
const cornerBar=document.getElementById('corner');
try{const r=localStorage.getItem('cinema.corner');if(r!==null)cornerBar.value=r}catch(e){}
const showCorner=()=>{document.getElementById('cornerval').textContent=Math.round(cornerBar.value/cornerBar.max*100)+'%'};showCorner();
cornerBar.oninput=()=>{showCorner();try{localStorage.setItem('cinema.corner',cornerBar.value)}catch(e){}};
const cornerOf=()=>scr.id==='round'?+cornerBar.value:scr.radius||0;

// curved screen, with a black border behind it
const sheet=()=>new T.PlaneGeometry(1,1,160,24);
const geo=sheet(),base=geo.attributes.position.array.slice();
const shade=[];
for(let k=0;k<base.length;k+=3){const c=1-.2*Math.pow(Math.abs(base[k])*2,3);shade.push(c,c,c)}
geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));
// cut-out that gives a screen its corners and panels (2048x1024, crisp linear filtering, no mipmap edge bleed)
const cutout=()=>{
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const tex=new T.CanvasTexture(c);tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=MAX_ANISO;
  return{c,tex};
};
const front=cutout();
function cut({c,tex},w,h,radius,panels){
  const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,2048,1024);g.fillStyle='#fff';
  const rx=Math.min(1024,radius/w*2048),ry=Math.min(512,radius/h*1024),q=Math.PI/2;
  if(radius){g.beginPath();[[2048-rx,ry,-q],[2048-rx,1024-ry,0],[rx,1024-ry,q],[rx,ry,2*q]].forEach(([x,y,a])=>g.ellipse(x,y,rx,ry,0,a,a+q));g.closePath();g.fill()}
  else g.fillRect(0,0,2048,1024);
  if(panels){g.fillStyle='#000';const gap=.2/w*2048;[.25,.75].forEach(u=>g.fillRect(u*2048-gap/2,0,gap,1024))}
  tex.needsUpdate=true;
}
const screenMat=new T.MeshBasicMaterial({toneMapped:false,fog:false,vertexColors:true,alphaMap:null,transparent:false});
const stageMat=H.M.stage;
const lipMat=new T.MeshBasicMaterial({color:0x070d1c,fog:false});
const lip=box(1,.4,.6,lipMat,0,BOT-.2,-D+1.2);
const screen=new T.Mesh(geo,screenMat);screen.frustumCulled=false;screen.renderOrder=2;screen.layers.enable(1);scene.add(screen);
// the soft dull light round the screen in Dim
const glowCan=document.createElement('canvas');glowCan.width=512;glowCan.height=256;
const glowTex=new T.CanvasTexture(glowCan);
const glowMat=new T.MeshBasicMaterial({color:0x4b4657,alphaMap:glowTex,transparent:true,depthWrite:false,fog:false});
const glowGeo=sheet(),glow=new T.Mesh(glowGeo,glowMat);glow.frustumCulled=false;glow.renderOrder=1;scene.add(glow);
const MARGIN=2.4;
function paintGlow(w,h,r){
  const g=glowCan.getContext('2d'),sx=512/(w+2*MARGIN),sy=256/(h+2*MARGIN),blur=MARGIN*sy*.85,grow=.35;
  g.shadowBlur=0;g.fillStyle='#000';g.fillRect(0,0,512,256);
  // draw the box off the canvas and keep only its blurred shadow, which works in every browser
  g.shadowColor='#fff';g.shadowBlur=blur;g.shadowOffsetX=1000;g.fillStyle='#fff';
  const x=(MARGIN-grow)*sx-1000,y=(MARGIN-grow)*sy,bw=(w+2*grow)*sx,bh=(h+2*grow)*sy;
  if(r){
    const rx=Math.min(bw/2,(r+grow)*sx),ry=Math.min(bh/2,(r+grow)*sy),q=Math.PI/2;
    g.beginPath();[[x+bw-rx,y+ry,-q],[x+bw-rx,y+bh-ry,0],[x+rx,y+bh-ry,q],[x+rx,y+ry,2*q]].forEach(([cx,cy,a])=>g.ellipse(cx,cy,rx,ry,0,a,a+q));g.closePath();g.fill();
  }else g.fillRect(x,y,bw,bh);
  glowTex.needsUpdate=true;
}
const warm=new T.Color(0x3a272c),glowTint=new T.Color();
let shape='',edge={x:8,y:3.6,z:11,half:.5,R:16,cy:5};
function bend(as,curve){
  // the screen leaves the same gap at the sides as above and below it (at full Height)
  const half=.01+curve*.5,h=(window.HALL_HH||19)-1,edgeX=(window.HALL_HW||19)-(.5+h*.05),cy=.5-EYE+h/2-.8,   /* set low, so chairs ahead hide the bottom edge from the back rows */
   R=edgeX/Math.sin(half),w=2*half*R;
  const wv=Math.min(1,$('wide').value),tv0=Math.min(1.12,$('tall').value)/1.12*.9,tv=tv0*TALLER*(scr.boost||1),mid=cy+h*(tv-tv0)/2;   // 1 = full size; mid: centre of the raised screen
  const key=[scr.id,curve,wv,tv,cornerOf()].join();
  if(key===shape)return;shape=key;
  const p=geo.attributes.position.array;
  for(let k=0;k<p.length;k+=3){const a=base[k]*2*half*wv,y=base[k+1]*h*tv;p[k]=R*Math.sin(a);p[k+1]=y+mid;p[k+2]=-(D-R*(1-Math.cos(a)))}
  geo.attributes.position.needsUpdate=true;
  const radius=cornerOf(),useCut=!!(radius||scr.panels);
  if(useCut){cut(front,w*wv,h*tv,radius,scr.panels);if(screenMat.alphaMap!==front.tex){screenMat.alphaMap=front.tex;screenMat.transparent=true;screenMat.needsUpdate=true}}
  else if(screenMat.alphaMap!==null){screenMat.alphaMap=null;screenMat.transparent=false;screenMat.needsUpdate=true}
  const gp=glowGeo.attributes.position.array,out=R+.09;
  for(let k=0;k<gp.length;k+=3){const a=base[k]*2*(half*wv+MARGIN/R),y=base[k+1]*(h*tv+2*MARGIN);gp[k]=out*Math.sin(a);gp[k+1]=y+mid;gp[k+2]=-(D-R+out*Math.cos(a))}
  glowGeo.attributes.position.needsUpdate=true;paintGlow(w*wv,h*tv,scr.id==='round'?radius:0);
  lip.visible=false;
  edge={x:R*Math.sin(half),y:h/2,z:D-R*(1-Math.cos(half)),half,R,cy:mid,tall:h*tv,end:half*wv};
}

// seen from a high seat the bottom edge bends much more than the top: dip the top edge so it curves to match
let topKey='';
function curveTop(){
  const {R,cy,tall,end}=edge,eye=cam.position.y,cz=cam.position.z;
  const k=[shape,eye.toFixed(2),cz.toFixed(2)].join();
  if(k===topKey)return;topKey=k;
  const extra=Math.max(0,(eye-(cy-tall/2))-(cy+tall/2-eye)),near=cz+D-R*(1-Math.cos(end));
  const dip=z=>extra*Math.max(0,(cz-z)/near-1);
  const p=geo.attributes.position.array,gp=glowGeo.attributes.position.array;
  for(let i=0;i<base.length;i+=3){
    const up=base[i+1]+.5;
    p[i+1]=base[i+1]*tall+cy-dip(p[i+2])*up;
    gp[i+1]=base[i+1]*(tall+2*MARGIN)+cy-dip(p[i+2])*up;
  }
  geo.attributes.position.needsUpdate=glowGeo.attributes.position.needsUpdate=true;
}

// picture on the screen: the film, or a title card
const cardTex=new T.CanvasTexture(poster);cardTex.colorSpace=T.SRGBColorSpace;
let filmTex=null,filmSrc=null,filmFrame=-1;
// title cards sit on a canvas of the chosen screen's shape, so the words are not stretched
const fitted=document.createElement('canvas');let fittedTex=null;
function titleCard(){

  const hgt=Math.round(1280/FULL*(scr.boost||1));
  if(posterDirty||fitted.height!==hgt||!fittedTex){
    fitted.width=1280;fitted.height=hgt;const g=fitted.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1280,hgt);
    const gap=Math.max(0,(hgt-544)/2);g.drawImage(poster,0,(hgt-544)/2);
    // carry the card's edge colours up and down, so there is no visible join
    if(gap){g.drawImage(poster,0,0,1280,1,0,0,1280,gap+1);g.drawImage(poster,0,543,1280,1,0,hgt-gap-1,1280,gap+1)}
    if(fittedTex)fittedTex.dispose();fittedTex=new T.CanvasTexture(fitted);fittedTex.colorSpace=T.SRGBColorSpace;
    ambient(poster);posterDirty=false;
  }
  return fittedTex;
}
// some graphics drivers show a blank screen when a video goes straight to the 3D card, so each frame is copied to a canvas first
// Full native video resolution up to GPU max texture size (4K ready) with low-latency blit
const MAX_VIDEO_TEX=(ren.capabilities&&ren.capabilities.maxTextureSize)||2048;
const MAX_V_ANISO=(ren.capabilities&&ren.capabilities.getMaxAnisotropy)?Math.min(8,ren.capabilities.getMaxAnisotropy()):4;
const copy=document.createElement('canvas'),cg=copy.getContext('2d',{alpha:false,desynchronized:true});
let fresh=true;
if(v.requestVideoFrameCallback){const next=()=>{fresh=true;v.requestVideoFrameCallback(next)};v.requestVideoFrameCallback(next)}
['seeked','loadeddata'].forEach(n=>v.addEventListener(n,()=>fresh=true));
function copyFrame(){
  const maxDim=Math.max(v.videoWidth,v.videoHeight);
  const k=maxDim>MAX_VIDEO_TEX?MAX_VIDEO_TEX/maxDim:1;
  const w=Math.max(2,Math.round(v.videoWidth*k)),h=Math.max(2,Math.round(v.videoHeight*k));
  if(copy.width!==w||copy.height!==h){copy.width=w;copy.height=h;if(filmTex)filmTex.dispose();filmTex=null}
  cg.imageSmoothingEnabled=true;cg.imageSmoothingQuality='medium';
  cg.drawImage(v,0,0,w,h);
  if(filmTex)filmTex.needsUpdate=true;
}
v.addEventListener('loadstart',()=>{if(window.view3d)window.view3d.use3D()});   // a new film always starts in 3D
v.addEventListener('emptied',()=>{if(filmTex){filmTex.dispose();filmTex=null}});

// looking around: drag to turn your head, the mouse gives a little depth
let yaw=0,pitch=0,mx=0,my=0,drag=null,moved=0,tour=false,last=0,peek=false; // peek: 360° opened from the simple view
const wrapTurn=a=>Math.atan2(Math.sin(a),Math.cos(a)); // any turn, kept between -180 and 180 degrees
const turned=()=>tour||Math.abs(yaw)>.35||Math.abs(pitch)>.3;
const turnBtn=document.getElementById('turn');
function faceScreen(){tour=false;yaw=pitch=0;turnEars(0)}
turnBtn.onclick=()=>{
  if(peek){peek=false;on=false;show()}                  // back to the simple view
  else if(!on){peek=true;on=true;show();tour=true}      // the flat view cannot turn, so look round in 3D
  else if(turned())faceScreen();else tour=true;
  wake()};
// Seated Cheers Paper Blast on KeyN in the 3D film view
const c3List=[],c3Geo=new T.PlaneGeometry(.38,.12);
const c3Mats=[0xffd45a,0xff3b5c,0xff8a24,0xffffff,0x38d8ff,0xd95aff,0x4ef080].map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,fog:false}));
const c3Near=new T.PlaneGeometry(.13,.042);   // smaller paper for the burst close to you
let c3Last=0;
// film playing with the lights Dim or Off: black paper; otherwise its own colours
const c3Cols=c3Mats.map(m=>m.color.getHex());
function c3Tint(){const d=document.getElementById('hall').classList.contains('playing')&&lamp!=='on';c3Mats.forEach((m,i)=>m.color.setHex(d?0:c3Cols[i]))}
function blastSeated3D(){
  if(!on)return;
  c3Tint();
  const f=cam.getWorldDirection(new T.Vector3());
  const cx=cam.position.x+f.x*2.4,cy=cam.position.y-.9,cz=cam.position.z+f.z*2.4,rx=-f.z,rz=f.x;   // rx,rz: to your right
  // N: the paper flies up and forward until, from your seat, it looks as high as the top of the screen
  const top=edge.cy+edge.tall/2,fl=Math.hypot(f.x,f.z)||1;
  for(const side of [-1,1]){
    for(let i=0;i<45;i++){
      const way=.2+Math.random()*.4,go=way*D*1.2;   // way: how far towards the screen
      const rise=Math.max(2.5,cam.position.y+(top-cam.position.y)*way*(.8+Math.random()*.3)-cy);
      const m=new T.Mesh(c3Near,c3Mats[i%c3Mats.length]);
      m.position.set(cx+rx*side*.5,cy,cz+rz*side*.5);
      m.rotation.set(Math.random()*6.28,Math.random()*6.28,Math.random()*6.28);
      m.renderOrder=3;m.layers.set(0);scene.add(m);
      const sp=1.8+Math.random()*4.2,a=Math.random()*Math.PI*2;
      c3List.push({
        m,
        vx:Math.cos(a)*sp*.3+rx*side*.45+f.x/fl*go,
        vy:Math.sqrt(13.6*rise),
        vz:Math.sin(a)*sp*.3+rz*side*.45+f.z/fl*go,
        rx:(Math.random()-.5)*11,ry:(Math.random()-.5)*11,rz:(Math.random()-.5)*11,
        life:0,landed:false,rest:0,stay:6+Math.random()*2,seed:Math.random()*6.28
      });
    }
  }
}
// Press C: confetti cannon cheer blast from near & both sides of the screen
function screenBlast3D(){
  if(!on)return;
  c3Tint();
  const sx=Math.max(5,edge.x-1.2);
  const cannons=[
    {x:-sx,y:-EYE+.6,z:-D+2.6,inX:5.2},
    {x:sx,y:-EYE+.6,z:-D+2.6,inX:-5.2},
    {x:-sx*.42,y:-EYE+.5,z:-D+2.3,inX:1.6},
    {x:sx*.42,y:-EYE+.5,z:-D+2.3,inX:-1.6}
  ];
  for(const cn of cannons){
    for(let i=0;i<45;i++){
      const m=new T.Mesh(c3Geo,c3Mats[(i+(cn.x>0?2:0))%c3Mats.length]);
      m.position.set(cn.x+(Math.random()-.5)*.9,cn.y,cn.z+(Math.random()-.5)*.8);
      m.rotation.set(Math.random()*6.28,Math.random()*6.28,Math.random()*6.28);
      m.renderOrder=3;m.layers.set(0);scene.add(m);
      const sp=1.2+Math.random()*3.4,a=Math.random()*Math.PI*2;
      c3List.push({
        m,
        vx:cn.inX*(.6+Math.random()*.7)+Math.cos(a)*sp*.65,
        vy:12.0+Math.random()*6.2,
        vz:2.4+Math.random()*4.8+Math.sin(a)*sp*.45,
        rx:(Math.random()-.5)*11,ry:(Math.random()-.5)*11,rz:(Math.random()-.5)*11,
        life:0,landed:false,rest:0,stay:6+Math.random()*2,seed:Math.random()*6.28
      });
    }
  }
}
addEventListener('keydown',e=>{
  if(e.code==='KeyN'&&on&&(!window.cinemaWalk||!window.cinemaWalk.active())){blastSeated3D();e.preventDefault()}
  else if(e.code==='KeyC'&&on&&(!window.cinemaWalk||!window.cinemaWalk.active())){screenBlast3D();e.preventDefault()}
});

addEventListener('keydown',e=>{if(e.key==='r')turnBtn.onclick()});
cv3.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0;try{cv3.setPointerCapture(e.pointerId)}catch(_){}});
cv3.addEventListener('pointermove',e=>{
  if(drag){
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);drag=[e.clientX,e.clientY];
    tour=false;const z=window.viewZoom||1;yaw=wrapTurn(yaw+dx*.0055/z);pitch=Math.max(-1,Math.min(1.2,pitch+dy*.0045/z));
  }else if(e.pointerType==='mouse'){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}
});
['pointerup','pointercancel'].forEach(n=>cv3.addEventListener(n,()=>drag=null));
cv3.addEventListener('dblclick',()=>faceScreen());
cv3.addEventListener('click',()=>{if(moved<8){if(hall.classList.contains('idle'))wake();else toggle()}});

const ROWS={A:-6.85,B:-3.35,C:.15,D:3.65,E:7.15},COLS=[-2.6,-1.3,0,1.3,2.6]; // the five rows and five seats of the hall
let seat={row:'C',col:2},spot={x:0,z:.15,dy:0},curId='C13',on=true,camZ=.15,camX=0,arrived=0,settle=false,size='',lastAmbient=0,people=true;
const standBtn=document.getElementById('standbtn');standBtn.onclick=()=>{if(window.cinemaWalk)cinemaWalk.resume()};
const tz=()=>spot?spot.z:ROWS[seat.row],tx=()=>spot?spot.x:COLS[seat.col],ty=()=>spot?spot.dy||0:(window.HALL_TIERH?HALL_TIERH(ROWS[seat.row]-59.15):0);   // ty: how far above the dress-circle floor you sit (the balcony)
let camY=0;
const seatBtn=document.getElementById('seat'),viewBtn=document.getElementById('view'),map=document.getElementById('seatmap');

const screenBtn=document.getElementById('screenbtn'),picker=document.getElementById('screens');
const list=document.getElementById('screenlist');
SCREENS.forEach(x=>{
  const b=document.createElement('button');b.dataset.id=x.id;b.innerHTML=icon(x.icon)+'<span>'+x.name+'</span>';
  b.onclick=()=>choose(x,true);list.appendChild(b);
});
function choose(x,setCurve){
  scr=x;try{localStorage.setItem('cinema.screen',x.id)}catch(e){}
  if(setCurve)$('curve').value=x.curve;
  screenBtn.textContent='Screen: '+x.name;
  document.getElementById('cornerrow').hidden=x.id!=='round';
  list.querySelectorAll('button').forEach(b=>{b.classList.toggle('mine',b.dataset.id===x.id);b.setAttribute('aria-pressed',b.dataset.id===x.id)});
  posterDirty=true;
}
choose(scr,true);
screenBtn.onclick=()=>{picker.hidden=!picker.hidden;map.hidden=true;wake()};
document.getElementById('screenclose').onclick=()=>{picker.hidden=true;wake()};
// seats: Auto fades them out while the film plays, On keeps them, Off removes them
const seatsBtn=document.getElementById('seatsbtn');
// While the film runs you sit still, so the hall is drawn once and kept as a picture.
// Each new frame draws only the screen and lays that picture over it, brighter or darker with the scene.
const hallPic=new T.WebGLRenderTarget(4,4,{samples:4,colorSpace:T.SRGBColorSpace});
const hole=new T.MeshBasicMaterial({color:0,opacity:0,blending:T.NoBlending,fog:false});
const overMat=new T.MeshBasicMaterial({map:hallPic.texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
const overScene=new T.Scene(),overCam=new T.OrthographicCamera(-1,1,1,-1,0,1),bufSize=new T.Vector2();
overScene.add(new T.Mesh(new T.PlaneGeometry(2,2),overMat));
let picKey='',picAt=0;
function drawWithPicture(rgb){
  ren.getDrawingBufferSize(bufSize);
  const c=cam.position,r=cam.rotation,now=performance.now();
  const key=[bufSize.x,bufSize.y,cam.fov.toFixed(1),cam.zoom.toFixed(2),Math.round(cam.view?cam.view.offsetX:0),Math.round(cam.view?cam.view.offsetY:0),c.x.toFixed(1),c.y.toFixed(1),c.z.toFixed(1),r.x.toFixed(2),r.y.toFixed(2),shape,topKey,seats,lamp,Math.round(house*10),$('sur').value].join();
  if(key!==picKey||now-picAt>8000){
    picKey=key;picAt=now;hallPic.setSize(bufSize.x,bufSize.y);
    const bg=scene.background,mat=screen.material;
    scene.background=null;screen.material=hole;cam.layers.set(0);
    H.glows.forEach(g=>g.visible=false);   // the soft halos turn into hard discs in a kept picture
    ren.setClearColor(0x000000,0);ren.setRenderTarget(hallPic);ren.clear();ren.render(scene,cam);
    ren.setRenderTarget(null);ren.setClearColor(0x000000,1);scene.background=bg;screen.material=mat;H.glows.forEach(g=>g.visible=true);
  }
  const k=lamp==='off'?.22+.78*lum:.34+.66*lum,top=Math.max(...rgb)+40;
  overMat.color.setRGB(...rgb.map(v=>k*(.6+.4*(v+40)/top)),T.SRGBColorSpace);
  cam.layers.set(1);ren.render(scene,cam);
  ren.autoClear=false;ren.render(overScene,overCam);ren.autoClear=true;
}
let drawnKey='',drawnAt=0,drawnZoom=1;
let seats='Auto',shown=1,power=1,soft=0,lum=.3,lastDraw=0;
const spillColor=new T.Color(),white=new T.Color(0xc9cbe0);
try{const x=localStorage.getItem('cinema.seats');if(['Auto','On','Off'].includes(x))seats=x}catch(e){}
seatsBtn.textContent='Seats: '+seats;
seatsBtn.onclick=()=>{seats={Auto:'On',On:'Off',Off:'Auto'}[seats];flatSeats();seatsBtn.textContent='Seats: '+seats;try{localStorage.setItem('cinema.seats',seats)}catch(e){}wake()};
function flatSeats(){hall.classList.toggle('seats-on',seats==='On');hall.classList.toggle('seats-off',seats==='Off')}
flatSeats();
function show(){
  hall.classList.toggle('three',on);viewBtn.textContent=on?'View: 3D':window.centred?'View: Simple':'View: IMAX';seatBtn.hidden=screenBtn.hidden=seatsBtn.hidden=turnBtn.hidden=standBtn.hidden=false;turnBtn.textContent=peek?'Back to simple':'360\u00b0 view';if(!on)faceScreen();drawn='';hallKey=hallSize='';
  sit();
}
// what you hear depends on where you sit: more echo at the back, screen off to one side from a side seat
function sit(){
  window.seatSound={echo:spot?.6+Math.max(0,Math.min(1,(spot.z+6.85)/14))*1.1:{A:.6,B:.8,C:1,D:1.35,E:1.7}[seat.row],pan:Math.max(-.45,Math.min(.45,-tx()/2.6*.25))};
  setHall();
}
const grid=document.getElementById('seats25');
// the seat map shows every seat of the hall: Dress Circle (rows A-H and the raised rows Q-T) and Balcony, each with its seat numbers
const pickSeat=c=>{spot={x:c.x,z:c.z+59.15,dy:c.y-H.HY};curId=c.id};
const seatById=id=>H.SEATS.find(c=>c.id===id);
// your ticket decides where you may switch: a Dress Circle ticket stays in the Dress Circle, a Balcony ticket in the Balcony
function wrongClass(cls){
  const mine=window.ticketClass&&window.ticketClass();
  if(!mine||mine===cls)return false;
  if(window.useTicket&&window.useTicket(cls))return false;   // you hold a ticket for that class too
  const box=document.createElement('div');
  box.style.cssText='position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)';
  box.innerHTML='<div role="alertdialog" aria-modal="true" style="max-width:320px;margin:16px;padding:22px;text-align:center;background:#17131a;color:#f4ead8;border:1px solid #e0b45a;border-radius:12px"><p style="margin:0 0 16px;font-size:16px">Book a '+(cls==='balcony'?'Balcony':'Dress Circle')+' ticket from the box office counter.</p><button>OK</button></div>';
  box.querySelector('button').onclick=()=>box.remove();
  map.parentNode.appendChild(box);
  return true;
}
[['dress','Dress Circle'],['balcony','Balcony']].forEach(([cls,title])=>{
  const list=H.SEATS.filter(c=>H.CLASSROWS[cls].includes(c.row));
  const head=document.createElement('div');head.className='sec big';head.textContent=title+' \u00B7 '+list.length+' seats';grid.appendChild(head);
  const rowsList=[...new Set(list.map(c=>c.row))].sort((p,q)=>list.find(c=>c.row===p).z-list.find(c=>c.row===q).z);
  let sec='';
  rowsList.forEach(r=>{
    const rs=list.filter(c=>c.row===r).sort((p,q)=>p.x-q.x);
    const want=cls==='balcony'?'':rs.length<25?'Raised side areas beside the stairs':'Main hall';
    if(want&&want!==sec){const d=document.createElement('div');d.className='sec';d.textContent=want;grid.appendChild(d);sec=want}
    const line=document.createElement('div');line.className='srow';
    const rl=()=>{const e=document.createElement('span');e.className='rl';e.textContent=r;return e};
    const body=document.createElement('div');body.className='sline';
    let prev=null;
    rs.forEach(c=>{
      if(prev!==null){const gap=c.x-prev;if(gap>1.5){const g=document.createElement('i');g.className='gap'+(gap>8?' stairs':'');g.style.width=Math.round((gap/1.3-1)*26)+'px';g.textContent=gap>8?'STAIRS':'';body.appendChild(g)}}
      prev=c.x;
      const b=document.createElement('button');b.textContent=c.id.slice(1);b.title='Seat '+c.id;b.dataset.id=c.id;
      if(c.taken){b.disabled=true;b.classList.add('taken')}
      b.onclick=()=>{if(wrongClass(cls))return;pickSeat(c);faceScreen();seatBtn.textContent='Seat: '+c.id;mark();sit()};
      body.appendChild(b);
    });
    line.append(rl(),body,rl());grid.appendChild(line);
  });
});
const mark=()=>grid.querySelectorAll('button').forEach(b=>b.classList.toggle('mine',b.dataset.id===curId));
mark();
viewBtn.hidden=false;viewBtn.onclick=()=>{   // 3D, then IMAX, then Simple
  if(on){on=false;window.centred=false}else if(!window.centred)window.centred=true;else{on=true;window.centred=false}
  peek=false;show()};
seatBtn.onclick=()=>{map.hidden=!map.hidden;picker.hidden=true;wake()};
document.getElementById('seatclose').onclick=()=>{map.hidden=true;wake()};
['three','screen'].forEach(id=>document.getElementById(id).addEventListener('pointerdown',()=>map.hidden=picker.hidden=true));
document.getElementById('people').onchange=e=>people=e.target.checked;
show();

// watching from the projector room: that chair is the only seat, so switching is off
function lockSeat(lock){seatBtn.disabled=lock;seatBtn.title=lock?'The projector chair is the only seat here':'';if(lock){seatBtn.textContent='Seat: Projector';map.hidden=true}}
// someone moved to another chair in the walk-through: move them here too
function moveSitter(a,b){
  const f=seatById(a),t=seatById(b);if(!f||!t||!f.who||t.taken)return;
  const w=f.who;w.position.x=t.x;w.position.y+=t.y-f.y;w.position.z+=t.z-f.z;
  t.who=w;t.taken=true;f.who=null;f.taken=false;
  grid.querySelectorAll('button').forEach(x=>{const c=seatById(x.dataset.id);x.disabled=c.taken;x.classList.toggle('taken',c.taken)});
}
// you, in your own seat: seen when you turn round or look down
const selves={};
function showSelf(){
  Object.values(selves).forEach(p=>p.visible=false);
  const s=curId&&H.allSeats.find(q=>q.id===curId);
  const k=s&&!tour?Math.max(0,Math.min(1,(Math.max(Math.abs(yaw),-pitch*1.6)-.3)/.8)):0,o=k*k*(3-2*k);   // how far the camera has swung out to look at you
  if(!s||s.who||!(o>0||Math.abs(yaw)>.5||pitch<-.35))return;
  const balc=/^[J-P]/.test(s.id),girl=!!window.AVATAR_GIRL,key=girl+'|'+balc;
  let p=selves[key];
  if(!p){const w=window.cinemaWalk;
    if(w&&w.selfFigure){p=w.selfFigure();if(balc)H.reclinerLegs(p);H.crowd.parent.add(p)}else p=H.makeSelf(girl,balc);
    selves[key]=p}
  p.position.set(s.x,-.14+s.y-H.HY,s.z-.02);p.visible=true;
  const near=!window.FRONT_ROWS.includes(s.id[0]);   // seen from your own eyes: leave your head out of the way
  p.children.forEach(c=>{if(c.userData.isHead)c.visible=!near||o>.35});
  if(o>0){   // drag the view and the camera goes round you, sitting in your chair
    p.updateWorldMatrix(true,false);const c=p.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,1.1,0)),a=cam.rotation.y,q=cam.quaternion.clone();
    const el=Math.max(.05,Math.min(1.4,.5-pitch)),d=2.4*Math.cos(el),lift=Math.max(0,pitch-.45)*2.4;   // drag up or down: the camera rises over you or drops low and looks up
    cam.position.lerp(new T.Vector3(c.x+Math.sin(a)*d,c.y+2.4*Math.sin(el),c.z+Math.cos(a)*d),o);
    c.y+=lift;
    const e=cam.position.clone();cam.lookAt(c);const to=cam.quaternion.clone();cam.position.copy(e);cam.quaternion.copy(q).slerp(to,o);
    cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  if(balc&&window.recline&&recline.pose)recline.pose(p,recline.t);
}
window.view3d={use3D(){if(!on||peek){on=true;peek=false;window.centred=false;show()}},isOn(){return on},screenRect(){
  if(!on)return undefined;
  const c=cam,p=screen.geometry.attributes.position,q=new T.Vector3(),r=cv3.getBoundingClientRect();
  cam.updateMatrixWorld();screen.updateMatrixWorld();
  let l=1e9,t=1e9,R=-1e9,b=-1e9;
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(screen.matrixWorld).applyMatrix4(c.matrixWorldInverse);
    if(q.z>-.3)continue;
    q.applyMatrix4(c.projectionMatrix);
    const x=r.left+(q.x+1)/2*r.width,y=r.top+(1-q.y)/2*r.height;
    l=Math.min(l,x);R=Math.max(R,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  return R>l&&R>0&&l<innerWidth&&b>0&&t<innerHeight?{left:l,top:t,width:R-l,height:b-t}:null;
},flat(){return{id:scr.id,radius:cornerOf(),panels:!!scr.panels,x:tx(),z:tz(),people:people&&seats!=='Off'}},moveSitter,seatId(){return curId},setSpot(x,z,label,dy){spot={x,z:z+59.15,dy:dy||0};curId=label||'';seatBtn.textContent='Seat: '+(label||'free chair');lockSeat(label==='Projector room');mark();sit()},setSeat(id){const c=seatById(String(id));if(!c)return;lockSeat(false);pickSeat(c);seatBtn.textContent='Seat: '+c.id;mark();sit()},walkIn(){camZ=tz();camX=tx();camY=ty()},arrive(){camZ=tz();camX=tx();camY=ty();arrived=performance.now();faceScreen();settle=true;drawnKey=picKey=''},draw(){
  if(!on)return false;
  if(window.cinemaWalk&&cinemaWalk.active&&cinemaWalk.active())return true;   // the man is walking about: the walk view covers this one
  const cw=cv3.clientWidth,ch=cv3.clientHeight;if(!cw||!ch)return true;
  if(size!==cw+'x'+ch){size=cw+'x'+ch;ren.setSize(cw,ch,false)}
  // while the video jumps, the film texture keeps its last frame
  const ready=v.readyState>=2,live=hasFrame&&!card&&(ready||!!filmTex);
  let as=FULL,still=null,got=false;   // got: a new film picture arrived this time
  if(live){
    // the film goes straight from the video to the 3D card at its own resolution (one GPU copy, no in-between canvas);
    // a video bigger than the card can hold, or a browser without VideoTexture, still goes through the canvas
    const direct=vsrc===v&&!!T.VideoTexture&&Math.max(v.videoWidth,v.videoHeight)<=MAX_VIDEO_TEX;
    if(!filmTex||filmSrc!==vsrc){if(filmTex)filmTex.dispose();filmSrc=vsrc;filmTex=direct?new T.VideoTexture(v):new T.CanvasTexture(vsrc===v?copy:vsrc);filmTex.colorSpace=T.SRGBColorSpace;filmTex.generateMipmaps=false;filmTex.minFilter=T.LinearFilter;filmTex.magFilter=T.LinearFilter;filmTex.anisotropy=MAX_V_ANISO;filmFrame=-1;fresh=true}
    if(vsrc!==v){if(filmFrame!==vframe){filmFrame=vframe;filmTex.needsUpdate=true;got=true}}
    else if(ready&&(v.requestVideoFrameCallback?fresh||filmFrame<0:filmFrame!==v.currentTime)){fresh=false;filmFrame=v.currentTime;
      if(filmTex.isVideoTexture)filmTex.needsUpdate=true;
      else{copyFrame();if(!filmTex){filmTex=new T.CanvasTexture(copy);filmTex.colorSpace=T.SRGBColorSpace;filmTex.generateMipmaps=false;filmTex.minFilter=T.LinearFilter;filmTex.magFilter=T.LinearFilter;filmTex.anisotropy=MAX_V_ANISO;filmTex.needsUpdate=true}}
      got=true}
    const c=cropBox();as=c.as;
    // screens with their own shape are filled edge to edge, trimming the picture evenly
    const shape=FULL/(.9*TALLER*(scr.boost||1));if(as>shape){const n=c.w*shape/as;c.x+=(c.w-n)/2;c.w=n}else{const n=c.h*as/shape;c.y+=(c.h-n)/2;c.h=n}as=FULL;
    filmTex.repeat.set(c.w,c.h);filmTex.offset.set(c.x,1-c.y-c.h);
    const heavy=v.videoHeight>1200||v.videoWidth>2200;   // 4K: reading pictures back is costly, so do it less often
    if(!drag&&ready&&performance.now()-lastScan>(heavy?6000:1500)){lastScan=performance.now();findBars()}
    if(!drag&&ready&&performance.now()-lastAmbient>(heavy?1500:600)){lastAmbient=performance.now();ambient(vsrc)}
  }else still=titleCard();
  const tex=live?filmTex:still;
  if(screenMat.map!==tex){screenMat.map=tex;screenMat.needsUpdate=true}
  bend(as,+$('curve').value);

  // glide to the chosen seat and turn to face the screen
  // the glide takes the same time even if some frames are late
  const glide=1-Math.pow(1-.035,Math.min(6,Math.max(0,performance.now()-last)*.06));
  camZ+=(tz()-camZ)*glide;camX+=(tx()-camX)*glide;camY+=(ty()-camY)*glide;
  const face=Math.atan2(camX,D+camZ);
  const asp=cw/ch,{half,R}=edge;
  const now=performance.now();
  if(tour){yaw=wrapTurn(yaw+Math.min(.05,(now-last)/1000)*.45);pitch*=.95}
  last=now;
  const away=Math.min(1,Math.abs(yaw)/1.1+Math.abs(pitch)/.9);
  cam.fov=window.seatFov(asp);cam.aspect=asp;
  cam.zoom=window.viewZoom||1;
  cam.clearViewOffset();
  const label=peek?(window.centred?'Back to simple':'Back to IMAX'):turned()?'Face screen':'360\u00b0 view';if(turnBtn.textContent!==label)turnBtn.textContent=label;
  cam.position.set(camX,camY,camZ);   // the eye stays put: playing, paused or moving the mouse
  // the screen is above eye level in this hall, so look up at its middle
  const lookUp=Math.atan2(edge.cy-camY,Math.hypot(camX,D+camZ))*(1-away);   // the head tips up or down to the middle of the screen
  cam.rotation.set(pitch+lookUp,face+yaw,0);
  // rows in FRONT_ROWS: the fixed front balcony view
  const balcFront=!!curId&&window.FRONT_ROWS.includes(curId[0]);
  if(balcFront){
    const j=seatById(curId),x=j.x*.82,y=j.y-H.HY+1.65,z=j.z+59.15-10;
    cam.position.set(x,y,z);cam.rotation.set(Math.atan2(edge.cy-y,Math.hypot(x,D+z)),Math.atan2(x,D+z),0);const look=cam.rotation.clone();cam.updateProjectionMatrix();cam.clearViewOffset();cam.updateMatrixWorld();screen.updateMatrixWorld();let lo=1e9,hi=-1e9;{const a=screen.geometry.attributes.position,q=new T.Vector3();for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).applyMatrix4(screen.matrixWorld).project(cam);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}}cam.setViewOffset(cw,ch,0,-(lo+hi)*ch/4,cw,ch);cam.rotation.set(look.x+pitch,look.y+yaw,0);
  }
  // J and K centre seats (11-15): one set view, level and centred on the screen
  if(balcFront&&/^[JK]1[1-5]$/.test(curId)){
    cam.fov=2*Math.atan(.7494/asp)*180/Math.PI;
    cam.position.set(0,10.45,18.4);cam.rotation.set(.013+pitch,yaw,0);
  }
  curveTop();
  // J and K centre seats: same space above and below the screen, on any window size
  if(balcFront&&/^[JK]1[1-5]$/.test(curId)){
    cam.clearViewOffset();cam.rotation.set(.013,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();screen.updateMatrixWorld();
    const a=geo.attributes.position,q=new T.Vector3();let lo=1e9,hi=-1e9;
    for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).applyMatrix4(screen.matrixWorld).project(cam);lo=Math.min(lo,q.y);hi=Math.max(hi,q.y)}
    cam.setViewOffset(cw,ch,0,-(lo+hi)*ch/4,cw,ch);cam.rotation.set(.013+pitch,yaw,0);
  }
  const rk=window.recline?recline.t:0;   // reclined: the head sinks back a little
  if(rk>.001){cam.position.y-=.22*rk;cam.position.z+=.3*rk;cam.updateMatrixWorld()}
  showSelf();
  turnEars(yaw);
  H.crowd.visible=seats!=='Off'&&people;

  // lights go down for the film
  const film=hall.classList.contains('playing'),dk=lamp==='off';
  const walkIn=lamp==='walk';   // Walk-in: the hall as you see it on your feet
  house+=((lit()||walkIn?1:turned()?.45:0)-house)*(settle?1:.08);
  // power goes to nothing when the lights are Off: then only the film is left (true blackout, no grey/green cast)
  const sur=+$('sur').value,watching=lamp==='dim'&&!onBreak&&film;
  const spill=film&&!onBreak&&lamp==='dim',rgb=window.screenShade||[90,90,100];
  const targetLum=(.21*rgb[0]+.72*rgb[1]+.07*rgb[2])/255;
  lum+=(targetLum-lum)*(settle?1:.045);
  const sceneBoost=spill?Math.pow(Math.max(0,Math.min(1,lum)),0.85):0;
  if(spill){
    // Softly blend screen color with neutral white so green/dark scenes never wash the navy walls grey-green
    spillColor.setRGB((rgb[0]/255)*.45+.55,(rgb[1]/255)*.45+.55,(rgb[2]/255)*.45+.55,T.SRGBColorSpace);
    screenLight.color.lerp(spillColor,0.04);
  }else{
    screenLight.color.lerp(white,0.08);
  }
  const goal=dk?0:spill?0.22+0.78*sceneBoost:watching?.45*sur:1;
  power+=(goal-power)*(settle?1:.08);if(power<.004)power=0;
  soft+=((lamp==='dim'&&!onBreak?1:0)-soft)*(settle?1:.1);
  // Clean cinema lighting: pure black in Lights Off, deep navy + subtle warm bounce in Lights Dim, full warm hall in Lights On
  screenLight.intensity=dk?0:(spill?(0.45+2.6*sceneBoost):film?1.5:1.9)*power;
  hemi.intensity=dk?0:(0.18+0.42*sceneBoost+2.0*house)*power;
  room.intensity=dk?0:(1.25*house*power+(spill?(0.06+0.28*sceneBoost):0));
  glowMat.opacity=dk?0:soft*sur*sur*.52;glow.visible=glowMat.opacity>.01;
  scene.background.setHex(dk?0x000000:0x02040a).multiplyScalar(power);scene.fog.color.copy(scene.background);
  frontWall.color.setHex(0x000000);
  // Preserve dark black-navy stage texture & realistic navy material harmony
  stageMat.color.setHex(0xffffff).multiplyScalar(dk?0:Math.max(.22,power));lipMat.color.setHex(0x070d1c).multiplyScalar(power);
  pane.color.setHex(0x8fa4c8).multiplyScalar(power);black.color.setHex(0x03050c).multiplyScalar(power);
  const bright=lit();H.ceilLights.visible=bright;
  beam.color.setHex(bright?0x0d172b:0x03060e).multiplyScalar((1+1.5*house)*power);tile.color.setHex(bright?0x091120:0x02040a).multiplyScalar((1+1.5*house)*power);
  shown+=(1-shown)*(settle?1:.08);
  H.chairs.visible=seats!=='Off';
  H.seatTags.forEach(m=>m.visible=!dk);
  {const dim=lamp==='dim'&&!onBreak;H.dimHide.forEach(m=>m.visible=!dim);const watch=dim&&!!$('video').getAttribute('src');H.dimWatch.forEach(m=>m.visible=!watch)}
  // Lights Off: pitch black seats; Dim: deep muted crimson seats; On: full plush velvet crimson
  const chairBounce=walkIn?1:dk?0:spill?(0.26+0.68*sceneBoost):(.68+.52*house);
  velvet.color.setHex(dk?0x000000:0x4e0b1c).multiplyScalar(chairBounce*shown);velvetDk.color.setHex(dk?0x000000:0x2c0610).multiplyScalar(chairBounce*shown);
  H.M.leather.color.setHex(dk?0x000000:0x36040b).multiplyScalar(chairBounce*shown);H.M.leatherDk.color.setHex(dk?0x000000:0x210307).multiplyScalar(chairBounce*shown);
  // everything that lights itself (hall lights, signs, aisle lights, the lobby) follows the house lights
  const fix=walkIn?1:dk?0:spill?(0.18+0.48*sceneBoost):power*(.18+.82*house),lobby=walkIn?1:dk?0:power*(.28+.72*house);
  H.fade.forEach(([m,c])=>m.color.setHex(c).multiplyScalar(dk?0:shown));
  H.lit.forEach(([m,c])=>m.color.setHex(c).multiplyScalar(fix));
  H.seatLit.forEach(([m,c])=>m.color.setHex(c).multiplyScalar(fix*shown));
  H.lobbyLit.forEach(([m,c])=>m.color.setHex(c).multiplyScalar(lobby));
  H.glows.forEach(g=>g.material.opacity=fix);
  if(dk)[H.lit,H.seatLit,H.lobbyLit].forEach(l=>l.forEach(([m,c])=>{if(c===0xffc98a||c===0xffd58a)m.color.setHex(0)}));
  H.lobbyGlows.forEach(g=>g.material.opacity=lobby);
  H.M.wallAll.forEach(m=>m.color.setScalar(dk?0:(0.22+2.1*house+(spill?1.15*sceneBoost:0))));
  dark.color.setHex(bright?0x081022:0x02040a).multiplyScalar(dk?0:(turned()?1+1.4*house:.22+2.1*house));H.overhead.visible=!dk&&(balcFront||turned()||house>.05||spill);
  // Clean dark black-navy ceiling, walls & carpet textures (zero grey-green emissive wash)
  H.M.ceil.color.setHex(bright?0x081022:0x040710).multiplyScalar(dk?0:1);
  H.M.wall.color.setHex(0xffffff).multiplyScalar(dk?0:(bright?1.05:walkIn?1:.62));
  H.M.floor.color.setHex(0xffffff).multiplyScalar(dk?0:(bright||walkIn?1.0:.52));
  const gl2=dk?0:sur;
  [[H.M.ceil,0x0d1a33],[H.M.wall,0x10203d],[H.M.floor,0x0d182e]].forEach(([m,c])=>{
    m.emissive.setHex(c).multiplyScalar(gl2);
  });
  if(gl2){[[dark,0x0c172c],[beam,0x14223d],[tile,0x0e1a30],[stageMat,0x0a1324]].forEach(([m,c])=>m.color.add(glowTint.setHex(c).multiplyScalar(gl2)));H.M.wallAll.forEach(m=>m.color.add(glowTint.setHex(0x0c172c).multiplyScalar(gl2)));H.overhead.visible=true}
  if(scr.boost)H.overhead.visible=H.ceilLights.visible=false;   // the tall IMAX screen reaches up to where the beams hang
  if(walkIn){room.intensity=2.2;hemi.intensity=2;H.overhead.visible=true;H.dimHide.forEach(m=>m.visible=true)}
  window.hallFull(H,walkIn,true);
  lamps.forEach(m=>{m.opacity=.36+.64*house;m.transparent=true});
  // Draw on every screen refresh while video plays; the film texture still changes only on new film frames
  if(film&&!turned()&&!drag)lastDraw=now;
  // Smooth crisp pixel ratio (cap at 1.5 during video playback to prevent drag/pan lag)
  const pr=Math.min(devicePixelRatio||1,film?(drag||turned()?1:1.5):2);   // looking around during a film: fewer pixels, so it keeps up
  if(ren.getPixelRatio()!==pr){ren.setPixelRatio(pr);ren.setSize(cw,ch,false)}
  // Update seated Cheers Paper Blast particles when active
  if(c3List.length)c3Tint();
  if(c3List.length){
    const dtC=Math.min(.05,(now-(c3Last||now))/1000);c3Last=now;
    for(let i=c3List.length-1;i>=0;i--){
      const p=c3List[i];p.life+=dtC;
      if(p.landed){
        p.rest+=dtC;
        if(p.rest>=p.stay){scene.remove(p.m);c3List.splice(i,1);continue}
        const fade=p.stay-p.rest;if(fade<1.5)p.m.scale.setScalar(Math.max(.01,fade/1.5));
        continue;
      }
      if(p.life>30){scene.remove(p.m);c3List.splice(i,1);continue}
      p.vy-=6.8*dtC;p.vx*=.985;p.vz*=.985;
      if(p.vy<-2.6)p.vy=-2.6;
      p.m.position.x+=p.vx*dtC+Math.sin(p.life*5+p.seed)*.012;
      p.m.position.y+=p.vy*dtC;
      p.m.position.z+=p.vz*dtC+Math.cos(p.life*4.5+p.seed)*.012;
      if(p.m.position.z<-D+.8){p.m.position.z=-D+.8;p.vz*=-.15}
      const fl=-EYE+(window.HALL_TIERH?Math.max(0,window.HALL_TIERH(p.m.position.z-59.15)):0)+.05;
      if(p.m.position.y<=fl){p.m.position.y=fl;p.vy=0;p.vx=0;p.vz=0;p.m.rotation.set(-Math.PI/2,0,p.seed);p.landed=true;p.rest=0}
      else{p.m.rotation.x+=p.rx*dtC;p.m.rotation.y+=p.ry*dtC;p.m.rotation.z+=p.rz*dtC}
    }
  }else c3Last=now;
  if(film&&live&&v.requestVideoFrameCallback&&!drag&&!c3List.length){
    const key=[...cam.position.toArray(),...cam.quaternion.toArray()].map(n=>n.toFixed(3)).join()+[cam.fov,cw,ch,pr,cam.view?cam.view.offsetY.toFixed(1):0,shape,lamp].join();
    // zooming during a film: redraw at most about 30 times a second, so the video keeps up
    if(!got&&key===drawnKey&&now-drawnAt<(cam.zoom===drawnZoom?100:30))return true;
    drawnKey=key;drawnAt=now;drawnZoom=cam.zoom;
  }else drawnKey='';
  if(spill&&!turned()&&!drag&&!c3List.length)drawWithPicture(rgb);else{cam.layers.set(0);ren.render(scene,cam)}
  settle=false;
  return true;
}};
})();
