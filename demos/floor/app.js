import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const $=s=>document.querySelector(s);
const canvas=$('#c'), stage=$('#stage');
const W=6.6, D=4.8, H=2.9;               // room metres
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'default'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.NeutralToneMapping; renderer.toneMappingExposure=1.0;   // Khronos neutral: keeps catalogue colours true
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(); scene.background=new THREE.Color('#2a2724');
const pm=new THREE.PMREMGenerator(renderer);
scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
const camera=new THREE.PerspectiveCamera(40,1,0.1,60);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true; controls.dampingFactor=0.08; controls.minDistance=0.7; controls.maxDistance=11; controls.rotateSpeed=.6;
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
  camera.fov=w/h<0.9?58:40; camera.updateProjectionMatrix(); kick();}
new ResizeObserver(resize).observe(stage);

/* ---------- room ---------- */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0,...o});
const wallM=std('#d8d1c4',{roughness:.95,shadowSide:THREE.DoubleSide}), ceilM=std('#efebe4',{roughness:1}), trimM=std('#ece8e0',{roughness:.5});
function plane(w,h,m,pos,rot,cast=true){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(...pos);p.rotation.set(...rot);p.receiveShadow=true;p.castShadow=cast;scene.add(p);return p;}
const fg=new THREE.PlaneGeometry(W,D); {const uv=fg.attributes.uv,pos=fg.attributes.position; for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i),pos.getY(i));}
const mkFloor=(c,o)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,metalness:0,clearcoat:.35,clearcoatRoughness:.3,...o});
const matBefore=mkFloor('#b7b2a9',{roughness:.9,clearcoat:0}), matAfter=mkFloor('#c8a070');
const floor=new THREE.Mesh(fg,matAfter); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
plane(W,D,ceilM,[0,H,0],[Math.PI/2,0,0],false);
// back wall: floor-to-ceiling window opening
const WX0=-2.5,WX1=2.5,WY0=0,WY1=2.55;
{const s=new THREE.Shape(); s.moveTo(-W/2,0); s.lineTo(W/2,0); s.lineTo(W/2,H); s.lineTo(-W/2,H); s.closePath();
 const h=new THREE.Path(); h.moveTo(WX0,WY0); h.lineTo(WX0,WY1); h.lineTo(WX1,WY1); h.lineTo(WX1,WY0); h.closePath(); s.holes.push(h);
 const m=new THREE.Mesh(new THREE.ShapeGeometry(s),wallM); m.position.z=-D/2; m.receiveShadow=true; m.castShadow=true; scene.add(m);
 // outside: soft gradient "view"
 const cv=document.createElement('canvas'); cv.width=4; cv.height=256; window.__skyCv=cv;
 const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; window.__skyTx=tx;
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(9,5),new THREE.MeshBasicMaterial({map:tx,toneMapped:false})); sky.position.set(0,1.6,-D/2-1.5); scene.add(sky);
 const fr=std('#1c1b1a',{roughness:.4,metalness:.6});
 const bar=(w,h,x,y)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.05),fr); b.position.set(x,y,-D/2+.02); b.castShadow=true; scene.add(b);};
 bar(5.1,.045,0,WY1);bar(.045,WY1,WX0,WY1/2);bar(.045,WY1,WX1,WY1/2);bar(.03,WY1,-.83,WY1/2);bar(.03,WY1,.83,WY1/2);bar(5.1,.03,0,2.05);}
plane(W,H,wallM,[-W/2,H/2,0],[0,Math.PI/2,0]);
plane(W,H,wallM,[W/2,H/2,0],[0,-Math.PI/2,0]);
plane(W,H,wallM,[0,H/2,D/2],[0,Math.PI,0]);
const sk=(w,d,x,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.09,d),trimM);b.position.set(x,.045,z);scene.add(b);};
sk(W,.02,0,-D/2+.012);sk(W,.02,0,D/2-.012);sk(.02,D,-W/2+.012,0);sk(.02,D,W/2-.012,0);

