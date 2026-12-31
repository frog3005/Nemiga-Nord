/* Редактирование дистанции на карте: нажмите на КП, старт или финиш, затем на новое место (номер сохраняется) или перетащите.
   Там же: удаление, смена номера, вставка КП в середину, линии дистанции. Работает во вкладке «Подготовка». */
(function(){
'use strict';
const E={sel:null,ins:null,drag:null,lines:true};
const bar=document.createElement('div');bar.id='ce';bar.hidden=true;$('wrap').appendChild(bar);
const setup=()=>document.body.dataset.v!='review';
const obj=s=>!s?null:s.t=='cp'?S.c[s.i]:s.t=='st'?S.start:S.fin;
const name=s=>s.t=='cp'?'КП '+(s.i+1):s.t=='st'?'Старт':'Финиш';
const toImg=(x,y)=>({x:(x-S.v.x)/S.v.k,y:(y-S.v.y)/S.v.k});
const inside=p=>p.x>=0&&p.y>=0&&p.x<=S.img.width&&p.y<=S.img.height;

/* что под пальцем: ближайший КП, старт или финиш не дальше 22 пикселей экрана (или радиуса круга на фото) */
function hit(sx,sy){const{k,x,y}=S.v,lim=Math.max(22,S.nnR&&S.nnImg===S.img?S.nnR*k:0);let best=null,bd=lim;
const see=(o,s)=>{if(!o)return;const d=Math.hypot(o.x*k+x-sx,o.y*k+y-sy);if(d<bd){bd=d;best=s}};
S.c.forEach((c,i)=>see(c,{t:'cp',i}));see(S.start,{t:'st'});see(S.fin,{t:'fn'});return best}

/* после любой правки */
function changed(){S.pins=[];if(S.T)analyze();upd();draw()}

/* поставить объект в точку; если рядом напечатанный круг, встать точно в его центр */
function place(s,p,snap){const o=obj(s);if(!o)return;
if(snap&&s.t!='st'&&window.nnSnap){const q=nnSnap(p.x,p.y);if(q)p=q}
const n={x:p.x,y:p.y};if(s.t=='cp'){/* повторный КП: двигаем все отметки этого круга вместе */
S.c.forEach((c,i)=>{if(i!==s.i&&Math.hypot(c.x-o.x,c.y-o.y)<1)S.c[i]={x:p.x,y:p.y}});S.c[s.i]=n}else S[s.t=='st'?'start':'fin']=n}

/* панель не должна закрывать выбранный объект: если он внизу карты, панель уходит наверх */
function dock(){const o=obj(E.sel);bar.classList.toggle('top',!!o&&o.y*S.v.k+S.v.y>cv.height/D/2)}
function select(s){E.sel=s;E.ins=null;panel();draw()}

function panel(){const s=E.sel;if(!setup()||(!s&&E.ins==null)){bar.hidden=true;return}
if(E.ins!=null){bar.innerHTML='<b>Новый КП '+(E.ins+1)+'</b><span>Нажмите на карту, где он стоит.</span><div class="row"><button data-a="cancel">Отмена</button></div>';bar.classList.remove('top');bar.hidden=false;return}
if(!obj(s)){E.sel=null;bar.hidden=true;return}
const cp=s.t=='cp';
bar.innerHTML='<b>'+name(s)+'</b><span>Нажмите на новое место или перетащите.</span><div class="row">'+
(cp?'<button data-a="num">Номер…</button><button data-a="ins">Вставить после</button>':'')+
(s.t=='st'?'<button data-a="ins0">Вставить КП 1</button>':'')+
'<button data-a="del">Удалить</button><button data-a="cancel">Готово</button></div>';bar.hidden=false;dock()}

bar.onclick=e=>{const a=e.target.dataset.a,s=E.sel;if(!a)return;
if(a=='cancel'){E.sel=E.ins=null}
else if(a=='del'){if(s.t=='cp')S.c.splice(s.i,1);else S[s.t=='st'?'start':'fin']=null;E.sel=null;changed()}
else if(a=='ins'){E.ins=s.i+1;E.sel=null}
else if(a=='ins0'){E.ins=0;E.sel=null}
else if(a=='num'){const v=prompt('Какой номер дать этому КП? (1–'+S.c.length+')\nОстальные КП сдвинутся.',s.i+1);if(v===null)return;const n=Math.round(+v);
if(!(n>=1&&n<=S.c.length)){tst('Нужно число от 1 до '+S.c.length);return}const[c]=S.c.splice(s.i,1);S.c.splice(n-1,0,c);E.sel={t:'cp',i:n-1};changed()}
panel();draw()};

/* ---------- жесты на карте ---------- */
const down=cv.onpointerdown,move=cv.onpointermove,up=cv.onpointerup,cancel=cv.onpointercancel;
let press=null;
cv.onpointerdown=e=>{down(e);press=null;
if(!setup()||!S.img)return;
if(ptr.size>1){if(E.drag){const d=E.drag;if(d.moved){place(d.s,d.from);draw()}E.drag=null}return}
const h=E.ins==null?hit(e.offsetX,e.offsetY):null;press={x:e.offsetX,y:e.offsetY,h};
if(h){const o=obj(h);E.drag={s:h,id:e.pointerId,from:{x:o.x,y:o.y},dx:o.x*S.v.k+S.v.x-e.offsetX,dy:o.y*S.v.k+S.v.y-e.offsetY,moved:false}}};

cv.onpointermove=e=>{const d=E.drag;
if(!d||d.id!=e.pointerId||ptr.size!=1){move(e);return}
if(!d.moved&&Math.hypot(e.offsetX-press.x,e.offsetY-press.y)<8)return;
d.moved=true;mv=99;const p=toImg(e.offsetX+d.dx,e.offsetY+d.dy);
p.x=Math.min(S.img.width,Math.max(0,p.x));p.y=Math.min(S.img.height,Math.max(0,p.y));d.last=p;
ptr.set(e.pointerId,[e.offsetX,e.offsetY]);place(d.s,p);E.sel=d.s;bar.hidden=true;draw()};

cv.onpointerup=e=>{const d=E.drag,was=ptr.size==1,tap=press&&was&&mv<=6;
if(d&&d.id==e.pointerId){E.drag=null;if(d.moved){ptr.delete(e.pointerId);place(d.s,d.last,true);changed();select(d.s);return}}
if(!setup()||!S.img){up(e);return}
if(!tap){up(e);return}
ptr.delete(e.pointerId);const p=toImg(e.offsetX,e.offsetY),h=press.h;press=null;
if(E.ins!=null){if(!inside(p))return;const q=window.nnSnap&&nnSnap(p.x,p.y)||p;S.c.splice(E.ins,0,{x:q.x,y:q.y});const i=E.ins;E.ins=null;changed();select({t:'cp',i});return}
if(h){const same=E.sel&&E.sel.t==h.t&&E.sel.i===h.i;select(same?null:h);return}
if(E.sel){if(!inside(p))return;place(E.sel,p,true);const s=E.sel;E.sel=null;changed();panel();draw();tst(name(s)+' перемещён');return}
if(!S.add||!inside(p))return;
const q=S.mode!='st'&&window.nnSnap&&nnSnap(p.x,p.y)||p;
if(S.mode=='st')S.start={x:p.x,y:p.y};else if(S.mode=='fn')S.fin={x:q.x,y:q.y};else S.c.push({x:q.x,y:q.y});
changed()};

cv.onpointercancel=e=>{E.drag=null;press=null;cancel(e)};

/* стрелки двигают выбранный КП по пикселю, Delete удаляет, Escape снимает выбор */
addEventListener('keydown',e=>{if(!setup()||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
if(e.code=='Escape'){E.sel=E.ins=null;panel();draw();return}
const s=E.sel,o=obj(s);if(!o)return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code];
if(d){e.preventDefault();const m=(e.shiftKey?5:1)/S.v.k;place(s,{x:o.x+d[0]*m,y:o.y+d[1]*m});changed()}
else if(e.code=='Delete'||e.code=='Backspace'){e.preventDefault();bar.querySelector('[data-a=del]').click()}});

/* ---------- рисование: линии дистанции, сомнительные КП, выбранный объект, лупа ---------- */
const base=draw;
draw=function(){base();if(!S.img||!setup())return;const{k,x,y}=S.v,P=o=>[o.x*k+x,o.y*k+y];g.setTransform(D,0,0,D,0,0);
const rp=S.T?S.R/S.T.s*k:S.nnR&&S.nnImg===S.img?Math.max(7,Math.min(16,S.nnR*k)):14;
if(E.lines){const seq=[S.start,...S.c,S.fin].filter(Boolean);g.strokeStyle='rgba(30,90,255,.75)';g.lineWidth=1.5;
for(let i=1;i<seq.length;i++){const a=P(seq[i-1]),b=P(seq[i]),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<=2*rp+4)continue;
g.beginPath();g.moveTo(a[0]+dx/L*rp,a[1]+dy/L*rp);g.lineTo(b[0]-dx/L*rp,b[1]-dy/L*rp);g.stroke()}}
g.setLineDash([5,4]);g.strokeStyle='#ff8c00';g.lineWidth=3;
S.c.forEach(c=>{if(!c.q)return;const a=P(c);g.beginPath();g.arc(a[0],a[1],rp+6,0,7);g.stroke()});g.setLineDash([]);
const o=obj(E.sel);if(o){const a=P(o),r=Math.max(rp,14)+5;g.strokeStyle='#061226';g.lineWidth=6;g.beginPath();g.arc(a[0],a[1],r,0,7);g.stroke();g.strokeStyle='#ffd23f';g.lineWidth=3;g.stroke()}
if(E.drag&&E.drag.moved&&o){const a=P(o),R=56,cx=a[0]<cv.width/D/2?cv.width/D-R-10:R+10,cy=R+10,z=Math.max(2.5*k,1.2);
g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.fillStyle='#fff';g.fill();g.clip();g.drawImage(S.img,cx-o.x*z,cy-o.y*z,S.img.width*z,S.img.height*z);
g.strokeStyle='#1e5aff';g.lineWidth=1.5;g.beginPath();g.moveTo(cx-14,cy);g.lineTo(cx+14,cy);g.moveTo(cx,cy-14);g.lineTo(cx,cy+14);g.stroke();g.restore();
g.strokeStyle='#061226';g.lineWidth=3;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke()}};

/* выбор сбрасывается, если дистанцию заменили (новое фото, отмена, открытие, очистка) */
const u=upd;upd=function(){u();if(E.sel&&!obj(E.sel))E.sel=null;panel()};
const v=view;view=function(n){if(n=='review'){E.sel=E.ins=null;E.drag=null}v(n);panel()};
const un=undo;undo=function(){E.sel=E.ins=null;un();panel();draw()};$('bun').onclick=()=>undo();
const clr=$('bclr').onclick;$('bclr').onclick=()=>{E.sel=E.ins=null;clr()};

/* галочка «линии» под кнопками */
$('cn').parentNode.insertAdjacentHTML('beforeend','<label class="ceo"><input type="checkbox" id="celn" checked> линии между КП</label>');
$('celn').onchange=e=>{E.lines=e.target.checked;draw()};
window.nnEdit={state:E,select,panel};
})();
