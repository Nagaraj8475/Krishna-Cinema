/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* Cheer button: press it when the hero enters. The hall claps and shouts, and paper bits fly. The film keeps playing. */
(function(){
const btn=document.createElement('button');
btn.id='cheer';btn.textContent='\uD83C\uDF89 Cheer (C)';btn.className='main';
document.getElementById('open').after(btn);

// ---------- the sounds, made by the browser itself (no sound files) ----------
// kit: the parts each blast mixes: roar (seconds), claps, booms (times)
function sound(kit){
  initAudio();if(!ac)return;
  ac.resume().then(()=>{
    const t=ac.currentTime+.02,out=ac.createGain();out.gain.value=muted?0:.8*v.volume;out.connect(soundBus());
    const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=noise.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const burst=(at,len,type,freq,q,peak,rise)=>{
      const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
      s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+rise);g.gain.exponentialRampToValueAtTime(.0001,at+len);
      s.connect(f);f.connect(g);g.connect(out);s.start(at,Math.random());s.stop(at+len+.05);
    };
    const tone=(at,len,from,to,peak)=>{
      const o=ac.createOscillator(),g=ac.createGain();
      o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+len*.4);
      g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+.02);g.gain.exponentialRampToValueAtTime(.0001,at+len);
      o.connect(g);g.connect(out);o.start(at);o.stop(at+len+.05);
    };
    burst(t,kit.roar,'bandpass',700,.8,.45,.35);burst(t+.1,kit.roar-.5,'bandpass',1500,1.2,.22,.5);
    for(let i=0;i<kit.claps;i++){const at=Math.random()*(kit.roar-1);burst(t+at,.05,'bandpass',1200+Math.random()*1800,1.5,.35*(1-at/kit.roar),.004)}
    (kit.booms||[]).forEach(at=>{tone(t+at,.7,160,40,.7);burst(t+at,.6,'lowpass',900,.7,.7,.008);
      for(let i=0;i<14;i++)burst(t+at+.15+Math.random()*.6,.04,'highpass',3000,1,.2,.003)});
  }).catch(()=>{});
}

// ---------- the pictures ----------
const cv=document.createElement('canvas'),g=cv.getContext('2d');
cv.style.cssText='position:fixed;left:0;top:0;pointer-events:none;z-index:70;display:none';
document.body.appendChild(cv);
const COLOURS=['#ffd23f','#ff4d6d','#3ddc97','#4cc9f0','#f8f9fa','#ff9f1c'].map(c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)));
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
let bits=[],later=[],raf=0,last=0;
// one bit of paper: place, speed, pull downwards, top falling speed, drag, size, colour, how long it waits
const add=o=>bits.push(Object.assign({a:rnd(0,7),spin:rnd(-12,12),c:pick(COLOURS),wait:0,age:0},o));

// In a dark hall the paper has no light of its own: it only catches the light of the film.
const probe=document.createElement('canvas'),pg=probe.getContext('2d',{willReadFrequently:true});
probe.width=probe.height=1;
let light=[110,120,150],probed=0;
function readLight(now){
  if(now-probed<120||v.readyState<2||!v.videoWidth)return;probed=now;
  try{pg.drawImage(v,0,0,1,1);light=[...pg.getImageData(0,0,1,1).data].slice(0,3)}catch(e){}
}
// film playing with the lights Dim or Off: the paper and the puffs are black
const dark=()=>document.getElementById('hall').classList.contains('playing')&&lamp!=='on';
// shine: 0 = turned away, 1 = the flat side flashes towards you
// watching from the projector chair: the Cheer button's paper keeps its colours
const booth=()=>!!(window.cinemaWalk&&window.cinemaWalk.active()&&window.cinemaWalk.inBooth());
const lit=(c,shine)=>booth()?'rgb('+c.join()+')':dark()?'#000':'rgb('+c.map((x,i)=>x*(.09+(.2+.35*shine)*(.25+.75*light[i]/255))|0).join()+')';

