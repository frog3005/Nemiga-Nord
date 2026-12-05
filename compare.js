/* Сравнение одного перегона у нескольких бегунов (по строке таблицы КП). */

function legR(t,i){if(!t.got)return null;const n=S.c.length,a=i?t.got[i-1]:0,b=i<n?t.got[i]:t.time;return a!=null&&b!=null&&b>a?[a,b]:null}

function legFit(){const P=[];S.tr.forEach(t=>{if(!t.lp||!t.on)return;vprep(t);const r=legR(t,S.leg);t.vp.forEach(q=>{if(q[2]>=r[0]&&q[2]<=r[1])P.push(q)})});if(!P.length)return;
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
const w=cv.width/D,h=cv.height/D,k=Math.min(w*.8/Math.max(x1-x0,40),h*.8/Math.max(y1-y0,40));S.v={k,x:w/2-(x0+x1)/2*k,y:h/2-(y0+y1)/2*k}}

function lbn(){const i=S.leg;if(i==null){lgb.hidden=true;return}const n=S.c.length,R=S.tr.filter(t=>t.on&&t.lp).map(t=>{const r=legR(t,i);return{t,l:r[1]-r[0]}}).sort((a,b)=>a.l-b.l);
lgb.innerHTML='<b>'+(i?'КП '+i:'Старт')+' → '+(i<n?'КП '+(i+1):'Финиш')+'</b> · '+(R.length?R.map((o,j)=>'<span style="color:'+o.t.col+'">●</span> '+esc(o.t.name)+' '+fmt(o.l)+(j?' <span style="color:var(--mut)">(+'+Math.round(o.l-R[0].l)+' с)</span>':'')).join(' &nbsp; '):'нет выбранных бегунов, прошедших этот перегон')+'<button id="lgx">Выйти</button>';lgb.hidden=false;$('lgx').onclick=legExit}

function legStop(){if(S.play){clearInterval(S.play);S.play=null;$('bplay').textContent='▶'}}

function legToggle(i){if(S.leg===i){legExit();return}if(S.pin)pinToggle();if(S.leg==null)S.sv=[S.max,S.t];legStop();S.leg=i;let m=0;
S.tr.forEach(t=>{const r=legR(t,i);t.lp=r?t.pts.filter(p=>p.t>=r[0]&&p.t<=r[1]).map(p=>({x:p.x,y:p.y,sx:p.sx,sy:p.sy,t:p.t-r[0]})):null;if(t.lp&&t.lp.length<2)t.lp=null;if(t.lp&&t.on)m=Math.max(m,r[1]-r[0])});
S.max=m||1;S.t=0;$('tm').max=S.max;$('tm').value=0;$('tl').textContent=fmt(0);lbn();tbl();draw();$('bplay').click()}

function legExit(){if(S.leg==null)return;S.leg=null;legStop();S.max=S.sv[0];S.t=S.sv[1];$('tm').max=S.max;$('tm').value=S.t;$('tl').textContent=fmt(S.t);S.tr.forEach(t=>t.lp=null);lbn();tbl();draw()}
