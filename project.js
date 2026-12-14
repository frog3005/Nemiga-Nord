/* Дистанции: сохранение и открытие файла с картой, КП и треками. */

function imgData(){const im=S.img,s=im.src;if(s.length<8e6)return s;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/jpeg',.85)}

async function saveBlob(n,b){try{const c=window.claude&&await claude.use('downloads');if(c){await c.save({filename:n,data:b});ps('Сохранено: '+n);return}}catch(x){if(x&&x.code=='declined'){ps('Сохранение отменено.');return}}
const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();ps('Файл «'+n+'» сохранён в папку загрузок.')}

/* Сбор проекта в объект (для файла на устройстве и для общего каталога). */
function buildProj(img){return{v:1,name:S.pname,img:img,c:S.c,start:S.start,fin:S.fin,pins:S.pins,R:S.R,trim:S.trim,o:S.o,T:S.T,tr:S.tr.map(t=>({n:t.name,c:t.col,on:t.on,p:(t.raw||t.pts).map(p=>[+p.x.toFixed(2),+p.y.toFixed(2),+p.t.toFixed(1)])}))}}

/* Проверка и очистка чужих данных (файл или общий каталог): только числа, цвета вида #rrggbb, строки ограниченной длины. */
function pSane(j){
const n=v=>{if(typeof v!='number'||!isFinite(v))throw new Error('число');return v};
const nums=v=>{if(typeof v=='number'){n(v)}else if(Array.isArray(v)){v.forEach(nums)}else if(v&&typeof v=='object'){Object.values(v).forEach(nums)}else throw new Error('данные');return v};
const xy=o=>({x:n(o.x),y:n(o.y)});
const str=(s,m)=>String(s==null?'':s).slice(0,m);
if(!j||typeof j!='object'||typeof j.img!='string'||!/^data:image\/[a-z0-9.+-]+;base64,/i.test(j.img))throw new Error('img');
const c=j.c==null?[]:j.c;if(!Array.isArray(c)||c.length>300)throw new Error('c');
const pins=j.pins==null?[]:j.pins;if(!Array.isArray(pins)||pins.length>300)throw new Error('pins');
const tr=j.tr==null?[]:j.tr;if(!Array.isArray(tr)||tr.length>40)throw new Error('tr');
return{img:j.img,name:str(j.name,60),c:c.map(xy),start:j.start?xy(j.start):null,fin:j.fin?xy(j.fin):null,
pins:pins.map(p=>({i:Math.trunc(n(p.i)),x:n(p.x),y:n(p.y)})),
R:Math.min(30,Math.max(2,n(j.R==null?10:j.R))),trim:j.trim!==false,o:j.o?nums(j.o):null,T:j.T?nums(j.T):null,
tr:tr.map((r,k)=>{if(!Array.isArray(r.p)||r.p.length<2||r.p.length>100000)throw new Error('p');
return{n:str(r.n,60),c:/^#[0-9a-f]{6}$/i.test(r.c)?r.c:COL[k%COL.length],on:r.on!==false,p:r.p.map(a=>{if(!Array.isArray(a))throw new Error('p');return[n(a[0]),n(a[1]),n(a[2])]})}})}}

/* Применить проект (после проверки): общая часть открытия файла и дистанции из общего каталога. */
/* Откуда открыта дистанция: из общего каталога (S.cloud={base,name}) или нет. От этого зависит кнопка публикации: добавить в ту же дистанцию или создать новую. */
function clMark(v){S.cloud=v||null;const b=document.getElementById('cpb');if(b)b.textContent=v?'Добавить в общую дистанцию «'+v.name.slice(0,30)+'»':'Опубликовать для всех'}
async function pApply(raw){const j=pSane(raw);if(S.leg!=null)legExit();clMark(null);
await new Promise((ok,bad)=>{const im=new Image();im.onload=()=>{S.img=im;ok()};im.onerror=bad;im.src=j.img});
S.c=j.c;S.start=j.start;S.fin=j.fin;S.pins=j.pins;S.pinI=null;S.pin=false;S.R=j.R;S.trim=j.trim;S.o=j.o;S.T=j.T;S.pname=j.name;
S.tr=j.tr.map(r=>{let d=0;const pts=r.p.map((a,i)=>{if(i)d+=Math.hypot(a[0]-r.p[i-1][0],a[1]-r.p[i-1][1]);return{x:a[0],y:a[1],t:a[2],d}});smooth(pts);return{name:r.n,col:r.c,on:r.on,pts,dist:d,time:pts[pts.length-1].t}});
$('rad').value=S.R;$('trm').checked=S.trim;$('hint').style.display='none';S.max=Math.max(0,...S.tr.map(t=>t.time));S.t=S.max;$('tm').max=S.max;$('tm').value=S.t;
if(S.T)analyze();H.length=0;upd();size();fitView();view(S.T?'review':'setup');pjm.hidden=true;tst('Дистанция открыта')}

async function pLoad(f){try{await pApply(JSON.parse(await f.text()))}catch(x){ps('Не удалось открыть файл проекта.')}}
