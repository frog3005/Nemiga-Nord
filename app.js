/* Точка входа: состояние S, обработчики событий, обёртки функций, создание элементов. Выполняется после всех остальных файлов. */

const $=id=>document.getElementById(id);

const S={img:null,c:[],tr:[],T:null,o:null,v:{k:1,x:0,y:0},add:false,R:10,t:0,max:0,play:null};

const COL=['#e6194b','#2f6bff','#12a150','#f58231','#9a2bd6','#00a3a3','#d81b9a','#8a6d00','#111111','#7cb518','#00b4ff','#ff7f50'];

const pickCol=()=>COL.find(c=>!S.tr.some(t=>t.col==c))||COL[S.tr.length%COL.length];

const cv=$('cv'),g=cv.getContext('2d');

let D=1;

const st=m=>$('st').textContent=m;

const err=m=>{st(m);const h=$('hint');h.textContent=m;h.style.display='flex'};

addEventListener('error',e=>err('Ошибка скрипта: '+e.message));

addEventListener('unhandledrejection',e=>err('Ошибка: '+(e.reason&&e.reason.message||e.reason)));

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const fmt=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),c=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(c).padStart(2,'0')};

addEventListener('resize',size);

/* ---------- загрузка ---------- */
$('fimg').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;S.herr='';st('Загружаю фото…');
if(/hei[cf]/i.test(f.name+f.type)){st('Конвертирую HEIC, это может занять до минуты…');try{const r=await heic2any({blob:f,toType:'image/jpeg',quality:.9});f=Array.isArray(r)?r[0]:r}catch(x){S.herr=x&&x.message||String(x)}}
const fr=new FileReader();fr.onerror=()=>st('Не удалось прочитать файл.');fr.onload=()=>{const im=new Image();im.onerror=()=>err('Не удалось открыть фото'+(S.herr?' ('+S.herr+')':'')+'. Сохраните его как JPG или PNG и загрузите снова.');
im.onload=()=>{clMark(null);S.img=im;S.c=[];S.pins=[];S.start=S.fin=null;S.T=null;S.tr.forEach(t=>t.got=null);$('hint').style.display='none';size();fitView();upd();st('Фото загружено. Теперь нажмите «Найти КП автоматически» или «Расставить КП вручную».')};im.src=fr.result};fr.readAsDataURL(f)};

const q=(e,t)=>{const a=e.getElementsByTagName(t)[0];return a?a.textContent:''};

$('ftr').onchange=async e=>{const fl=[...e.target.files],typed=$('nm').value.trim();for(const f of fl){const p=parse(await f.text());if(p.length<10){st('В файле '+f.name+' нет точек трека.');continue}
if(!S.o)S.o={la:p[0].la,lo:p[0].lo};const kx=111320*Math.cos(S.o.la*Math.PI/180);
const bad=p.some(a=>isNaN(a.t));const t0=bad?0:p[0].t;let d=0;
const pts=p.map((a,i)=>({x:(a.lo-S.o.lo)*kx,y:(a.la-S.o.la)*110540,t:bad?i:a.t-t0}));
for(let i=1;i<pts.length;i++){d+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);pts[i].d=d}pts[0].d=0;
smooth(pts);S.tr.push({name:(fl.length==1&&typed)||f.name.replace(/\.(gpx|tcx|xml)$/i,''),pts,col:pickCol(),on:true,dist:d,time:pts[pts.length-1].t})}
e.target.value='';$('nm').value='';S.max=Math.max(0,...S.tr.map(t=>t.time));S.t=S.max;const tm=$('tm');tm.max=S.max;tm.value=S.t;upd();
if(S.c.length>=3&&S.tr.length)fit();else st('Треки загружены. Отметьте КП и нажмите «Подогнать».')};

/* ---------- подгонка ---------- */
const cu=()=>S.c.map(c=>[c.x,-c.y]);

const toM=(c,T)=>{if(T.h){const u=(c[0]-T.p0[0])/T.sp,v=(c[1]-T.p0[1])/T.sp,h=T.h,w=h[6]*u+h[7]*v+1,r=T.rb?rbf(T.rb,u,v):[0,0];return[((h[0]*u+h[1]*v+h[2])/w+r[0])*T.sm+T.m0[0],((h[3]*u+h[4]*v+h[5])/w+r[1])*T.sm+T.m0[1]]}const a=Math.cos(T.th),b=Math.sin(T.th);return[T.s*(a*c[0]-b*c[1])+T.tx,T.s*(b*c[0]+a*c[1])+T.ty]};