/* contact shadow blobs */
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);
 r.addColorStop(0,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const shM=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});
function blob(g,w,d,x,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shM);m.rotation.x=-Math.PI/2;m.position.set(x,.003,z);g.add(m);}
function rb(g,w,h,d,x,y,z,m,r=.03){const b=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);return b;}
function cyl(g,rt,rb_,h,x,y,z,m,seg=40){const c=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb_,h,seg),m);c.position.set(x,y,z);c.castShadow=c.receiveShadow=true;g.add(c);return c;}
const living=new THREE.Group(), bedroom=new THREE.Group(); scene.add(living,bedroom);
const linen=std('#cdc3b3',{roughness:1}), linenD=std('#b9ae9c',{roughness:1}), cream=std('#ebe6dc',{roughness:1}), oak=std('#6b4f3a',{roughness:.55}), stone=std('#e8e4dc',{roughness:.25}), blk=std('#1b1a19',{roughness:.4,metalness:.5}), brass=std('#b8975a',{roughness:.3,metalness:.9}), rugM=std('#e3dccf',{roughness:1}), clay=std('#a98b73',{roughness:.8}), olive=std('#6d6c52',{roughness:1});
const bulbM=new THREE.MeshBasicMaterial({color:'#fff0d0'}); const bulbs=[];
function vase(g,x,y,z,m){const pts=[[0,0],[.05,0],[.09,.06],[.1,.16],[.07,.28],[.035,.34],[.04,.4],[0,.4]].map(([r,h])=>new THREE.Vector2(r,h));
  const v=new THREE.Mesh(new THREE.LatheGeometry(pts,28),m);v.position.set(x,y,z);v.castShadow=true;g.add(v);}
function art(g,w,h,x,y,z,ry,c1,c2){const gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=ry;g.add(gp);
  const f=new THREE.Mesh(new THREE.BoxGeometry(w,h,.03),blk);f.castShadow=true;gp.add(f);
  const c=new THREE.Mesh(new THREE.PlaneGeometry(w-.1,h-.1),new THREE.MeshStandardMaterial({color:c1,roughness:1}));c.position.z=.02;gp.add(c);
  const a=new THREE.Mesh(new THREE.CircleGeometry(Math.min(w,h)*.28,48),new THREE.MeshStandardMaterial({color:c2,roughness:1}));a.position.set(w*.08,-h*.05,.022);gp.add(a);}