const STYLES={
  // blasts from the left and right sides, three times
  sides:{kit:{roar:5,claps:120,booms:[0,.9,1.8]},make(w,h){
    [0,.9,1.8].forEach((at,n)=>[0,1].forEach(right=>{
      const x=right?w:0,y=h*[.75,.55,.8][n];later.push({at,x,y});
      for(let i=0;i<130;i++){const a=rnd(-.95,.25),sp=w*rnd(.25,1.15);
        add({x,y,vx:(right?-1:1)*Math.cos(a)*sp,vy:Math.sin(a)*sp,pull:h*.7,max:h*.3,drag:1.7,s:rnd(5,11),wait:at})}
    }))}},
  // blasts from the bottom: left to right one after another, then all together
  bottom:{kit:{roar:6,claps:200,booms:[0,.3,.6,.9,1.2,2.1]},make(w,h){
    const shot=(at,x,n,power)=>{later.push({at,x,y:h});
      for(let i=0;i<n;i++){const a=rnd(-.3,.3),sp=h*rnd(.5,power);
        add({x,y:h+8,vx:Math.sin(a)*sp*1.3,vy:-Math.cos(a)*sp,pull:h*.65,max:h*.22,drag:1.1,s:rnd(4,10),wait:at+rnd(0,.12)})}};
    const spots=[.1,.3,.5,.7,.9];
    spots.forEach((f,n)=>shot(n*.3,w*f,75,2));
    spots.forEach(f=>shot(2.1,w*f,55,2.4));
  }},
  // long paper strips: blasted up from the bottom, and more showering down from above
  strips:{kit:{roar:6.5,claps:240,booms:[0,.5,1]},make(w,h){
    [0,.5,1].forEach((at,n)=>[[.15,.85],[.35,.65],[.5]][n].forEach(f=>{const x=w*f;later.push({at,x,y:h});
      for(let i=0;i<45;i++){const a=rnd(-.35,.35),sp=h*rnd(.7,2.3);
        add({x,y:h+20,vx:Math.sin(a)*sp*1.3,vy:-Math.cos(a)*sp,pull:h*.65,max:h*.25,drag:1,s:rnd(24,46),long:true,wait:at+rnd(0,.12),spin:rnd(-7,7)})}}));
    for(let i=0;i<190;i++)add({x:rnd(0,w),y:-rnd(30,60),vx:rnd(-40,40),vy:h*rnd(.15,.4),pull:h*.15,max:h*rnd(.22,.4),drag:.3,s:rnd(24,46),long:true,wait:rnd(0,2.5),spin:rnd(-5,5)})
  }}
};

// the effect is drawn only over the cinema screen, and follows it as the view moves
function screenBox(){
  if(window.cinemaWalk&&window.cinemaWalk.active())return window.cinemaWalk.screenRect();
  const r=window.view3d&&window.view3d.screenRect();
  if(r!==undefined)return r;
  const f=document.getElementById('screen').getBoundingClientRect();   // the flat view
  return f.width?f:null;
}
function place(){
  const r=screenBox();cv.style.visibility=r?'visible':'hidden';
  if(r){cv.style.left=r.left+'px';cv.style.top=r.top+'px';cv.style.width=r.width+'px';cv.style.height=r.height+'px'}
  return r;
}
let due=0;   // 60 pictures a second
function step(now){
  if(now<due-3){raf=requestAnimationFrame(step);return}due=Math.max(due+1000/60,now);
  place();
  const dt=Math.min(.05,(now-last)/1000),w=cv.width,h=cv.height;last=now;
  readLight(now);
  g.clearRect(0,0,w,h);
  // a soft puff of light where each blast goes off
  later.forEach(f=>{f.at-=dt;if(f.at<=0){const k=-f.at/.3;if(k<1){const r=10+k*Math.min(w,h)*.1,s=g.createRadialGradient(f.x,f.y,0,f.x,f.y,r);
    const rgb=dark()?'0,0,0':'255,220,150';s.addColorStop(0,'rgba('+rgb+','+.35*(1-k)+')');s.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=s;g.beginPath();g.arc(f.x,f.y,r,0,7);g.fill()}}});
  later=later.filter(f=>f.at>-.3);
  bits=bits.filter(p=>!(p.y>h+70&&p.vy>0)&&p.age<9);
  bits.forEach(p=>{
    if(p.wait>0){p.wait-=dt;return}
    p.age+=dt;p.vy+=p.pull*dt;if(p.vy>p.max)p.vy=p.max;p.vx*=Math.max(0,1-p.drag*dt);
    p.a+=p.spin*dt;p.x+=p.vx*dt+Math.sin(p.a)*.6;p.y+=p.vy*dt;
    const flip=Math.abs(Math.cos(p.a*1.7));
    g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=.9;
    g.fillStyle=lit(p.c,Math.max(0,flip-.85)/.15);
    if(p.long){const t=1.5+4*flip;g.strokeStyle=g.fillStyle;g.lineWidth=t;g.beginPath();g.moveTo(-p.s/2,0);g.quadraticCurveTo(0,Math.sin(p.a*2.3)*p.s*.28,p.s/2,0);g.stroke()}   // a strip that bends as it falls
    else g.fillRect(-p.s/2,-p.s/3*flip,p.s,p.s*.66*flip+1);
    g.restore();
  });
  if(bits.length||later.length)raf=requestAnimationFrame(step);else{raf=0;cv.style.display='none'}
}

// every effect comes once, in a random order, before any of them comes again
let bag=[],previous='',pressed=0;
function cheer(){
  if(performance.now()-pressed<700)return;pressed=performance.now();
  if(!bag.length){bag=Object.keys(STYLES).sort(()=>Math.random()-.5);if(bag[bag.length-1]===previous)bag.unshift(bag.pop())}
  const name=previous=bag.pop(),style=STYLES[name];
  const r=place();sound(style.kit);
  if(!r)return;   // the screen is not in view: sound only
  cv.width=Math.round(r.width);cv.height=Math.round(r.height);cv.style.display='block';cv.dataset.style=name;
  bits=[];later=[];style.make(cv.width,cv.height);
  const k=Math.max(.35,Math.min(1,r.width/innerWidth));bits.forEach(p=>p.s*=k);   // smaller paper on a smaller screen
  if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
}
btn.onclick=()=>{cheer();btn.blur()};
addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)cheer()});
})();
