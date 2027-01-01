/* Автоматический поиск КП, старта и финиша на фото карты (кнопка «Найти КП автоматически»).
   Всё считается в браузере, фото никуда не отправляется. Ручная расстановка остаётся как была.
   Идея: дистанция напечатана одним пурпурным цветом.
   1) маска «пурпурных» пикселей;
   2) по самым чётким кольцам определяется радиус круга КП на этом фото;
   3) по всему кадру ищутся кольца этого радиуса (внутри и снаружи должно быть пусто);
   4) двойное кольцо = финиш, треугольник = старт;
   5) порядок КП = самый правдоподобный путь по линиям от старта к финишу. */
function nnCore(){
'use strict';
const ANA=2600,VOTE_MIN=36;

/* среднее по окну (2*rad+1), по границам окно усекается */
function boxMean(src,W,H,rad){
const tmp=new Float32Array(W*H),out=new Int16Array(W*H),pre=new Float64Array(Math.max(W,H)+1);
for(let y=0;y<H;y++){const o=y*W;pre[0]=0;for(let x=0;x<W;x++)pre[x+1]=pre[x]+src[o+x];
for(let x=0;x<W;x++){const a=x-rad<0?0:x-rad,b=x+rad+1>W?W:x+rad+1;tmp[o+x]=(pre[b]-pre[a])/(b-a)}}
for(let x=0;x<W;x++){pre[0]=0;for(let y=0;y<H;y++)pre[y+1]=pre[y]+tmp[y*W+x];
for(let y=0;y<H;y++){const a=y-rad<0?0:y-rad,b=y+rad+1>H?H:y+rad+1;out[y*W+x]=Math.round((pre[b]-pre[a])/(b-a))}}
return out}

function erode(m,W,H){const t=new Uint8Array(m.length),o=new Uint8Array(m.length);
for(let y=0;y<H;y++){const r=y*W;for(let x=0;x<W;x++){const i=r+x;t[i]=m[i]&&(x>0?m[i-1]:0)&&(x<W-1?m[i+1]:0)?1:0}}
for(let y=0;y<H;y++){const r=y*W;for(let x=0;x<W;x++){const i=r+x;o[i]=t[i]&&(y>0?t[i-W]:0)&&(y<H-1?t[i+W]:0)?1:0}}
return o}

function prep(img,zoom,gate){
const WB=true;
const W0=img.naturalWidth||img.width,H0=img.naturalHeight||img.height,k=Math.min(1,ANA/Math.max(W0,H0))*(zoom||1),
W=Math.max(1,Math.round(W0*k)),H=Math.max(1,Math.round(H0*k)),c=typeof document!='undefined'?document.createElement('canvas'):new OffscreenCanvas(W,H);
c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);
const d=g.getImageData(0,0,W,H).data,n=W*H,R=new Uint8Array(n),G=new Uint8Array(n),B=new Uint8Array(n);
for(let i=0,j=0;i<n;i++,j+=4){R[i]=d[j];G[i]=d[j+1];B[i]=d[j+2]}
/* тёплый или холодный свет сдвигает цвета: выравниваем по самым светлым местам (бумага) */
if(WB){const top=C=>{const h=new Uint32Array(256);for(let i=0;i<n;i+=7)h[C[i]]++;let need=n/7*0.05,v=255;while(v>0&&(need-=h[v])>0)v--;return Math.max(v,60)};
const t=[top(R),top(G),top(B)],m=(t[0]+t[1]+t[2])/3;[R,G,B].forEach((C,c)=>{const f=m/t[c];if(Math.abs(f-1)<0.04)return;for(let i=0;i<n;i++){const v=C[i]*f;C[i]=v>255?255:v}})}
/* признак «линия дистанции»: относительно окружения красный и синий падают меньше, чем зелёный (у чёрных линий падают все каналы поровну, у коричневых горизонталей синий падает сильнее зелёного) */
const rad=Math.max(6,Math.round(0.006*Math.max(W,H))),bR=boxMean(R,W,H,rad),bG=boxMean(G,W,H,rad),bB=boxMean(B,W,H,rad),loc=new Int16Array(n),hist=new Uint32Array(256);
for(let i=0;i<n;i++){const mx=R[i]>B[i]?R[i]:B[i];let v=0;
if(mx>=60){const dR=R[i]-bR[i],dB=B[i]-bB[i],dG=G[i]-bG[i];v=(dR<dB?dR:dB)-dG}
loc[i]=v;if(v>0)hist[v>255?255:v]++}
let need=Math.max(30,Math.round(n*0.0008)),acc=0,ink=0;for(let v=255;v>0;v--){acc+=hist[v];if(acc>=need){ink=v;break}}
const th=Math.max(10,Math.min(20,ink*0.22)),tl=th*0.55,hi=new Uint8Array(n),lo=new Uint8Array(n);let nh=0;
for(let i=0;i<n;i++){const v=loc[i];if(v>=tl){lo[i]=1;if(v>=th){hi[i]=1;nh++}}}
/* толстые пятна (логотип, крупные буквы) - не дистанция: линии дистанции тонкие. Находим «ядра» толще ~7 пикселей и вырезаем их вместе с краем */
let e=hi;for(let i=0;i<3;i++)e=erode(e,W,H);
let thick=0;for(let i=0;i<n;i++)if(e[i])thick++;
if(thick){let t=e;for(let i=0;i<4;i++)t=dil(t,W,H);for(let i=0;i<n;i++)if(t[i]){if(hi[i]){hi[i]=0;nh--}lo[i]=0}}
const dk=new Uint8Array(n);for(let i=0;i<n;i++)if(bG[i]-G[i]>=22)dk[i]=1;
/* фильтр по оттенку: у краски дистанции синий выше зелёного, у коричневых горизонталей и чёрных троп нет.
   Если пурпурной краски на фото почти не видно (другой цвет печати или сильный перекос света), фильтр не применяем */
const hueOk=(i,k)=>{const rg=R[i]-G[i],bg=B[i]-G[i];return rg>8&&bg>2&&bg>k*rg};
let np=0;for(let i=0;i<n;i++)if(hi[i]&&hueOk(i,0.1))np++;
if(gate&&np>=Math.max(400,n*0.0006)){nh=0;for(let i=0;i<n;i++){if(hi[i]){if(hueOk(i,0.1))nh++;else hi[i]=0}if(lo[i]&&!hueOk(i,0.05))lo[i]=0;if(dk[i]&&!hueOk(i,0))dk[i]=0}}
const tables=findTables(dil(lo,W,H),W,H);
for(const t of tables)for(let y=t.y0;y<=t.y1;y++){const a=y*W+t.x0,b=y*W+t.x1+1;hi.fill(0,a,b);lo.fill(0,a,b);dk.fill(0,a,b)}
return{tables:tables,dk:dk,W:W,H:H,R:R,G:G,B:B,sx:W0/W,sy:H0/H,hi:hi,lo:lo,nh:nh,ink:ink,th:th,thick:thick}}

