const defaultProjects=[
['horizon','Горизонт',1,162,3,10.4,'Газобетон','horizon.webp','Дом с панорамным остеклением и приватным крылом спален.'],
['line','Дом в Сосновом',2,218,4,14.8,'Керамический блок','light-hero.webp','Двухэтажный объём с общей зоной, террасой и кабинетом.'],
['forest','Лес',1,126,2,8.1,'Каркас','forest.webp','Дом с высокой двускатной кровлей и гостиной второго света.'],
['pine','Сосны',1,86,2,5.9,'Каркас','house-1.webp','Компактный дом для жизни за городом.'],
['court','Дом в лесу',1,148,3,10.2,'Газобетон','light-snow.webp','Светлая вилла с тихим внутренним двором.'],
['white','Белый берег',2,236,4,16.3,'Керамический блок','house-3.webp','Просторный семейный дом с выразительным фасадом.'],
['barn','Сканди',1,112,3,7.6,'Каркас','house-4.webp','Современный барнхаус с открытой гостиной.'],
['stone','Дом на холме',1,182,3,12.7,'Газобетон','light-hill.webp','Каменный павильон с широким остеклением.'],
['graphite','Графит',2,268,5,19.5,'Керамический блок','house-6.webp','Двухэтажная резиденция с глубокими оконными проёмами.'],
['birch','Берёзы',1,78,2,5.2,'Каркас','house-7.webp','Небольшой дом для загородного отдыха.'],
['terrace','Дом у озера',1,198,4,14.1,'Керамический блок','light-lake.webp','Дом с защищённой террасой и отдельным спальным блоком.'],
['vista','Виста',2,245,4,17.2,'Газобетон','house-9.webp','Семейный дом с видом на лес и просторным вторым этажом.'],
['north','Север',1,137,3,9.3,'Газобетон','house-10.webp','Сдержанная архитектура, естественный свет и уютные спальни.'],
['rock','Скала',2,205,4,13.2,'Каркас','house-11.webp','Графичный двухэтажный дом с деревянным фасадом.'],
['sand','Песок',1,157,3,10.8,'Газобетон','house-12.webp','Песочный фасад и защищённое от солнца крыльцо.'],
['light','Свет',2,284,5,20.7,'Керамический блок','house-13.webp','Каменная вилла с большой светлой гостиной.'],
['quiet','Тишина',1,104,2,7.1,'Каркас','house-14.webp','Лаконичный дом с двумя скатными объёмами.'],
['cedar','Кедр',2,228,4,15.9,'Керамический блок','house-15.webp','Сочетание тёплого дерева и кирпича, семейная планировка.']
].map(([id,name,type,area,beds,price,material,image,desc])=>({id,name,type:String(type),area,beds,price,material,image,desc}));
function readStore(key,fallback){try{return JSON.parse(localStorage.getItem('kontur-'+key))??fallback}catch{return fallback}}
function writeStore(key,value){localStorage.setItem('kontur-'+key,JSON.stringify(value))}
const projects=readStore('projects',defaultProjects);
const pricing={warm:64000,pre:85000,turnkey:110000,gas:1,ceramic:1.15,frame:.83,strip:-250000,piles:-400000,two:1.04};
async function loadConfig(){window.EstimateEngine=await import('./estimate-engine.mjs');try{const r=await fetch('/api/config',{cache:'no-store'});if(!r.ok)return;const d=await r.json();if(d?.projects)projects.splice(0,projects.length,...d.projects);else projects.splice(0,projects.length,...defaultProjects);if(d?.settings)Object.assign(pricing,d.settings)}catch{}}
async function loadScripts(list){await loadConfig();for(const src of list)await new Promise((ok,fail)=>{let s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.body.appendChild(s)})}
const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const money=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function imageSrc(p){return /^data:image\/(png|jpeg|webp);base64,/.test(p.image)?p.image:'assets/'+encodeURIComponent(p.image)}
async function saveLead(data){const r=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.error||'Не удалось отправить заявку. Попробуйте ещё раз.')}return r.json()}
function exportText(name,content){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
