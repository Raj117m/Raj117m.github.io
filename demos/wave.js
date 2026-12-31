'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const paths={star:'M12 2.4l3 6.1 6.7 1-4.85 4.72L18 21l-6-3.2L6 21l1.15-6.78L2.3 9.5l6.7-1Z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',links:'M9 15l6-6M7 10l-2 2a5 5 0 1 0 7 7l2-2M10 7l2-2a5 5 0 1 1 7 7l-2 2',copy:'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 1-2M15 4H5q-2 0-2 2v10',close:'M5 5l14 14M19 5L5 19',prev:'M15 4l-8 8 8 8',next:'M9 4l8 8-8 8'};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const cats={all:'All',food:'Food & drink',gym:'Fitness',staff:'Staff',money:'Finance',data:'Data',creative:'3D & creative',social:'Social',tools:'Tools'};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const order=[5,55,54,53,52,51,50,49,48,47,46,43,45,42,41,40,39,20,6,1,2,4,7,9,16,3,28,36,18,30,23,22,27,37,21,33,19,29,31,35,26,32,34,25,24,38,17,8];
const projects=order.map(n=>catalog.find(p=>p.id===n));
const titles={55:"Salon Circle",54:"Preschool Desk",53:"Class Desk",52:'Avengers Studio',51:'Clinic on Time',50:'Half Plate',49:'WOKO Light',48:'Touch What You Hate',47:'Exercise Chart',46:'Gelato Shop',45:'AMARA Brain',43:'Saffron House',42:'Tailoring Studio',41:'Hamper World',39:'Veg Sizzle Stock',40:'Physio Desk',19:'Kims Cafe',22:'Staff Payroll',23:'Meats and Plants Live',27:'Retirement Planner',28:'STC Algo',29:'STC Terminal',33:'Graph Calibrator',35:'Blockchain'};
const summaries={55:"One offer on every customer's page, plus a note for one person.",54:"Admissions with follow-ups, each child's day, and the syllabus.",53:"Timetable, syllabus, important chapters, tests, fees and teacher pay.",52:'A dance studio on one phone: fees, attendance, birthdays and reminders on WhatsApp.',51:'Patients wait at home and come when called, so the doctor is not alone at six and crowded at seven.',50:'Slide a plate, drop extras on it, pack it in a box and send the order on WhatsApp.',49:'Two reports in, one order slip per supplier out: what to order and how many.',48:'Touch the part of the kitchen you hate, and it changes in the photo, with a rough price.',47:'Pick exercises, set reps and send a moving, clinic-branded chart on WhatsApp.',46:'Waiting-time games, coupons with owner approval, WhatsApp invoices and a menu editor for a gelato shop.',45:'Our own work brain on test data: finds the paying job, survives a crash, sends nothing without a yes.',43:'Staff training lessons plus a bill-number coin wallet for a restaurant: levels, offers, and more coins for more effort.',42:'Order tracking for a fabric store: one tap per stage from fabric to delivery, with owner, workshop and studio logins.',41:'A personalised gifting experience with animated hamper building, corporate product shortlisting and employee budget-based selection.',39:'A stock register for a veg restaurant, with a festival calendar.',40:'Patient records and auto-booking for a physio clinic.',1:'Learn a board game at your café table with a 3D guide.',2:'A salon loyalty club for customers and owners.',3:'School fees and student progress in English and Hindi.',4:'Mobile attendance and payroll for a restaurant team.',5:'Working Capital Optimizer for Giving Creations.',6:'Track sales, stock and costs across two kitchens.',7:'Client preview only. Try floor finishes in a 3D room.',8:'A café loyalty programme that starts with Wi-Fi.',9:'Collect café stamps, play games and redeem rewards.',16:'Table ordering, staff queues and QR codes for cafés.',20:'A gym app for members, trainers and owners.',23:'Live client system. Open only with client permission.'};
const kinds={55:"Salon Messages",54:"Preschool",53:"Tuition Desk",52:'Studio Manager',51:'Clinic Queue',50:'Food Ordering Link',49:'Order Book',48:'Kitchen Before + After',47:'Exercise Charts',46:'Games + Coupons',45:'AI Brain',43:'Training + Coins',42:'Order Tracker',41:'Interactive Product Catalogue'},kind=p=>kinds[p.id]||p.types.map(c=>cats[c]).join(' · ');
const name=p=>titles[p.id]||p.name.split(' ·')[0], summary=p=>summaries[p.id]||p.line;
const photos={55:"salon-circle",54:"preschool-desk",53:"tuition-desk",52:'avengers',51:'clinic',50:'point-menu',49:'woko',48:'kitchen',47:'exercise-chart',46:'gelato',44:'hon-salon',43:'restaurant-crew',42:'tailoring-studio',41:'hamper-world',4:20,5:'woko',6:21,8:6,9:7,16:17,17:15,18:6,19:17,20:19,22:20,23:3,24:'plane',25:'rise',26:'plane'};
function art(p){
 const n=p.id,pic=photos[n]||(n>=10&&n<=15?7:null);
 if(pic)return '<div class="art '+(n===5?'hero':n===50?'poster':n===20?'photo gym':[17,8,18].includes(n)?'photo serif':'photo')+'"><img draggable="false" alt="" src="art/'+pic+'.webp">'+(n===5||n===50?'':'<b style="'+(name(p).length>13?'font-size:10cqw':'')+'">'+esc(name(p))+'</b>')+'</div>';
 if(n===1)return '<div class="art dice" style="--bg:linear-gradient(155deg,#387758,#09271c)"><figure>⚄</figure><b>Diced</b></div>';
 const [bg,col]=['200e40 e2a7ff','1d2323 d8ff35','492233 ffaabc','002f41 4af5da','351a10 ffb047','152951 85bcff','230b1d ff739d'][n%7].split(' ');
 return '<div class="art abstract" style="--bg:linear-gradient(145deg,#'+bg+',#09090c);--ink:#'+col+';--r:'+['50%','5%','45% 12%','100% 0','50% 50% 0 50%'][n%5]+'"><figure>'+Array.from({length:13},(_,j)=>'<i style="--a:'+j+'"></i>').join('')+'</figure><b>'+esc(name(p))+'</b></div>'
}
function read(k){try{return JSON.parse(localStorage.getItem('atomz-shelf-'+k))||{}}catch{return {}}}
const pins=read('pins'),notes=read('logins'),drawer=$('#drawer'),track=$('#track'),stage=$('#stage'),seek=$('#seek');
function save(k,val){try{localStorage.setItem('atomz-shelf-'+k,JSON.stringify(val));return true}catch{return false}}
let cat,group,selected,focus=0,target=0,raf=0,time=0,drag,spacing=220,cardW=0,dragFrame=0,mode,toastTimer,phase=0;
const wrap=(i,n)=>((i%n)+n)%n, pad=n=>String(n).padStart(2,'0');
function choose(c='all',p){
 cat=cats[c]?c:'all';group=projects.filter(d=>cat==='all'||d.types.includes(cat));
 target=focus=Math.max(0,group.indexOf(p));selected=null;
 track.replaceChildren();
 for(const b of all('#filters button'))b.setAttribute('aria-pressed',b.dataset.cat===cat);
 $('#filters [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'});
 $('#ticks').innerHTML='<i></i>'.repeat(group.length);seek.max=group.length;
 $('#total').textContent=pad(group.length);position();buildStack();
}
for(let [k,v] of Object.entries(cats)){
 const b=document.createElement('button');b.textContent=v;b.dataset.cat=k;b.onclick=()=>{history.replaceState(null,'','#'+k);choose(k)};$('#filters').append(b)
}
function position(){
 const n=group.length,idx=wrap(Math.round(focus),n),p=group[idx];
 if(selected!==p){
  selected=p;$('#info h2').textContent=name(p);$('#info p').textContent=summary(p);
  $('#go').href=p.url||p.repo;$('#go').textContent=!p.url?'View code':p.id===23?'Open live app':p.id===7?'Open preview':p.id===41?'Explore Demo':'Open demo';
  $('#star').setAttribute('aria-pressed',!!pins[p.name]);$('#pos').textContent=pad(idx+1);seek.value=idx+1;
  seek.setAttribute('aria-valuetext',name(p));all('#ticks i').forEach((el,j)=>el.classList.toggle('on',j===idx));
  if(!reduced.matches)$('#info').animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220})
 }
 const w=stage.clientWidth,small=w<600,limit=Math.min(Math.ceil(n/2),small?2:5);
 const seen=new Set();
 for(let j=Math.round(focus)-limit;j<=Math.round(focus)+limit;j++){
  const d=j-focus,a=Math.abs(d),q=group[wrap(j,n)];
  if(n>2&&a>n/2)continue;
  let card=track.querySelector('[data-place="'+j+'"]');
  if(!card){card=document.createElement('button');card.className='card';card.dataset.place=j;card.tabIndex=-1;card.setAttribute('aria-label',name(q));card.innerHTML=art(q);track.append(card)}
  seen.add(card);
  const size=cardW||(cardW=track.firstElementChild.offsetWidth);spacing=size*(small?.91:1);
  const x=Math.sign(d)*size*((small?.91:1.02)*Math.min(1,a)+.812*Math.min(1,Math.max(0,a-1))+.66*Math.max(0,a-2));
  const scale=1-.18*Math.min(1,a)-.13*Math.min(1,Math.max(0,a-1))-.07*Math.max(0,a-2);
  const y=size*(.134*Math.sin(a*1.75)-.044);
  card.style.transform='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0) perspective(980px) rotateY('+(-Math.sign(d)*Math.min(27,a*15))+'deg) rotateZ('+(Math.sign(d)*Math.sin(a*1.62)*6)+'deg) scale('+scale+')';
  card.style.zIndex=String(100-Math.round(a*15));card.style.opacity=Math.max(0,1-.11*a-.22*Math.max(0,a-2))
 }
 for(const el of [...track.children])if(!seen.has(el))el.remove()
}
function animate(ts){
 raf=0;const delta=target-focus;focus+=delta*(1-Math.exp(-Math.min(40,ts-time)/74));time=ts;
 if(Math.abs(delta)<.002||reduced.matches)focus=target;else raf=requestAnimationFrame(animate);
 position()
}
function to(v){target=v;if(!raf){time=performance.now();raf=requestAnimationFrame(animate)}}
$('#prev').onclick=()=>to(target-1);$('#next').onclick=()=>to(target+1);
seek.oninput=()=>{cancelAnimationFrame(raf);raf=0;focus=target=+seek.value-1;position()};
stage.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;cancelAnimationFrame(raf);raf=0;drag={x:e.clientX,start:focus,last:e.clientX,at:e.timeStamp,v:0,j:e.target.closest('.card')?.dataset.place};stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(!drag||!e.isPrimary)return;drag.v=(drag.last-e.clientX)/Math.max(1,e.timeStamp-drag.at);drag.last=e.clientX;drag.at=e.timeStamp;focus=drag.start+(drag.x-e.clientX)/spacing;if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;position()})};
stage.onpointerup=e=>{if(!drag||!e.isPrimary)return;let dx=drag.x-e.clientX;
 if(Math.abs(dx)<7&&drag.j!==undefined){if(+drag.j===Math.round(focus))show('links');to(+drag.j)}
 else{const fling=e.timeStamp-drag.at<90?Math.max(-3,Math.min(3,drag.v*220/spacing)):0;to(Math.round(focus+(fling||Math.sign(dx)*Math.min(.32,Math.abs(dx)/120))))}drag=null};