/* таблица легенд: много длинных горизонтальных и вертикальных отрезков краски, пересекающихся рядом друг с другом.
   У дистанции таких скоплений нет: линии идут под разными углами, а круги короткие. Возвращает прямоугольники таблиц. */
function findTables(m,W,H){
const L=Math.round(0.022*Math.max(W,H)),cell=Math.max(8,Math.round(L/3));
/* пиксели, лежащие на почти прямом отрезке длиной не меньше L вдоль строки (ver=false) или столбца (ver=true); наклон фото до ~3° допускается */
const runs=ver=>{const out=new Uint8Array(W*H),A=ver?H:W,B=ver?W:H,at=(a,b)=>ver?a*W+b:b*W+a;
for(let b=2;b<B-2;b++){let s=0,gap=0;for(let a=0;a<=A;a++){let on=false;if(a<A)for(let d=-2;d<=2;d++)if(m[at(a,b+d)]){on=true;break}
if(on){gap=0;continue}if(a<A&&++gap<=4)continue;const e=a-gap;if(e-s>=L)for(let k=s;k<e;k++)if(m[at(k,b)])out[at(k,b)]=1;s=a+1;gap=0}}
return out};
const h=runs(false),v=runs(true),gw=Math.ceil(W/cell),gh=Math.ceil(H/cell),hit=new Uint8Array(gw*gh);
for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x;if(h[i]&&(v[i]||v[i-2]||v[i+2]))hit[(y/cell|0)*gw+(x/cell|0)]=1}
const seen=new Uint8Array(gw*gh),out=[],J=4;
for(let i=0;i<hit.length;i++){if(!hit[i]||seen[i])continue;seen[i]=1;const q=[i];let x0=gw,y0=gh,x1=0,y1=0;
while(q.length){const c=q.pop(),cx=c%gw,cy=c/gw|0;x0=Math.min(x0,cx);x1=Math.max(x1,cx);y0=Math.min(y0,cy);y1=Math.max(y1,cy);
for(let dy=-J;dy<=J;dy++)for(let dx=-J;dx<=J;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=gw||y>=gh)continue;const j=y*gw+x;if(hit[j]&&!seen[j]){seen[j]=1;q.push(j)}}}
let cnt=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)cnt+=hit[y*gw+x];
if(cnt>=80&&(x1-x0)*cell>=2*L&&(y1-y0)*cell>=L){const p=cell;out.push({x0:Math.max(0,x0*cell-p),y0:Math.max(0,y0*cell-p),x1:Math.min(W-1,(x1+1)*cell+p),y1:Math.min(H-1,(y1+1)*cell+p),n:cnt})}}
/* блоки одной таблицы, стоящие рядом, объединяем в один прямоугольник */
for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){const a=out[i],b=out[j];
if(Math.max(a.x0,b.x0)-Math.min(a.x1,b.x1)<6*L&&Math.max(a.y0,b.y0)-Math.min(a.y1,b.y1)<L){out[i]={x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1),n:a.n+b.n};out.splice(j,1);i=-1;break}}
return out}

function dil(m,W,H){const o=new Uint8Array(m.length);
for(let y=0;y<H;y++){const r=y*W;for(let x=0;x<W;x++)if(m[r+x]){
for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx>=0&&xx<W)o[yy*W+xx]=1}}}}
return o}

const TRIG=new Map();
function trig(n){let t=TRIG.get(n);if(!t){t={c:new Float32Array(n),s:new Float32Array(n)};for(let k=0;k<n;k++){const a=6.283185307*k/n;t.c[k]=Math.cos(a);t.s[k]=Math.sin(a)}TRIG.set(n,t)}return t}
function cover(m,W,H,cx,cy,r,n){let c=0;const t=trig(n),tc=t.c,ts=t.s;
for(let k=0;k<n;k++){const x=Math.round(cx+r*tc[k]),y=Math.round(cy+r*ts[k]);if(x>=0&&y>=0&&x<W&&y<H&&m[y*W+x])c++}
return c/n}

/* центры кругов: каждый пиксель линии голосует вдоль направления поперёк линии (оно у кольца идёт через центр) на расстояния rmin..rmax */
function houghCenters(hi,W,H,rmin,rmax,vmin,cap){
const n=W*H,b1=new Uint8Array(n),b2=new Uint8Array(n);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx>=0&&xx<W)s+=hi[yy*W+xx]}}b1[y*W+x]=s}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx>=0&&xx<W)s+=b1[yy*W+xx]}}b2[y*W+x]=s}
const G=2,gw=(W>>1)+2,gh=(H>>1)+2,A=new Uint16Array(gw*gh);
for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!hi[i])continue;
const gx=(b2[i+1]-b2[i-1])*2+(b2[i-W+1]-b2[i-W-1])+(b2[i+W+1]-b2[i+W-1]),gy=(b2[i+W]-b2[i-W])*2+(b2[i+W-1]-b2[i-W-1])+(b2[i+W+1]-b2[i-W+1]),mg=Math.hypot(gx,gy);
if(mg<10)continue;const ux=gx/mg,uy=gy/mg;
for(let r=rmin;r<=rmax;r++){for(let sg=-1;sg<=1;sg+=2){const cx=Math.round(x+sg*r*ux),cy=Math.round(y+sg*r*uy);if(cx>=0&&cy>=0&&cx<W&&cy<H)A[(cy>>1)*gw+(cx>>1)]++}}}
const out=[];
for(let y=2;y<gh-2;y++)for(let x=2;x<gw-2;x++){const v=A[y*gw+x];if(v<4)continue;
let s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s+=A[(y+dy)*gw+x+dx];
if(s<(vmin||VOTE_MIN))continue;
let best=true;for(let dy=-2;dy<=2&&best;dy++)for(let dx=-2;dx<=2;dx++){if(!dx&&!dy)continue;const w=A[(y+dy)*gw+x+dx];if(w>v||(w===v&&(dy<0||(dy===0&&dx<0)))){best=false;break}}
if(best)out.push({x:x*2+1,y:y*2+1,v:s})}
out.sort((a,b)=>b.v-a.v);return out.slice(0,cap||1400)}

