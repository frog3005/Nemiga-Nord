/* Обучение и справка: пошаговые подсказки с указателями, кнопка «?» вверху слева.
   Автозапуск один раз на устройстве (отметка в localStorage). Подключается последним. */
(function(){
const K='nn_tour';
let mem={},okStore=true;
try{localStorage.setItem(K+'_t','1');localStorage.removeItem(K+'_t')}catch(e){okStore=false}
const rd=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){return mem}};
const wr=o=>{mem=o;try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}};
const mark=(...ks)=>{const f=Object.assign({},rd());ks.forEach(k=>f[k]=1);wr(f)};
const cloud=!!(window.NN_CLOUD&&NN_CLOUD.url&&NN_CLOUD.key);
const q=s=>document.querySelector(s);
const vis=e=>e&&e.getClientRects&&e.getClientRects().length>0;

/* ---------- каркас окон ---------- */
document.body.insertAdjacentHTML('beforeend',
'<div id="tu" hidden><div id="tuh"></div><div id="tup" role="dialog" aria-modal="true" aria-live="polite"><i class="tua"></i><div class="tut"></div><div class="tux"></div><div class="tuf"><button class="tus" type="button">Пропустить</button><span class="tuc"></span><button class="tub" type="button">Назад</button><button class="pri tun" type="button">Далее</button></div></div></div>'+
'<div id="hm" hidden><div id="hb" role="dialog" aria-modal="true" aria-labelledby="hmt"><h2 id="hmt">Как пользоваться сайтом</h2><div id="hmc"></div><div class="row"><button class="pri" id="hm1" type="button">Пройти обучение заново</button><button id="hm2" type="button">Подсказки для «Разбора»</button><button id="hmx" type="button">Закрыть</button></div></div></div>');
const root=q('#tu'),hole=q('#tuh'),pop=q('#tup'),arr=q('.tua'),tT=q('.tut'),tX=q('.tux'),tC=q('.tuc'),bS=q('.tus'),bB=q('.tub'),bN=q('.tun'),F=q('.tuf');
const hm=q('#hm');

