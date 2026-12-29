/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
// Balcony recliner: a button, shown while you sit in rows J-P, that tilts your backrest and lifts your footrest
(()=>{
  const R=window.recline={t:0,on:false};
  const b=document.createElement('button');b.type='button';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);white-space:nowrap;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9999;display:none;padding:6px 12px;border-radius:999px;border:1px solid #e0b45a;background:#4a0710;color:#ffe6a8;font:600 14px Poppins,system-ui,sans-serif;cursor:pointer';
  b.onclick=()=>{R.on=!R.on};document.body.appendChild(b);
  // the same choice as the last button in the control box, for watching the film
  const inBox=document.getElementById('reclinebtn');
  if(inBox)inBox.onclick=()=>{R.on=!R.on};
  const seat=()=>{
    const w=window.cinemaWalk;
    if(w&&w.active&&w.active())return w.seatedId&&w.seatedId();
    const v=window.view3d;return v&&v.isOn&&v.isOn()?v.seatId():null;
  };
  // the other people: a random half of those seated in the balcony recline, picked afresh on every visit
  let relaxed=new Set(),inside=false;
  const pick=()=>{
    const ids=[...new Set((window.RECLINERS||[]).filter(r=>r.seat&&r.seat.who).map(r=>r.id))];
    for(let i=ids.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[ids[i],ids[j]]=[ids[j],ids[i]]}
    relaxed=new Set(ids.slice(0,Math.round(ids.length/2)));
  };
  const inBalcony=id=>{
    const w=window.cinemaWalk;
    if(w&&w.active&&w.active())return !!(w.inBalcony&&w.inBalcony());
    return !!id&&/^[J-P]\d+$/.test(id);
  };
  // the walk-through joins still things into big meshes: rewrite the moved pieces inside them
  const rebake=list=>{
    const T=window.THREE,m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
    (list||[]).forEach(o=>{const b=o.userData.baked,home=o.userData.home;if(!b||!home||o.userData.gone)return;
      home.updateWorldMatrix(true,false);o.updateMatrix();m.multiplyMatrices(home.matrixWorld,o.matrix);nm.getNormalMatrix(m);
      const a=o.geometry.attributes,at=b.geo.built.attributes;
      for(let i=0;i<b.n;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(m);at.position.setXYZ(b.from+i,v.x,v.y,v.z);
        if(at.normal){v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();at.normal.setXYZ(b.from+i,v.x,v.y,v.z)}
      }
      at.position.needsUpdate=true;if(at.normal)at.normal.needsUpdate=true;
    });
  };
  // lean a seated person back with legs up (k=1), or sit them upright again (k=0)
  const pose=(p,k)=>{
    const T=window.THREE,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.34*k),hip=new T.Vector3(0,.82,0);
    // legs are the parts with a knee; everything else leans (child order is not relied on)
    const pieces=[...p.children,...(p.userData.parts||[]).filter(o=>o.userData.home===p)];
    pieces.forEach(c=>{
      if(c.userData.knee){c.userData.knee.rotation.x=1.45-1.2*k;return}
      const o=c.userData.upright||(c.userData.upright={p:c.position.clone(),q:c.quaternion.clone()});
      c.position.copy(o.p).sub(hip).applyQuaternion(q).add(hip);c.quaternion.copy(q).multiply(o.q);
    });
    rebake(p.userData.parts);
  };
  R.pose=pose;
  let last=performance.now(),mine=null;
  (function tick(now){
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    const id=seat(),ok=!!id&&/^[J-P]\d+$/.test(id);
    if(!ok||id!==mine){R.on=false;R.t=0;mine=ok?id:null}
    R.t+=((R.on?1:0)-R.t)*Math.min(1,dt*3);
    // while the avatar walks or sits in the hall the button stays on the page; while watching it is in the control box
    const walking=!!(window.cinemaWalk&&cinemaWalk.active&&cinemaWalk.active());
    b.style.display=ok&&walking?'block':'none';
    if(inBox)inBox.hidden=!ok||walking;
    const text=R.on?'\u{1F4BA} Sit upright':'\u{1F6CB}\uFE0F Recline seat';if(b.textContent!==text)b.textContent=text;
    if(inBox&&inBox.textContent!==text)inBox.textContent=text;
    const now_in=inBalcony(id);if(now_in&&!inside)pick();inside=now_in;
    if(!relaxed.size)pick();
    (window.RECLINERS||[]).forEach(r=>{
      const who=r.seat&&r.seat.who,lie=!!who&&r.id!==mine&&relaxed.has(r.id),p=lie?who:null;
      if(r.posed!==p){if(r.posed)pose(r.posed,0);if(p)pose(p,1);r.posed=p}
      const k=r.id===mine?R.t:lie?1:0;if(Math.abs((r.k||0)-k)>.002||(k===0&&r.k)){r.k=k;r.back.rotation.x=.34*k;r.foot.rotation.x=1.35*k;rebake(r.parts)}});
    requestAnimationFrame(tick);
  })(last);
})();
