/* Ручное редактирование трека (привязка КП) и подсказка справа. */

function eh(m){if(!S.pin){ehb.hidden=true;return}const n=S.pinI;
ehb.innerHTML='<div class="eht">Редактирование трека</div>'+(m?'<p class="er">'+esc(m)+'</p>':'')+'<p>'+(n==null?'<b>Шаг 1 из 2</b>Нажмите на КП на карте, положение которого нужно поправить.':'<b>Шаг 2 из 2 · КП '+(n+1)+'</b>Теперь нажмите на трек в том месте, где бегун был на этом КП.')+'</p>'+(S.pdone!=null&&n==null?'<p class="ok">КП '+(S.pdone+1)+' уточнён. Выберите следующий КП.</p>':'')+'<p class="s">Колесо мыши — масштаб, перетаскивание — сдвиг. Карточками слева можно скрыть лишние треки. Поправлены КП: '+(S.pins.length?S.pins.map(p=>p.i+1).sort((a,b)=>a-b).join(', '):'нет')+'.</p><div class="row"><button id="ehr">Сбросить правки</button><button id="ehx">Готово</button></div>';
ehb.hidden=false;$('ehx').onclick=pinToggle;$('ehr').onclick=()=>{S.pins=[];S.pinI=null;S.pdone=null;fit()}}

function pinToggle(){S.pin=!S.pin;S.pinI=null;S.pdone=null;if(S.pin&&S.leg!=null)legExit();const b=$('bed');if(b)b.classList.toggle('on',S.pin);cv.style.cursor=S.pin?'crosshair':'grab';eh();draw()}

function pinClick(e){const{k,x,y}=S.v,px=(e.offsetX-x)/k,py=(e.offsetY-y)/k;
if(S.pinI==null){let bi=-1,bd=1e9;S.c.forEach((c,i)=>{const d=Math.hypot(c.x-px,c.y-py)*k;if(d<bd){bd=d;bi=i}});if(bd>40){eh('КП рядом не найден. Нажмите ближе к кругу КП.');return}S.pinI=bi;eh();draw();return}
let best=null,bd=1e9;S.tr.filter(t=>t.on&&t.got).forEach(t=>{vprep(t);t.vp.forEach((q,j)=>{const d=Math.hypot(q[0]-px,q[1]-py);if(d<bd){bd=d;best=t.pts[j]}})});
if(!best||bd*k>60){eh('Рядом нет трека. Нажмите ближе к линии трека.');return}
const i=S.pinI;S.pins=S.pins.filter(p=>p.i!=i);S.pins.push({i,x:best.x,y:best.y});S.pinI=null;S.pdone=i;
S.T=refine(S.T,cu(),true);analyze();upd();draw();eh()}
