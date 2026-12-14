/* Подгонка трека к карте: геометрия, грубый поиск (simFit), точная подгонка (refine), сопоставление КП (assign). */

function toPx(m,T){if(T.h){const X0=(m[0]-T.m0[0])/T.sm,Y0=(m[1]-T.m0[1])/T.sm,i=T.hi;let r=[0,0],u=0,v=0;for(let k=0;k<(T.rb?4:1);k++){const X=X0-r[0],Y=Y0-r[1],w=i[6]*X+i[7]*Y+i[8];u=(i[0]*X+i[1]*Y+i[2])/w;v=(i[3]*X+i[4]*Y+i[5])/w;if(T.rb)r=rbf(T.rb,u,v)}return[u*T.sp+T.p0[0],-(v*T.sp+T.p0[1])]}const a=Math.cos(T.th),b=Math.sin(T.th),dx=(m[0]-T.tx)/T.s,dy=(m[1]-T.ty)/T.s;return[a*dx+b*dy,-(-b*dx+a*dy)]}

function cost(P,C,th,s,tx,ty){const a=Math.cos(th)*s,b=Math.sin(th)*s,cap=3600;let sum=0;
for(let i=0;i<C.length;i++){const mx=a*C[i][0]-b*C[i][1]+tx,my=b*C[i][0]+a*C[i][1]+ty;let m=1e18;
for(let j=0;j<P.length;j+=2){const dx=P[j]-mx,dy=P[j+1]-my,d=dx*dx+dy*dy;if(d<m)m=d}sum+=m<cap?m:cap}return sum}

function fitH(prs,p0,sp,m0,sm){const A=Array.from({length:8},()=>new Array(9).fill(0));
const add=(r,b)=>{for(let i=0;i<8;i++){for(let j=0;j<8;j++)A[i][j]+=r[i]*r[j];A[i][8]+=r[i]*b}};
prs.forEach(([c,p])=>{const u=(c[0]-p0[0])/sp,v=(c[1]-p0[1])/sp,X=(p[0]-m0[0])/sm,Y=(p[1]-m0[1])/sm;add([u,v,1,0,0,0,-u*X,-v*X],X);add([0,0,0,u,v,1,-u*Y,-v*Y],Y)});
A[6][6]+=3;A[7][7]+=3;
for(let i=0;i<8;i++){let p=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];const dv=A[i][i];if(Math.abs(dv)<1e-12)return null;for(let r=0;r<8;r++)if(r!=i){const f=A[r][i]/dv;for(let j=i;j<9;j++)A[r][j]-=f*A[i][j]}}
const h=A.map((r,i)=>r[8]/r[i]),[a,b,c,d,e,f,g,hh]=h,one=1,det=a*(e*one-f*hh)-b*(d*one-f*g)+c*(d*hh-e*g);
if(!isFinite(det)||Math.abs(det)<1e-9)return null;
const hi=[(e*one-f*hh),(c*hh-b*one),(b*f-c*e),(f*g-d*one),(a*one-c*g),(c*d-a*f),(d*hh-e*g),(b*g-a*hh),(a*e-b*d)].map(x=>x/det);
const T={h,hi,p0,sp,m0,sm},q0=toM(p0,T),qx=toM([p0[0]+sp*.1,p0[1]],T),qy=toM([p0[0],p0[1]+sp*.1],T);
T.s=(Math.hypot(qx[0]-q0[0],qx[1]-q0[1])+Math.hypot(qy[0]-q0[0],qy[1]-q0[1]))/(.2*sp);return T}

function rbf(rb,u,v){let x=0,y=0;for(let i=0;i<rb.c.length;i++){const dx=u-rb.c[i][0],dy=v-rb.c[i][1],k=Math.exp(-rb.g*(dx*dx+dy*dy));x+=rb.w[i][0]*k;y+=rb.w[i][1]*k}return[x,y]}

