(function(){
const {h,rupees,num}=ui, R=logic.RULES;
const lotus='M12 21C5.8 15 7.5 7 12 2c4.5 5 6.2 13 0 19ZM12 21C5 20 2.5 14 2 7c6 2 9 6 10 14Zm0 0C19 20 21.5 14 22 7c-6 2-9 6-10 14ZM1 15Q4 22 12 21Q20 22 23 15';
const symbols={
lotus,
wallet:'M20 9V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V7m18 5h-5a2 2 0 1 0 0 4h5M16 14h.1',
whatsapp:'M3.7 17a9.6 9.6 0 1 1 3.6 3.4l-5 1.3z M8.5 7c.5-.2.9.1 1.1.6l.8 2c.2.4-.4.9-1 1.6q1.3 2.5 3.9 3.3l1-1.1q.3-.4.9-.2l2 1q.6.3.2 1.4c-.5 1.3-2.2 1.8-3.6 1.3-2.9-.9-6.5-4.3-7-7.1C6.6 8.4 7.6 7 8.5 7Z',
gift:'M2 9h20v4H2z M4 13v8h16v-8M12 9v12M12 9c-12 0-6-12.5 0 0Zm0 0c12 0 6-12.5 0 0Z',
bag:'M4.5 7h15l1.5 14H3z M8 10V6a4 4 0 0 1 8 0v4M12 11q0 4-4 4 4 0 4 4 0-4 4-4-4 0-4-4Z',
star:'M12 1Q13 11 22 12Q13 13 12 23Q11 13 2 12Q11 11 12 1Z',
ticket:'M2 6h20v4a2 2 0 1 0 0 4v4H2v-4a2 2 0 1 0 0-4zM16 6v2m0 3v2m0 3v2M9 9q0 3-3 3 3 0 3 3 0-3 3-3-3 0-3-3Z',
menu:'M3 8h18M3 16h18',close:'M5 5l14 14M5 19 19 5',down:'M5 9l7 7 7-7',
crown:'M4 18 2 6l6 5 4-8 4 8 6-5-2 12zM5 21h14',
bloom:'M12 12C-1 0 25 0 12 12C24-1 24 25 12 12C25 24-1 24 12 12C0 25 0-1 12 12Z',
waves:'M4 9q2 3 0 6M8 6q4 6 0 12M12 4q6 8 0 16M16 2q7.5 10 0 20'};
function art(key){
 const s=ui.icon('home');s.firstChild.setAttribute('d',symbols[key]);s.classList.add('ico-'+key);return s;
}
const spark=()=>h('span',{class:'spark'},art('star'));
const brand=()=>h('span',{class:'signature'},art('lotus'),'Monisha Sarage');
const header=document.querySelector('.demo'),app=document.body.dataset.app;
const dest=app==='owner'?'#owner':'#rewards';
const menu=h('nav',{id:'routes','aria-label':'Main menu'},h('a',{href:'#rewards'},'Rewards'),h('a',{href:'#inside'},'What’s inside'),h('a',{href:'#owner'},'Owner dashboard'),h('a',{href:'#help'},'Help & terms'));
const toggle=h('button',{type:'button','aria-controls':'routes','aria-expanded':'false','aria-label':'Menu',class:'toggle'},art('menu'),art('close'));
function set(open){header.classList.toggle('opened',open);toggle.setAttribute('aria-expanded',String(open))}
toggle.onclick=()=>set(!header.classList.contains('opened'));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))set(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('opened')){set(false);toggle.focus()}});
header.replaceChildren(app?h('p',{class:'demo-note'},'Demo with made-up people, not official'):'',h('div',{class:'mast'},h('a',{class:'word',href:dest},brand()),!app&&menu,
 h('a',{class:'walletLink',href:app?'#help':'#member'},!app&&art('wallet'),app?'Help & terms':'My wallet'),!app&&toggle));
