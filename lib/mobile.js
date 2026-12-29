// Phones and tablets only: marks the page and sizes the controls for Chrome's normal and "Desktop site" views.
(()=>{
  if(!matchMedia('(hover:none) and (pointer:coarse)').matches)return;
  const h=document.documentElement;h.classList.add('touch');
  const fit=()=>h.style.setProperty('--k',Math.max(1,Math.min(2.4,innerWidth/(screen.width||innerWidth))).toFixed(2));
  fit();addEventListener('resize',fit);
})();
