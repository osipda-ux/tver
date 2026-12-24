'use strict';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Smooth section jumps without changing native focus, touch or wheel scrolling.
all('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
  if(calm.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.classList.contains('skip'))return;
  const section=document.getElementById(link.hash.slice(1));
  if(!section)return;
  e.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  section.tabIndex=-1;
  section.focus({preventScroll:true});
  section.scrollIntoView({behavior:'smooth'});
}));
const easeOut = 'cubic-bezier(.23,1,.32,1)';
const point = $('#point'), card = $('#spec-card');
const notes = [
  ['При ремонте статора мастера укладывают новую обмотку в пазы. В фильме показано, как устроена мастерская.','tour'],
  ['Посмотрите, какие специалисты работают с оборудованием и чему владельцы готовы обучить преемника.','people'],
  ['На экскурсии можно проследить путь оборудования от въезда в цех до испытательного участка.','tour'],
  ['Грузоподъёмность и высота подъёма определяют, какие заказы можно принять в работу. Посмотрите цех изнутри.','tour']
];
function showPoint(on){
  point.setAttribute('aria-expanded',String(on));
  card.hidden=!on;
}
function updatePoint(){
  showPoint(false);
  point.setAttribute('aria-label','Подробнее о фото «'+photos[slides[current]]+'»');
  $('#spec-card strong').textContent=photos[slides[current]];
  $('#spec-card p').textContent=notes[current][0];
}
updatePoint();
point.onclick=()=>showPoint(card.hidden);
$('#point-play').onclick=()=>{
  showPoint(false);
  point.focus({preventScroll:true});
  playFilm('long',notes[current][1]);
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !card.hidden){showPoint(false);point.focus({preventScroll:true})}
});
document.addEventListener('click',e=>{if(!e.target.closest('.focus-point'))showPoint(false)});
function changePhoto(img,key){
  const next=imgPath(key);
  if(img.getAttribute('src')===next)return;
  const container=img.parentElement;
  container.querySelector('.fade-clone')?.remove();
  const canFade=!calm.matches && img.complete && img.naturalWidth;
  let previous;
  if(canFade && img!==$('#lightbox img')){
    previous=img.cloneNode();
    previous.removeAttribute('id');
    previous.classList.add('fade-clone');
    previous.setAttribute('aria-hidden','true');
    img.after(previous);
  }
  img.alt=photos[key];
  img.src=next;
  if(!canFade)return;
  img.decode().then(()=>{
    if(previous?.isConnected){
      const fade=previous.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out',fill:'forwards'});
      fade.onfinish=()=>previous.remove();
    }else if(!previous && img.getAttribute('src')===next){
      img.animate([{opacity:.45},{opacity:1}],{duration:240,easing:easeOut});
    }
  }).catch(()=>previous?.remove());
}
function dismiss(dialog){
  if(dialog.classList.contains('leaving'))return;
  if(dialog===player)video.pause();
  if(calm.matches){dialog.close();return}
  dialog.classList.add('leaving');
  setTimeout(()=>{dialog.close();dialog.classList.remove('leaving')},175);
}
all('dialog').forEach(el=>el.addEventListener('cancel',e=>{e.preventDefault();dismiss(el)}));

// Animate only the panels being changed. Release fixed heights after every transition.
const motions=new WeakMap();
function expand(item,opening){
  const start=item.getBoundingClientRect().height;
  motions.get(item)?.cancel();
  item.open=opening;
  const end=item.getBoundingClientRect().height;
  if(calm.matches || start===end){delete item.dataset.closing;return}
  if(!opening){item.dataset.closing='true';item.open=true}
  else delete item.dataset.closing;
  const anim=item.animate([{height:start+'px',overflow:'hidden'},{height:end+'px',overflow:'hidden'}],
    {duration:310,easing:easeOut});
  motions.set(item,anim);
  anim.onfinish=()=>{
    if(motions.get(item)!==anim)return;
    item.open=opening;
    delete item.dataset.closing;
    motions.delete(item);
  };
}
all('details').forEach(item=>{
  item.removeAttribute('name');
  item.querySelector('summary').onclick=e=>{
    e.preventDefault();
    const opening=!item.open || !!item.dataset.closing;
    if(opening && item.closest('#process')){
      all('#process details[open]').forEach(s=>{if(s!==item&&!s.dataset.closing)expand(s,false)});
      selectOperation(item);
    }
    expand(item,opening);
  };
});

