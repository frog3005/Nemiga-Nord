/* Общие дистанции: список, публикация, открытие по ссылке (?d=...), удаление своих. Хранилище: Supabase (REST). Подключается после app.js. */

const clOn=!!(window.NN_CLOUD&&NN_CLOUD.url&&NN_CLOUD.key);
const clU=p=>NN_CLOUD.url.replace(/\/+$/,'')+p;
const clH=x=>Object.assign({apikey:NN_CLOUD.key},x||{});
const clIdOk=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s||'');
const clMine=()=>{try{return JSON.parse(localStorage.getItem('nn_mine')||'{}')}catch(e){return{}}};
const clMineSet=m=>{try{localStorage.setItem('nn_mine',JSON.stringify(m))}catch(e){}};
const clRnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const clUuid=()=>{const h=clRnd(16).split('');h[12]='4';h[16]='89ab'[parseInt(h[16],16)&3];const s=h.join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20)};
async function clHash(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const clLink=id=>location.origin+location.pathname+'?d='+id;

/* Фото карты для общего каталога: тот же размер в пикселях (координаты КП не меняются), JPEG с подбором качества. */
function clImg(){const im=S.img,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);
let q=.8,s;for(;;){s=c.toDataURL('image/jpeg',q);if(s.length<4.5e6||q<.4)break;q-=.1}return s}

/* Фото карты хранится отдельно и один раз (таблица maps), в дистанции только ссылка map:<хеш>. */
async function clMapPut(img){try{const h=await clHash(img),have=await clGet('/rest/v1/maps?hash=eq.'+h+'&select=hash');
if(!have.length){const r=await fetch(clU('/rest/v1/maps'),{method:'POST',headers:clH({'Content-Type':'application/json',Prefer:'return=minimal'}),body:JSON.stringify({hash:h,img:img})});if(!r.ok&&r.status!=409)return img}
return'map:'+h}catch(e){return img}} /* таблицы ещё нет: сохраняем фото внутри, как раньше */
async function clMapIn(d){if(!d||typeof d.img!='string'||!d.img.startsWith('map:'))return d;const h=d.img.slice(4);if(!/^[0-9a-f]{64}$/.test(h))throw new Error('фото');
const a=await clGet('/rest/v1/maps?hash=eq.'+h+'&select=img');if(!a.length||(window.crypto&&crypto.subtle&&await clHash(a[0].img)!==h))throw new Error('фото');d.img=a[0].img;return d}

async function clCopy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}

async function clGet(path,alt){let r=await fetch(clU(path),{headers:clH()});if(!r.ok&&alt)r=await fetch(clU(alt),{headers:clH()});if(!r.ok)throw 0;return r.json()}

async function clList(){const box=$('clb');if(!box)return;box.textContent='Загрузка…';
try{const q='/rest/v1/distances?select=id,name,created,runners,cps';const all=await clGet(q+',base&order=created.desc&limit=500',q+'&order=created.desc&limit=500');
/* у дистанции бывают версии (когда кто-то добавил бегунов): показываем только самую свежую из каждой группы */
const seen=new Set(),a=all.filter(d=>{const k=d.base||d.id;if(seen.has(k))return false;seen.add(k);return true});
box.textContent='';if(!a.length){box.textContent='Пока нет ни одной дистанции. Опубликуйте первую.';return}
const mine=clMine();
a.forEach(d=>{const row=document.createElement('div');row.className='cr';
const o=document.createElement('button');o.className='cro';const b=document.createElement('b');b.textContent=d.name;const s=document.createElement('small');
s.textContent=new Date(d.created).toLocaleDateString('ru-RU')+' · бегунов: '+d.runners+' · КП: '+d.cps;o.append(b,s);o.onclick=()=>clOpen(d.id);row.append(o);
const l=document.createElement('button');l.className='crl';l.title='Скопировать ссылку';l.setAttribute('aria-label','Скопировать ссылку');l.textContent='🔗';l.onclick=async()=>ps(await clCopy(clLink(d.id))?'Ссылка скопирована.':clLink(d.id));row.append(l);
if(mine[d.id]){const x=document.createElement('button');x.className='crx';x.title='Удалить свою дистанцию';x.setAttribute('aria-label','Удалить');x.textContent='✕';x.onclick=()=>clDel(d.id,d.name);row.append(x)}
box.append(row)})}catch(e){box.textContent='Не удалось загрузить список. Проверьте интернет.'}}

async function clOpen(id,quiet){if(!clIdOk(id)){if(quiet)tst('Неверная ссылка на дистанцию');else ps('Неверная ссылка на дистанцию.');return}
if(!quiet)ps('Загружаю дистанцию…');
try{const a=await clGet('/rest/v1/distances?id=eq.'+id+'&select=data,base','/rest/v1/distances?id=eq.'+id+'&select=data');if(!a.length){if(quiet)tst('Дистанция не найдена (возможно, её удалили)');else ps('Дистанция не найдена: возможно, её удалили.');return}
await pApply(await clMapIn(a[0].data));clMark({base:a[0].base||id,name:S.pname||'дистанция'})}catch(e){if(quiet)tst('Не удалось открыть дистанцию');else ps('Не удалось открыть дистанцию. Проверьте интернет.')}}

