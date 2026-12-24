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
  ['При ремонте статора мастера укладывают новую обмотку в пазы. В архивном фильме показано, как устроена мастерская.',86.32,'Обмотки в фильме'],
  ['Посмотрите, какие специалисты работают с оборудованием и чему владельцы готовы обучить преемника.','people','Команда в фильме'],
  ['На экскурсии можно проследить путь оборудования от въезда в цех до испытательного участка.','tour','Экскурсия по цеху'],
  ['Для разгрузки тяжёлого оборудования в центре мастерской установлен кран на 50 тонн. Рядом есть кран на 10 тонн, а вдоль цеха движется кран-балка на 5 тонн.',review?652.7:592.3,'О кранах на экскурсии']
];
function showPoint(on){
  if(on===!card.hidden)return;
  point.setAttribute('aria-expanded',String(on));
  card.hidden=!on;
}
function updatePoint(){
  showPoint(false);
  point.setAttribute('aria-label','Подробнее о фото «'+photos[slides[current]]+'»');
  $('#spec-card strong').textContent=photos[slides[current]];
  $('#spec-card p').textContent=notes[current][0];
  $('#point-action').textContent=notes[current][2];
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
function changePhoto(img,key,duration=480){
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
    previous.style.transform=getComputedStyle(img).transform;
    previous.loading='eager';
    img.after(previous);
  }
  if(!img.closest('#photos'))img.alt=photos[key];
  img.src=next;
  if(!canFade)return;
  img.decode().then(()=>{
    if(previous?.isConnected){
      const fade=previous.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'});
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
    if(item.closest('#process')){
      readingOperation=true;
      if(opening){
        closeOtherOperations(item);
        selectOperation(item);
      }
    }
    expand(item,opening);
  };
});

const panel=$('.archive-panel'), sample=$('#sample'), sampleButton=$('#sample-toggle');
const still=$('.return-photo'), progress=$('.sample-controls i'), clipStatus=$('#clip-status');
const preview=$('.process-show'), picture=$('#detail-image');
const operations=all('#process details'), replayButton=$('#sample-replay');
let clipIndex=0, readingOperation=false;
let inView=false, offered=false, resume=false, state='photo', generation=0;
let clockFrame=0;
function drawProgress(){
  const fraction=sample.duration>0 ? sample.currentTime/sample.duration : 0;
  const ratio=state==='photo'||state==='error'?0:(clipIndex+fraction)/operations.length;
  progress.style.transform='scaleX('+ratio+')';
}
function tickProgress(){
  drawProgress();
  if(!sample.paused && state==='playing' && !calm.matches)
    clockFrame=requestAnimationFrame(tickProgress);
}
// Keep the previous frame visible through the start of the next shot.
function dissolveClip(){
  if(calm.matches || !preview.classList.contains('show-clip') || sample.readyState<2)return;
  const canvas=document.createElement('canvas');
  canvas.className='archive-fade';
  canvas.width=sample.videoWidth;
  canvas.height=sample.videoHeight;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  try{ctx.drawImage(sample,0,0)}catch{return}
  canvas.setAttribute('aria-hidden','true');
  preview.append(canvas);
  const effect=canvas.animate([{opacity:1},{opacity:0}],{duration:500,easing:'ease-in-out',fill:'forwards'});
  effect.onfinish=effect.oncancel=()=>canvas.remove();
}
function clipState(next){
  state=next;
  panel.dataset.state=next;
  cancelAnimationFrame(clockFrame);
  if(next==='playing')tickProgress();
  const loading=next==='loading', running=next==='playing';
  const actions={loading:'Отменить загрузку',playing:'Приостановить фрагмент',paused:'Продолжить просмотр',ended:'Смотреть сначала',error:'Повторить загрузку'};
  const label=actions[next]||'Воспроизвести фрагмент';
  sampleButton.setAttribute('aria-label',label);
  sampleButton.title=label;
  sampleButton.classList.toggle('playing',running||loading);
  const title=operations[clipIndex].querySelector('summary').textContent;
  const status={photo:'Фото участка',loading:'Загружаем видео…',playing:title,paused:'Пауза · '+title,
    ended:'Все фрагменты просмотрены',error:'Ошибка загрузки. Нажмите ▶ ещё раз.'};
  replayButton.hidden=next!=='ended';
  clipStatus.textContent=status[next];
  still.hidden=next==='photo'||next==='error';
  picture.inert=preview.classList.contains('show-clip');
}
function resetClip(next='photo'){
  ++generation;
  dissolveClip();
  resume=false;
  sample.pause();
  preview.classList.remove('show-clip');
  sample.onplaying=sample.onwaiting=sample.onerror=sample.onended=null;
  if(sample.hasAttribute('src')){
    sample.removeAttribute('src');
    sample.load();
  }
  progress.style.transform='scaleX(0)';
  clipState(next);
}
function runClip(){
  const token=++generation;
  const url='media/shop/'+operations[clipIndex].dataset.photo+'.mp4?v=4';
  const current=()=>token===generation;
  const fallback=err=>{
    if(!current())return;
    if(err?.name==='NotAllowedError')resetClip();
    else resetClip('error');
  };
  sample.muted=true;
  sample.loop=false;
  sample.onended=()=>{
    if(!current() || !sample.ended)return;
    if(clipIndex+1<operations.length)playOperation(clipIndex+1);
    else{
      resume=false;
      clipState('ended');
      drawProgress();
    }
  };
  sample.onplaying=()=>{
    if(!current()||sample.paused)return;
    preview.classList.add('show-clip');
    clipState('playing');
  };
  sample.onerror=()=>{if(current() && sample.error)fallback()};
  sample.onwaiting=()=>{if(current()&&!sample.paused&&sample.readyState<3)clipState('loading')};
  if(sample.getAttribute('src')!==url)sample.src=url;
  clipState('loading');
  sample.play().catch(fallback);
}
function autoClip(){
  if(!inView || document.hidden || $('dialog[open]'))return;
  if(resume){resume=false;runClip();return}
  if(!offered&&!calm.matches&&!navigator.connection?.saveData){
    offered=true;runClip();
  }
}
function closeOtherOperations(item){
  for(const other of operations){
    if(other!==item && other.open && !other.dataset.closing)expand(other,false);
  }
}
function playOperation(index){
  const item=operations[index];
  if(index===0)readingOperation=false;
  // Follow the film until a visitor chooses a description to read.
  if(!readingOperation && !$('#process :focus-visible')){
    closeOtherOperations(item);
    if(!item.open || item.dataset.closing)expand(item,true);
  }
  selectOperation(item,true);
}
function selectOperation(item,playlist=false){
  const key=item.dataset.photo;
  picture.dataset.photo=key;
  changePhoto($('#detail-image img'),key);
  $('#detail-image span').textContent=photos[key];
  resetClip();
  operations[clipIndex].removeAttribute('aria-current');
  clipIndex=operations.indexOf(item);
  item.setAttribute('aria-current','step');
  $('.sample-controls b').textContent=indexLabel(clipIndex+1)+' / '+indexLabel(operations.length);
  offered=playlist;
  resume=playlist;
  if(!playlist && matchMedia('(max-width:700px)').matches && panel.getBoundingClientRect().top<header.offsetHeight-15){
    panel.scrollIntoView({block:'start',behavior:calm.matches?'instant':'smooth'});
  }
  autoClip();
}
sample.ontimeupdate=drawProgress;
replayButton.onclick=()=>{
  sampleButton.focus({preventScroll:true});
  playOperation(0);
};
sample.onpause=()=>{if(sample.paused&&!sample.ended&&state==='playing')clipState('paused')};
still.onclick=()=>{resetClip();picture.focus({preventScroll:true})};
sampleButton.onclick=()=>{
  offered=true;resume=false;
  if(state==='ended'){playOperation(0);return}
  if(state==='loading'){resetClip();return}
  if(state==='playing'){sample.pause();clipState('paused');return}
  runClip();
};
function suspend(){
  if(state==='playing'||state==='loading'){
    if(state==='loading')resetClip();
    else{sample.pause();clipState('paused')}
    resume=true;
  }
}
calm.addEventListener('change',()=>{if(calm.matches)resetClip()});
document.addEventListener('visibilitychange',()=>document.hidden?suspend():autoClip());
const pauseForDialog=new MutationObserver(()=>$('dialog[open]')?suspend():autoClip());
all('dialog').forEach(el=>pauseForDialog.observe(el,{attributes:true,attributeFilter:['open']}));
new IntersectionObserver(entries=>{
  const entry=entries[entries.length-1];
  inView=entry.isIntersecting&&entry.intersectionRatio>=.3;
  if(inView)autoClip();else suspend();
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
new MutationObserver(records=>{
  for(const record of records){
    record.removedNodes.forEach(el=>enter.unobserve(el));
    record.addedNodes.forEach(el=>enter.observe(el));
  }
}).observe(gallery,{childList:true});
const drawingObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.classList.add('lit');
    drawingObserver.unobserve(entry.target);
  }
},{threshold:.35});
drawingObserver.observe($('#drive'));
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

