/* Встроенный браузер Telegram: на Android сразу пробуем открыть Chrome, на iPhone показываем кнопку Safari. */
addEventListener('load',()=>setTimeout(()=>{
if(!(window.TelegramWebviewProxy||window.TelegramWebview||/Telegram/i.test(navigator.userAgent)))return;
const andr=/Android/i.test(navigator.userAgent),rest=location.host+location.pathname+location.search;
const url=andr?'intent://'+rest+'#Intent;scheme=https;action=android.intent.action.VIEW;end':'x-safari-https://'+rest;
const box=document.createElement('div');
box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:10001;background:#0c2044;color:#e9f1ff;border:2px solid #ffd23f;border-radius:14px;padding:12px;text-align:center';
box.innerHTML='<p style="margin:0 0 8px">В браузере карту двигать удобнее. Если кнопка не сработала, нажмите меню «⋯» и «Открыть в браузере».</p><a class="btn" style="text-decoration:none">Открыть в '+(andr?'браузере':'Safari')+'</a> <button type="button">Остаться здесь</button>';
box.querySelector('a').href=url;box.querySelector('button').onclick=()=>box.remove();
document.body.appendChild(box);
try{if(andr&&!sessionStorage.getItem('nn_tg')){sessionStorage.setItem('nn_tg','1');location.href=url}}catch(e){}
},500));