function simFit(all,C){const rand=rngs(2024),P=sub(all,1500),Pc=sub(all,450);
const bb=(A,f)=>{let a=1e18,b=-1e18,c=1e18,d=-1e18;A.forEach(p=>{const[x,y]=f(p);a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)});return Math.hypot(b-a,d-c)};
const Dt=bb(all,p=>[p.x,p.y]),Dc=bb(C,p=>p),s0=Dt/Dc,mc=[0,0],cc=[0,0];
all.forEach(p=>{mc[0]+=p.x/all.length;mc[1]+=p.y/all.length});C.forEach(p=>{cc[0]+=p[0]/C.length;cc[1]+=p[1]/C.length});
const cand=[];
for(let d=0;d<360;d+=3){const th=d*Math.PI/180;for(let si=0;si<11;si++){const s=s0*(.5+si*.1),r=[Math.cos(th)*s*cc[0]-Math.sin(th)*s*cc[1],Math.sin(th)*s*cc[0]+Math.cos(th)*s*cc[1]];
for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const tx=mc[0]-r[0]+ox*.12*Dt,ty=mc[1]-r[1]+oy*.12*Dt;cand.push({th,s,tx,ty,c:cost(Pc,C,th,s,tx,ty)})}}}
cand.sort((a,b)=>a.c-b.c);const ch=[];
for(const q of cand){if(ch.length>=16)break;if(!ch.some(o=>Math.abs(Math.atan2(Math.sin(o.th-q.th),Math.cos(o.th-q.th)))<.17&&Math.abs(Math.log(o.s/q.s))<.15))ch.push(q)}
let best=null;
for(const p0 of ch){let p={...p0};p.c=cost(P,C,p.th,p.s,p.tx,p.ty);let step=1;for(let i=0;i<300;i++){if(i%50==49)step*=.55;const r=()=>(rand()*2-1)*step,n={th:p.th+r()*.05,s:p.s*(1+r()*.04),tx:p.tx+r()*.03*Dt,ty:p.ty+r()*.03*Dt};n.c=cost(P,C,n.th,n.s,n.tx,n.ty);if(n.c<p.c)p=n}if(!best||p.c<best.c)best=p}
return best}

function assign(T,C,pts,thr){const n=pts.length,m=C.length,cap=(1.5*thr)**2,back=[];let prev=new Float64Array(n);
for(let i=0;i<m;i++){const cm=toM(C[i],T),c2=new Float64Array(n),bk=new Int32Array(n);let bm=i?Infinity:0,bj=0;
for(let j=0;j<n;j++){if(i&&prev[j]<bm){bm=prev[j];bj=j}const dx=pts[j].x-cm[0],dy=pts[j].y-cm[1];c2[j]=Math.min(dx*dx+dy*dy,cap)+bm-(pts[j].tq||0)*cap*.25;bk[j]=bj}back.push(bk);prev=c2}
let j=0;for(let k=1;k<n;k++)if(prev[k]<prev[j])j=k;const res=new Array(m);for(let i=m-1;i>=0;i--){res[i]=j;j=back[i][j]}return res}

