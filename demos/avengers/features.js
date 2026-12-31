// changes asked by the owner, 31 Dec: swipe slides, birthdays, batch reminders, welcome, inbox, install
const PHOTOS=[0,1,2,3,4].map(n=>'slide-'+n+'.jpg') // one photo per batch goes here
paths.push('M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4','M12 3v12m-5-5 5 5 5-5M4 20h16')
const BELL=paths.length-2,DOWN=paths.length-1
const waUrl=(m,t)=>'https://wa.me/'+(m.sample?'':'91'+m.phone)+'?text='+encodeURIComponent(t)
const waLink=(m,t)=>'<a class="ghost wa" target="_blank" rel="noopener noreferrer" href="'+esc(waUrl(m,t))+'" aria-label="'+esc('WhatsApp '+m.name)+'">WhatsApp</a>'
const person=(m,line,msg,i)=>'<div class="row">'+avatar(m,i)+sub(m.name,line)+waLink(m,msg)+'</div>'
const first1=n=>n.split(' ')[0]

// birthdays: from two days before
function daysTo(dob){if(!dob)return 99;const t=new Date(today+'T12:00'),d=new Date(dob+'T12:00');d.setFullYear(t.getFullYear());if(d<t)d.setFullYear(t.getFullYear()+1);return Math.round((d-t)/864e5)}
const birthdays=()=>db.members.map((m,i)=>i).filter(i=>daysTo(member(i).dob)<=2).sort((a,b)=>daysTo(member(a).dob)-daysTo(member(b).dob))
const when=n=>n===0?'today':n===1?'tomorrow':'in 2 days'
const bdayMsg=m=>{const n=daysTo(m.dob);return (n?'Happy birthday in advance, ':'Happy birthday, ')+first1(m.name)+'! Wishing you a year full of dance and good health.'+(db.offer?' Our birthday gift to you: '+db.offer+'% off your next fee.':'')+' — '+brand}
const bdayRows=()=>birthdays().map(i=>person(member(i),'Birthday '+when(daysTo(member(i).dob)),bdayMsg(member(i)),i)).join('')
const offerForm=()=>'<form class="offer" data-form="offer"><label>Birthday offer, % off (leave empty for no offer)<input name="offer" type="number" min="1" max="100" inputmode="numeric" value="'+esc(db.offer||'')+'"></label><button class="ghost">Save offer</button></form>'

// enquiries
const welcomeMsg=l=>'Hi '+first1(l.name)+', welcome to '+brand+'! Thank you for asking about our '+classes[l.b]+' batch at '+times[l.b]+'. Come for a session and see how you like it.'
const followMsg=l=>'Hi '+first1(l.name)+', this is '+brand+'. Following up on your enquiry about '+classes[l.b]+' at '+times[l.b]+'. Would you like to join us this week?'

// batch reminder: WhatsApp opens one chat at a time
const batchMsg=(m,b)=>'Hi '+first1(m.name)+', a reminder: your '+classes[b]+' batch is at '+times[b]+' today. See you at '+brand+'!'
function batchSheet(b){
 const ids=db.members.map((m,i)=>i).filter(i=>member(i).b===b)
 show(classes[b]+' · '+times[b],btn('att:'+b,icon(3)+'Take attendance','primary')+'<p>WhatsApp opens one chat at a time. Tap each student to send.</p>'+(ids.map(i=>person(member(i),'Reminder ready',batchMsg(member(i),b),i)).join('')||empty))
}

// inbox
const inboxCount=()=>birthdays().length+follow().length+due().length
function inbox(){
 show('Notifications','<h3>Birthdays</h3>'+(bdayRows()||'<p class="empty">No birthdays in the next 2 days.</p>')+offerForm()+
 '<h3>Enquiries to follow up</h3>'+(follow().map(i=>person(lead(i),classes[lead(i).b]+' · '+date(lead(i).next),followMsg(lead(i)),i)).join('')||empty)+
 '<h3>Fee reminders</h3>'+(due().map(feeRow).join('')||empty))
}

