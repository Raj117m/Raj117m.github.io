const $=s=>document.querySelector(s),modal=$('dialog'),main=$('main'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths=[
'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
'M4 18 3 22l6-3h9a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v9ZM8 9h8M8 13h5',
'M3 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2M10 3a4 4 0 1 0 .01 8A4 4 0 0 0 10 3M17 4q5 3 0 6m2 5q3 1 3 5',
'M8 4H4v17h16V4h-4M9 2h6v5H9ZM8 14l3 3 5-6',
'M6 4h13M6 9h13M7 4h3a5 5 0 0 1 0 10H7l8 7',
'M12 2l3 6.4 7 1-5 5 1 7L12 18l-6 3.4 1-7-5-5 7-1Z',
'M12 5v14M5 12h14','M9 6l6 6-6 6','M15 6l-6 6 6 6','M5 12h14m-6-6 6 6-6 6',
'M12 2a10 10 0 1 0 .01 20A10 10 0 0 0 12 2M12 6v6l4 2',
'M6 6l12 12M18 6 6 18','M3 13h4l3-9 4 16 3-9h4',
'M9 17V6l11-3v12M9 17a3 3 0 1 0-6 1 3 3 0 0 0 6-1M20 15a3 3 0 1 0-6 1 3 3 0 0 0 6-1',
'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
'M12 2 10 9 3 12l7 2 2 8 3-8 6-2-6-3Z',
'M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-7 2v4']
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>'
const btn=(a,t,c='link',l='')=>'<button type="button" class="'+c+'" data-do="'+a+'" aria-label="'+esc(l||t.replace(/<[^>]*>/g,''))+'">'+t+'</button>'
const pages=['Today','Enquiries','Members','Attendance','Fees','Ratings'],classes=['Dance Fitness','Kids Freestyle','Hip Hop','Bollywood','Strength'],times=['7:00 AM','5:00 PM','6:00 PM','7:00 PM','8:00 PM'],rates=[1600,1200,1800,1500,2000],brand='Avengers Dance n Fitness Studio'
const day=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},today=day(),date=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),money=v=>'₹'+Number(v).toLocaleString('en-IN')
function seed(){
let members=[],payments=[],leads=[],roll={}
const first='Aditi Rohan Nisha Yash Anaya Aarav Isha Dev Kiara Sahil Meera Arjun Tara Veer Riya Kabir'.split(' '),last='Desai Shah Patil Joshi Rao Singh Kapoor Nair Verma Jain Kale Sen'.split(' ')
for(let i=0;i<48;i++){
let b=i%5,fee=rates[b]
members.push({name:first[i%16]+' '+last[(i*5+Math.floor(i/16))%12],b,phone:'00000000'+(10+i),fee,joined:day(-36),dob:'2004'+day({3:0,12:1,20:2}[i]??40+i*6).slice(4),due:day(i<8?-i:4),sample:true})
if(i>=8)payments.push({id:i,amount:fee,mode:['UPI','Cash'][i%2],date:day(i<14?0:-1-i%7)})
if(b<2)roll[today+'-'+b]={...roll[today+'-'+b],[i]:i>4}
}
;['Sanya Mehta','Vivaan Kulkarni','Neha Iyer','Rishi Shah','Diya Naik','Krish Gupta','Simran Kaur'].forEach((name,i)=>leads.push({name,phone:'000000000'+i,b:(i+2)%5,sample:true,stage:['Trial booked','New','Contacted'][i%3],next:day(Math.max(0,i-2)),notes:['Check in after trial','Asked about timings','Discuss monthly plan'][i%3]}))
return {members,payments,leads,roll,url:''}}
const key='avengers-local-2'
let db,blocked=false
try{db=JSON.parse(localStorage.getItem(key))}catch{blocked=true}
db??=seed()
let page=0,tab=0,batch=2,hero=2,selected=today,timer
const notify=t=>{clearTimeout(timer);$('aside').textContent=t;timer=setTimeout(()=>$('aside').textContent='',2700)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{blocked=true}modal.close();render()}
const member=i=>db.members[i],lead=i=>db.leads[i],paid=i=>db.payments.reduce((n,r)=>n+(r.id===i?r.amount:0),0),balance=i=>member(i).fee-paid(i),roster=b=>db.members.map((m,i)=>i).filter(i=>member(i).b===b&&member(i).joined<=selected),due=()=>db.members.map((m,i)=>i).filter(i=>balance(i)>0),active=()=>db.leads.map((m,i)=>i).filter(i=>!lead(i).closed).sort((a,b)=>lead(a).next.localeCompare(lead(b).next)),follow=()=>active().filter(i=>lead(i).next<=today)
const sum=arr=>arr.reduce((a,b)=>a+b,0),empty='<p class="empty">Nothing here yet.</p>',sub=(t,s)=>'<div class="grow"><b>'+esc(t)+'</b><small>'+esc(s)+'</small></div>',avatar=(m,i)=>'<span class="badge avatar b'+i%4+'">'+esc(m.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())+'</span>',pill=(t,c='')=>'<span class="pill '+c+'">'+esc(t)+'</span>'
function leadRow(i){let m=lead(i);return btn('lead:'+i,avatar(m,i)+sub(m.name,classes[m.b]+' · '+(page===0?m.notes:date(m.next)))+pill(m.stage,m.stage==='New'?'purple':'')+icon(7),'row')}
function home(){
const b=hero,n=db.members.filter(m=>m.b===b&&m.joined<=today).length
return `<div class="grid"><section class="hero"><div class="tag">${b===2?'UP NEXT':'TODAY’S BATCH'}</div><h2>${classes[b]}</h2><div class="meta">${icon(10)}${times[b]} <span>•</span> ${icon(2)}${n} members</div>
${btn('att:'+b,icon(3)+'Take attendance'+icon(9),'light')}
<div class="slider">${btn('slide:-1',icon(8),'','Previous batch')+btn('slide:1',icon(7),'','Next batch')}</div></section>
<section class="card"><div class="between"><h2>Studio overview</h2>${pill('Today','purple')}</div><div class="stats">${[
['Members',db.members.length,2,'go:2'],['Collected',money(sum(db.payments.filter(p=>p.date===today).map(p=>p.amount))),4,'go:4:1'],['Pending fees',money(sum(due().map(balance))),10,'go:4'],['Open enquiries',active().length,1,'go:1']].map(([t,v,i,a])=>btn(a,'<span>'+icon(i)+t+'</span><strong>'+v+'</strong>','')).join('')}</div></section>
<section class="card"><div class="between"><h2>Today’s batches</h2>${btn('go:3','Attendance '+icon(9))}</div>${classes.map((t,i)=>{
let r=db.roll[today+'-'+i],count=db.members.filter(m=>m.b===i&&m.joined<=today).length
return btn('att:'+i,'<span class="time">'+times[i]+'</span><span class="badge b'+i%4+'">'+icon([12,15,13,13,14][i])+'</span>'+sub(t,count+' members')+pill(r?Object.values(r).filter(Boolean).length+' present':i===2?'Up next':i<2?'Unmarked':'Later',r?'green':i===2?'purple':'')+icon(7),'row')
}).join('')}</section>
<section class="card"><div class="between"><h2>Follow-ups ${pill(follow().length,'purple')}</h2>${btn('go:1:1','View all '+icon(9))}</div>${follow().map(leadRow).join('')||'<p class="empty">All caught up for today.</p>'}<div class="between"><h2>Fee reminders</h2>${btn('go:4','View all '+icon(9))}</div>${due().slice(0,2).map(feeRow).join('')||empty}</section></div>`}
const tabs=names=>'<div class="tabs">'+names.map((t,i)=>btn('tab:'+i,t,i===tab?'current':'')).join('')+'</div>'
function feeRow(i){let m=member(i);return btn('pay:'+i,avatar(m,i)+sub(m.name,classes[m.b]+' · Due '+date(m.due))+pill(money(balance(i)),'purple')+icon(7),'row')}
function list(){
if(page===1)return tabs(['Open','Due now','Closed'])+(([active(),follow(),db.leads.map((m,i)=>i).filter(i=>lead(i).closed)][tab]).map(leadRow).join('')||empty)
if(page===4)return tabs(['Pending · '+money(sum(due().map(balance))),'Receipts · '+db.payments.length])+((tab?db.payments.map((p,i)=>btn('receipt:'+i,avatar(member(p.id),p.id)+sub(member(p.id).name,'#'+(1001+i)+' · '+date(p.date)+' · '+p.mode)+money(p.amount)+icon(7),'row')).reverse():due().map(feeRow)).join('')||empty)
return (page===5?'<div class="note">Invite members to leave an honest Google review. '+(db.url?'Review link ready.':'Add the studio’s review link before sharing.')+'</div>'+btn('settings','Review link settings '+icon(9)):'')+'<input type="search" placeholder="Search by name, phone or batch" aria-label="Search members">'+db.members.map((m,i)=>btn((page===2?'member:':'review:')+i,avatar(m,i)+sub(m.name,classes[m.b]+' · '+m.phone)+pill(page===2?(balance(i)?money(balance(i))+' left':'Paid'):(m.request?'Asked '+date(m.request):'Invite'),(page===2?!balance(i):m.request)?'green':'purple')+icon(7),'row')).reverse().join('')+'<p id="none" hidden>No matches</p>'
}
function attendance(){
let ids=roster(batch),r=db.roll[selected+'-'+batch]||{}
return '<form id="roll"><div class="between"><label class="grow">Batch<select id="batch">'+options(classes,batch,true)+'</select></label><label class="grow">Date<input id="date" type="date" value="'+selected+'" max="'+today+'"></label></div><div class="between"><b id="count"></b>'+btn('all','Toggle all')+'</div>'+ids.map(i=>'<label class="row">'+avatar(member(i),i)+sub(member(i).name,i in r?(r[i]?'Saved as present':'Saved as absent'):'Unmarked')+'<input type="checkbox" name="'+i+'" '+(r[i]?'checked':'')+'></label>').join('')+(ids.length?'<p>Unchecked members will be saved as absent.</p><div class="actions"><button class="primary">Save attendance</button></div>':empty)+'</form>'
}
function count(){if($('#count'))$('#count').textContent=document.querySelectorAll('#roll :checked:not(option)').length+' / '+roster(batch).length+' present'}
function render(){
$('nav').innerHTML=pages.map((t,i)=>btn('go:'+i,icon(i)+t,page===i?'current':'')).join('')
main.innerHTML=(blocked?'<p>Storage unavailable. Changes last only this session.</p>':'')+'<div class="heading"><div><h1>'+pages[page]+'</h1><p>'+[new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})+' · 5:45 pm',follow().length+' follow-ups due',db.members.length+' studio members','Select everyone present','Demo billing cycle','Google review requests'][page]+'</p></div>'+btn(['add','new','admit','add','collect','settings'][page],icon(page===5?16:6)+['Add new','Enquiry','Admission','Add new','Collect','Settings'][page],'primary')+'</div>'+(page===0?home():'<section class="card">'+(page===3?attendance():list())+'</section>')
count()}
function go(p,t=0){page=p;tab=t;modal.close();render();window.scrollTo(0,0)}
function show(t,body){
modal.innerHTML='<div class="between"><h2>'+esc(t)+'</h2>'+btn('close',icon(11),'round','Close')+'</div>'+body
if(!modal.open)modal.showModal()
modal.scrollTop=0}
const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>',note=t=>'<div class="note">'+esc(t)+'</div>',options=(arr,v,num=false)=>arr.map((s,i)=>'<option value="'+esc(num?i:s)+'" '+((num?i:s)==v?'selected':'')+'>'+esc(s)+'</option>').join(''),field=(label,k,v='',type='text',attr='required')=>'<label>'+label+'<input name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+attr+'></label>',select=(label,k,arr,v,num=false)=>'<label>'+label+'<select name="'+k+'">'+options(arr,v,num)+'</select></label>',form=(a,body,t)=>'<form class="stack" data-form="'+a+'">'+body+'<button class="primary">'+t+'</button></form>'
function details(i,admission){
let m=lead(i)||{},b=m.b??2
show(admission?'Admission form':i>=0?'Update enquiry':'New enquiry',form((admission?'admit':'lead')+':'+i,
field('Full name','name',m.name,'text','required maxlength="50" pattern=".*\\S.*"')+field('WhatsApp number (+91)','phone',m.phone,'tel','required inputmode="numeric" pattern="[0-9]{10}" title="Enter 10 digits"')+select('Batch','b',classes.map((c,j)=>c+' · '+times[j]),b,true)+
(admission?field('Joining date','joined',today,'date','required max="'+today+'"')+field('Guardian / emergency contact (optional)','contact','','text','maxlength="70"')+field('Monthly fee (₹)','fee',rates[b],'number','min="1" max="999999" required')+field('Fee due date','due',today,'date'):
select('Status','stage',['New','Contacted','Trial booked'],m.stage)+field('Next follow-up','next',m.next||today,'date'))+field('Notes (optional)','notes',m.notes,'text','maxlength="150"'),admission?'Admit member':'Save enquiry'))}
function profile(i){
let m=member(i)
show(m.name,note(classes[m.b]+' · '+times[m.b]+'\n+91 '+m.phone+'\nJoined '+date(m.joined)+(m.contact?'\nContact: '+m.contact:'')+'\nMonthly fee '+money(m.fee)+' · Paid '+money(paid(i))+'\nBalance '+money(balance(i))+(m.notes?'\n'+m.notes:''))+actions(balance(i)?btn('pay:'+i,'Collect or remind','primary'):'',btn('review:'+i,'Google review','ghost'))+db.payments.map((r,j)=>r.id===i?btn('receipt:'+j,sub('Receipt #'+(1001+j),date(r.date))+money(r.amount)+icon(7),'row'):'').join(''))}
function share(m,msg,extra=''){
let url='https://wa.me/'+(m.sample?'':'91'+m.phone)+'?text='+encodeURIComponent(msg)
show('WhatsApp preview',note(msg)+'<p>'+(m.sample?'Sample number. Choose your own test chat in WhatsApp.':'Recipient +91 '+esc(m.phone))+ ' You decide whether to send.</p>'+actions('<a class="primary" target="_blank" rel="noopener noreferrer" href="'+url+'">Open WhatsApp '+icon(9)+'</a>',extra))}
function receipt(j,send=false){
let r=db.payments[j],m=member(r.id),msg=brand+'\nDEMO RECEIPT #'+(1001+j)+'\n'+date(r.date)+'\n\n'+m.name+' · '+classes[m.b]+'\nFee for '+new Date(m.due+'T12:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'})+'\nReceived '+money(r.amount)+' via '+r.mode+'\nBalance after payment '+money(r.left||0)+'\n\nThank you! No real payment was made.'
if(send)return share(m,msg)
show('Fee receipt',note(msg)+actions(btn('send:'+j,'WhatsApp receipt','primary'),btn('member:'+r.id,'Member profile','ghost')))}
document.addEventListener('click',e=>{
let node=e.target.closest('[data-do]');if(!node)return
let [a,x,y]=node.dataset.do.split(':'),i=x===undefined?-1:+x,m=member(i),l=lead(i)
switch(a){
case 'close':modal.close();break
case 'go':go(i,+y||0);break
case 'tab':tab=i;render();break
case 'att':batch=i;selected=today;go(3);break
case 'slide':hero=(hero+i+5)%5;render();break
case 'all':{let boxes=[...document.querySelectorAll('#roll input[type=checkbox]')],on=boxes.some(b=>!b.checked);boxes.forEach(b=>b.checked=on);count();break}
case 'add':show('Add new',['Enquiry','Admission','Fee collection'].map((t,j)=>btn(['new','admit','collect'][j],icon([1,2,4][j])+'<span class="grow">'+t+'</span>'+icon(7),'row')).join(''));break
case 'new':case 'admit':details(i,a==='admit');break
case 'lead':show(l.name,note(l.stage+' · '+classes[l.b]+'\n+91 '+l.phone+'\nFollow-up '+date(l.next)+'\n'+l.notes)+(l.closed?(l.stage==='Admitted'?btn('member:'+l.member,'Open member'):btn('reopen:'+i,'Reopen enquiry')):actions(btn('admit:'+i,'Admit','primary'),btn('chat:'+i,'WhatsApp','ghost'),btn('new:'+i,'Edit / reschedule','ghost'),btn('finish:'+i,'Close enquiry'))));break
case 'chat':share(l,'Hi '+l.name+'! Following up on your enquiry about our '+classes[l.b]+' batch at '+times[l.b]+'. Would you like to join us for a session? — '+brand,btn('new:'+i,'Update follow-up','ghost'));break
case 'finish':case 'reopen':l.closed=a==='finish';l.stage=l.closed?'Closed':'Contacted';save();break
case 'member':profile(i);break
case 'collect':show('Collect fees',due().map(feeRow).join('')||'<p>All fees collected.</p>');break
case 'pay':show(m.name,note(classes[m.b]+' · Due '+date(m.due)+'\nOutstanding '+money(balance(i)))+btn('remind:'+i,'WhatsApp reminder '+icon(9))+form('pay:'+i,field('Amount received (₹)','amount',balance(i),'number','min="1" max="'+balance(i)+'" required')+select('Method','mode',['UPI','Cash','Card'],'UPI')+'<p>Demo entry only. No money will move.</p>','Record payment'));break
case 'remind':share(m,'Hi '+m.name+', a friendly reminder about your '+classes[m.b]+' fees at '+brand+'. Your pending balance is '+money(balance(i))+', due '+date(m.due)+'. Thank you! (Demo only)');break
case 'receipt':case 'send':receipt(i,a==='send');break
case 'review':{
let msg='Hi '+m.name+'! How has your experience been at '+brand+'? We’d appreciate your honest feedback on Google. '+(db.url||'[Studio review link]')
if(db.url)share(m,msg,btn('asked:'+i,'Mark as requested','ghost'))
else show('Google review preview',note(msg)+actions(btn('settings','Add review link','primary'),btn('asked:'+i,'Simulate request','ghost')))
break}
case 'asked':m.request=today;save();notify('Request recorded');break
case 'settings':show('Studio demo','<p>Fictional records · 5:45 pm demo clock · This browser only</p>'+form('settings',field('Google review link','url',db.url,'url','placeholder="https://g.page/r/…"')+'<small>Paste the studio’s HTTPS Google review URL. Requests are tracked manually.</small>','Save settings')+actions(btn('reset','Reset demo data')));break
case 'reset':show('Reset demo?',note('All local changes and the review link will be cleared.')+actions(btn('confirm','Restore sample data','primary'),btn('close','Cancel','ghost')));break
case 'confirm':db=seed();hero=batch=2;selected=today;go(0);save();break
}})
document.addEventListener('change',e=>{
let t=e.target
if(t.id==='batch'||t.id==='date'){batch=+$('#batch').value;selected=$('#date').value||today;if(selected>today)selected=today;render()}
if(t.type==='checkbox')count()
if(t.name==='b'&&t.form.elements.fee)t.form.elements.fee.value=rates[t.value]
})
document.addEventListener('input',e=>{
let t=e.target;t.setCustomValidity('')
if(t.type==='search'){let n=0;document.querySelectorAll('main .row').forEach(r=>{let ok=r.textContent.toLowerCase().includes(t.value.trim().toLowerCase());r.style.display=ok?'flex':'none';if(ok)n++});$('#none').hidden=!!n}
})
document.addEventListener('submit',e=>{
e.preventDefault()
let f=e.target,v=Object.fromEntries(new FormData(f)),[a,x]=(f.dataset.form||f.id).split(':'),i=+x
if(a==='offer')return
if(a==='roll'){db.roll[selected+'-'+batch]=Object.fromEntries(roster(batch).map(j=>[j,j in v]));save();notify('Attendance saved');return}
if(a==='settings'){
if(v.url&&!/^https:\/\/(?:[\w-]+\.)*(?:google\.com|google\.co\.in|g\.page|goo\.gl|googleusercontent\.com|share\.google)\//i.test(v.url)){f.elements.url.setCustomValidity('Use an HTTPS Google review link');f.elements.url.reportValidity();return}
db.url=v.url;save();return}
if(a==='pay'){v.amount=+v.amount;let j=db.payments.push({...v,date:today,id:i,left:balance(i)-v.amount})-1;save();receipt(j);return}
v.name=v.name.trim();v.b=+v.b;v.sample=!/^[6-9]/.test(v.phone)
if(a==='lead'){if(i<0)i=db.leads.length;db.leads[i]=v;save();go(1);notify('Enquiry saved')}
if(a==='admit'){v.fee=+v.fee;let j=db.members.push(v)-1;if(i>=0)Object.assign(lead(i),{closed:true,member:j,stage:'Admitted'});save();go(2);profile(j)}
})
render()


// phone back button: close the open sheet first, then return to the earlier screen
history.replaceState({p:0},'')
const go0=go,show0=show
go=(p,t=0)=>{if(history.state?.sheet)history.replaceState({p},'');else if(p!==page)history.pushState({p},'');go0(p,t)}
show=(t,body)=>{if(!modal.open&&!history.state?.sheet)history.pushState({p:page,sheet:1},'');show0(t,body)}
modal.addEventListener('close',()=>{if(!modal.open&&history.state?.sheet)history.back()})
addEventListener('popstate',e=>{if(modal.open)modal.close();const p=e.state?.p??0;if(p!==page){page=p;tab=0;render()}})