function pass(){
 const face=h('div',{class:'pass'},h('img',{src:'img/bloom.svg',class:'etch',alt:''}),brand(),
 h('span',{class:'inscription'},'Members’ ',h('i',{},'Circle')),h('span',{class:'serial'},'MS REWARDS'),art('waves'),h('div',{class:'gloss'}));
 const stage=h('div',{class:'stage','aria-hidden':'true'},h('div',{class:'float'},face),spark(),spark(),spark());
 stage.onpointermove=e=>{
  if(e.pointerType!=='mouse'||ui.reduced())return;
  const {left,top,width,height}=stage.getBoundingClientRect();
  face.style.transform='rotateX('+((.5-(e.clientY-top)/height)*14)+'deg) rotateY('+(((e.clientX-left)/width-.5)*18)+'deg)';
 };
 stage.onpointerleave=()=>face.style.transform='';
 return stage;
}
const heading=(a,b)=>h('h2',{class:'circleHeading'},spark(),h('span',{},a+' ',h('i',{},b)),spark());
function calculator(){
 const bill=h('input',{type:'range',id:'bill',min:100,max:10000,step:100,value:2500});
 const value=h('output',{for:'bill'}),earned=h('b',{}),saving=h('b',{}),due=h('b',{});
 const balance=h('select',{id:'available'},[...new Set([R.welcome,...logic.LADDER])].sort((a,b)=>a-b).map(x=>h('option',{value:x,selected:x===R.welcome},num(x)+' points')));
 function update(){
   const total=Number(bill.value)*100,credit=logic.creditPaise(logic.maxRedeem(+balance.value,total));
   value.textContent=rupees(total);earned.textContent='+'+num(logic.purchasePoints(total-credit))+' pts';
   saving.textContent=rupees(credit);due.textContent=rupees(total-credit);
   bill.style.setProperty('--at',((bill.value-100)/9900*100)+'%');
 }
 bill.oninput=balance.onchange=update;update();
 return h('section',{class:'rewardCalc'},
  h('div',{},h('span',{class:'eyebrow'},'MS Rewards'),h('h2',{},'Try your ',h('i',{},'points')),
   h('p',{},'Use at least '+R.minRedeem+' points to cover up to '+R.maxRedeemPct+'% of your bill. You earn new points on the amount you pay.')),
  h('div',{class:'receipt'},h('div',{},h('label',{for:'bill'},'Your bill'),value),bill,
   h('div',{},h('label',{for:'available'},'Your balance'),balance),
   h('div',{},'You save',saving),h('div',{},'Points earned',earned),h('div',{'aria-live':'polite'},'You pay',due)));
}
let observer;
ui.views.rewards=function(invite){
 const by=invite&&storageAdapter.query('members',m=>people.inviteCode(m)===invite)[0];
 const join=()=>h('a',{class:'btn join',href:ui.wa('Hello, I would like to join MS Rewards.'+(by?' My friend’s code is '+invite+'.':'')+' (Demo message)'),target:'_blank',rel:'noopener'},art('whatsapp'),'Join on WhatsApp');
 const steps=h('section',{class:'journey',tabindex:'-1'},heading('How it','works'),h('div',{class:'steps'},
   [['gift','Join the circle','Get '+num(R.welcome)+' welcome points when you join on WhatsApp.'],
    ['bag','Earn points','Collect '+R.pointsPer100+' points for every ₹100 you spend online or at the salon.'],
    ['ticket','Redeem rewards','Turn '+num(R.minRedeem)+' points into '+rupees(logic.creditPaise(R.minRedeem))+' off your next purchase.']].map(([key,title,line])=>h('article',{},h('div',{class:'emblem'},art(key),spark()),h('h3',{},title),h('p',{},line)))));
 const ways=programme.acts().filter(a=>a.slug!=='purchase').sort((a,b)=>(+b.pts||0)-(+a.pts||0));
 ways.unshift({title:'Invite a friend',pts:R.referralReg+R.referralBuy,group:'Community',how:'Earn '+R.referralReg+' points when a friend joins and '+R.referralBuy+' more after their first purchase above '+rupees(R.referralMinPaise)+'.'});
 const lists=h('div',{class:'opportunities'});
 const tabs=h('div',{class:'filters',role:'group','aria-label':'Activity category'});
 function select(group){
  [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===group)));
  lists.replaceChildren(...ways.filter(a=>group==='All'||group===a.group).map(a=>
    h('details',{},h('summary',{},art(({Community:'bloom',Create:'star',You:'lotus',Play:'ticket',Shop:'bag'})[a.group]||'gift'),h('span',{},a.title),h('b',{},typeof a.pts==='number'?'+'+num(a.pts):a.pts),art('down')),h('p',{},a.how||'See your wallet for this activity’s details.'))));
 }
 for(const group of new Set(['All',...ways.map(a=>a.group)]))tabs.append(h('button',{type:'button',onclick:()=>select(group)},group));
 select('All');
 const welcome=h('section',{class:'silk'},h('div',{class:'heroInner'},
  h('div',{class:'pitch'},h('div',{class:'eyebrow'},spark(),'MS Rewards'),
   h('h1',{},'Members’',h('i',{},'Circle',spark())),
   by&&h('p',{},by.name.split(' ')[0]+' invited you.'),
   h('p',{},'Start with ',h('strong',{},num(R.welcome)+' points'),' worth ',h('strong',{},rupees(logic.creditPaise(R.welcome))),'. Earn more with every salon visit and online order.'),
   h('div',{class:'heroActions'},join(),h('button',{class:'see',onclick:()=>{steps.focus({preventScroll:true});steps.scrollIntoView({behavior:ui.reduced()?'instant':'smooth'})}},'How it works',art('down')))),pass()));
 const page=h('div',{class:'circle'},welcome,steps,calculator(),
   h('section',{class:'earnMore'},heading('More ways to','earn'),tabs,lists),
   h('footer',{class:'end'},brand(),join(),h('a',{href:'#help'},'Help & terms'),
    h('small',{},'Points expire after '+R.expiryDays+' days and have no cash value. Likes and follows don’t earn points.'),
    h('small',{},'An ATOMZ concept demo. This is not an official Monisha Sarage programme.')));
 if(observer)observer.disconnect();
 if('IntersectionObserver' in window){
  observer=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.target===welcome){welcome.classList.toggle('paused',!e.isIntersecting);return}
   if(e.isIntersecting){
    if(!ui.reduced() && e.boundingClientRect.top>0)e.target.classList.add('stepReveal');
    observer.unobserve(e.target);
   }
  }));
  page.querySelectorAll('article').forEach((el,i)=>{el.style.animationDelay=(i*65)+'ms';observer.observe(el)});
  observer.observe(page.querySelector('.rewardCalc'));
  observer.observe(welcome);
 }
 return page;
};
ui.insignia=art;
})();
