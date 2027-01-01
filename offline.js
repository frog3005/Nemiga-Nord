/* Включает работу без интернета и кнопку установки в окне «Дистанции». */
(function(){
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
const b=document.createElement('button');b.type='button';b.textContent='Установить на телефон';
document.getElementById('pcl').before(b);
let ask=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
b.onclick=async()=>{if(ask){ask.prompt();await ask.userChoice;ask=null;return}
ps(/iPhone|iPad|iPod/.test(navigator.userAgent)?'iPhone: откройте сайт в Safari, нажмите «Поделиться», затем «На экран „Домой“».':'Откройте меню браузера и выберите «Установить приложение» или «Добавить на главный экран».')};
})();
