/* Интерфейс разбора: размер холста, отрисовка карты и треков, таблица КП, режимы, масштаб, вкладки. */

function size(){const r=$('wrap').getBoundingClientRect();D=devicePixelRatio||1;cv.width=r.width*D;cv.height=r.height*D;draw()}

function fitView(){const w=cv.width/D,h=cv.height/D,k=Math.min(w/S.img.width,h/S.img.height);S.v={k,x:(w-S.img.width*k)/2,y:(h-S.img.height*k)/2};draw()}

/* ---------- рисование ---------- */
function draw(){g.setTransform(D,0,0,D,0,0);const w=cv.width/D,h=cv.height/D;g.clearRect(0,0,w,h);if(!S.img)return;
const{k,x,y}=S.v;g.drawImage(S.img,x,y,S.img.width*k,S.img.height*k);const P=p=>[p[0]*k+x,p[1]*k+y];
g.lineJoin='round';g.lineCap='round';
if(S.T)S.tr.forEach(t=>{if(!t.on)return;g.strokeStyle=t.col;g.lineWidth=2.6;g.globalAlpha=.85;g.beginPath();let last=null,started=false,pv=null;
for(const p of t.pts){if(p.t>S.t){if(pv){const f=(S.t-pv.t)/(p.t-pv.t)||0,A=pv.sx===undefined?pv.x:pv.sx,B=pv.sy===undefined?pv.y:pv.sy,C2=p.sx===undefined?p.x:p.sx,D2=p.sy===undefined?p.y:p.sy,[a,b]=P(toPx([A+(C2-A)*f,B+(D2-B)*f],S.T));g.lineTo(a,b);last=[a,b,p]}break}pv=p;const[a,b]=P(p.qT===S.T?p.q:(p.qT=S.T,p.q=toPx([p.sx===undefined?p.x:p.sx,p.sy===undefined?p.y:p.sy],S.T)));if(!started){g.moveTo(a,b);started=true}else g.lineTo(a,b);last=[a,b,p]}g.save();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=5.4;g.stroke();g.restore();g.stroke();g.globalAlpha=1;
if(last){g.fillStyle=t.col;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(last[0],last[1],6,0,7);g.fill();g.stroke();g.font='bold 13px sans-serif';g.textAlign='left';g.lineWidth=4;g.strokeStyle='#fff';g.strokeText(t.name,last[0]+10,last[1]-8);g.fillStyle=t.col;g.fillText(t.name,last[0]+10,last[1]-8)}});
const rp=S.T?S.R/S.T.s*k:S.nnR&&S.nnImg===S.img?Math.max(7,Math.min(16,S.nnR*k)):14;g.font='bold 13px sans-serif';g.textAlign='left';
S.c.forEach((c,i)=>{const[a,b]=P([c.x,c.y]);g.strokeStyle='#b0187f';g.lineWidth=2.2;g.beginPath();g.arc(a,b,rp,0,7);g.stroke();
/* круг, пройденный дважды, подписываем одной меткой вида 1/5 */
const same=o=>Math.hypot(o.x-c.x,o.y-c.y)<1;if(S.c.findIndex(same)<i)return;const lb=S.c.map((o,j)=>same(o)?j+1:0).filter(Boolean).join('/');
g.fillStyle='rgba(255,255,255,.85)';g.fillRect(a+rp*.7,b-rp*.7-14,g.measureText(lb).width+6,16);g.fillStyle='#b0187f';g.fillText(lb,a+rp*.7+3,b-rp*.7-1)});
if(S.start){const[a,b]=P([S.start.x,S.start.y]);g.strokeStyle='#b0187f';g.lineWidth=2.6;g.beginPath();for(let j=0;j<3;j++){const an=-Math.PI/2+j*2.0944;g[j?'lineTo':'moveTo'](a+16*Math.cos(an),b+16*Math.sin(an))}g.closePath();g.stroke()}
if(S.fin){const[a,b]=P([S.fin.x,S.fin.y]);g.strokeStyle='#b0187f';g.lineWidth=2.6;g.beginPath();g.arc(a,b,10,0,7);g.stroke();g.beginPath();g.arc(a,b,16,0,7);g.stroke()}}