/* «пурпурность» фигуры: насколько синий выше зелёного на пикселях краски вдоль контура (у красного и коричневого около нуля или меньше) */
function hue(P,pts){const v=[];for(const[x,y]of pts){let best=null,bv=1e9;
for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=P.W||yy>=P.H)continue;const i=yy*P.W+xx;if(!P.lo[i])continue;const g=P.G[i];if(g<bv){bv=g;best=i}}
if(best!==null)v.push((P.B[best]-P.G[best])/(P.R[best]+40))}
if(!v.length)return 0;v.sort((a,b)=>a-b);return v[v.length>>1]}
function circlePts(x,y,r){const a=[];for(let k=0;k<40;k++){const t=6.283185307*k/40;a.push([Math.round(x+r*Math.cos(t)),Math.round(y+r*Math.sin(t))])}return a}
function triPts(t){const v=[0,1,2].map(k=>{const a=t.a+k*2.0943951;return[t.x+t.r*Math.cos(a),t.y+t.r*Math.sin(a)]}),out=[];
for(let k=0;k<3;k++)for(let j=0;j<14;j++){const f=(j+0.5)/14,p=v[k],n=v[(k+1)%3];out.push([Math.round(p[0]+(n[0]-p[0])*f),Math.round(p[1]+(n[1]-p[1])*f)])}return out}

/* таблицы смещений на окружности радиуса r */
const RING=new Map();
function ring(r,n){const key=r*1000+n;let o=RING.get(key);if(!o){o=[];for(let d=-1;d<=1;d++){const a=new Int16Array(n*2);for(let k=0;k<n;k++){const t=6.283185307*k/n;a[2*k]=Math.round((r+d)*Math.cos(t));a[2*k+1]=Math.round((r+d)*Math.sin(t))}o.push(a)}RING.set(key,o)}return o}

/* доля направлений, в которых на радиусе r (±1) есть краска */
function cov(m,W,H,x,y,r,n){const o=ring(r,n);let c=0;
for(let k=0;k<n;k++)for(let d=0;d<3;d++){const xx=x+o[d][2*k],yy=y+o[d][2*k+1];if(xx>=0&&yy>=0&&xx<W&&yy<H&&m[yy*W+xx]){c++;break}}
return c/n}
/* то же строго на радиусе r */
function thin(m,W,H,x,y,r,n){const a=ring(r,n)[1];let c=0;
for(let k=0;k<n;k++){const xx=x+a[2*k],yy=y+a[2*k+1];if(xx>=0&&yy>=0&&xx<W&&yy<H&&m[yy*W+xx])c++}
return c/n}

/* оценка «здесь круг КП»: кольцо нарисовано, а внутри и снаружи пусто */
function circleScore(P,x,y,r){
const c=cov(P.ld||P.lo,P.W,P.H,x,y,r,64);if(c<0.5)return 0;
const inn=thin(P.hi,P.W,P.H,x,y,Math.round(r*0.6),32),out=thin(P.hi,P.W,P.H,x,y,Math.round(r*1.4),48);
return c-0.7*inn-0.7*Math.max(0,out-0.15)}

/* радиус круга КП: среди центров-кандидатов ищем радиус, на котором набирается больше всего чётких колец */
function findRadius(P){
const W=P.W,H=P.H,M=Math.max(W,H),rmin=Math.max(7,Math.round(0.006*M)),rmax=Math.round(0.03*M),
cand=houghCenters(P.hi,W,H,rmin,rmax,24,1600),by=[];
for(let r=rmin;r<=rmax;r++)by[r]=[];
for(const c of cand)for(let r=rmin;r<=rmax;r++){let best=0,bx=0,byy=0;
if(cov(P.lo,W,H,c.x,c.y,r,24)<0.45)continue;
for(let dy=-2;dy<=2;dy+=2)for(let dx=-2;dx<=2;dx+=2){const s=circleScore(P,c.x+dx,c.y+dy,r);if(s>best){best=s;bx=c.x+dx;byy=c.y+dy}}
if(best>0.6)by[r].push({x:bx,y:byy,s:best})}
let R=0,top=0;const val=[];
for(let r=rmin;r<=rmax;r++){by[r].sort((a,b)=>b.s-a.s);const keep=[];for(const c of by[r])if(!keep.some(k=>Math.hypot(k.x-c.x,k.y-c.y)<1.6*r))keep.push(c);
let v=0;for(const c of keep.slice(0,60))v+=c.s-0.6;val[r]=v*Math.sqrt(r)}
for(let r=rmin;r<=rmax;r++){const v=(val[r-1]||0)*0.5+val[r]+(val[r+1]||0)*0.5;if(v>top){top=v;R=r}}
return R}

/* все круги радиуса около R по всему кадру */
function findCircles(P,R){
const W=P.W,H=P.H,lo=P.ld,out=[],radii=[...new Set([Math.round(R*0.9),R,Math.round(R*1.1)])],q=radii.map(r=>ring(r,16)),m=Math.round(R*0.6);
for(let y=m;y<H-m;y+=2)for(let x=m;x<W-m;x+=2){
for(let i=0;i<radii.length;i++){const o=q[i];let c=0,k=0;
for(;k<16;k++){for(let d=0;d<3;d++){const xx=x+o[d][2*k],yy=y+o[d][2*k+1];if(xx>=0&&yy>=0&&xx<W&&yy<H&&lo[yy*W+xx]){c++;break}}if(k-c>7)break}
if(c<9)continue;
const s=circleScore(P,x,y,radii[i]);if(s>0.45)out.push({x:x,y:y,r:radii[i],s:s})}}
/* уточняем центр на шаг в 1 пиксель */
out.sort((a,b)=>b.s-a.s);const keep=[];
for(const c of out){if(keep.some(k=>Math.hypot(k.x-c.x,k.y-c.y)<1.6*R))continue;
/* среди почти равных соседних положений берём то, где кольцо тоньше всего совпадает с краской */
let best=c,bv=-1;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)for(let dr=-2;dr<=2;dr++){const v=thin(P.lo,W,H,c.x+dx,c.y+dy,c.r+dr,64);if(v>bv){bv=v;best={x:c.x+dx,y:c.y+dy,r:c.r+dr,s:c.s}}}
keep.push(best);if(keep.length>=170)break}
return keep}