const sub=(A,n)=>{const k=Math.max(1,Math.floor(A.length/n)),o=[];for(let i=0;i<A.length;i+=k)o.push(A[i].x,A[i].y);return new Float64Array(o)};

/* окошко ручной расстановки: при закрытии режим выключается, чтобы клики по карте ничего не ставили */
$('bman').onclick=()=>{const p=$('manp'),open=p.hidden;p.hidden=!open;$('bman').setAttribute('aria-expanded',open);if(!open)mode(null)};

$('badd').onclick=()=>mode('cp');

$('bst').onclick=()=>mode('st');

$('bfn').onclick=()=>mode('fn');

$('bclr').onclick=()=>{S.c=[];S.pins=[];S.start=S.fin=null;S.T=null;S.tr.forEach(t=>t.got=null);upd();draw()};

$('bfit').onclick=fit;

$('rad').oninput=e=>{S.R=+e.target.value;analyze();upd();draw()};

$('tm').oninput=e=>{S.t=+e.target.value;$('tl').textContent=fmt(S.t);draw()};

$('bplay').onclick=()=>{if(S.play){clearInterval(S.play);S.play=null;$('bplay').textContent='▶';return}
if(S.t>=S.max)S.t=0;$('bplay').textContent='❚❚';S.play=setInterval(()=>{S.t+=0.016*(+$('spd').value);if(S.t>=S.max){S.t=S.max;clearInterval(S.play);S.play=null;$('bplay').textContent='▶'}$('tm').value=S.t;$('tl').textContent=fmt(S.t);draw()},16)};

const ptr=new Map();

let mv=0,pd=0;

cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.offsetX,e.offsetY]);mv=0;pd=0};

cv.onpointermove=e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),n=[e.offsetX,e.offsetY];
if(ptr.size==2){const ks=[...ptr.entries()],other=ks.find(a=>a[0]!=e.pointerId)[1],d0=Math.hypot(o[0]-other[0],o[1]-other[1]),d1=Math.hypot(n[0]-other[0],n[1]-other[1]);if(d0>0)zoom(d1/d0,(n[0]+other[0])/2,(n[1]+other[1])/2)}
else{S.v.x+=n[0]-o[0];S.v.y+=n[1]-o[1]}mv+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);ptr.set(e.pointerId,n);draw()};

cv.onpointerup=e=>{const was=ptr.size==1;ptr.delete(e.pointerId);if(was&&mv<=6&&S.img&&S.pin){pinClick(e);return}if(!was||mv>6||!S.img||!S.add)return;
const{k,x,y}=S.v,px=(e.offsetX-x)/k,py=(e.offsetY-y)/k;if(px<0||py<0||px>S.img.width||py>S.img.height)return;
if(S.mode=='st'||S.mode=='fn'){const key=S.mode=='st'?'start':'fin',o=S[key];S[key]=(o&&Math.hypot(o.x-px,o.y-py)*k<14)?null:{x:px,y:py}}else{const i=S.c.findIndex(c=>Math.hypot(c.x-px,c.y-py)*k<14);S.pins=[];if(i>=0)S.c.splice(i,1);else S.c.push({x:px,y:py})}
if(S.T)analyze();upd();draw()};

cv.onpointercancel=e=>ptr.delete(e.pointerId);

cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15,e.offsetX,e.offsetY);draw()};

$('t1').onclick=()=>view('setup');

$('t2').onclick=()=>view('review');

/* ---------- видео-повтор от первого лица ---------- */
const VW=540,VH=960,gc=document.createElement('canvas'),vc=$('vc'),vg=vc.getContext('2d'),CAM={D:110,ph:.92,hw:60,oy:-.24},V={on:false,tv:0,play:false,rec:null,a:0,last:0,img:null};

gc.width=VW;

gc.height=VH;

const VS_='attribute vec2 a;uniform vec2 r,hd,sz,rs;uniform float s,ph,D,fp,oy;varying vec2 uv;void main(){vec2 v=vec2(a.x-r.x,r.y-a.y);float X=(v.x*hd.y-v.y*hd.x)*s,Y=(v.x*hd.x+v.y*hd.y)*s;float b=D*cos(ph),h=D*sin(ph),ye=(Y+b)*sin(ph)-h*cos(ph),dp=(Y+b)*cos(ph)+h*sin(ph);float n=3.,f=4000.;gl_Position=vec4(fp*X/(rs.x*.5),fp*ye/(rs.y*.5)+oy*dp,dp*(f+n)/(f-n)-2.*f*n/(f-n),dp);uv=a/sz;}';

