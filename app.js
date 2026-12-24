'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const header = $('#header');
const menu = $('#menu');
function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
menu.onclick = () => toggleMenu(!header.classList.contains('open'));
document.addEventListener('click', e => {
  if (e.target.closest('a') || !header.contains(e.target)) toggleMenu(false);
});
function trackHeader(){ header.classList.toggle('stuck', scrollY > 26); }
window.addEventListener('scroll', trackHeader, {passive:true});
trackHeader();
matchMedia('(max-width: 960px)').addEventListener('change',()=>toggleMenu(false));

const photos = {
  motor:'Статор электродвигателя', hall:'Главный цех', team:'Работы с трансформатором',
  crane:'Подъёмное оборудование', truck:'Разгрузочная площадка',
  coil:'Катушки для трансформаторов', isolate:'Изолировочный станок',
  oil:'Очистка масла', main:'Трансформатор в цехе', test:'Испытательный участок',
  dryer:'Сушильная камера', case23:'Ремонт масляного трансформатора',
  case0:'Замена обмотки статора, 10 кВ', case4:'Укладка обмотки, 3,5 МВт',
  case22:'Разгрузка трансформатора ТДН‑25000', case24:'Ремонт ТРДН‑40000',
  case25:'Ремонт ТДТН‑63000 на объекте', case1:'Отгрузка статоров после ремонта',
  case9:'Комплектная подстанция'
};
const imgPath = key => 'assets/'+key+'.webp';
const slides=['motor','team','hall','crane'];
const indexLabel = n => String(n).padStart(2,'0');
let current=0;
function displayScene(index,automatic){
  current=index;
  const key=slides[current];
  changePhoto($('#scene'),key,automatic?980:480);
  updatePoint();
  $('#scene-name').textContent=photos[key];
  $('#num').textContent=indexLabel(current+1);
  $('.counter i').style.transform='translateX('+(100*current)+'%)';
}
all('[data-step]').forEach(button=>button.onclick=()=>advance(+button.dataset.step));
const gallery=$('#photos'), more=$('#show-all');
const sets={
  shop:['hall','team','crane','truck','motor','isolate','oil','main','test','dryer','coil'],
  past:['case23','case0','case1','case4','case22','case24','case25','case9']
};
let filter='shop', expanded=false;
function renderGallery(){
  const keys=sets[filter];
  const count=expanded?keys.length:5;
  while(gallery.childElementCount>count)gallery.lastElementChild.remove();
  keys.slice(0,count).forEach((key,i)=>{
    const existing=gallery.children[i];
    if(existing){
      if(existing.dataset.photo===key)return;
      existing.dataset.photo=key;
      changePhoto(existing.querySelector('img'),key);
      existing.querySelector('span').textContent=photos[key];
      return;
    }
    const button=document.createElement('button');
    button.className='photo';
    button.dataset.photo=key;
    button.innerHTML='<img loading="lazy" alt="" src="'+imgPath(key)+'"><span>'+photos[key]+'</span>';
    gallery.append(button);
  });
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent=expanded?'Свернуть галерею':'Все фотографии раздела ('+keys.length+')';
}
more.onclick=()=>{
  expanded=!expanded;
  renderGallery();
  if(!expanded)$('#gallery').scrollIntoView({behavior:calm.matches?'auto':'smooth'});
};
all('[data-filter]').forEach(button=>button.onclick=()=>{
  if(filter===button.dataset.filter)return;
  filter=button.dataset.filter;
  expanded=false;
  all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  renderGallery();
});
renderGallery();
const box=$('#lightbox');
let series=[],position=0;
function showImage(step=0){
  position=(position+step+series.length)%series.length;
  const key=series[position];
  changePhoto($('#lightbox img'),key);
  $('#image-count').textContent=indexLabel(position+1)+' / '+indexLabel(series.length);
  $('#lightbox p').textContent=photos[key]+(key.startsWith('case')?' · Архив предприятия':'');
}
function openSeries(keys,key){
  series=keys;
  position=keys.indexOf(key);
  showImage();
  box.showModal();
}
$('#enlarge').onclick=()=>openSeries(slides,slides[current]);
document.addEventListener('click',e=>{
  const button=e.target.closest('button.photo');
  if(!button)return;
  const key=button.dataset.photo;
  openSeries(button=== $('#detail-image')? all('#process details').map(d=>d.dataset.photo):
    button.closest('#cases')?['case25','case0','case4']:sets[filter],key);
});
all('[data-shift]').forEach(b=>b.onclick=()=>showImage(+b.dataset.shift));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && header.classList.contains('open')){toggleMenu(false);menu.focus()}
  const step={ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!step)return;
  if(box.open)showImage(step);
  else if(e.target.closest('.slide-controls'))advance(step);
});
function swipe(element,fn){
  let x,y;
  element.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  element.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.8)fn(dx<0?1:-1);
  },{passive:true});
}
swipe($('.photo-frame'),showImage);
swipe($('.hero'),step=>advance(step));
all('dialog').forEach(dialog=>{
  dialog.querySelector('[data-close]').onclick=()=>dismiss(dialog);
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss(dialog);
  });
});