/* финиш: два кольца с общим центром и пустой зазор между ними */
function findFinish(P,R,lo,solid){
const W=P.W,H=P.H,o=[];for(let r=Math.round(R*1.02);r<=Math.round(R*1.35);r++)o.push(r);
/* быстрая проверка проверяет радиусы с шагом 3 пикселя (каждое кольцо берёт ±1), чтобы между ними не было «дыр» */
const list=[],qs=[];for(let r=Math.round(R*1.02)+1;r<=Math.round(R*1.35)+1;r+=3)qs.push(ring(r,16));
for(let y=R;y<H-R;y+=2)for(let x=R;x<W-R;x+=2){
if(!qs.some(q=>{let c=0;for(let k=0;k<16;k++){for(let d=0;d<3;d++){const xx=x+q[d][2*k],yy=y+q[d][2*k+1];if(xx>=0&&yy>=0&&xx<W&&yy<H&&lo[yy*W+xx]){c++;break}}if(k+1-c>7)return false}return true}))continue;
for(const r1 of o){const a=cov(lo,W,H,x,y,r1,48);if(a<0.6)continue;
for(let r2=Math.round(r1*0.62);r2<=Math.round(r1*0.82);r2++){const b=cov(lo,W,H,x,y,r2,48);if(b<0.6)continue;
const gap=thin(solid,W,H,x,y,Math.round((r1+r2)/2),48),v=a+b-1.3*gap-0.6*thin(solid,W,H,x,y,Math.round(r2*0.5),24);
if(v>1.0)list.push({x:x,y:y,r:r1,r2:r2,s:v})}}}
list.sort((a,b)=>b.s-a.s);const keep=[];for(const t of list){if(!keep.some(k=>Math.hypot(k.x-t.x,k.y-t.y)<1.5*R))keep.push(t);if(keep.length>=8)break}
return keep}

/* доля направлений из центра, в которых видно ровно две отдельные линии: у финиша их две, у обычного КП одна */
function twoRings(P,x,y,R){const G=P.G,W=P.W,H=P.H;let two=0;
for(let k=0;k<48;k++){const a=6.283185307*k/48,c=Math.cos(a),s=Math.sin(a);let n=0,hi=-1,lo=null;
for(let r=R*0.5;r<R*1.45;r++){const px=x+r*c,py=y+r*s,i=Math.floor(px),j=Math.floor(py);if(i<0||j<0||i>=W-1||j>=H-1)break;const fx=px-i,fy=py-j,o=j*W+i,
z=(G[o]*(1-fx)+G[o+1]*fx)*(1-fy)+(G[o+W]*(1-fx)+G[o+W+1]*fx)*fy;
if(lo===null){if(z>hi)hi=z;if(z<hi-20)lo=z}else{if(z<lo)lo=z;if(z>lo+20){n++;hi=z;lo=null}}}
if(n===2)two++}
return two/48}

/* старт: равносторонний треугольник; возвращаем несколько лучших вариантов */
function findTriangles(P,R,lo,solid){
const W=P.W,H=P.H,list=[],sizes=[1.0,1.1,1.2,1.35,1.5].map(f=>Math.round(R*f)),shapes=[];
const wide=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;wide[i]=lo[i]||lo[i-1]||lo[i+1]||lo[i-W]||lo[i+W]?1:0}
const at=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1&&wide[y*W+x];
for(const T of sizes)for(let a=0;a<120;a+=6){const v=[];for(let k=0;k<3;k++){const t=(a+120*k)*Math.PI/180;v.push([T*Math.cos(t),T*Math.sin(t)])}
const mid=[],per=[],inner=[];for(let k=0;k<3;k++){const p=v[k],n=v[(k+1)%3];mid.push([Math.round((p[0]+n[0])/2),Math.round((p[1]+n[1])/2)]);
for(let j=0;j<16;j++){const f=(j+0.5)/16,x=p[0]+(n[0]-p[0])*f,y=p[1]+(n[1]-p[1])*f;per.push([Math.round(x),Math.round(y)]);if(j%2){inner.push([Math.round(x*0.55),Math.round(y*0.55)])}}}
shapes.push({T:T,a:a*Math.PI/180,mid:mid,per:per,inner:inner,outer:per.map(p=>[Math.round(p[0]*1.55),Math.round(p[1]*1.55)])})}
const hit=(m,x,y)=>x>=0&&y>=0&&x<W&&y<H&&m[y*W+x];
for(let y=R;y<H-R;y+=2)for(let x=R;x<W-R;x+=2)for(const s of shapes){
const m=s.mid;if(!at(x+m[0][0],y+m[0][1])||!at(x+m[1][0],y+m[1][1])||!at(x+m[2][0],y+m[2][1]))continue;
let c=0,i=0;for(;i<s.per.length;i++){if(at(x+s.per[i][0],y+s.per[i][1]))c++;if(i+1-c>15)break}
if(i<s.per.length)continue;
let inn=0,out=0;for(const p of s.inner)if(hit(solid,x+p[0],y+p[1]))inn++;for(const p of s.outer)if(hit(solid,x+p[0],y+p[1]))out++;
const v=c/s.per.length-0.8*inn/s.inner.length-0.6*Math.max(0,out/s.outer.length-0.15);
if(v>0.48)list.push({x:x,y:y,r:s.T,s:v,a:s.a})}
list.sort((a,b)=>b.s-a.s);const keep=[];
for(const t of list){if(!keep.some(k=>Math.hypot(k.x-t.x,k.y-t.y)<1.5*R))keep.push(t);if(keep.length>=16)break}
return keep}

/* линия между двумя узлами: доля точек отрезка (без концов), где есть краска */
function legCover(a,b,m,W,H){
const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)return 0;const ux=dx/L,uy=dy/L,t0=a.off+3,t1=L-b.off-3;
if(t1-t0<6)return 0;
let hit=0,N=0;
for(let t=t0;t<=t1;t+=2){const px=a.x+ux*t,py=a.y+uy*t;N++;
for(let o=-2;o<=2;o++){const x=Math.round(px-uy*o),y=Math.round(py+ux*o);if(x>=0&&y>=0&&x<W&&y<H&&m[y*W+x]){hit++;break}}}
return hit/N}