function refine(B,C,useA){const trk=S.tr.map(t=>{const k=Math.ceil(t.pts.length/4000),a=t.pts.filter((_,i)=>i%k==0),w=Math.max(3,Math.round(10/k));a.forEach((p,i)=>{let L=0;const i0=Math.max(0,i-w),i1=Math.min(a.length-1,i+w);for(let q=i0+1;q<=i1;q++)L+=Math.hypot(a[q].x-a[q-1].x,a[q].y-a[q-1].y);const ch=Math.hypot(a[i1].x-a[i0].x,a[i1].y-a[i0].y);p.tq=L>15?Math.max(0,1-ch/L):0});return a});
const p0=[0,0];C.forEach(c=>{p0[0]+=c[0]/C.length;p0[1]+=c[1]/C.length});let sp=0;C.forEach(c=>sp+=(c[0]-p0[0])**2+(c[1]-p0[1])**2);sp=Math.sqrt(sp/C.length)||1;
const m0=toM(p0,B),sm=sp*B.s,anch=[];
if(useA){if(S.start)anch.push([[S.start.x,-S.start.y],0]);if(S.fin)anch.push([[S.fin.x,-S.fin.y],1])}
const ends=k=>{let x=0,y=0;S.tr.forEach(t=>{const p=t.pts[k?t.pts.length-1:0];x+=p.x/S.tr.length;y+=p.y/S.tr.length});return[x,y]};
const pairs=(T,thr)=>{const o=[];trk.forEach(pts=>{const as=assign(T,C,pts,thr);C.forEach((c,i)=>{const p=pts[as[i]],m=toM(c,T),d=Math.hypot(p.x-m[0],p.y-m[1]);if(d<thr)o.push([c,[p.x,p.y],d,i])})});return o};
let T=B;
for(let it=0;it<22;it++){const thr=Math.max(30,120*Math.pow(.88,it));let prs=pairs(T,thr).filter(q=>!S.pins.some(p=>p.i==q[3]));S.pins.forEach(p=>{for(let r=0;r<3;r++)prs.push([C[p.i],[p.x,p.y],0,p.i])});if(it>=3){prs.sort((a,b)=>a[2]-b[2]);prs=prs.slice(0,Math.ceil(prs.length*.9))}
anch.forEach(([c,k])=>{const e=ends(k),m=toM(c,T);if(Math.hypot(e[0]-m[0],e[1]-m[1])<thr*1.5){prs.push([c,e]);prs.push([c,e])}});
if(prs.length<8)break;const n=fitH(prs,p0,sp,m0,sm);if(!n||!isFinite(n.s)||n.s<B.s*.5||n.s>B.s*2)break;T=n}
const ev=T=>{const pts=trk[0],as=assign(T,C,pts,60);let s=0;C.forEach((c,i)=>{const p=pts[as[i]],m=toM(c,T);s+=Math.min(60,Math.hypot(p.x-m[0],p.y-m[1]))});return s/C.length};
if(T!==B){const Th={...T};delete Th.rb;for(let rep=0;rep<3;rep++){const g={};pairs(T,40).forEach(([c,p,d,i])=>{const q=toM(c,Th),o=g[i]||(g[i]={c,x:0,y:0,n:0});o.x+=(p[0]-q[0])/sm;o.y+=(p[1]-q[1])/sm;o.n++});S.pins.forEach(p=>{const q=toM(C[p.i],Th);g[p.i]={c:C[p.i],x:(p.x-q[0])/sm,y:(p.y-q[1])/sm,n:1}});const ks=Object.values(g);
if(ks.length>=6){const N=ks.length,cs=ks.map(o=>[(o.c[0]-p0[0])/sp,(o.c[1]-p0[1])/sp]),gg=5.5,M=cs.map((a,i)=>[...cs.map((b,j)=>Math.exp(-gg*((a[0]-b[0])**2+(a[1]-b[1])**2))+(i==j?.15:0)),ks[i].x/ks[i].n,ks[i].y/ks[i].n]);
for(let i=0;i<N;i++){let p=i;for(let r=i+1;r<N;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;[M[i],M[p]]=[M[p],M[i]];const dv=M[i][i];for(let r=0;r<N;r++)if(r!=i){const f=M[r][i]/dv;for(let j=i;j<N+2;j++)M[r][j]-=f*M[i][j]}}
const rb={c:cs,w:M.map((r,i)=>[r[N]/r[i],r[N+1]/r[i]]),g:gg};T.rb=rb;let mx=0;cs.forEach(c=>{const r=rbf(rb,c[0],c[1]);mx=Math.max(mx,Math.hypot(r[0],r[1])*sm)});if(!isFinite(mx)||mx>(S.pins.length?150:45))delete T.rb}}}
T.err=ev(T);const e0=ev(B);if(!S.pins.length&&T!==B&&T.err>e0*1.1){B.err=e0;return B}return T}

function fit(){if(S.c.length<3||!S.tr.length){st('Нужно минимум 3 КП и хотя бы один трек.');return}st('Подгоняю…');
setTimeout(()=>{try{doFit(0);if(S.tr.some(t=>t.cut&&(t.cut[0]>1||t.cut[1]>1)))doFit(1)}catch(e){err('Ошибка подгонки: '+e.message);return}
upd();view('review');draw();st('Готово. Взято КП: '+S.tr.map(t=>t.name+' — '+t.got.filter(x=>x!=null).length+'/'+S.c.length).join('; ')+'. Среднее отклонение от центров КП ≈ '+Math.round(S.T.err)+' м.')},30)}

/* подгонка: перебираем стартовые приближения и режимы сопоставления КП, берём тот вариант, где взято больше КП.
   Второй проход (после обрезки разминки и заминки) стартует и от результата первого. */
function doFit(pass){const prev=pass==1?S.T:null,all=[];S.tr.forEach(t=>{if(pass==0&&t.raw)t.pts=t.raw;all.push(...t.pts)});const C=cu(),bs=[simFit(all,C)];if(prev)bs.push(prev);
let best=null;const R0=S.R;try{S.R=Math.max(R0,30);/* вариант подгонки выбираем при радиусе не меньше 30 м, чтобы строгий радиус не делал выбор случайным */
for(const b of bs)for(const u of[pass==1||!S.trim,pass!=1&&S.trim]){const T=refine(b,C,u);S.T=T;analyze();const n=S.tr.reduce((s,t)=>s+t.got.filter(x=>x!=null).length,0);if(!best||n>best.n||(n==best.n&&T.err<best.T.err))best={T,n}}}finally{S.R=R0}
S.T=best.T;analyze()}
