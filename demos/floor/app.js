import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=s=>document.querySelector(s);
const canvas=$('#c'), stage=$('#stage');
const W=6, D=4.5, H=2.7;               // room metres
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;   // no tone mapping: keeps catalogue colours true
const scene=new THREE.Scene(); scene.background=new THREE.Color('#e8e4dc');
const pm=new THREE.PMREMGenerator(renderer);
scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture; scene.environmentIntensity=0.35;
const camera=new THREE.PerspectiveCamera(48,1,0.1,60);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true; controls.dampingFactor=0.09; controls.minDistance=0.8; controls.maxDistance=11;
controls.maxPolarAngle=Math.PI*0.495; controls.screenSpacePanning=false;

/* ---------- loop: render on demand ---------- */
let running=false, idle=0, tween=null, split=null;
function kick(){idle=0; if(!running){running=true; requestAnimationFrame(frame);}}
controls.addEventListener('change',kick);
function frame(t){
  let moved=controls.update();
  if(tween){const k=Math.min(1,(t-tween.t0)/tween.ms), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    camera.position.lerpVectors(tween.p0,tween.p1,e); controls.target.lerpVectors(tween.q0,tween.q1,e); camera.lookAt(controls.target);
    if(k>=1) tween=null; moved=true;}
  draw(); idle=moved?0:idle+1;
  if(idle<40) requestAnimationFrame(frame); else running=false;
}
function draw(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(split===null){renderer.setScissorTest(false); floor.material=matAfter; renderer.render(scene,camera);}
  else{const x=Math.round(split*w); renderer.setScissorTest(true);
    renderer.setScissor(0,0,x,h); floor.material=matBefore; renderer.render(scene,camera);
    renderer.setScissor(x,0,w-x,h); floor.material=matAfter; renderer.render(scene,camera);}
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h;
  const wide=w/h; camera.fov=wide<0.9?64:48; camera.updateProjectionMatrix(); kick();}
new ResizeObserver(resize).observe(stage);

/* ---------- room ---------- */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.9,metalness:0,...o});
const wallM=std('#e2ddd4',{side:THREE.FrontSide}), ceilM=std('#f6f4f0'), trimM=std('#f9f8f5',{roughness:.6});
function plane(w,h,m,pos,rot){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(...pos);p.rotation.set(...rot);scene.add(p);return p;}
// floor (uv in metres so plank rotation/scale never shears)
const fg=new THREE.PlaneGeometry(W,D); {const uv=fg.attributes.uv,pos=fg.attributes.position; for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i),pos.getY(i));}
const matBefore=std('#b9b5ad',{roughness:.95}), matAfter=std('#c8a070',{roughness:.5,metalness:0,envMapIntensity:1});
const floor=new THREE.Mesh(fg,matAfter); floor.rotation.x=-Math.PI/2; scene.add(floor);
plane(W,D,ceilM,[0,H,0],[Math.PI/2,0,0]);
// back wall with window hole
{const s=new THREE.Shape(); s.moveTo(-W/2,0); s.lineTo(W/2,0); s.lineTo(W/2,H); s.lineTo(-W/2,H); s.closePath();
 const h=new THREE.Path(); const x0=-1.9,x1=0.9,y0=.75,y1=2.2; h.moveTo(x0,y0); h.lineTo(x0,y1); h.lineTo(x1,y1); h.lineTo(x1,y0); h.closePath(); s.holes.push(h);
 const m=new THREE.Mesh(new THREE.ShapeGeometry(s),wallM); m.position.z=-D/2; scene.add(m);
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(4,2.6),new THREE.MeshBasicMaterial({color:'#bfe0ff'})); sky.position.set(-.5,1.5,-D/2-.4); scene.add(sky); window.__sky=sky;
 const fr=std('#f3f1ec'); const bar=(w,h,x,y)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.08),fr); b.position.set(x,y,-D/2+.02); scene.add(b);};
 bar(2.84,.06,-.5,y0);bar(2.84,.06,-.5,y1);bar(.06,1.5,x0,1.475);bar(.06,1.5,x1,1.475);bar(.04,1.45,-.5,1.475);bar(2.8,.04,-.5,1.475);}