// living room: sofa on left, round table, console on right, arc lamp
{const g=living;
 rb(g,2.7,.012,1.9,-.3,.006,.1,rugM,.005); blob(g,3.1,2.2,-.3,.1);
 // sofa (faces +x)
 const sx=-2.55; blob(g,1.4,3.1,sx+.1,0.1);
 rb(g,1.0,.34,2.7,sx,.28,.1,linen,.1); rb(g,.22,.62,2.7,sx-.4,.5,.1,linen,.09);
 [-.9,0,.9].forEach(z=>{rb(g,.18,.36,.86,sx-.25,.58,.1+z,linenD,.07);rb(g,.74,.14,.86,sx+.07,.5,.1+z,linen,.06);});
 rb(g,.1,.14,.5,sx+.1,.62,.7,std('#a39a82',{roughness:1}),.05);
 [[-1.3,.1]].forEach(([dz])=>rb(g,1,.05,.05,sx,.1,.1+dz,blk,.01));
 // coffee table
 blob(g,1.3,1.3,-.3,.1); cyl(g,.52,.52,.04,-.3,.38,.1,stone); cyl(g,.06,.06,.36,-.3,.19,.1,stone); cyl(g,.26,.26,.02,-.3,.01,.1,stone);
 vase(g,-.2,.4,.12,std('#d9d2c4',{roughness:.5}));
 rb(g,.3,.04,.22,-.42,.42,.0,cream,.01); rb(g,.3,.03,.22,-.42,.445,.0,std('#8b7458',{roughness:.8}),.01);
 // armchair
 blob(g,1,1,-.6,1.55); rb(g,.8,.34,.8,-.6,.26,1.55,linen,.12); rb(g,.8,.5,.14,-.6,.5,1.9,linen,.1);
 // console right
 blob(g,.7,2.6,W/2-.3,.1); rb(g,.42,.62,2.4,W/2-.25,.31+.1,.1,oak,.015); [-1,1].forEach(z=>rb(g,.05,.1,.05,W/2-.25,.05,.1+z*1.15,blk,.01));
 vase(g,W/2-.25,.72,-.5,clay); vase(g,W/2-.25,.72,.4,stone);
 art(g,1.0,1.3,W/2-.03,1.55,.1,-Math.PI/2,'#d9cfbf','#a98b73');
 art(g,1.1,1.5,-W/2+.03,1.65,.1,Math.PI/2,'#e4ddd0','#6d6c52');
 // arc floor lamp
 cyl(g,.18,.2,.025,1.2,.013,-1.7,blk); cyl(g,.012,.012,1.55,1.2,.8,-1.7,brass,8);
 const arc=new THREE.Mesh(new THREE.TorusGeometry(.55,.012,6,32,Math.PI/1.6),brass); arc.position.set(.65,1.55,-1.7); arc.rotation.z=.2; g.add(arc);
 const gl=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),bulbM); gl.position.set(.2,1.45,-1.7); g.add(gl); bulbs.push(gl);
 // pendant
 const pd=new THREE.Mesh(new THREE.SphereGeometry(.2,24,16),bulbM); pd.position.set(-.3,2.0,.1); g.add(pd); bulbs.push(pd);
 cyl(g,.004,.004,.9,-.3,2.45,.1,blk,4);
}
// bedroom
{const g=bedroom;
 rb(g,2.8,.012,2.3,0,.006,.1,rugM,.005); blob(g,3.2,2.7,0,.1);
 blob(g,2.3,2.5,0,-.9);
 rb(g,1.9,.3,2.15,0,.2,-1.2,oak,.04); rb(g,1.8,.24,2.05,0,.46,-1.15,cream,.07); rb(g,1.85,.06,1.2,0,.6,-.75,std('#b3a791',{roughness:1}),.03);
 rb(g,2.1,1.1,.1,0,.7,-2.27,linen,.05);
 [-.5,.5].forEach(x=>rb(g,.7,.16,.4,x,.62,-1.95,cream,.07));
 [-1.35,1.35].forEach(x=>{blob(g,.6,.6,x,-2.0);rb(g,.46,.5,.4,x,.25,-2.0,oak,.02);vase(g,x,.5,-2.0,clay);});
 [-1.35,1.35].forEach(x=>{const p=new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),bulbM);p.position.set(x,1.35,-2.0);g.add(p);bulbs.push(p);cyl(g,.004,.004,1.5,x,2.15,-2.0,blk,4);});
 rb(g,.6,2.3,2.2,-W/2+.34,1.15,.2,std('#cfc8ba',{roughness:.7}),.02); blob(g,.9,2.5,-W/2+.4,.2);
 art(g,1.3,.9,0,1.75,-D/2+.03,0,'#e4ddd0','#a98b73');
}
bedroom.visible=false;

/* lights */
const hemi=new THREE.HemisphereLight('#fffaf0','#8c8478',.55);
const sun=new THREE.DirectionalLight('#fff1d6',3.4);
sun.position.set(-2.5,3.6,-6.2); sun.target.position.set(.4,0,.6); scene.add(sun,sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.radius=6; sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:16});
const lamp=new THREE.PointLight('#ffb878',0,9,1.5), lamp2=new THREE.PointLight('#ffb878',0,9,1.5); lamp.position.set(.2,1.4,-1.7); lamp2.position.set(-.3,1.9,.1); scene.add(hemi,lamp,lamp2);
const LIGHT={day:{bg:'#2a2724',top:'#9fb8cf',bot:'#d6cdbb',hemi:.55,sun:3.4,sunC:'#fff1d6',lamp:0,env:.45,exp:1.0,bulb:'#fff0d0'},
  eve:{bg:'#151317',top:'#2a2a4a',bot:'#e08a58',hemi:.18,sun:0,sunC:'#ff9a5c',lamp:5.5,env:.14,exp:1.15,bulb:'#ffd9a0'}};
