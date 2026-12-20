'use strict';
// One video decoder for the entire session. All interaction effects are optional.
window.studioMotion=(()=>{
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=window.matchMedia('(max-width: 760px)');
  const video=document.createElement('video');
  video.muted=true;
  video.defaultMuted=true;
  video.loop=true;
  video.preload='auto';
  video.playsInline=true;
  video.disablePictureInPicture=true;
  video.setAttribute('aria-hidden','true');
  video.setAttribute('playsinline','');
  video.setAttribute('muted','');
  video.className='drape';
  const $=s=>document.querySelector(s);
  let host,button,onscreen=true,paused=false; // starts playing; the pause button is the visitor's control
  let blocked=false,unavailable=false,busy=false;
  function label(){
    if(!button)return;
    const play=paused||blocked;
    button.hidden=unavailable;
    button.title=play?'Play fabric motion':'Pause fabric motion';
    button.setAttribute('aria-label',button.title);
    button.classList.toggle('play',play);
  }
  function sync(){
    label();
    if(paused||document.hidden||$('#panel')?.open){
      document.querySelectorAll('.item .swatch.flow').forEach(release);
    }
    if(!host?.isConnected||paused||document.hidden||!onscreen||unavailable||$('#panel')?.open){
      if(!video.paused)video.pause();
      return;
    }
    if(!video.src)video.src='assets/drape.mp4';
    if(!video.paused||busy||blocked)return;
    busy=true;
    const result=video.play();
    if(!result){busy=false;return;}
    result.catch(e=>{
      if(e.name!=='AbortError')blocked=true;
    }).finally(()=>{busy=false;label();if(video.paused&&!blocked)sync();});
  }
  video.addEventListener('playing',()=>video.classList.add('ready'));
  video.addEventListener('error',()=>{unavailable=true;video.classList.remove('ready');label();});
  const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.target===host)onscreen=entry.isIntersecting;
    sync();
  }):null;
  function mount(){
    const destination=$('#app .fabric');
    if(destination===host)return;
    observer?.disconnect();
    host=destination;button=host?.querySelector('.motion-switch');
    if(!host){sync();return;}
    host.prepend(video);
    onscreen=true;
    if(button)button.onclick=()=>{paused=!(paused||blocked);blocked=false;sync();};
    observer?.observe(host);
    sync();
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',()=>video.pause());
  // If the phone blocked autoplay (power saver, data saver), the first touch or key press starts it.
  const wake=e=>{if(blocked&&!paused&&!(e.target.closest&&e.target.closest('.motion-switch'))){blocked=false;sync();}};
  ['pointerdown','touchstart','keydown','click'].forEach(t=>document.addEventListener(t,wake,{passive:true}));
  video.addEventListener('suspend',()=>{if(!paused&&!blocked&&video.paused)sync();});
  const curve='cubic-bezier(.19,.78,.21,1)';
  function animate(el,frames,duration,delay=0){
    if(!el?.animate||reduce.matches||document.hidden)return;
    return el.animate(frames,{duration:narrow.matches?Math.round(duration*.85):duration,
      delay,easing:curve,fill:'backwards'});
  }
  function lift(el,delay=0,y=14,x=0,ms=305){
    return animate(el,[{opacity:0,transform:'translate3d('+x+'px,'+y+'px,0)'},{opacity:1,transform:'none'}],ms,delay);
  }
  function intro(){
    lift($('.signature'),30,12,0,540);
    lift($('#signin')||$('.status'),65,16,0,440);
  }
  function enter(){
    // Move only the cloth over the new screen, never a snapshot of the PIN form.
    const old=$('#app .textile');
    if(!old||reduce.matches||!old.animate)return;
    const box=old.getBoundingClientRect();
    const curtain=document.createElement('div');
    curtain.className='curtain';
    curtain.setAttribute('aria-hidden','true');
    curtain.inert=true;
    Object.assign(curtain.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    const logo=old.querySelector('.signature');
    if(logo)curtain.append(logo.cloneNode(true));
    document.body.append(curtain);
    const end=narrow.matches?'translate3d(0,-103%,0)':'translate3d(-103%,0,0)';
    const a=animate(curtain,[{transform:'none'},{transform:end}],425);
    if(a)a.onfinish=a.oncancel=()=>curtain.remove();else curtain.remove();
  }
  function page(previous,value){
    const sections=['Orders','Activity','Settings'];
    const direction=Math.sign(sections.indexOf(value)-sections.indexOf(previous));
    const first=!previous;
    if(first)lift($('header'),0,-8,0,330);
    lift($('.banner-title'),first?85:0,first?14:0,first?0:direction*18,350);
    lift($('.banner .solid'),first?110:0,8);
    const delay=first?95:10;
    for(const s of ['.metrics','#settings','.history']){
      const block=$('#main '+s);
      if(s==='.history'&&block)Array.from(block.children).slice(0,7).forEach((line,i)=>lift(line,delay+i*20,10));
      else lift(block,delay,12,first?0:direction*9);
    }
    lift($('.toolbar'),delay+35,12);
    rows(delay+55);
  }
  function rows(delay=0){
    lift($('.columns'),delay,7);
    const visible=document.querySelectorAll('.item');
    const cap=Math.min(visible.length,narrow.matches?5:8);
    for(let i=0;i<cap;i++)lift(visible[i],delay+i*17,12,0,265);
  }
  function sheet(wasOpen,back){
    sync();
    if(wasOpen)lift($('#panel .inside'),0,0,back?16:-14,215);
  }
  function beforeReorder(rows){
    if(reduce.matches||$('#panel')?.open)return;
    const positions=new Map();
    for(const row of rows){
      const box=row.getBoundingClientRect();
      if(box.bottom>=0&&box.top<=window.innerHeight)positions.set(row.dataset.id,box.top);
    }
    return ()=>{
      const moves=[];
      for(const row of document.querySelectorAll('.item')){
        if(!positions.has(row.dataset.id))continue;
        const offset=positions.get(row.dataset.id)-row.getBoundingClientRect().top;
        if(Math.abs(offset)>1&&Math.abs(offset)<200)moves.push([row,offset]);
      }
      for(const [el,y] of moves)animate(el,[{transform:'translateY('+y+'px)'},{transform:'none'}],240);
    };
  }
  // Every swatch clips a different section of a single pre-rendered cloth loop.
  // The frame stays pinned. Only its woven surface moves.
  const leases=new WeakMap();
  function release(el){
    if(!el)return;
    clearTimeout(leases.get(el));
    el.classList.remove('flow');
    leases.set(el,setTimeout(()=>el.classList.remove('primed'),240));
  }
  function wave(el,hold=false){
    if(!el||reduce.matches||paused||document.hidden)return;
    clearTimeout(leases.get(el));
    el.classList.add('primed');
    el.classList.add('flow');
    if(!hold)leases.set(el,setTimeout(()=>release(el),1850));
  }
  function swatchFor(target){
    return target?.closest?.('.item')?.querySelector('.swatch')||target?.closest?.('.swatch');
  }
  document.addEventListener('pointerover',event=>{
    if(event.pointerType==='touch')return;
    const cloth=swatchFor(event.target);
    if(cloth&&cloth!==swatchFor(event.relatedTarget))wave(cloth,true);
  },{passive:true});
  document.addEventListener('pointerout',event=>{
    if(event.pointerType==='touch')return;
    const cloth=swatchFor(event.target);
    if(cloth&&cloth!==swatchFor(event.relatedTarget))release(cloth);
  },{passive:true});
  document.addEventListener('pointerdown',event=>{
    if(event.isPrimary&&event.pointerType!=='mouse')wave(swatchFor(event.target));
  },{passive:true});
  document.addEventListener('focusin',event=>{
    if(event.target.classList?.contains('identity')&&event.target.matches(':focus-visible'))wave(swatchFor(event.target));
  });
  return {mount,intro,enter,page,rows,sheet,sync,beforeReorder,wave};
})();