async function clPub(){if(!S.img){ps('Сначала загрузите фото карты.');return}
if(!S.c.length){ps('Отметьте на карте хотя бы одно КП.');return}
const name=$('pnm').value.trim();if(!name){ps('Введите название дистанции.');return}
if(!window.crypto||!crypto.subtle){ps('Публикация работает только на сайте по адресу https://.');return}
/* дистанция открыта из каталога (или уже публиковалась здесь): по умолчанию добавляем в неё, а не создаём копию */
let upd=null;
if(S.cloud){if(confirm('Эта дистанция уже есть в общем каталоге («'+S.cloud.name+'»).\n\nДобавить в неё ваши изменения, например нового бегуна? В каталоге останется одна дистанция, без копии.\n\nОК: добавить в эту дистанцию\nОтмена: другие варианты'))upd=S.cloud;else if(!confirm('Опубликовать как ОТДЕЛЬНУЮ новую дистанцию «'+name+'»?\n\nОК: опубликовать отдельно\nОтмена: ничего не делать'))return}
else if(!confirm('Опубликовать «'+name+'»? Фото карты, КП и треки смогут увидеть все посетители сайта.'))return;
S.pname=name;const bt=$('cpb');bt.disabled=true;ps('Публикую…');
try{const j=buildProj(clImg());let added=0;
if(upd){/* берём самую свежую версию дистанции и добавляем из неё бегунов, которых у вас нет (если кто-то успел добавить своего раньше вас) */
let L=null;try{const q=await clGet('/rest/v1/distances?or=(id.eq.'+upd.base+',base.eq.'+upd.base+')&order=created.desc&limit=1&select=data');if(q.length)L=pSane(await clMapIn(q[0].data))}catch(e){throw new Error('не удалось проверить последнюю версию дистанции (проверьте интернет; если не помогает, на сервере не выполнен файл supabase-update-1.sql)')}
if(L&&JSON.stringify(L.o)===JSON.stringify(j.o)){const key=t=>(t.n||'')+'|'+t.p.length+'|'+t.p[t.p.length-1][2].toFixed(1),have=new Set(j.tr.map(key));
L.tr.forEach(t=>{if(j.tr.length<40&&!have.has(key(t))){j.tr.push({n:t.n,c:COL[j.tr.length%COL.length],on:t.on,p:t.p});have.add(key(t));added++}})}}
if(L&&JSON.stringify(L.o)===JSON.stringify(j.o))j.img=L.img; /* то же фото, без повторного сжатия */
j.img=await clMapPut(j.img);
const tok=clRnd(24),id=clUuid();
const row={id:id,name:name,runners:j.tr.length,cps:S.c.length,owner_hash:await clHash(tok),data:j};if(upd)row.base=upd.base;const body=JSON.stringify(row);
if(body.length>7e6)throw new Error('слишком большой объём (больше 7 МБ): уменьшите число треков или фото');
const r=await fetch(clU('/rest/v1/distances'),{method:'POST',headers:clH({'Content-Type':'application/json',Prefer:'return=minimal'}),body:body});
if(!r.ok)throw new Error('сервер ответил '+r.status+(upd&&r.status==400?' (на сервере не выполнен файл supabase-update-1.sql)':''));
const m=clMine();m[id]=tok;clMineSet(m);clMark({base:upd?upd.base:id,name:name});const ok=await clCopy(clLink(id));
ps((upd?'Дистанция обновлена, бегунов: '+j.tr.length+(added?' (добавлено бегунов от других: '+added+')':'')+'.':'Опубликовано.')+(ok?' Ссылка скопирована: ':' Ссылка: ')+clLink(id));clList()}
catch(e){ps('Не удалось опубликовать: '+(e&&e.message||e))}finally{bt.disabled=false}}

async function clDel(id,name){if(!confirm('Удалить «'+name+'» для всех? Это нельзя отменить. Если у дистанции были более ранние версии, в списке снова появится предыдущая.'))return;const m=clMine();if(!m[id])return;
try{const r=await fetch(clU('/rest/v1/rpc/delete_distance'),{method:'POST',headers:clH({'Content-Type':'application/json'}),body:JSON.stringify({p_id:id,p_token:m[id]})});
if(!r.ok)throw 0;const ok=await r.json();if(ok){delete m[id];clMineSet(m);ps('Дистанция удалена.')}else ps('Удалить не удалось: удалять может только автор с того же устройства.');clList()}
catch(e){ps('Не удалось удалить. Проверьте интернет.')}}

if(clOn){
$('cld').innerHTML='<h3>Общие дистанции</h3><p class="s">Дистанции, которыми поделились все посетители сайта. Опубликовать может любой (название берётся из поля выше). В публикацию попадают фото карты, КП и треки с привязкой по координатам, делитесь только тем, что не жалко показать всем. Если вы открыли дистанцию из списка и добавили бегуна, кнопка ниже добавит его в ту же дистанцию, дубликата не будет. Удалить дистанцию может только автор и только с того же устройства и браузера.</p><button class="pri" id="cpb">Опубликовать для всех</button><div id="clb"></div>';
$('cpb').onclick=clPub;
const _t3=$('t3').onclick;$('t3').onclick=()=>{_t3();clList()};
const dq=new URLSearchParams(location.search).get('d');if(dq)clOpen(dq,true)}