let roomK='l';
function setLight(k){const L=LIGHT[k]; scene.background.set(L.bg);
  const g=window.__skyCv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256); gr.addColorStop(0,L.top); gr.addColorStop(1,L.bot); g.fillStyle=gr; g.fillRect(0,0,4,256); window.__skyTx.needsUpdate=true;
  hemi.intensity=L.hemi; sun.intensity=L.sun; sun.color.set(L.sunC); sun.castShadow=L.sun>0; lamp.intensity=L.lamp; lamp2.intensity=L.lamp*.6; scene.environmentIntensity=L.env; renderer.toneMappingExposure=L.exp; bulbM.color.set(L.bulb); kick();}
setLight('day');
function setRoom(k){roomK=k;living.visible=k==='l';bedroom.visible=k==='b'; if(k==='l'){lamp.position.set(.2,1.4,-1.7);lamp2.position.set(-.3,1.9,.1);}else{lamp.position.set(-1.35,1.35,-2.0);lamp2.position.set(1.35,1.35,-2.0);} kick();}

/* ---------- camera views ---------- */
const V={Interior:[[2.3,1.4,4.1],[-.7,.35,-1.0]],Overview:[[-1.6,4.2,6.6],[0,.1,-.2]],Window:[[2.6,1.25,1.4],[-.8,.9,-2.4]],Detail:[[.9,.5,1.9],[-.5,0,-.2]],Floor:[[0,4.0,1.4],[0,0,.1]]};
function goto(n,instant){const [p,q]=V[n]; if(instant){camera.position.set(...p);controls.target.set(...q);camera.lookAt(controls.target);controls.update();kick();return;}
  tween={t0:performance.now(),ms:1400,p0:camera.position.clone(),p1:new THREE.Vector3(...p),q0:controls.target.clone(),q1:new THREE.Vector3(...q)}; kick();}
Object.keys(V).forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;if(i===0)b.className='on';b.onclick=()=>{goto(n);document.querySelectorAll('#views button').forEach(x=>x.classList.toggle('on',x===b));};$('#views').append(b);});
['pointerdown','wheel','touchstart'].forEach(e=>canvas.addEventListener(e,()=>{tween=null;},{passive:true}));

