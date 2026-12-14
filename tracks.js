/* Треки: чтение GPX/TCX, сглаживание для показа, определение взятых КП, автообрезка разминки и заминки. */

function parse(txt){const x=new DOMParser().parseFromString(txt,'application/xml');let n=[...x.getElementsByTagName('trkpt')],tcx=0;
if(!n.length){n=[...x.getElementsByTagName('Trackpoint')];tcx=1}const o=[];
for(const e of n){let la,lo,ti;if(tcx){la=+q(e,'LatitudeDegrees');lo=+q(e,'LongitudeDegrees');ti=q(e,'Time')}else{la=+e.getAttribute('lat');lo=+e.getAttribute('lon');ti=q(e,'time')}
if(isFinite(la)&&isFinite(lo)&&la!==0)o.push({la,lo,t:ti?Date.parse(ti)/1000:NaN})}return o}

function seqA(t,C){let from=-1,prev=0;t.got=[];t.leg=[];const R2=S.R*S.R,P=t.pts;C.forEach(c=>{let r=null;for(let i=0;i<P.length;i++){const p=P[i];if(p.t<from)continue;const dx=p.x-c[0],dy=p.y-c[1];if(dx*dx+dy*dy<=R2){r=p.t;break}
/* точное взятие при малом радиусе: ищем вход в круг и на отрезке между соседними точками (шаг GPS 3-4 м больше радиуса), время входа интерполируется; через паузы длиннее 6 с отрезки не проверяем */
const q=P[i+1];if(q&&q.t>p.t&&q.t-p.t<=6){const ex=q.x-p.x,ey=q.y-p.y,a=ex*ex+ey*ey;if(a>0){const b=2*(dx*ex+dy*ey),d=b*b-4*a*(dx*dx+dy*dy-R2);if(d>=0){const s=(-b-Math.sqrt(d))/(2*a);if(s>=0&&s<=1){r=p.t+s*(q.t-p.t);break}}}}}
t.got.push(r);if(r!=null){t.leg.push(r-prev);prev=r;from=r}else t.leg.push(null)});t.last=prev}

function trimT(t,C){const raw=t.raw,tot=raw[raw.length-1].t,first=t.got.find(g=>g!=null);if(first==null)return;let lastC=0;t.got.forEach(g=>{if(g!=null)lastC=g});
const rz=Math.max(S.R*1.5,40);let ts=0,te=tot;
if(S.start){const m=toM([S.start.x,-S.start.y],S.T);let b=null;for(const p of raw){if(p.t>first)break;if(Math.hypot(p.x-m[0],p.y-m[1])<=Math.max(S.R,30))b=p.t}if(b!=null)ts=b}
if(S.fin){const m=toM([S.fin.x,-S.fin.y],S.T);let inz=false,bd=1e18;for(const p of raw){if(p.t<lastC)continue;const d=Math.hypot(p.x-m[0],p.y-m[1]);if(d<=rz){inz=true;if(d<bd){bd=d;te=p.t}}else if(inz)break}}
const pts=raw.filter(p=>p.t>=ts&&p.t<=te);if(pts.length<10||te<=ts)return;const t0=pts[0].t,d0=pts[0].d;
t.pts=pts.map(p=>({x:p.x,y:p.y,sx:p.sx,sy:p.sy,t:p.t-t0,d:p.d-d0}));t.cut=[t0,tot-pts[pts.length-1].t];t.time=t.pts[t.pts.length-1].t;t.dist=t.pts[t.pts.length-1].d;seqA(t,C)}

function analyze(){if(!S.T)return;const C=cu().map(c=>toM(c,S.T));
S.tr.forEach(t=>{if(!t.raw){t.raw=t.pts;t.T0=t.time;t.D0=t.dist}t.pts=t.raw;t.time=t.T0;t.dist=t.D0;t.vp=null;t.cut=[0,0];seqA(t,C);if(S.trim&&(S.start||S.fin))trimT(t,C)});
S.max=Math.max(0,...S.tr.map(t=>t.time));$('tm').max=S.max;S.t=Math.min(S.t,S.max);$('tm').value=S.t}

/* сглаживание для показа: повторённые координаты (устаревшие точки GPS) ставим на линию между реальными позициями.
   x,y,t не меняются: время, дистанция, взятие КП и перегоны считаются по исходным данным; sx,sy — только для рисования и видео. */
function smooth(a){const n=a.length;for(const p of a){p.sx=p.x;p.sy=p.y}let i=0;
while(i<n-1){let j=i+1;while(j<n&&a[j].x===a[i].x&&a[j].y===a[i].y)j++;
if(j<n&&j-i>1&&j-i<=5){const dt=a[j].t-a[i].t;if(dt>0)for(let k=i+1;k<j;k++){const f=(a[k].t-a[i].t)/dt;a[k].sx=a[i].x+(a[j].x-a[i].x)*f;a[k].sy=a[i].y+(a[j].y-a[i].y)*f}}i=j}}
