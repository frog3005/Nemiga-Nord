/* Работа без интернета и установка на телефон: значок 📲 в шапке и предложение при первом заходе. */
(function(){
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone||!(ios||/Android/i.test(ua)))return;
let ask=null,box=null;
const close=()=>{if(box)box.remove();box=null;try{localStorage.setItem('nn_inst','1')}catch(e){}};
function card(text,btn){if(box)box.remove();box=document.createElement('div');
box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:9000;background:#0c2044;color:#e9f1ff;border:2px solid #ffd23f;border-radius:14px;padding:12px;text-align:center';
const p=document.createElement('p');p.style.margin='0 0 8px';p.textContent=text;box.appendChild(p);
if(btn){const b=document.createElement('button');b.type='button';b.className='pri';b.textContent=btn;b.onclick=install;box.append(b,' ')}
const x=document.createElement('button');x.type='button';x.textContent=btn?'Не сейчас':'Понятно';x.onclick=close;box.appendChild(x);document.body.appendChild(box)}
async function install(){
if(ask){const e=ask;ask=null;close();e.prompt();return} /* системное окно установки */
card(ios?'Apple не разрешает сайтам открывать это окно. Нажмите «Поделиться» (квадрат со стрелкой), затем «На экран „Домой“» и «Добавить».':'Этот браузер не даёт открыть окно установки. В меню «⋮» выберите «Добавить на главный экран».')}
const h=document.createElement('button');h.type='button';h.textContent='📲';h.title='Установить на телефон';h.setAttribute('aria-label',h.title);
h.style.cssText='flex:none;min-width:40px;padding:4px 8px';h.onclick=install;document.querySelector('header').appendChild(h);
const offer=()=>{let seen;try{seen=localStorage.getItem('nn_inst')}catch(e){}
if(!seen&&!box&&!window.TelegramWebviewProxy&&!window.TelegramWebview)card('Установите сайт на телефон: значок на экране, работает без интернета.','Установить')};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;offer()});
addEventListener('appinstalled',()=>{close();h.remove()});
if(ios)setTimeout(offer,1500);
})();
