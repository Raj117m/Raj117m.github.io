import * as T from "./vendor/three.module.min.js";
// The canvas and stage share a 360 x 240 orthographic drawing space.
let engine, mute=false, audio;
document.addEventListener('pointerdown',()=>{try{audio ||= new AudioContext();audio.resume()}catch{}});
function tap(low){
 if(mute||audio?.state!=='running')return;
 const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
 o.type='triangle';o.frequency.setValueAtTime(low?360:790,t);o.frequency.exponentialRampToValueAtTime(125,t+.05);
 v.gain.setValueAtTime(.055,t);v.gain.exponentialRampToValueAtTime(.0001,t+.09);
 o.connect(v).connect(audio.destination);o.start();o.stop(t+.1);
}
function rounded(w,h,d,r,n=4){
 const g=new T.BoxGeometry(w,h,d,n,n,n),p=g.attributes.position;
 const limit=new T.Vector3(w/2-r,h/2-r,d/2-r),min=limit.clone().negate(),q=new T.Vector3();
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i);const b=q.clone().clamp(min,limit);
  q.sub(b).normalize();g.attributes.normal.setXYZ(i,q.x,q.y,q.z);q.multiplyScalar(r).add(b);p.setXYZ(i,q.x,q.y,q.z)
 }
 return g
}
function make(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setSize(360*Math.min(2,devicePixelRatio),240*Math.min(2,devicePixelRatio),false);
 const canvas=renderer.domElement;canvas.className='desk';
 const scene=new T.Scene(), camera=new T.OrthographicCamera(0,360,240,0,.1,2000);camera.position.z=1000;
 const sun=new T.DirectionalLight(0xffecd5,1.86);sun.position.set(-3,5,7);
 scene.add(sun,new T.HemisphereLight(0xfffaf0,0xb7aeaa,1.78));
 const meshes=[],materials=new Map(),boxes=new Map();let cursor=0;
 function ink(face){
  if(!materials.has(face)){
   let opt={color:typeof face==='string'?face:'#fff'};
   if(typeof face!=='string'){
    const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;opt={map,alphaTest:.45,side:T.DoubleSide}
   }
   materials.set(face,new T.MeshLambertMaterial(opt));
  }return materials.get(face)
 }
 function mesh(type,g,m,x,y,z){
  let obj=meshes[cursor];
  if(!obj){obj=new T.Mesh(g,m);meshes.push(obj);scene.add(obj)}
  obj.geometry=g;obj.material=m;obj.visible=true;obj.scale.setScalar(1);obj.rotation.set(0,0,0);
  obj.position.set(x,240-y,z);cursor++;return obj
 }
 const cube=rounded(1,1,1,.125,10);
 const token=new T.LatheGeometry([[0,0],[.48,0],[.5,.06],[.45,.16],[.21,.32],[.18,.47],[.3,.55],[.33,.73],[.27,.88],[.14,.98],[0,1]].map(p=>new T.Vector2(...p)),20);
 const chip=new T.CylinderGeometry(.5,.5,.14,40);
 const sheets=[];
 canvas.addEventListener('webglcontextlost',()=>{api.ok=false;Scenes.flat()});
 return {
  begin(host){if(canvas.parentNode!==host)host.append(canvas);cursor=0},
  finish(){for(let j=cursor;j<meshes.length;j++)meshes[j].visible=false;renderer.render(scene,camera)},
  die(x,y,s,faces,t){
   const d=mesh('d',cube,faces.map(ink),x,y,115);
   d.scale.setScalar(s);const r=(1-t)**2;
   d.rotation.set(.32+12.566*r,-.32+6.283*r,-.1+4*r);
  },
  card(x,y,w,face,angle,turn,bend){
   let g=sheets[cursor] ||= new T.PlaneGeometry(1,1,2,12);
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++)p.setZ(i,bend*(.25-p.getY(i)**2));
   p.needsUpdate=true;g.computeVertexNormals();
   const m=mesh('c',g,ink(face),x,y,20+cursor*3+Math.abs(bend)*65);
   m.scale.set(w*(Math.cos(turn)<0?-1:1),w*1.42,w);
   m.rotation.set(-.08,turn,-angle,'ZXY');
  },
  block(x,y,w,d,c,a,z){
   const key=w+'-'+d;
   if(!boxes.has(key)){
    const g=rounded(w,8.45,d,.75,6);
    const uv=g.attributes.uv;
    // narrow grain along the longest axis
    if(d>w)for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getY(k),uv.getX(k));
    boxes.set(key,g)
   }
   const name='grain'+c;
   if(!materials.has(name)){
    const sheet=document.createElement('canvas');sheet.width=128;sheet.height=36;
    const brush=sheet.getContext('2d');brush.fillStyle=c;brush.fillRect(0,0,128,36);
    for(let k=0;k<23;k++){
     brush.beginPath();brush.strokeStyle=k%2?'#7b390b36':'#fff6c43a';
     for(let j=0;j<=128;j+=4)brush.lineTo(j,k*1.63+Math.sin(j*.05+k)*1.4);
     brush.stroke()
    }
    materials.set(name,ink(sheet))
   }
   const o=mesh('b',boxes.get(key),materials.get(name),x,y,160+z);
   o.rotation.set(.25,-.56,a,'ZXY')
  },
  man(x,y,c,s){
   const o=mesh('p',token,ink(c),x,y,32);o.scale.setScalar(s);o.rotation.x=.55
  },
  disc(x,y,c,s){const o=mesh('m',chip,ink(c),x,y,20);o.scale.setScalar(s);o.rotation.x=Math.PI/2-.09},
  remove(){canvas.remove()},tap
 }
}
const api=window.Scenes3D={
 ok:!!window.WebGL2RenderingContext,
 play(host,g,i,done){
  try{engine ||= make()}catch{api.ok=false}
  Scenes.start(host,g,i,done,api.ok?engine:null)
 },
 stop(){Scenes.stop()},stamp(...args){Scenes.stamp(...args)},
 setMute(m){mute=m},get muted(){return mute}
};
window.onScenes3D?.();