const FS_='precision mediump float;uniform sampler2D t;varying vec2 uv;void main(){gl_FragColor=texture2D(t,uv);}';

$('vr').onchange=$('vl').onchange=vreset;

const vmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

{const k=$('vsk');k.oninput=()=>{if(!V.rec)V.tv=k.value/1000*(V.L+4.5)};k.onpointerdown=()=>{if(!V.rec)V.drag=true};k.onpointerup=k.onpointercancel=k.onchange=()=>{V.drag=false}}

$('vplay').onclick=()=>{if(V.rec)return;if(V.tv>=V.L+4.5)vreset();V.play=!V.play;$('vplay').textContent=V.play?'❚❚ Пауза':'▶ Смотреть'};

$('vx').onclick=()=>{V.on=false;V.play=false;if(V.rec){V.rec.onstop=null;try{V.rec.stop()}catch(e){}V.rec=null}$('vm').hidden=true};

$('vrec').onclick=()=>{if(V.rec)return;vreset();const mt=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
if(!mt){$('vs').textContent='Этот браузер не умеет записывать видео. Откройте сайт в Chrome.';return}
const ch=[],rec=new MediaRecorder(vc.captureStream(30),{mimeType:mt,videoBitsPerSecond:6e6});V.rec=rec;rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
rec.onstop=()=>{V.rec=null;const ext=mt.includes('mp4')?'mp4':'webm',nm=((S.tr[V.ri]||{}).name||'run').replace(/[^\wа-яёА-ЯЁ-]+/g,'_');saveFile(nm+'.'+ext,new Blob(ch,{type:mt.split(';')[0]}))};
rec.start();V.play=true;$('vplay').textContent='● Запись…';$('vs').textContent='Идёт запись (ролик ≈ '+vmt(V.L+4.5)+'). Не сворачивайте вкладку до конца.'};

/* ---------- автообрезка трека по старту и финишу ---------- */
S.trim=true;

$('trm').onchange=e=>{S.trim=e.target.checked;analyze();upd();draw()};

const _tb=tbl;

tbl=function(){_tb();const T=S.tr.filter(t=>t.cut&&(t.cut[0]>1||t.cut[1]>1));if(T.length)$('tb').insertAdjacentHTML('afterbegin','<p class="s" style="margin:8px 0">Обрезано лишнее: '+T.map(t=>esc(t.name)+' −'+fmt(t.cut[0])+' в начале, −'+fmt(t.cut[1])+' в конце').join('; ')+'</p>')};

/* ---------- логотип клуба ---------- */
const LOGO_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 170 1520 1790"><defs><linearGradient id="lgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a98ea"/><stop offset="1" stop-color="#1768b8"/></linearGradient></defs><ellipse cx="820" cy="1062" rx="735" ry="880" fill="#f3f5f9" stroke="#0c1124" stroke-width="16"/><path d="M575 525L805 530Q835 535 842 565L910 1125L985 570L918 545L1160 322L1342 566L1268 562L1192 1625Q1186 1690 1120 1690L850 1690Q822 1688 818 1655L760 1078L694 1448L428 1475L545 560Q552 527 575 525Z" fill="url(#lgG)" stroke="#0c1124" stroke-width="14" stroke-linejoin="round"/><path d="M428 1475L694 1448L682 1702L392 1714Z" fill="#fff"/><path d="M694 1448L682 1702L392 1714Z" fill="#e8242b"/><path d="M428 1475L694 1448L682 1702L392 1714Z" fill="none" stroke="#0c1124" stroke-width="14" stroke-linejoin="round"/></svg>';

document.querySelector('header .lg').innerHTML=LOGO_SVG;

const LOGO=new Image();

LOGO.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(LOGO_SVG);