/* лучший путь по линиям (лучевой поиск): старт -> КП -> финиш */
const PQ={st:0.6,q:0.85,qk:5,lk:3,len:0,jump:0.9,wk:0,sp:0.8};
function bestPath(nodes,C,si,fi,R,Q){
Q=Q||PQ;
const n=nodes.length,STRONG=Q.st,BEAM=700;
const dist=(i,j)=>Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);
const gain=nodes.map(k=>k.t==='c'?(k.s-Q.q)*Q.qk-(k.weak?(Q.wk===undefined?0.6:Q.wk):0):0);
const next=nodes.map((_,i)=>{const a=[],near=[];
for(let j=0;j<n;j++){if(j===i||j===si)continue;if(C[i][j]>=STRONG)a.push({j:j,v:(C[i][j]-STRONG+0.06)*Q.lk*(1+Q.len*(Math.min(2,dist(i,j)/(8*R))-1)),strong:1});else if(j!==fi&&nodes[j].s>=0.7)near.push(j)}
near.sort((p,q)=>dist(i,p)-dist(i,q));
for(const j of near.slice(0,6))a.push({j:j,v:-Q.jump+Math.max(0,C[i][j]-0.4)-dist(i,j)/(40*R),strong:0});
return a});
const starts=si>=0?[si]:nodes.map((_,i)=>i).filter(i=>i!==fi);
let beam=starts.map(i=>({i:i,v:gain[i],path:[i],seen:new Set([i]),strong:0}));
let best=null;const final=s=>s.v+(s.i===fi?6:0);
for(let depth=0;depth<n&&beam.length;depth++){const out=[];
for(const s of beam){if(!best||final(s)>final(best))best=s;if(s.i===fi)continue;
for(const e of next[s.i]){if(s.seen.has(e.j))continue;out.push({p:s,i:e.j,v:s.v+e.v+gain[e.j],strong:s.strong+e.strong})}}
out.sort((a,b)=>b.v-a.v);
const cnt=new Map();beam=[];
for(const o of out){const c=cnt.get(o.i)||0;if(c>=24)continue;cnt.set(o.i,c+1);
const seen=new Set(o.p.seen);seen.add(o.i);beam.push({i:o.i,v:o.v,path:o.p.path.concat(o.i),seen:seen,strong:o.strong});if(beam.length>=BEAM)break}}
for(const s of beam)if(!best||final(s)>final(best))best=s;
return best}

function buildPath(nodes,C,si,fi,R,H0,Q){
Q=Q||PQ;const n=nodes.length;
const bp=n?bestPath(nodes,C,si,fi,R,Q):null;
let path=bp?bp.path.slice():[];
const legsKnown=!!bp&&path.length>1&&bp.strong>=0.6*(path.length-1);
/* на карте без линий порядок неизвестен: берём все уверенные круги */
const inPath=new Set(path);
const spare=nodes.map((k,i)=>i).filter(i=>!inPath.has(i)&&nodes[i].t==='c'&&nodes[i].s>=(legsKnown?(Q.sp||0.86):0.68)&&(!legsKnown||(path.some(j=>C[i][j]>=0.72)&&!(H0>0.05&&nodes[i].h<0.5*H0)))).sort((a,b)=>nodes[b].s-nodes[a].s);
const d=(i,j)=>Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);
for(const k of spare){let at=path.length,cost=1e18;
for(let p=1;p<=path.length;p++){const a=path[p-1],b=path[p];if(nodes[a].t==='f')break;
const c=b===undefined?d(a,k):d(a,k)+d(k,b)-d(a,b);if(c<cost){cost=c;at=p}}
path.splice(at,0,k)}
return{path:path,legsKnown:legsKnown,spare:spare}}

/* повторные КП (1/5, 2/8): у такого круга четыре линии. Если линии складываются в один непрерывный маршрут от старта,
   возвращаем все варианты обхода (петли можно пройти в обе стороны), самый плавный первым. */
function loopTrails(nodes,C,path,si,fi){
if(si<0)return null;
const V=[...new Set(path.concat(fi>=0?[fi]:[]))],adj=new Map(V.map(i=>[i,V.filter(j=>j!==i&&C[i][j]>=0.72)]));
const deg=i=>adj.get(i).length;
if(!V.some(i=>deg(i)===4)||V.some(i=>deg(i)>4||(!deg(i)&&i!==fi)))return null;
const odd=V.filter(i=>deg(i)%2);if(odd.length!==2||odd.indexOf(si)<0)return null;
const E=V.reduce((a,i)=>a+deg(i),0)/2,used=new Set(),out=[],cur=[si];let steps=0;
(function go(i){if(++steps>20000||out.length>=64)return;
if(cur.length===E+1){out.push(cur.slice());return}
for(const j of adj.get(i)){const k=i<j?i+','+j:j+','+i;if(used.has(k))continue;used.add(k);cur.push(j);go(j);cur.pop();used.delete(k)}})(si);
/* начальники дистанции избегают острых углов: чем прямее проходятся круги, тем вероятнее порядок */
const sharp=t=>{let v=0;for(let p=1;p<t.length-1;p++){const a=nodes[t[p-1]],b=nodes[t[p]],c=nodes[t[p+1]],x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,w=c.y-b.y;
v+=Math.max(0,(x*u+y*w)/(Math.hypot(x,y)*Math.hypot(u,w)||1)+0.3)}return v};
return out.length?out.sort((a,b)=>sharp(a)-sharp(b)):null}

/* возвращаем в маршрут круги, выпавшие из-за отсутствия линии: вплотную стоящие КП, круг перед пунктиром к финишу, обрыв в конце.
   Берём только круг цвета дистанции: очень чёткий рядом с соседом по маршруту, либо соединённый с маршрутом линией и стоящий вплотную
   к другому КП или в самом конце. */
function rescue(nodes,C,path,R){
const out=path.slice(),d=(i,j)=>Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);
for(;;){let best=null;
for(let k=0;k<nodes.length;k++){const q=nodes[k];if(q.t!=='c'||q.weak||q.s<0.65||out.includes(k))continue;
const near=out.some(j=>d(j,k)<3.2*R),line=out.filter(j=>C[k][j]>=0.72),last=out[out.length-1];
if(!((q.s>=0.85&&near)||(line.length&&(near||(nodes[last].t!=='f'&&line.includes(last))))))continue;
for(let p=1;p<=out.length;p++){const a=out[p-1],b=out[p];if(nodes[a].t==='f')break;
let cost=b===undefined?d(a,k):d(a,k)+d(k,b)-d(a,b);
if(C[a][k]>=0.72)cost-=2*R;if(b!==undefined&&C[k][b]>=0.72)cost-=2*R;
if(cost<6*R&&(!best||cost<best.cost))best={k:k,p:p,cost:cost}}}
if(!best)return out;out.splice(best.p,0,best.k)}}

/* распутывание: между соприкасающимися кругами линии не видно, и кусок маршрута мог пройтись задом наперёд.
   Разворачиваем кусок, только если напечатанных линий в маршруте становится больше, а сам он короче. */
