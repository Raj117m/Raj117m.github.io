(function startDemo(){
  'use strict';
  const $=id=>document.getElementById(id);
  const {Evening,clock,today,timed,nameOf,NOTICE,CLOSE}=Clinic;
  const bar=document.querySelector('.bar');
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const number=id=>String(id).padStart(2,'0');
  const set=(id,t)=>{const el=$(id);if(el.textContent!==String(t)) el.textContent=t;};
  const say=t=>set('announce',t);
  const canvas=$('storyCanvas');
  const night=document.querySelector('.dusk');
  let calm=media.matches,view='story',mode='intro',playing=false,position=0,baseline=0,frameId=0;
  let lastPainted=-1,ready=false,liveId=0,previous=null,lastStill=-1;
  let e=new Evening(),role='reception',patientId=4,kind='short',lastBook=null,feedback='';
  let listOpen=true,listAll=false,focusRole=false;
  const roles=['reception','patient','doctor'];
  $('topRoles').innerHTML=$('entry').querySelector('.roles').innerHTML;

  function applyCalm() {
    $('motion').setAttribute('aria-checked',String(calm));
    document.documentElement.classList.toggle('calm',calm);
    redraw();
  }
  if(media.addEventListener) media.addEventListener('change',ev=>{calm=ev.matches;applyCalm();});
  function modeOf(value) {
    mode=value;
    $('story').dataset.mode=mode;
    const intro=mode==='intro';
    ['invitation','entry','start'].forEach(id=>$(id).hidden=!intro);
    ['filmHead','filmData'].forEach(id=>$(id).hidden=intro);
    if(mode==='guide') ['filmHead','filmData'].forEach(id=>$(id).hidden=true);
    ['guideHead','guideNav'].forEach(id=>$(id).hidden=mode!=='guide');
    if(intro || mode==='film') guided=false;
    $('path').hidden=!guided;$('story').toggleAttribute('data-path',guided);
    $('player').hidden=mode==='end';
    $('finalActions').hidden=mode!=='end';
    bar.classList.toggle('filming',!intro && view==='story');
    if(intro) night.style.opacity=0;
  }
  // The guided path. from/to are seconds of the same 18 second film; open says which shelves are showing.
  const parts=['Problem','Cause','Solution','Result'];
  const steps=[
    {part:0,open:[1,0],from:4.38,to:7.4,pace:1,title:'Eight people wait. The clinic still closes late.',text:'In this example, people wait 43 minutes on average. The doctor finishes at 9:17, not 9:00.',next:'Why does it happen?'},
    {part:1,open:[1,0],from:.48,to:2.94,pace:.75,title:'First, nobody comes.',text:'The doctor sits alone for 23 minutes. That time never comes back.',next:'And then?'},
    {part:1,open:[1,0],from:2.96,to:7.4,pace:1,title:'Then everybody comes.',text:'One visit takes 39 minutes. Everyone behind it has to wait.',next:'Show the solution'},
    {part:2,open:[0,1],from:4.38,to:7.4,pace:.8,title:'Wait at home. Come when called.',text:'The phone says “Leave now” about 17 minutes before the turn. At this same minute, two people wait, not eight.',next:'Who is in control?'},
    {part:2,open:[0,1],from:11.48,to:13.2,pace:.5,title:'The doctor decides, not the crowd.',text:'Each visit is marked short or long. So he sees his closing time before he says yes to anyone extra.',next:'See the result'},
    {part:3,open:[1,1],from:13.26,to:18,pace:1,title:'Same patients. Same visits.',text:'Watch which shelf closes first.',next:'Skip to the result'}
  ];
  let guided=false,stepNo=0,stepAt=0,covers=[0,0],coversFrom=[0,0];
  $('path').innerHTML=parts.map((p,i)=>`<li><button type="button" data-action="part" data-id="${i}">${p}</button></li>`).join('');
  function markPath(n) {
    $('path').querySelectorAll('li').forEach((li,i)=>{li.className=i<n?'past':i===n?'here':'';if(i===n) li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
  }
  function goStep(n) {
    if(!ready) {init.then(()=>goStep(n));return;}
    stopFilm();
    if(mode==='intro') {step();window.scrollTo(0,0);covers=[0,0];}
    guided=true;stepNo=n;modeOf('guide');
    const s=steps[n];
    markPath(s.part);
    set('guideTitle',s.title);set('guideText',s.text);set('nextStep',s.next);
    $('prevStep').hidden=n===0;
    coversFrom=covers.slice();position=s.from;stepAt=performance.now();
    if(calm) {position=s.to;covers=s.open.map(o=>1-o);if(n===5) {result();return;}guideDraw();return;}
    playing=true;frameId=requestAnimationFrame(guideTick);
  }
  function guideTick(now) {
    if(!playing || mode!=='guide') return;
    const s=steps[stepNo],roll=Math.min(1,(now-stepAt)/650);
    covers=s.open.map((o,i)=>coversFrom[i]+(1-o-coversFrom[i])*roll);
    position=Math.min(s.to,s.from+Math.max(0,now-stepAt-450)/1000*s.pace);
    if(position>=s.to && roll===1) {
      playing=false;
      if(stepNo===5) {result();return;}
    }
    guideDraw();
    if(playing) frameId=requestAnimationFrame(guideTick);
  }
  function guideDraw() {
    const s=steps[stepNo],{report}=Cabinet.film(canvas,position,calm,false,covers);
    const a=report[s.open[0]?0:1],alone=stepNo===1;
    $('tally').hidden=stepNo===5;
    $('tally').firstElementChild.textContent=alone?Math.round(Cabinet.minute(position)):a.waiting.length;
    $('tally').lastElementChild.textContent=alone?'minutes alone':'waiting at '+clock(Cabinet.minute(position));
    $('theatre').setAttribute('aria-label',s.title+' '+s.text);
  }
  function cue(m) {
    if(m<23) return 'Today, the doctor waits alone.';
    if(m<39) return 'The first patients arrive.';
    if(m<64) return 'One visit takes 39 minutes.';
    if(m<69) return 'Eight are waiting above.';
    if(m<73) return 'Eight above. Just two below.';
    if(m<120) return 'Calls keep the room quiet.';
    if(m<176) return 'Same visits. Less waiting.';
    if(m<180) return 'With calls, it’s closing time.';
    return 'Today, visits run past nine.';
  }
  function storyDraw(force=false) {
    if(!ready || view!=='story') return;
    if(mode==='intro') {Cabinet.film(canvas,0,calm,true);return;}
    if(mode==='guide') {guideDraw();return;}
    const end=mode==='end';
    $('seek').value=position;
    $('seek').style.setProperty('--played',100*position/18+'%');
    const still=Math.floor(Cabinet.minute(position));
    if(calm && !force && lastStill===still && !end && !(still===72 && lastPainted<72)) return;
    lastStill=still;
    const {min,report}=Cabinet.film(canvas,position,calm,false);
    const both=report[0].closed && report[1].closed;
    const title=end?(today.close-timed.close)+' min earlier':clock(min,false);
    set('atTime',title);
    $('half').hidden=end;
    set('chapter',end?'Closed at '+clock(timed.close)+'. No visit is shorter. The empty minutes are gone.':cue(min));
    set('roomLabel',end?'Most waiting':'Waiting now');
    night.style.opacity=end ? 0 : min>=176?.65:min>120?.42:min>70?.22:0;
    if(!force && !calm && !end && Math.floor(min)===lastPainted) return;
    lastPainted=Math.floor(min);
    const message=[];
    report.forEach((a,i)=>{
      const run=i?timed:today;
      const prefix=i?'b':'a';
      const inRoom=end ? run.peak : a.waiting.length;
      const seen=run.visits.filter(p=>p.arrival<=min);
      const average=seen.length ? Math.round(seen.reduce((sum,p)=>sum+Math.min(min,p.start)-p.arrival,0)/seen.length) : null;
      set(prefix+'w',inRoom);
      set(prefix+'i',a.idle+' min');
      set(prefix+'a',average===null?'—':average+' min');
      set(prefix+'c',a.closed?clock(run.close):'Open');
      message.push((i?'Called in time':'Today')+(a.closed?', closed at '+clock(run.close):', '+inRoom+' waiting, '+(a.current?'patient '+a.current.id+' with doctor':'doctor alone')));
    });
    $('theatre').setAttribute('aria-label',message.join('. '));
    $('seek').setAttribute('aria-valuetext',clock(min)+'. '+message.join('. '));
    if(end && both) say('Same 14 made-up patients. The clinic closed 21 minutes earlier. Average wait fell from 43 minutes to 11.');
  }
  function stopFilm() {
    cancelAnimationFrame(frameId);playing=false;
    $('playPause').setAttribute('aria-label','Resume');
    $('playPause').firstElementChild.className='playicon';
  }
  function result() {
    stopFilm();position=18;covers=[0,0];modeOf('end');storyDraw(true);
  }
  function tick(now) {
    if(!playing) return;
    position=Math.min(18,Math.max(0,(now-baseline)/1000));
    if(position>=18) {result();return;}
    storyDraw();
    frameId=requestAnimationFrame(tick);
  }
  function run() {
    stopFilm();
    playing=true;baseline=performance.now()-1000*position;
    $('playPause').setAttribute('aria-label','Pause');
    $('playPause').firstElementChild.className='pauseicon';
    frameId=requestAnimationFrame(tick);
  }
  function play() {
    if(!ready) {init.then(play);return;}
    if(view!=='story') return;
    step();position=0;modeOf('film');storyDraw(true);run();
    window.scrollTo(0,0);
    $('playPause').focus({preventScroll:true});
  }
  $('seek').addEventListener('input',ev=>{
    stopFilm();position=Number(ev.target.value);storyDraw(true);
  });
  $('seek').addEventListener('change',()=>{if(position===18) result();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing) stopFilm();});
  // The phone's own Back button returns to the first screen instead of leaving.
  const step=()=>{if(!history.state) history.pushState('in','');};
  window.addEventListener('popstate',()=>page('story'));
  function page(target) {
    if(target==='clinic') step();
    stopFilm();view=target;
    const on=target==='clinic';
    bar.classList.toggle('inside',on);
    $('story').hidden=on;$('clinic').hidden=!on;
    $('storyLink').removeAttribute('aria-current');$('clinicLink').removeAttribute('aria-current');
    $(on?'clinicLink':'storyLink').setAttribute('aria-current','page');
    modeOf('intro');window.scrollTo(0,0);
    if(!on) {cancelAnimationFrame(liveId);storyDraw(true);}
    keepCloseVisible();
  }

  // The three views below always use the same Evening instance.
  function btn(label,action,style='text-link',id='') {
    return `<button type="button" class="${style}" data-action="${action}"${id!==''?' data-id="'+id+'"':''}>${label}</button>`;
  }
  function vnum(p) {
    return `<span class="vnum" aria-label="Turn ${p.id}">${number(p.id)}</span>`;
  }
  function jumpto(label,r) {
    return `<button class="text-link" type="button" data-role="${r}">${label}</button>`;
  }
  function setRole(next) {
    if(!roles.includes(next)) return;
    if(view!=='clinic') page('clinic');
    role=next;
    feedback='';
    focusRole=true;
    render();
    window.scrollTo(0,0);
  }
  function fullLink(){
    if(e.requests.length || e.finished) return '';
    const label=e.full?'Try two more requests':'Try a full evening';
    return '<div class="busy-demo">'+btn(label,'busy')+'</div>';
  }
  function bookForm() {
    const id=e.next;
    const pending=e.requests.length;
    const carry=lastBook && e.find(lastBook);
    const p=e.find(id)||{id};
    const long=kind==='long';
    const minutes=long?Clinic.LONG:Clinic.SHORT;
    const ask=pending || e.close+minutes>CLOSE || !e.plan([{long}]);
    let receipt='';
    if(pending) {
      receipt=`<div class="receipt">${pending===1?'One request needs':pending+' requests need'} the doctor’s answer. ${jumpto('Ask the doctor','doctor')}</div>`;
    } else if(carry) {
      receipt=`<div class="receipt">${carry.name} ${e.status(carry)==='tomorrow'?'has a turn tomorrow.':'has turn '+number(carry.id)+'.'} ${btn('View as '+carry.name,'view','text-link',carry.id)}</div>`;
    }
    return `<div class="title-line">${vnum(p)}<div><span class="eyebrow">Reception</span><h2>Book a turn for ${nameOf(id)}</h2></div></div>
      <fieldset><legend>How long is the visit?</legend>
        <div class="choices">
        <label><input type="radio" name="kind" value="short" ${!long?'checked':''}><span>Short <small>8 min</small></span></label>
        <label><input type="radio" name="kind" value="long" ${long?'checked':''}><span>Long <small>40 min</small></span></label>
        </div>
      </fieldset>
      <p class="hint">${ask?'The doctor decides if this visit can fit tonight.':'A short visit goes between long ones.'}</p>
      <div class="controls">${btn(ask?'Send request to doctor':'Book turn','book','primary')}</div>
      ${receipt}${fullLink()}`;
  }
  const labels={doctor:'With doctor',done:'Visit over',tomorrow:'Tomorrow',request:'Needs approval',here:'Waiting',travel:'On the way',called:'Called',home:'At home'};
  function phone(){
    let p=e.find(patientId);
    if(!p) p=e.line[0] || e.current || e.seen[0];
    patientId=p.id;
    const st=e.status(p);
    const options=e.everyone().sort((a,b)=>a.id-b.id).map(q=>
      `<option value="${q.id}" ${p===q?'selected':''}>${number(q.id)} · ${q.name} — ${labels[e.status(q)]}</option>`).join('');
    const ahead=e.line.indexOf(p)+(e.current?1:0);
    let heading,body,buttons='';
    const later=()=>!p.late ? btn('I’ll be late','late','text-link',p.id) : '';
    switch(st) {
      case 'home':
        heading='Wait at home.';
        body=(ahead===1?'One person is':ahead+' people are')+' ahead of you. We’ll tell you when to leave.';
        buttons=btn('Jump to my alert','alert','primary',p.id)+later()+btn('I’m here early','arrive','text-link',p.id);
        break;
      case 'called':
        heading='Leave now.';
        body='Your turn is about '+(p.start-e.time)+' min away. Please come to the clinic.';
        buttons=btn('I’m on my way','leave','primary',p.id)+later()+btn('I’m here','arrive','text-link',p.id);
        break;
      case 'travel':
        heading='See you soon.';
        body='Let reception know when you arrive.';
        buttons=btn('I’m here','arrive','primary',p.id)+later();
        break;
      case 'here':
        heading='You’re checked in.';
        body=ahead===1?'You’re next. Please take a seat.':ahead+' people are ahead of you. Please take a seat.';
        buttons=btn('Jump to my turn','turn','primary',p.id);
        break;
      case 'doctor':
        heading='It’s your turn.';body='Please go in now.';
        buttons=jumpto('View as doctor','doctor');break;
      case 'request':
        heading='Please wait at home.';body='The doctor will let you know if there’s room this evening.';
        buttons=jumpto('View as doctor','doctor');break;
      case 'tomorrow':
        heading='See you tomorrow.';body='Your turn is saved for tomorrow evening.';break;
      default:
        heading='All done.';body='Your visit is over. Take care, '+p.name+'.';
    }
    const lateText=p.late && e.line.includes(p)?`<p class="receipt">Your turn is safe. ${p.moved===2?'Two more people go in before you.':p.moved===1?'One more person goes in before you.':p.moved>2?'There’s a short visit between the long ones.':'You still have the last turn.'}</p>`:'';
    return `<label class="select-label"><span class="sr">Patient’s view</span><span class="sel"><select id="person">${options}</select></span></label>
        <div class="title-line phone-title">${vnum(p)}<h2>${heading}</h2></div><p class="body">${body}</p>
        ${lateText}${buttons?'<div class="controls">'+buttons+'</div>':''}`;
  }
  function consult() {
    const p=e.current,n=e.requests.length;
    if(n){
      const {when,possible}=e.review();
      const title=n===1?'One more wants to come.':(n===2?'Two':n)+' more want to come.';
      const body=possible?'You would close at <strong>'+clock(when)+'</strong>. Take '+(n===1?'this visit':'them')+'?':
        'Two long visits would touch. Add a short visit at reception to separate them, or offer tomorrow.';
      return `<span class="eyebrow">Doctor’s decision</span><h2>${title}</h2><p class="body">${body}</p>
        <p class="hint">${e.requests.map(q=>q.name+' · '+q.minutes+' min').join(' &nbsp; / &nbsp; ')}</p>
        <div class="controls">${possible?btn('Yes, tonight','yes','primary'):jumpto('Reception','reception')}${btn('Give tomorrow','tomorrow','secondary')}</div>
        ${p?'<p class="with">'+p.name+' is with you now.</p>':''}`;
    }
    if(!p) return closed();
    return `<div class="title-line">${vnum(p)}<div><span class="eyebrow">With you now</span><h2>${p.name}</h2></div></div>
      <p class="body">${p.long?'Long':'Short'} visit · ${p.end-e.time} min left</p>
      <p class="hint">${e.line.length?'Next is '+e.line[0].name+'. '+labels[e.status(e.line[0])]+'.':'This is the last visit.'}</p>
      <div class="controls">${btn('Finish visit','finish','primary')}${btn('Add 5 min','extend','secondary')}</div>${fullLink()}`;
  }
  function closed() {
    const n=e.tomorrow.length;
    return `<span class="eyebrow">Evening complete</span><h2>Closed at ${clock(e.time)}.</h2><p class="body">${e.seen.length} visits finished.${n?' '+n+' moved to tomorrow.':''}</p>
      <div class="controls">${btn('Try again','reset','primary')}</div>`;
  }
  function register() {
    if(role==='patient') return '';
    const people=[...(e.current?[e.current]:[]),...e.line];
    const entries=(listAll?people:people.slice(0,5)).map((p,i)=>{
      const st=e.status(p);
      const actions=role==='reception' && e.line.includes(p) && !p.here ?
        '<div class="row-actions">'+btn('Here','arrive','text-link',p.id)+(!p.late?btn('Late','late','text-link',p.id):'')+'</div>':'';
      return `<li><span class="serial">${number(p.id)}</span><div><b>${p.name}</b> <span class="mins">${p.long?'Long · ':''}${p.minutes} min</span>
        <span class="state">${labels[st]}${p.late?' · Turn kept':''}</span></div>${actions}</li>`;
    }).join('');
    return `<details ${listOpen?'open':''}><summary>Visit order <span>${people.length} left</span></summary>
      ${entries?'<ol>'+entries+'</ol>':''}${people.length>5?btn(listAll?'Show the next 5':'Show all '+people.length,'list'):''}
      ${e.requests.length?'<p>Waiting for the doctor’s answer · '+e.requests.map(p=>p.name).join(', ')+'</p>':''}
      ${e.tomorrow.length?'<p>Tomorrow · '+e.tomorrow.map(p=>p.name).join(', ')+'</p>':''}
      ${e.seen.length?'<p>Finished · '+e.seen.length+'</p>':''}
      </details>`;
  }
  function paintLive(animate) {
    if(!ready || view!=='clinic') return;
    cancelAnimationFrame(liveId);
    const now=Cabinet.snapshot(e);
    const prior=previous || now;
    previous=now;
    const target=$('liveCanvas');
    target.setAttribute('aria-label',now.end?'Clinic closed':now.count+' waiting. '+(e.current?e.current.name+' is with the doctor.':'Doctor free.'));
    const start=performance.now();
    function step(ms) {
      const f=!animate || calm?1:Math.max(0,Math.min(1,(ms-start)/(now.end?690:410)));
      Cabinet.live(target,prior,now,f);
      if(f<1) liveId=requestAnimationFrame(step);
    }
    step(start);
  }
  // Keep the forecast in view when the doctor scrolls the register.
  const clockLine=document.querySelector('.nowbar');
  function keepCloseVisible() {
    const show=view==='clinic' && role==='doctor' && clockLine.getBoundingClientRect().bottom<27;
    $('closingStrip').hidden=!show;
  }
  window.addEventListener('scroll',keepCloseVisible,{passive:true});
  // Every role says which problem it fixes, and how.
  const reasons={
    reception:['One long visit holds up everyone behind it.','Mark each visit short or long. Long ones are kept apart, and nobody is called too early.'],
    patient:['People come early to protect their turn, then sit and wait.','The turn is safe at home. The phone says when to leave. Being late does not lose it.'],
    doctor:['He cannot tell when the evening will end.','He sees the closing time, and it changes only when he says yes.']
  };
  const why=()=>`<dl class="why"><div><dt>Problem</dt><dd>${reasons[role][0]}</dd></div><div><dt>Here</dt><dd>${reasons[role][1]}</dd></div></dl>`;
  function render(animate=false) {
    const old=document.activeElement;
    const focus=old && old.dataset.action;
    const oldId=old && old.dataset.id;
    $('topRoles').querySelectorAll('button').forEach(el=>{
      const key=el.dataset.role;
      el.setAttribute('aria-pressed',String(role===key));
      el.querySelector('span').textContent=key==='doctor' && e.requests.length?'Doctor ('+e.requests.length+')':key[0].toUpperCase()+key.slice(1);
    });
    const more=e.requests.length;
    set('timeNow',clock(e.time));
    set('timeClose',clock(e.close));
    set('closeLabel',e.finished?'Closed at':'Expected close');
    set('closingStrip',(e.finished?'Closed at ':'Expected close ')+clock(e.close));
    keepCloseVisible();
    $('timeClose').classList.toggle('overtime',e.close>CLOSE);
    $('timeActions').innerHTML=e.current ? btn('5 min later','advance','secondary')+(role==='doctor' && !more?'':btn('Next visit','finish','text-link')):'';
    $('timeActions').hidden=!e.current;
    const panel=role==='patient'?phone():e.finished?closed():role==='doctor'?consult():bookForm();
    $('interaction').innerHTML=why()+panel+(feedback?`<p class="feedback">${feedback}</p>`:'');
    $('register').innerHTML=register();
    $('register').hidden=role==='patient';
    const details=$('register').querySelector('details');
    if(details) details.ontoggle=()=>{if(details.isConnected) listOpen=details.open;};
    if(focusRole) {
      $('topRoles').querySelector('[data-role="'+role+'"]').focus({preventScroll:true});
      focusRole=false;
    } else if(focus && old && !old.isConnected) {
      const match=Array.from($('clinic').querySelectorAll('[data-action="'+focus+'"]')).find(node=>node.dataset.id===oldId);
      (match || $('topRoles').querySelector('[aria-pressed=true]')).focus({preventScroll:true});
    }
    if(feedback) say(feedback);
    else say($('interaction').querySelector('h2').textContent+' '+clock(e.time)+'. Expected close '+clock(e.close)+'.');
    paintLive(animate);
  }
  function update(action,id) {
    const p=id?e.find(Number(id)):null,was=e.close;
    feedback='';
    switch(action) {
      case 'book': {
        const q=e.book(kind==='long');if(!q)return;
        lastBook=patientId=q.id;
        kind='short';
        break;
      }
      case 'busy':
        e.busy();
        if(e.requests.length) patientId=e.requests[0].id;
        setRole('doctor');return;
      case 'yes':case 'tomorrow': {
        const who=e.requests.map(q=>q.name).join(', ');
        if(e.decide(action==='yes')) feedback=(action==='yes'?'Tonight · '+who+'. Closing moved from '+clock(was)+' to '+clock(e.close)+' because you said yes.':'Tomorrow · '+who+'. You still close at '+clock(e.close)+'.');
        break;
      }
      case 'view':patientId=p.id;setRole('patient');return;
      case 'late':
        if(e.late(p)) {
          patientId=p.id;
          if(role!=='patient') feedback=p.name+' keeps the turn.'+(p.moved===2?' Two more people go first, so the doctor is not left waiting.':'');
        }
        break;
      case 'leave':e.leave(p);break;
      case 'list':listAll=!listAll;render();return;
      case 'arrive':
        if(e.arrive(p)) {
          patientId=p.id;
          if(role!=='patient') feedback=p.name+' has arrived.';
        }
        break;
      case 'advance':e.advance(5);break;
      case 'alert':e.advance(p.start-e.time-NOTICE);break;
      case 'turn':e.advance(p.start-e.time);break;
      case 'finish':e.finish();break;
      case 'extend':e.extend();feedback='Five more minutes for this visit. Closing is now '+clock(e.close)+', and people at home are called later.';break;
      case 'reset':$('resetBox').showModal();return;
      case 'cancel':$('resetBox').close();return;
      case 'confirm':
        $('resetBox').close();
        e=new Evening();previous=lastBook=null;patientId=4;kind='short';listOpen=true;
        setRole(role);return;
      default:return;
    }
    render(true);
  }
  document.addEventListener('click',ev=>{
    const target=ev.target.closest('button');
    if(!target) return;
    if(target.dataset.role) {setRole(target.dataset.role);return;}
    const {action,id}=target.dataset;
    switch(action) {
      case 'motion':calm=!calm;applyCalm();break;
      case 'home':if(history.state) history.back();else page('story');break;
      case 'try':setRole(role);break;
      case 'play':play();break;
      case 'guide':goStep(0);break;
      case 'next':if(stepNo===5) result();else goStep(stepNo+1);break;
      case 'prev':goStep(stepNo-1);break;
      case 'part':goStep([0,1,3,5][id]);break;
      case 'pause':if(playing) stopFilm();else run();break;
      case 'result':result();break;
      default:update(action,id);
    }
  });
  document.addEventListener('change',ev=>{
    const t=ev.target;
    if(t.name==='kind') {
      kind=t.value;feedback='';render();
      $('interaction').querySelector('input:checked').focus({preventScroll:true});
    }
    if(t.id==='person'){
      patientId=Number(t.value);feedback='';render();
      $('person').focus({preventScroll:true});
    }
  });
  function redraw(){
    if(!ready) return;
    if(view==='story') storyDraw(true);
    else paintLive(false);
  }
  window.addEventListener('resize',()=>{keepCloseVisible();redraw();},{passive:true});
  applyCalm();
  const init=Promise.all([$('vial'),document.querySelector('.wood')].map(img=>
    img.decode?img.decode():new Promise(resolve=>{if(img.complete)resolve();else img.onload=resolve;})
  )).then(()=>{ready=true;redraw();});
  document.fonts.ready.then(()=>{Cabinet.refresh();redraw();});
})();