/* ---------- textures / floors ---------- */
let cat=[], byId=new Map(), cur=null, prev=null, scale=1, angle=0;
const loader=new THREE.TextureLoader(), cache=new Map(); const aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
function getTex(it){ if(cache.has(it.id)) return cache.get(it.id);
  const p=new Promise((res,rej)=>loader.load('tex/'+it.id+'.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=aniso;res(t);},undefined,rej));
  cache.set(it.id,p); return p;}
function applyXform(){ for(const [m,it] of [[matAfter,cur],[matBefore,prev]]){ if(!it||!m.map) continue; const t=m.map, wl=1.22*scale, hl=wl/it.ar;
  t.center.set(0,0); t.rotation=angle; t.repeat.set(1/wl,1/hl); t.offset.set(0,0); t.updateMatrix(); if(m.bumpMap) m.bumpMap.matrix.copy(t.matrix);} }
function setMat(m,tex,it){ m.map=tex; m.bumpMap=tex; m.bumpScale=.5; m.color.set('#ffffff'); m.needsUpdate=true; }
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
  if(!items.length){S.innerHTML='<div class="empty">No flooring matches.</div>';return;} items.forEach(it=>{const b=swatch(it);b.onclick=()=>{if(dragMoved)return;pick(it.id);centerOn(b);};S.append(b);}); S.scrollLeft=0; requestAnimationFrame(fx);}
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
$('#pv').onclick=()=>{userScroll=true;strip.scrollBy({left:-230,behavior:'smooth'});}; $('#nx').onclick=()=>{userScroll=true;strip.scrollBy({left:230,behavior:'smooth'});};
strip.addEventListener('wheel',ev=>{if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX)){strip.scrollLeft+=ev.deltaY;userScroll=true;ev.preventDefault();}},{passive:false});
function centerOn(el){strip.scrollTo({left:el.offsetLeft+el.offsetWidth/2-strip.clientWidth/2,behavior:'smooth'});}
function centerSel(){const el=strip.querySelector('.sw[aria-pressed=true]'); if(el) centerOn(el);}
let fxRaf=0, idleT=0, userScroll=false, dragMoved=false;
function fx(){fxRaf=0; const c=strip.scrollLeft+strip.clientWidth/2; let best=null,bd=1e9;
  strip.querySelectorAll('.sw').forEach(el=>{const m=el.offsetLeft+el.offsetWidth/2, d=Math.abs(m-c), t=Math.min(1,d/(strip.clientWidth*.5));
    el.style.transform='scale('+(1.14-.3*t).toFixed(3)+')'; el.style.opacity=(1-.55*t).toFixed(2); if(d<bd){bd=d;best=el;}});
  strip._near=best;}
strip.addEventListener('scroll',()=>{if(!fxRaf)fxRaf=requestAnimationFrame(fx); clearTimeout(idleT); idleT=setTimeout(()=>{const n=strip._near; if(userScroll&&n&&(!cur||n.dataset.id!==cur.id)) pick(n.dataset.id); userScroll=false;},170);},{passive:true});
['wheel','touchstart','pointerdown'].forEach(ev=>strip.addEventListener(ev,()=>{userScroll=true;},{passive:true}));
strip.addEventListener('keydown',ev=>{const k=ev['key']; if(k==='ArrowRight'||k==='ArrowLeft'){userScroll=true;strip.scrollBy({left:(k==='ArrowRight'?1:-1)*170,behavior:'smooth'});ev.preventDefault();}});
strip.tabIndex=0;
// mouse drag-to-scroll
let dn=false,sx=0,sl=0;
strip.addEventListener('pointerdown',ev=>{if(ev.pointerType!=='mouse')return;dn=true;dragMoved=false;sx=ev.clientX;sl=strip.scrollLeft;});
addEventListener('pointermove',ev=>{if(!dn)return;const dx=ev.clientX-sx;if(Math.abs(dx)>4){dragMoved=true;strip.classList.add('drag');}if(dragMoved)strip.scrollLeft=sl-dx;});
addEventListener('pointerup',()=>{if(!dn)return;dn=false;strip.classList.remove('drag');setTimeout(()=>dragMoved=false,30);});

/* ---------- controls ---------- */
function seg(el,opts,def,fn){opts.forEach(([k,l])=>{const b=document.createElement('button');b.textContent=l;b.setAttribute('aria-pressed',k===def);
  b.onclick=()=>{el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(k);};el.append(b);});}
seg($('#rooms'),[['l','Living'],['b','Bedroom']],'l',setRoom);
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
goto('Overview',true);
fetch('catalog.json').then(r=>r.json()).then(async c=>{cat=c; c.forEach(i=>byId.set(i.id,i)); buildTabs();buildStrip();
  const h=location.hash.slice(1); const start=byId.has(h)?h:(c.find(i=>i.name==='Natural Halifax Oak')||c[0]).id; await pick(start,{fromHash:true}); centerSel();
  setTimeout(()=>goto('Interior'),300);});
window.__dbg={goto,pick,setLight,setSplit,get floor(){return floor}};
