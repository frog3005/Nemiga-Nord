/* Работа без интернета. Сначала берём свежее из сети, без связи (или дольше 4 с) — из памяти телефона.
   Добавляете новый файл сайта — впишите его в список FILES. */
const C='nn-v3';
const FILES=['./','index.html','style.css','mobile.css','config.js','heic2any.min.js','fit.js','tracks.js','ui.js','video.js','edit.js','compare.js','undo.js','project.js','app.js','courseedit.js','autocp.js','cloud.js','tour.js','mobile.js','offline.js','last.js','tg.js','site.webmanifest','favicon.svg','favicon-48.png','favicon-192.png','favicon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(async c=>{await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));await self.skipWaiting()})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('nn-')&&n!=C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
if(r.method!='GET'||u.origin!=location.origin)return; /* каталог Supabase не кэшируем */
const saved=()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode=='navigate'?caches.match('index.html'):undefined));
const net=fetch(r.url,{cache:'no-cache'}).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(u.origin+u.pathname,y)))}return x});
const slow=new Promise(ok=>setTimeout(ok,4000)).then(saved).then(x=>x||net);
e.respondWith(Promise.race([net,slow]).catch(()=>saved().then(x=>x||Response.error())))});
