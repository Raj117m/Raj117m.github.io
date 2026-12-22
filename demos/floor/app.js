import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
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

/* ---------- procedural textures (small canvases, no downloads) ---------- */
function cvs(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c;}
function ctex(c,rx=1,ry=1,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const rnd=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647;})();
const noiseC=cvs(128,128,(g,w,h)=>{const d=g.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=100+rnd()*90|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}g.putImageData(d,0,0);});
const bumpFab=ctex(noiseC,7,7,false), bumpWall=ctex(noiseC,4,2,false);
function woodTex(base,dark){return ctex(cvs(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<110;i++){const y=rnd()*h;g.strokeStyle=`rgba(${dark},${(.05+rnd()*.14).toFixed(2)})`;g.lineWidth=.5+rnd()*1.6;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+(rnd()-.5)*7,w*.65,y+(rnd()-.5)*7,w,y+(rnd()-.5)*4);g.stroke();}
  for(let i=0;i<3;i++){const x=rnd()*w,y=rnd()*h;g.strokeStyle=`rgba(${dark},.22)`;g.lineWidth=1;for(let r=2;r<9;r+=2.2){g.beginPath();g.ellipse(x,y,r*3,r,0,0,7);g.stroke();}}}),1,1);}
const rugTex=ctex(cvs(512,384,(g,w,h)=>{g.fillStyle='#e8dfcf';g.fillRect(0,0,w,h);
  g.strokeStyle='#8a3b2e';g.lineWidth=14;g.strokeRect(14,14,w-28,h-28);g.strokeStyle='#c8a15a';g.lineWidth=4;g.strokeRect(34,34,w-68,h-68);g.strokeRect(44,44,w-88,h-88);
  g.fillStyle='#d9ccb4';g.fillRect(52,52,w-104,h-104);
  g.save();g.translate(w/2,h/2);g.rotate(Math.PI/4);g.fillStyle='#8a3b2e';g.fillRect(-70,-70,140,140);g.fillStyle='#c8a15a';g.fillRect(-48,-48,96,96);g.fillStyle='#2f4a4d';g.fillRect(-28,-28,56,56);g.restore();
  g.fillStyle='#8a3b2e';for(let i=0;i<10;i++){const x=70+i*(w-140)/9;[[x,72],[x,h-72]].forEach(([a,b])=>{g.beginPath();g.moveTo(a,b-9);g.lineTo(a+9,b);g.lineTo(a,b+9);g.lineTo(a-9,b);g.fill();});}
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'60,40,30'},.06)`;g.fillRect(rnd()*w,rnd()*h,2,2);}}),1,1);
const aoTex=(()=>{const c=cvs(4,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(.35,'rgba(0,0,0,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();

/* ---------- materials ---------- */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0,...o});
const fab=(c,o={})=>std(c,{roughness:1,bumpMap:bumpFab,bumpScale:.7,...o});
const wood=(b,d,o={})=>std('#ffffff',{map:woodTex(b,d),roughness:.52,...o});
const wallM=std('#ddd5c7',{roughness:.96,bumpMap:bumpWall,bumpScale:.25,shadowSide:THREE.DoubleSide}), ceilM=std('#f1ede6',{roughness:1}), trimM=std('#efebe3',{roughness:.45});
const mkFloor=(c,o)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,metalness:0,clearcoat:.35,clearcoatRoughness:.3,...o});
const matBefore=mkFloor('#b7b2a9',{roughness:.9,clearcoat:0}), matAfter=mkFloor('#c8a070');
const floor=new THREE.Mesh(new THREE.PlaneGeometry(1,1),matAfter); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
const shell=new THREE.Group(), furn=new THREE.Group(); scene.add(shell,furn);
// palette
const linen=fab('#cfc4b2'), sand=fab('#bfae93'), sage=fab('#8c917a'), rust=fab('#a65d44'), navy=fab('#3a4660'), cream=fab('#ece6da');
const oakW=wood('#9a6f48','60,36,18'), walnutW=wood('#5a3d2a','25,14,8'), paleW=wood('#c9a77d','110,76,40'), darkW=wood('#3b2a20','15,9,5',{roughness:.45});
const stone=std('#ebe7df',{roughness:.2}), blk=std('#161514',{roughness:.35,metalness:.4}), brass=std('#b8975a',{roughness:.28,metalness:.9}), clay=std('#a9694a',{roughness:.8}), leaf=std('#4f6a3d',{roughness:.7,side:THREE.DoubleSide}), glassM=std('#d8e6ee',{roughness:.05,metalness:0,transparent:true,opacity:.16,depthWrite:false});
const tvScreen=std('#05070a',{roughness:.12,metalness:.35,emissive:'#070a10'});
const bulbM=new THREE.MeshBasicMaterial({color:'#fff0d0'}), ledM=new THREE.MeshBasicMaterial({color:'#ffd9a0',toneMapped:false});

/* ---------- builders ---------- */
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);
 r.addColorStop(0,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const shM=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});
function blob(g,w,d,x,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shM);m.rotation.x=-Math.PI/2;m.position.set(x,.003,z);g.add(m);}
function rb(g,w,h,d,x,y,z,m,r=.03){const b=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);return b;}
function bx(g,w,h,d,x,y,z,m,cast=true){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=cast;b.receiveShadow=true;g.add(b);return b;}
function cyl(g,rt,rb_,h,x,y,z,m,seg=32){const c=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb_,h,seg),m);c.position.set(x,y,z);c.castShadow=c.receiveShadow=true;g.add(c);return c;}
function sph(g,r,x,y,z,m,sx=1,sy=1,sz=1){const s=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);s.position.set(x,y,z);s.scale.set(sx,sy,sz);s.castShadow=true;g.add(s);return s;}
function sub(g,x,z,ry,y=0){const s=new THREE.Group();s.position.set(x,y,z);s.rotation.y=ry;g.add(s);return s;}
function vase(g,x,y,z,m,k=1){const pts=[[0,0],[.05,0],[.09,.06],[.1,.16],[.07,.28],[.035,.34],[.04,.4],[0,.4]].map(([r,h])=>new THREE.Vector2(r*k,h*k));
  const v=new THREE.Mesh(new THREE.LatheGeometry(pts,28),m);v.position.set(x,y,z);v.castShadow=true;g.add(v);}
function art(g,w,h,x,y,z,ry,c1,c2){const gp=sub(g,x,z,ry,y);
  bx(gp,w,h,.03,0,0,0,darkW);
  const c=new THREE.Mesh(new THREE.PlaneGeometry(w-.1,h-.1),std(c1,{roughness:1}));c.position.z=.017;gp.add(c);
  const a=new THREE.Mesh(new THREE.CircleGeometry(Math.min(w,h)*.28,48),std(c2,{roughness:1}));a.position.set(w*.08,-h*.05,.019);gp.add(a);}
function plant(g,x,z,s=1,pot=clay){const p=sub(g,x,z,0);blob(p,.7*s,.7*s,0,0);
  const pts=[[0,0],[.14,0],[.2,.18],[.22,.34],[.2,.4],[0,.4]].map(([r,h])=>new THREE.Vector2(r*s,h*s));const m=new THREE.Mesh(new THREE.LatheGeometry(pts,24),pot);m.castShadow=true;p.add(m);
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2+rnd(),t=.35+rnd()*.5,l=sph(p,.2*s,Math.sin(a)*.14*s,(.7+rnd()*.5)*s,Math.cos(a)*.14*s,leaf,.28,1.3,.08);l.rotation.set(Math.cos(a)*t,a,-Math.sin(a)*t);l.rotation.order='YXZ';}}
function rug(g,x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),std('#ffffff',{map:rugTex,roughness:1,bumpMap:bumpFab,bumpScale:.5}));m.rotation.x=-Math.PI/2;m.position.set(x,.009,z);m.receiveShadow=true;g.add(m);blob(g,w+.3,d+.3,x,z);}
function sofa(g,x,z,ry,w,m,pill=true){const s=sub(g,x,z,ry),d=.95;blob(s,w+.5,d+.5,0,0);
  rb(s,w,.18,d,0,.22,0,m,.05); rb(s,w,.5,.26,0,.6,-d/2+.13,m,.09);
  [-1,1].forEach(k=>rb(s,.22,.4,d,k*(w/2-.11),.37,0,m,.09));
  const n=Math.max(1,Math.round((w-.44)/.64)),cw=(w-.44)/n;
  for(let i=0;i<n;i++){const cx=-(w-.44)/2+cw*(i+.5);rb(s,cw-.02,.17,d-.26,cx,.39,.08,m,.07);const b=rb(s,cw-.05,.4,.17,cx,.64,-d/2+.3,m,.08);b.rotation.x=-.2;}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>cyl(s,.025,.02,.12,a*(w/2-.1),.06,b*(d/2-.1),darkW,8));
  if(pill){const p1=rb(s,.4,.4,.13,-(w/2-.5),.6,-.05,rust,.06);p1.rotation.set(-.15,.25,.1);if(w>1.5){const p2=rb(s,.4,.4,.13,(w/2-.5),.6,-.05,navy,.06);p2.rotation.set(-.15,-.2,-.08);}}
  return s;}
function coffeeTable(g,x,z,r=.5){const s=sub(g,x,z,0);blob(s,r*2.6,r*2.6,0,0);cyl(s,r,r,.035,0,.4,0,stone,48);cyl(s,r*.55,r*.55,.02,0,.2,0,brass,36);
  [0,1,2].forEach(i=>{const a=i*2.094;cyl(s,.014,.014,.4,Math.cos(a)*r*.7,.2,Math.sin(a)*r*.7,brass,8);});
  vase(s,.05,.42,.1,std('#d9d2c4',{roughness:.5}),.7);rb(s,.3,.03,.22,-.18,.44,-.12,cream,.01);rb(s,.28,.03,.2,-.18,.47,-.12,walnutW,.01);return s;}
function ottoman(g,x,z,m){const s=sub(g,x,z,0);blob(s,.9,.9,0,0);cyl(s,.28,.28,.34,0,.19,0,m,32);cyl(s,.3,.3,.04,0,.02,0,darkW,24);}
function tvUnit(g,x,z,ry,w){const s=sub(g,x,z,ry);const ph=2.3;
  bx(s,w,ph,.05,0,ph/2+.05,.03,walnutW);
  for(let i=0;i<Math.floor(w/.09);i++)bx(s,.035,ph-.1,.03,-w/2+.07+i*.09,ph/2+.05,.065,i%2?darkW:walnutW,false);
  bx(s,w*.82,.012,.02,0,.2,.2,ledM,false);
  rb(s,w*.82,.34,.4,0,.4,.23,oakW,.012);[-.5,.5].forEach(k=>bx(s,.004,.3,.01,k*w*.2,.4,.435,blk,false));[-.5,.5].forEach(k=>cyl(s,.02,.02,.04,k*w*.34,.44,.44,brass,10));
  rb(s,1.45,.84,.04,0,1.28,.09,blk,.01); const sc=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.79),tvScreen);sc.position.set(0,1.28,.112);s.add(sc);
  rb(s,.95,.06,.1,0,.68,.2,blk,.02);
  vase(s,-w*.34,.575,.2,clay,.7);vase(s,w*.36,.575,.2,std('#e0d8c8',{roughness:.5}),.9);
  rb(s,.26,.05,.18,w*.2,.6,.22,cream,.01);rb(s,.24,.04,.17,w*.2,.645,.22,sage,.01);
  [-1,1].forEach(k=>{bx(s,.55,.025,.2,k*(w/2-.4),1.55,.14,walnutW);bx(s,.55,.025,.2,k*(w/2-.4),1.2,.14,walnutW);vase(s,k*(w/2-.4),1.57,.14,k<0?brass:std('#d5cdbd',{roughness:.5}),.5);});
  return s;}
function chair(g,x,z,ry,m){const s=sub(g,x,z,ry);rb(s,.44,.06,.44,0,.45,0,m,.02);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>cyl(s,.019,.014,.43,a*.19,.215,b*.19,darkW,8));
  const bk=rb(s,.42,.42,.035,0,.73,-.2,m,.015);bk.rotation.x=-.07;[-1,1].forEach(a=>cyl(s,.016,.016,.5,a*.19,.6,-.2,darkW,8));return s;}
function pendant(g,x,z,y,n=3,sp=.3){for(let i=0;i<n;i++){const px=x+(i-(n-1)/2)*sp;const b=sph(g,.055,px,y-(i%2)*.18,z,bulbM);b.castShadow=false;cyl(g,.003,.003,H-y+(i%2)*.18,px,(H+y-(i%2)*.18)/2,z,blk,4);}}
function diningLong(g,x,z,ry,len=1.7){const s=sub(g,x,z,ry);blob(s,len+1.4,2.2,0,0);
  rb(s,len,.05,.92,0,.74,0,darkW,.012);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>cyl(s,.04,.03,.72,a*(len/2-.1),.36,b*.36,darkW,10));
  rb(s,len*.8,.01,.3,0,.768,0,cream,.005);cyl(s,.12,.09,.07,0,.8,0,brass,24);[[-.04,0],[.05,.04],[.02,-.05]].forEach(([a,b])=>sph(s,.035,a,.865,b,std('#c8553a',{roughness:.6})));
  const cx=len/2-.45;[-cx,cx].forEach(a=>{chair(s,a,.64,Math.PI,sand);chair(s,a,-.64,0,sand);});chair(s,len/2+.3,0,-Math.PI/2,sand);chair(s,-len/2-.3,0,Math.PI/2,sand);return s;}
function diningRound(g,x,z){const s=sub(g,x,z,0);blob(s,2.5,2.5,0,0);cyl(s,.62,.62,.045,0,.74,0,darkW,48);cyl(s,.07,.12,.7,0,.37,0,darkW,16);cyl(s,.28,.3,.03,0,.015,0,darkW,24);
  cyl(s,.1,.08,.07,0,.8,0,brass,24);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+Math.PI/4;chair(s,Math.sin(a)*.82,Math.cos(a)*.82,a+Math.PI,sand);});return s;}
function crockery(g,x,z,ry,w){const s=sub(g,x,z,ry);blob(s,w+.4,.9,0,.2);
  rb(s,w,.85,.42,0,.425,.21,walnutW,.015);rb(s,w,1.2,.34,0,1.55,.17,walnutW,.015);
  for(let i=0;i<4;i++){const px=-w/2+.2+i*(w-.4)/3;bx(s,.004,.78,.01,px+(w-.4)/6,.43,.425,blk,false);}
  [.9,1.3,1.7].forEach(y=>bx(s,w-.06,.018,.3,0,y,.17,paleW));
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(w-.05,1.1),glassM);gl.position.set(0,1.55,.345);s.add(gl);
  for(let i=0;i<5;i++){const px=-w/2+.2+i*(w-.4)/4;cyl(s,.07,.05,.06,px,.94,.17,std('#efe9dc',{roughness:.3}),20);cyl(s,.06,.04,.05,px,1.34,.17,i%2?brass:std('#efe9dc',{roughness:.3}),20);sph(s,.06,px,1.77,.17,i%2?clay:std('#cbb98e',{roughness:.5}));}
  [-.5,.5].forEach(k=>cyl(s,.02,.02,.05,k*w*.3,.45,.43,brass,10));
  return s;}
function pooja(g,x,z,ry){const s=sub(g,x,z,ry);blob(s,1.1,.7,0,.15);
  rb(s,.95,.95,.3,0,.95,.15,paleW,.015);rb(s,.72,.72,.04,0,1.0,.03,std('#2a1e16',{roughness:.7}),.01);
  [-1,1].forEach(k=>cyl(s,.035,.035,.95,k*.4,.95,.3,paleW,10));bx(s,.9,.07,.12,0,1.5,.3,paleW);
  cyl(s,.05,.07,.12,0,.87,.15,brass,18);sph(s,.05,0,.97,.15,brass);cyl(s,.012,.012,.14,.18,.9,.2,brass,8);
  [-.2,.22].forEach(k=>{cyl(s,.025,.03,.03,k,.8,.22,brass,12);const f=sph(s,.014,k,.84,.22,ledM,1,1.6,1);f.castShadow=false;});
  rb(s,.95,.5,.32,0,.25,.16,paleW,.015);return s;}
function fan(g,x,z){const s=sub(g,x,z,0);cyl(s,.012,.012,.3,0,H-.15,0,blk,6);cyl(s,.1,.1,.08,0,H-.34,0,brass,20);
  for(let i=0;i<3;i++){const a=i*2.094;const b=rb(s,.62,.012,.14,Math.cos(a)*.38,H-.36,-Math.sin(a)*.38,oakW,.005);b.rotation.y=a;b.castShadow=false;}
  sph(s,.07,0,H-.4,0,std('#f3efe6',{roughness:.3,emissive:'#fff2d8',emissiveIntensity:.3}),1,.7,1).castShadow=false;}
function curtains(g,x0,x1,z){const cx=(x0+x1)/2,w=x1-x0;
  const mk=(px,pw)=>{const geo=new THREE.PlaneGeometry(pw,2.7,28,1),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*17)*.045);geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,fab('#d8cdb8',{side:THREE.DoubleSide}));m.position.set(px,1.42,z+.1);m.receiveShadow=true;g.add(m);};
  mk(x0+.45,.9);mk(x1-.45,.9);const rod=cyl(g,.012,.012,w+.3,cx,2.78,z+.1,brass,8);rod.rotation.z=Math.PI/2;}
function arcLamp(g,x,z){const s=sub(g,x,z,0);cyl(s,.18,.2,.025,0,.013,0,blk);cyl(s,.012,.012,1.5,0,.78,0,brass,8);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(.55,.012,6,32,Math.PI/1.6),brass);arc.position.set(-.55,1.5,0);arc.rotation.z=.2;s.add(arc);const b=sph(s,.09,-.95,1.45,0,bulbM);b.castShadow=false;}

/* ---------- parametric room shell ---------- */
const sky=(()=>{const cv=document.createElement('canvas');cv.width=4;cv.height=256;window.__skyCv=cv;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;window.__skyTx=tx;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(12,6),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));scene.add(m);return m;})();
function clear(g){while(g.children.length){const o=g.children.pop();o.traverse(c=>{if(c.geometry)c.geometry.dispose();});}}
function buildShell(L){clear(shell);const P=L.poly,n=P.length;
  floor.geometry.dispose();const fs=new THREE.Shape(P.map(([x,z])=>new THREE.Vector2(x,-z)));const fg=new THREE.ShapeGeometry(fs);
  {const uv=fg.attributes.uv,pos=fg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i),pos.getY(i));} floor.geometry=fg;
  const cg=new THREE.ShapeGeometry(new THREE.Shape(P.map(([x,z])=>new THREE.Vector2(x,z))));cg.rotateX(Math.PI/2);const ce=new THREE.Mesh(cg,ceilM);ce.position.y=H;ce.receiveShadow=true;shell.add(ce);
  const zmin=Math.min(...P.map(p=>p[1]));
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,th=Math.atan2(-uz,ux),nx=-uz,nz=ux;
    const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(len,0);s.lineTo(len,H);s.lineTo(0,H);s.closePath();
    if(i===0){const h=new THREE.Path(),x0=L.win[0]-a[0],x1=L.win[1]-a[0];h.moveTo(x0,0);h.lineTo(x0,WY1);h.lineTo(x1,WY1);h.lineTo(x1,0);h.closePath();s.holes.push(h);}
    const m=new THREE.Mesh(new THREE.ShapeGeometry(s),wallM);m.position.set(a[0],0,a[1]);m.rotation.y=th;m.receiveShadow=true;m.castShadow=true;shell.add(m);
    const sk=new THREE.Mesh(new THREE.BoxGeometry(len,.09,.02),trimM);sk.position.set(a[0]+ux*len/2+nx*.011,.045,a[1]+uz*len/2+nz*.011);sk.rotation.y=th;shell.add(sk);
    const dr=new THREE.Mesh(new THREE.BoxGeometry(len,.14,.26),ceilM);dr.position.set(a[0]+ux*len/2+nx*.13,H-.07,a[1]+uz*len/2+nz*.13);dr.rotation.y=th;shell.add(dr);
    const cv=new THREE.Mesh(new THREE.BoxGeometry(len-.3,.012,.03),ledM);cv.position.set(a[0]+ux*len/2+nx*.2,H-.145,a[1]+uz*len/2+nz*.2);cv.rotation.y=th;shell.add(cv);
    const ao=new THREE.Mesh(new THREE.PlaneGeometry(len,.55),new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    ao.rotation.order='YXZ';ao.rotation.set(-Math.PI/2,th,0);ao.position.set(a[0]+ux*len/2+nx*.275,.006,a[1]+uz*len/2+nz*.275);shell.add(ao);}
  // window frame + view
  const cx=(L.win[0]+L.win[1])/2,ww=L.win[1]-L.win[0],fr=std('#1c1b1a',{roughness:.4,metalness:.6});
  const bar=(w,h,x,y)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.05),fr);b.position.set(x,y,zmin+.02);b.castShadow=true;shell.add(b);};
  bar(ww+.1,.045,cx,WY1);bar(.045,WY1,L.win[0],WY1/2);bar(.045,WY1,L.win[1],WY1/2);bar(.03,WY1,cx-ww/6,WY1/2);bar(.03,WY1,cx+ww/6,WY1/2);bar(ww,.03,cx,2.05);
  sky.position.set(cx,1.6,zmin-1.5); winL.position.set(cx,1.3,zmin+.05); winL.width=ww; winL.lookAt(cx,1.0,zmin+3);
  sun.position.set(cx-2.5,3.6,zmin-3.8); sun.target.position.set(cx+.4,0,zmin+2.6); sun.target.updateMatrixWorld();}
const WY1=2.55;

/* ---------- layouts: Indian-style hall (sofa set facing TV unit, dining, crockery, pooja, fan, plants) ---------- */
const LAYOUTS={
 rect:{label:'Rectangle',poly:[[-3.3,-2.4],[3.3,-2.4],[3.3,2.4],[-3.3,2.4]],win:[-2.5,2.5],
  views:{Interior:[[2.8,1.95,2.25],[-.9,.15,-.8]],Overview:[[-1.6,4.6,6.8],[0,.1,-.2]],Window:[[2.3,1.3,1.2],[-.6,1.0,-2.4]],Detail:[[.9,.55,1.7],[-.8,0,-.6]],Floor:[[0,4.4,1.2],[0,0,0]]},
  build(g){rug(g,-.8,-.7,3.2,2.3);tvUnit(g,-3.3,-.7,Math.PI/2,2.6);sofa(g,1.3,-.7,-Math.PI/2,2.2,linen);
   sofa(g,-.9,-1.82,0,1.0,sand,false);sofa(g,-.9,.7,Math.PI,1.0,sage,false);coffeeTable(g,-.8,-.55);
   diningLong(g,.9,1.55,0,1.7);pendant(g,.9,1.55,2.0);crockery(g,3.3,1.5,-Math.PI/2,1.5);
   plant(g,-2.9,-2.0,1.1);plant(g,2.9,-2.05,1.0,std('#e8e2d6',{roughness:.5}));plant(g,-2.9,2.0,1.2);
   art(g,1.1,1.5,3.27,1.6,-.7,-Math.PI/2,'#e4ddd0','#a65d44');arcLamp(g,1.9,-2.0);fan(g,-.8,-.7);curtains(g,-2.5,2.5,-2.4);
   return[[1.1,1.35,-1.95],[.9,1.9,1.55]];}},
 square:{label:'Square',poly:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],win:[-2.0,2.0],
  views:{Interior:[[2.5,1.95,2.6],[-.8,.15,-1.0]],Overview:[[-1.4,4.8,7.0],[0,.1,0]],Window:[[2.0,1.3,1.2],[-.3,1.0,-2.9]],Detail:[[1.0,.55,1.6],[-.8,0,-.4]],Floor:[[0,4.8,.9],[0,0,0]]},
  build(g){rug(g,-.5,-.5,3.0,2.2);tvUnit(g,-2.9,-.5,Math.PI/2,2.4);sofa(g,1.0,-.5,-Math.PI/2,2.2,sage);
   sofa(g,-.5,2.2,Math.PI,1.7,linen);sofa(g,-.5,-2.2,0,1.0,sand,false);coffeeTable(g,-.5,-.5);
   diningRound(g,1.85,1.85);pendant(g,1.85,1.85,2.0,1);crockery(g,2.9,-.9,-Math.PI/2,1.3);
   plant(g,-2.5,-2.5,1.2);plant(g,2.5,-2.5,1.0,std('#e8e2d6',{roughness:.5}));art(g,1.1,1.5,2.87,1.6,-.5,-Math.PI/2,'#e4ddd0','#6d7a5a');
   arcLamp(g,2.2,-2.3);fan(g,-.5,-.5);curtains(g,-2.0,2.0,-2.9);
   return[[1.3,1.35,-2.2],[1.85,1.9,1.85]];}},
 el:{label:'L-shape',poly:[[-3.6,-2.6],[3.6,-2.6],[3.6,.2],[-.6,.2],[-.6,3.4],[-3.6,3.4]],win:[-2.5,2.5],
  views:{Interior:[[-3.3,2.3,-2.3],[1.6,.1,-.6]],Overview:[[-1.4,5.2,7.6],[0,.1,.3]],Window:[[1.6,1.3,0],[-.4,1.0,-2.6]],Detail:[[-.9,1.1,3.0],[-2.4,.3,1.4]],Floor:[[0,5.2,1.6],[0,0,.4]]},
  build(g){rug(g,1.9,-1.2,3.0,2.2);tvUnit(g,3.6,-1.2,-Math.PI/2,2.4);sofa(g,.5,-1.2,Math.PI/2,2.2,navy);
   sofa(g,1.9,-2.12,0,1.0,sand,false);coffeeTable(g,1.9,-1.1,.45);ottoman(g,1.8,-.15,rust);
   diningLong(g,-2.1,1.8,Math.PI/2,1.7);pendant(g,-2.1,1.8,2.0);crockery(g,-3.6,1.8,Math.PI/2,1.5);pooja(g,-2.1,3.4,Math.PI);
   plant(g,3.2,-2.2,1.1);plant(g,-3.2,.6,1.0,std('#e8e2d6',{roughness:.5}));art(g,1.1,1.5,-.63,1.6,1.8,-Math.PI/2,'#e4ddd0','#a65d44');
   arcLamp(g,-.2,-2.25);fan(g,1.7,-1.2);curtains(g,-2.5,2.5,-2.6);
   return[[.2,1.35,-2.25],[-2.1,1.9,1.8]];}}
};
let layK='rect';
/* lights */
RectAreaLightUniformsLib.init();
const hemi=new THREE.HemisphereLight('#fffaf0','#8c8478',.55);
const sun=new THREE.DirectionalLight('#fff1d6',3.4); scene.add(sun,sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.radius=6; sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:.5,far:18});
const winL=new THREE.RectAreaLight('#e6eeff',2.0,5,2.5); scene.add(winL);
const lamp=new THREE.PointLight('#ffb878',0,9,1.5), lamp2=new THREE.PointLight('#ffb878',0,9,1.5); scene.add(hemi,lamp,lamp2);
const LIGHT={day:{bg:'#2a2724',top:'#9fb8cf',bot:'#d6cdbb',hemi:.5,sun:3.4,win:2.2,sunC:'#fff1d6',lamp:0,env:.42,exp:1.0,bulb:'#fff0d0'},
  eve:{bg:'#151317',top:'#2a2a4a',bot:'#e08a58',hemi:.16,sun:0,win:0,sunC:'#ff9a5c',lamp:5.5,env:.14,exp:1.15,bulb:'#ffd9a0'}};
function setLight(k){const L=LIGHT[k]; scene.background.set(L.bg);
  const g=window.__skyCv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256); gr.addColorStop(0,L.top); gr.addColorStop(1,L.bot); g.fillStyle=gr; g.fillRect(0,0,4,256); window.__skyTx.needsUpdate=true;
  hemi.intensity=L.hemi; sun.intensity=L.sun; sun.color.set(L.sunC); sun.castShadow=L.sun>0; winL.intensity=L.win; lamp.intensity=L.lamp; lamp2.intensity=L.lamp*.6; scene.environmentIntensity=L.env; renderer.toneMappingExposure=L.exp; bulbM.color.set(L.bulb); kick();}
let V=LAYOUTS.rect.views;
function setLayout(k){layK=k;const L=LAYOUTS[k];clear(furn);buildShell(L);const lp=L.build(furn);lamp.position.set(...lp[0]);lamp2.position.set(...lp[1]);V=L.views;kick();}
setLayout('rect'); setLight('day');


/* ---------- camera views ---------- */
function goto(n,instant){const [p,q]=V[n]; if(instant){camera.position.set(...p);controls.target.set(...q);camera.lookAt(controls.target);controls.update();kick();return;}
  tween={t0:performance.now(),ms:1400,p0:camera.position.clone(),p1:new THREE.Vector3(...p),q0:controls.target.clone(),q1:new THREE.Vector3(...q)}; kick();}
['Interior','Overview','Window','Detail','Floor'].forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;if(i===0)b.className='on';b.onclick=()=>{goto(n);document.querySelectorAll('#views button').forEach(x=>x.classList.toggle('on',x===b));};$('#views').append(b);});
['pointerdown','wheel','touchstart'].forEach(e=>canvas.addEventListener(e,()=>{tween=null;},{passive:true}));

/* ---------- textures / floors ---------- */
let cat=[], byId=new Map(), cur=null, prev=null, scale=1, angle=0;
const loader=new THREE.TextureLoader(), cache=new Map(); const aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
function getTex(it){ if(cache.has(it.id)) return cache.get(it.id);
  const p=new Promise((res,rej)=>loader.load('tex/'+it.id+'.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=aniso;res(t);},undefined,rej));
  cache.set(it.id,p); return p;}
function applyXform(){ for(const [m,it] of [[matAfter,cur],[matBefore,prev]]){ if(!it||!m.map) continue; const t=m.map, wl=(it.tw||1.22)*scale, hl=wl/it.ar;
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
function buildTabs(){const S=$('#catsel');S.textContent='';const cnt={};cat.forEach(i=>{const k=i.brand+' · '+i.collection;cnt[k]=(cnt[k]||0)+1;});
  const add=(v,l)=>{const o=document.createElement('option');o.value=v;o.textContent=l;if(v===tab)o.selected=true;S.append(o);};
  add('All','All catalogues ('+cat.length+')');Object.entries(cnt).forEach(([k,n])=>add(k,k.replace(/ \(.*/,'').replace(' · ',' · ')+' ('+n+')'));
  S.onchange=()=>{tab=S.value;buildStrip();$('#strip').scrollLeft=0;};}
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
seg($('#lay'),Object.entries(LAYOUTS).map(([k,v])=>[k,v.label]),'rect',k=>{setLayout(k);goto('Interior');document.querySelectorAll('#views button').forEach((x,i)=>x.classList.toggle('on',i===0));});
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
fetch('catalog.json?v=2').then(r=>r.json()).then(async c=>{cat=c; c.forEach(i=>byId.set(i.id,i)); buildTabs();buildStrip();
  const h=location.hash.slice(1); const start=byId.has(h)?h:(c.find(i=>i.name==='Natural Halifax Oak')||c[0]).id; await pick(start,{fromHash:true}); centerSel();
  setTimeout(()=>goto('Interior'),300);});
window.__dbg={goto,pick,setLight,setSplit,setLayout,camera,get floor(){return floor}};
