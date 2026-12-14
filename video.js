/* Видео-повтор: WebGL-карта с наклоном, 2D-оверлей, запись через MediaRecorder. */

function glInit(){if(V.gl&&V.img==S.img)return true;const gl=gc.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});if(!gl)return false;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,VS_));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS_));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false;gl.useProgram(p);
const w=S.img.width,h=S.img.height;gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,w,0,0,h,w,h]),gl.STATIC_DRAW);
const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
const P2=n=>{let k=256;while(k<n&&k<4096)k*=2;return k},c=document.createElement('canvas');c.width=P2(w);c.height=P2(h);c.getContext('2d').drawImage(S.img,0,0,c.width,c.height);
const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
V.gl=gl;V.p=p;V.img=S.img;V.sz=[w,h];return true}

function glDraw(){const gl=V.gl,u=n=>gl.getUniformLocation(V.p,n);gl.viewport(0,0,VW,VH);gl.clearColor(.87,.9,.88,1);gl.clear(gl.COLOR_BUFFER_BIT);
gl.uniform2f(u('r'),V.r[0],V.r[1]);gl.uniform2f(u('hd'),V.hx,V.hy);gl.uniform2f(u('sz'),V.sz[0],V.sz[1]);gl.uniform2f(u('rs'),VW,VH);
gl.uniform1f(u('s'),V.s);gl.uniform1f(u('ph'),CAM.ph);gl.uniform1f(u('D'),CAM.D);gl.uniform1f(u('fp'),V.fp);gl.uniform1f(u('oy'),CAM.oy);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

function pj(x,y){const C=CAM,dx=x-V.r[0],dy=V.r[1]-y,X=(dx*V.hy-dy*V.hx)*V.s,Y=(dx*V.hx+dy*V.hy)*V.s,b=C.D*Math.cos(C.ph),h=C.D*Math.sin(C.ph),ye=(Y+b)*Math.sin(C.ph)-h*Math.cos(C.ph),dp=(Y+b)*Math.cos(C.ph)+h*Math.sin(C.ph);if(dp<6)return null;return[VW/2+V.fp*X/dp,VH/2-V.fp*ye/dp-C.oy*VH/2,dp]}

function vprep(t){if(t.vp&&t.vk==S.T)return;t.vp=t.pts.map(p=>{const q=toPx([p.sx===undefined?p.x:p.sx,p.sy===undefined?p.y:p.sy],S.T);return[q[0],q[1],p.t]});t.vk=S.T}

/* Траектория для видео: t.vv = t.vp, сглаженный по времени (гауссиан, σ=1.5 с реального времени), t.vp не трогаем (его используют сравнение и «Редактировать») */
function vsm(t){if(t.vv&&t.vvk===S.T&&t.vvp===t.pts)return;vprep(t);const a=t.vp,n=a.length,sg=1.5,R=sg*3,o=[];let l=0;
for(let i=0;i<n;i++){const ti=a[i][2];while(a[l][2]<ti-R)l++;let sx=0,sy=0,sw=0;for(let j=l;j<n&&a[j][2]<=ti+R;j++){const d=(a[j][2]-ti)/sg,w=Math.exp(-d*d/2);sx+=a[j][0]*w;sy+=a[j][1]*w;sw+=w}
const f=Math.min(1,Math.min(ti-a[0][2],a[n-1][2]-ti)/(2*sg)),m=f*f*(3-2*f);o.push([a[i][0]+(sx/sw-a[i][0])*m,a[i][1]+(sy/sw-a[i][1])*m,ti,0,0])}
for(let i=0;i<n;i++){const p=o[Math.max(0,i-1)],q=o[Math.min(n-1,i+1)],dt=q[2]-p[2]||1;o[i][3]=(q[0]-p[0])/dt;o[i][4]=(q[1]-p[1])/dt}
t.vv=o;t.vvk=S.T;t.vvp=t.pts}

function at(t,tr){const a=t.vv;if(tr<=a[0][2])return a[0];let lo=0,hi=a.length-1;if(tr>=a[hi][2])return a[hi];while(hi-lo>1){const m=(lo+hi)>>1;if(a[m][2]<=tr)lo=m;else hi=m}const p=a[lo],q=a[hi],h=q[2]-p[2]||1,f=(tr-p[2])/h;
if(h>5)return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,tr];const f2=f*f,f3=f2*f,a0=2*f3-3*f2+1,a1=f3-2*f2+f,b0=-2*f3+3*f2,b1=f3-f2;
return[a0*p[0]+a1*h*p[3]+b0*q[0]+b1*h*q[3],a0*p[1]+a1*h*p[4]+b0*q[1]+b1*h*q[4],tr]}

function rr(x,y,w,h,r){vg.beginPath();if(vg.roundRect)vg.roundRect(x,y,w,h,r);else vg.rect(x,y,w,h)}