// The local review page supplies its own media paths and chapter positions.
const review=location.protocol==='file:' && document.body.dataset.original==='true';
const movies=review?{short:document.body.dataset.short,long:document.body.dataset.long}:
  {short:'media/overview.mp4',long:'media/film.mp4'};
const chapters={
  short:[[0,'Начало'],[24.24,'Оснащение'],[65.56,'Заказчики'],[94.4,'Проекты'],[140.04,'Обучение']],
  long:[[0,'Начало'],[28.04,'Архив','archive'],[124.04,'История'],[188.92,'Цикл ремонта'],[235.64,'Кейсы'],
    [review?455.36:391.6,'Территория'],[review?541.8:477.4,'Цех','tour'],
    [review?722.52:658.12,'Заказ'],[review?862.28:797.88,'Команда','people'],
    [review?1355.8:990.2,'Передача опыта','study'],[review?1481.64:1116.04,'Сопровождение'],
    [review?1553.8:1188.2,'Причина продажи'],[review?1695.8:1228.6,'Осмотр']]
};
if(review){
  $('[data-runtime]').textContent='28:46';
  chapters.long.splice(9,0,[1031.2,'Переговоры'],[1229.6,'Экономика']);
}
const player=$('#player'), video=$('#full-film'), note=$('.video-note'), chapterBar=$('#chapters');
const formatTime=t=>indexLabel(Math.floor(t/60))+':'+indexLabel(Math.floor(t%60));
let track=[];
function playAt(time){
  video.currentTime=time;
  video.play().catch(err=>{
    if(player.open && err.name==='NotAllowedError')note.textContent='Нажмите кнопку воспроизведения в плеере.';
  });
}
function playFilm(kind, jump){
  track=chapters[kind];
  $('#movie-heading').textContent=kind==='long'?'Мастерская изнутри':'Короткая презентация';
  note.textContent=review?'Локальный просмотр оригинала. Цена и состав сделки не согласованы. Оценки владельцев и сценарии окупаемости требуют проверки.':
    'Архивные кадры показывают прошлые работы. Состав сделки и условия сопровождения согласуются с владельцами.';
  chapterBar.replaceChildren();
  track.forEach(([time,text])=>{
    const button=document.createElement('button');
    button.textContent=formatTime(time)+'  '+text;
    button.onclick=()=>{playAt(time);player.scrollTop=0;};
    chapterBar.append(button);
  });
  player.showModal();
  player.scrollTop=0;
  video.src=movies[kind];
  const start=typeof jump==='number'?jump:(jump && track.find(c=>c[2]===jump)?.[0])||0;
  video.onloadedmetadata=()=>{if(start)video.currentTime=start;};
  video.play().catch(()=>{});
}
video.ontimeupdate=()=>track.forEach(([time],i)=>{
  chapterBar.children[i]?.classList.toggle('current',video.currentTime>=time && video.currentTime<(track[i+1]?.[0]??Infinity));
});
video.onerror=()=>{if(player.open)note.textContent='Не удалось открыть ролик. Проверьте, находится ли файл видео рядом с сайтом.'};
player.onclose=()=>{video.pause();video.onloadedmetadata=null;video.removeAttribute('src');video.load()};
all('[data-movie]').forEach(b=>b.onclick=()=>playFilm(b.dataset.movie,b.dataset.chapter));

const form=$('#request'), intent=$('#intent'), message=$('#message');
const feedback=$('#copy-status'), tg=$('#to-telegram'), copy=$('#copy');
const drafts={
  price:message.defaultValue,
  tour:'Дмитрий, здравствуйте! Интересует покупка предприятия в Твери. Когда можно осмотреть цех и встретиться с владельцами?',
  docs:'Дмитрий, здравствуйте! Рассматриваю покупку предприятия в Твери. Какие данные о выручке, расходах и загрузке цеха можно изучить до встречи?',
  handover:'Дмитрий, здравствуйте! Интересует покупка предприятия в Твери. Как владельцы планируют обучать преемника и сколько времени готовы участвовать в передаче управления?'
};
let activeTopic='price';
function selectTopic(next){
  drafts[activeTopic]=message.value;
  intent.value=activeTopic=next;
  message.value=drafts[next];
  feedback.textContent='';
}
form.onsubmit=e=>e.preventDefault();
intent.onchange=()=>selectTopic(intent.value);
all('[data-intent]').forEach(a=>a.addEventListener('click',()=>selectTopic(a.dataset.intent)));
message.oninput=()=>{feedback.textContent=''};
tg.onclick=()=>{
  // The message stays on this page until the visitor chooses Telegram.
  const text=message.value.trim();
  tg.href=$('#direct-tg').href+(text?'?text='+encodeURIComponent(text):'');
  setTimeout(()=>{tg.href=$('#direct-tg').href},0);
};
copy.onclick=async()=>{
  const text=message.value.trim();
  if(!text){feedback.textContent='Введите текст сообщения.';message.focus();return}
  let copied=false;
  try{await navigator.clipboard.writeText(text);copied=true}
  catch{
    message.focus({preventScroll:true});message.select();
    try{copied=document.execCommand('copy')}catch{}
  }
  feedback.textContent=copied?'Скопировано. Вставьте текст в чат и отправьте.':'Текст выделен. Выберите «Копировать» и вставьте его в чат.';
};
$('#qr-open').onclick=()=>$('#qr-dialog').showModal();
