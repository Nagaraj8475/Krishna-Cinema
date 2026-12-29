/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
// Red stage curtain with pointed tails in front of the cinema screen.
// It hangs from the ceiling and rises slowly the first time the avatar comes into the hall. It then stays up.
window.buildCurtain=function(T,scene,ui,o){
  const {x:W,top,bottom,z}=o;            // half width, ceiling, lower edge, and z(x): just in front of the curved screen
  const root=new T.Group();root.position.y=top;scene.add(root);
  const H=top-bottom,COLS=680,TAILS=11,PLEATS=34,TAU=Math.PI*2;
  const tail=u=>1-Math.abs(((u*TAILS)%1)*2-1);                 // 0 at the sides of each tail, 1 at its peak
  const scallop=u=>Math.sin(((u*TAILS)%1)*Math.PI);            // rounded drop of each swag
  // deep, uneven pleats: the same shape for every layer, so borders sit on the velvet
  const fold=u=>.8*Math.sin(u*PLEATS*TAU)+.2*Math.sin(u*PLEATS*TAU*2+1.3)+.12*Math.sin(u*TAILS*TAU);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
  const goldM=new T.MeshBasicMaterial({color:0xe9bd62,side:T.DoubleSide,fog:false});
  const darkGold=new T.MeshBasicMaterial({color:0x9a6f24,side:T.DoubleSide,fog:false});
  const pt=(u,y,off)=>{const x=-W+2*W*u;return new T.Vector3(x,y,z(x)+off+fold(u)*.32)};
  // a pleated sheet from yTop(u) to yBot(u), both measured down from the ceiling
  const sheet=(yTop,yBot,off,base,shade,rows)=>{
    const pos=[],col=[],idx=[],c=new T.Color(),hi=new T.Color(base===0xe9bd62?0xfff0c0:0xff5a4a);
    for(let i=0;i<=COLS;i++){
      const u=i/COLS,f=fold(u),a=yTop(u),b=yBot(u);
      for(let j=0;j<=rows;j++){
        const v=j/rows,y=a+(b-a)*v,q=pt(u,y,off);pos.push(q.x,q.y,q.z);
        // velvet: dark valleys, a soft sheen on the ridges, shadow under the top and warm footlights below
        const depth=-y/H,sheen=Math.pow(Math.max(0,f),3)*.42,foot=Math.pow(depth,5)*.3;
        c.setHex(base).multiplyScalar(shade*(.62+.42*f)*(.72+.28*Math.min(1,depth*3))*(1+foot)).lerp(hi,sheen*(.8+.2*Math.sin(v*7+u*40)));
        col.push(c.r,c.g,c.b);
      }
    }
    for(let i=0;i<COLS;i++)for(let j=0;j<rows;j++){
      const p=i*(rows+1)+j,q=p+rows+1;idx.push(p,q,p+1,q,q+1,p+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setIndex(idx);root.add(new T.Mesh(g,mat));
  };
  const band=(line,drop,thick,off)=>sheet(u=>line(u)-drop,u=>line(u)-drop-thick,off,0xe9bd62,1,2);
  // a fringe of fine gold threads under a hem
  const fringe=(line,off,len)=>{
    const p=[];for(let i=0;i<=1100;i++){const u=i/1100,a=pt(u,line(u),off),l=len*(.85+.15*Math.sin(i*2.1));p.push(a.x,a.y,a.z,a.x,a.y-l,a.z)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    root.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0xf0c870,fog:false})));
  };
  const add=(geo,m,v)=>{const q=new T.Mesh(geo,m);q.position.copy(v);root.add(q);return q};
  // main velvet curtain with pointed tails, three gold borders and a fringe
  const hem=u=>-H+1.1-1.1*tail(u);
  sheet(()=>0,hem,0,0xa80a1c,1,36);
  band(hem,-.62,.07,.05);band(hem,-.42,.14,.055);band(hem,-.06,.22,.06);
  fringe(u=>hem(u)-.14,.07,.4);
  // embroidery: a row of gold diamonds above the borders, and fine motifs scattered over the velvet
  const gem=new T.OctahedronGeometry(1),stud=(u,y,off,w,h)=>add(gem,goldM,pt(u,y,off)).scale.set(w,h,.04);
  for(let i=0;i<TAILS*6;i++){const u=(i+.5)/(TAILS*6);stud(u,hem(u)+1,.09,.09,.16)}
  // peacock feathers across the whole curtain: the middle one largest; they follow the pleats and rise with the velvet
  {const cv=document.createElement('canvas');cv.width=2048;cv.height=Math.round(2048*H/(2*W));const g=cv.getContext('2d');
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const im=new Image();im.onload=()=>{
      // cut the feather out of its dark background
      const s=im.width/1024,f=document.createElement('canvas');f.width=360;f.height=620;const fg=f.getContext('2d');
      fg.drawImage(im,338*s,205*s,360*s,620*s,0,0,360,620);
      const d=fg.getImageData(0,0,360,620),a=d.data;
      for(let i=0;i<a.length;i+=4)a[i+3]=Math.max(0,Math.min(255,(Math.max(a[i],a[i+1],a[i+2])-34)*5));
      fg.putImageData(d,0,0);
      const k=cv.width/(2*W);   // canvas pixels per metre
      [[.5,.78]].forEach(([u,size])=>{const h=H*size*k,w=h*360/620,mid=H*.46*k;g.drawImage(f,u*cv.width-w/2,mid-h/2,w,h)});
      tex.needsUpdate=true;
    };
    im.src=window.PEACOCK_IMG||'photos/peacock-logo.jpg';
    const pos=[],uv=[],idx=[];
    for(let i=0;i<=COLS;i++){const u=i/COLS;[0,1].forEach(j=>{const q=pt(u,-H*j,.085);pos.push(q.x,q.y,q.z);uv.push(u,1-j)})}
    for(let i=0;i<COLS;i++){const a=i*2;idx.push(a,a+2,a+1,a+2,a+3,a+1)}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false})));
  }
  // gold rail across the top
  band(()=>0,0,.3,1.08);band(()=>0,.4,.07,1.08);
  // tassels: knot, collar, skirt and a bead below
  const tassel=(u,y,off,k)=>{
    const v=pt(u,y,off),at=d=>new T.Vector3(v.x,v.y-d*k,v.z);
    add(new T.SphereGeometry(.15*k,14,10),goldM,at(0));
    add(new T.CylinderGeometry(.09*k,.09*k,.1*k,12),darkGold,at(.17));
    add(new T.CylinderGeometry(.1*k,.24*k,.55*k,14,1,true),goldM,at(.49));
    add(new T.TorusGeometry(.13*k,.025*k,6,16),darkGold,at(.36)).rotation.x=Math.PI/2;
    add(new T.SphereGeometry(.06*k,8,6),goldM,at(.84));
  };
  for(let i=0;i<TAILS;i++){const u=(i+.5)/TAILS;tassel(u,hem(u)-.1,.14,1.05)}

  const btn=document.createElement('button');btn.className='stand';
  btn.style.cssText='left:14px;top:170px;right:auto;bottom:auto;transform:none;display:none';ui.appendChild(btn);
  let open=0,want=0,wait=0,was=false,seen=false;          // open: 0 = fully down, 1 = gone into the ceiling
  btn.onclick=()=>{want=want?0:1;wait=0;btn.blur()};
  return (dt,inside,playing,busy,booth)=>{
    if((inside&&!was||booth)&&!seen){seen=true;want=1;wait=1.2}   // first time in only: hold a moment, then raise it for good
    was=inside;
    if(playing){want=1;wait=0}                 // never in front of a running film
    if(wait>0)wait-=dt;
    else open=Math.max(0,Math.min(1,open+(want?1:-1)*dt/(playing?3:9)));
    root.scale.y=Math.max(.001,1-open);
    root.visible=open<.999;
    btn.style.display=inside&&!playing&&!busy?'':'none';
    const label=want?'\uD83C\uDFAD Curtain down':'\uD83C\uDFAD Curtain up';
    if(btn.textContent!==label)btn.textContent=label;
  };
};