plane(W,H,wallM,[-W/2,H/2,0],[0,Math.PI/2,0]);   // left
plane(W,H,wallM,[W/2,H/2,0],[0,-Math.PI/2,0]);   // right
plane(W,H,wallM,[0,H/2,D/2],[0,Math.PI,0]);      // front (invisible from outside)
const sk=(w,d,x,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.1,d),trimM);b.position.set(x,.05,z);scene.add(b);};
sk(W,.02,0,-D/2+.012);sk(W,.02,0,D/2-.012);sk(.02,D,-W/2+.012,0);sk(.02,D,W/2-.012,0);

/* fake contact shadows (one shared gradient texture) */
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);
 r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const shM=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});
function shadow(g,w,d,x,z,k=1.25){const m=new THREE.Mesh(new THREE.PlaneGeometry(w*k,d*k),shM);m.rotation.x=-Math.PI/2;m.position.set(x,.004,z);g.add(m);}
function box(g,w,h,d,x,y,z,m){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);return b;}

const living=new THREE.Group(), bedroom=new THREE.Group(); scene.add(living,bedroom);
const sofaM=std('#8a6f5a'),sofaD=std('#6f5744'),wood=std('#5a4332',{roughness:.6}),white=std('#f1efea'),grey=std('#6c727a'),rugM=std('#d8d2c6'),green=std('#3f6b4a'),pot=std('#a56b48');
// living room
{const g=living;
 box(g,2.2,.01,1.5,0,.006,.6,rugM); // rug
 shadow(g,2.2,.9,0,-1.55,1.1);
 box(g,2.3,.4,.95,0,.22,-1.55,sofaM); box(g,2.3,.45,.22,0,.6,-1.95,sofaD); box(g,.22,.28,.95,-1.12,.5,-1.55,sofaD); box(g,.22,.28,.95,1.12,.5,-1.55,sofaD);
 [-.5,.5].forEach(x=>box(g,.5,.12,.5,x,.5,-1.5,std('#c9a98a')));
 shadow(g,1.2,.7,0,.35,1.4); box(g,1.1,.05,.6,0,.38,.35,wood); [[-.5,-.25],[.5,-.25],[-.5,.25],[.5,.25]].forEach(([x,z])=>box(g,.05,.36,.05,x,.18,.35+z,wood));
 box(g,.28,.1,.2,.2,.45,.35,white);
 // tv unit on right wall
 shadow(g,.5,1.8,W/2-.3,0,1.2); box(g,.45,.5,1.8,W/2-.25,.25,0,wood); box(g,.06,.7,1.1,W/2-.1,1.15,0,std('#16181b',{roughness:.3}));
 // plant
 shadow(g,.6,.6,-2.5,-1.7); const p=new THREE.Mesh(new THREE.CylinderGeometry(.18,.14,.35,12),pot);p.position.set(-2.5,.18,-1.7);g.add(p);
 [[0,.8,0,.38],[.1,1.2,.05,.3],[-.1,1.5,-.05,.22]].forEach(([x,y,z,r])=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),green);s.position.set(-2.5+x,y,-1.7+z);g.add(s);});
 // floor lamp
 const l=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1.5,6),grey);l.position.set(1.75,.75,-1.85);g.add(l);
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,.28,16,1,true),new THREE.MeshBasicMaterial({color:'#fff1cf',side:THREE.DoubleSide}));sh.position.set(1.75,1.6,-1.85);g.add(sh);
 // art
 box(g,.9,.6,.03,.4,1.55,-D/2+.03,std('#d4b68c')); box(g,.8,.5,.02,.4,1.55,-D/2+.05,std('#4d6f8a'));
 box(g,.7,.5,.03,1.9,1.5,-D/2+.03,std('#d4b68c'));
}
// bedroom
{const g=bedroom;
 box(g,2.4,.01,1.9,0,.006,.1,rugM);
 shadow(g,1.9,2.1,0,-1.0,1.1); box(g,1.7,.3,2.1,0,.2,-1.15,wood); box(g,1.6,.22,1.95,0,.45,-1.1,white);
 box(g,1.7,.95,.1,0,.65,-2.15,wood); [-.45,.45].forEach(x=>box(g,.6,.14,.35,x,.62,-1.85,std('#dbe3ea')));
 box(g,1.65,.08,1.2,0,.58,-.7,std('#7f94a8'));
 [-1.2,1.2].forEach(x=>{shadow(g,.5,.5,x,-1.95);box(g,.45,.5,.4,x,.25,-1.95,wood);const l=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),new THREE.MeshBasicMaterial({color:'#fff1cf'}));l.position.set(x,.65,-1.95);g.add(l);});
 shadow(g,.7,2.0,-W/2+.35,.3,1.2); box(g,.6,2.2,2.0,-W/2+.32,1.1,.3,std('#d9d4ca'));
 box(g,.9,.5,.03,0,1.7,-D/2+.03,std('#d4b68c'));
}
bedroom.visible=false;

