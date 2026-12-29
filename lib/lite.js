/* Phones and tablets only: a lighter theatre, so it can load on smaller phones. Computers are not affected.
   Add ?lite=0 to the address to turn it off, or ?lite=1 to try it on a computer. */
(()=>{
  const q=/[?&]lite=([01])/.exec(location.search);
  const lite=q?q[1]==='1':false;
  window.CINEMA_LITE=lite;
  if(!lite||!window.THREE)return;
  const T=window.THREE;
  // round shapes use fewer sides (shape -> which of its numbers count the sides)
  const sides={SphereGeometry:[1,2],CylinderGeometry:[3],ConeGeometry:[2],TorusGeometry:[2,3],CircleGeometry:[1]};
  const usual={SphereGeometry:[,32,16],CylinderGeometry:[,,,32],ConeGeometry:[,,32],TorusGeometry:[,,12,48],CircleGeometry:[,32]};
  for(const name in sides){
    const Base=T[name];
    T[name]=class extends Base{constructor(...a){
      for(const i of sides[name]){const n=a[i]===undefined?usual[name][i]:a[i];a[i]=n>6?Math.max(6,Math.ceil(n/2)):n}
      super(...a);
    }};
  }
  // the many small lamps are the heaviest part for a phone: one even light takes their place in each scene
  const add=T.Object3D.prototype.add,filled=new WeakSet();
  T.Object3D.prototype.add=function(...o){
    if(o.length===1&&o[0]&&o[0].isPointLight){
      if(this.isScene&&!filled.has(this)){filled.add(this);add.call(this,new T.AmbientLight(0xffe2c0,.62))}
      return this;
    }
    return add.apply(this,o);
  };
  const Ren=T.WebGLRenderer;
  T.WebGLRenderer=class extends Ren{constructor(o){super(Object.assign({},o,{antialias:false}))}};
  // the second 3D hall (lib/view3d.js) is left out, so "Stand up & walk" is connected here
  addEventListener('DOMContentLoaded',()=>{
    const b=document.getElementById('standbtn');
    if(b){b.hidden=false;b.onclick=()=>{if(window.cinemaWalk)window.cinemaWalk.resume()}}
  });
})();