/* ---------- содержимое шагов ---------- */
const lbl=id=>{const e=document.getElementById(id);return e&&(e.closest('label')||e)};
const steps1=()=>[
{t:'Добро пожаловать!',x:'Этот сайт накладывает трек с часов на фото карты, показывает, какие КП взяты, сравнивает бегунов по перегонам и делает видео-повтор. Обучение займёт около минуты. Кнопки «Назад» и «Далее» листают подсказки, а «Пропустить» закрывает обучение. Фото и треки остаются у вас, пока вы сами не опубликуете дистанцию.'},
{t:cloud?'Есть готовая дистанция?':'Файлы дистанций',x:cloud?'Откройте вкладку «Дистанции»: в разделе «Общие дистанции» собраны дистанции, которыми поделились другие. Нажмите на любую, и карта, КП и треки загрузятся сами, можно сразу разбирать. Если готовой дистанции нет, продолжайте обучение: покажем, как сделать свою.':'Во вкладке «Дистанции» можно сохранить дистанцию в файл на устройстве и открыть её позже.',el:()=>[q('#t3')]},
{t:'Шаг 1. Фото карты',x:'Нажмите «Выбрать фото карты» и выберите снимок или скан карты (JPG, PNG или HEIC с iPhone; для HEIC нужен интернет).',el:()=>[lbl('fimg')]},
{t:'Шаг 2. Отметьте КП',x:'Нажмите «Найти КП автоматически» и проверьте результат. Или включите режим «КП» и нажимайте на центры кругов по порядку; «Старт» и «Финиш» отмечаются отдельными режимами, «Очистить» стирает все отметки. Ошиблись: Ctrl+Z (на телефоне кнопка ↶ на карте).',el:()=>[q('#badd')&&q('#badd').parentElement,q('#bauto')&&q('#bauto').parentElement]},
{t:'Работа с картой',x:'Колесо мыши или щипок двумя пальцами меняют масштаб, перетаскивание сдвигает карту. Чтобы поправить КП, старт или финиш, нажмите на него, затем на новое место (или перетащите): номер сохранится. Там же можно удалить, сменить номер или вставить новый КП.',el:()=>[q('#wrap')],at:'in'},
{t:'Шаг 3. Треки с часов',x:'Файлы GPX или TCX. Для одного трека впишите имя бегуна и нажмите «Добавить трек». Можно выбрать сразу несколько файлов, по одному на каждого бегуна.',el:()=>[q('#nm'),lbl('ftr')]},
{t:'Шаг 4. Подгонка',x:'Отметьте на карте Старт и Финиш, чтобы убрать разминку и запись после финиша (галочка «Обрезать лишнее»). Затем нажмите «Подогнать треки к карте»: сайт сам наложит треки и определит взятые КП. Ползунок ниже задаёт радиус взятия КП, по умолчанию 10 м. Если КП засчитывается тому, кто пробежал рядом, но не взял его, сдвиньте ползунок влево: радиус можно уменьшить до 2 м.',el:()=>[lbl('trm'),q('#bfit')]},
{t:'Шаг 5. Разбор',x:'После подгонки сайт сам перейдёт во вкладку «Разбор»: там бегуны, таблица КП, воспроизведение и видео. Подсказки по ним появятся при первом открытии «Разбора». Вернуться к настройкам можно вкладкой «Подготовка».',el:()=>[q('#t2')]},
{t:'Если забыли, что делать',x:'Кнопка «?» открывает краткую инструкцию. Из неё можно снова запустить это обучение.',el:()=>[q('#hlp')]},
{t:'Всё, можно начинать',x:'Начните с «Выбрать фото карты» или откройте готовую дистанцию во вкладке «Дистанции».'}];
const steps2=()=>[
{t:'Бегуны',x:'Карточка бегуна: время, пройденное расстояние и сколько КП взято. Нажмите на карточку, чтобы скрыть или снова показать трек этого бегуна.',el:()=>[q('#ov .card')]},
{t:'Таблица КП',x:'Откроет таблицу с временем каждого перегона и общим временем. Нажмите на строку КП или «Финиш»: все бегуны стартуют с этого КП одновременно, сверху видно, кто и на сколько отстаёт. Повторное нажатие на ту же строку выключает сравнение.',el:()=>[q('#bsp')]},
{t:'Вся карта',x:'Возвращает масштаб так, чтобы вся карта помещалась на экране.',el:()=>[q('#bfv')]},
{t:'Видео-повтор',x:'Откроет ролик от первого лица для выбранного бегуна. Его можно посмотреть, перемотать и записать в файл (скорость от ×3 до ×60: чем больше число, тем короче ролик).',el:()=>[q('#bvd')]},
{t:'Редактировать',x:'Если трек привязался к КП неточно: нажмите на КП, затем на трек в том месте, где бегун был на этом КП. Подсказки появятся на экране, кнопка «Готово» завершает правку.',el:()=>[q('#bed')]},
{t:'Воспроизведение',x:'Кнопка ▶ запускает движение бегунов по карте, ползунок перематывает время, справа выбирается скорость (по умолчанию 10×).',el:()=>[q('#bar')]},
{t:'Сохранить и поделиться',x:cloud?'Во вкладке «Дистанции» можно сохранить дистанцию в файл или опубликовать её для всех: появится ссылка, по которой дистанция откроется у любого. Там же список чужих дистанций.':'Во вкладке «Дистанции» можно сохранить дистанцию в файл и открыть её позже.',el:()=>[q('#t3')]},
{t:'Готово',x:'Хотите разобрать свою дистанцию? Нажмите «?» вверху слева и выберите «Пройти обучение заново»: покажем подготовку шаг за шагом.'}];

/* ---------- движок подсказок ---------- */
let steps=[],i=0,dir=1,part=0,run=false,asking=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function start(p){
  if(run)return;closeHelp();
  const need=p==2;
  if(need&&!(S.tr.length&&S.T)){if(typeof tst=='function')tst('Подсказки «Разбора» доступны, когда открыта дистанция с треками.');return}
  part=p;mark(p==1?'s':'r');
  if(typeof pjm!='undefined')pjm.hidden=true;
  if(S.leg!=null&&typeof legExit=='function')legExit();
  view(p==1?'setup':'review');
  run=true;asking=false;document.body.classList.add('tuon');
  setTimeout(()=>{
    root.classList.add('nt');root.hidden=false;
    steps=(p==1?steps1():steps2()).filter(s=>!s.el||s.el().some(vis));
    i=0;dir=1;if(!steps.length){end();return}show();setTimeout(()=>root.classList.remove('nt'),120)
  },200)}
