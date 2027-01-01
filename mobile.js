/* Пошаговая «Подготовка» на телефоне. Подключается последним. */
(function(){
const a=document.querySelector('aside'),names=['Карта','КП','Треки','Подгонка'];
const secs=[...a.querySelectorAll(':scope>h2')].map(h=>{const d=document.createElement('div');d.className='mst';a.insertBefore(d,h);
let n=h;while(n&&n.id!='st'&&(n===h||n.tagName!='H2')){const next=n.nextElementSibling;d.appendChild(n);n=next}return d});
const nav=document.createElement('div');nav.id='mnav';a.insertBefore(nav,secs[0]);
let cur=0;
function go(i,fit){cur=i;secs.forEach((s,k)=>s.classList.toggle('on',k==i));[...nav.children].forEach((b,k)=>b.classList.toggle('on',k==i));a.scrollTop=0;
requestAnimationFrame(()=>{size();if(fit&&S.img)fitView()})}
secs.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+names[i];b.onclick=()=>go(i);nav.appendChild(b);
if(i<secs.length-1){const x=document.createElement('button');x.type='button';x.className='mnext';x.textContent='Дальше: '+names[i+1].replace('Карта','карта').replace('Треки','треки').replace('Подгонка','подгонка');x.onclick=()=>go(i+1);s.appendChild(x)}});
let img=S.img;const u=upd;upd=function(){u();if(S.img!==img){img=S.img;if(cur==0)go(1,true)}};
go(S.img?1:0);
})();