/* ---------- таблица и список ---------- */
function upd(){$('cn').textContent='КП: '+S.c.length;$('rv').textContent=S.R;
$('runs').innerHTML='';S.tr.forEach((t,i)=>{const d=document.createElement('div');d.className='run';
d.innerHTML='<input type="checkbox" '+(t.on?'checked':'')+' aria-label="Показать"><i style="background:'+t.col+'"></i><input type="text" value="'+t.name.replace(/"/g,'&quot;')+'"><button aria-label="Удалить">✕</button>';
d.children[0].onchange=e=>{t.on=e.target.checked;draw()};d.children[2].oninput=e=>{t.name=e.target.value;tbl()};
d.children[3].onclick=()=>{S.tr.splice(i,1);S.max=Math.max(0,...S.tr.map(t=>t.time));upd();draw()};$('runs').appendChild(d)});tbl()}

/* ---------- взаимодействие ---------- */
function mode(m){S.mode=(S.add&&S.mode==m)?null:m;S.add=!!S.mode;[['cp','badd'],['st','bst'],['fn','bfn']].forEach(([k,id])=>$(id).classList.toggle('on',S.mode==k));cv.style.cursor=S.add?'crosshair':'grab'}

function zoom(f,cx,cy){const v=S.v;v.x=cx-(cx-v.x)*f;v.y=cy-(cy-v.y)*f;v.k*=f}

function view(v){document.body.dataset.v=v;$('t1').classList.toggle('on',v=='setup');$('t2').classList.toggle('on',v=='review');if(v=='review')mode(null);
requestAnimationFrame(()=>{size();if(S.img)fitView();ov()})}

function ov(){const o=$('ov');if(document.body.dataset.v!='review'){o.innerHTML='';return}
if(!S.tr.length||!S.T){o.innerHTML='<div class="card" style="--c:var(--line);cursor:default"><b>Пока нечего показывать</b><small>Во вкладке «Подготовка» загрузите карту, отметьте КП и добавьте треки.</small></div>';return}
o.innerHTML='<div class="ovt"><button id="bsp">Таблица КП</button><button id="bfv">Вся карта</button><button id="bvd">Видео</button><button id="bed"'+(S.pin?' class="on"':'')+'>Редактировать</button></div>';
S.tr.forEach(t=>{const d=document.createElement('div');d.className='card'+(t.on?'':' off');d.style.setProperty('--c',t.col);
d.innerHTML='<b></b><small>'+fmt(t.time)+' · '+Math.round(t.dist)+' м · КП '+(t.got||[]).filter(x=>x!=null).length+'/'+S.c.length+'</small>';d.firstChild.textContent=t.name;
d.onclick=()=>{t.on=!t.on;ov();draw()};o.appendChild(d)});
$('bsp').onclick=()=>document.body.classList.toggle('sp');$('bvd').onclick=openVid;$('bed').onclick=pinToggle;$('bfv').onclick=()=>{if(S.img)fitView()}}

/* Таблица: места и отставания. Перегон считается, только если взяты оба его конца; общее место — если взяты все КП до этой точки. */
function tbl(){const T=S.tr.filter(t=>t.got);if(!T.length){$('tb').innerHTML='';return}
const n=S.c.length,cnt=t=>t.got.filter(x=>x!=null).length,full=(t,i)=>t.got.slice(0,i+1).every(x=>x!=null);
/* место и отставание от лучшего; v — значения бегунов, null вне зачёта */
const rank=v=>{const a=v.filter(x=>x!=null).map(Math.round),mn=Math.min(...a);return v.map(x=>x==null||a.length<2?null:{p:1+a.filter(y=>y<Math.round(x)).length,d:Math.round(x)-mn})};
const note=r=>r?'<small>'+r.p+' место'+(r.d?' · +'+fmt(r.d):'')+'</small>':'';
const cls=r=>r&&r.p==1?' b':'';
const fin=rank(T.map(t=>cnt(t)==n?t.time:null));
const order=T.map((t,j)=>j).sort((a,b)=>cnt(T[b])-cnt(T[a])||T[a].time-T[b].time);
let h='<table><tr><th>Бегун</th><th>Время</th><th>Путь, м</th><th>КП</th></tr>';
order.forEach(j=>{const t=T[j];h+='<tr><td>'+(fin[j]?fin[j].p+'. ':'')+'<span style="color:'+t.col+'">●</span> '+esc(t.name)+'</td><td>'+fmt(t.time)+(fin[j]&&fin[j].d?'<small>+'+fmt(fin[j].d)+'</small>':'')+'</td><td>'+Math.round(t.dist)+'</td><td>'+cnt(t)+'/'+n+'</td></tr>'});
h+='</table><table><tr><th rowspan="2">КП</th>'+T.map(t=>'<th class="g" colspan="2" style="color:'+t.col+'">'+esc(t.name)+'</th>').join('')+'</tr><tr>'+T.map(()=>'<th class="g h2">перегон</th><th class="h2">общее время</th>').join('')+'</tr>';
let skipped=false;
for(let i=0;i<=n;i++){const f=i==n,at=t=>f?t.time:t.got[i];
const legs=T.map(t=>{const r=legR(t,i);return r?r[1]-r[0]:null}),L=rank(legs),C=rank(T.map(t=>full(t,f?n-1:i)&&at(t)!=null?at(t):null));
h+='<tr class="lr'+(S.leg===i?' sel':'')+'" data-l="'+i+'"><td>'+(f?'Финиш':'КП '+(i+1))+'</td>'+T.map((t,j)=>{if(at(t)==null)return'<td class="m l">—</td><td class="m">не взят</td>';
let leg;if(legs[j]!=null)leg=fmt(legs[j])+note(L[j]);else{skipped=true;leg=fmt(at(t)-Math.max(0,...t.got.slice(0,i).filter(x=>x!=null)))+'*'}
return'<td class="l'+cls(L[j])+'">'+leg+'</td><td class="s'+cls(C[j])+'">'+fmt(at(t))+note(C[j])+'</td>'}).join('')+'</tr>'}
$('tb').innerHTML=h+'</table>'+(skipped?'<p class="s">* перед этим перегоном пропущен КП, в зачёт перегона время не идёт.</p>':'')}