function pill(tx,x,y,o={}){const f=o.f||15;vg.font='600 '+f+'px Segoe UI,system-ui,sans-serif';const w=vg.measureText(tx).width+(o.px||16),h=f+12,x0=o.a=='l'?x:o.a=='r'?x-w:x-w/2;
vg.save();vg.shadowColor='rgba(0,0,0,.28)';vg.shadowBlur=9;vg.globalAlpha*=o.al==null?1:o.al;vg.fillStyle=o.bg||'rgba(255,255,255,.95)';rr(x0,y-h/2,w,h,h/2);vg.fill();vg.shadowBlur=0;vg.fillStyle=o.fg||'#12302a';vg.textBaseline='middle';vg.textAlign='center';vg.fillText(tx,x0+w/2,y+1);vg.restore()}

function vframe(dt){const t=S.tr[V.ri];if(!t||!t.vp)return;vsm(t);const T=t.time,tr=Math.min(T,Math.max(0,(V.tv-1)*V.sp)),w=V.sp*.7,q=at(t,tr),ctr=[0,0];
for(let k=-2;k<=2;k++){const p=at(t,tr+k*w/2);ctr[0]+=p[0]/5;ctr[1]+=p[1]/5}
const a=at(t,tr-w),b=at(t,tr+w),dx=b[0]-a[0],dy=-(b[1]-a[1]);
if(Math.hypot(dx,dy)*S.T.s>2){let d=Math.atan2(dy,dx)-V.a;d=Math.atan2(Math.sin(d),Math.cos(d));V.a+=d*(1-Math.exp(-dt/.7))}
V.r=ctr;V.hx=Math.cos(V.a);V.hy=Math.sin(V.a);V.s=S.T.s;V.fp=(VW/2)*CAM.D/CAM.hw;glDraw();vg.drawImage(gc,0,0);overlay(t,tr,q)}

function overlay(t,tr,q){const k=1/V.sp,s=S.T.s,col=t.col,pts=[];for(const p of t.vv){if(p[2]>tr)break;pts.push(p)}pts.push(q);const sp=pts.map(p=>pj(p[0],p[1]));
vg.lineJoin=vg.lineCap='round';vg.strokeStyle=col;vg.globalAlpha=.35;vg.lineWidth=3;vg.beginPath();let on=false;sp.forEach(p=>{if(!p){on=false;return}if(on)vg.lineTo(p[0],p[1]);else vg.moveTo(p[0],p[1]);on=true});vg.stroke();vg.globalAlpha=1;
const win=2.2/k,tp=[];for(let i=pts.length-1;i>=0&&pts[i][2]>=tr-win;i--)if(sp[i])tp.unshift([sp[i],(pts[i][2]-(tr-win))/win]);
for(let i=1;i<tp.length;i++){const f=tp[i][1];vg.beginPath();vg.moveTo(tp[i-1][0][0],tp[i-1][0][1]);vg.lineTo(tp[i][0][0],tp[i][0][1]);vg.strokeStyle='rgba(255,255,255,'+(.9*f)+')';vg.lineWidth=3+8*f;vg.stroke();vg.strokeStyle=col;vg.globalAlpha=.25+.75*f;vg.lineWidth=2+6*f;vg.stroke();vg.globalAlpha=1}
const nx=t.got.findIndex(g=>g!=null&&g>tr),r0=pj(q[0],q[1]);

S.c.forEach((c,i)=>{const p=pj(c.x,c.y);if(!p)return;const done=t.got[i]!=null&&t.got[i]<=tr,nxt=i==nx;vg.globalAlpha=Math.max(0,Math.min(1,(900-p[2])/300));
if(nxt){vg.strokeStyle='#d6249f';vg.lineWidth=4;vg.beginPath();for(let j=0;j<=28;j++){const an=j/28*6.2832,z=pj(c.x+Math.cos(an)*Math.max(S.R,10)/s,c.y+Math.sin(an)*Math.max(S.R,10)/s);if(z){if(j)vg.lineTo(z[0],z[1]);else vg.moveTo(z[0],z[1])}}vg.stroke()}
pill(String(i+1),p[0],p[1]-14,{f:nxt?17:14,px:nxt?22:14,bg:nxt?'#d6249f':done?'#1b7f5c':'rgba(255,255,255,.9)',fg:nxt||done?'#fff':'#5d7069'});
const age=done?(tr-t.got[i])*k:99;if(age<3.2)pill('КП '+(i+1)+' · '+fmt(t.leg[i]),p[0],p[1]-46,{al:Math.min(1,3.2-age)});vg.globalAlpha=1});
if(r0){const pu=1+.1*Math.sin(V.tv*6);vg.save();vg.shadowColor='rgba(0,0,0,.35)';vg.shadowBlur=10;vg.fillStyle='#fff';vg.beginPath();vg.arc(r0[0],r0[1],13*pu,0,7);vg.fill();vg.restore();vg.fillStyle=col;vg.beginPath();vg.arc(r0[0],r0[1],9,0,7);vg.fill();pill(t.name,r0[0],r0[1]+32,{f:14});
if(nx>=0){const c=S.c[nx],d=Math.hypot(c.x-q[0],c.y-q[1])*s,ex=c.x-q[0],ey=q[1]-c.y,rel=Math.atan2(ex*V.hy-ey*V.hx,ex*V.hx+ey*V.hy),tx=Math.round(d)+' м';
vg.font='700 16px Segoe UI,system-ui,sans-serif';const w=vg.measureText(tx).width+46,x0=r0[0]-w/2,y0=r0[1]-56;vg.save();vg.shadowColor='rgba(0,0,0,.28)';vg.shadowBlur=9;vg.fillStyle='rgba(255,255,255,.95)';rr(x0,y0-15,w,30,15);vg.fill();vg.restore();
vg.save();vg.translate(x0+19,y0);vg.rotate(rel);vg.fillStyle='#d6249f';vg.beginPath();vg.moveTo(0,-9);vg.lineTo(7,7);vg.lineTo(0,3);vg.lineTo(-7,7);vg.closePath();vg.fill();vg.restore();vg.fillStyle='#12302a';vg.textAlign='left';vg.textBaseline='middle';vg.fillText(tx,x0+34,y0+1)}}
pill(fmt(tr),16,30,{a:'l',f:18,px:24,bg:'rgba(8,24,56,.88)',fg:'#fff'});
pill('КП '+t.got.filter(g=>g!=null&&g<=tr).length+'/'+S.c.length,VW-16,30,{a:'r',f:16,px:22,bg:'rgba(8,24,56,.88)',fg:'#fff'});
pill('NEMIGA NORD · Разбор дистанции',VW-16,VH-26,{a:'r',f:13,bg:'rgba(8,24,56,.85)',fg:'#fff'});
const fi=Math.max(0,1-V.tv/.7);if(fi>0){vg.fillStyle='rgba(8,24,56,'+fi+')';vg.fillRect(0,0,VW,VH)}
const te=V.tv-(1+V.L);if(te>0){const e=Math.min(1,te/.8);vg.fillStyle='rgba(8,24,56,'+.82*e+')';vg.fillRect(0,0,VW,VH);vg.globalAlpha=e;vg.fillStyle='#fff';vg.textAlign='center';vg.textBaseline='alphabetic';
if(LOGO.complete)vg.drawImage(LOGO,VW/2-48,VH/2-215,96,114);vg.font='700 34px Georgia,serif';vg.fillText(t.name,VW/2,VH/2-60);vg.font='700 56px Segoe UI,sans-serif';vg.fillText(fmt(t.time),VW/2,VH/2+10);vg.font='20px Segoe UI,sans-serif';vg.fillText(Math.round(t.dist)+' м · КП '+t.got.filter(g=>g!=null).length+'/'+S.c.length,VW/2,VH/2+58);vg.globalAlpha=1}}

