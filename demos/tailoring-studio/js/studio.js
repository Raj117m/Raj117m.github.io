'use strict';
(() => {
const $ = s=>document.querySelector(s);
const app=$('#app'), panel=$('#panel'), notice=$('#notice');
const motion=window.studioMotion;
// Keep the original key so an upgrade preserves saved orders.
const key='tailorstudio-selvedge-v1';
const read=()=>JSON.parse(localStorage.getItem(key)||'null');
let db, role='', selected='Owner', page='Orders', current=null, timer, stale=false;
let filter='All orders',query='',stage='',sort='Due date';
const staff=()=>Book.staff(role);
const orders=()=>db.orders.filter(o=>Book.visible(o,role));
const order=id=>orders().find(o=>o.id===Number(id));
const due=Book.due;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Reuse locale formatters across all rows, including live search results.
const amountFormat=[0,2].map(digits=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:digits,maximumFractionDigits:2}));
const dates=[new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}),new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'})];
const timeFormat=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const cash=n=>amountFormat[n%100?1:0].format(n/100);
const pretty=(date,full=false)=>dates[full?1:0].format(new Date(date+'T12:00:00'));
const stamp=t=>timeFormat.format(new Date(t));
const label=i=>esc(db.stages[i]);
const paths={
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',
 plus:'M12 5v14M5 12h14',x:'m6 6 12 12M6 18 18 6',check:'m4 12 5 5L20 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 cut:'M9 6.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM9 17.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8.2 8.7 21 19M8.2 15.4 21 5',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h3',
 wallet:'M20 8V6q0-2-2-2H6a3 3 0 0 0 0 6h15v10H6q-3 0-3-3V7m18 6h-4a2 2 0 0 0 0 4h4',
 alert:'M10.6 4q1.4-2.5 2.8 0L22 19q.6 1.5-1 1.5H3q-1.6 0-1-1.5ZM12 9v5m0 3v.2',
 undo:'M4 10h10a6 6 0 0 1 0 12h-2M9 5l-5 5 5 5',link:'M9 15l6-6m-4 8-2 2a4.25 4.25 0 0 1-6-6l3-3a4 4 0 0 1 5.5-.5M13 7l2-2a4.25 4.25 0 0 1 6 6l-3 3a4 4 0 0 1-5.5.5',
 sort:'M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4',
 jump:'M4 18v-5a5 5 0 0 1 5-5h11m-5-5 5 5-5 5',exit:'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
 pencil:'m4 16 13-13 4 4L8 20l-5 1ZM14 6l4 4', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.5',
 phone:'M6 3 3 5q0 13 16 16l2-4-5-3-2 2q-5-2-6-6l2-2-3-5Z'
};
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const mark='<img src="assets/mark.svg" alt="" width="36" height="39">';
const brand=`<div class="brand">${mark}<span>The Tailoring Studio</span></div>`;
const switcher='<button type="button" class="motion-switch" hidden aria-label="Pause fabric motion"><span></span></button>';
const textile=`<div class="textile fabric"><div class="signature">${mark}<div class="word"><span>The</span> Tailoring Studio</div></div>${switcher}</div>`;
const btn=(action,html,cls='',data='')=>`<button type="button" class="${cls}" data-act="${action}" ${data}>${html}</button>`;
const options=(arr,sel)=>arr.map(s=>`<option ${s===sel?'selected':''}>${esc(s)}</option>`).join('');
const stageOptions=(sel,omit)=>db.stages.map((s,i)=>i===omit?'':`<option value="${i}" ${String(i)===String(sel)?'selected':''}>${esc(s)}</option>`).join('');
function say(text,id){
  clearTimeout(timer);
  const el=panel.open?$('#message'):notice;
  el.innerHTML=esc(text)+(id&&staff()?btn('revert','Undo','text',`data-id="${id}"`):'');
  el.classList.add('show');
  timer=setTimeout(()=>el.classList.remove('show'),4800);
}
function commit(fn){
  if(stale||JSON.stringify(read())!==JSON.stringify(db)) {
    stale=true;
    throw Error('Another tab changed the book. Close this panel and refresh to see the latest orders.');
  }
  const old=JSON.stringify(db);
  try{const result=fn();localStorage.setItem(key,JSON.stringify(db));return result;}
  catch(e){db=JSON.parse(old);throw e;}
}
function reset(){filter='All orders';stage='';query='';sort='Due date';}
function login(){
  document.title='Studio sign in · The Tailoring Studio';
  if($('#signin')){
    const tabs=document.querySelectorAll('.roles button');
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===selected)));
    $('.roles').style.setProperty('--role',Object.keys(Book.people).indexOf(selected));
    $('.hint span').innerHTML=selected+' demo PIN <b>'+Book.people[selected].pin+'</b>';
    $('#pin').value='';pin();
    return;
  }
  app.innerHTML=`<main class="entry">${textile}<section class="entry-side"><form id="signin">
    <h1>Studio sign in</h1><p>Choose your role and enter your PIN.</p>
    <div class="roles" style="--role:${Object.keys(Book.people).indexOf(selected)}">${Object.keys(Book.people).map(k=>btn('role',k,'',`aria-pressed="${selected===k}" data-val="${k}"`)).join('')}</div>
    <label class="pinlabel" for="pin">4-digit PIN</label>
    <div class="pin"><input id="pin" maxlength="4" inputmode="numeric" autocomplete="off" type="password" aria-describedby="error">${'<i></i>'.repeat(4)}</div>
    <div id="error" role="alert"></div>
    <button class="solid wide">Sign in ${icon('arrow',20)}</button>
    <div class="hint"><span>${selected} demo PIN <b>${Book.people[selected].pin}</b></span>${btn('fill','Fill PIN','text')}</div>
    <small class="disclaimer">${icon('lock',14)} Front-end demo only. Data stays in this browser.</small>
  </form></section></main>`;
  motion?.mount();motion?.intro();
}
function pin(){
  const input=$('#pin');
  input.value=input.value.replace(/\D/g,'');
  document.querySelectorAll('.pin i').forEach((cell,i)=>{
    cell.classList.toggle('filled',i<input.value.length);
    cell.classList.toggle('active',i===Math.min(3,input.value.length));
  });
  $('#error').textContent='';
}
function render(previous){
  if(!role)return login();
  document.title=page+' · The Tailoring Studio';
  const name=Book.people[role].name;
  const fresh=!$('#main');
  if(fresh)app.innerHTML=`<header><div class="shell mast">${brand}
    ${staff()?`<nav>${['Orders','Activity',...(role==='Owner'?['Settings']:[])].map(s=>btn('nav',s,s===page?'active':'',`data-val="${s}"`)).join('')}</nav>`:''}
    <details class="account"><summary><span class="avatar">${name.split(' ').map(n=>n[0]).join('')}</span><span>${name}<small>${role}</small></span>${icon('down',15)}</summary>
    <div data-user="${name} · ${role}">${btn('logout',icon('exit')+' Sign out')}</div></details>
    </div></header>
    <div class="banner fabric"><div class="shell heading" id="banner-title"></div>${switcher}</div>
    <main class="shell book" id="main"></main>`;
  const date=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  if(fresh||previous!==undefined){
    const tabs=document.querySelectorAll('nav button');
    tabs.forEach(tab=>tab.classList.toggle('active',tab.dataset.val===page));
    $('#banner-title').innerHTML=`<div class="banner-title"><div class="eyebrow">${date}</div><h1>${page==='Orders'?(staff()?'Order book':'My orders'):page}</h1></div>
      ${staff()&&page==='Orders'?btn('new',icon('plus',20)+'New order','solid'):''}`;
    motion?.mount();
  }
  if(page==='Orders') overview();
  if(page==='Activity') activity();
  if(page==='Settings'&&role==='Owner') settings();
  if(fresh||previous!==undefined)motion?.page(previous,page);
}
const groups=()=>[
  ['All orders','layers',o=>true],
  ['Waiting to cut','cut',o=>o.stage===1],
  ['Due today','calendar',o=>o.stage<9&&o.date===Book.day()],
  ...(staff()?[['Payment due','wallet',o=>o.stage>=9&&due(o)>0]]:[])
];
function overview(){
  const all=orders();
  $('#main').innerHTML=`<section aria-label="Quick filters" class="metrics ${staff()?'':'three'}">${groups().map(([name,symbol,test])=>{
      const total=all.filter(test).length;
      const warn=name==='Waiting to cut'&&staff()&&total>db.limit;
      return btn('filter',`<span>${icon(symbol,19)}${name}</span><div>${total}${warn?`<small>${icon('alert',14)} ${total-db.limit} over limit</small>`:''}</div>`,'metric',`data-val="${name}" aria-pressed="${filter===name}"`);
    }).join('')}</section>
    <div class="toolbar">
      <label class="search">${icon('search',19)}<input type="search" id="query" aria-label="${staff()?'Search name, order, phone or garment':'Search name, order or garment'}" placeholder="Search orders" value="${esc(query)}"></label>
      <label class="pick"><select id="stage" aria-label="Filter by stage"><option value="">All stages</option>${stageOptions(stage)}</select>${icon('down',16)}</label>
      <label class="pick">${icon('sort',16)}<select id="sort" aria-label="Sort orders">${options(['Due date','Newest','Last updated','Customer','Stage'],sort)}</select>${icon('down',16)}</label>
    </div><section id="list" aria-label="Orders"></section>`;
  list();
}
function thread(index){
  return `<span class="thread" role="progressbar" aria-label="Order stage" aria-valuenow="${index+1}" aria-valuemin="0" aria-valuemax="11" aria-valuetext="${label(index)}, stage ${index+1} of 11" title="Stage ${index+1} of 11">${Array.from({length:11},(_,i)=>`<i class="${i<=index?'ink':''}"><b></b></i>`).join('')}</span>`;
}
const swatch=o=>`<span class="swatch s${(1056-o.id%6)%6}" aria-hidden="true"><span class="weave"></span></span>`;
function matchingOrders(){
  const test=groups().find(g=>g[0]===filter)[2];
  const q=query.trim().toLowerCase();
  const set=orders().filter(o=>test(o)&&(stage===''||Number(stage)===o.stage)&&
    ([o.name,'#'+o.id,o.garment,o.tailor,...(staff()?[o.phone]:[])].join(' ').toLowerCase().includes(q)||
    (staff()&&/\d/.test(q)&&/^\+?[\d ()-]+$/.test(q)&&o.phone.replace(/\D/g,'').includes(q.replace(/\D/g,'')))));
  set.sort((a,b)=>({'Due date':Number(a.stage>=9)-Number(b.stage>=9)||a.date.localeCompare(b.date),'Newest':b.id-a.id,'Last updated':b.updated-a.updated,Customer:a.name.localeCompare(b.name),Stage:a.stage-b.stage})[sort]||b.id-a.id);
  return set;
}
function list(){
  const set=matchingOrders();
  const today=Book.day(),tomorrow=Book.day(1);
  const active=filter!=='All orders'||query.trim()||stage!=='';
  $('#list').innerHTML=(active?`<div class="results">${set.length} ${set.length===1?'order':'orders'} ${btn('clear','Clear filters '+icon('x',14),'text')}</div>`:'')+
    (set.length?`<div class="rows ${staff()?'':'personal'}"><div class="row columns"><span>Customer</span><span>Garment</span><span>Stage</span>${staff()?'<span>Tailor</span>':''}<span>Due date</span>${staff()?'<span>Balance</span>':''}<span></span></div>${set.map(o=>row(o,today,tomorrow)).join('')}</div>`:
    '<div class="empty"><h2>No matching orders</h2><p>Try a different search or clear the filters.</p></div>');
}
function row(o,today,tomorrow){
  const date=o.date===today?'Today':o.date===tomorrow?'Tomorrow':pretty(o.date);
  const late=o.date<today&&o.stage<9;
  const owed=staff()&&o.stage>=9&&due(o)>0;
  const next=Book.next(o,role);
  const direct=next.length===1&&next[0]!==10;
  const action=direct?'Move to '+db.stages[next[0]]:'View order';
  return `<div class="row item" data-id="${o.id}">
    <button class="identity" data-act="open" aria-label="Open order ${o.id} for ${esc(o.name)}">${swatch(o)}<span><b>${esc(o.name)}</b><small>#${o.id}<span class="compact"> · ${esc(o.garment)}</span></small></span></button>
    <div class="garment">${esc(o.garment)}<small>${esc(o.fabric)}</small></div>
    <div class="stage"><span class="stage-name">${label(o.stage)}</span>${thread(o.stage)}</div>
    ${staff()?`<div class="tailor">${esc(o.tailor||'Unassigned')}</div>`:''}
    <div class="date ${late?'late':''}">${late?'Overdue · ':''}${date}</div>
    ${staff()?`<div class="amount ${owed?'owed':''}">${due(o)?cash(due(o)):'Paid'}${owed?'<small>Payment due</small>':''}</div>`:''}
    <div class="quick">${btn(direct?'quick':'open',(direct?'Next':'View') + icon(direct?'arrow':'right',15),'step' ,`aria-label="${esc(action)}" title="${esc(action)}"`)}</div>
  </div>`;
}
function timeline(entries,links=false){
  return entries.map(({o,l})=>`<article class="line">
    ${links?btn('open',esc(o.name)+' · #'+o.id,'text',`data-id="${o.id}"`):''}
    <div>${l.to!=null?`${l.kind==='Undo'||l.kind==='Jump'?'<strong>'+l.kind+'</strong> · ':''}${esc(l.start)} → ${esc(l.end)}`:l.kind==='Payment'?cash(l.amount)+' received':'Order updated'}</div>
    ${l.reason?`<p>${esc(l.reason)}</p>`:''}
    <small>${esc(l.who)} · ${stamp(l.at)}</small></article>`).join('');
}
function activity(){
  const entries=orders().flatMap(o=>o.log.map(l=>({o,l}))).sort((a,b)=>b.l.at-a.l.at);
  $('#main').innerHTML=`<div class="history">${timeline(entries,true)}</div>`;
}
function settings(){
  $('#main').innerHTML=`<form id="settings">
  <div><h2>Cutting queue</h2><p>Show a reminder when the number waiting exceeds this limit. Orders can always be added.</p>
    <label>Warning limit<input type="number" required min="0" max="9999" name="limit" value="${db.limit}"></label></div>
  <div><h2>Stage names</h2><p>Names change across the order book. Past activity keeps its original wording.</p>
    ${db.stages.map((s,i)=>`<label class="stageEdit"><span>${String(i+1).padStart(2,'0')}</span><input name="stage${i}" required aria-label="Stage ${i+1}" maxlength="44" value="${esc(s)}"></label>`).join('')}
    <div id="error" role="alert"></div><button class="solid">Save settings</button></div></form>`;
}
function sheet(title,body,back=false,quiet=false){
  const wasOpen=panel.open;
  notice.classList.remove('show');
  panel.innerHTML=`<div class="panel-head">${back?btn('back',icon('back'),'round','aria-label="Back to order"'):''}<h2 id="panel-title">${title}</h2>${btn('close',icon('x',21),'round','aria-label="Close panel"')}</div>
  <div class="inside">${body}</div><div id="message" role="status"></div>`;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  motion?.sheet(wasOpen&&!quiet,back);
  panel.querySelector('button')?.focus({preventScroll:true});
}
function moveLabel(to){
  return (to===10?'Close order · ':'Move to ')+db.stages[to];
}
function stageControls(o){
  const forward=Book.next(o,role),undo=Book.lastStep(o);
  const buttons=forward.map((to,i)=>btn('forward','<span class="move-label">'+esc(moveLabel(to))+'</span>'+icon('arrow'),(i?'outline':'solid')+' wide',`data-to="${to}"`)).join('');
  return `${buttons}
    ${staff()&&due(o)>0&&o.stage>=9?`<strong class="warning">${icon('alert')} Payment due · ${cash(due(o))}</strong>`:''}
    ${staff()?`<div class="actions">${undo?btn('undo',icon('undo',16)+' Undo move','text','title="Return to '+label(undo.from)+'"'):''}${btn('jump',icon('jump',17)+' Jump to stage','text')}</div>`:''}`;
}
// Keep the button under the pointer alive across ordinary advances and reversals.
// Only create or remove a control when the available actions actually change.
function syncStageControls(controls,o){
  const next=Book.next(o,role),undo=Book.lastStep(o);
  const current=Array.from(controls.querySelectorAll('[data-act="forward"]'));
  const undoButton=controls.querySelector('[data-act="undo"]');
  const warning=controls.querySelector('.warning');
  const needsWarning=staff()&&due(o)>0&&o.stage>=9;
  const different=current.length!==next.length||Boolean(undoButton)!==Boolean(staff()&&undo)||Boolean(warning)!==needsWarning;
  if(different){
    const fresh=document.createElement('div');
    fresh.innerHTML=stageControls(o);
    const actions=controls.querySelector('.actions');
    const before=warning||actions||null;
    const forwards=fresh.querySelectorAll('[data-act="forward"]');
    for(let i=current.length;i<next.length;i++)controls.insertBefore(forwards[i],before);
    for(let i=next.length;i<current.length;i++)current[i].remove();
    if(needsWarning&&!warning)controls.insertBefore(fresh.querySelector('.warning'),actions);
    if(!needsWarning&&warning)warning.remove();
    if(actions&&undo&&!undoButton)actions.prepend(fresh.querySelector('[data-act="undo"]'));
    if(undoButton&&!undo)undoButton.remove();
  }
  if(undoButton&&undo)undoButton.setAttribute('title','Return to '+db.stages[undo.from]);
  next.forEach((to,i)=>{
    if(!current[i])return;
    current[i].setAttribute('data-to',String(to));
    current[i].querySelector('.move-label').textContent=moveLabel(to);
  });
}
function detail(o,quiet=false){
  current=o.id;
  const paid=due(o)===0;
  const pair=(k,v)=>`<div><dt>${k}</dt><dd>${esc(v||'—')}</dd></div>`;
  sheet('Order #'+o.id,`
    <div class="client">${swatch(o)}<div><h2>${esc(o.name)}</h2>${staff()?`<a href="tel:${esc(o.phone.replace(/[^+\d]/g,''))}">${icon('phone',14)}${esc(o.phone)}</a>`:esc(o.garment)}</div>
    ${staff()?btn('edit',icon('pencil',16)+' Edit','text'):''}</div>
    <section class="progress"><small>Stage ${o.stage+1} of 11</small><h3 aria-live="polite" aria-atomic="true">${label(o.stage)}</h3>${thread(o.stage)}
    <div class="stage-controls">${stageControls(o)}</div></section>
    <dl class="spec">${pair('Garment',o.garment)}${pair('Fabric',o.fabric)}${pair('Tailor',o.tailor||'Unassigned')}${pair('Due date',pretty(o.date,true))}${pair('Measurements',o.measurements)}${pair('Notes',o.notes)}</dl>
    ${staff()?`<section class="money"><h3>Payment</h3><dl>${pair('Price',cash(o.price))}${pair('Advance',cash(o.advance))}${o.received?pair('Later payments',cash(o.received)):''}${pair('Balance',paid?'Paid in full':cash(due(o)))}</dl>
    ${paid?'':btn('pay','Record payment','outline wide')}</section>
    ${btn('share',icon('link')+' Customer tracking link','outline wide')}
    <details class="log"><summary>Order history ${icon('down')}</summary><div class="history">${timeline([...o.log].reverse().map(l=>({o,l})))}</div></details>`:''}
  `,false,quiet);
}
function form(o){
  current=o?.id??null;
  const field=(key,title,attrs='',value=o?.[key])=>`<label>${title}<input name="${key}" ${attrs} value="${esc(value)}"></label>`;
  const area=(key,title,hint)=>`<label>${title}<textarea name="${key}" rows="2" maxlength="1200" placeholder="${hint}">${esc(o?.[key])}</textarea></label>`;
  sheet(o?'Edit #'+o.id:'New order',`<form id="orderForm" class="form">
    <fieldset><legend>Customer</legend>
    ${field('name','Customer name','required maxlength="75" autocomplete="off" placeholder="Full name"')}
    ${field('phone','Phone','required type="tel" maxlength="22" placeholder="Phone number"')}</fieldset>
    <fieldset><legend>Garment</legend>
    ${field('garment','Garment','required maxlength="70" placeholder="e.g. Linen blazer"')}
    <label>Fabric<select name="fabric">${options(['Store fabric','Customer’s own'],o?.fabric)}</select></label>
    ${area('measurements','Measurements','Include units, such as chest 38 in')}
    <div class="two"><label>Assigned tailor<select name="tailor"><option value="">Unassigned</option>${options([Book.people.Tailor.name],o?.tailor)}</select></label>
    ${field('date','Due date','type="date" required',o?.date||Book.day(7))}</div>
    ${area('notes','Notes','Fitting or finishing requests')}</fieldset>
    <fieldset><legend>Payment</legend>
    <div class="two">${field('price','Price (₹)','required inputmode="decimal" maxlength="12" placeholder="0"',o?o.price/100:'')}${field('advance','Advance (₹)','required inputmode="decimal" maxlength="12"',o?o.advance/100:0)}</div>
    ${o?.received?`<p>Later payments · ${cash(o.received)}</p>`:''}
    <div class="total">Balance <output id="balance">${cash(o?due(o):0)}</output></div></fieldset>
    ${o?'':`<p>Starts at <b>${label(0)}</b></p>`}
    <div class="foot"><div id="error" role="alert"></div><button class="wide solid">${o?'Save changes':'Create order'} ${icon('arrow')}</button></div>
  </form>`,!!o);
}
// Keep the same panel, list and bar elements while a stage changes.
function updateBar(root,o){
  const rail=root.querySelector('.thread');
  rail.setAttribute('aria-valuenow',String(o.stage+1));
  rail.setAttribute('aria-valuetext',db.stages[o.stage]+', stage '+(o.stage+1)+' of 11');
  rail.setAttribute('title','Stage '+(o.stage+1)+' of 11');
  rail.querySelectorAll('i').forEach((bar,i)=>bar.classList.toggle('ink',i<=o.stage));
}
function updateOpenOrder(o){
  const section=panel.querySelector('.progress');
  if(!section){detail(o,true);return;}
  const controls=section.querySelector('.stage-controls');
  section.querySelector('small').textContent='Stage '+(o.stage+1)+' of 11';
  section.querySelector('h3').textContent=db.stages[o.stage];
  updateBar(section,o);
  syncStageControls(controls,o);
  const history=panel.querySelector('.history');
  if(history)history.innerHTML=timeline([...o.log].reverse().map(l=>({o,l})));
  panel.querySelector('#message')?.classList.remove('show');
}
function updateBook(o){
  if(page==='Activity'){activity();return;}
  const all=orders();
  const metrics=document.querySelectorAll('.metric');
  groups().forEach(([name,,test],i)=>{
    const total=all.filter(test).length;
    const warn=name==='Waiting to cut'&&staff()&&total>db.limit;
    metrics[i].querySelector('div').innerHTML=String(total)+(warn?`<small>${icon('alert',14)} ${total-db.limit} over limit</small>`:'');
  });
  const rows=Array.from(document.querySelectorAll('.item'));
  const set=matchingOrders();
  // A filter or sort can genuinely move a row. Leave the toolbar and page intact.
  if(rows.length!==set.length||rows.some((r,i)=>Number(r.dataset.id)!==set[i].id)){
    const settle=motion?.beforeReorder(rows);
    list();settle?.();
    return;
  }
  const el=rows.find(r=>Number(r.dataset.id)===o.id);
  if(!el)return;
  el.querySelector('.stage-name').textContent=db.stages[o.stage];
  updateBar(el,o);
  const next=Book.next(o,role),direct=next.length===1&&next[0]!==10;
  const button=el.querySelector('.step'),action=direct?'Move to '+db.stages[next[0]]:'View order';
  button.setAttribute('aria-label',action);
  button.setAttribute('title',action);
  if(button.dataset.act!==(direct?'quick':'open')){
    button.setAttribute('data-act',direct?'quick':'open');
    button.innerHTML=(direct?'Next':'View')+icon(direct?'arrow':'right',15);
  }
  const date=el.querySelector('.date'),late=o.date<Book.day()&&o.stage<9;
  date.classList.toggle('late',late);
  date.textContent=(late?'Overdue · ':'')+(o.date===Book.day()?'Today':o.date===Book.day(1)?'Tomorrow':pretty(o.date));
  const amount=el.querySelector('.amount');
  if(amount){
    const owed=o.stage>=9&&due(o)>0;
    amount.classList.toggle('owed',owed);
    amount.innerHTML=(due(o)?cash(due(o)):'Paid')+(owed?'<small>Payment due</small>':'');
  }
}
let pendingRow=null;
function move(o,to,kind,reason=''){
  if(to===10&&due(o)>0&&!reason.trim()) return reasonForm(o,kind);
  commit(()=>Book.move(db,o,role,to,kind,reason));
  if(panel.open){
    pendingRow=o.id;
    updateOpenOrder(o);
    return;
  }
  updateBook(o);
  say((kind==='Undo'?'Restored to ':'Moved to ')+db.stages[to],kind==='Undo'?null:o.id);
}
function reasonForm(o,kind){
  const jump=kind==='Jump';
  sheet(jump?'Jump to stage':'Close with a balance',`<form class="form" id="reason" data-kind="${kind}">
    <h3>${esc(o.name)} · #${o.id}</h3><p>Current stage · ${label(o.stage)}</p>
    ${jump?`<label>Move to<select name="to" required><option value="">Choose stage</option>${stageOptions('',o.stage)}</select></label>`:'<input type="hidden" name="to" value="10">'}
    <div class="warning" id="exception" ${jump?'hidden':''}>${icon('alert')} ${cash(due(o))} will still be due after closing. Please explain why you’re closing the order.</div>
    <label>Reason<textarea required name="reason" rows="3" maxlength="320" placeholder="Write a short reason for this change"></textarea></label>
    <div id="error" role="alert"></div><button class="wide solid">${jump?'Move order':'Close order'} ${icon('arrow')}</button>
  </form>`,true);
}
function pay(o){
  sheet('Record payment',`<form class="form" id="payment"><h3>${esc(o.name)} · #${o.id}</h3><p>Balance due · ${cash(due(o))}</p>
    <label>Amount received (₹)<input required name="amount" inputmode="decimal" maxlength="12" value="${due(o)/100}"></label>
    <div id="error" role="alert"></div><button class="solid wide">Record payment ${icon('check')}</button></form>`,true);
}
function share(o){
  const url=location.href.split('#')[0]+'#track='+Book.snapshot(o);
  sheet('Customer tracking',`<div class="form"><h3>Order #${o.id}</h3>
    <p>This link shows the order number, progress and due date. Prices and personal details stay private.</p>
    <label>Customer link<input readonly id="url" value="${esc(url)}"></label>
    ${btn('copy',icon('link')+' Copy link','solid wide')}
    <a href="${esc(url)}" target="_blank" rel="noopener" class="outline wide">Preview customer page ${icon('arrow')}</a>
    <p class="note">Demo links update in this browser. On another device, send a new link after each change.${location.protocol==='file:'?' Upload the folder to a static host before sharing outside this computer.':''}</p></div>`,true);
}
function tracker(){
  role='';
  panel.close();notice.replaceChildren();notice.classList.remove('show');
  let saved;
  try{saved=read();}catch{}
  const o=Book.decode(location.hash.slice(7),saved);
  document.title='Your order · The Tailoring Studio';
  const titles=['Preparing your fabric','Waiting for cutting','Cutting complete','At the workshop','Being stitched','Checking the finish','Ready at the workshop','Ready for collection','Adjusting the fit','Delivered','Order complete'];
  const details=['Your fabric is being washed before cutting.','Your fabric is at the studio, ready for the cutting master.','Your garment has been cut to your measurements.','The pieces are with our workshop for stitching.','Your tailor is sewing your garment together.','We’re checking the seams, fit and finishing details.','Your garment will travel to the studio next.','Your garment is at the studio. Please visit us for a fitting or collection.','Your tailor is making the requested adjustments. We’ll let you know when your garment is ready.','Your garment has been handed over. Thank you for choosing The Tailoring Studio.','Thank you for choosing The Tailoring Studio. We hope you enjoy wearing your garment.'];
  app.innerHTML=`<main class="entry customer">${textile}<section class="entry-side"><div class="status">
    ${o?`<div class="eyebrow">Order #${o.id}</div><h1>${titles[o.stage]}</h1><p>${details[o.stage]}</p>
      <div class="track">${['Fabric','Tailoring','Finishing','Studio','Delivered'].map((s,i)=>`<span class="${i<=[0,0,1,1,1,2,2,3,2,4,4][o.stage]?'done':''}">${s}</span>`).join('')}</div>
      ${o.stage<9?`<div class="total">Due date <b>${pretty(o.date,true)}</b></div>`:''}
      <small>${o.live?'Last updated':'Status as of'} · ${stamp(o.updated)}</small>${o.live?'':'<small>For a newer update, ask the studio for a fresh link.</small>'}`:
      '<h1>Link unavailable</h1><p>Please ask the studio for a new order link.</p>'}
  </div></section></main>`;
  motion?.mount();motion?.intro();
}
function route(){
  if(location.hash.startsWith('#track='))return tracker();
  try{
    db=read();
    if(!db){db=Book.seed();localStorage.setItem(key,JSON.stringify(db));}
    stale=false;render();
  }catch(e){
    app.innerHTML='<main class="empty"><h1>Storage unavailable</h1><p>Allow local storage in this browser to use the order book.</p></main>';
  }
}
function problem(e){
  const error=$('#error');
  if(error){error.textContent=e.message;error.scrollIntoView({block:'nearest'});}
  else say(e.message);
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target, data=Object.fromEntries(new FormData(f));
  try{
    if(f.id==='signin'){
      if($('#pin').value!==Book.people[selected].pin){$('#pin').value='';pin();$('#pin').focus();throw Error('That PIN doesn’t match the selected role.');}
      motion?.enter();role=selected;reset();page='Orders';render();window.scrollTo(0,0);
    }else if(f.id==='orderForm'&&staff()){
      const o=commit(()=>Book.save(db,current?order(current):null,role,data));
      const editing=!!current;
      if(!editing){reset();sort='Newest';page='Orders';window.scrollTo(0,0);}
      render();detail(o);say(editing?'Changes saved':'Order #'+o.id+' created');
    }else if(f.id==='reason'&&staff()){
      if(!data.reason.trim())throw Error('Write a short reason.');
      move(order(current),Number(data.to),f.dataset.kind,data.reason);
    }else if(f.id==='payment'&&staff()){
      const o=order(current);
      commit(()=>Book.payment(o,role,data.amount));render();detail(o);say('Payment recorded');
    }else if(f.id==='settings'&&role==='Owner'){
      commit(()=>Book.configure(db,role,db.stages.map((_,i)=>data['stage'+i]),Number(data.limit)));
      say('Settings saved');
    }
  }catch(err){problem(err);}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='pin')pin();
  if(t.id==='query'){query=t.value;list();}
  if(t.form?.id==='orderForm'&&['price','advance'].includes(t.name)){
    try{
      const d=new FormData(t.form);
      const total=Book.paise(d.get('price')||0)-Book.paise(d.get('advance')||0)-(order(current)?.received||0);
      $('#balance').textContent=total<0?'Overpaid':cash(total);
    }catch{$('#balance').textContent='Check amount';}
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='stage'){stage=t.value;list();motion?.rows();}
  if(t.id==='sort'){sort=t.value;list();motion?.rows();}
  if(t.name==='to')$('#exception').hidden=t.value!=='10'||due(order(current))===0;
});
document.addEventListener('click',async e=>{
  if(!e.target.closest('.account'))$('.account')?.removeAttribute('open');
  if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close();
  const b=e.target.closest('[data-act]'),row=e.target.closest('.item');
  if(!b&&!row)return;
  const {act='open',val,to}=b?.dataset||{};
  try{
    if(act==='role'){selected=val;login();return;}
    if(act==='fill'){$('#pin').value=Book.people[selected].pin;pin();$('#pin').focus();return;}
    if(!role)return;
    const o=order(b?.dataset.id||row?.dataset.id||current);
    switch(act){
      case 'logout':role='';current=null;notice.replaceChildren();notice.classList.remove('show');login();return;
      case 'nav':{
        if(val===page)return;
        const previous=page;page=val;notice.classList.remove('show');
        render(previous);window.scrollTo(0,0);return;
      }
      case 'filter':reset();filter=val;overview();motion?.rows();return;
      case 'clear':reset();overview();motion?.rows();return;
      case 'open':case 'back':
        if(o){detail(o);if(act==='open')motion?.wave(panel.querySelector('.swatch'));}
        return;
      case 'close':panel.close();return;
      case 'quick':if(o)move(o,Book.next(o,role)[0],'Forward');return;
      case 'forward':if(o)move(o,Number(to),'Forward');return;
    }
    if(!staff())return;
    switch(act){
      case 'new':form();break;
      case 'edit':form(o);break;
      case 'revert':case 'undo':move(o,Book.lastStep(o)?.from,'Undo');break;
      case 'jump':reasonForm(o,'Jump');break;
      case 'pay':pay(o);break;
      case 'share':share(o);break;
      case 'copy':{
        const field=$('#url');field.select();field.setSelectionRange(0,field.value.length);
        try{await navigator.clipboard.writeText(field.value);say('Link copied');}
        catch{say(document.execCommand('copy')?'Link copied':'Link selected. Choose Copy to share.');}
        break;
      }
    }
  }catch(err){problem(err);}
});
panel.addEventListener('close',()=>{
  if(panel.open)return;
  motion?.sync();panel.innerHTML='';current=null;
  const changed=pendingRow;
  pendingRow=null;
  if(stale){route();return;}
  if(changed&&role&&order(changed))updateBook(order(changed));
});
window.addEventListener('hashchange',route);
// A day can change while the studio leaves the book open overnight.
let localDay=Book.day();
function refreshToday(){
  if(localDay===Book.day()||panel.open)return;
  localDay=Book.day();
  if(role&&page==='Orders')render(page);
}
window.addEventListener('focus',refreshToday);
setInterval(refreshToday,60000);
window.addEventListener('storage',e=>{
  if(e.key!==key)return;
  if(panel.open||$('#settings')){stale=true;say('Another tab changed the book. Refresh before saving.');}
  else route();
});
window.addEventListener('pageshow',e=>{if(e.persisted&&!panel.open)route();});
route();
})();