function end(){run=false;root.hidden=true;root.classList.remove('nt');document.body.classList.remove('tuon');if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
function render(){
  const s=steps[i];
  if(asking){
    tT.textContent='Пропустить обучение?';
    tX.textContent='Подсказки больше не будут появляться сами. Вернуться к ним можно в любой момент кнопкой «?» вверху слева.';
    tC.textContent='';bS.hidden=true;bB.hidden=false;bB.textContent='Продолжить обучение';bN.textContent='Да, пропустить';
    bN.dataset.m='skip';bB.dataset.m='cont';
  }else{
    tT.textContent=s.t;tX.textContent=s.x;tC.textContent=(i+1)+' из '+steps.length;
    bS.hidden=false;bB.hidden=i==0;bB.textContent='Назад';bN.textContent=i==steps.length-1?'Готово':'Далее';
    bN.dataset.m='next';bB.dataset.m='back';
  }
  place();
  try{bN.focus({preventScroll:true})}catch(e){}
}
function show(){asking=false;render()}
function place(){
  const s=steps[i];
  const list=(s.el?s.el():[]).filter(vis);
  arr.style.left='';arr.style.top='';
  if(list[0]&&list[0].scrollIntoView)list[0].scrollIntoView({block:'nearest',inline:'nearest'});
  requestAnimationFrame(()=>{
    const vw=innerWidth,vh=innerHeight,m=8,g=14;
    pop.style.maxWidth=Math.min(360,vw-2*m)+'px';
    const W=pop.offsetWidth,H=pop.offsetHeight;
    arr.className='tua';
    if(!list.length){
      Object.assign(hole.style,{left:vw/2+'px',top:vh/2+'px',width:'0px',height:'0px'});
      pop.style.left=Math.max(m,(vw-W)/2)+'px';pop.style.top=Math.max(m,(vh-H)/2)+'px';return}
    let l=1e9,t=1e9,r=-1e9,b=-1e9;
    list.forEach(e=>{const k=e.getBoundingClientRect();l=Math.min(l,k.left);t=Math.min(t,k.top);r=Math.max(r,k.right);b=Math.max(b,k.bottom)});
    l=Math.max(4,l-6);t=Math.max(4,t-6);r=Math.min(vw-4,r+6);b=Math.min(vh-4,b+6);
    Object.assign(hole.style,{left:l+'px',top:t+'px',width:(r-l)+'px',height:(b-t)+'px'});
    const cx=(l+r)/2,cy=(t+b)/2;
    const P={
      below:()=>{const y=b+g;if(y+H<=vh-m)return[clamp(cx-W/2,m,vw-W-m),y]},
      above:()=>{const y=t-g-H;if(y>=m)return[clamp(cx-W/2,m,vw-W-m),y]},
      right:()=>{const x=r+g;if(x+W<=vw-m)return[x,clamp(cy-H/2,m,vh-H-m)]},
      left:()=>{const x=l-g-W;if(x>=m)return[x,clamp(cy-H/2,m,vh-H-m)]}};
    let order=cx<vw*.4&&(r-l)<vw*.5?['right','below','above','left']:['below','above','right','left'];
    if(s.at=='in')order=[];
    let side=null,pos=null;
    for(const o of order){const p=P[o]();if(p){side=o;pos=p;break}}
    if(!pos){
      if(s.at=='in')pos=[clamp(l+(r-l-W)/2,m,vw-W-m),clamp(t+(b-t-H)/2,m,vh-H-m)];
      else pos=[(vw-W)/2,vh-H-m]}
    pop.style.left=pos[0]+'px';pop.style.top=pos[1]+'px';
    if(side){arr.className='tua '+side;
      if(side=='below'||side=='above')arr.style.left=(clamp(cx-pos[0],18,W-18)-6)+'px';
      else arr.style.top=(clamp(cy-pos[1],18,H-18)-6)+'px'}
  })}
function next(){if(asking){mark('s','r');end();return}if(i>=steps.length-1){end();return}i++;dir=1;show()}
function back(){if(asking){asking=false;render();return}if(i>0){i--;dir=-1;show()}}
bN.onclick=()=>{if(asking){mark('s','r');end()}else next()};
bB.onclick=back;
bS.onclick=()=>{asking=true;render()};
addEventListener('resize',()=>{if(run)place()});
addEventListener('orientationchange',()=>{if(run)setTimeout(place,300)});
addEventListener('keydown',e=>{
  if(run){
    if(e.key=='Tab')return;
    e.stopPropagation();
    if(e.key=='Escape'){e.preventDefault();asking=!asking;render()}
    else if(!asking&&e.key=='ArrowRight'){e.preventDefault();next()}
    else if(!asking&&e.key=='ArrowLeft'){e.preventDefault();back()}
    else if(e.key=='Enter'&&document.activeElement===document.body){e.preventDefault();bN.click()}
    return}
  if(e.key=='Escape'&&!hm.hidden)closeHelp()},true);

/* ---------- справка ---------- */
q('#hmc').innerHTML=
'<p>Сайт накладывает трек с часов на фото карты, определяет взятые КП, сравнивает бегунов и делает видео-повтор. Всё считается в браузере.</p>'+
'<h3>Как разобрать свою дистанцию</h3><ol>'+
'<li>Вкладка «Подготовка»: нажмите «Выбрать фото карты» (JPG, PNG или HEIC).</li>'+
'<li>Нажмите «Найти КП автоматически» и проверьте результат, или включите режим «КП» и нажимайте на центры кругов по порядку. «Старт» и «Финиш» отмечаются своими режимами.</li>'+
'<li>Поправить: нажмите на КП, старт или финиш, затем на новое место (или перетащите), номер сохранится. Оранжевым отмечены КП, в которых автопоиск не уверен.</li>'+
'<li>Добавьте треки GPX или TCX. Для одного трека сначала впишите имя бегуна; можно выбрать сразу несколько файлов.</li>'+
'<li>Нажмите «Подогнать треки к карте». Сайт перейдёт во вкладку «Разбор».</li></ol>'+
'<h3>В «Разборе»</h3><ul>'+
'<li>▶ запускает движение, ползунок перематывает, справа выбирается скорость.</li>'+
'<li>Карточка бегуна скрывает или показывает его трек.</li>'+
'<li>«Таблица КП»: нажмите на строку КП, чтобы сравнить перегон, все стартуют одновременно. Нажмите на ту же строку ещё раз, чтобы выключить.</li>'+
'<li>«Видео»: ролик от первого лица, его можно записать в файл.</li>'+
'<li>«Редактировать»: если КП взят неточно, нажмите на КП, затем на трек в нужном месте.</li>'+
'<li>«Вся карта» возвращает общий вид.</li></ul>'+
'<h3>Дистанции</h3><ul>'+
'<li>Сохранить дистанцию в файл и открыть файл позже.</li>'+
(cloud?'<li>«Общие дистанции»: открыть дистанцию других, опубликовать свою для всех, скопировать ссылку (кнопка 🔗). Свою дистанцию можно удалить, пока вы пользуетесь тем же браузером.</li>':'')+
'</ul><h3>Полезно знать</h3><ul>'+
'<li>Масштаб: колесо мыши или щипок, сдвиг: перетаскивание.</li>'+
'<li>Отмена: Ctrl+Z (работает и на русской раскладке) или кнопка ↶ на телефоне.</li>'+
'<li>Фото и треки остаются в вашем браузере, пока вы сами не опубликуете дистанцию.</li></ul>';
function openHelp(){if(run)return;hm.hidden=false;q('#hmx').focus()}
function closeHelp(){hm.hidden=true}
q('#hlp').onclick=openHelp;q('#hmx').onclick=closeHelp;
hm.onclick=e=>{if(e.target===hm)closeHelp()};
q('#hm1').onclick=()=>start(1);
q('#hm2').onclick=()=>start(2);

/* ---------- автозапуск ---------- */
const _view=view;
view=function(v){const r=_view.apply(this,arguments);if(v==='review')setTimeout(auto2,900);return r};
function auto2(){
  if(!okStore||run||rd().r||document.body.dataset.v!=='review'||!(S.tr.length&&S.T))return;
  if(typeof pjm!='undefined'&&!pjm.hidden)return;
  start(2)}
function auto1(){
  if(!okStore||run||rd().s)return;
  if(new URLSearchParams(location.search).has('d'))return;
  start(1)}
if(document.readyState=='complete')setTimeout(auto1,1200);else addEventListener('load',()=>setTimeout(auto1,1200));
window.NNTour={start:start};
})();
