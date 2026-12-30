(function cabinetArtwork(){
  'use strict';
  const {today,timed,frame,clock}=Clinic;
  const wood=document.querySelector('.wood'), vial=document.getElementById('vial');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-Math.pow(1-clamp(x),3);
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const slot=i=>1051-127*i, doctor=1300;
  const floors=[434,758];
  // Storyboard beats. The hold just after 7:12 lets both shelves be read together.
  const beats=[[0,0],[.48,2],[2.2,18],[2.96,23],[4.38,39],[6.65,64],[7.1,72],[7.4,72.4],[8.48,72.4],[9.14,78],[11.48,110],[12.01,127],[12.82,131],[13.26,142],[15.02,176],[17.1,197],[18,197]];
  const stills=[0,6,17,23,36,48,58,72.4,82,101,121,143,165,176,191,197];
  function minute(s) {
    for(let i=1;i<beats.length;i++) {
      const [u,a]=beats[i-1], [v,b]=beats[i];
      if(s<=v) return mix(a,b,clamp((s-u)/(v-u)));
    }
    return 197;
  }
  function seconds(m) {
    for(let i=1;i<beats.length;i++) {
      const [u,a]=beats[i-1], [v,b]=beats[i];
      if(m<=b) return mix(u,v,clamp((m-a)/(b-a)));
    }
    return 18;
  }
  const runs=[today,timed].map(r=>({...r,visits:r.visits.map(v=>({...v,a:seconds(v.arrival),s:seconds(v.start),z:seconds(v.end)}))}));
  const pool=new Map();
  function label(c,words,x,y,size,color='#2c2618',family='DM',bold=true,maxWidth) {
    c.fillStyle=color;
    c.font=(bold?'700 ':'400 ')+size+'px '+family;
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(words,x,y,maxWidth||1500);
  }
  function shade(c,x,y,w,h,colors,horizontal=false) {
    const g=c.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));
    c.fillStyle=g;c.fillRect(x,y,w,h);
  }
  function material(key,w,h,paint) {
    if(!pool.has(key)) {
      const obj=document.createElement('canvas');
      obj.width=w;obj.height=h;
      paint(obj.getContext('2d'));
      if(pool.size>70) pool.clear();
      pool.set(key,obj);
    }
    return pool.get(key);
  }
  function bottle(id) {
    return material('b'+id,180,360,g=>{
      g.drawImage(vial,0,0,180,360);
      label(g,String(id).padStart(2,'0'),90,214,82,'#302517','DM',true,145);
    });
  }
  const shadow=()=>material('shadow',240,48,g=>{
    g.scale(1,0.2);
    const fill=g.createRadialGradient(120,120,6,120,120,120);
    fill.addColorStop(0,'#1b0900ed');fill.addColorStop(.54,'#241000a6');fill.addColorStop(1,'#200c0000');
    g.fillStyle=fill;g.fillRect(0,0,240,240);
  });
  function put(c,id,x,floor,lift=0,tilt=0,size=1,alpha=1) {
    c.save();
    c.globalAlpha=alpha*clamp(1-lift/127);
    c.drawImage(shadow(),x-82*size,floor-21,190*size,37);
    c.globalAlpha=alpha;
    c.translate(x,floor-lift);
    c.rotate(tilt);
    c.scale(size,size);
    c.drawImage(bottle(id),-58,-228,116,231);
    c.restore();
  }
  function plaque(c,y,title,small) {
    const size=small?54:43,w=small?465:380,h=small?96:81;
    const x=651;
    // Extend the photographed brass frame with its real ends and screws.
    const metal=material('brass'+w,w,h,g=>{
      g.drawImage(wood,515,455,43,67,0,0,49,h);
      g.drawImage(wood,558,455,190,67,48,0,w-96,h);
      g.drawImage(wood,748,455,44,67,w-49,0,49,h);
    });
    c.drawImage(metal,x-w/2,y-h/2);
    label(c,title,x,y+1,size,'#392b1b','DM',true,w-116);
  }
  function dim(c,r,level) {
    const y=r?526:180,h=r?248:270;
    c.fillStyle='rgba(24,10,4,'+(.78*clamp(level))+')';
    c.fillRect(1172,y,277,h);
  }
  function waitClock(c,y,m) {
    const x=354;
    c.save();c.translate(x,y-114);
    c.strokeStyle='#f5ddb1';c.lineWidth=6;
    c.beginPath();c.arc(0,0,68,0,Math.PI*2);c.stroke();
    c.lineCap='round';
    for(let i=0;i<12;i++) {
      c.rotate(Math.PI/6);
      c.beginPath();c.moveTo(0,-55);c.lineTo(0,-49);c.stroke();
    }
    c.rotate(Math.PI+m*Math.PI/360);
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-28);c.stroke();
    c.rotate(-Math.PI-m*Math.PI/360 + m*Math.PI/30);
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-42);c.stroke();
    c.restore();
    label(c,'Doctor alone',715,y-160,50,'#fff1d1','DM',true);
    label(c,Math.round(m)+' min',715,y-78,74,'#fff1d1','Fraunces',false);
  }
  function note(c,y,message,caption,visibility=1) {
    if(visibility<=0) return;
    c.save();
    c.translate(390-(1-visibility)*196,y-116);
    c.rotate(-.025-(1-visibility)*.16);
    c.globalAlpha=visibility;
    c.fillStyle='#26090087';c.fillRect(-235,-78,480,180);
    shade(c,-240,-90,480,180,['#fff5d8','#f1e1b9','#ffefcf'],true);
    c.fillStyle='#37563b';c.fillRect(-240,-90,13,180);
    label(c,caption,0,-40,42,'#5b5439','DM',false,434);
    label(c,message,3,30,63,'#21482e','DM',true,440);
    c.restore();
  }
  function shutter(c,row,progress,close,small) {
    if(progress<=0) return;
    const y=row?525:180, h=row?251:270;
    // Tambour slats sampled from the actual grain. Both sections drop into
    // their frame, then the small brass closing plate settles against the stop.
    const tambour=material('roll',1364,270,g=>{
      for(let i=0;i<9;i++) {
        const v=30*i;
        g.drawImage(wood,180,226+i*20,900,26,0,v,1364,30);
        shade(g,0,v,1364,30,['#260e01ef','#faba665a','#75301618','#46150433','#190500bb']);
      }
      shade(g,0,0,1364,270,['#180801cc','#321a0022','#41240408','#1805007a'],true);
      shade(g,0,0,1364,270,['#100200ab','#43200022','#4d1c0033','#200700a6']);
      shade(g,0,257,1364,13,['#e4a865','#613109','#2b0f02']);
    });
    const p=clamp(progress);
    c.save();c.beginPath();c.rect(85,y,1055,h);c.rect(1172,y,278,h);c.clip();
    for(let i=0;i<2;i++) {
      const x=i?1172:85,w=i?278:1055,q=clamp((p-.11*i)/.75);
      const down=q*q;
      const bounce= Math.sin(clamp((p-.75-.11*i)/.14)*Math.PI)*7;
      c.drawImage(tambour,x-85,0,w,270,x,y-h*(1-down)-bounce,w,h);
    }
    c.restore();
    const q=clamp((p-.60)/.38);
    if(!q || close===null) return;
    c.save();c.translate(610,y+h/2-38*(1-ease(q)));
    c.globalAlpha=ease(q);c.rotate((1-q)*-.052);
    const w=small?788:696;
    c.fillStyle='#210c008c';c.fillRect(-w/2+4,-81,w,176);
    shade(c,-w/2,-87,w,174,['#ad7938','#f2d697','#b38b48','#f1c478','#a7763f'],true);
    c.fillStyle=row?'#244633':'#503623';c.fillRect(-w/2+6,-81,w-12,162);
    c.strokeStyle='#d6b783';c.lineWidth=2;c.strokeRect(-w/2+14,-73,w-28,146);
    label(c,'Closed  '+clock(close),0,6,small?81:75,'#fff1d5','Fraunces',false,w-70);
    c.restore();
  }
  function base(canvas,height) {
    const css=canvas.clientWidth || 650;
    const w=Math.min(1600,Math.max(768,Math.round(css*Math.min(2.5,devicePixelRatio||1))));
    if(canvas.width!==w) {canvas.width=w;canvas.height=Math.round(height*w/1536);}
    const c=canvas.getContext('2d');
    c.setTransform(w/1536,0,0,canvas.height/height,0,0);
    c.clearRect(0,0,1536,height);
    return {c,small:css<506};
  }
  function parked(c,row,a) {
    a.waiting.forEach((p,i)=>put(c,p.id,slot(i),floors[row]));
    if(a.current) put(c,a.current.id,doctor,floors[row],0,0,1.005);
  }
  function moving(c,row,run,s) {
    const floor=floors[row];
    // Positions derive from a common clock so reverse scrubbing also works.
    for(let i=run.visits.length-1;i>=0;i--) {
      const v=run.visits[i];
      if(s<v.a || s>=v.z+.21) continue;
      if(s>=v.z) {
        const u=clamp((s-v.z)/.21);
        put(c,v.id,doctor+71*u,floor,55*ease(u),.17*u,1-.46*u,1-smooth(u));
      } else if(s>=v.s) {
        const u=clamp((s-v.s)/.34);
        const arc=Math.sin(u*Math.PI);
        const settle=Math.sin(clamp((u-.7)/.3)*Math.PI);
        put(c,v.id,mix(slot(0),doctor,smooth(u)),floor,24*arc-4*settle,-.15*Math.sin(u*Math.PI*2),1+.035*arc, v.s===v.a ? ease(u*2.3) : 1);
      } else {
        let ahead=0;
        for(let j=i-1;j>=0;j--) {
          const start=run.visits[j].s;
          const d=s-start-.03*(i-j);
          if(d<.33) ahead+=1-smooth(d/.30);
        }
        const x=slot(ahead);
        const q=clamp((s-v.a)/(.145+x/2500));
        const incoming=1-ease(q);
        const land=Math.sin(clamp((q-.68)/.32)*Math.PI);
        const step=Math.abs(Math.sin(Math.PI*ahead));
        put(c,v.id,mix(122,x,1-incoming),floor,46*incoming+8*Math.sin(q*Math.PI)+step*6-4*land,
          -.21*incoming+.053*land-step*.025,1-.31*incoming,ease(q*1.7));
      }
    }
  }
  // cover: how far each shelf is rolled shut, so a story step can show one shelf at a time.
  function film(canvas,sec,calm,poster,cover=[0,0]) {
    const {c,small}=base(canvas,1024);
    const min=poster?70:calm ? stills.filter(t=>t<=minute(sec)).pop() : minute(sec);
    const report=[];
    runs.forEach((run,row)=>{
      const a=frame(run,min);
      report.push(a);
      const floor=floors[row];
      if(!poster && !a.current) dim(c,row,1);
      if(!poster && min<run.visits[0].start && !row) waitClock(c,floor,min);
      if(!poster && row && !a.closed) {
        // Each slip precedes the matching arrival by its actual travel time.
        const next=run.visits.find(v=>[3,8,11].includes(v.id) && v.start-Clinic.NOTICE<=min && v.arrival>min);
        if(next) {
          const show=calm?1:Math.min(ease((sec-seconds(next.start-Clinic.NOTICE))/.18),ease((next.a-sec)/.12));
          note(c,floor,'Leave now','No. '+String(next.id).padStart(2,'0'),show);
        }
      }
      if(poster || calm) parked(c,row,a);else moving(c,row,run,sec);
      if(a.current && !poster) {
        const fraction=(min-a.current.start)/a.current.duration;
        c.fillStyle='#392309';c.fillRect(1185,floor+5,248,9);
        c.fillStyle='#ffdc8e';c.fillRect(1185,floor+5,248*fraction,9);
      }
      if(!poster && !calm && sec<.52) shutter(c,row,1-sec/.52,null,small);
      if(a.closed) shutter(c,row,calm?1:(sec-seconds(run.close)-.08)/.63,run.close,small);
      if(cover[row]>0) shutter(c,row,cover[row],null,small);
      plaque(c,row?817:488,row?'Called in time':'Today',small);
    });
    return {min,report};
  }
  // The shared evening uses one shelf. Changes lift just the bottles affected.
  function snapshot(e) {
    const marks=[];
    const waiting=e.line.filter(p=>p.here);
    waiting.slice(0,8).forEach((p,i)=>marks.push({id:p.id,x:slot(i)}));
    if(e.current) marks.push({id:e.current.id,x:doctor});
    return {marks,count:waiting.length,end:e.finished,close:e.close,
      active:e.current && e.current.id};
  }
  function live(canvas,a,b,f) {
    const {c,small}=base(canvas,690);
    c.drawImage(wood,0,0,1536,445,0,0,1536,445);
    c.drawImage(wood,0,773,1536,251,0,445,1536,245);
    if(!b.active) dim(c,0,1);
    const q=smooth(f);
    const arc=Math.sin(q*Math.PI);
    if(!b.end && b.count<4) {
      label(c,b.count+' waiting',388,321,small?68:58,'#f7dfba','Fraunces',false);
    }
    if(f<1) a.marks.filter(m=>!b.marks.some(n=>n.id===m.id)).forEach(m=>{
      put(c,m.id,m.x+54*q,433,40*q,.08*q,1-q*.36,1-q);
    });
    b.marks.forEach(m=>{
      const before=a.marks.find(n=>n.id===m.id);
      const x=before ? before.x : m.x-153;
      const up=x===m.x ? 0 : arc;
      put(c,m.id,mix(x,m.x,q),434,up*42,-up*.08,1+up*.047,before?1:ease(f));
    });
    if(b.end) shutter(c,0,f,b.close,small);
    const caption=b.end?'Closed':b.count>8?b.count+' waiting':b.active?'Doctor · '+String(b.active).padStart(2,'0'):'Waiting';
    plaque(c,486,caption,small);
  }
  function refresh(){pool.clear();}
  window.Cabinet={film,live,snapshot,refresh,minute};
})();