// swipe slides
let touched=false
const home0=home
home=()=>{
 let h=home0()
  .replace(/<div class="slider">[\s\S]*?<\/div>/,'<div class="dots" aria-hidden="true">'+classes.map((c,i)=>'<i'+(i===hero?' class="on"':'')+'></i>').join('')+'</div><span class="sample">Sample photo</span>')
  .replace('<section class="hero">','<section class="hero" style="--ph:url('+PHOTOS[hero]+')" tabindex="0" role="group" aria-label="'+esc(classes[hero])+' batch, '+(hero+1)+' of 5. Swipe or use arrow keys">')
  // a batch row on Today opens that batch's students
  .replace(/class="row" data-do="att:(\d)"/g,'class="row" data-do="batch:$1"')
 const top=matchMedia('(display-mode: standalone)').matches?'':btn('install',icon(DOWN)+'Download / install app','ghost wide')
 const b=birthdays().length?'<section class="card bday"><div class="between"><h2>Birthdays '+pill(birthdays().length,'purple')+'</h2>'+btn('inbox','Offer '+icon(9))+'</div>'+bdayRows()+'</section>':''
 return top+h.replace('<section class="card">',b+'<section class="card">')
}
function slide(by){
 const old=$('.hero');if(!old||page!==0)return
 hero=(hero+by+5)%5
 const t=document.createElement('div');t.innerHTML=home()
 const fresh=t.querySelector('.hero'),had=document.activeElement===old
 old.replaceWith(fresh);if(had)fresh.focus({preventScroll:true})
}
let startX=null
addEventListener('pointerdown',e=>{if(e.target.closest('.hero')){touched=true;startX=e.target.closest('button')?null:e.clientX}})
addEventListener('pointerup',e=>{if(startX===null)return;const dx=e.clientX-startX;startX=null;if(Math.abs(dx)>40)slide(dx<0?1:-1)})
addEventListener('pointercancel',()=>startX=null)
addEventListener('keydown',e=>{if(e.target.classList?.contains('hero')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){touched=true;slide(e.key==='ArrowRight'?1:-1)}})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(!touched&&!modal.open&&!document.hidden)slide(1)},6000)

// admission: date of birth
const details0=details
details=(i,admission)=>{details0(i,admission);if(admission)modal.querySelector('[name=phone]').closest('label').insertAdjacentHTML('afterend',field('Date of birth','dob','','date','required max="'+today+'"'))}

// install
let offered=null
addEventListener('beforeinstallprompt',e=>{e.preventDefault();offered=e})
async function install(){
 if(offered){const p=offered;offered=null;p.prompt();await p.userChoice;return}
 show('Install the app',note('Android phone (Chrome): menu ⋮ then "Install app" or "Add to Home screen".\niPhone (Safari): the Share button, then "Add to Home Screen".\nLaptop (Chrome or Edge): the install icon at the right end of the address bar.'))
}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')

// header bell
$('.demo').insertAdjacentHTML('beforebegin','<button type="button" class="bell" data-do="inbox"></button>')
const render0=render
render=()=>{render0();const n=inboxCount();$('.bell').innerHTML=icon(BELL)+(n?'<b>'+n+'</b>':'');$('.bell').setAttribute('aria-label','Notifications, '+n)}

document.addEventListener('click',e=>{
 const node=e.target.closest('[data-do]');if(!node)return
 const [a,x]=node.dataset.do.split(':')
 if(a==='inbox')inbox()
 if(a==='batch')batchSheet(+x)
 if(a==='install')install()
})
document.addEventListener('submit',e=>{
 const f=e.target
 if(f.dataset.form==='offer'){const n=parseInt(new FormData(f).get('offer'));db.offer=n>=1&&n<=100?n:'';save();inbox();notify('Offer saved')}
 if(f.dataset.form==='lead:-1'){const l=db.leads[db.leads.length-1];share(l,welcomeMsg(l))}
})
render()