function untangle(nodes,C,path){
let p=path.slice();const hasF=nodes[p[p.length-1]]&&nodes[p[p.length-1]].t==='f';
const score=q=>{let l=0,len=0;for(let i=1;i<q.length;i++){const a=nodes[q[i-1]],b=nodes[q[i]];if(C[q[i-1]][q[i]]>=0.72)l++;len+=Math.hypot(a.x-b.x,a.y-b.y)}return{l:l,len:len}};
for(let again=0;again<20;again++){const now=score(p),end=p.length-(hasF?1:0);let best=null;
/* вырезаем кусок i..j и ставим его (прямо или задом наперёд) на любое место; разворот на месте - частный случай */
for(let i=1;i<end;i++)for(let j=i;j<end;j++){const seg=p.slice(i,j+1),rest=p.slice(0,i).concat(p.slice(j+1)),last=rest.length-(hasF?1:0);
for(let at=1;at<=last;at++)for(const part of[seg,seg.slice().reverse()]){const q=rest.slice(0,at).concat(part,rest.slice(at)),n=score(q),gain=n.l-now.l,save=now.len-n.len;
if(gain>0&&save>0&&(!best||gain>best.gain||(gain===best.gain&&save>best.save)))best={q:q,gain:gain,save:save}}}
if(!best)break;p=best.q}
return p}

function detect(img,gate){
const T0=performance.now(),ms={},mark=k=>{ms[k]=Math.round(performance.now()-T0);if(findCP.progress)findCP.progress(k)};
let P=prep(img,1,gate),W=P.W,H=P.H;
if(P.ink<10||P.nh<40||P.nh>0.2*W*H)return{cps:[],start:null,fin:null,info:{why:'no-ink',ink:P.ink,nh:P.nh}};
mark('prep');
let R=findRadius(P);mark('radius');
/* мелкие круги (карта снята издалека): увеличиваем и ищем радиус заново */
if(R&&R<17){P=prep(img,1.3,gate);W=P.W;H=P.H;R=findRadius(P)}
P.ld=dil(P.lo,W,H);
if(!R)return{cps:[],start:null,fin:null,info:{why:'no-rings'}};
const circles=findCircles(P,R);mark('circles');
/* типичный цвет краски - по самым чётким кругам */
const hs=circles.slice(0,15).map(c=>hue(P,circlePts(c.x,c.y,c.r))).sort((a,b)=>a-b),H0=hs[hs.length>>1]||0;
for(const c of circles){c.h=hue(P,circlePts(c.x,c.y,c.r));}
const fins=findFinish(P,R,P.lo,P.hi).concat(findFinish(P,R,P.dk,P.dk)).map(t=>(t.q=t.s+2*Math.max(0,Math.min(0.2,hue(P,circlePts(t.x,t.y,t.r))))+1.5*twoRings(P,t.x,t.y,R),t)).sort((a,b)=>b.q-a.q).filter(t=>{const two=twoRings(P,t.x,t.y,R);
/* очень чёткий двойной круг принимаем при любом цвете: на жёлтом фоне и при другой печати оттенок краски «уезжает» */
if(t.s>1.6&&two>0.55)return true;
/* двух раздельных колец почти не видно: лучше без финиша, чем финиш в случайном месте */
if(two<0.3)return false;
if(H0<=0.05)return true;
/* на оранжевом фоне одно из двух колец теряет цвет: требуем цвет дистанции от более яркого, а от второго только не быть чужим */
const a=hue(P,circlePts(t.x,t.y,t.r)),b=hue(P,circlePts(t.x,t.y,t.r2));if(Math.min(a,b)<0.2*H0)return false;
return Math.max(a,b)>=0.5*H0});
let fin=fins[0]||null;mark('finish');
const tris=findTriangles(P,R,P.ld,P.hi).concat(findTriangles(P,R,P.dk,P.dk));mark('start');
let nodes=circles.filter(c=>!(fin&&Math.hypot(c.x-fin.x,c.y-fin.y)<1.6*R)).map(c=>({x:c.x,y:c.y,r:c.r,off:c.r,s:c.s,h:c.h,t:'c'}));
/* ложные «круги» из горизонталей и пересечений линий: круг нечёткий, кольцо неполное и при этом не темнее фона
   (краска дистанции тёмная по всему кольцу). По цвету не отсеиваем: поверх дорог и жёлтого фона оттенок краски «уезжает». */
nodes=nodes.filter(k=>{if(k.s>=0.85)return true;const cv=thin(P.lo,W,H,k.x,k.y,k.r,64);if(cv>=0.68)return true;
return thin(P.dk,W,H,k.x,k.y,k.r,64)>=0.5});
/* старт: из найденных треугольников берём тот, от которого лучше всего отходит линия */
let start=null,sv=0;const sdbg=[];
for(const t of tris){if(fin&&Math.hypot(t.x-fin.x,t.y-fin.y)<2*R)continue;
let leg=0;for(const k of nodes){if(Math.hypot(k.x-t.x,k.y-t.y)<2.5*R)continue;const v=legCover({x:t.x,y:t.y,off:t.r*0.8},k,P.ld,W,H);if(v>leg)leg=v}
const v=3*t.s+0.8*leg+Math.max(0,Math.min(0.2,hue(P,triPts(t))));sdbg.push([Math.round(t.x*P.sx),Math.round(t.y*P.sy),t.s,+leg.toFixed(2),+hue(P,triPts(t)).toFixed(2),+v.toFixed(2)]);if(v>sv){sv=v;start=t}}
if(start){nodes=nodes.filter(k=>Math.hypot(k.x-start.x,k.y-start.y)>=1.6*R);nodes.push({x:start.x,y:start.y,r:start.r,off:start.r*0.8,s:1,t:'s'})}
if(fin)nodes.push({x:fin.x,y:fin.y,r:fin.r,off:fin.r,s:1,t:'f'});
/* линии ищем и по цвету, и по темноте: бледная краска на оранжевом фоне теряет цвет */
const lm=new Uint8Array(W*H);{const t=dil(P.dk,W,H);for(let i=0;i<lm.length;i++)lm[i]=P.ld[i]|t[i]}
/* кружки без единой линии и не того цвета (логотипы) отбрасываем */
nodes=nodes.filter(k=>k.t!=='c'||(k.s>=0.9&&!(H0>0.05&&k.h<0.3*H0))||nodes.some(o=>o!==k&&legCover(k,o,lm,W,H)>=0.72));
/* нечёткий «круг» вплотную к чёткому КП, старту или финишу - это случайное совпадение линий и горизонталей */
/* исключение: разорванный (пунктирный) круг своего цвета, от которого отходит настоящий длинный перегон к чёткому КП */
const legged=k=>k.s>=0.68&&!(H0>0.05&&k.h<0.8*H0)&&nodes.some(o=>o.t==='c'&&o.s>=0.85&&Math.hypot(o.x-k.x,o.y-k.y)>4*R&&legCover(k,o,P.ld,W,H)>=0.72);
nodes=nodes.filter(k=>k.t!=='c'||k.s>=0.75||legged(k)||!nodes.some(o=>o!==k&&(o.t!=='c'||o.s>=0.9)&&Math.hypot(o.x-k.x,o.y-k.y)<2.8*R));
let n=nodes.length,C=nodes.map(()=>new Float32Array(n));
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=legCover(nodes[i],nodes[j],lm,W,H),b=legCover(nodes[i],nodes[j],P.ld,W,H);C[i][j]=C[j][i]=(a+b)/2}
for(const k of nodes)k.weak=k.t==='c'&&H0>0.05&&k.h<0.5*H0;
/* «линия» через третий круг - это две линии */
const cut=[];
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(C[i][j]<0.6)continue;const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
for(let k=0;k<n;k++){if(k===i||k===j)continue;const q=nodes[k],s=((q.x-a.x)*dx+(q.y-a.y)*dy)/L,p=Math.abs((q.x-a.x)*dy-(q.y-a.y)*dx)/L;
if(s>a.off&&s<L-b.off&&p<0.8*R&&q.s>=0.62&&C[i][k]>=0.7&&C[k][j]>=0.7){cut.push([i,j]);break}}}
for(const[i,j]of cut)C[i][j]=C[j][i]=0;
/* совсем нечёткий круг, к которому подходит не больше одной линии, тоже не КП */
const keep=nodes.map((k,i)=>i).filter(i=>nodes[i].t!=='c'||nodes[i].s>=0.65||C[i].filter(v=>v>=0.72).length>1);
C=keep.map(i=>Float32Array.from(keep,j=>C[i][j]));nodes=keep.map(i=>nodes[i]);n=nodes.length;
mark('legs');
const si=nodes.findIndex(k=>k.t==='s'),fi=nodes.findIndex(k=>k.t==='f');
const built=buildPath(nodes,C,si,fi,R,H0),{legsKnown,spare}=built,trails=loopTrails(nodes,C,built.path,si,fi),add=p=>legsKnown?untangle(nodes,C,rescue(nodes,C,p,R)):p,path=add(trails?trails[0]:built.path);
mark('order');
const f=p=>({x:p.x*P.sx,y:p.y*P.sy}),ordered=path.map(i=>nodes[i]),
cps=[];
ordered.forEach((k,p)=>{if(k.t!=='c')return;const o=f(k),i=path[p];
/* сомнительный: бледный круг или нет линии к соседу по порядку */
const bad=j=>j!==undefined&&C[i][j]<0.6&&Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y)>4*R;
if(k.s<0.8||(legsKnown&&(bad(path[p-1])||bad(path[p+1]))))o.q=1;cps.push(o)});
/* насколько расстановка подтверждается линиями: соседние по порядку соединены (+1) или нет (-1) */
let fit=0;for(let p=1;p<path.length;p++){const v=C[path[p-1]][path[p]];fit+=v>=0.72?1:v<0.5?-1:0}
const alts=trails?trails.map(t=>add(t).filter(i=>nodes[i].t==='c').map(i=>f(nodes[i]))):null;
return{alts:alts,fit:fit/Math.max(1,path.length-1),cps:cps,start:si>=0?f(nodes[si]):null,fin:fi>=0?f(nodes[fi]):null,
dbg:self.NN_DBG?{tables:P.tables,g:{nodes:nodes,C:C.map(a=>Array.from(a,v=>+v.toFixed(3))),si:si,fi:fi,R:R,H0:H0,sx:P.sx,sy:P.sy},sdbg:sdbg,H0:H0,fins:fins.map(t=>[t.x*P.sx,t.y*P.sy,+t.s.toFixed(2),+hue(P,circlePts(t.x,t.y,t.r)).toFixed(2)]),tris:tris.map(t=>[t.x*P.sx,t.y*P.sy,+t.s.toFixed(2),+hue(P,triPts(t)).toFixed(2)]),R:R*P.sx,all:circles.map(c=>[c.x*P.sx,c.y*P.sy,c.r*P.sx,+c.s.toFixed(2)]),path:ordered.map(k=>[k.x*P.sx,k.y*P.sy,k.t])}:null,
info:{ms:ms,R0:R*P.sx,orderKnown:legsKnown,amb:!legsKnown||spare.length>0,missing:0,extra:spare.length,note:legsKnown?'':'no-order'}}}

