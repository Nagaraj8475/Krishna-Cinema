/* Krishna Cinema (c) 2026 Nagaraj Pattar. All rights reserved. ID: KC-NP-7Q4X9M2 */
/* Subtitles: a list beside the Audio button. Off, the tracks inside an MKV or MP4 file, or your own .srt / .vtt / .ass file. */
(function(){
const video=document.getElementById('video'),bar=document.getElementById('track');
const pick=document.createElement('select');
pick.id='subs';pick.title='Subtitles';pick.hidden=true;
pick.style.cssText='font:inherit;color:#f4ead8;background:#221d26;border:1px solid #3a3240;border-radius:10px;padding:8px;max-width:220px;cursor:pointer';
bar.after(pick);
const own=document.createElement('input');own.type='file';own.accept='.srt,.vtt,.ass,.ssa';own.hidden=true;document.body.appendChild(own);
const box=document.createElement('div');
box.style.cssText='position:fixed;pointer-events:none;text-align:center;white-space:pre-line;color:#fff;font-weight:600;line-height:1.3;text-shadow:0 0 3px #000,0 0 3px #000,1px 2px 4px #000;display:none';
// the words lie on the picture and BEHIND every menu, panel, button and message: they sit just above the
// picture in the page being shown (film view or walking view), and everything listed after them covers them
function layer(){
  const walk=window.cinemaWalk&&window.cinemaWalk.active(),host=document.getElementById(walk?'walk':'hall');
  const next=walk?document.getElementById('walkcv').nextSibling:document.getElementById('title');
  if(host&&box.parentNode!==host)host.insertBefore(box,next);
}
document.body.appendChild(box);

let tracks=[],on=-1,job=0;   // track: {name,cues:[{a,b,text}]}
function list(){
  pick.textContent='';
  const add=(value,text)=>{const o=document.createElement('option');o.value=value;o.textContent=text;pick.appendChild(o)};
  add('-1','Subtitles: Off');tracks.forEach((t,i)=>add(String(i),'Subtitles: '+t.name));add('file','Add subtitle file\u2026');
  pick.value=String(on);
}
pick.onchange=()=>{if(pick.value==='file'){own.click();pick.value=String(on)}else on=+pick.value;pick.blur()};
pick.onkeydown=e=>e.stopPropagation();
own.onchange=()=>{if(own.files[0])add(own.files[0]);own.value=''};

// ---------- text files ----------
function decode(bytes){
  if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
  if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch(e){return new TextDecoder('windows-1252').decode(bytes)}
}
const clean=s=>s.replace(/\{[^}]*\}/g,'').replace(/<[^>]*>/g,'').replace(/\\[Nn]/g,'\n').replace(/\\h/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').trim();
const secs=s=>s.replace(',','.').split(':').reduce((t,x)=>t*60+parseFloat(x),0);
function parseText(s){
  const cues=[];s=s.replace(/\r/g,'');
  if(/^Dialogue:/m.test(s))s.split('\n').forEach(line=>{
    if(!line.startsWith('Dialogue:'))return;const p=line.slice(9).split(',');
    cues.push({a:secs(p[1]),b:secs(p[2]),text:clean(p.slice(9).join(','))});
  });
  else s.split(/\n{2,}/).forEach(block=>{
    const l=block.split('\n'),i=l.findIndex(x=>x.includes('-->'));if(i<0)return;
    const m=l[i].match(/([\d:.,]+)\s*-->\s*([\d:.,]+)/);
    if(m)cues.push({a:secs(m[1]),b:secs(m[2]),text:clean(l.slice(i+1).join('\n'))});
  });
  return cues.filter(c=>c.text).sort((p,q)=>p.a-q.a);
}
async function add(file){
  const id=job,cues=parseText(decode(new Uint8Array(await file.arrayBuffer())));
  if(id!==job)return;
  if(!cues.length){alert('No subtitles were found in '+file.name);return}
  tracks.push({name:file.name.length>28?file.name.slice(0,26)+'\u2026':file.name,cues});on=tracks.length-1;pick.hidden=false;list();
}

// ---------- reading parts of a big file ----------
function reader(file){
  let start=0,buf=new Uint8Array(0);
  return async(pos,n)=>{
    n=Math.max(0,Math.min(n,file.size-pos));
    if(pos<start||pos+n>start+buf.length){start=pos;buf=new Uint8Array(await file.slice(pos,pos+Math.max(n,1<<20)).arrayBuffer())}
    return buf.subarray(pos-start,pos-start+n);
  };
}

// ---------- MKV ----------
function vint(b,i,keep){
  const f=b[i];if(!f)return null;let len=1,m=128;while(!(f&m)){m>>=1;len++}
  let val=keep?f:f&(m-1),all=(f&(m-1))===m-1;
  for(let k=1;k<len;k++){val=val*256+b[i+k];if(b[i+k]!==255)all=false}
  return{val,len,unknown:!keep&&all};
}
function*children(b){for(let i=0;i<b.length;){const id=vint(b,i,true);if(!id)return;const s=vint(b,i+id.len);if(!s)return;const at=i+id.len+s.len;yield[id.val,b.subarray(at,at+s.val)];i=at+s.val}}
const num=b=>b.reduce((t,x)=>t*256+x,0),str=b=>new TextDecoder().decode(b).replace(/\0+$/,'');
async function inflate(data){return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
async function mkv(file,id){
  const read=reader(file),found=new Map();
  let pos=0,scale=1e6,cluster=0,last=null,seen=0,breath=performance.now();
  const block=async(at,size)=>{
    const head=await read(at,12),t=vint(head,0);if(!t)return;
    const tr=found.get(t.val);last=null;if(!tr||size>65536)return;
    const b=await read(at,size),i=t.len,rel=(b[i]<<8|b[i+1])<<16>>16;
    let data=b.slice(i+3);
    if(tr.strip){const d=new Uint8Array(tr.strip.length+data.length);d.set(tr.strip);d.set(data,tr.strip.length);data=d}
    if(tr.zip)data=await inflate(data);
    let text=decode(data);
    if(tr.ass)text=text.split(',').slice(8).join(',');
    const a=(cluster+rel)*scale/1e9;
    last={a,b:a+4,text:clean(text)};if(last.text)tr.cues.push(last);
  };
  while(pos<file.size){
    if(id!==job)return;
    if(performance.now()-breath>12){await new Promise(r=>setTimeout(r,8));breath=performance.now()}   // never hold up the film
    const h=await read(pos,12),eid=vint(h,0,true);if(!eid)break;
    const s=vint(h,eid.len);if(!s)break;
    const at=pos+eid.len+s.len,e=eid.val;
    // Segment, Cluster and BlockGroup: go inside
    if(e===0x18538067||e===0x1F43B675||e===0xA0){pos=at;continue}
    if(s.unknown)break;
    if(e===0xE7)cluster=num(await read(at,s.val));
    else if(e===0xA3||e===0xA1)await block(at,s.val);
    else if(e===0x9B){if(last)last.b=last.a+num(await read(at,s.val))*scale/1e9;last=null}
    else if(e===0x1549A966){for(const[k,d]of children(await read(at,s.val)))if(k===0x2AD7B1)scale=num(d)}
    else if(e===0x1654AE6B){
      for(const[k,entry]of children(await read(at,s.val))){
        if(k!==0xAE)continue;
        const f={lang:'eng',name:'',cues:[]};let n=0,type=0,codec='',picture=false;
        for(const[c,d]of children(entry)){
          if(c===0xD7)n=num(d);else if(c===0x83)type=num(d);else if(c===0x86)codec=str(d);
          else if(c===0x22B59C)f.lang=str(d);else if(c===0x536E)f.name=str(d);
          else if(c===0x6D80)for(const[,enc]of children(d))for(const[c2,d2]of children(enc))if(c2===0x5034){
            let algo=0,settings=null;for(const[c3,d3]of children(d2)){if(c3===0x4254)algo=num(d3);if(c3===0x4255)settings=d3.slice()}
            if(algo===0)f.zip=true;else if(algo===3)f.strip=settings;else picture=true}
        }
        if(type!==17||picture||!/^S_TEXT\//.test(codec))continue;   // picture subtitles (PGS, VobSub) have no text to show
        f.ass=/ASS|SSA/.test(codec);found.set(n,f);
        tracks.push({name:(f.name||f.lang)+(f.name&&f.lang!=='und'?' ('+f.lang+')':''),cues:f.cues});
      }
      if(!found.size)return;
      pick.hidden=false;list();
    }
    pos=at+s.val;
  }
}

// ---------- MP4 / MOV ----------
async function mp4(file,id){
  const read=reader(file);let pos=0,moov=null;
  while(pos+8<=file.size){
    const h=await read(pos,16),v=new DataView(h.buffer,h.byteOffset,h.length);
    let size=v.getUint32(0),head=8;if(size===1){size=Number(v.getBigUint64(8));head=16}else if(!size)size=file.size-pos;
    if(size<head)return;
    if(str(h.subarray(4,8))==='moov'){moov=new Uint8Array(await file.slice(pos+head,pos+size).arrayBuffer());break}
    pos+=size;
  }
  if(!moov||id!==job)return;
  const view=b=>new DataView(b.buffer,b.byteOffset,b.length);
  const boxes=(b,type)=>{const out=[];for(let i=0;i+8<=b.length;){const n=view(b).getUint32(i);if(n<8)break;if(str(b.subarray(i+4,i+8))===type)out.push(b.subarray(i+8,i+n));i+=n}return out};
  const down=(b,...path)=>path.reduce((x,t)=>x&&boxes(x,t)[0],b);
  for(const trak of boxes(moov,'trak')){
    const mdia=down(trak,'mdia'),mdhd=down(mdia,'mdhd'),stbl=down(mdia,'minf','stbl'),stsd=down(stbl,'stsd');
    if(!stsd||!mdhd||str(stsd.subarray(12,16))!=='tx3g')continue;
    const wide=mdhd[0]===1,rate=view(mdhd).getUint32(wide?20:12),l=view(mdhd).getUint16(wide?32:20);
    const lang=String.fromCharCode(96+(l>>10&31),96+(l>>5&31),96+(l&31));
    const table=t=>{const b=down(stbl,t);return b&&view(b)};
    const sz=table('stsz'),sc=table('stsc'),ts=table('stts'),co=table('stco'),co64=table('co64');
    if(!sz||!sc||!ts||!(co||co64))continue;
    const sizes=[],times=[];for(let i=0;i<sz.getUint32(8);i++)sizes.push(sz.getUint32(4)||sz.getUint32(12+i*4));
    let t=0;for(let i=0;i<ts.getUint32(4);i++)for(let k=0;k<ts.getUint32(8+i*8);k++){const d=ts.getUint32(12+i*8);times.push([t/rate,(t+d)/rate]);t+=d}
    const cues=[],chunks=(co||co64).getUint32(4);let s=0,r=0;
    for(let c=0;c<chunks&&s<sizes.length;c++){
      while(r+1<sc.getUint32(4)&&sc.getUint32(8+(r+1)*12)<=c+1)r++;
      let at=co?co.getUint32(8+c*4):Number(co64.getBigUint64(8+c*8));
      for(let k=0;k<sc.getUint32(12+r*12)&&s<sizes.length;k++,s++){
        const b=await read(at,sizes[s]),n=b[0]<<8|b[1],text=clean(decode(b.subarray(2,2+n)));
        if(text&&times[s])cues.push({a:times[s][0],b:times[s][1],text});
        at+=sizes[s];
      }
    }
    if(id!==job)return;
    if(cues.length){tracks.push({name:lang==='und'?'Track '+(tracks.length+1):lang,cues});pick.hidden=false;list()}
  }
}

// ---------- a new film ----------
function open(file){
  const id=++job;tracks=[];on=-1;
  const sound=file.type.startsWith('audio/');
  pick.hidden=sound;list();if(sound)return;
  if(/\.(mkv|webm)$/i.test(file.name))mkv(file,id).catch(e=>console.warn('subtitles',e));
  else if(/\.(mp4|m4v|mov)$/i.test(file.name))mp4(file,id).catch(e=>console.warn('subtitles',e));
}

// ---------- show the words along the foot of the screen, wherever you watch from ----------
// true when a seat plan, booking window, screen list or title card is in front of the film
function covered(){
  if(typeof card!=='undefined'&&card)return true;
  return ['seatmap','screens','wmodal'].some(id=>{const e=document.getElementById(id);return !!e&&e.getClientRects().length>0});
}
function screenBox(){
  if(window.cinemaWalk&&window.cinemaWalk.active())return window.cinemaWalk.screenRect();
  const r=window.view3d&&window.view3d.screenRect();
  if(r!==undefined)return r;
  const f=document.getElementById('screen').getBoundingClientRect();
  return f.width?f:null;
}
// subtitles belong to the IMAX and Simple views only: not the 3D view, and not the walk-through (also 3D)
function in3D(){return !!((window.cinemaWalk&&window.cinemaWalk.active())||(window.view3d&&window.view3d.isOn()))}
let due=0;
function show(now){
  requestAnimationFrame(show);
  if(now<due)return;due=now+100;
  const d3=in3D();pick.style.display=d3?'none':'';
  if(d3){box.style.display='none';return}
  const t=video.currentTime,words=on>=0&&tracks[on]?tracks[on].cues.filter(c=>t>=c.a&&t<c.b).map(c=>c.text).join('\n'):'';
  const r=words&&!covered()&&screenBox();
  // only on the picture: hide when the foot of the screen is out of view
  if(!r||r.top+r.height*.96>innerHeight||r.top+r.height*.96<0){box.style.display='none';return}
  const left=Math.max(0,r.left),width=Math.min(innerWidth,r.left+r.width)-left,foot=r.top+r.height*.96;
  layer();box.textContent=words;box.style.display='block';
  box.style.left=left+'px';box.style.width=width+'px';box.style.bottom=(innerHeight-foot)+'px';
  box.style.fontSize=Math.max(10,Math.min(42,r.height*.065))+'px';
}
requestAnimationFrame(show);
list();
window.subs={open,add};
})();
