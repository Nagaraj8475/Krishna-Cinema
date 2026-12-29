/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* Whistle button: whistles from people in the hall. Sound only, the film keeps playing.
   The sounds are made by the browser itself (no sound files). */
(function(){
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

// one person's place in the hall: somewhere from left to right
function seat(out){
  if(!ac.createStereoPanner)return out;
  const p=ac.createStereoPanner();p.pan.value=rnd(-.85,.85);p.connect(out);return p;
}
// loudness of one sound: up quickly, held, then fading away
function shape(at,len,peak,rise){
  const g=ac.createGain();
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+rise);
  g.gain.setValueAtTime(peak,at+len*.7);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  return g;
}
// a whistle: a pure tone that slides through the given pitches, with a little flutter
function whistle(out,at,len,pitches,peak){
  const o=ac.createOscillator(),lfo=ac.createOscillator(),depth=ac.createGain(),g=shape(at,len,peak,.03);
  o.frequency.setValueAtTime(pitches[0],at);
  pitches.slice(1).forEach((f,i)=>o.frequency.exponentialRampToValueAtTime(f,at+len*(i+1)/(pitches.length-1)));
  lfo.frequency.value=rnd(18,32);depth.gain.value=rnd(30,80);lfo.connect(depth);depth.connect(o.frequency);
  o.connect(g);g.connect(out);
  [o,lfo].forEach(n=>{n.start(at);n.stop(at+len+.05)});
}
const KINDS={
  whistle:{label:'\uD83D\uDE19 Whistle (H)',code:'KeyH',make(out,t){
    for(let i=0;i<3;i++){
      const at=t+(i?i*.6+rnd(0,.2):0),to=seat(out),f=rnd(1700,2600),peak=rnd(.07,.16);
      if(i===0){whistle(to,at,.28,[f*.8,f*1.5],peak);whistle(to,at+.36,.6,[f*.8,f*1.4,f*.7],peak)}   // wolf whistle
      else if(i===1)[0,.17,.34].forEach(d=>whistle(to,at+d,.13,[f,f*1.3],peak));                      // short toots
      else whistle(to,at,rnd(.7,1.1),[f*.8,f*1.35,f*1.3],peak);                                          // long whistle
    }
  }},
};

const pressed={};
function play(name){
  if(performance.now()-(pressed[name]||-1e4)<700)return;pressed[name]=performance.now();
  initAudio();if(!ac)return;
  ac.resume().then(()=>{
    const out=ac.createGain();out.gain.value=muted?0:.8*v.volume;out.connect(soundBus());
    KINDS[name].make(out,ac.currentTime+.02);
  }).catch(()=>{});
}

// the button, right after the Cheer button
let after=document.getElementById('cheer')||document.getElementById('open');
Object.entries(KINDS).forEach(([name,kind])=>{
  const b=document.createElement('button');
  b.id=name;b.textContent=kind.label;b.className='main';
  b.onclick=()=>{play(name);b.blur()};
  after.after(b);after=b;
});

// key H: like C, it makes the sound without bringing up the hidden buttons
addEventListener('keydown',e=>{
  const name=Object.keys(KINDS).find(n=>KINDS[n].code===e.code);
  if(!name||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('textarea,input[type=text],input[type=number]'))return;
  e.stopPropagation();
  if(!e.repeat)play(name);
},true);
})();
