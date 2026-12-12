/* Dilly rope scrollbar: the page scrollbar becomes a thick rope, two hands pull it as the page scrolls.
   Desktop only (fine pointer, wide screen); phones keep their own invisible scrollbar. */
(function(){
 if(window.__rope)return;window.__rope=1;
 const mq=matchMedia('(pointer:fine) and (min-width:900px)');
 if(!mq.matches)return;
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const css=`
html.rope-doc,.rope-host{scrollbar-width:none!important}html.rope-doc::-webkit-scrollbar,.rope-host::-webkit-scrollbar{display:none}
#rope{position:fixed;top:0;right:0;height:100vh;width:78px;z-index:2147480000;pointer-events:none;overflow:hidden;transition:opacity .3s}
#rope.off{opacity:0}
#rope .cord{position:absolute;z-index:1;top:-20px;bottom:-20px;right:24px;width:18px;border-radius:9px;pointer-events:auto;cursor:grab;
 background:linear-gradient(90deg,rgba(60,30,0,.45),rgba(255,240,210,.35) 32%,rgba(255,240,210,0) 55%,rgba(60,30,0,.5)),
 repeating-linear-gradient(-58deg,#C99A5B 0 6px,#8E6431 6px 8px,#E2BD84 8px 14px,#8E6431 14px 16px);
 box-shadow:2px 0 6px rgba(20,16,42,.18)}
#rope .cord:active,#rope.drag .cord{cursor:grabbing}
#rope svg{position:absolute;right:0;width:78px;height:56px;overflow:visible;pointer-events:auto;cursor:grab;will-change:transform}
#rope .open{display:none}#rope svg.rel .open{display:inline}#rope svg.rel .grip{display:none}
`;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 const SK='#F6C9A0',SH='#E2A574',LN='#14102A',SL='#14102A',CF='#FF7A1A';
 /* a fist closed around the rope (rope runs at x 36..54), sleeve comes in from the right edge */
 const grip=`<g class="grip">
  <path d="M58 14 L80 9 L80 47 L58 42 Z" fill="${SL}"/><path d="M56 15 L62 13.6 L62 42.4 L56 41 Z" fill="${CF}"/>
  <rect x="34" y="9" width="27" height="38" rx="12" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="28" y="12" width="20" height="8.5" rx="4.2" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="27" y="20" width="21" height="8.5" rx="4.2" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="27" y="28" width="21" height="8.5" rx="4.2" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="29" y="36" width="19" height="8" rx="4" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <path d="M33 16 h11 M32 24 h12 M32 32 h12 M34 40 h10" stroke="${SH}" stroke-width="2" stroke-linecap="round"/>
  <path d="M55 12 C48 6 38 6 33 11 C31 14 34 16 38 15 C42 14 46 15 50 18" fill="${SK}" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/>
 </g>`;
 /* the same hand opened, sliding back along the rope to take a new grip */
 const open=`<g class="open">
  <path d="M60 15 L80 11 L80 45 L60 41 Z" fill="${SL}"/><path d="M58 16 L64 14.6 L64 41.4 L58 40 Z" fill="${CF}"/>
  <rect x="44" y="12" width="19" height="32" rx="10" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="25" y="13" width="26" height="7" rx="3.5" fill="${SK}" stroke="${LN}" stroke-width="2" transform="rotate(-8 51 16)"/>
  <rect x="23" y="21" width="28" height="7" rx="3.5" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="24" y="29" width="27" height="7" rx="3.5" fill="${SK}" stroke="${LN}" stroke-width="2"/>
  <rect x="28" y="37" width="23" height="6.5" rx="3.2" fill="${SK}" stroke="${LN}" stroke-width="2" transform="rotate(8 51 40)"/>
  <path d="M52 13 C47 5 41 3 37 5 C35 7 37 9 40 9 C44 9 47 12 49 16" fill="${SK}" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/>
 </g>`;
 const box=document.createElement('div');box.id='rope';box.setAttribute('aria-hidden','true');
 box.innerHTML=`<div class="cord"></div><svg class="h1" viewBox="0 0 78 56">${grip}${open}</svg><svg class="h2" viewBox="0 0 78 56">${grip}${open}</svg>`;
 const mount=()=>{document.body.appendChild(box);scan();draw()};
 const cord=box.querySelector('.cord'),h=[box.querySelector('.h1'),box.querySelector('.h2')];
 const STROKE=56,CYCLE=STROKE*2; /* one hand pulls the rope STROKE px, then the other takes over */
 /* the rope follows whatever is scrolling: the page itself or a full-screen panel (dashboard, exam, Hall) */
 let host=null,raf=0;
 const isDoc=x=>x===document||x===document.documentElement||x===document.body;
 function info(x){
  if(isDoc(x)){const de=document.documentElement;return {top:0,h:innerHeight,right:0,y:scrollY,max:de.scrollHeight-innerHeight}}
  const r=x.getBoundingClientRect();return {top:r.top,h:r.height,right:innerWidth-r.right,y:x.scrollTop,max:x.scrollHeight-x.clientHeight}}
 function fits(x){
  if(!x)return false;
  if(isDoc(x))return info(document).max>4&&getComputedStyle(document.documentElement).overflowY!=='hidden';
  if(!x.isConnected)return false;const cs=getComputedStyle(x);
  if(!/(auto|scroll)/.test(cs.overflowY)||x.scrollHeight<=x.clientHeight+4)return false;
  const r=x.getBoundingClientRect();
  return r.height>=innerHeight*.55&&r.width>=innerWidth*.45&&r.right>=innerWidth-80&&cs.visibility!=='hidden'}
 function setHost(x){
  if(x&&isDoc(x))x=document;if(x===host)return;
  if(host&&host!==document)host.classList.remove('rope-host');
  document.documentElement.classList.toggle('rope-doc',x===document);
  if(x&&x!==document)x.classList.add('rope-host');host=x;ask()}
 function scan(){
  if(host&&fits(host)&&top(host))return;
  box.style.visibility='hidden';
  const st=document.elementsFromPoint(innerWidth-40,innerHeight/2);box.style.visibility='';
  for(const e of st){if(box.contains(e))continue;for(let n=e;n&&n!==document.documentElement;n=n.parentElement)if(n!==document.body&&fits(n))return setHost(n);break}
  setHost(fits(document)?document:null)}
 function top(x){if(x===document)return true;const r=x.getBoundingClientRect();box.style.visibility='hidden';
  const e=document.elementFromPoint(Math.min(innerWidth-40,r.right-40),r.top+r.height/2);box.style.visibility='';return !!e&&x.contains(e)}
 function draw(){raf=0;
  if(!host){box.classList.add('off');return}
  const m=info(host);box.classList.toggle('off',m.max<4);
  box.style.top=m.top+'px';box.style.height=m.h+'px';box.style.right=m.right+'px';
  const y=m.y;cord.style.backgroundPosition=`0 0,0 ${y}px`;
  const prog=m.max>0?Math.min(1,Math.max(0,y/m.max)):0;
  const anchor=40+prog*(m.h-80-STROKE); /* the hands sit where the old scroll thumb would be */
  for(let i=0;i<2;i++){
   let p=((y/CYCLE)+i*.5)%1;if(p<0)p+=1;
   const g=p<.5; /* gripping half: hand moves with the rope; other half: it opens and slides back */
   const t=g?p*2:(p-.5)*2;
   const dy=calm?(i?STROKE*.6:0):(g?t*STROKE:(1-t)*STROKE);
   const dx=g?0:4+Math.sin(t*Math.PI)*16;
   /* the free hand travels back behind the rope, a little smaller, so the two hands never collide */
   h[i].style.transform=`translate(${dx}px,${anchor+dy-28}px)`+(g?'':' scale(.9)');
   h[i].classList.toggle('rel',!g&&!calm);h[i].style.zIndex=g?2:0;
  }
 }
 function ask(){if(!raf)raf=requestAnimationFrame(draw)}
 addEventListener('scroll',e=>{const t=e.target;if(t===host||(isDoc(t)&&host===document))return ask();if(fits(t))setHost(t)},{capture:true,passive:true});
 addEventListener('resize',()=>{scan();ask()});
 setInterval(()=>{if(!drag){scan();ask()}},700);
 /* drag the rope or a hand to scroll, like the old scrollbar thumb */
 let drag=null;
 function down(e){if(e.button!==0||!host)return;e.preventDefault();drag={y:e.clientY,s:info(host).y};box.classList.add('drag');
  addEventListener('pointermove',move);addEventListener('pointerup',up,{once:true});}
 function move(e){if(!drag||!host)return;const m=info(host),span=m.h-80-STROKE,v=drag.s+(e.clientY-drag.y)*(m.max/Math.max(1,span));
  if(host===document)scrollTo(0,v);else host.scrollTop=v}
 function up(){drag=null;box.classList.remove('drag');removeEventListener('pointermove',move)}
 cord.addEventListener('pointerdown',down);h.forEach(x=>x.addEventListener('pointerdown',down));
 if(document.body)mount();else addEventListener('DOMContentLoaded',mount);
})();