stage.onpointercancel=()=>{drag=null;to(Math.round(focus))};
let wheelAt=0;
stage.addEventListener('wheel',e=>{if(e.ctrlKey||drawer.open)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(d)>5){e.preventDefault();if(Date.now()-wheelAt>330){wheelAt=Date.now();to(target+Math.sign(d))}}},{passive:false});
function star(p){
 if(pins[p.name])delete pins[p.name];else pins[p.name]=1;
 if(!save('pins',pins))notify('Saved in this tab only');
 $('#star').setAttribute('aria-pressed',!!pins[selected.name])
}
$('#star').onclick=()=>star(selected);
function notify(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',1800)}
function list(){
 const q=$('#query input').value.trim().toLowerCase();
 const matches=catalog.filter(p=>(mode!=='saved'||pins[p.name])&&[p.name,p.line,kind(p),...p.types.map(c=>cats[c])].join(' ').toLowerCase().includes(q)).sort((a,b)=>Number(!!pins[b.name])-Number(!!pins[a.name]));
 $('#content').innerHTML=matches.map(p=>'<div class="row"><button class="item" data-id="'+p.id+'">'+art(p)+'<span>'+esc(name(p))+'<small>'+esc(kind(p))+'</small></span></button><button data-pin="'+p.id+'" aria-label="Save '+esc(name(p))+'" aria-pressed="'+!!pins[p.name]+'">'+icon('star')+'</button></div>').join('')||'<p>'+(q?'No matching projects.':'Tap a star to save a project on this device.')+'</p>';
 all('[data-pin]').forEach(b=>b.onclick=()=>{star(catalog[b.dataset.pin-1]);list()});
 all('[data-id]').forEach(b=>b.onclick=()=>{const p=catalog[b.dataset.id-1];drawer.close();history.replaceState(null,'','#all');choose('all',projects.includes(p)?p:catalog[8]);show('links',p)})
}
function links(p){
 const rows=[...(p.url?[[p.id===23?'Open live app':p.id===7?'Client preview':p.id===41?'Explore Demo':'Open demo',p.url]]:[]),...(p.extra||[]),...(p.repo?[['Source code',p.repo]]:[]),...(p.id===9?catalog.slice(9,15).map(v=>[name(v),v.url]):[])];
 $('#content').innerHTML='<p>'+esc(p.line)+'</p>'+(p.note?'<p class="note">'+esc(p.note)+'</p>':'')+rows.map(([label,url])=>'<div class="row"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a><button aria-label="Copy '+esc(label)+'" class="copy">'+icon('copy')+'</button></div>').join('')+'<details><summary>Device notes</summary><small>Stored in this browser. Avoid saving passwords.</small><textarea aria-label="Device notes" rows="3"></textarea><button class="pill">Save note</button></details>';
 all('.copy').forEach(b=>b.onclick=async()=>{const u=b.previousElementSibling.href;try{await navigator.clipboard.writeText(u);b.textContent='Copied';setTimeout(()=>b.innerHTML=icon('copy'),1400)}catch{prompt('Copy link',u)}});
 $('textarea').value=notes[p.name]||'';
 $('details button').onclick=e=>{notes[p.name]=$('textarea').value;e.target.textContent=save('logins',notes)?'Saved':'Storage unavailable'}
}
function show(m,p=selected){
 mode=m;$('.top h2').textContent=m==='links'?name(p):m==='saved'?'Saved projects':'Project index';
 $('#query').hidden=m==='links';$('#query input').value='';
 if(m==='links')links(p);else list();drawer.showModal();$('#content').scrollTop=0;
 if(m==='search')$('#query input').focus();else $('.top button').focus()
}
for(const k of ['saved','index','search','links'])$('#'+k).onclick=()=>show(k);
$('#query input').oninput=list;$('.top button').onclick=()=>drawer.close();
drawer.onclick=e=>{if(e.target===drawer&&!document.elementFromPoint(e.clientX,e.clientY)?.closest('.row')){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close()}};
onkeydown=e=>{if(drawer.open||e.target===seek)return;if(e.key==='ArrowRight')to(target+1);if(e.key==='ArrowLeft')to(target-1);if(e.key==='/'){e.preventDefault();show('search')}};
onhashchange=()=>choose(location.hash.slice(1));choose(location.hash.slice(1));
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let last=-100,playing=0;
function silk(ts){
 playing=0;
 if(!reduced.matches&&!document.hidden&&!drawer.open)playing=requestAnimationFrame(silk);
 if((drag&&stage.clientWidth<600&&ts>0)||(ts-last<36&&ts>0))return;last=ts;
 const mobile=stage.clientWidth<600,w=canvas.width,h=canvas.height,t=(reduced.matches?0:ts*.00049)+focus*.62;
 ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
 for(let i=0;i<49;i+=mobile?2:1){
  let s=i/48,m=Math.sin(t+s*2),a=h*(.26+.085*m),b=h*(.78+.07*m);
  ctx.beginPath();if(mobile){
   ctx.moveTo(-w*.05,h*(.32+.2*s+.06*m));
   ctx.bezierCurveTo(w*.22,h*(-.23+s*.36+.13*m),w*.61,h*(1.42-s*.39),w*1.05,h*(.71-.24*s-.08*m))
  }else{
  ctx.moveTo(-w*.04,h*(.20+.20*s+.09*m));
  ctx.bezierCurveTo(w*.14,h*(1.08-s*.38),w*(.26+.038*m),h*(.1+s*.1),w*.5,h*(.48+.13*Math.sin(t+s*3)));
  ctx.bezierCurveTo(w*(.71+.055*Math.sin(t)),h*(1.04-s*.21),w*.79,h*(.02+s*.34),w*1.04,h*(.82-s*.19+.08*m));}
  ctx.lineWidth=i===0||i===48?1.65:1;ctx.strokeStyle=i%12===0?'rgba(255,85,20,.68)':'rgba(242,64,6,'+(.15+.27*(1-s))+')';ctx.stroke()
 }
}
function size(){cardW=0;let r=Math.min(canvas.clientWidth<600?1.25:1.65,devicePixelRatio);canvas.width=Math.round(canvas.clientWidth*r);canvas.height=Math.round(canvas.clientHeight*r);position();resume()}
function resume(){cancelAnimationFrame(playing);last=-100;silk(performance.now())}
window.addEventListener('resize',size);document.addEventListener('visibilitychange',resume);drawer.addEventListener('close',resume);reduced.addEventListener('change',resume);size()

function buildStack(){
 const box=$('#stack');if(!document.body.classList.contains('stacked')){box.replaceChildren();return}
 box.replaceChildren(...group.map((p,i)=>{
  const b=document.createElement('button');b.className='slab';b.style.top=(12+Math.min(i,5)*10)+'px'
  b.innerHTML=art(p)+'<span><strong>'+esc(name(p))+'</strong><small>'+esc(summary(p))+'</small></span>'
  b.onclick=()=>show('links',p);return b
 }))
}
function view(on){
 document.body.classList.toggle('stacked',on)
 const t=$('#mode');t.setAttribute('aria-pressed',on);t.textContent=on?'Wave view':'Stack view'
 save('view',{stack:on});buildStack();if(!on){scrollTo(0,0);size()}
}
$('#mode').onclick=()=>view(!document.body.classList.contains('stacked'));view(!!read('view').stack);