const panel=$('.process-show'), sample=$('#sample'), sampleButton=$('#sample-toggle');
const still=$('.return-photo'), progress=$('.sample-controls i');
let activeClip='coil', inView=false, offered=false;
function clipState(){
  sampleButton.classList.toggle('playing',!sample.paused);
  sampleButton.setAttribute('aria-label',sample.paused?'Воспроизвести фрагмент':'Приостановить фрагмент');
}
function resetClip(){
  sample.pause();
  panel.classList.remove('show-clip');
  if(sample.readyState)sample.currentTime=0;
  progress.style.transform='scaleX(0)';
  clipState();
}
function runClip(){
  const url='media/shop/'+activeClip+'.mp4';
  if(sample.getAttribute('src')!==url)sample.src=url;
  sample.muted=true;
  panel.classList.add('show-clip');
  sample.play().catch(err=>{if(err.name!=='AbortError')resetClip()});
}
function autoClip(){
  if(!offered && inView && !calm.matches && !navigator.connection?.saveData &&
    !document.hidden && !$('dialog[open]')){
    offered=true;runClip();
  }
}
function selectOperation(item){
  const key=item.dataset.photo;
  $('#detail-image').dataset.photo=key;
  changePhoto($('#detail-image img'),key);
  $('#detail-image span').textContent=photos[key];
  resetClip();
  activeClip=key;
  offered=false;
  $('.sample-controls b').textContent=indexLabel(all('#process details').indexOf(item)+1)+' / 05';
  if(matchMedia('(max-width:700px)').matches && panel.getBoundingClientRect().bottom<header.offsetHeight+80){
    panel.scrollIntoView({block:'start',behavior:calm.matches?'instant':'smooth'});
  }
  autoClip();
}
sample.onplaying=clipState;
sample.onpause=clipState;
sample.ontimeupdate=()=>{progress.style.transform='scaleX('+(sample.currentTime/sample.duration||0)+')'};
sample.onended=resetClip;
still.onclick=()=>{resetClip();$('#detail-image').focus({preventScroll:true})};
sampleButton.onclick=()=>{offered=true;sample.paused?runClip():sample.pause()};
calm.addEventListener('change',()=>{if(calm.matches)resetClip()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)sample.pause()});
const pauseForDialog=new MutationObserver(()=>{if($('dialog[open]'))sample.pause()});
all('dialog').forEach(el=>pauseForDialog.observe(el,{attributes:true,attributeFilter:['open']}));
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting && entry.intersectionRatio>=.3;
  if(inView)autoClip();else if(!entry.isIntersecting && !sample.paused) {
    setTimeout(()=>{if(!inView && !sample.paused)sample.pause()},450);
  }
},{threshold:[0,.3]}).observe(panel);

function rise(el,delay=0){
  if(calm.matches)return;
  el.animate([{opacity:0,transform:'translateY(30px)'},{opacity:1,transform:'none'}],
    {duration:740,easing:easeOut,delay,fill:'backwards'});
}
const enter=new IntersectionObserver(entries=>{
  let sequence=0;
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const el=entry.target;
    enter.unobserve(el);
    el.classList.add('lit');
    rise(el,Math.min(sequence++,4)*65);
  }
},{rootMargin:'0px 0px -3% 0px'});
all('.fact-grid>div,.section-top,.rows article,#deal>div:first-child,.film-grid>*,.quick,.case-grid>article,.tech-grid,.portrait,.handover li,#transfer h2,#economics>div:first-child,#faq h2,#faq details,#visit .split>*,#photos').forEach(el=>enter.observe(el));
new MutationObserver(()=>all('#photos button').forEach((el,i)=>{
  if(el.getBoundingClientRect().top<innerHeight)rise(el,Math.min(i,4)*45);
})).observe(gallery,{childList:true});
const links=all('#nav a').map(a=>[a,$(a.hash)]);
const line=$('.read-track i');
let frame=0, selected=null;
function readPosition(){
  frame=0;
  const max=document.documentElement.scrollHeight-innerHeight;
  const ratio=Math.max(0,Math.min(1,scrollY/Math.max(1,max)));
  line.style.transform='scaleX('+ratio+')';
  let active=null;
  for(const [a,section] of links){
    if(section.getBoundingClientRect().top<=innerHeight*.32)active=a;
  }
  if($('#visit').getBoundingClientRect().top<=innerHeight*.32)active=null;
  if(active!==selected){
    selected?.removeAttribute('aria-current');
    active?.setAttribute('aria-current','location');
    selected=active;
  }
}
function schedule(){if(!frame)frame=requestAnimationFrame(readPosition)}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
new ResizeObserver(schedule).observe(document.body);
schedule();
