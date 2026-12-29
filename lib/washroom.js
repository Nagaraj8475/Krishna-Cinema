/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
// Men's and women's washrooms below the Balcony exit landing.
// From the balcony exit door turn right: stairs go down to a passage, men's door on the left, women's on the right.
// The same washrooms are built twice. o.SL..o.SR: width of the stairs, o.ZB: where they leave the landing, o.TOP: landing height.
// o.turn places a second copy turned half round, so its stairs go down towards +z: {x, z} is the head of those stairs.
// o.gallery: length of a level walkway between the landing and the head of the stairs.
window.buildWashroom=function(T,scene,o,rawAdd,stop,walk){
  const {SL,SR,ZB,TOP}=o,GAL=o.gallery||0,turn=o.turn;
  const root=new T.Group();if(turn){root.position.set(turn.x,0,turn.z);root.rotation.y=Math.PI}scene.add(root);
  const add=(list,x0,x1,z0,z1,lo,hi)=>turn?rawAdd(list,turn.x-x1,turn.x-x0,turn.z-z1,turn.z-z0,lo,hi):rawAdd(list,x0,x1,z0,z1,lo,hi);
  const local=(x,z)=>turn?[turn.x-x,turn.z-z]:[x,z];
  const N=15,TD=.4,RH=.24,WY=TOP-N*RH,H=3.6,CH=TOP+4;
  const ZF=ZB-N*TD,ZM=ZF-(o.passage||4);                 // foot of the stairs, far side of the passage
  // Both copies are boxed in the same way: the left passage wall is the outer wall of the building (x = SL-.1), so each has
  // the men's door through that wall and the women's door in the facing wall, see "the halls" below.
  const SIDE=true;
  const DW=turn?2:1.9;   // men's door width (the Balcony one is a little narrower, to clear a pillar inside the outer wall)
  const PX=SIDE?SL-.1:SL-8,RX0=SL-16.6,RX1=SL-.4,D=12;    // passage end, room side walls, room depth
  const MX1=PX-1,MX0=MX1-12,MZ0=ZF-(o.passage||4),MZ1=MZ0+14,MDZ=ZM+((o.passage||4)-DW)/2;   // men's hall; its door (hinge z): middle of the passage wall
  const FX0=SL+.35,FX1=SR-.3,FZ0=ZM-9.8,WX=(SL+SR)/2-1;                              // women's hall; its door (left edge x)

  const mat=(c,e)=>new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:e===undefined?.3:e});
  const wallM=mat(0x3a1220,.45),tileM=mat(0xd9e4e8,.35),brass=mat(0xc9a24a,.3),white=mat(0xffffff,.4),
        steel=mat(0x8a949c),boxM=mat(0x1d5c52,.35),stepM=mat(0x17684f,.35),ceilM=mat(0x26121b,.5),
        water=mat(0x7fc8e8,.4),lampM=new T.MeshBasicMaterial({color:0xfff1cf});
  // drawn textures: white marble with soft veins for the walls, polished walnut for the cubicles
  const skin=(base,line,count,straight,rx,ry)=>{
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
    g.fillStyle=base;g.fillRect(0,0,256,256);g.strokeStyle=line;
    for(let i=0;i<count;i++){let x=Math.random()*256,y=straight?0:Math.random()*256;g.lineWidth=.4+Math.random()*1.6;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<8;k++){x+=(Math.random()-.5)*(straight?8:50);y+=straight?32:(Math.random()-.3)*30;g.lineTo(x,y)}g.stroke()}
    if(!straight){g.strokeStyle='rgba(150,140,120,.45)';g.lineWidth=2;g.strokeRect(0,0,256,256)}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;
    return new T.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3});
  };
  // luxury wall panel, floor to ceiling: gold-veined marble over walnut wainscot, gold inlay
  const lux=(()=>{
    const c=document.createElement('canvas');c.width=256;c.height=768;const g=c.getContext('2d'),Y=y=>768-y/H*768;
    g.fillStyle='#efe7d8';g.fillRect(0,0,256,768);
    [['rgba(150,135,115,.35)',16,1.2],['rgba(190,145,60,.55)',7,1.8]].forEach(([col,n,lw])=>{g.strokeStyle=col;g.lineWidth=lw;
      for(let i=0;i<n;i++){let x=Math.random()*256,y=Math.random()*768;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(Math.random()-.5)*46;y+=Math.random()*34;g.lineTo(x,y)}g.stroke()}});
    g.fillStyle='#3b1c10';g.fillRect(0,Y(1.28),256,768-Y(1.28));
    g.strokeStyle='#caa24a';g.lineWidth=5;
    g.strokeRect(20,Y(H-.35),216,Y(1.55)-Y(H-.35));g.strokeRect(30,Y(1.08),196,Y(.3)-Y(1.08));
    g.lineWidth=2;g.strokeRect(32,Y(H-.35)+12,192,Y(1.55)-Y(H-.35)-24);
    g.fillStyle='#caa24a';g.fillRect(0,0,4,768);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    return new T.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3});
  })(),maho=skin('#43140d','rgba(10,0,0,.5)',70,true,2,1),stone=skin('#f6f2e9','rgba(160,130,80,.4)',14,false,1,1),
        wood=skin('#4a2a18','rgba(20,8,2,.55)',60,true,2,1),dark=mat(0x15151a,.2),leafM=mat(0x1f7a3c,.35),soap=mat(0xf0c36a,.4);
  const box=(w,h,d,m,x,y,z,p)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);(p||root).add(q);return q};
  // a box given by its edges
  const slab=(x0,x1,y0,y1,z0,z1,m)=>{
    const q=box(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
    if(m===lux){const P=q.geometry.attributes.position,N=q.geometry.attributes.normal,U=q.geometry.attributes.uv;
      for(let i=0;i<P.count;i++)U.setXY(i,(Math.abs(N.getX(i))>.5?P.getZ(i)+q.position.z:P.getX(i)+q.position.x)/1.2,(P.getY(i)+q.position.y-WY)/H)}
    return q;
  };
  const cyl=(r0,r1,h,m,x,y,z)=>{const q=new T.Mesh(new T.CylinderGeometry(r0,r1,h,18),m);q.position.set(x,y,z);root.add(q);return q};
  const sign=(text,w,h,x,y,z,ry)=>{
    const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
    g.fillStyle='#2b0711';g.fillRect(0,0,512,128);g.strokeStyle='#e0b45a';g.lineWidth=8;g.strokeRect(6,6,500,116);
    g.fillStyle='#ffe6a8';g.font='bold '+(text.length>16?36:text.length>12?44:58)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,68,468);
    const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));
    q.position.set(x,y,z);q.rotation.y=ry;root.add(q);
  };
  // chess board floor, tiles of half a metre
  const chess=(x0,x1,z0,z1)=>{
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    g.fillStyle='#f2efe6';g.fillRect(0,0,128,128);g.fillStyle='#111111';g.fillRect(0,0,64,64);g.fillRect(64,64,64,64);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x1-x0,z1-z0);t.anisotropy=4;
    slab(x0,x1,WY-.2,WY,z0,z1,new T.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35}));
  };
  const lamp=(x,z)=>box(1.2,.05,.35,lampM,x,WY+H-.04,z);

  // ---- stairs down from the landing (premium Art-Deco marble, brass & illuminated descent) ----
  const sBrass=new T.MeshStandardMaterial({color:0xe4bc62,emissive:0x6e4f16,emissiveIntensity:.5,metalness:.65,roughness:.22});
  const sBronze=new T.MeshStandardMaterial({color:0x66461c,emissive:0x2e1f09,emissiveIntensity:.35,metalness:.5,roughness:.38});
  const sGlow=new T.MeshBasicMaterial({color:0xffe8b5});
  // High-res dark emerald-obsidian marble tread texture with delicate gold veins
  const sStepMat=(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
    const bg=g.createLinearGradient(0,0,512,256);
    bg.addColorStop(0,'#0b2c25');bg.addColorStop(.5,'#113f35');bg.addColorStop(1,'#09231d');
    g.fillStyle=bg;g.fillRect(0,0,512,256);
    [['rgba(230,192,102,.32)',14,1.3],['rgba(255,244,218,.18)',10,1.0]].forEach(([col,cnt,lw])=>{
      g.strokeStyle=col;
      for(let i=0;i<cnt;i++){
        let vx=Math.random()*512,vy=Math.random()*256;g.lineWidth=lw*(.6+Math.random());
        g.beginPath();g.moveTo(vx,vy);
        for(let k=0;k<9;k++){vx+=(Math.random()-.35)*54;vy+=(Math.random()-.4)*32;g.lineTo(vx,vy)}
        g.stroke();
      }
    });
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    return new T.MeshStandardMaterial({map:t,emissive:0x071d18,emissiveIntensity:.38,roughness:.22,metalness:.2});
  })();
  // Royal burgundy velvet carpet runner material
  const sCarpet=(()=>{
    const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
    g.fillStyle='#5c1222';g.fillRect(0,0,256,256);
    g.strokeStyle='rgba(220,175,80,.28)';g.lineWidth=2;
    for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){
      g.beginPath();g.moveTo(x+16,y+4);g.lineTo(x+28,y+16);g.lineTo(x+16,y+28);g.lineTo(x+4,y+16);g.closePath();g.stroke();
    }
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1);t.anisotropy=4;
    return new T.MeshLambertMaterial({map:t,emissive:0x320911,emissiveIntensity:.45});
  })();
  // Luxury deep royal crimson velvet & gold-inlaid stair/passage wall texture (matches corridor walls seamlessly)
  const sWallMat=(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
    const bg=g.createLinearGradient(0,0,0,512);
    bg.addColorStop(0,'#3b0815');bg.addColorStop(.62,'#4d0c1c');bg.addColorStop(.63,'#2a0610');bg.addColorStop(1,'#1c040a');
    g.fillStyle=bg;g.fillRect(0,0,512,512);
    // subtle dark velvet woven vertical damask stripes (no pale washout)
    for(let x=0;x<512;x+=32){g.fillStyle=x%64?'rgba(20,0,6,.18)':'rgba(120,25,45,.12)';g.fillRect(x,0,16,320)}
    // bold warm gold dado rail & fine pinstripe
    g.fillStyle='#c99b3e';g.fillRect(0,316,512,10);
    g.fillStyle='rgba(218,176,84,.55)';g.fillRect(0,308,512,3);
    // lower wainscot panels framed in warm antique gold
    [24,268].forEach(px=>{
      g.strokeStyle='#b88a32';g.lineWidth=5;g.strokeRect(px,344,220,142);
      g.strokeStyle='rgba(201,155,62,.35)';g.lineWidth=2;g.strokeRect(px+12,356,196,118);
    });
    // upper Art-Deco geometric framed panel
    g.strokeStyle='#c4963c';g.lineWidth=4;g.strokeRect(24,24,464,262);
    g.strokeStyle='rgba(212,168,72,.3)';g.lineWidth=2;g.strokeRect(38,38,436,234);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    return new T.MeshLambertMaterial({map:t,emissive:0x1a0308,emissiveIntensity:.28});
  })();
  // Art-Deco sunburst crest artwork for the end wall above the passage (deep crimson & gold)
  const sCrestMat=(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
    const bg=g.createRadialGradient(256,256,24,256,256,260);
    bg.addColorStop(0,'#4f0e1f');bg.addColorStop(1,'#1c040b');
    g.fillStyle=bg;g.fillRect(0,0,512,512);
    g.strokeStyle='#d4a648';g.lineWidth=10;g.strokeRect(18,18,476,476);
    g.strokeStyle='rgba(212,166,72,.45)';g.lineWidth=3;g.strokeRect(34,34,444,444);
    g.save();g.translate(256,265);
    for(let i=0;i<24;i++){
      const a=i/24*Math.PI*2;g.strokeStyle=i%2?'rgba(218,176,82,.5)':'rgba(240,206,120,.22)';
      g.lineWidth=i%2?5:2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*200,Math.sin(a)*200);g.stroke();
    }
    g.fillStyle='#1f050c';g.beginPath();g.arc(0,0,82,0,Math.PI*2);g.fill();
    g.strokeStyle='#d9ae54';g.lineWidth=7;g.stroke();
    // 8-point golden Art-Deco compass star emblem
    g.fillStyle='#f3cf7a';g.beginPath();
    for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,r=i%2?24:60;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    g.closePath();g.fill();
    g.fillStyle='#1f050c';g.beginPath();g.arc(0,0,14,0,Math.PI*2);g.fill();
    g.fillStyle='#ffe8b3';g.beginPath();g.arc(0,0,7,0,Math.PI*2);g.fill();g.restore();
    g.fillStyle='#ffe8b3';g.font='700 28px Georgia, serif';g.textAlign='center';
    g.fillText('RESTROOMS',256,435);
    const t=new T.CanvasTexture(c);t.anisotropy=4;
    return new T.MeshBasicMaterial({map:t});
  })();
  // Helper: Art-Deco vertical wall sconce
  const sSconce=(sx,sy,sz,dir)=>{
    box(.035,.48,.16,sBronze,sx,sy,sz);
    box(.045,.42,.11,sBrass,sx+dir*.01,sy,sz);
    box(.05,.32,.055,sGlow,sx+dir*.025,sy,sz);
    box(.065,.04,.13,sBrass,sx+dir*.02,sy+.21,sz);
    box(.065,.04,.13,sBrass,sx+dir*.02,sy-.21,sz);
  };
  // Steps with marble treads, beveled brass nosing, under-step warm LED glow & velvet carpet runner
  const r0=SL+.85,r1=SR-.85;
  for(let i=0;i<N;i++){
    const y=TOP-RH*(i+1),z1=ZB-TD*i,z0=z1-TD;
    slab(SL,SR,WY-.3,y,z0,z1,sStepMat);
    // beveled brushed-brass nosing lip + twin anti-slip bronze grooves
    slab(SL,SR,y,y+.026,z1-.085,z1+.012,sBrass);
    slab(SL,SR,y+.024,y+.03,z1-.062,z1-.052,sBronze);
    slab(SL,SR,y+.024,y+.03,z1-.034,z1-.024,sBronze);
    // warm recessed LED glow strip tucked beneath each nosing lip
    slab(SL+.12,SR-.12,y-.032,y-.004,z1-.008,z1+.016,sGlow);
    // royal burgundy velvet carpet runner + twin gold border inlays
    slab(r0,r1,y+.002,y+.014,z0,z1-.085,sCarpet);
    slab(r0-.06,r0,y+.002,y+.016,z0,z1-.085,sBrass);
    slab(r1,r1+.06,y+.002,y+.016,z0,z1-.085,sBrass);
    slab(r0,r1,y-RH,y,z1-.006,z1+.006,sCarpet);
    slab(r0-.06,r0,y-RH,y,z1-.006,z1+.006,sBrass);
    slab(r1,r1+.06,y-RH,y,z1-.006,z1+.006,sBrass);
    // subtle step-side wall sconce & decorative brass vertical pilaster every 3 steps
    if(i===1||i===4||i===7||i===10||i===13){
      const wz=z0+TD/2,wy=y+1.72;
      box(.04,2.85,.12,sBronze,SL+.02,y+1.4,wz);
      box(.04,2.85,.12,sBronze,SR-.02,y+1.4,wz);
      sSconce(SL+.04,wy,wz,1);
      sSconce(SR-.04,wy,wz,-1);
    }
  }
  // Sloped brushed-brass handrails along both stair walls
  {
    const run=N*TD,drop=N*RH,len=Math.hypot(run,drop),ang=Math.atan2(drop,run);
    const mz=ZB-run/2,my=TOP-drop/2+.92;
    [[SL+.12,1],[SR-.12,-1]].forEach(([hx,dir])=>{
      const rail=new T.Mesh(new T.CylinderGeometry(.028,.028,len+.25,14),sBrass);
      rail.rotation.x=Math.PI/2-ang;rail.position.set(hx,my,mz);root.add(rail);
      // decorative wall-mount brackets along handrail
      for(let k=0;k<=4;k++){
        const t=k/4,bz=ZB-run*t,by=TOP-drop*t+.92;
        box(.11,.03,.03,sBronze,hx-dir*.055,by,bz);
        const col=new T.Mesh(new T.CylinderGeometry(.038,.038,.022,12),sBrass);
        col.rotation.z=Math.PI/2;col.position.set(hx-dir*.095,by,bz);root.add(col);
      }
      // turned spherical end finials top and bottom
      [[ZB+.1,TOP+.96],[ZF-.1,WY+.88]].forEach(([fz,fy])=>{
        const f=new T.Mesh(new T.SphereGeometry(.044,12,10),sBrass);f.position.set(hx,fy,fz);root.add(f);
      });
    });
    // sloped bronze/brass stair stringer trim strips hugging both stair walls
    [[SL+.025],[SR-.025]].forEach(([sx])=>{
      const st=box(.04,.16,len+.2,sBrass,sx,TOP-drop/2+.08,mz);
      st.rotation.x=-ang;
    });
  }
  // Stairwell luxury walls & cornice
  slab(SL-.3,SL,WY,CH,ZF,ZB-.3,sWallMat);slab(SR-.012,SR+.3,WY,CH,ZM,ZB-.3,sWallMat);
  [[SL+.02],[SR-.02]].forEach(([sx])=>{
    slab(sx-.02,sx+.02,CH-.16,CH-.02,ZF,ZB-.3,sBrass);
    slab(sx-.015,sx+.015,CH-.21,CH-.16,ZF,ZB-.3,sGlow);
  });
  if(GAL){   // the level walkway to the head of the stairs
    slab(SL,SR,TOP-.2,TOP,ZB,ZB+GAL,sStepMat);slab(SL-.3,SR+.3,CH,CH+.2,ZB,ZB+GAL,ceilM);
    slab(r0,r1,TOP+.002,TOP+.014,ZB,ZB+GAL,sCarpet);
    slab(r0-.06,r0,TOP+.002,TOP+.016,ZB,ZB+GAL,sBrass);slab(r1,r1+.06,TOP+.002,TOP+.016,ZB,ZB+GAL,sBrass);
    slab(SL-.3,SL,WY,CH,ZB-.3,ZB+GAL,sWallMat);slab(SR,SR+.3,WY,CH,ZB-.3,ZB+GAL,sWallMat);
    sSconce(SL+.04,TOP+1.85,ZB+GAL/2,1);sSconce(SR-.04,TOP+1.85,ZB+GAL/2,-1);
    lamp((SL+SR)/2,ZB+GAL/2);
  }
  slab(SL-.3,SR+.3,CH,CH+.2,ZF-.2,ZB,ceilM);
  slab(SL,SR,WY+H+.2,CH,ZF-.2,ZF,sWallMat);
  // Crisp brass fascia covering the passage ceiling edge (prevents z-fighting with WY+H)
  slab(SL,SR,WY+H-.01,WY+H+.21,ZF-.025,ZF+.02,sBrass);
  // Signature Art-Deco sunburst crest panel on the end wall facing down the stairs
  {
    const cx=(SL+SR)/2,cy=(WY+H+CH)/2;
    const cw=Math.min(2.6,SR-SL-1.2),ch=Math.min(2.6,CH-WY-H-.8);
    if(ch>1.0){
      slab(cx-cw/2-.12,cx+cw/2+.12,cy-ch/2-.12,cy+ch/2+.12,ZF-.01,ZF+.035,sBronze);
      slab(cx-cw/2-.06,cx+cw/2+.06,cy-ch/2-.06,cy+ch/2+.06,ZF,ZF+.05,sBrass);
      const crest=new T.Mesh(new T.PlaneGeometry(cw,ch),sCrestMat);
      crest.position.set(cx,cy,ZF+.062);root.add(crest);
      // warm glowing header wash above the crest
      box(cw*.6,.04,.12,sBrass,cx,cy+ch/2+.18,ZF+.08);
      box(cw*.52,.02,.05,sGlow,cx,cy+ch/2+.155,ZF+.09);
    }
  }
  // Brushed-brass frame trim & subtle glow strip below the existing WASHROOMS sign
  {
    const sz=ZB+(GAL?GAL+.32:.02);
    box(3.16,.88,.04,sBrass,(SL+SR)/2,TOP+3.3,sz-.025);
    box(2.9,.03,.05,sGlow,(SL+SR)/2,TOP+2.85,sz);
  }
  sign('WASHROOMS \u2193',3,.75,(SL+SR)/2,TOP+3.3,ZB+(GAL?GAL+.32:.02),0);

  // ---- passage (luxury framed walls, brass skirting & glowing ceiling cove) ----
  chess(PX,SR,ZM,ZF);
  if(SIDE){slab(SL-.3,WX,WY,WY+H,ZM-.2,ZM,sWallMat);slab(WX+2,SR,WY,WY+H,ZM-.2,ZM,sWallMat);slab(WX,WX+2,WY+2.6,WY+H,ZM-.2,ZM,sWallMat)}
  else slab(SL-.3,SR,WY,WY+H,ZM-.2,ZM,sWallMat);
  // gold skirting, waist rail & glowing ceiling cove inside the passage (split around the open women's doorway!)
  [[.07,.14,sBrass],[1.24,.045,sBrass],[H-.14,.1,sBrass],[H-.22,.035,sGlow]].forEach(([y,h,m])=>{
    if(SIDE&&y<2.6){
      slab(PX,WX,WY+y-h/2,WY+y+h/2,ZM,ZM+.03,m);
      slab(WX+2,SR,WY+y-h/2,WY+y+h/2,ZM,ZM+.03,m);
    }else slab(PX,SR,WY+y-h/2,WY+y+h/2,ZM,ZM+.03,m);
    slab(SR-.03,SR,WY+y-h/2,WY+y+h/2,ZM,ZF,m);
  });
  // decorative framed Art-Deco panel & sconce on the passage right wall (SR)
  {
    const pz=(ZM+ZF)/2;
    slab(SR-.05,SR-.015,WY+1.38,WY+2.72,pz-.75,pz+.75,sBronze);
    slab(SR-.065,SR-.04,WY+1.44,WY+2.66,pz-.69,pz+.69,sBrass);
    const pArt=new T.Mesh(new T.PlaneGeometry(1.24,1.08),sCrestMat);
    pArt.position.set(SR-.072,WY+2.05,pz);pArt.rotation.y=-Math.PI/2;root.add(pArt);
    sSconce(SR-.05,WY+2.05,pz-1.05,-1);sSconce(SR-.05,WY+2.05,pz+1.05,-1);
  }
  slab(PX,SR,WY+H,WY+H+.2,ZM,ZF,ceilM);
  // bronze & glowing coffered ceiling trim in the passage
  slab(PX+.25,SR-.25,WY+H-.04,WY+H,ZM+.25,ZM+.35,sBrass);
  slab(PX+.25,SR-.25,WY+H-.04,WY+H,ZF-.35,ZF-.25,sBrass);
  slab(PX+.32,SR-.32,WY+H-.02,WY+H,ZM+.35,ZM+.41,sGlow);
  slab(PX+.32,SR-.32,WY+H-.02,WY+H,ZF-.41,ZF-.35,sGlow);
  if(!SIDE)slab(PX-.2,PX,WY,WY+H,ZM,ZF,sWallMat);
  lamp((SL+SR)/2,ZF-2);if(!SIDE)lamp(SL-3.6,ZF-2);
  const plx=SIDE?SR-.4:PX+.35,plz=SIDE?ZM+.4:ZF-2;
  cyl(.26,.2,.55,brass,plx,WY+.275,plz);
  [[0,.95,0,.34],[.12,1.25,.1,.24],[-.06,1.42,-.12,.2]].forEach(([dx,y,dz,r])=>{const q=new T.Mesh(new T.SphereGeometry(r,12,10),leafM);q.position.set(plx+dx,WY+y,plz+dz);root.add(q)});
  add(stop,plx-.35,plx+.3,plz-.35,plz+.35,WY-1,WY+1);
  if(!SIDE){slab(PX,PX+.04,WY+1.9,WY+1.94,ZM,ZF,brass);slab(PX,PX+.04,WY+.02,WY+.14,ZM,ZF,brass)}
  // the doors' walls and names
  if(SIDE){
    sign('MEN WASHROOM',2,.5,PX+.04,WY+3.05,MDZ+DW/2,Math.PI/2);
    sign('WOMEN WASHROOM',2.4,.6,WX+1,WY+3.05,ZM+.02,0);
  }else{
    // the two walls with the doors (door gap x: -32.8 to -30.8)
    [[ZF,ZF+.2],[ZM-.2,ZM]].forEach(([z0,z1])=>{
      slab(RX0,SL-7.4,WY,WY+H,z0,z1,wallM);slab(SL-5.4,SL-.3,WY,WY+H,z0,z1,wallM);
      slab(SL-7.4,SL-5.4,WY+2.6,WY+H,z0,z1,wallM);
    });
    sign('MEN',1.8,.45,SL-6.4,WY+3.05,ZF-.02,Math.PI);
    sign('WOMEN',1.8,.45,SL-6.4,WY+3.05,ZM+.02,0);
  }
  add(walk,SL+.4,SR-.4,ZF-.8,ZB+GAL+1,WY-1,TOP+1);       // stairs, joined to the landing
  add(walk,PX+(SIDE?.1:.4),SR-.4,ZM+.4,ZF-.4,WY-1,WY+1);       // passage

  // ---- the two rooms ----
  const stalls=[],basins=[],mirrors=[];
  // five toilet boxes with western toilets along a side wall; dir 1: the right-hand wall, -1: the left-hand wall
  const boxes=(wall,dir,z0,z1,dp,first=1,endWall=false)=>{
    const at=d=>wall-dir*d,span=(d0,d1)=>[Math.min(at(d0),at(d1)),Math.max(at(d0),at(d1))];
    const fx=at(dp),w=(z1-z0)/5,dw=Math.min(1.15,w-.52);   // dw: door width
    slab(fx-.07,fx+.07,WY+H-.14,WY+H,z0,z1,brass);slab(fx-.075,fx+.075,WY+H-.09,WY+H-.06,z0,z1,lampM);
    for(let i=0;i<5;i++){
      const a=z0+w*i,mz=a+w/2;   // commode in the middle of its box
      if(i||endWall){const [p,q]=span(0,dp);slab(p,q,WY,WY+H,a-.04,a+.04,wood);add(stop,p,q,a-.04,a+.04,WY-1,WY+1)}
      [[a,a+.5],[a+.5+dw,a+w]].forEach(([p,q])=>{slab(fx-.04,fx+.04,WY,WY+H,p,q,wood);add(stop,fx-.04,fx+.04,p,q,WY-1,WY+1)});
      const tx=at(.62);
      cyl(.17,.13,.34,white,tx,WY+.17,mz);cyl(.3,.19,.2,white,tx,WY+.44,mz);
      const seat=new T.Mesh(new T.TorusGeometry(.23,.055,8,24),white);seat.position.set(tx,WY+.56,mz);seat.rotation.x=Math.PI/2;root.add(seat);
      cyl(.18,.18,.02,water,tx,WY+.545,mz);
      const lid=box(.06,.5,.46,white,at(.3),WY+.83,mz);lid.rotation.z=-dir*.08;
      box(.02,.18,.26,brass,at(.02),WY+1.45,mz);
      const roll=cyl(.09,.09,.14,white,at(1.3),WY+.8,a+w-.11);roll.rotation.x=Math.PI/2;box(.22,.03,.18,brass,at(1.3),WY+.91,a+w-.11);
      // jet spray on the partition beside the commode: holder, hand spray, hose and wall tap
      const jz=a+w-.095;
      box(.08,.1,.07,steel,at(.72),WY+.86,a+w-.075);
      cyl(.028,.022,.17,steel,at(.72),WY+.92,jz-.02);cyl(.045,.03,.06,white,at(.72),WY+1.03,jz-.02);
      box(.025,.09,.03,brass,at(.76),WY+.94,jz-.02);
      const hose=new T.CatmullRomCurve3([[.72,.84,jz-.02],[.7,.45,jz-.03],[.55,.28,jz-.02],[.4,.42,jz],[.38,.6,a+w-.06]].map(([d,y,z])=>new T.Vector3(at(d),WY+y,z)));
      root.add(new T.Mesh(new T.TubeGeometry(hose,24,.014,6),steel));
      box(.08,.08,.08,brass,at(.38),WY+.6,a+w-.07);
      [a+.5,a+.5+dw].forEach(z=>box(.11,H,.07,brass,fx,WY+H/2,z));
      sign(String(i+first),.3,.2,fx-dir*.06,WY+2.1,a+.27,-dir*Math.PI/2);
      box(.24,.6,.62,white,at(.14),WY+.82,mz);box(.05,.04,.14,steel,at(.14),WY+1.14,mz);
      add(stop,...span(0,.95),mz-.32,mz+.32,WY-1,WY+1);
      stalls.push({x:fx,z:a+.5,len:dw,cz:a+.5+dw/2,swing:-dir*Math.PI/2,wall,dir,a,b:a+w});
    }
  };
  // two wash basins with taps and mirrors, and a hand dryer, on a wall; into: which way the wall faces
  const basinWall=(wz,into,xs,dx)=>{
    xs.forEach(x=>{
      const bz=wz+into*.3;
      basins.push({x,wz,z:bz});
      box(1.4,.56,.4,wood,x,WY+.45,wz+into*.22);box(1.42,.05,.42,brass,x,WY+.15,wz+into*.22);
      [-.35,.35].forEach(d=>{box(.6,.42,.02,wood,x+d,WY+.46,wz+into*.43);box(.2,.025,.03,brass,x+d,WY+.6,wz+into*.45)});
      box(1.44,1.24,.02,lampM,x,WY+1.95,wz+into*.012);                     // warm light round the mirror
      cyl(.07,.045,.2,brass,x-.57,WY+1.01,bz);
      [[0,.24,0],[-.06,.19,.03],[.06,.2,-.03]].forEach(([dx,dy,dz])=>{const f=new T.Mesh(new T.SphereGeometry(.05,10,8),soap);f.position.set(x-.57+dx,WY+1.02+dy,bz+dz);root.add(f);box(.012,dy-.06,.012,leafM,x-.57+dx,WY+1.08+(dy-.06)/2,bz+dz)});
      [0,.07].forEach(y=>box(.26,.065,.2,white,x+.34,WY+.945+y,bz+into*.14));
      box(1.5,.1,.6,stone,x,WY+.86,bz);box(1.52,.04,.62,brass,x,WY+.79,bz);
      cyl(.05,.05,.18,soap,x+.55,WY+1,bz-into*.08);box(.03,.07,.03,brass,x+.55,WY+1.12,bz-into*.08);
      box(1.1,.04,.04,lampM,x,WY+2.56,wz+into*.05);box(.14,.82,.14,steel,x,WY+.41,wz+into*.1);
      cyl(.3,.2,.18,white,x,WY+.99,bz);cyl(.23,.23,.02,water,x,WY+1.075,bz);
      cyl(.028,.028,.3,steel,x,WY+1.06,wz+into*.07);box(.05,.05,.26,steel,x,WY+1.23,wz+into*.18);
      box(1.3,1.1,.04,brass,x,WY+1.95,wz+into*.02);
      {
        const mMat=new T.MeshBasicMaterial({color:0xc8d2dc});
        const mir=new T.Mesh(new T.PlaneGeometry(1.18,.98),mMat);
        mir.position.set(x,WY+1.95,wz+into*.052);
        if(into<0)mir.rotation.y=Math.PI;
        mir.userData={idleMat:mMat};
        root.add(mir);mirrors.push(mir);
      }
      add(stop,x-.75,x+.75,Math.min(wz,wz+into*.62),Math.max(wz,wz+into*.62),WY-1,WY+1);
    });
    // a wall-mounted hand dryer beside the wash basins
    {const x=dx;
     box(.5,.56,.24,white,x,WY+1.38,wz+into*.12);box(.52,.08,.26,steel,x,WY+1.68,wz+into*.13);
     box(.3,.07,.16,steel,x,WY+1.07,wz+into*.13);box(.12,.04,.01,water,x,WY+1.5,wz+into*.246);
     box(.36,.46,.14,steel,x+.62,WY+1.4,wz+into*.07);box(.22,.1,.02,white,x+.62,WY+1.15,wz+into*.1);
     cyl(.2,.17,.6,steel,x+.95,WY+.3,wz+into*.26);cyl(.21,.21,.04,brass,x+.95,WY+.62,wz+into*.26);
     add(stop,x-.28,x+1.17,Math.min(wz,wz+into*.48),Math.max(wz,wz+into*.48),WY-1,WY+1);
     sign('HAND DRYER',.8,.2,x,WY+1.9,wz+into*.02,into<0?Math.PI:0);}
  };
  const room=(z0,z1,men)=>{
    const zm=(z0+z1)/2;
    chess(RX0,RX1,z0,z1);
    slab(RX0,RX1,WY+H,WY+H+.2,z0,z1,ceilM);
    slab(RX0-.2,RX0,WY,WY+H,z0,z1,lux);slab(RX1,RX1+.1,WY,WY+H,z0,z1,lux);
    const far=men?z1:z0-.2;slab(RX0,RX1,WY,WY+H,far,far+.2,lux);
    // gold skirting, waist line and crown round the room, and a warm light strip under the ceiling
    [[.06,.12,brass],[1.28,.04,brass],[H-.16,.1,brass],[H-.28,.04,lampM]].forEach(([y,h,m])=>{
      const back=men?z1:z0;slab(RX0,RX1,WY+y-h/2,WY+y+h/2,back-(men?.03:0),back+(men?0:.03),m);
      slab(RX0,RX0+.03,WY+y-h/2,WY+y+h/2,z0,z1,m);slab(RX1-.03,RX1,WY+y-h/2,WY+y+h/2,z0,z1,m);
    });
    // round ceiling downlights with gold rings
    for(let x=RX0+2;x<RX1-1;x+=3.2)[zm-4,zm,zm+4].forEach(z=>{cyl(.17,.17,.03,lampM,x,WY+H-.015,z);cyl(.22,.22,.02,brass,x,WY+H-.008,z)});
    [SL-12.6,SL-5.6].forEach(x=>{lamp(x,zm-2.5);lamp(x,zm+2.5)});
    add(walk,RX0+.4,RX1-.4,z0+.4,z1-.4,WY-1,WY+1);
    const near=men?z0:z1;add(walk,SL-7,SL-5.8,near-.8,near+.8,WY-1,WY+1);

    basinWall(men?z1:z0,men?-1:1,[SL-11.2,SL-8],SL-6.2);
    boxes(RX1,1,z0,z1,2.4);
    if(!men)boxes(RX0,-1,z0,z1,2.4);   // women: five more on the other side
    // men: ten wall-mounted bowl urinals on the wall opposite the boxes
    if(men)for(let i=0;i<10;i++){
      const step=(z1-z0)/10,mz=z0+step*(i+.5);
      const bowl=new T.Mesh(new T.SphereGeometry(.3,18,12,0,Math.PI*2,Math.PI/2,Math.PI/2),white);
      bowl.position.set(RX0+.24,WY+.95,mz);bowl.scale.set(.85,1.3,1);root.add(bowl);
      const rim=new T.Mesh(new T.TorusGeometry(.28,.04,8,24),white);rim.position.set(RX0+.24,WY+.95,mz);rim.rotation.x=Math.PI/2;rim.scale.set(.85,1,1);root.add(rim);
      box(.08,.75,.62,white,RX0+.04,WY+1.2,mz);
      cyl(.025,.025,.3,steel,RX0+.1,WY+1.7,mz);
      box(.03,.2,.16,steel,RX0+.02,WY+1.92,mz);box(.02,.05,.05,dark,RX0+.04,WY+1.92,mz);cyl(.07,.07,.015,dark,RX0+.24,WY+.63,mz);
      if(i){box(.55,1.1,.05,stone,RX0+.28,WY+1.15,z0+step*i);box(.57,.04,.07,brass,RX0+.28,WY+1.72,z0+step*i)}
    }
    if(men)add(stop,RX0,RX0+.5,z0,z1,WY-1,WY+1);
  };
  // ---- the halls ----
  // the common parts: chess floor, ceiling, gold lines, downlights
  // premium details (looks only: nothing here blocks walking)
  const frame=(x0,x1,z0,z1,y0,y1,t,m)=>{slab(x0,x1,y0,y1,z0,z0+t,m);slab(x0,x1,y0,y1,z1-t,z1,m);slab(x0,x0+t,y0,y1,z0+t,z1-t,m);slab(x1-t,x1,y0,y1,z0+t,z1-t,m)};
  const chandelier=(x,z)=>{
    cyl(.02,.02,.3,brass,x,WY+H-.15,z);cyl(.16,.16,.04,brass,x,WY+H-.02,z);
    [[.42,.34,12],[.24,.48,8]].forEach(([r,d,n])=>{
      const ring=new T.Mesh(new T.TorusGeometry(r,.022,8,32),brass);ring.position.set(x,WY+H-d,z);ring.rotation.x=Math.PI/2;root.add(ring);
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=new T.Mesh(new T.OctahedronGeometry(.045),lampM);c.position.set(x+Math.cos(a)*r,WY+H-d-.09,z+Math.sin(a)*r);c.scale.y=1.8;root.add(c)}
    });
    const drop=new T.Mesh(new T.OctahedronGeometry(.1),lampM);drop.position.set(x,WY+H-.55,z);drop.scale.y=1.5;root.add(drop);
  };
  const shell=(x0,x1,z0,z1)=>{
    frame(x0+.25,x1-.25,z0+.25,z1-.25,WY,WY+.008,.07,brass);
    frame(x0+.6,x1-.6,z0+.6,z1-.6,WY+H-.04,WY+H,.08,brass);frame(x0+.72,x1-.72,z0+.72,z1-.72,WY+H-.02,WY+H,.05,lampM);
    chess(x0,x1,z0,z1);
    slab(x0,x1,WY+H,WY+H+.2,z0,z1,ceilM);
    for(let x=x0+1.6;x<x1-1;x+=3.2)for(let z=z0+2.4;z<z1-1;z+=4.5){cyl(.17,.17,.03,lampM,x,WY+H-.015,z);cyl(.22,.22,.02,brass,x,WY+H-.008,z)}
    add(walk,x0+.4,x1-.4,z0+.4,z1-.4,WY-1,WY+1);
  };
  const gold=(x0,x1,z0,z1)=>[[.06,.12,brass],[1.28,.04,brass],[H-.16,.1,brass],[H-.28,.04,lampM]].forEach(([y,h,m])=>slab(x0,x1,WY+y-h/2,WY+y+h/2,z0,z1,m));
  // outside: a facade bay like the rest of the building (noLo/noHi: that end joins the other washroom)
  const facade=(x0,x1,z0,z1,noLo,noHi)=>{
      const face=mat(0x1b1224,.35),fin=mat(0x3a2b46,.3),glass=mat(0xffc66e,.55);
      const L=x0-.36,A=z0-(noLo?.1:.36),B=z1+(noHi?.1:.36),lo=WY-.5,hi=WY+H+.45;
      slab(L,L+.14,lo,hi,A,B,face);                                              // outer face
      if(!noLo)slab(L,x1,lo,hi,A,A+.14,face);if(!noHi)slab(L,x1,lo,hi,B-.14,B,face);               // both ends
      slab(L,x1,lo,lo+.14,A,B,face);slab(L,x1,hi-.14,hi,A,B,face);               // underside and roof
      [[lo,.16],[hi-.22,.22]].forEach(([y,h])=>{slab(L-.12,L,y,y+h,A-.12,B+.12,brass);slab(L,x1,y,y+h,A-.12,A,brass);slab(L,x1,y,y+h,B,B+.12,brass)});
      const n=5,w=(B-A)/n;
      for(let i=0;i<=n;i++){const z=Math.max(A+.2,Math.min(B-.2,A+w*i));slab(L-.1,L,lo+.16,hi-.22,z-.2,z+.2,fin)}
      for(let i=0;i<n;i++){const z=A+w*(i+.5);   // false windows, warmly lit
        slab(L-.03,L,WY+.7,WY+2.9,z-.65,z+.65,brass);slab(L-.045,L-.03,WY+.78,WY+2.82,z-.57,z+.57,glass);
        slab(L-.06,L-.045,WY+.78,WY+2.82,z-.025,z+.025,brass);slab(L-.06,L-.045,WY+2.2,WY+2.25,z-.57,z+.57,brass);
      }
      for(let z=A+1.5;z<B-1;z+=3.5){slab(L,x1,lo-.03,lo,z-.04,z+.04,brass);slab(x1-.5,x1,lo-.6,lo,z-.15,z+.15,fin)}   // soffit ribs and brackets
      // columns and arches down to the ground at the outer edge, so it reads as a grand portico
      const zs=[A+.35,(A+B)/2,B-.35],cx=L+.35;
      zs.forEach(z=>{slab(cx-.3,cx+.3,0,lo,z-.3,z+.3,fin);slab(cx-.45,cx+.45,0,.5,z-.45,z+.45,face);
        slab(cx-.42,cx+.42,.5,.62,z-.42,z+.42,brass);slab(cx-.42,cx+.42,lo-.22,lo,z-.42,z+.42,brass);
        add(stop,cx-.45,cx+.45,z-.45,z+.45,-1,3)});
      zs.slice(1).forEach((z,i)=>{const r=(z-zs[i])/2-.3,rise=Math.min(r,lo*.4);
        const arch=new T.Mesh(new T.TorusGeometry(r,.12,8,32,Math.PI),brass);arch.position.set(cx,lo-rise-.12,(z+zs[i])/2);arch.rotation.y=Math.PI/2;arch.scale.y=rise/r;root.add(arch)});
  };
  // men: behind the outer wall of the building, on the left of the stairs
  const mensHall=()=>{
    const [x0,x1,z0,z1]=[MX0,MX1,MZ0,MZ1];
    shell(x0,x1,z0,z1);
    facade(x0,x1,z0,z1,true,false);
    chess(x1,PX,MDZ,MDZ+DW);                                   // floor of the doorway through the thick wall
    // line both sides of the doorway: the wall and the gold trim ended on the same surface there and flickered
    [[MDZ,MDZ+.008],[MDZ+DW-.008,MDZ+DW]].forEach(([a,b])=>slab(MX1,PX,WY+.005,WY+2.66,a,b,mat(0x30243a,.25)));
    slab(x0-.2,x0,WY,WY+H,z0,z1,lux);slab(x0,x1,WY,WY+H,z0-.2,z0,lux);slab(x0,x1,WY,WY+H,z1,z1+.2,lux);
    slab(x1-.03,x1,WY,WY+H,z0,MDZ,lux);slab(x1-.03,x1,WY,WY+H,MDZ+DW,z1,lux);slab(x1-.03,x1,WY+2.6,WY+H,MDZ,MDZ+DW,lux);
    gold(x0,x0+.03,z0,z1);gold(x0,x1,z1-.03,z1);

    // ---- Luxury Art-Deco materials & high-res procedural graphics (Men's lounge only) ----
    const mBrass=new T.MeshStandardMaterial({color:0xe4bc62,emissive:0x6e4f16,emissiveIntensity:.52,metalness:.68,roughness:.22});
    const mBronze=new T.MeshStandardMaterial({color:0x5e4219,emissive:0x2c1e08,emissiveIntensity:.35,metalness:.55,roughness:.38});
    const mGlow=new T.MeshBasicMaterial({color:0xffe9ba});
    const mCyan=new T.MeshBasicMaterial({color:0x8be4ff});
    // High-res Nero Marquina black-and-gold marble canvas texture
    const mMarble=(rx=2,ry=1)=>{
      const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
      const bg=g.createLinearGradient(0,0,512,512);
      bg.addColorStop(0,'#0e0d12');bg.addColorStop(.5,'#191620');bg.addColorStop(1,'#0b0a0e');
      g.fillStyle=bg;g.fillRect(0,0,512,512);
      [['rgba(225,215,195,.22)',18,1.1],['rgba(218,176,84,.42)',10,1.6],['rgba(250,224,148,.28)',6,0.9]].forEach(([col,cnt,lw])=>{
        g.strokeStyle=col;
        for(let i=0;i<cnt;i++){
          let vx=Math.random()*512,vy=Math.random()*512;g.lineWidth=lw*(.6+Math.random()*1.1);
          g.beginPath();g.moveTo(vx,vy);
          for(let k=0;k<12;k++){vx+=(Math.random()-.32)*58;vy+=(Math.random()-.38)*52;g.lineTo(vx,vy)}
          g.stroke();
        }
      });
      const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;
      return new T.MeshStandardMaterial({map:t,emissive:0x1b1510,emissiveIntensity:.28,roughness:.2,metalness:.25});
    };
    const mMarbleWall=mMarble(3,1),mMarbleDiv=mMarble(1,1);
    // Bespoke Art-Deco wall mural artwork generator (3 distinct themes)
    const mArtwork=(kind)=>{
      const c=document.createElement('canvas');c.width=512;c.height=768;const g=c.getContext('2d');
      const bg=g.createLinearGradient(0,0,0,768);
      if(kind===0){bg.addColorStop(0,'#1b0f26');bg.addColorStop(1,'#0b0610')}
      else if(kind===1){bg.addColorStop(0,'#0c2a24');bg.addColorStop(1,'#071713')}
      else{bg.addColorStop(0,'#13142c');bg.addColorStop(1,'#090915')}
      g.fillStyle=bg;g.fillRect(0,0,512,768);
      g.strokeStyle='#e3ba5f';g.lineWidth=8;g.strokeRect(22,22,468,724);
      g.strokeStyle='rgba(227,186,95,.55)';g.lineWidth=3;g.strokeRect(38,38,436,692);
      [[22,22,1,1],[490,22,-1,1],[22,746,1,-1],[490,746,-1,-1]].forEach(([px,py,sx,sy])=>{
        g.fillStyle='#e3ba5f';g.fillRect(px,py,sx*34,sy*12);g.fillRect(px,py,sx*12,sy*34);
      });
      if(kind===0){
        g.save();g.translate(256,360);
        for(let i=0;i<24;i++){
          const a=i/24*Math.PI*2;g.strokeStyle=i%2?'rgba(235,192,98,.48)':'rgba(255,228,158,.22)';
          g.lineWidth=i%2?5:2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*260,Math.sin(a)*260);g.stroke();
        }
        g.fillStyle='#0f0916';g.beginPath();g.arc(0,0,92,0,Math.PI*2);g.fill();
        g.strokeStyle='#e8c068';g.lineWidth=7;g.beginPath();g.arc(0,0,92,0,Math.PI*2);g.stroke();
        g.strokeStyle='#f7dc92';g.lineWidth=2.5;g.beginPath();g.arc(0,0,76,0,Math.PI*2);g.stroke();
        g.fillStyle='#f3cf7a';g.beginPath();
        for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/2,r=i%2?26:62;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
        g.closePath();g.fill();g.restore();
      }else if(kind===1){
        g.strokeStyle='#e6be66';
        for(let r=210;r>=70;r-=28){
          g.lineWidth=r===210?7:3;
          g.beginPath();g.arc(256,410,r,Math.PI,0);g.stroke();
          g.beginPath();g.moveTo(256-r,410);g.lineTo(256-r,580);g.moveTo(256+r,410);g.lineTo(256+r,580);g.stroke();
        }
        g.save();g.translate(256,195);
        for(let i=-4;i<=4;i++){
          const a=i*.22-Math.PI/2;g.strokeStyle='#f2cf7e';g.lineWidth=4;
          g.beginPath();g.moveTo(0,30);g.lineTo(Math.cos(a)*105,Math.sin(a)*105);g.stroke();
          g.fillStyle='#ffe8b3';g.beginPath();g.arc(Math.cos(a)*112,Math.sin(a)*112,5,0,Math.PI*2);g.fill();
        }
        g.restore();
        g.fillStyle='#e6be66';g.beginPath();g.moveTo(256,330);g.lineTo(318,410);g.lineTo(256,490);g.lineTo(194,410);g.closePath();g.fill();
        g.fillStyle='#0c2a24';g.beginPath();g.moveTo(256,350);g.lineTo(300,410);g.lineTo(256,470);g.lineTo(212,410);g.closePath();g.fill();
      }else{
        // Architectural Art-Deco stacked golden diamonds & crisp chevron pillars
        g.save();g.translate(256,384);
        // concentric vertical hexagon/diamond rings
        [170,132,94].forEach((r,idx)=>{
          g.strokeStyle=idx===0?'#e8c068':'rgba(232,190,94,.62)';
          g.lineWidth=idx===0?7:3.5;
          g.beginPath();g.moveTo(0,-r*1.28);g.lineTo(r*.88,0);g.lineTo(0,r*1.28);g.lineTo(-r*.88,0);g.closePath();g.stroke();
        });
        // subtle symmetrical Art-Deco wing chevrons
        [-1,1].forEach(s=>{
          for(let k=0;k<3;k++){
            const y=-90+k*90;
            g.strokeStyle='#f0cb72';g.lineWidth=4;
            g.beginPath();g.moveTo(s*152,y-22);g.lineTo(s*112,y);g.lineTo(s*152,y+22);g.stroke();
          }
        });
        // solid inner brushed-gold geometric diamond core
        g.fillStyle='#e8c068';
        g.beginPath();g.moveTo(0,-54);g.lineTo(38,0);g.lineTo(0,54);g.lineTo(-38,0);g.closePath();g.fill();
        g.fillStyle='#101226';
        g.beginPath();g.moveTo(0,-34);g.lineTo(22,0);g.lineTo(0,34);g.lineTo(-22,0);g.closePath();g.fill();
        g.fillStyle='#ffe8b3';g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.fill();
        g.restore();
      }
      const t=new T.CanvasTexture(c);t.anisotropy=4;
      return new T.MeshBasicMaterial({map:t});
    };
    // Bespoke grand Art-Deco floor medallion texture
    const mMedallion=(()=>{
      const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
      g.clearRect(0,0,1024,1024);
      g.translate(512,512);
      g.fillStyle='#100c14';g.beginPath();g.arc(0,0,490,0,Math.PI*2);g.fill();
      g.strokeStyle='#e0b458';g.lineWidth=22;g.beginPath();g.arc(0,0,478,0,Math.PI*2);g.stroke();
      g.strokeStyle='#f6da92';g.lineWidth=6;g.beginPath();g.arc(0,0,446,0,Math.PI*2);g.stroke();
      for(let i=0;i<16;i++){
        const a0=i/16*Math.PI*2,a1=(i+1)/16*Math.PI*2;
        g.fillStyle=i%2?'#0f3b32':'#efe6d4';
        g.beginPath();g.moveTo(Math.cos(a0)*290,Math.sin(a0)*290);g.arc(0,0,430,a0,a1);
        g.lineTo(Math.cos(a1)*290,Math.sin(a1)*290);g.arc(0,0,290,a1,a0,true);g.closePath();g.fill();
        g.strokeStyle='#d6ab4d';g.lineWidth=4;g.stroke();
      }
      g.fillStyle='#120d17';g.beginPath();g.arc(0,0,286,0,Math.PI*2);g.fill();
      for(let i=0;i<16;i++){
        const a=i/16*Math.PI*2;
        const r=i%2?155:270;
        g.fillStyle=i%4===0?'#f4d07c':i%2?'#9d7830':'#d9ae52';
        g.beginPath();g.moveTo(0,0);
        g.lineTo(Math.cos(a-.14)*58,Math.sin(a-.14)*58);
        g.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        g.lineTo(Math.cos(a+.14)*58,Math.sin(a+.14)*58);
        g.closePath();g.fill();
      }
      g.fillStyle='#0c0910';g.beginPath();g.arc(0,0,76,0,Math.PI*2);g.fill();
      g.strokeStyle='#f5d88e';g.lineWidth=8;g.stroke();
      // 8-point geometric compass diamond core
      g.fillStyle='#f5d88e';g.beginPath();
      for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,r=i%2?22:54;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
      g.closePath();g.fill();
      g.fillStyle='#0f3b32';g.beginPath();g.moveTo(0,-20);g.lineTo(20,0);g.lineTo(0,20);g.lineTo(-20,0);g.closePath();g.fill();
      g.fillStyle='#ffe8b3';g.beginPath();g.arc(0,0,7,0,Math.PI*2);g.fill();
      const t=new T.CanvasTexture(c);t.anisotropy=4;
      return new T.MeshBasicMaterial({map:t,transparent:true});
    })();
    // Grand Art-Deco floor medallion + inlaid gold walkway runner lines (flush, non-blocking)
    {
      const med=new T.Mesh(new T.CircleGeometry(1.75,48),mMedallion);
      med.rotation.x=-Math.PI/2;med.position.set(x0+6.6,WY+.006,z0+7.0);root.add(med);
      const rRing=new T.Mesh(new T.TorusGeometry(1.78,.018,8,64),mBrass);
      rRing.rotation.x=Math.PI/2;rRing.position.set(x0+6.6,WY+.006,z0+7.0);root.add(rRing);
      [-.85,.85].forEach(off=>slab(x0+8.3,x1-.1,WY,WY+.006,MDZ+DW/2+off-.025,MDZ+DW/2+off+.025,mBrass));
    }

    // ---- Coffered luxury ceiling beams & glowing chandelier ceiling rosettes ----
    [x0+3.2,x0+6.2,x0+9.2].forEach(x=>slab(x-.08,x+.08,WY+H-.1,WY+H,z0+.6,z1-.6,mBronze));
    [z0+4.5,z0+7.0,z0+9.5].forEach(z=>slab(x0+.6,x1-.6,WY+H-.1,WY+H,z-.08,z+.08,mBronze));
    [x0+4,x0+8.5].forEach(x=>{lamp(x,z0+4.5);lamp(x,z0+9.5)});
    add(walk,x1-.8,PX+.8,MDZ+.3,MDZ+DW-.3,WY-1,WY+1);
    [z0+4.5,z0+9.5].forEach(z=>{
      chandelier(x0+6.2,z);
      const ros=new T.Mesh(new T.CylinderGeometry(.72,.78,.025,24),mBronze);ros.position.set(x0+6.2,WY+H-.015,z);root.add(ros);
      const rr=new T.Mesh(new T.TorusGeometry(.74,.02,8,32),mBrass);rr.rotation.x=Math.PI/2;rr.position.set(x0+6.2,WY+H-.025,z);root.add(rr);
      const gl=new T.Mesh(new T.TorusGeometry(.55,.012,6,32),mGlow);gl.rotation.x=Math.PI/2;gl.position.set(x0+6.2,WY+H-.028,z);root.add(gl);
    });

    // ---- 3 Framed Art-Deco graphic murals on the door wall with museum picture lights ----
    [5.6,8.6,11.6].forEach((d,idx)=>{const z=z0+d;
      slab(x1-.06,x1-.03,WY+1.38,WY+3.02,z-.98,z+.98,mBronze);
      slab(x1-.075,x1-.055,WY+1.44,WY+2.96,z-.92,z+.92,mBrass);
      const art=new T.Mesh(new T.PlaneGeometry(1.72,1.4),mArtwork(idx));
      art.position.set(x1-.08,WY+2.2,z);art.rotation.y=-Math.PI/2;root.add(art);
      box(.14,.04,.72,mBrass,x1-.12,WY+3.12,z);
      box(.06,.02,.64,mGlow,x1-.13,WY+3.095,z);
      box(.08,.04,.04,mBronze,x1-.06,WY+3.12,z-.25);box(.08,.04,.04,mBronze,x1-.06,WY+3.12,z+.25);
    });

    // ---- Booth soffit crown & diamond motifs above stall entrances ----
    {
      slab(x0+2.94,x0+3.08,WY+H-.42,WY+H-.18,z0,z1,mMarbleDiv);
      slab(x0+2.92,x0+3.1,WY+H-.44,WY+H-.4,z0,z1,mBrass);
      slab(x0+2.92,x0+3.1,WY+H-.2,WY+H-.16,z0,z1,mBrass);
      const bw=(z1-z0)/5;
      for(let i=0;i<5;i++){
        const dm=new T.Mesh(new T.OctahedronGeometry(.07),mBrass);
        dm.scale.set(.25,1.25,1.25);dm.position.set(x0+3.11,WY+H-.3,z0+bw*(i+.5));root.add(dm);
        const dot=new T.Mesh(new T.SphereGeometry(.025,8,8),mGlow);
        dot.position.set(x0+3.12,WY+H-.3,z0+bw*(i+.5));root.add(dot);
      }
    }

    // ---- Luxury Nero Marquina backlit vanity feature wall (z = z0) ----
    {
      slab(x0+3.3,x1-.3,WY+.15,WY+3.18,z0+.005,z0+.032,mMarbleWall);
      slab(x0+3.28,x1-.28,WY+3.16,WY+3.22,z0+.005,z0+.055,mBrass);
      slab(x0+3.28,x1-.28,WY+3.12,WY+3.16,z0+.005,z0+.045,mGlow);
      [x0+3.55,x0+5.95,x0+8.85,x0+11.4].forEach(px=>{
        box(.1,2.9,.055,mBronze,px,WY+1.65,z0+.04);
        box(.05,2.85,.075,mBrass,px,WY+1.65,z0+.05);
        box(.025,.65,.04,mGlow,px,WY+1.95,z0+.08);
        box(.06,.04,.06,mBrass,px,WY+2.29,z0+.075);box(.06,.04,.06,mBrass,px,WY+1.61,z0+.075);
      });
    }
    boxes(x0,-1,z0,z1,3);
    basinWall(z0,1,[x0+4.5,x0+7.4],x0+9.9);

    // ---- Luxury Nero Marquina backlit urinal wall (z = z1) & framed dividers ----
    const u0=x0+3,step=(x1-.4-u0)/10;
    {
      const ux0=u0+step-.1,ux1=x1-.22;
      slab(ux0,ux1,WY+.22,WY+3.02,z1-.035,z1-.005,mMarbleWall);
      slab(ux0-.04,ux1+.04,WY+3.0,WY+3.08,z1-.055,z1-.005,mBrass);
      slab(ux0,ux1,WY+2.96,WY+3.0,z1-.045,z1-.01,mGlow);
      slab(ux0-.04,ux1+.04,WY+.16,WY+.23,z1-.055,z1-.005,mBrass);
      slab(ux0,ux1,WY+.23,WY+.26,z1-.045,z1-.01,mGlow);
      slab(ux0,ux1,WY+1.74,WY+1.81,z1-.18,z1-.02,mBronze);
      slab(ux0,ux1,WY+1.805,WY+1.835,z1-.19,z1-.02,mBrass);
    }
    for(let i=1;i<10;i++){
      const mx=u0+step*(i+.5);
      const bowl=new T.Mesh(new T.SphereGeometry(.3,18,12,0,Math.PI*2,Math.PI/2,Math.PI/2),white);
      bowl.position.set(mx,WY+.95,z1-.24);bowl.scale.set(.85,1.3,.85);root.add(bowl);
      const rim=new T.Mesh(new T.TorusGeometry(.24,.035,8,24),white);rim.position.set(mx,WY+.95,z1-.24);rim.rotation.x=Math.PI/2;root.add(rim);
      box(.54,.75,.08,white,mx,WY+1.2,z1-.04);cyl(.025,.025,.3,steel,mx,WY+1.7,z1-.1);
      box(.18,.22,.035,mBrass,mx,WY+1.94,z1-.03);
      const sen=new T.Mesh(new T.TorusGeometry(.038,.008,6,20),mCyan);
      sen.position.set(mx,WY+1.94,z1-.05);root.add(sen);
      cyl(.07,.07,.015,dark,mx,WY+.63,z1-.24);
      if(i>1){
        const dx=u0+step*i;
        box(.055,1.16,.58,mMarbleDiv,dx,WY+1.16,z1-.29);
        box(.075,.04,.6,mBrass,dx,WY+1.74,z1-.29);
        box(.075,.04,.6,mBrass,dx,WY+.58,z1-.29);
        box(.072,1.16,.03,mBrass,dx,WY+1.16,z1-.58);
        box(.076,.92,.015,mGlow,dx,WY+1.16,z1-.592);
      }
    }
    add(stop,u0+step,x1-.4,z1-.55,z1,WY-1,WY+1);
  };
  // women: behind the facing wall (on the Dress Circle level this is under the Balcony entrance stairs)
  const womensHall=()=>{
    const [x0,x1,z0,z1]=[MX0,FX1,FZ0,ZM-.2];   // as far out as the men's hall
    facade(x0,MX1,z0,z1,false,true);
    slab(x0,SL-.3,WY,WY+H,z1,z1+.17,lux);
    shell(x0,x1,z0,z1);
    slab(x0-.1,x0,WY,WY+H,z0,z1,lux);slab(x1,x1+.1,WY,WY+H,z0,z1,lux);slab(x0,x1,WY,WY+H,z0-.2,z0,lux);
    slab(x0,WX,WY,WY+H,z1-.03,z1,lux);slab(WX+2,x1,WY,WY+H,z1-.03,z1,lux);slab(WX,WX+2,WY+2.6,WY+H,z1-.03,z1,lux);
    gold(x0,x0+.03,z0,z1);gold(x1-.03,x1,z0,z1);

    // ---- Luxury Rose-Champagne Art-Deco materials & high-res graphics (Women's lounge only) ----
    const wGold=new T.MeshStandardMaterial({color:0xefc482,emissive:0x784a1e,emissiveIntensity:.52,metalness:.65,roughness:.22});
    const wBronze=new T.MeshStandardMaterial({color:0x704538,emissive:0x361e18,emissiveIntensity:.35,metalness:.5,roughness:.36});
    const wGlow=new T.MeshBasicMaterial({color:0xfff0e0});
    // High-res Calacatta Rose & Pearl ivory marble texture
    const wMarble=(rx=2,ry=1)=>{
      const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
      const bg=g.createLinearGradient(0,0,512,512);
      bg.addColorStop(0,'#faf4ef');bg.addColorStop(.5,'#f3e6df');bg.addColorStop(1,'#f8f1eb');
      g.fillStyle=bg;g.fillRect(0,0,512,512);
      [['rgba(195,140,128,.28)',16,1.3],['rgba(218,170,96,.38)',11,1.5],['rgba(150,115,125,.20)',8,1.0]].forEach(([col,cnt,lw])=>{
        g.strokeStyle=col;
        for(let i=0;i<cnt;i++){
          let vx=Math.random()*512,vy=Math.random()*512;g.lineWidth=lw*(.6+Math.random()*1.1);
          g.beginPath();g.moveTo(vx,vy);
          for(let k=0;k<12;k++){vx+=(Math.random()-.3)*54;vy+=(Math.random()-.35)*48;g.lineTo(vx,vy)}
          g.stroke();
        }
      });
      const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;
      return new T.MeshStandardMaterial({map:t,emissive:0x2a1c18,emissiveIntensity:.18,roughness:.2,metalness:.18});
    };
    const wMarbleWall=wMarble(3,1),wMarblePanel=wMarble(1,1);
    // Bespoke Art-Deco Powder Salon mural artwork generator (3 distinct themes)
    const wArtwork=(kind)=>{
      const c=document.createElement('canvas');c.width=512;c.height=768;const g=c.getContext('2d');
      const bg=g.createLinearGradient(0,0,0,768);
      if(kind===0){bg.addColorStop(0,'#3a1628');bg.addColorStop(1,'#190811')}
      else if(kind===1){bg.addColorStop(0,'#2b1a30');bg.addColorStop(1,'#120a16')}
      else{bg.addColorStop(0,'#421d24');bg.addColorStop(1,'#1d0b0f')}
      g.fillStyle=bg;g.fillRect(0,0,512,768);
      // nested rose-gold Art-Deco frames
      g.strokeStyle='#efc482';g.lineWidth=8;g.strokeRect(22,22,468,724);
      g.strokeStyle='rgba(239,196,130,.55)';g.lineWidth=3;g.strokeRect(38,38,436,692);
      [[22,22,1,1],[490,22,-1,1],[22,746,1,-1],[490,746,-1,-1]].forEach(([px,py,sx,sy])=>{
        g.fillStyle='#efc482';g.fillRect(px,py,sx*34,sy*12);g.fillRect(px,py,sx*12,sy*34);
      });
      if(kind===0){
        // Stylized golden lotus flower over champagne sunburst rays
        g.save();g.translate(256,370);
        for(let i=0;i<24;i++){
          const a=i/24*Math.PI*2;g.strokeStyle=i%2?'rgba(244,200,145,.38)':'rgba(255,232,210,.18)';
          g.lineWidth=i%2?4:2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*235,Math.sin(a)*235);g.stroke();
        }
        for(let i=-3;i<=3;i++){
          const a=i*.28-Math.PI/2,len=145-Math.abs(i)*14;
          g.save();g.rotate(a+Math.PI/2);
          g.fillStyle=i===0?'#f6d4a0':Math.abs(i)%2?'#d6948a':'#e8b882';
          g.beginPath();g.moveTo(0,22);g.quadraticCurveTo(36,-len*.5,0,-len);g.quadraticCurveTo(-36,-len*.5,0,22);g.fill();
          g.strokeStyle='#fff0dc';g.lineWidth=2;g.stroke();g.restore();
        }
        g.fillStyle='#fff2df';g.beginPath();g.arc(0,18,16,0,Math.PI*2);g.fill();
        g.restore();
      }else if(kind===1){
        // Graceful Art-Deco geometric fan & pearl crown
        g.strokeStyle='#efc482';
        for(let r=210;r>=65;r-=28){
          g.lineWidth=r===210?7:3;
          g.beginPath();g.arc(256,425,r,Math.PI,0);g.stroke();
        }
        g.save();g.translate(256,425);
        for(let i=-6;i<=6;i++){
          const a=i*.18-Math.PI/2;
          g.strokeStyle='rgba(248,214,174,.65)';g.lineWidth=3;
          g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*205,Math.sin(a)*205);g.stroke();
          g.fillStyle=i%2?'#f7dec4':'#df988f';g.beginPath();g.arc(Math.cos(a)*210,Math.sin(a)*210,7,0,Math.PI*2);g.fill();
        }
        g.restore();
        g.fillStyle='#efc482';g.beginPath();g.moveTo(256,375);g.lineTo(312,445);g.lineTo(256,515);g.lineTo(200,445);g.closePath();g.fill();
        g.fillStyle='#2b1a30';g.beginPath();g.moveTo(256,395);g.lineTo(294,445);g.lineTo(256,495);g.lineTo(218,445);g.closePath();g.fill();
      }else{
        // Rose-gold Art-Deco arch with hanging diamond & floral scallops
        g.strokeStyle='#f1c98d';g.lineWidth=6;
        g.beginPath();g.arc(256,315,155,Math.PI,0);g.lineTo(411,535);g.lineTo(101,535);g.closePath();g.stroke();
        g.strokeStyle='rgba(232,175,160,.6)';g.lineWidth=3;
        g.beginPath();g.arc(256,315,132,Math.PI,0);g.lineTo(388,518);g.lineTo(124,518);g.closePath();g.stroke();
        g.strokeStyle='#f1c98d';g.lineWidth=3;g.beginPath();g.moveTo(256,160);g.lineTo(256,315);g.stroke();
        g.fillStyle='#ffeedd';g.beginPath();g.moveTo(256,285);g.lineTo(300,348);g.lineTo(256,412);g.lineTo(212,348);g.closePath();g.fill();
        g.fillStyle='#d48486';g.beginPath();g.moveTo(256,306);g.lineTo(282,348);g.lineTo(256,390);g.lineTo(230,348);g.closePath();g.fill();
        for(let i=-2;i<=2;i++){
          const cx=256+i*46;g.fillStyle='#f1c98d';g.beginPath();g.arc(cx,485,6,0,Math.PI*2);g.fill();
        }
      }
      const t=new T.CanvasTexture(c);t.anisotropy=4;
      return new T.MeshBasicMaterial({map:t});
    };
    // Bespoke grand Art-Deco lotus-compass floor medallion texture
    const wMedallion=(()=>{
      const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
      g.clearRect(0,0,1024,1024);g.translate(512,512);
      g.fillStyle='#24101a';g.beginPath();g.arc(0,0,490,0,Math.PI*2);g.fill();
      g.strokeStyle='#efc482';g.lineWidth=22;g.beginPath();g.arc(0,0,478,0,Math.PI*2);g.stroke();
      g.strokeStyle='#fff0dc';g.lineWidth=6;g.beginPath();g.arc(0,0,446,0,Math.PI*2);g.stroke();
      for(let i=0;i<16;i++){
        const a0=i/16*Math.PI*2,a1=(i+1)/16*Math.PI*2;
        g.fillStyle=i%2?'#521f32':'#f8efe8';
        g.beginPath();g.moveTo(Math.cos(a0)*290,Math.sin(a0)*290);g.arc(0,0,430,a0,a1);
        g.lineTo(Math.cos(a1)*290,Math.sin(a1)*290);g.arc(0,0,290,a1,a0,true);g.closePath();g.fill();
        g.strokeStyle='#dfb274';g.lineWidth=4;g.stroke();
      }
      g.fillStyle='#24101a';g.beginPath();g.arc(0,0,286,0,Math.PI*2);g.fill();
      // 16-petal lotus starburst in rose-gold & pearl
      for(let i=0;i<16;i++){
        const a=i/16*Math.PI*2,r=i%2?185:268;
        g.save();g.rotate(a);
        g.fillStyle=i%4===0?'#f7d9a8':i%2?'#b97478':'#e5b378';
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(36,-r*.5,0,-r);g.quadraticCurveTo(-36,-r*.5,0,0);g.fill();
        g.restore();
      }
      g.fillStyle='#1f0c16';g.beginPath();g.arc(0,0,78,0,Math.PI*2);g.fill();
      g.strokeStyle='#f5d8a8';g.lineWidth=8;g.stroke();
      // 8-petal golden lotus blossom core
      for(let i=0;i<8;i++){
        g.save();g.rotate(i/8*Math.PI*2);
        g.fillStyle=i%2?'#f7d9a8':'#df988f';
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(18,-28,0,-56);g.quadraticCurveTo(-18,-28,0,0);g.fill();
        g.restore();
      }
      g.fillStyle='#fff0dc';g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fill();
      const t=new T.CanvasTexture(c);t.anisotropy=4;
      return new T.MeshBasicMaterial({map:t,transparent:true});
    })();
    // Grand Art-Deco floor medallions (flush, non-blocking)
    {
      const med1=new T.Mesh(new T.CircleGeometry(1.8,48),wMedallion);
      med1.rotation.x=-Math.PI/2;med1.position.set(x0+14.3,WY+.006,z0+5.0);root.add(med1);
      const r1=new T.Mesh(new T.TorusGeometry(1.83,.018,8,64),wGold);
      r1.rotation.x=Math.PI/2;r1.position.set(x0+14.3,WY+.006,z0+5.0);root.add(r1);
      const med2=new T.Mesh(new T.CircleGeometry(1.22,48),wMedallion);
      med2.rotation.x=-Math.PI/2;med2.position.set(x0+5.0,WY+.006,z0+4.4);root.add(med2);
      const r2=new T.Mesh(new T.TorusGeometry(1.25,.016,8,48),wGold);
      r2.rotation.x=Math.PI/2;r2.position.set(x0+5.0,WY+.006,z0+4.4);root.add(r2);
    }

    // ---- Coffered luxury ceiling beams & chandelier sunburst rosettes ----
    [x0+5,x0+12,WX+1].forEach(x=>slab(x-.07,x+.07,WY+H-.09,WY+H,z0+.6,z1-.6,wBronze));
    [(z0+z1)/2-1.7,(z0+z1)/2+1.7].forEach(z=>slab(x0+.6,x1-.6,WY+H-.09,WY+H,z-.07,z+.07,wBronze));
    [z0+2.6,z1-2.4].forEach(z=>lamp((WX+1),z));
    add(walk,WX+.4,WX+1.6,z1-.8,ZM+.8,WY-1,WY+1);
    chess(WX,WX+2,ZM-.2,ZM);                                   // floor of the doorway
    // ten boxes, five on each side; they start clear of the wash basins
    const zw=z1-2;   // leave a 2 m walkway at the door-wall end, to reach the booths behind
    boxes(x0+10,1,z0,zw,3,1,true);                              // second row, standing free in the middle
    slab(x0+10,x0+10.08,WY,WY+H,z0,zw,wood);add(stop,x0+10,x0+10.08,z0,zw,WY-1,WY+1);
    slab(x0+7,x0+10.08,WY,WY+H,zw-.04,zw+.04,wood);add(stop,x0+7,x0+10.08,zw-.04,zw+.04,WY-1,WY+1);   // end panel of the last booth

    // ---- Gallery-grade rose-gold & marble showcase wall on center booth back (x = x0+10.08) ----
    {
      slab(x0+10.08,x0+10.12,WY+.12,WY+H-.12,z0,zw,wMarbleWall);
      slab(x0+10.08,x0+10.15,WY+H-.18,WY+H-.1,z0,zw,wGold);
      slab(x0+10.08,x0+10.14,WY+H-.22,WY+H-.18,z0,zw,wGlow);
      slab(x0+10.08,x0+10.15,WY+.08,WY+.16,z0,zw,wGold);
      [z0+1.55,z0+3.8,z0+6.05].forEach((az,idx)=>{
        slab(x0+10.11,x0+10.15,WY+1.26,WY+2.9,az-.86,az+.86,wBronze);
        slab(x0+10.13,x0+10.16,WY+1.32,WY+2.84,az-.8,az+.8,wGold);
        const art=new T.Mesh(new T.PlaneGeometry(1.48,1.4),wArtwork(idx));
        art.position.set(x0+10.168,WY+2.08,az);art.rotation.y=Math.PI/2;root.add(art);
        // brass museum picture light bar + soft glowing wash
        box(.14,.04,.66,wGold,x0+10.2,WY+3.0,az);
        box(.06,.02,.58,wGlow,x0+10.21,WY+2.975,az);
        box(.08,.04,.04,wBronze,x0+10.15,WY+3.0,az-.22);box(.08,.04,.04,wBronze,x0+10.15,WY+3.0,az+.22);
      });
      // Signature clad end panel facing the entrance aisle (z = zw+.04)
      slab(x0+7,x0+10.08,WY+.12,WY+H-.12,zw+.04,zw+.08,wMarblePanel);
      slab(x0+6.98,x0+10.1,WY+H-.18,WY+H-.1,zw+.04,zw+.1,wGold);
      slab(x0+7.04,x0+10.04,WY+H-.22,WY+H-.18,zw+.04,zw+.09,wGlow);
      slab(x0+7.64,x0+9.44,WY+1.22,WY+2.9,zw+.07,zw+.1,wBronze);
      slab(x0+7.7,x0+9.38,WY+1.28,WY+2.84,zw+.08,zw+.11,wGold);
      const endArt=new T.Mesh(new T.PlaneGeometry(1.54,1.42),wArtwork(0));
      endArt.position.set(x0+8.54,WY+2.06,zw+.118);root.add(endArt);
      box(.68,.04,.14,wGold,x0+8.54,WY+3.0,zw+.16);box(.6,.02,.06,wGlow,x0+8.54,WY+2.975,zw+.17);
    }

    // ---- Booth soffit crowns & diamond glow accents above both booth rows ----
    [[x0+3.06,1,z0,z1],[x0+6.94,-1,z0,zw]].forEach(([fx,dir,za,zb])=>{
      slab(fx-.06,fx+.06,WY+H-.42,WY+H-.18,za,zb,wMarblePanel);
      slab(fx-.08,fx+.08,WY+H-.44,WY+H-.4,za,zb,wGold);
      slab(fx-.08,fx+.08,WY+H-.2,WY+H-.16,za,zb,wGold);
      const bw=(zb-za)/5;
      for(let i=0;i<5;i++){
        const dm=new T.Mesh(new T.OctahedronGeometry(.065),wGold);
        dm.scale.set(.25,1.25,1.25);dm.position.set(fx+dir*.08,WY+H-.3,za+bw*(i+.5));root.add(dm);
        const dot=new T.Mesh(new T.SphereGeometry(.024,8,8),wGlow);
        dot.position.set(fx+dir*.09,WY+H-.3,za+bw*(i+.5));root.add(dot);
      }
    });

    // ---- Luxury backlit Calacatta Rose vanity feature wall (z = z0) ----
    {
      slab(x0+10.2,x1-.15,WY+.15,WY+3.18,z0+.005,z0+.032,wMarbleWall);
      slab(x0+10.18,x1-.12,WY+3.16,WY+3.22,z0+.005,z0+.055,wGold);
      slab(x0+10.18,x1-.12,WY+3.12,WY+3.16,z0+.005,z0+.045,wGlow);
      [x0+10.55,x0+13.1,x0+15.9,x1-.45].forEach(px=>{
        box(.1,2.9,.055,wBronze,px,WY+1.65,z0+.04);
        box(.05,2.85,.075,wGold,px,WY+1.65,z0+.05);
        box(.025,.68,.04,wGlow,px,WY+1.95,z0+.08);
        box(.06,.04,.06,wGold,px,WY+2.31,z0+.075);box(.06,.04,.06,wGold,px,WY+1.59,z0+.075);
      });
    }

    // ---- Feature rose-gold accent panels on right wall (x = x1) ----
    [z0+2.5,z0+7.1].forEach((az,idx)=>{
      slab(x1-.05,x1-.02,WY+1.35,WY+2.85,az-.95,az+.95,wBronze);
      slab(x1-.065,x1-.045,WY+1.41,WY+2.79,az-.89,az+.89,wGold);
      const art=new T.Mesh(new T.PlaneGeometry(1.62,1.26),wArtwork(idx+1));
      art.position.set(x1-.07,WY+2.1,az);art.rotation.y=-Math.PI/2;root.add(art);
      box(.14,.04,.64,wGold,x1-.11,WY+2.96,az);box(.06,.02,.56,wGlow,x1-.12,WY+2.935,az);
    });

    [x0+5,x0+12,WX+1].forEach(x=>[-1.7,1.7].forEach(d=>{
      const cz=(z0+z1)/2+d;
      chandelier(x,cz);
      const ros=new T.Mesh(new T.CylinderGeometry(.68,.74,.024,24),wBronze);ros.position.set(x,WY+H-.015,cz);root.add(ros);
      const rr=new T.Mesh(new T.TorusGeometry(.7,.02,8,32),wGold);rr.rotation.x=Math.PI/2;rr.position.set(x,WY+H-.025,cz);root.add(rr);
      const gl=new T.Mesh(new T.TorusGeometry(.52,.012,6,32),wGlow);gl.rotation.x=Math.PI/2;gl.position.set(x,WY+H-.028,cz);root.add(gl);
    }));
    boxes(x0,-1,z0,z1,3,6,true);
    basinWall(z0,1,[x0+11.7,x0+14.5],x0+16.9);
  };
  if(SIDE){mensHall();womensHall()}else{room(ZF+.2,ZF+.2+D,true);room(ZM-.2-D,ZM-.2,false)}

  // ---- doors: made after the building, because they move ----
  return{
    mirrors,
    // on the washroom level itself (passage and rooms, not the stairs): the camera stays level here
    inside(wx,wz,y){return Math.abs(y-WY)<.5&&this.floor(wx,wz,y)===WY},
    floor(wx,wz,y){
      const [x,z]=local(wx,wz);
      if(SIDE){
        // only below the ceiling of this level, so the Balcony stairs overhead keep their own floor
        const low=y>WY-1.5&&y<WY+H-.5;
        if(low&&x>=MX0-.2&&x<PX&&z>=MZ0&&z<=MZ1)return WY;
        if(low&&x>=MX0-.2&&x<=FX1+.2&&z>=FZ0&&z<=ZM)return WY;
        if(y<WY-1.5||y>TOP+2||x>SR||x<PX||z<ZM)return;
      }
      if(y<WY-1.5||y>TOP+2||x>SR||x<RX0)return;
      if(z>ZB)return GAL&&z<=ZB+GAL+.6&&x>=SL?TOP:undefined;
      if(z>=ZF&&x>=SL)return Math.max(WY,TOP-RH*Math.ceil((ZB-z)/TD));
      if(z<=ZF+D+.2&&z>=ZM-D-.2&&(z<=ZF||x<=RX1))return WY;
    },
    // on the washroom stairs: a low camera spot behind him, kept between the walls (null anywhere else)
    stairEye(wx,wz,y,fx,fz){
      const [x,z]=local(wx,wz);
      if(x<SL||x>SR||z<ZF||z>ZB||y<WY+.05||y>TOP-.05)return null;
      const back=1.9,[ax,az]=local(wx-fx*back,wz-fz*back),ex=Math.max(SL+.3,Math.min(SR-.3,ax));
      let ez=Math.max(ZF-2,Math.min(ZB+1.2,az));
      const under=Math.max(WY,Math.min(TOP,TOP-RH*Math.ceil((ZB-ez)/TD)));
      const ey=Math.min(TOP+3.5,Math.max(y+2.2,under+1.4));
      if(ey>WY+H-.2)ez=Math.max(ez,ZF+.2);
      const [qx,qz]=local(ex,ez);   // local() is its own inverse
      return{x:qx,y:ey,z:qz};
    },
    doors(ui,who){
      const list=[];
      // Premium Art-Deco materials & textures exclusively for the Men's & Women's entrance doors
      const doorWood=(()=>{
        const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
        const gr=g.createLinearGradient(0,0,256,0);
        gr.addColorStop(0,'#2b0d0a');gr.addColorStop(.3,'#46150e');gr.addColorStop(.65,'#330f0b');gr.addColorStop(1,'#240a07');
        g.fillStyle=gr;g.fillRect(0,0,256,512);
        for(let i=0;i<90;i++){
          let x=Math.random()*256;
          g.strokeStyle=i%3===0?'rgba(110,48,24,.28)':'rgba(12,2,2,.45)';
          g.lineWidth=.6+Math.random()*1.8;g.beginPath();g.moveTo(x,0);
          for(let y=0;y<=512;y+=32){x+=(Math.random()-.5)*6;g.lineTo(x,y)}
          g.stroke();
        }
        const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
        return new T.MeshStandardMaterial({map:t,emissive:0x2b0c08,emissiveIntensity:.35,roughness:.32,metalness:.15});
      })();
      const doorBrass=new T.MeshStandardMaterial({color:0xe3ba5f,emissive:0x7a5618,emissiveIntensity:.55,metalness:.68,roughness:.22});
      const doorDarkBrass=new T.MeshStandardMaterial({color:0x6e4e1e,emissive:0x362409,emissiveIntensity:.38,metalness:.55,roughness:.38});
      const doorGlow=new T.MeshBasicMaterial({color:0xffe8b3});
      const doorPlaque=(isWomen)=>{
        const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
        const bg=g.createRadialGradient(256,220,30,256,256,256);
        bg.addColorStop(0,'#2a152e');bg.addColorStop(.7,'#140a18');bg.addColorStop(1,'#09040b');
        g.fillStyle=bg;g.fillRect(0,0,512,512);
        // double Art-Deco concentric gold rings
        g.strokeStyle='#e8c068';g.lineWidth=14;g.beginPath();g.arc(256,256,232,0,Math.PI*2);g.stroke();
        g.strokeStyle='rgba(232,192,104,.55)';g.lineWidth=4;g.beginPath();g.arc(256,256,208,0,Math.PI*2);g.stroke();
        // cardinal diamonds
        [[256,24],[256,488],[24,256],[488,256]].forEach(([dx,dy])=>{
          g.fillStyle='#ffe2a0';g.beginPath();g.moveTo(dx,dy-11);g.lineTo(dx+11,dy);g.lineTo(dx,dy+11);g.lineTo(dx-11,dy);g.closePath();g.fill();
        });
        // crisp stylized icon silhouette
        g.fillStyle='#f3d080';
        g.beginPath();g.arc(256,142,36,0,Math.PI*2);g.fill();
        if(isWomen){
          // refined stylized dress silhouette
          g.beginPath();
          g.moveTo(222,192);g.lineTo(290,192);g.lineTo(318,274);g.lineTo(296,282);g.lineTo(276,228);
          g.lineTo(324,334);g.lineTo(188,334);g.lineTo(236,228);g.lineTo(216,282);g.lineTo(194,274);
          g.closePath();g.fill();
          g.fillRect(230,334,20,38);g.fillRect(262,334,20,38);
        }else{
          // refined stylized gentleman silhouette
          g.beginPath();
          g.moveTo(208,192);g.lineTo(304,192);g.quadraticCurveTo(320,192,320,210);
          g.lineTo(320,282);g.lineTo(294,282);g.lineTo(294,228);g.lineTo(286,228);
          g.lineTo(286,372);g.lineTo(260,372);g.lineTo(260,296);g.lineTo(252,296);
          g.lineTo(252,372);g.lineTo(226,372);g.lineTo(226,228);g.lineTo(218,228);
          g.lineTo(218,282);g.lineTo(192,282);g.lineTo(192,210);g.quadraticCurveTo(192,192,208,192);
          g.closePath();g.fill();
        }
        // label text
        g.fillStyle='#ffe8b3';g.font='700 44px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
        g.fillText(isWomen?'WOMEN':'MEN',256,426);
        const t=new T.CanvasTexture(c);t.anisotropy=4;
        return new T.MeshBasicMaterial({map:t});
      };
      const plaqueMen=doorPlaque(false),plaqueWomen=doorPlaque(true);
      // decorative stationary brass architrave framing a doorway (zero collision change)
      const architrave=(x,z,len,along,dir)=>{
        const g=new T.Group();g.position.set(x,WY,z);root.add(g);
        const put=(y,q,h,l,d,m,off)=>{
          const mesh=along==='x'?box(l,h,d,m,q,y,dir*(off+d/2),g):box(d,h,l,m,dir*(off+d/2),y,q,g);
          return mesh;
        };
        // left & right stepped brass pilasters with base plinths & capitals
        [-.08,len+.08].forEach(q=>{
          put(1.3,q,2.6,.17,.065,doorDarkBrass,0);
          put(1.3,q,2.56,.11,.085,doorBrass,0);
          put(1.3,q,2.44,.04,.095,doorDarkBrass,0);   // vertical flute channel
          put(.16,q,.32,.22,.095,doorDarkBrass,0);    // base plinth
          put(.31,q,.05,.24,.105,doorBrass,0);        // plinth cap
          put(2.49,q,.14,.22,.1,doorBrass,0);         // stepped capital
          put(2.58,q,.06,.24,.11,doorDarkBrass,0);
        });
        // crowned Art-Deco lintel header + warm recessed soffit glow strip (clears overhead sign at WY+2.75)
        put(2.64,len/2,.08,len+.38,.09,doorDarkBrass,0);
        put(2.70,len/2,.04,len+.44,.125,doorBrass,0);
        put(2.605,len/2,.025,len+.28,.11,doorBrass,0);
        put(2.588,len/2,.016,len-.06,.045,doorGlow,.04);   // soft warm downward wash
        // small corner brass rosettes
        [.02,len-.02].forEach(q=>put(2.64,q,.05,.05,.02,doorBrass,.095));
      };
      const door=(x,z,len,along,swing,m,cx,cz,reach,only)=>{
        // entrance doors (the ones with `only`) fill the doorway: floor to lintel, tucked a little into both sides
        const g=new T.Group();g.position.set(x,WY,z);root.add(g);
        const w=along==='x'?len:.07,d=along==='x'?.07:len,px=along==='x'?len/2:0,pz=along==='x'?0:len/2;
        const ht=only?2.64:H-.44,over=only?.06:0;   // booth doors stop cleanly below the marble crown fascia
        box(w+(along==='x'?over:0),ht,d+(along==='x'?0:over),only?doorWood:m,px,only?1.3:ht/2,pz,g);
        if(!only){
          box(along==='x'?.08:.16,.08,along==='x'?.16:.08,brass,along==='x'?len-.2:0,1.2,along==='x'?0:len-.2,g);
          [-.04,.04].forEach(f=>[[.25,1.02],[1.42,H-.60]].forEach(([a,b])=>{
            [a,b].forEach(y=>box(.012,.035,len-.24,brass,f,y,len/2,g));
            [.12,len-.12].forEach(q=>box(.012,b-a,.035,brass,f,(a+b)/2,q,g));
          }));
        }
        if(only){
          const isW=only==='women',plaqueM=isW?plaqueWomen:plaqueMen;
          const put=(y,q,h,l,mt,f,o=0,th=.014)=>along==='x'?box(l,h,th,mt,q,y,f*(1+o),g):box(th,h,l,mt,f*(1+o),y,q,g);
          // brass top & bottom edge caps wrapping the door thickness
          box(along==='x'?len+over:.082,.025,along==='x'?.082:len+over,doorBrass,px,2.61,pz,g);
          [-.043,.043].forEach(f=>{
            const sgn=Math.sign(f);
            // outer full-perimeter brass inlay border
            [0.34,2.50].forEach(y=>put(y,len/2,.032,len-.16,doorBrass,f,.02,.012));
            [0.08,len-.08].forEach(q=>put(1.42,q,2.19,.032,doorBrass,f,.02,.012));
            // stepped push / mid rail separating upper and lower coffers
            put(1.07,len/2,.085,len-.12,doorDarkBrass,f,.12,.016);
            put(1.07,len/2,.036,len-.16,doorBrass,f,.35,.014);
            // upper grand Art-Deco recessed frame + subtle corner square rosettes
            const ua=1.18,ub=2.40,um=(ua+ub)/2,uw=len-.42;
            [ua,ub].forEach(y=>put(y,len/2,.048,uw,doorBrass,f,.25,.018));
            [.21,len-.21].forEach(q=>put(um,q,ub-ua,.048,doorBrass,f,.25,.018));
            [ua+.08,ub-.08].forEach(y=>put(y,len/2,.018,uw-.16,doorDarkBrass,f,.15,.014));
            [.29,len-.29].forEach(q=>put(um,q,ub-ua-.16,.018,doorDarkBrass,f,.15,.014));
            // Art-Deco corner rosettes
            [ua+.05,ub-.05].forEach(y=>[.26,len-.26].forEach(q=>put(y,q,.065,.065,doorBrass,f,.4,.018)));
            // flanking vertical warm backlit accent strips inside brass channels
            [.235,len-.235].forEach(q=>{
              put(um,q,ub-ua-.18,.014,doorGlow,f,.36,.012);
            });
            // lower coffered panel with double brass trim & vertical fluted accent ribs
            const la=.39,lb=.98,lm=(la+lb)/2,lw=len-.42;
            [la,lb].forEach(y=>put(y,len/2,.042,lw,doorBrass,f,.22,.016));
            [.21,len-.21].forEach(q=>put(lm,q,lb-la,.042,doorBrass,f,.22,.016));
            [la+.07,lb-.07].forEach(y=>put(y,len/2,.016,lw-.14,doorDarkBrass,f,.12,.012));
            for(let i=-2;i<=2;i++)put(lm,len/2+i*.19,lb-la-.16,.02,doorBrass,f,.18,.014);
            // double-tier brushed-brass kick plate with rivet studs
            put(.155,len/2,.27,len-.1,doorDarkBrass,f,.16,.014);
            put(.14,len/2,.22,len-.14,doorBrass,f,.34,.014);
            put(.295,len/2,.018,len-.12,doorBrass,f,.3,.014);
            for(let r=.16;r<=len-.16;r+=(len-.32)/6)put(.23,r,.02,.02,doorDarkBrass,f,.58,.014);
            // centered circular brushed-brass & obsidian MEN / WOMEN medallion plaque
            const disc=new T.Mesh(new T.CylinderGeometry(.31,.33,.022,32),doorBrass);
            const ring=new T.Mesh(new T.TorusGeometry(.275,.016,10,32),doorDarkBrass);
            const face=new T.Mesh(new T.CircleGeometry(.268,32),plaqueM);
            if(along==='x'){
              disc.rotation.x=Math.PI/2;disc.position.set(len/2,1.8,f*1.28);
              ring.position.set(len/2,1.8,f*1.48);
              face.position.set(len/2,1.8,f*1.58);if(sgn<0)face.rotation.y=Math.PI;
            }else{
              disc.rotation.z=Math.PI/2;disc.position.set(f*1.28,1.8,len/2);
              ring.rotation.y=Math.PI/2;ring.position.set(f*1.48,1.8,len/2);
              face.rotation.y=sgn>0?Math.PI/2:-Math.PI/2;face.position.set(f*1.58,1.8,len/2);
            }
            g.add(disc);g.add(ring);g.add(face);
            // diamond brass accents above & below medallion
            [1.38,2.22].forEach(y=>{
              const dm=new T.Mesh(new T.OctahedronGeometry(.055),doorBrass);
              dm.scale.set(along==='x'?1:.25,1.25,along==='x'?.25:1);
              dm.position.set(along==='x'?len/2:f*1.32,y,along==='x'?f*1.32:len/2);g.add(dm);
            });
            // sculpted grand vertical pull handle on tall brass escutcheon backplate
            const hx=len-.26;
            put(1.2,hx,1.02,.11,doorDarkBrass,f,.18,.014);
            put(1.2,hx,.96,.085,doorBrass,f,.32,.014);
            [0.74,1.66].forEach(y=>[-.028,.028].forEach(o=>put(y,hx+o,.018,.018,doorDarkBrass,f,.55,.014)));
            // cylindrical pull bar & standoff brackets with finials
            const bar=new T.Mesh(new T.CylinderGeometry(.024,.024,.76,16),doorBrass);
            const offBar=f+sgn*.075;
            if(along==='x')bar.position.set(hx,1.2,offBar);else bar.position.set(offBar,1.2,hx);
            g.add(bar);
            [.82,1.58].forEach(y=>{
              const cap=new T.Mesh(new T.SphereGeometry(.032,14,10),doorBrass);
              if(along==='x')cap.position.set(hx,y,offBar);else cap.position.set(offBar,y,hx);
              g.add(cap);
            });
            [.94,1.46].forEach(y=>{
              const st=new T.Mesh(new T.CylinderGeometry(.016,.016,.065,12),doorBrass);
              const cl=new T.Mesh(new T.CylinderGeometry(.028,.028,.016,12),doorDarkBrass);
              const mid=f+sgn*.042,base=f+sgn*.018;
              if(along==='x'){
                st.rotation.x=Math.PI/2;st.position.set(hx,y,mid);
                cl.rotation.x=Math.PI/2;cl.position.set(hx,y,base);
              }else{
                st.rotation.z=Math.PI/2;st.position.set(mid,y,hx);
                cl.rotation.z=Math.PI/2;cl.position.set(base,y,hx);
              }
              g.add(st);g.add(cl);
            });
          });
        }
        // one block for the shut panel, one for where it stands when open
        const block=(x0,x1,z0,z1)=>{const r=add(stop,x0,x1,z0,z1,WY-1,WY+1);r.leaf=true;return r};
        const end=along==='x'?z-Math.sin(swing)*len:x+Math.sin(swing)*len;
        const shut=along==='x'?block(x,x+len,z-.05,z+.05):block(x-.05,x+.05,z,z+len);
        const wide=along==='x'?block(x-.08,x+.08,Math.min(z,end),Math.max(z,end)):block(Math.min(x,end),Math.max(x,end),z-.05,z+.05);
        wide.on=false;
        list.push({g,swing,cx,cz,reach,shut,wide,only,open:0});
      };
      if(SIDE){
        door(PX-.15,MDZ,DW,'z',-Math.PI/2,wood,PX,MDZ+1,2.6,'men');
        door(WX,ZM-.1,2,'x',-Math.PI/2,wood,WX+1,ZM,2.6,'women');
        // premium stationary brass doorway architraves on both outer passage and inner hall faces
        architrave(PX,MDZ,DW,'z',1);
        architrave(MX1-.02,MDZ,DW,'z',-1);
        architrave(WX,ZM,2,'x',1);
        architrave(WX,ZM-.23,2,'x',-1);
      }else [[ZF+.1,-1,'men'],[ZM-.1,1,'women']].forEach(([z,sw,only])=>door(SL-7.4,z,2,'x',sw*Math.PI/2,wood,SL-6.4,z,2.6,only));
      stalls.forEach(s=>{door(s.x,s.z,s.len,'z',s.swing,wood,s.x,s.cz,1.5);list[list.length-1].booth=s});
      // inside a toilet box: a button (or G) shuts the door behind you and opens it again
      const lock=document.createElement('button');lock.className='stand';
      lock.style.cssText='right:14px;bottom:275px;left:auto;transform:none;display:none';ui.appendChild(lock);
      let booth=null,inDoorway=false;
      const toggle=()=>{if(booth&&(booth.closed||!inDoorway))booth.closed=!booth.closed};
      lock.onclick=()=>{toggle();lock.blur()};
      addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&lock.getClientRects().length)toggle()});
      const boothCheck=P=>{
        const [px,pz]=local(P.x,P.z),level=Math.abs(P.y-WY)<1;
        booth=null;
        list.forEach(e=>{
          const b=e.booth;if(!b)return;
          const d=(b.wall-px)*b.dir,depth=(b.wall-b.x)*b.dir;   // how far he is from the back wall
          const inside=level&&pz>b.a&&pz<b.b&&d>0&&d<depth-.15;
          if(inside){booth=e;inDoorway=d>depth-b.len-.25&&pz>b.z-.25&&pz<b.z+b.len+.1}else e.closed=false;
        });
        lock.style.display=booth?'':'none';
        if(booth){const s=booth.closed?'\uD83D\uDD13 Open door (G)':inDoorway?'Step further in to close the door':'\uD83D\uDD12 Close door (G)';if(lock.textContent!==s)lock.textContent=s}
      };
      // taps: stand at a basin and press the button (or T); the water stops by itself when you walk away
      const waterM=new T.MeshBasicMaterial({color:0x9fdcff,transparent:true,opacity:.75});
      basins.forEach(b=>{
        const g=new T.Group();g.visible=false;root.add(g);b.water=g;b.on=false;
        b.stream=box(.035,.17,.035,waterM,b.x,WY+1.135,b.z,g);
        b.splash=new T.Mesh(new T.TorusGeometry(.07,.012,6,20),waterM);b.splash.position.set(b.x,WY+1.095,b.z);b.splash.rotation.x=Math.PI/2;g.add(b.splash);
      });
      const btn=document.createElement('button');btn.className='stand';
      btn.style.cssText='right:14px;bottom:220px;left:auto;transform:none;display:none';ui.appendChild(btn);
      let at=null,t=0;
      const press=()=>{if(at){at.on=!at.on;at.water.visible=at.on}};
      btn.onclick=()=>{press();btn.blur()};
      addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&btn.getClientRects().length)press()});
      const taps=(dt,P)=>{
        const [px,pz]=local(P.x,P.z),level=Math.abs(P.y-WY)<1;
        t+=dt;at=null;
        basins.forEach(b=>{
          const near=level&&Math.abs(px-b.x)<.9&&Math.abs(pz-b.wz)<1.7;
          if(near)at=b;else if(b.on){b.on=false;b.water.visible=false}
          if(b.on){const k=1+.25*Math.sin(t*28);b.stream.scale.set(k,1,k);b.splash.scale.setScalar(1+(t*2.5)%1)}
        });
        btn.style.display=at?'':'none';
        if(at){const s=at.on?'\uD83D\uDEB0 Turn tap off (T)':'\uD83D\uDEB0 Turn tap on (T)';if(btn.textContent!==s)btn.textContent=s}
      };
      // the notice at the wrong door
      const no=document.createElement('div');
      no.style.cssText='position:absolute;left:50%;top:22%;transform:translateX(-50%);width:min(86%,460px);box-sizing:border-box;padding:14px 18px;border-radius:12px;border:2px solid #e0b45a;background:#14091a;color:#ffe6a8;font:700 17px sans-serif;text-align:center;z-index:5;display:none';
      ui.appendChild(no);
      return (dt,P)=>{taps(dt,P);boothCheck(P);let stopped=null;list.forEach(e=>{
        const [px,pz]=local(P.x,P.z);
        let near=Math.abs(P.y-WY)<1.5&&Math.hypot(px-e.cx,pz-e.cz)<e.reach;
        if(near&&e.only&&e.only!==(who().girl?'women':'men')){   // not his, or not her, washroom: the door stays shut
          if(Math.hypot(px-e.cx,pz-e.cz)<(SIDE?1.1:1.8))stopped=e.only;
          near=false;
        }
        if(e.closed)near=false;
        const was=e.open;
        e.open=Math.max(0,Math.min(1,e.open+(near?1.8:-1.8)*dt));
        // a booth door opens outward: never through him. It waits while he steps back out of its swing.
        const bt=e.booth;
        if(bt&&near&&was<1&&Math.abs(P.y-WY)<1){
          const out=(bt.x-px)*bt.dir,u=pz-bt.z,r=Math.hypot(out,u),BODY=.3,R=bt.len+BODY,a=Math.atan2(out,u);
          if(out>0&&u>-BODY&&r<R&&a>was*Math.PI/2){   // in front of the leaf, inside the circle it sweeps
            const free=(a-Math.asin(Math.min(1,BODY/r)))/(Math.PI/2);
            e.open=Math.max(was,Math.min(e.open,free));
            const need=Math.sqrt(R*R-Math.max(0,u)**2)-out,step=Math.min(need,(2.4+Math.abs(P.sp||0))*dt),dx=-bt.dir*step;
            P.x+=turn?-dx:dx;
          }
        }
        e.g.rotation.y=e.swing*e.open;
        e.shut.on=e.open<.7;e.wide.on=e.open>.9;
      });
        no.style.display=stopped?'':'none';
        if(stopped){const w=who();no.textContent=(w.name?w.name+', you':'You')+' are a '+(w.girl?'woman':'man')+'. You are not allowed to enter the '+stopped+'\u2019s washroom.'}
      };
    }
  };
};
