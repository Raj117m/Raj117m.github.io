'use strict';
const {Evening,today,timed,clock,nameOf}=Clinic;
const main=document.querySelector('main'), nav=document.querySelector('nav'),motion=document.querySelector('#motion');
let e=new Evening(), calm=matchMedia('(prefers-reduced-motion: reduce)').matches, explain=false, more=false, notice='', route, closing;
const btn=(id,label,cls='')=>'<button class="'+cls+'" data-do="'+id+'">'+label+'</button>';
const img=(id,cls='')=>'<img class="'+cls+'" src="assets/'+id+'.webp" alt="">';
const change={Doctor:['He could not tell when he would get home.','One time, one name, one button.'],Reception:['Everyone arrived together and asked “how long?”','Mark short or long. The phone tells people when to come.'],Patient:['Come early and sit, or come late and lose the turn.','The turn is safe at home until the phone says go.']};
const fix=who=>'<dl class="fix"><div><dt>Before</dt><dd>'+change[who][0]+'</dd></div><div><dt>Now</dt><dd>'+change[who][1]+'</dd></div></dl>';
const board='<div class="board"><div class="evening"></div><div class="clinic"></div></div>';
const note=s=>explain?'<aside>'+s+'</aside>':'';
const tag=s=>'<small>'+s+'</small>';
const parts=['Problem','Cause','Solution','Result'];
const chapters=[
 ['First, an empty room.','Then, a crowd.','“I sit alone, then everyone comes at once. When will I get home?” This evening closes at 9:17, not 9:00.','Why does it happen?'],
 ['People have to guess','when to come.','Nobody can see how long the doctor will take. Some come late. Others come early to keep their turn. One 39-minute visit holds up the whole line.','Show the solution'],
 ['Wait at home.','Come when called.','Your turn is safe. About 17 minutes before it, your phone says “Leave now”. If the doctor runs late, the message waits too.','See the result'],
 ['Same 14 people.','21 minutes earlier.','No visit is shorter. The doctor finishes earlier because he spends less time alone. An example, not a promise.','Try the doctor’s screen']
];
function story(i){
 const [title,italic,desc,cta]=chapters[i];
 const rows=[['Closes',clock(today.close),clock(timed.close)],['Doctor alone','23 min','2 min'],['Average wait','43 min','11 min'],['Most waiting','8','2']];
 const table='<table><thead><tr><th></th><th>Today</th><th>Called in time</th></tr></thead><tbody>'+rows.map(([a,b,c])=>'<tr><td>'+a+'</td><td>'+b+'</td><td>'+c+'</td></tr>').join('')+'</tbody></table>';
 const jobs=[['home','Patient','leaves when told'],['bell','Reception','marks short or long'],['doctor','Doctor','taps “Next patient”']];
 return '<section class="story step'+i+'"><ol class="path">'+parts.map((p,k)=>'<li class="'+(k<i?'past':k===i?'here':'')+'">'+btn(k,p)+'</li>').join('')+'</ol>'+
 '<article><h1>'+title+' <em>'+italic+'</em></h1><p>'+desc+'</p></article>'+
 '<figure><div class="notes" aria-hidden="true"><span>Waiting room</span><span>With the doctor</span></div><div class="film"></div><p class="tally"><b></b> <span></span></p></figure>'+
 '<div class="actions">'+(i===3?table:i===2?'<ul class="jobs">'+jobs.map(([p,w,d])=>'<li>'+img(p)+'<b>'+w+'</b><span>'+d+'</span></li>').join('')+'</ul>':'')+
 '<div class="buttons">'+(i?btn(i-1,'←','prev'):'')+btn(i+1,cta+'　→','primary')+'</div>'+
 (i===2?'<details><summary>What if it goes wrong?</summary>If someone is late, the next two people go first and the turn is kept. If a message is missed, the doctor can still wait a few minutes. A very long visit can still delay people already on the way.</details>':btn('again','Play again','link again'))+'</div></section>'
}
function heading(label){
 return '<div class="heading">'+tag(label+' · '+clock(e.time))+btn('explain',explain?'Hide notes':'Explain','link')+'</div>'
}
function question(){
 const p=e.request;
 return '<div class="question"><h3>See '+p.name+' tonight and finish at '+clock(e.proposal)+' instead of '+clock(e.close)+'?</h3>'+
 note('This visit would take you past 9 pm. Everyone already booked keeps their place.')+
 '<div class="buttons">'+btn('yes','Yes','primary')+btn('tomorrow','Tomorrow')+'</div></div>'
}
function doctor(){
 if(e.done)return '<section class="panel">'+heading('Evening complete')+'<div class="finish">'+tag('Closed at')+'<h2>'+clock(e.time)+'</h2>'+note('Your actual finish after all '+e.seen.length+' visits.')+'</div>'+board+
 row('Doctor alone',e.idle+' min','Time the clinic was open without a patient in the chair.')+
 row('Average wait',e.average+' min','From arrival to entering your room, averaged over all visits.')+'<p>'+e.seen.length+' visits completed'+(e.deferred.length?' · '+e.deferred.length+' for tomorrow':'')+'</p></section>';
 const ready=e.line.find(p=>p.here), first=ready||e.line[0];
 return '<section class="panel doctor">'+heading('Doctor')+fix('Doctor')+
 '<div class="finish">'+tag('Expected finish tonight')+'<h2 id="estimate">'+clock(e.close)+'</h2>'+note('This adds the remaining visits to the time now. It changes when a visit runs over or you accept someone extra.')+'</div>'+board+
 row('With you',e.current?.name||'Nobody','Tap Next patient when this visit ends. Take the time you need.')+
 row('Next outside',ready?ready.name+' · Ready':first?first.name+' · Not here':'No one left','An arrival tells you whether you can carry straight on. If two people are ready, new calls wait.')+
 (e.request?question():'<p class="quiet">'+(notice||'Nothing needs your answer.')+'</p>'+note('Only an extra visit that would take you past 9 pm needs a decision.'))+
 (e.current||first?btn('next',!e.current?'Wait for arrival':e.line.length?'Next patient　→':'Finish visit',e.request?'wide':'primary wide'):'')+'</section>'
}
function row(label,value,why){return '<div class="row"><div>'+label+'</div><b>'+value+'</b>'+note(why)+'</div>'}
function reception(){
 
 return '<section class="panel">'+heading('Reception')+fix('Reception')+
 (e.request?'<h3>'+e.request.name+' needs the doctor’s answer.</h3>'+btn(4,'Ask doctor →','primary'):e.done?'<h3>Clinic closed</h3>':'<h3>Book '+nameOf(e.next)+'</h3><div class="buttons">'+btn('short','Short · 8 min','primary')+btn('long','Long · 40 min')+'</div>'+note('Pick a rough length. The clinic checks with the doctor before adding a visit past 9 pm.'))+
 '<p class="quiet">'+(notice||'Expected finish · '+clock(e.close))+'</p>'+board+tag('Next in line')+
 e.line.slice(0,more?undefined:3).map(q=>'<div class="person">'+img('bottle')+'<div><b>'+q.name+'</b> · '+clock(q.start)+'<br>'+(q.here?'Ready outside':q.called!==null?'Called at '+clock(q.called):'At home')+(q.late?' · Moved back':'')+'</div>'+(!q.here?btn('arrive'+q.id,'Arrived'):'')+'</div>').join('')+
 (e.line.length>3?btn('more',more?'Show fewer':'Show all '+e.line.length,'link'):'')+note('Tap Arrived when someone walks in. In this example, check-ins also happen automatically as time advances.')+'</section>'
}
function patient(){
 const q=e.line.find(p=>p.id===4),withDoc=e.current?.id===4;
 const called=q&&q.called!==null&&!q.here;
 return '<section class="panel patient">'+heading('Asha · Turn 04')+fix('Patient')+'<div class="walk"></div>'+'<h3>'+(withDoc?'Your turn':!q?'Visit complete':q.here?'You’re checked in':called?'Leave now':'Wait at home')+'</h3>'+
 (q?'<p>Your turn is around <b>'+clock(q.start)+'</b>.</p><p>'+(q.late?(q.moved===2?'Two people go ahead. ':'')+'Your place is saved. ':'')+(q.here?'Please wait outside the doctor’s room.':called?'Head to Saanjh Clinic. Your place is saved.':'We’ll tell you when to leave. Coming early won’t move you up.')+'</p>'+note('We aim to give you 17 minutes. A long visit or a missed message can still mean a wait.')+
 (!q.here&&!called?btn('alert','Preview my message','primary'):'')+
 (!q.here&&!q.late?btn('late','I’ll be late','link'):''):'<p>'+ (withDoc?'Please go in.':'Thank you, Asha.')+'</p>')+'</section>'
}
function practice(i){
 const d=i===4;
 return '<div class="practice">'+[doctor,reception,patient][i-4]()+
 '<footer>'+tag('Try the example')+'<div class="tools">'+(!e.done?
 (d&&!e.request?btn('extra','Extra patient'):'')+(e.current?btn('over','Visit runs 5 min over'):'')+btn('advance','Skip 5 min')+(!e.request?btn('end','See closing summary'):''):'')+
 btn('reset','Start over')+'</div><p>Fictional visits · No messages sent · <a href="inside.html">What’s inside</a></p></footer></div>'
}
function render(page=false,previous){
 document.body.classList.toggle('calm',calm);
 motion.textContent=calm?'Motion off':'Motion on';
 motion.setAttribute('aria-pressed',String(!calm));
 nav.innerHTML=['Story','Doctor','Reception','Patient'].map((n,i)=>btn([0,4,5,6][i],n,(route<4?0:route===7?1:route-3)===i?'active':'')).join('');
 if(route===7){
   const active=e;
   e=Object.assign(new Evening(),structuredClone(active));
   while(e.current||e.line.length)e.finish();
   main.innerHTML=e.request?'<div class="panel">Answer the extra request first. '+btn(4,'Doctor')+'</div>':
     '<div class="practice">'+doctor()+'<footer>'+tag('Example preview')+'<p>If the remaining visits go as planned.</p>'+btn('return','Back to the evening')+'</footer></div>';
   closing=e;e=active;
 }else main.innerHTML=route<4?story(route):practice(route);
 // Pictures and movement go in after the words.
 const $=s=>main.querySelector(s); Stage.calm=calm;
 if($('.film'))Stage.story(route,$('.film'),$('.tally'),calm);
 const shown=route===7&&$('.board')?closing:e;
 if($('.evening'))Stage.evening(shown,$('.evening'));
 if($('.clinic'))Stage.clinic(shown,$('.clinic'));
 if($('.walk'))Stage.walk(e,e.line.find(p=>p.id===4),$('.walk'));
 document.querySelector('.prev')?.setAttribute('aria-label','Previous chapter');
 if(page){
   scrollTo(0,0);
   if(!calm)main.querySelectorAll('article,.actions,.panel>*:not(.board),footer').forEach((n,k)=>n.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:520,delay:Math.min(k*45,220),easing:'cubic-bezier(.22,.8,.24,1)',fill:'backwards'}));
 }
 if(!calm&&previous!==undefined&&previous!==e.close&&route===4){
   const el=document.querySelector('#estimate'),target=e.close;
   if(!el)return;
   const start=performance.now();
   function count(now){
     const u=Math.min(1,(now-start)/750);
     el.textContent=clock(Math.round(previous+(target-previous)*(1-(1-u)**3)));
     if(u<1&&el.isConnected)requestAnimationFrame(count)
   }
   requestAnimationFrame(count)
 }
 if(!calm&&route===3){
   const cell=document.querySelector('tbody td:last-child'),start=performance.now();
   function roll(now){
     const u=Math.min(1,(now-start)/1500);
     cell.textContent=clock(Math.round(today.close-(today.close-timed.close)*u));
     if(u<1&&cell.isConnected)requestAnimationFrame(roll)
   }
   requestAnimationFrame(roll)
 }
}
function show(){
 route=Number(location.hash.slice(1));
 if(!Number.isInteger(route)||route<0||route>7)route=0;
 more=false;notice='';render(true)
}
window.addEventListener('hashchange',show);
motion.onclick=()=>{calm=!calm;render()};
document.addEventListener('click',event=>{
 const id=event.target.closest('[data-do]')?.dataset.do;
 if(!id)return;
 if(!isNaN(+id)){location.hash=id;return}
 const before=e.close,asha=e.line.find(p=>p.id===4);
 if(!['more','explain'].includes(id))notice='';
 switch(id){
 case 'explain':explain=!explain;break;
 case 'reset':e=new Evening();Stage.forget();more=false;break;
 case 'again':render();return;
 case 'next':e.finish();break;
 case 'advance':e.advance(5);break;
 case 'over':e.extend();break;
 case 'end':history.pushState({preview:true},'','#7');show();return;
 case 'return':if(history.state?.preview)history.back();else location.hash='4';return;
 case 'more':more=!more;break;
 case 'alert':while(asha.called===null&&e.line.includes(asha))e.advance(1);break;
 case 'late':e.late(asha);break;
 case 'short':case 'long':case 'extra':e.book(id==='long');break;
 case 'yes':case 'tomorrow':{
   const p=e.request;
   e.decide(id==='yes');
   notice='<span class="decision">'+img('bottle')+'<span>'+(id==='yes'?p.name+' added · '+clock(p.start)+' to '+clock(p.end):p.name+' moved to tomorrow. Tonight stays at '+clock(e.close)+'.')+'</span></span>';
   break;
 }
 default:if(id.startsWith('arrive')){
   const p=e.line.find(p=>p.id===Number(id.slice(6)));
   p.arrival=e.time;p.called??=e.time;e.sync();
 }
 }
 render(false,before);
 if((id==='yes'||id==='tomorrow')&&!calm){
   document.querySelector('.quiet')?.animate([{transform:'translateX(-16px)',opacity:0},{transform:'none',opacity:1}],{duration:550,easing:'ease-out'})
 }
});
const loaded=[...document.querySelectorAll('.wood,#vial')].map(m=>m.decode().catch(()=>{}));
Promise.all([...loaded,document.fonts.load('700 20px DM'),document.fonts.load('20px F')]).then(show);