/* lights */
const hemi=new THREE.HemisphereLight('#ffffff','#bbb5aa',1.25), sun=new THREE.DirectionalLight('#fff4e0',1.9), lamp=new THREE.PointLight('#ffb35c',0,7,1.6);
sun.position.set(-2,4,5); lamp.position.set(1.4,1.5,-1.5); scene.add(hemi,sun,lamp);
const LIGHT={day:{bg:'#e8e4dc',sky:'#bfe0ff',hemi:1.25,sun:1.9,sunC:'#fff4e0',lamp:0,env:.35},
  eve:{bg:'#2a2630',sky:'#e9895a',hemi:.45,sun:.35,sunC:'#ff9a5c',lamp:3.4,env:.15}};
function setLight(k){const L=LIGHT[k]; scene.background.set(L.bg); window.__sky.material.color.set(L.sky); hemi.intensity=L.hemi; sun.intensity=L.sun; sun.color.set(L.sunC); lamp.intensity=L.lamp; scene.environmentIntensity=L.env; kick();}

/* ---------- camera views ---------- */
const V={Overview:[[-1.2,3.7,5.6],[0,.1,-.3]],Inside:[[.4,2.0,3.5],[-.1,.1,-.9]],Floor:[[0,3.6,1.6],[0,0,.15]],Corner:[[-2.6,1.4,1.9],[1,.35,-1.1]],Window:[[2.3,1.35,1.6],[-1.2,.8,-2.2]]};
function goto(n,instant){const [p,q]=V[n]; if(instant){camera.position.set(...p);controls.target.set(...q);camera.lookAt(controls.target);controls.update();kick();return;}
  tween={t0:performance.now(),ms:1100,p0:camera.position.clone(),p1:new THREE.Vector3(...p),q0:controls.target.clone(),q1:new THREE.Vector3(...q)}; kick();}
Object.keys(V).forEach(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{goto(n);document.querySelectorAll('#views button').forEach(x=>x.classList.toggle('on',x===b));};$('#views').append(b);});
['pointerdown','wheel','touchstart'].forEach(e=>canvas.addEventListener(e,()=>{tween=null;},{passive:true}));