/* два варианта поиска: с фильтром оттенка (помогает на картах с красно-коричневыми горизонталями) и без него (помогает при бледной печати);
   берём тот, где больше КП соединены настоящими линиями */
function pick(a,b){
const q=r=>r.cps.length>2?(r.fit||0)+(r.start?0.1:0)+(r.fin?0.1:0):-1e9;
return q(a)>q(b)?a:b}
function findCP(img){
const tell=findCP.progress,a=detect(img,true);findCP.progress=null;const b=detect(img,false);findCP.progress=tell;
return pick(a,b)}

return{findCP:findCP,detect:detect,pick:pick,prep:prep,dil:dil,circleScore:circleScore,thin:thin};
}

(function(){
'use strict';
const core=nnCore(),{findCP,prep,dil,circleScore,thin}=core;

/* точка рядом с напечатанным кругом: вернуть его центр (радиус известен после автопоиска на этом фото) */
let cache=null;
function snap(px,py){if(!S.nnR||S.nnImg!==S.img)return null;
if(!cache||cache.img!==S.img){const P=prep(S.img);P.ld=dil(P.lo,P.W,P.H);cache={img:S.img,P:P}}
const P=cache.P,R=Math.round(S.nnR/P.sx),x=Math.round(px/P.sx),y=Math.round(py/P.sy),m=Math.round(R*0.6);let best=null,bv=0.65;
for(let dy=-m;dy<=m;dy++)for(let dx=-m;dx<=m;dx++)for(const r of[R-2,R,R+2]){const s=circleScore(P,x+dx,y+dy,r);if(s<0.65)continue;
const v=s+thin(P.lo,P.W,P.H,x+dx,y+dy,r,64)-0.3*Math.hypot(dx,dy)/R;if(v>bv){bv=v;best={x:(x+dx)*P.sx,y:(y+dy)*P.sy}}}
return best}
window.nnSnap=snap;
window.nnFindCP=findCP;window.nnAuto={prep:prep,dil:dil};

/* поиск в фоновом потоке, чтобы страница не замирала; если браузер так не умеет, считаем в обычном */
function search(img,progress){
const here=()=>new Promise((ok,bad)=>setTimeout(()=>{try{ok(findCP(img))}catch(e){bad(e)}},40));
if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return here();
const one=gate=>createImageBitmap(img).then(bmp=>new Promise((ok,bad)=>{
const src=nnCore.toString()+';const core=nnCore();core.findCP.progress=k=>postMessage({p:k});onmessage=e=>{try{if(!e.data.gate)core.findCP.progress=null;postMessage({r:core.detect(e.data.bmp,e.data.gate)})}catch(x){postMessage({err:String(x)})}}';
const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'})),w=new Worker(url),end=()=>{w.terminate();URL.revokeObjectURL(url)};
w.onmessage=e=>{const d=e.data;if(d.p){progress(d.p);return}end();d.r?ok(d.r):bad(new Error(d.err))};
w.onerror=e=>{e.preventDefault();end();bad(new Error(e.message))};
w.postMessage({bmp:bmp,gate:gate},[bmp])}));
return Promise.all([one(true),one(false)]).then(r=>core.pick(r[0],r[1])).catch(e=>{console.warn('фоновый поиск не запустился',e);return here()})}

/* ---------- кнопка ---------- */
const b=document.getElementById('bauto');
const STEPS={prep:['Определяю размер кругов',10],radius:['Ищу круги КП',25],circles:['Ищу финиш',45],finish:['Ищу старт',60],start:['Прослеживаю линии',85],legs:['Расставляю номера',92],order:['Перепроверяю',95]};
function run(after){
if(!S.img){st('Сначала загрузите фото карты.');return}
if((S.c.length||S.start||S.fin)&&!confirm('На карте уже расставлены КП. Заменить их найденными автоматически?\n\nВернуть прежнюю расстановку можно кнопкой ↶ или Ctrl+Z.'))return;
const img=S.img,box=document.createElement('div'),label=b.textContent;box.id='cep';box.innerHTML='<div></div><progress max="100" value="3"></progress>';$('wrap').appendChild(box);
const show=(t,v)=>{box.firstChild.textContent=t+'…';box.lastChild.value=v;st(t+'…')};
b.disabled=true;b.textContent='Идёт поиск…';show('Разбираю фото',3);
const done=()=>{box.remove();b.disabled=false;b.textContent=label};
search(img,k=>{const x=STEPS[k];if(x)show(x[0],x[1])}).then(r=>{done();
if(S.img!==img)return;/* пока искали, загрузили другое фото */
apply(r);if(after)after(r)}).catch(e=>{done();console.error(e);st('Не удалось проанализировать фото. Расставьте КП вручную.')})}
if(b)b.onclick=()=>run();

/* петли: из всех порядков берём тот, при котором по треку взято больше КП (потом - с меньшим отклонением).
   Если расстановку правили вручную, порядок не трогаем. */
const key=c=>c.map(p=>Math.round(p.x)+':'+Math.round(p.y)).join(' ');
if(typeof doFit=='function'){const base=doFit;doFit=function(pass){base(pass);
const alts=S.nnAlts;if(!alts||alts.length<2||S.nnImg!==S.img||!alts.some(a=>key(a)===key(S.c)))return;
const T0=S.T,R0=S.R;let best=null;S.R=Math.max(R0,30);
try{for(const a of alts){S.c=a.map(p=>({x:p.x,y:p.y}));S.T=T0;const T=refine(T0,cu(),false);S.T=T;analyze();
const n=S.tr.reduce((s,t)=>s+t.got.filter(x=>x!=null).length,0);if(!best||n>best.n||(n===best.n&&T.err<best.T.err))best={n:n,T:T,c:S.c}}}
finally{S.R=R0}
S.c=best.c;S.T=best.T;analyze()}}

/* «Карта + трек = разбор»: если КП ещё не отмечены, после добавления трека ищем их сами и подгоняем.
   Порядок или старт с финишем под вопросом: не подгоняем, а оставляем расстановку на проверку. */
const ftr=document.getElementById('ftr'),load=ftr&&ftr.onchange;
if(load)ftr.onchange=async e=>{await load(e);
if(!S.img||!S.tr.length||S.c.length||S.start||S.fin||(b&&b.disabled))return;
run(r=>{if(!r.cps.length||S.c.length<3)return;
/* подгоняем сами, только если расстановка надёжна: сомнительных КП меньше 20% и соседние КП в основном соединены линиями */
const doubt=r.cps.filter(c=>c.q).length;
if(r.start&&r.fin&&r.info.orderKnown&&!r.info.amb&&!r.info.missing&&doubt<0.2*r.cps.length&&r.fit>=0.75)fit();
else st(document.getElementById('st').textContent+' Проверьте расстановку и нажмите «Подогнать треки к карте».')})};
function apply(r){
if(!r.cps.length){st(r.info.why==='no-ink'?'На фото не нашёл пурпурной дистанции. Расставьте КП вручную.':'КП не нашёл. Расставьте КП вручную.');return}
S.c=r.cps.map(p=>p.q?{x:p.x,y:p.y,q:1}:{x:p.x,y:p.y});S.nnR=r.info.R0;S.nnImg=S.img;S.start=r.start;S.fin=r.fin;S.pins=[];S.T=null;S.tr.forEach(t=>t.got=null);
S.nnAlts=r.alts;upd();draw();
let m='Найдено КП: '+r.cps.length+(r.start?', старт':', старт НЕ найден')+(r.fin?', финиш':', финиш НЕ найден')+'.';
if(!r.info.orderKnown)m+=' Порядок КП определить не удалось (нет линий между КП): проверьте номера.';
else if(r.info.amb||r.info.missing)m+=' Порядок определён не полностью, проверьте номера.';
if(r.alts&&r.alts.length>1)m+=' Есть КП, пройденные дважды: направление петель уточнится по GPS-треку, без трека проверьте номера.';
const nq=S.c.filter(c=>c.q).length;if(nq)m+=' Оранжевым отмечены сомнительные: '+nq+'.';
m+=' Неверный КП: нажмите на него, затем на правильное место (номер сохранится).';
st(m)}
})();
