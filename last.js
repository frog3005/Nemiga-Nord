/* Последняя дистанция запоминается на этом телефоне (IndexedDB), чтобы открыть её без интернета. */
(function(){
if(!window.indexedDB)return;
const db=new Promise((ok,bad)=>{const r=indexedDB.open('nn',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
const run=(mode,f)=>db.then(d=>new Promise((ok,bad)=>{const t=d.transaction('s',mode),r=f(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=()=>bad(t.error)}));
let timer;
const save=()=>{clearTimeout(timer);if(!S.img||!(S.c.length||S.tr.length))return;
run('readwrite',s=>s.put({p:buildProj(imgData()),cloud:S.cloud||null},'last')).catch(e=>console.warn(e))};
const show=x=>{if(!x||S.img||new URLSearchParams(location.search).has('d'))return;
const box=document.createElement('div');box.style.cssText='position:fixed;left:8px;right:8px;top:62px;max-width:420px;margin:0 auto;z-index:8000;background:#0c2044;color:#e9f1ff;border:2px solid #2f7bff;border-radius:14px;padding:12px;text-align:center';
const p=document.createElement('p');p.style.margin='0 0 8px';p.textContent='Открыть прошлую дистанцию'+(x.p.name?' «'+x.p.name+'»':'')+'?';
const y=document.createElement('button'),n=document.createElement('button');y.type=n.type='button';y.className='pri';y.textContent='Открыть';n.textContent='Нет';
y.onclick=async()=>{box.remove();try{await pApply(x.p);clMark(x.cloud)}catch(e){tst('Не удалось открыть прошлую дистанцию')}};
n.onclick=()=>box.remove();box.append(p,y,' ',n);document.body.appendChild(box);
$('fimg').addEventListener('change',()=>box.remove())};
/* сначала читаем прошлую, потом начинаем сохранять новую */
run('readonly',s=>s.get('last')).then(show).catch(e=>console.warn(e)).then(()=>{
const u=upd;upd=function(){u();clearTimeout(timer);timer=setTimeout(save,2000)};
addEventListener('visibilitychange',()=>{if(document.hidden)save()})});
})();
