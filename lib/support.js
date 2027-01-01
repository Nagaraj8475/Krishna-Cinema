/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
// "Support Krishna Cinema" QR boards (one Google Pay code) at both exits, the rooftop and the ticket counter.
// Click or tap a board to see the code large; on a phone it also offers to open a UPI app.
// To change a code, replace the QR rows AND the upi link below.
window.buildSupport=function(T,scene,o){
  const PAY=[
    {name:'Google Pay',upi:'upi://pay?pa=nagarajpattar504@oksbi&pn=Nagaraj%20Pattar&cu=INR'}];
  // the Google Pay code, drawn square by square so no picture file has to load
  const QR=['1111111000101010011101110110001111111',
    '1000001010100110011100000110101000001',
    '1011101010010111001111101011001011101',
    '1011101011101000110111011101101011101',
    '1011101000111100101111110000101011101',
    '1000001001100001001011001010101000001',
    '1111111010101010101010101010101111111',
    '0000000011110110100100100000000000000',
    '1000001011010111001010101101011001110',
    '0010010100110100010010100001010110100',
    '0011001101011010001010000001100100011',
    '0000100111100111100000010010011001001',
    '1001111001011100101100110001111001011',
    '1100110100001111111111110111110100100',
    '1001101001000101110010101011011100011',
    '0111100101000010000000100001001010100',
    '0001011101001110000000001110011010101',
    '1111110100111000011110010011110100110',
    '1000001110110010111010010011100111001',
    '1100010001111110100100101001110000011',
    '0110001110001010000000000111011011111',
    '1001010101100011000001010011010110010',
    '1000011110001011000011100011111001111',
    '1010000111011101100110101010101000011',
    '0010001100100110111010011100101011011',
    '1110100011001010100000100001000101010',
    '1010101010100100001001000001001000011',
    '1011100000011111001100111001101010111',
    '1011001101111000010000001111111110100',
    '0000000011001110111110110001100011100',
    '1111111000101001000111011000101010001',
    '1000001001001100111000101010100010010',
    '1011101001101100100011101011111111111',
    '1011101001011010111000100111111100101',
    '1011101001111101110001100101000101111',
    '1000001001111100001110001001101110001',
    '1111111011011101001111000000101000001'];
  const qr=document.createElement('canvas');qr.width=qr.height=(QR.length+8)*16;
  {const q=qr.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,qr.width,qr.height);q.fillStyle='#000';
   QR.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='1')q.fillRect((c+4)*16,(r+4)*16,16,16)})}
  const W=1.5,H=1.75,boards=[];
  const brass=new T.MeshLambertMaterial({color:0xc9a24a,emissive:0x3a2c0c}),dark=new T.MeshLambertMaterial({color:0x1b1018});
  const box=(w,h,d,m,x,y,z,p)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);p.add(b);return b};
  function face(title){
    const c=document.createElement('canvas');c.width=768;c.height=896;const g=c.getContext('2d');
    const tex=new T.CanvasTexture(c);tex.anisotropy=8;if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;
    const paint=()=>{
      g.fillStyle='#14091a';g.fillRect(0,0,768,896);g.strokeStyle='#e0b45a';g.lineWidth=12;g.strokeRect(10,10,748,876);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe6a8';g.font='700 54px Georgia,serif';g.fillText(title,384,80,700);
      g.fillStyle='#fff';g.fillRect(64,148,640,640);
      g.imageSmoothingEnabled=false;g.drawImage(qr,64,148,640,640);
      g.fillStyle='#d8c9a8';g.font='600 32px sans-serif';g.fillText('Scan with any UPI app \u00B7 tap to enlarge',384,840,700);
      tex.needsUpdate=true};
    paint();
    return tex;
  }
  // x,y,z: centre of the board; ry: the way it faces. stand: on two posts down to the floor. both: printed on the back too
  function board(title,x,y,z,ry,opt){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);
    box(W+.14,H+.14,.08,brass,0,0,0,g);
    const mat=new T.MeshBasicMaterial({map:face(title),toneMapped:false,fog:false});
    (opt.both?[1,-1]:[1]).forEach(s=>{
      const m=new T.Mesh(new T.PlaneGeometry(W,H),mat);m.position.z=.046*s;m.rotation.y=s<0?Math.PI:0;
      m.renderOrder=1;   // stays its own object (not merged into the building), so it can be clicked
      g.add(m);boards.push(m)});
    if(opt.stand!==undefined){const len=y-H/2-opt.stand;
      [-.55,.55].forEach(dx=>{box(.09,len,.09,brass,dx,-H/2-len/2,0,g);box(.34,.07,.6,dark,dx,-H/2-len+.035,0,g)})}
  }
  o.places.forEach(p=>board(p.title,p.x,p.y,p.z,p.ry,p));

  // ---- the large view ----
  const pop=document.createElement('div');
  pop.style.cssText='position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(5,2,8,.86);overflow:auto;padding:12px;box-sizing:border-box';
  const touch=matchMedia('(pointer:coarse)').matches;
  pop.innerHTML='<div style="margin:auto;text-align:center;color:#ffe6a8;font-family:Georgia,serif;max-width:640px">'+
    '<div style="font-size:22px;margin-bottom:12px">Support Krishna Cinema</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center">'+PAY.map(p=>
      '<div><img src="'+qr.toDataURL()+'" alt="UPI QR code" style="width:min(270px,62vw);height:auto;display:block;border-radius:10px">'+
      (touch?'<a href="'+p.upi+'" style="display:inline-block;margin-top:10px;padding:10px 16px;border-radius:10px;background:#e0b45a;color:#1a0b14;font:700 15px sans-serif;text-decoration:none">Open in UPI app</a>':'')+
      '</div>').join('')+'</div>'+
    '<button type="button" style="margin-top:16px;padding:10px 26px;border-radius:10px;border:1px solid #e0b45a;background:#14091a;color:#ffe6a8;font-size:16px;cursor:pointer">Close</button></div>';
  o.root.appendChild(pop);
  let wasLocked=false;
  const shut=()=>{if(pop.style.display==='none')return;pop.style.display='none';o.lock(wasLocked)};
  pop.querySelector('button').onclick=shut;
  pop.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target===pop)shut()});
  addEventListener('keydown',e=>{if(e.code==='Escape')shut()});
  const ray=new T.Raycaster(),pt=new T.Vector2(),at=new T.Vector3();let down=null;
  const hit=e=>{
    const r=o.cvs.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(pt,o.cam);
    const h=ray.intersectObjects(boards,false)[0];
    if(!h)return false;
    h.object.getWorldPosition(at);const m=o.man.position;   // only a board near you, on your floor
    return Math.hypot(at.x-m.x,at.z-m.z)<10&&Math.abs(at.y-m.y-2)<2.5;
  };
  o.cvs.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  o.cvs.addEventListener('pointerup',e=>{
    const d=down;down=null;
    if(!d||Math.hypot(e.clientX-d[0],e.clientY-d[1])>8||!o.can()||!hit(e))return;
    wasLocked=o.lock(true);pop.style.display='flex';
  });
};