/* ---------- точная подгонка трека ---------- */
const rngs=a=>()=>{a=a+1831565813|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

$('bfit').onclick=fit;

/* ---------- ручная привязка КП ---------- */
S.pins=[];

S.pin=false;

S.pinI=null;

const _u=upd;

upd=function(){_u();ov()};

/* ---------- сравнение перегонов ---------- */
S.leg=null;

const lgb=document.createElement('div');

lgb.id='lgb';

lgb.hidden=true;

$('wrap').appendChild(lgb);

$('tb').onclick=e=>{const r=e.target.closest('tr[data-l]');if(r)legToggle(+r.dataset.l)};

const _t2=tbl;

tbl=function(){_t2();const b=$('tb');if(b.firstChild)b.insertAdjacentHTML('afterbegin','<p class="s" style="margin:8px 0">Нажмите на строку КП или «Финиш», чтобы сравнить перегон на карте: бегуны стартуют с КП одновременно.</p>')};

const _an=analyze;

analyze=function(){if(S.leg!=null)legExit();_an()};

const _o=ov;

ov=function(){_o();lbn()};

const _v=view;

view=function(v){if(S.leg!=null)legExit();if(v!='review'){S.pin=false;S.pinI=null}_v(v);eh()};

/* ---------- редактирование трека ---------- */
const ehb=document.createElement('div');

ehb.id='eh';

ehb.hidden=true;

$('wrap').appendChild(ehb);

const _d=draw;

draw=function(){if(S.leg!=null){const sv=S.tr.map(t=>[t.pts,t.on]);S.tr.forEach(t=>{if(t.lp)t.pts=t.lp;else t.on=false});try{_d()}finally{S.tr.forEach((t,j)=>{t.pts=sv[j][0];t.on=sv[j][1]})}}else _d();
if(S.pin&&S.img&&S.T){const{k,x,y}=S.v;g.setTransform(D,0,0,D,0,0);S.pins.forEach(p=>{const q=toPx([p.x,p.y],S.T);g.fillStyle='#ffd23f';g.strokeStyle='#061226';g.lineWidth=2;g.beginPath();g.arc(q[0]*k+x,q[1]*k+y,5,0,7);g.fill();g.stroke()});
if(S.pinI!=null){const c=S.c[S.pinI];g.strokeStyle='#ffd23f';g.lineWidth=4;g.beginPath();g.arc(c.x*k+x,c.y*k+y,S.R/S.T.s*k+6,0,7);g.stroke()}}};

/* ---------- отмена действий (Ctrl+Z) ---------- */
const H=[];

const snap=()=>({img:S.img,k:JSON.stringify([S.c,S.start,S.fin,S.pins]),c:S.c.map(o=>({...o})),start:S.start&&{...S.start},fin:S.fin&&{...S.fin},pins:(S.pins||[]).map(o=>({...o})),T:S.T,tr:S.tr.slice()});

const _u2=upd;

upd=function(){_u2();cm()};

const tsb=document.createElement('div');

tsb.id='tst';

document.body.appendChild(tsb);

let tto;

addEventListener('keydown',e=>{if(e.code=='Escape'&&!$('pj').hidden){$('pj').hidden=true;return}
if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.code!='KeyZ')return;const a=document.activeElement;if(a&&(a.tagName=='TEXTAREA'||(a.tagName=='INPUT'&&/text|search/.test(a.type))))return;e.preventDefault();undo()});

/* ---------- проект: сохранить и открыть ---------- */
$('t2').insertAdjacentHTML('afterend','<button id="t3">Дистанции</button>');

const pjm=document.createElement('div');

pjm.id='pj';

pjm.hidden=true;

pjm.innerHTML='<div id="pb"><h2>Дистанции</h2><p class="s">В файл проекта сохраняются фото карты, КП, старт и финиш, треки, ручные правки и подгонка. Файл остаётся на вашем устройстве, открыть его можно здесь же в любой момент.</p><input type="text" id="pnm" placeholder="Название дистанции" maxlength="60"><button class="pri" id="psv">Сохранить дистанцию на устройство</button><label class="btn">Открыть дистанцию<input type="file" id="pfi" accept=".json,application/json"></label><div id="ps"></div><div id="cld"></div><button id="pcl">Закрыть</button></div>';

document.body.appendChild(pjm);

const ps=m=>$('ps').textContent=m;

$('t3').onclick=()=>{$('pnm').value=S.pname||'';ps('');pjm.hidden=false};

$('pcl').onclick=()=>pjm.hidden=true;

$('psv').onclick=()=>{if(!S.img){ps('Сначала загрузите фото карты.');return}S.pname=$('pnm').value.trim();
const j=buildProj(imgData());
saveBlob((S.pname||'проект').replace(/[^\wа-яёА-ЯЁ-]+/g,'_')+'.json',new Blob([JSON.stringify(j)],{type:'application/json'}))};

$('pfi').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)pLoad(f)};

$('wrap').appendChild($('tb'));

const bun=document.createElement('button');

bun.id='bun';

bun.textContent='↶';

bun.title='Отменить (Ctrl+Z)';

bun.setAttribute('aria-label','Отменить');

$('wrap').appendChild(bun);

bun.onclick=undo;

size();

upd();