// The dial is also the clock. Pausing it freezes the photograph at the same instant.
const scene=$('#scene'), tourButton=$('#tour-toggle');
const cycle=8500;
let touring=!calm.matches && !navigator.connection?.saveData;
let visibleHero=false, requested=0, revision=0, dial, drift, upcoming;
let firstReady=scene.complete;
if(!firstReady){
  const begin=()=>{firstReady=true;syncTour()};
  scene.addEventListener('load',begin,{once:true});
  scene.addEventListener('error',begin,{once:true});
}
function tourAllowed(){
  return firstReady && touring && visibleHero && card.hidden && !document.hidden &&
    !$('dialog[open]') && !header.classList.contains('open') &&
    !$('.hero :focus-visible:not(#tour-toggle)');
}
function syncTour(){
  const moving=tourAllowed();
  const label=touring?'Приостановить смену фотографий':'Включить смену фотографий';
  tourButton.setAttribute('aria-label',label);
  tourButton.title=label;
  tourButton.classList.toggle('running',touring);
  if(!moving){
    dial?.pause();
    drift?.pause();
    return;
  }
  if(!dial){
    const options={duration:cycle,fill:'both'};
    dial=$('.tour-dial circle').animate([{strokeDashoffset:1},{strokeDashoffset:0}],options);
    if(!calm.matches){
      const views=[{transform:'scale(1.005)'},{transform:'scale(1.065)'}];
      if(current%2)views.reverse();
      drift=scene.animate(views,options);
    }
    dial.onfinish=()=>{if(tourAllowed())advance(1,true)};
    upcoming=new Image();
    upcoming.fetchPriority='low';
    upcoming.src=imgPath(slides[(current+1)%slides.length]);
  }else if(dial.playState==='paused'){
    if(dial.currentTime>=cycle)advance(1,true);
    else{dial.play();drift?.play()}
  }
}
function clearTour(){
  if(dial){dial.onfinish=null;dial.cancel();dial=null}
  drift?.cancel();
  drift=null;
  upcoming=null;
}
async function advance(step,automatic=false){
  const token=++revision;
  requested=(requested+step+slides.length)%slides.length;
  const src=imgPath(slides[requested]);
  const incoming=upcoming?.getAttribute('src')===src?upcoming:new Image();
  if(!incoming.src)incoming.src=src;
  try{await incoming.decode()}catch{
    if(token===revision){
      requested=current;
      touring=false;
      syncTour();
    }
    return;
  }
  if(token!==revision)return;
  if(automatic && !tourAllowed()){requested=current;return}
  displayScene(requested,automatic);
  clearTour();
  if(!calm.matches){
    $('#scene-name').animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
      {duration:420,easing:easeOut});
  }
  syncTour();
}
tourButton.hidden=false;
tourButton.onclick=()=>{touring=!touring;syncTour()};
new IntersectionObserver(entries=>{
  visibleHero=entries[entries.length-1].intersectionRatio>=.38;
  syncTour();
},{threshold:[0,.38]}).observe($('.hero'));
const tourWatch=new MutationObserver(syncTour);
for(const el of [header,card,...all('dialog')]){
  tourWatch.observe(el,{attributes:true,attributeFilter:['class','hidden','open']});
}
document.addEventListener('visibilitychange',syncTour);
$('.hero').addEventListener('focusin',syncTour);
$('.hero').addEventListener('focusout',()=>queueMicrotask(syncTour));
calm.addEventListener('change',()=>{touring=false;clearTour();syncTour()});
$('#drive').onclick=()=>playFilm('long',75.1);
syncTour();
