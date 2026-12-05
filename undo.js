/* Отмена действий (Ctrl+Z, кнопка ↶) и всплывающие подсказки. */

function cm(){const s=snap(),a=H[H.length-1];if(a&&a.img!==s.img)H.length=0;const b=H[H.length-1];if(b&&b.k==s.k&&b.T===s.T&&b.tr.length==s.tr.length&&b.tr.every((t,i)=>t===s.tr[i]))return;H.push(s);if(H.length>60)H.shift()}

function tst(m){tsb.textContent=m;tsb.style.opacity=1;clearTimeout(tto);tto=setTimeout(()=>tsb.style.opacity=0,1500)}

function undo(){if(S.leg!=null)legExit();if(H.length<2){tst('Нечего отменять');return}H.pop();const s=H[H.length-1];
S.c=s.c.map(o=>({...o}));S.start=s.start&&{...s.start};S.fin=s.fin&&{...s.fin};S.pins=s.pins.map(o=>({...o}));S.T=s.T;S.tr=s.tr.slice();S.pinI=null;
if(S.T)analyze();else{S.tr.forEach(t=>t.got=null);S.max=Math.max(0,...S.tr.map(t=>t.time));S.t=Math.min(S.t,S.max);$('tm').max=S.max;$('tm').value=S.t}
upd();draw();eh();tst('Действие отменено')}