/* ---------- textures / floors ---------- */
let cat=[], byId=new Map(), cur=null, prev=null, scale=1, angle=0;
const loader=new THREE.TextureLoader(), cache=new Map(); const aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
function getTex(it){ if(cache.has(it.id)) return cache.get(it.id);
  const p=new Promise((res,rej)=>loader.load('tex/'+it.id+'.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=aniso;res(t);},undefined,rej));
  cache.set(it.id,p); return p;}
function applyXform(){ for(const [m,it] of [[matAfter,cur],[matBefore,prev]]){ if(!it||!m.map) continue; const t=m.map, wl=1.22*scale, hl=wl/it.ar;
  t.center.set(0,0); t.rotation=angle; t.repeat.set(1/wl,1/hl); t.offset.set(0,0); t.updateMatrix(); if(m.bumpMap) m.bumpMap.matrix.copy(t.matrix);} }
function setMat(m,tex,it){ m.map=tex; m.bumpMap=tex; m.bumpScale=.6; m.color.set('#ffffff'); m.needsUpdate=true; }
async function pick(id,{fromHash=false}={}){
  const it=byId.get(id); if(!it||it===cur) return; $('#load').style.display='block';
  const tex=await getTex(it).catch(()=>null); $('#load').style.display='none'; if(!tex) return;
  if(cur && split===null) prev=cur; else if(cur&&!prev) prev=cur;
  cur=it; setMat(matAfter,tex,it); if(prev&&prev!==it) getTex(prev).then(pt=>{setMat(matBefore,pt,prev);applyXform();kick();}); applyXform();
  $('#nowN').textContent=it.name+(it.code?' '+it.code:''); $('#nowS').textContent=it.brand+' · '+it.collection;
  document.querySelectorAll('.sw').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
  if(!fromHash) history.replaceState(null,'','#'+id); if(!$('#drawer').classList.contains('open')) centerSel(); kick(); }

/* ---------- swatch strip, tabs, drawer ---------- */
let tab='All', query='';
const keep=it=>{const q=query.trim().toLowerCase(); return (tab==='All'||it.brand+' · '+it.collection===tab)&&(!q||(it.name+' '+it.code+' '+it.brand+' '+it.collection).toLowerCase().includes(q));};
function swatch(it){const bt=document.createElement('button');bt.className='sw';bt.dataset.id=it.id;bt.setAttribute('aria-pressed',!!cur&&cur.id===it.id);
  const im=document.createElement('img');im.className='im';im.loading='lazy';im.alt='';im.src='th/'+it.id+'.jpg';
  const sp=document.createElement('span');sp.textContent=it.name;const sm=document.createElement('small');sm.textContent=(it.code?it.code+' · ':'')+it.collection.replace(/ \(.*/,'');
  bt.append(im,sp,sm);bt.onclick=()=>{pick(it.id);};return bt;}
function buildTabs(){const T=$('#tabs');T.textContent='';const names=['All',...new Set(cat.map(i=>i.brand+' · '+i.collection))];
  names.forEach(n=>{const b=document.createElement('button');b.textContent=n.replace(/ \(.*/,'');b.className=n===tab?'on':'';b.onclick=()=>{tab=n;buildTabs();buildStrip();$('#strip').scrollLeft=0;};T.append(b);});}
function buildStrip(){const S=$('#strip');S.textContent='';const items=cat.filter(keep);
  if(!items.length){S.innerHTML='<div class="empty">No flooring matches.</div>';return;} items.forEach(it=>S.append(swatch(it)));}
function buildGrid(){const L=$('#gl');L.textContent='';const items=cat.filter(it=>{const q=query.trim().toLowerCase();return !q||(it.name+' '+it.code+' '+it.brand+' '+it.collection).toLowerCase().includes(q);});
  if(!items.length){L.innerHTML='<div class="empty">No flooring matches.</div>';return;}
  const groups={};items.forEach(it=>{((groups[it.brand]??={})[it.collection]??=[]).push(it);});
  for(const [b,cols] of Object.entries(groups)){const h=document.createElement('h3');h.textContent=b;L.append(h);
    for(const [c,its] of Object.entries(cols)){const h4=document.createElement('h4');h4.textContent=c;L.append(h4);const g=document.createElement('div');g.className='grid';
      its.forEach(it=>{const bt=swatch(it);bt.onclick=()=>{pick(it.id);closeDrawer();};g.append(bt);});L.append(g);}}}
function onQ(v){query=v;$('#q').value=v;$('#q2').value=v;buildStrip();if($('#drawer').classList.contains('open'))buildGrid();}
$('#q').addEventListener('input',ev=>onQ(ev.target.value)); $('#q2').addEventListener('input',ev=>onQ(ev.target.value));
function openDrawer(){buildGrid();$('#drawer').classList.add('open');setTimeout(()=>{const s=$('#gl .sw[aria-pressed=true]');s&&s.scrollIntoView({block:'center'});},30);}
function closeDrawer(){$('#drawer').classList.remove('open');}
$('#all').onclick=openDrawer; $('#x').onclick=closeDrawer; $('#drawer').addEventListener('click',ev=>{if(ev.target.id==='drawer')closeDrawer();});
addEventListener('keydown',ev=>{if(ev['key']==='Escape'){closeDrawer();$('#pop').classList.remove('open');}});
const strip=$('#strip'); const step=()=>Math.max(200,strip.clientWidth*.8);
$('#pv').onclick=()=>strip.scrollBy({left:-step(),behavior:'smooth'}); $('#nx').onclick=()=>strip.scrollBy({left:step(),behavior:'smooth'});
strip.addEventListener('wheel',ev=>{if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX)){strip.scrollLeft+=ev.deltaY;ev.preventDefault();}},{passive:false});
function centerSel(){const s=strip.querySelector('.sw[aria-pressed=true]'); if(s) strip.scrollTo({left:s.offsetLeft-(strip.clientWidth-s.offsetWidth)/2,behavior:'smooth'});}

/* ---------- controls ---------- */
function seg(el,opts,def,fn){opts.forEach(([k,l])=>{const b=document.createElement('button');b.textContent=l;b.setAttribute('aria-pressed',k===def);
  b.onclick=()=>{el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(k);};el.append(b);});}
seg($('#rooms'),[['l','Living'],['b','Bedroom']],'l',k=>{living.visible=k==='l';bedroom.visible=k==='b';lamp.position.set(k==='l'?1.4:-1.2,1.5,k==='l'?-1.5:-1.5);kick();});
seg($('#light'),[['day','Day'],['eve','Evening']],'day',setLight);
seg($('#dir'),[[0,'Along'],[Math.PI/4,'Diagonal'],[Math.PI/2,'Across']],0,a=>{angle=a;applyXform();kick();});
$('#scale').addEventListener('input',e=>{scale=+e.target.value;applyXform();kick();});
$('#cust').onclick=()=>{const o=$('#pop').classList.toggle('open');$('#cust').setAttribute('aria-expanded',o);};
// before / after
const cmp=$('#cmp'), knob=$('#knob');
function setSplit(v){split=v; cmp.style.display=v===null?'none':'block'; if(v!==null){cmp.querySelector('.bar').style.left=(v*100)+'%'; } kick();}
$('#cmpBtn').onclick=e=>{const on=split===null; e.currentTarget.setAttribute('aria-pressed',on); if(on){ if(!prev){prev=null;matBefore.map=null;matBefore.bumpMap=null;matBefore.color.set('#b9b5ad');matBefore.needsUpdate=true;} setSplit(.5);} else setSplit(null);};
$('#pin').onclick=()=>{ if(!cur) return; prev=cur; getTex(cur).then(t=>{setMat(matBefore,t,cur);applyXform();kick();}); };
let drag=false; const mv=x=>{const r=stage.getBoundingClientRect(); setSplit(Math.min(.97,Math.max(.03,(x-r.left)/r.width)));};
knob.addEventListener('pointerdown',e=>{drag=true;knob.setPointerCapture(e.pointerId);});
knob.addEventListener('pointermove',e=>{if(drag)mv(e.clientX);}); knob.addEventListener('pointerup',()=>drag=false);
knob.addEventListener('keydown',e=>{if(split!==null&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){setSplit(Math.min(.97,Math.max(.03,split+(e.key==='ArrowLeft'?-.03:.03))));}});

/* ---------- boot ---------- */
goto('Inside',true);
fetch('catalog.json').then(r=>r.json()).then(async c=>{cat=c; c.forEach(i=>byId.set(i.id,i)); buildTabs();buildStrip();
  const h=location.hash.slice(1); const start=byId.has(h)?h:(c.find(i=>i.name==='Natural Halifax Oak')||c[0]).id; await pick(start,{fromHash:true}); centerSel();
  setTimeout(()=>goto('Overview'),400);});
window.__dbg={goto,pick,setLight,setSplit,get floor(){return floor}};