function vreset(){V.ri=+$('vr').value||0;V.sp=+$('vl').value||10;V.L=1;V.tv=0;V.play=false;V.drag=false;V.last=0;$('vplay').textContent='▶ Смотреть';const t=S.tr[V.ri];if(!t)return;vsm(t);V.L=Math.max(1,t.time/V.sp);const ln=$('vln');if(ln)ln.textContent='Длина ролика ≈ '+vmt(V.L+4.5)+(V.L>240?' (долго: запись идёт в реальном времени)':'');
const a=t.vv[0],b=t.vv.find(p=>Math.hypot(p[0]-a[0],p[1]-a[1])*S.T.s>25)||t.vv[t.vv.length-1];V.a=Math.atan2(-(b[1]-a[1]),b[0]-a[0])}

function vloop(ts){if(!V.on)return;const dt=Math.min(V.rec?.5:.1,(ts-(V.last||ts))/1000),end=V.L+4.5;V.last=ts;
if(V.play&&!V.drag){V.tv+=dt;if(V.tv>=end){V.tv=end;V.play=false;$('vplay').textContent='▶ Смотреть';if(V.rec&&V.rec.state=='recording')setTimeout(()=>V.rec&&V.rec.stop(),250)}}
vframe(dt);$('vsk').disabled=!!V.rec;if(!V.drag)$('vsk').value=V.tv/end*1000;$('vtm').textContent=vmt(V.tv)+' / '+vmt(end);requestAnimationFrame(vloop)}

function openVid(){if(!S.T||!S.tr.length||!S.img)return;if(!glInit()){err('Не удалось запустить видео: браузер не поддерживает WebGL.');return}
V.on=true;$('vm').hidden=false;$('vs').textContent='';$('vr').innerHTML=S.tr.map((t,i)=>'<option value="'+i+'">'+esc(t.name)+'</option>').join('');vreset();requestAnimationFrame(vloop)}

async function saveFile(name,blob){const s=$('vs');try{const c=window.claude&&await claude.use('downloads');if(c){await c.save({filename:name,data:blob});s.textContent='Видео сохранено: '+name;return}}catch(x){if(x&&x.code=='declined'){s.textContent='Сохранение отменено.';return}}
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();s.textContent='Видео сохранено: '+name}
