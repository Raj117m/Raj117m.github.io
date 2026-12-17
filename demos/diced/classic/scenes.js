/* Diced scene engine: real game pieces animated with the Web Animations API.
   Each game has one scene per step (same order as its steps in games.js).
   A game without its own scenes falls back to GENERIC[step.scene]. */
(function(){
"use strict";
var W=360,H=220;
var RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
var EASE="cubic-bezier(.2,.8,.2,1)",BOUNCE="cubic-bezier(.34,1.56,.64,1)",IN="cubic-bezier(.55,0,1,.45)";

/* ---------- styles ---------- */
var css=`
.bd{position:absolute;left:50%;top:50%;width:360px;height:220px}
.sh{position:absolute;inset:0}
.p{position:absolute;left:0;top:0;will-change:transform}
.fx{position:absolute;pointer-events:none}
.hand{font-size:30px;filter:drop-shadow(0 3px 2px #0006);z-index:20}
.uno{width:46px;height:68px;border-radius:7px;border:3px solid #fff;box-shadow:0 3px 8px #0006;display:grid;place-items:center}
.uno i{width:32px;height:50px;border-radius:50%;background:#fff;transform:rotate(28deg);display:grid;place-items:center;font-style:normal}
.uno i b{transform:rotate(-28deg);font:900 19px/1 system-ui,sans-serif;text-shadow:1px 1px 0 #0002}
.uno.w i{background:conic-gradient(#E53935 0 25%,#1E6FD9 0 50%,#2E9E4F 0 75%,#F9C80E 0)}
.uback{width:46px;height:68px;border-radius:7px;border:3px solid #fff;background:#151515;box-shadow:0 3px 8px #0006;display:grid;place-items:center}
.uback i{width:32px;height:50px;border-radius:50%;background:#E53935;transform:rotate(28deg);display:grid;place-items:center;font-style:normal}
.uback i b{transform:rotate(-62deg);font:900 11px system-ui;color:#F9C80E;letter-spacing:.5px}
.flip{transform-style:preserve-3d}
.flip>.f{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.flip>.f.b2{transform:rotateY(180deg)}
.blk{height:14px;border-radius:2px;background:linear-gradient(#E2B26C,#C98B3C);box-shadow:inset 0 -2px 0 #0003,0 1px 0 #0003}
.blk.e{width:24px;background:linear-gradient(135deg,#EDC487,#C98B3C);box-shadow:inset 0 0 0 1px #A86F2A}
.blk.l{width:78px}
.ek{width:50px;height:72px;border-radius:8px;border:3px solid #111;background:#fff;box-shadow:0 3px 8px #0006;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:26px;line-height:1}
.ek small{font:800 6.5px system-ui;letter-spacing:.3px;text-transform:uppercase}
.ek.cat{background:#FFB74D}.ek.def{background:#8BC34A}.ek.bomb{background:#111;color:#fff;border-color:#E53935}.ek.fut{background:#B39DDB}.ek.skp{background:#81D4FA}
.ekb{width:50px;height:72px;border-radius:8px;border:3px solid #fff;background:repeating-linear-gradient(45deg,#111 0 6px,#2a2a2a 6px 12px);box-shadow:0 3px 8px #0006;display:grid;place-items:center;font:900 13px system-ui;color:#FF7043}
.av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:20px;border:3px solid #fff;box-shadow:0 3px 6px #0004}
.cn{width:52px;height:27px;border-radius:5px;background:#F1E4C6;box-shadow:0 2px 0 #0003;display:grid;place-items:center;font:800 8.5px system-ui;letter-spacing:.5px;color:#3a3226}
.hex{width:56px;height:64px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);display:grid;place-items:center;font-size:19px}
.tok{width:20px;height:20px;border-radius:50%;background:#F7E9CC;box-shadow:0 1px 0 #0004;display:grid;place-items:center;font:800 10px system-ui;color:#222}
.tok.hot{color:#C62828}
.rc{width:26px;height:36px;border-radius:4px;background:#fff;border:2px solid #fff;box-shadow:0 2px 5px #0005;display:grid;place-items:center;font-size:15px}
.road{width:28px;height:6px;border-radius:3px;background:#E53935;box-shadow:0 1px 0 #0005}
.house{width:16px;height:16px;background:#E53935;clip-path:polygon(50% 0,100% 40%,100% 100%,0 100%,0 40%)}
.robber{width:14px;height:24px;border-radius:7px 7px 4px 4px;background:#2b2b2b;box-shadow:0 2px 0 #0006}
.disc{width:19px;height:19px;border-radius:50%;box-shadow:inset 0 -3px 0 #0003}
.disc.r{background:#E53935}.disc.y{background:#F9C80E}
.tk{width:14px;height:14px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 2px 3px #0006}
.die3{perspective:600px}
.cube{position:absolute;inset:0;transform-style:preserve-3d}
.face{position:absolute;inset:0;background:#fff;border-radius:18%;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:15%;gap:5%;box-shadow:inset 0 0 0 1px #0002,inset 0 -3px 5px #0002}
.face i{display:block;border-radius:50%}.face i.on{background:#1b1b1b}
.lab{background:#1b1b1b;color:#fff;font:700 12px system-ui;padding:5px 10px;border-radius:99px;white-space:nowrap;z-index:15;box-shadow:0 3px 8px #0004}
.lab.ok{background:#fff;color:#1b6b35}.lab.bad{background:#fff;color:#C62828}
.bub{background:#fff;color:#1b1b1b;font:800 18px Georgia,serif;padding:8px 14px;border-radius:16px;white-space:nowrap;z-index:15;box-shadow:0 4px 10px #0004}
.bub::after{content:"";position:absolute;bottom:-9px;left:18px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.stamp{font:900 34px/1 Georgia,serif;letter-spacing:1px;padding:4px 12px;border:4px solid;border-radius:8px;background:#fffd;z-index:25;white-space:nowrap}
.tab{width:132px;height:170px;border-radius:12px;background:#FFF8E8;box-shadow:0 6px 14px #0005;overflow:hidden;font-family:system-ui}
.tab .tt{background:#6A1B9A;color:#fff;font:900 22px Georgia,serif;text-align:center;padding:10px 0;letter-spacing:1px}
.tab ul{list-style:none;padding:8px 0 0;margin:0;text-align:center}
.tab li{font:800 13px system-ui;color:#4a3b5c;padding:3px 0;opacity:0;position:relative}
.tab li.x{color:#C62828}
.cell{width:13px;height:13px;background:#fff;box-shadow:inset 0 0 0 .5px #0003}
`;
var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- engine ---------- */
var cur={alive:false};
function wait(ms){return new Promise(function(r){setTimeout(r,RM?20:ms)})}
function tf(t){return "translate("+t.x+"px,"+t.y+"px) translate(-50%,-50%) perspective(500px) rotate("+t.r+"deg) rotateY("+t.ry+"deg) scale("+t.s+")"}
function apply(e){e.style.transform=tf(e._t);e.style.opacity=e._t.o}
function mk(p,cls,html,css2){var e=document.createElement("div");e.className="p "+(cls||"");if(html!=null)e.innerHTML=html;if(css2)Object.assign(e.style,css2);p.appendChild(e);e._t={x:180,y:110,r:0,s:1,ry:0,o:1};apply(e);return e}
function set(e,p){Object.assign(e._t,p);apply(e);return e}
function done(a){return a.finished.then(function(){},function(){})}
function go(e,p,dur,o){var from={transform:tf(e._t),opacity:e._t.o};Object.assign(e._t,p);apply(e);
  return done(e.animate([from,{transform:tf(e._t),opacity:e._t.o}],Object.assign({duration:RM?1:dur,easing:EASE},o||{})))}
function hop(e,x,y,h,dur){var a=Object.assign({},e._t),m=Object.assign({},e._t,{x:(a.x+x)/2,y:Math.min(a.y,y)-h});Object.assign(e._t,{x:x,y:y});apply(e);
  return done(e.animate([{transform:tf(a),easing:"ease-out"},{transform:tf(m),offset:.5,easing:"ease-in"},{transform:tf(e._t)}],{duration:RM?1:dur}))}
function drop(e,y,dur){var a=Object.assign({},e._t);Object.assign(e._t,{y:y,o:1});apply(e);var b2=Object.assign({},e._t,{y:y-7});
  return done(e.animate([{transform:tf(a),opacity:1,easing:IN},{transform:tf(e._t),offset:.6,easing:"ease-out"},{transform:tf(b2),offset:.8,easing:"ease-in"},{transform:tf(e._t)}],{duration:RM?1:dur}))}
function raw(p,cssObj,html){var e=document.createElement("div");e.className="fx";Object.assign(e.style,cssObj);if(html)e.innerHTML=html;p.appendChild(e);return e}

/* ---------- pieces ---------- */
var UC={r:"#E53935",y:"#F9C80E",g:"#2E9E4F",b:"#1E6FD9",k:"#1b1b1b"};
function unoHTML(c,l){return '<i><b style="color:'+(c==="k"?"#1b1b1b":UC[c])+'">'+(c==="k"?"":l)+'</b></i>'}
function uno(b,c,l){var e=mk(b,"uno"+(c==="k"?" w":""),unoHTML(c,l),{background:UC[c]});return e}
function uback(b){return mk(b,"uback","<i><b>UNO</b></i>")}
function flipCard(b,w,h,backCls,backHTML,frontCls,frontHTML,frontStyle){
  var e=mk(b,"flip",'<div class="f '+backCls+'">'+backHTML+'</div><div class="f b2 '+frontCls+'" style="'+(frontStyle||"")+'">'+frontHTML+'</div>',{width:w+"px",height:h+"px"});return e}
function hand(b){return set(mk(b,"hand","👆"),{x:330,y:250})}
function point(hd,x,y,dur){return go(hd,{x:x+5,y:y+17},dur||500)}
async function tap(hd){await go(hd,{s:.8},110);await go(hd,{s:1},140)}
function label(b,t,x,y,k){var e=mk(b,"lab"+(k?" "+k:""),t);set(e,{x:x,y:y,s:.4,o:0});go(e,{s:1,o:1},320,{easing:BOUNCE});return e}
function bubble(b,t,x,y){var e=mk(b,"bub",t);set(e,{x:x,y:y,s:.3,o:0});return go(e,{s:1,o:1},380,{easing:BOUNCE}).then(function(){return e})}
async function typeBubble(b,t,x,y){var e=await bubble(b,"&nbsp;",x,y);for(var i=1;i<=t.length;i++){e.innerHTML=t.slice(0,i);await wait(70)}return e}
function shake(b){return done(b.animate([{transform:"translate(0,0)"},{transform:"translate(-7px,4px)"},{transform:"translate(6px,-4px)"},{transform:"translate(-4px,-2px)"},{transform:"translate(3px,3px)"},{transform:"translate(0,0)"}],{duration:RM?1:320}))}
function flash(b,c){var e=raw(b,{left:0,top:0,width:"360px",height:"220px",background:c||"#fff",zIndex:30});return done(e.animate([{opacity:.9},{opacity:0}],{duration:RM?1:450})).then(function(){e.remove()})}
function burst(b,x,y,cols,n){n=n||18;cols=cols||["#F9C80E","#fff","#E53935","#7DD3FC"];
  for(var i=0;i<n;i++){var a=Math.PI*2*i/n+Math.random()*.4,d=50+Math.random()*60,e=raw(b,{left:x+"px",top:y+"px",width:"8px",height:"8px",borderRadius:i%2?"50%":"2px",background:cols[i%cols.length],zIndex:26});
    (function(e){done(e.animate([{transform:"translate(-50%,-50%) scale(1)",opacity:1},{transform:"translate("+(Math.cos(a)*d-4)+"px,"+(Math.sin(a)*d-4)+"px) rotate(270deg) scale(.4)",opacity:0}],{duration:RM?1:800,easing:"cubic-bezier(.1,.7,.3,1)"})).then(function(){e.remove()})})(e)}}
function confetti(b){for(var i=0;i<26;i++){var e=raw(b,{left:(Math.random()*360)+"px",top:"-12px",width:"7px",height:"11px",borderRadius:"2px",background:["#F9C80E","#fff","#E53935","#7DD3FC","#F48FB1"][i%5],zIndex:24});
  e.animate([{transform:"translateY(0) rotate(0)"},{transform:"translateY(250px) rotate("+(360+Math.random()*360)+"deg)"}],{duration:RM?1:1400+Math.random()*1200,delay:Math.random()*500,easing:"linear",fill:"both"})}}
async function stamp(b,t,x,y,c){var e=mk(b,"stamp",t,{color:c||"#C62828",borderColor:c||"#C62828"});set(e,{x:x,y:y,s:3,o:0,r:-12});await go(e,{s:1,o:1},260,{easing:IN});shake(b);return e}
function trophy(b,x,y){var e=mk(b,"",'<div style="font-size:64px;line-height:1">🏆</div>');set(e,{x:x,y:y,s:0});return go(e,{s:1},500,{easing:BOUNCE})}

/* 3D die */
var PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
var FACE={1:"",2:"rotateY(90deg)",3:"rotateX(90deg)",4:"rotateX(-90deg)",5:"rotateY(-90deg)",6:"rotateY(180deg)"};
var SHOW={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
function die(b,size,v){size=size||40;var e=mk(b,"die3",null,{width:size+"px",height:size+"px"});var c=document.createElement("div");c.className="cube";e.appendChild(c);
  for(var f=1;f<=6;f++){var d=document.createElement("div");d.className="face";d.style.transform=FACE[f]+" translateZ("+size/2+"px)";var h="";for(var i=0;i<9;i++)h+="<i"+(PIPS[f].indexOf(i)>-1?' class="on"':"")+"></i>";d.innerHTML=h;c.appendChild(d)}
  e._cube=c;showDie(e,v||1);return e}
function showDie(e,v){var s=SHOW[v];e._cube.style.transform="rotateX("+(s[0]-14)+"deg) rotateY("+(s[1]+18)+"deg)"}
function roll(e,v,dur){dur=dur||1100;var s=SHOW[v],end="rotateX("+(s[0]-14)+"deg) rotateY("+(s[1]+18)+"deg)";e._cube.style.transform=end;
  var a=e._cube.animate([{transform:"rotateX("+(s[0]+706)+"deg) rotateY("+(s[1]+558)+"deg)"},{transform:end}],{duration:RM?1:dur,easing:"cubic-bezier(.15,.6,.3,1)"});
  hop(e,e._t.x,e._t.y,46,dur*.55);return done(a)}
window.Dice3D={make:function(host,size,v){var b=document.createElement("div");b.style.cssText="position:relative;width:"+size+"px;height:"+size+"px";host.appendChild(b);var e=die(b,size,v);set(e,{x:size/2,y:size/2});return{roll:function(n){return roll(e,n||1+Math.floor(Math.random()*6),900)}}}};

function teams(b,ca,cb,na,nb){var out=[];for(var i=0;i<3;i++){var a=mk(b,"av","🙂",{background:ca});set(a,{x:-30,y:60+i*48});out.push(go(a,{x:55+(i%2)*26},500+i*120,{easing:BOUNCE}));
  var c=mk(b,"av","🙂",{background:cb});set(c,{x:390,y:60+i*48});out.push(go(c,{x:305-(i%2)*26},500+i*120,{easing:BOUNCE}))}
  return Promise.all(out)}

/* ---------- UNO ---------- */
var UNO=[
 async function(b){ // deal 7
  for(var k=0;k<3;k++)set(uback(b),{x:180+k*1.5,y:62-k*1.5});
  var cs=[["r","7"],["y","2"],["g","⊘"],["b","5"],["r","+2"],["g","9"],["y","⇄"]];
  var opp=[];for(var j=0;j<3;j++){var o=uback(b);set(o,{x:183,y:59,s:1});opp.push(o)}
  for(var i=0;i<7;i++){var c=uno(b,cs[i][0],cs[i][1]);set(c,{x:183,y:59,s:.9,o:0});go(c,{x:180+(i-3)*30,y:172+Math.abs(i-3)*3,r:(i-3)*7,s:1,o:1},520,{easing:BOUNCE});await wait(120)}
  for(j=0;j<3;j++){go(opp[j],{x:150+j*30,y:-8,r:180+(j-1)*8,s:.7},500);await wait(90)}
  await wait(500);label(b,"7 cards each",180,118);await wait(2200)},
 async function(b){ // match colour or number
  var top=uno(b,"r","5");set(top,{x:180,y:70});
  var hs=[["b","5"],["r","8"],["g","2"],["y","9"]],cards=[];
  for(var i=0;i<4;i++){var c=uno(b,hs[i][0],hs[i][1]);set(c,{x:135+i*30,y:178,r:(i-1.5)*6});cards.push(c)}
  var hd=hand(b);await point(hd,165,170,600);await tap(hd);
  await go(cards[1],{y:150},180);go(hd,{x:330,y:250},500);await go(cards[1],{x:182,y:68,r:9},450);
  label(b,"✓ same colour",270,70,"ok");await wait(1200);
  await point(hd,135,170,500);await tap(hd);await go(cards[0],{y:150},180);go(hd,{x:330,y:250},500);await go(cards[0],{x:178,y:66,r:-7},450);
  label(b,"✓ same number",90,70,"ok");await wait(1800)},
 async function(b){ // action cards
  var cs=[["r","⊘","Skip"],["y","⇄","Reverse"],["g","+2","Draw 2"],["k","","Wild"]];
  for(var i=0;i<4;i++){var x=72+i*72;var f=flipCard(b,46,68,"uback","<i><b>UNO</b></i>","uno"+(cs[i][0]==="k"?" w":""),unoHTML(cs[i][0],cs[i][1]),"background:"+UC[cs[i][0]]);
    set(f,{x:x,y:-60});await drop(f,92,520);await go(f,{ry:180,s:1.12},420);label(b,cs[i][2],x,150);await wait(250)}
  await wait(2200)},
 async function(b){ // say UNO
  var c=uno(b,"b","3");set(c,{x:150,y:170,r:-6});
  var av=mk(b,"av","😃",{background:"#1E6FD9"});set(av,{x:95,y:150});
  await wait(400);var e=await bubble(b,"UNO!",190,70);e.style.fontSize="34px";shake(b);burst(b,190,70);
  await wait(1300);label(b,"Forget it? Draw 2",265,135,"bad");
  for(var i=0;i<2;i++){var k=uback(b);set(k,{x:330,y:40,s:.8});go(k,{x:178+i*26,y:172,r:6+i*5,s:1},500);await wait(150)}
  await wait(2000)},
 async function(b){ // empty hand
  var top=uno(b,"g","4");set(top,{x:180,y:70});
  var c=uno(b,"g","7");set(c,{x:180,y:180});var hd=hand(b);await point(hd,180,172,500);await tap(hd);
  go(hd,{x:330,y:250},500);await go(c,{x:184,y:68,r:10},450);burst(b,184,68);
  await stamp(b,"WINNER","180","150","#1b6b35");confetti(b);await wait(2400)}
];

/* ---------- JENGA ---------- */
function tower(b,layers,anim){var g=raw(b,{left:0,top:0,width:"360px",height:"220px",transformOrigin:"180px 210px"});var blocks=[];
  for(var L=0;L<layers;L++){var y=203-L*15,row=[];
    if(L%2===0){for(var k=0;k<3;k++){var e=mk(g,"blk e");set(e,{x:154+k*26,y:y});row.push(e)}}
    else{var e2=mk(g,"blk l");set(e2,{x:180,y:y});row.push(e2)}
    blocks.push(row)}
  g._rows=blocks;return g}
var JENGA=[
 async function(b){ var g=tower(b,0);var rows=[];
  for(var L=0;L<9;L++){var y=203-L*15;var row=L%2===0?[0,1,2].map(function(k){return set(mk(g,"blk e"),{x:154+k*26,y:-30,o:0})}):[set(mk(g,"blk l"),{x:180,y:-30,o:0})];
    row.forEach(function(e,i){setTimeout(function(){drop(e,y,520)},i*60)});await wait(230)}
  await wait(400);label(b,"18 layers of 3, criss-cross",180,40);await wait(2000)},
 async function(b){ var g=tower(b,9);var blk=g._rows[4][1];var hd=hand(b);
  await point(hd,180,140,600);await tap(hd);
  var w=g.animate([{transform:"rotate(0)"},{transform:"rotate(-1.5deg)"},{transform:"rotate(1.2deg)"},{transform:"rotate(-.6deg)"},{transform:"rotate(0)"}],{duration:RM?1:1300});
  go(hd,{y:hd._t.y+18,x:hd._t.x+10},900);await go(blk,{s:1.25,y:blk._t.y+3},900,{easing:"ease-in-out"});blk.style.zIndex=5;
  await go(blk,{x:300,y:130,s:1.25,r:12},500);go(hd,{x:330,y:250},400);label(b,"One hand only ✋",180,40);await wait(2200)},
 async function(b){ var g=tower(b,9);var blk=g._rows[4][1];blk.style.visibility="hidden";
  var held=mk(b,"blk e");set(held,{x:300,y:130,s:1.25,r:12});var hd=hand(b);set(hd,{x:305,y:147});
  await wait(300);go(hd,{x:157+5,y:60+17},800,{easing:"ease-in-out"});await go(held,{x:154,y:60,r:0,s:1},800,{easing:"ease-in-out"});
  await drop(held,68,350);go(hd,{x:330,y:250},400);
  label(b,"Goes on top",255,62);await wait(2400)},
 async function(b){ var g=tower(b,9);await wait(400);
  await done(g.animate([{transform:"rotate(0)"},{transform:"rotate(2deg)"},{transform:"rotate(-3deg)"},{transform:"rotate(5deg)"}],{duration:RM?1:900,easing:"ease-in",fill:"forwards"}));
  var all=[];g._rows.forEach(function(r){r.forEach(function(e){all.push(e)})});
  all.forEach(function(e,i){var dx=(Math.random()-.3)*200,rot=(Math.random()-.5)*300;go(e,{x:e._t.x+dx,y:212-Math.random()*8,r:rot},700+Math.random()*400,{easing:IN})});
  await wait(800);shake(b);await stamp(b,"YOU LOSE","180","70","#C62828");await wait(2200)}
];

/* ---------- EXPLODING KITTENS ---------- */
function ekb(b){return mk(b,"ekb","EK")}
function ek(b,cls,em,t){return mk(b,"ek "+cls,em+"<small>"+t+"</small>")}
var SEATS=[[48,42],[312,42],[48,178],[312,178]],SEATC=["#E53935","#1E6FD9","#2E9E4F","#F9A825"];
function seats(b){return SEATS.map(function(s,i){return set(mk(b,"av",["😺","😼","😸","🙀"][i],{background:SEATC[i]}),{x:s[0],y:s[1]})})}
var EK=[
 async function(b){ seats(b);for(var k=0;k<3;k++)set(ekb(b),{x:180+k*1.5,y:110-k*1.5});
  for(var i=0;i<4;i++){var d=ek(b,"def","🔧","Defuse");set(d,{x:182,y:107,s:.9});go(d,{x:SEATS[i][0]+(i%2?-44:44),y:SEATS[i][1],s:.65,r:i%2?-8:8},480,{easing:BOUNCE});await wait(140)}
  label(b,"1 Defuse each",180,40);await wait(900);
  for(var j=0;j<3;j++){var bm=ek(b,"bomb","💣","Kitten");set(bm,{x:140+j*40,y:-50,s:.7});drop(bm,40,450);await wait(120)}
  await wait(700);var bs=b.querySelectorAll(".bomb");for(j=0;j<bs.length;j++){go(bs[j],{x:182,y:107,r:360,s:.9,o:0},600);await wait(100)}
  label(b,"Kittens shuffled in 🤫",180,180);await wait(1800)},
 async function(b){ for(var k=0;k<3;k++)set(ekb(b),{x:200+k*1.5,y:95-k*1.5});
  var a=ek(b,"cat","🌮","Taco cat"),f=ek(b,"fut","🔮","Future"),s=ek(b,"skp","⏭","Skip");[a,f,s].forEach(function(c,i){set(c,{x:150+i*42,y:185,r:(i-1)*6})});
  var hd=hand(b);await point(hd,192,178,600);await tap(hd);go(hd,{x:330,y:250},400);await go(f,{x:110,y:92,r:-10},450);
  label(b,"Play any (or none)",110,30);await wait(900);
  var top=flipCard(b,50,72,"ekb","EK","ek cat",'🐱<small>Cattermelon</small>');set(top,{x:203,y:92});
  await point(hd,203,88,500);await tap(hd);go(hd,{x:330,y:250},400);await go(top,{y:60,s:1.2},300);await go(top,{ry:180},400);
  await go(top,{x:276,y:185,r:12,s:1},450);label(b,"Then draw 1 to end your turn",200,140);await wait(1900)},
 async function(b){ for(var k=0;k<3;k++)set(ekb(b),{x:180+k*1.5,y:110-k*1.5});
  var top=flipCard(b,50,72,"ekb","EK","ek bomb",'💣<small>Exploding</small>');set(top,{x:183,y:107});
  var hd=hand(b);await point(hd,183,100,600);await tap(hd);go(hd,{x:330,y:250},400);
  await go(top,{y:90,s:1.3},300);await go(top,{ry:180,s:1.7},420);flash(b,"#FF7043");shake(b);burst(b,183,90,["#FF7043","#F9C80E","#111","#fff"],26);
  await wait(250);await stamp(b,"BOOM!","180","190","#E64A19");await wait(2000)},
 async function(b){ for(var k=0;k<3;k++)set(ekb(b),{x:180+k*1.5,y:150-k*1.5});
  var bm=flipCard(b,50,72,"ekb","EK","ek bomb",'💣<small>Exploding</small>');set(bm,{x:180,y:70,ry:180,s:1.4});
  var d=ek(b,"def","🔧","Defuse");set(d,{x:330,y:260,r:30});await wait(300);
  await go(d,{x:185,y:75,r:-8,s:1.4},420,{easing:IN});burst(b,183,72,["#8BC34A","#fff"]);shake(b);label(b,"Saved!",180,14,"ok");
  await wait(700);go(d,{x:60,y:150,s:.8,r:-15},450);await go(bm,{ry:0,s:1},400);
  var deck=b.querySelectorAll(":scope > .ekb");go(deck[deck.length-1],{y:126},300);await go(bm,{x:300,y:148,s:.9},400);
  await go(bm,{x:183,y:146},500);go(deck[deck.length-1],{y:147},250);
  label(b,"Hide it anywhere in the pile",180,205);await wait(2200)},
 async function(b){ var s=seats(b);await wait(500);
  for(var i=0;i<3;i++){burst(b,SEATS[i][0],SEATS[i][1],["#FF7043","#111","#F9C80E"]);s[i].style.filter="grayscale(1)";go(s[i],{s:.75,o:.45},300);await wait(450)}
  var cr=mk(b,"","👑",{fontSize:"30px"});set(cr,{x:312,y:-30});await drop(cr,14,600);await go(s[3],{s:1.3},300,{easing:BOUNCE});
  confetti(b);label(b,"Last one standing wins",180,110);await wait(2400)}
];

/* ---------- CODENAMES ---------- */
var CW=["WAVE","SHIP","SALT","KING","MOON","BANK","TAJ","ROCKET","ICE","SPY","CHAI","BAT","FORK","LION","TRAIN","CLOUD","PIANO","RING","MASK","BOLT","ROSE","FILM","TOWER","EGG","DRUM"];
var KEY="RRNBRBANRBNBRNBRRBNBNRBNR",KC={R:"#D64541",B:"#2F6DB5",N:"#D9C49A",A:"#151515"};
function grid(b,anim){var t=[];for(var i=0;i<25;i++){var e=mk(b,"cn",CW[i]);var x=180+(i%5-2)*58,y=54+Math.floor(i/5)*32;set(e,anim?{x:x,y:y,s:0,ry:90}:{x:x,y:y});t.push(e)}return t}
async function reveal(e,k){await go(e,{ry:90},160);e.style.background=KC[k];e.style.color=k==="N"?"#3a3226":"#fff";await go(e,{ry:0,s:1.08},220,{easing:BOUNCE})}
var CODENAMES=[
 async function(b){ await teams(b,"#D64541","#2F6DB5");
  await stamp(b,"VS","180","110","#1b1b1b");await wait(300);
  var h1=mk(b,"","🕶️",{fontSize:"22px"});set(h1,{x:55,y:-20});drop(h1,40,500);
  var h2=mk(b,"","🕶️",{fontSize:"22px"});set(h2,{x:305,y:-20});await drop(h2,40,500);
  label(b,"Spymaster",55,16);label(b,"Spymaster",305,16);await wait(2200)},
 async function(b){ var t=grid(b,true);
  for(var d=0;d<9;d++){for(var i=0;i<25;i++){if(i%5+Math.floor(i/5)===d)go(t[i],{s:1,ry:0},420,{easing:BOUNCE})}await wait(90)}
  await wait(700);var key=raw(b,{left:"300px",top:"130px",width:"52px",height:"52px",display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:"1.5px",padding:"3px",background:"#111",borderRadius:"5px",zIndex:12});
  key.innerHTML=KEY.split("").map(function(k){return '<i style="background:'+KC[k]+';border-radius:1px"></i>'}).join("");
  await done(key.animate([{transform:"translate(80px,40px) rotate(20deg)"},{transform:"rotate(-6deg)"}],{duration:RM?1:500,easing:EASE,fill:"both"}));
  label(b,"Only spymasters see the key",180,205);await wait(2400)},
 async function(b){ var t=grid(b);t.forEach(function(e){e.style.opacity=.35});
  var sp=mk(b,"av","🕶️",{background:"#D64541"});set(sp,{x:40,y:190});await wait(300);
  await typeBubble(b,"OCEAN · 2",130,140);await wait(500);
  label(b,"1 word + 1 number",270,190);[0,1].forEach(function(i){t[i].style.opacity=1;go(t[i],{s:1.15},300,{easing:BOUNCE})});await wait(2400)},
 async function(b){ var t=grid(b);var hd=hand(b);
  for(var n=0;n<3;n++){var e=t[n];await point(hd,e._t.x,e._t.y,550);await tap(hd);await reveal(e,KEY[n]);
    if(n<2)label(b,"✓ red",e._t.x,e._t.y-24,"ok");await wait(450)}
  go(hd,{x:330,y:250},400);label(b,"Neutral: turn ends",180,205,"bad");await wait(2200)},
 async function(b){ var t=grid(b);var hd=hand(b);var e=t[6];await point(hd,e._t.x,e._t.y,700);await tap(hd);
  await go(e,{ry:90},160);e.style.background="#111";e.style.color="#fff";e.textContent="☠";e.style.fontSize="15px";await go(e,{ry:0,s:1.5},260,{easing:BOUNCE});
  flash(b);shake(b);go(hd,{x:330,y:250},400);await stamp(b,"ASSASSIN","180","120","#111");await wait(2400)}
];

/* ---------- CATAN ---------- */
var HX=[{x:180,y:112,c:"#E8D29A",e:"🏜️"},{x:124,y:112,c:"#2E7D32",e:"🌲",n:5},{x:236,y:112,c:"#F9A825",e:"🌾",n:8},{x:152,y:64,c:"#C1440E",e:"🧱",n:8},{x:208,y:64,c:"#78909C",e:"⛰️",n:10},{x:152,y:160,c:"#9CCC65",e:"🐑",n:3},{x:208,y:160,c:"#1B5E20",e:"🌲",n:11}];
function board(b,anim){var hs=HX.map(function(h){var e=mk(b,"hex",h.e,{background:h.c});set(e,anim?{x:h.x,y:h.y,s:0}:{x:h.x,y:h.y});e._h=h;
  if(h.n){var t=mk(b,"tok"+(h.n===8||h.n===6?" hot":""),String(h.n));set(t,anim?{x:h.x,y:h.y+15,s:0}:{x:h.x,y:h.y+15});e._tok=t}return e});return hs}
function pieces(b,anim){var r1=mk(b,"road");set(r1,{x:180,y:64,r:90,s:anim?0:1});var r2=mk(b,"road");set(r2,{x:222,y:136,r:30,s:anim?0:1});
  var s1=mk(b,"house");set(s1,{x:180,y:80,s:anim?0:1});var s2=mk(b,"house");set(s2,{x:208,y:128,s:anim?0:1});return[s1,s2,r1,r2]}
var CATAN=[
 async function(b){ var hs=board(b,true);for(var i=0;i<hs.length;i++){go(hs[i],{s:1},450,{easing:BOUNCE});if(hs[i]._tok)setTimeout(function(t){go(t,{s:1},350,{easing:BOUNCE})}.bind(null,hs[i]._tok),250);await wait(110)}
  await wait(500);var p=pieces(b,true);for(var j=0;j<4;j++){var e=p[j];set(e,{s:2.4,o:0});await go(e,{s:1,o:1},300,{easing:IN});burst(b,e._t.x,e._t.y,["#fff","#E53935"],8);await wait(150)}
  label(b,"2 settlements + 2 roads",180,206);await wait(2200)},
 async function(b){ var hs=board(b);pieces(b);var d1=die(b,30,1),d2=die(b,30,1);set(d1,{x:40,y:60});set(d2,{x:80,y:60});
  roll(d1,3);await roll(d2,5);label(b,"3 + 5 = 8",60,100);await wait(300);
  [hs[2],hs[3]].forEach(function(h){h._tok.animate([{transform:tf(h._tok._t)+" scale(1)"},{transform:tf(h._tok._t)+" scale(1.6)"},{transform:tf(h._tok._t)}],{duration:600,iterations:2})});
  await wait(700);var r1=mk(b,"rc","🧱");set(r1,{x:152,y:64,s:0});var r2=mk(b,"rc","🌾");set(r2,{x:236,y:112,s:0});
  go(r1,{s:1},200);await go(r2,{s:1},200);go(r1,{x:300,y:185,r:-8},600);await go(r2,{x:326,y:185,r:8},600);
  label(b,"Touching settlements collect",180,206);await wait(2000)},
 async function(b){ var a=mk(b,"av","🙂",{background:"#E53935"}),c=mk(b,"av","😎",{background:"#1E6FD9"});set(a,{x:60,y:110});set(c,{x:300,y:110});
  var w=mk(b,"rc","🌲"),o=mk(b,"rc","⛰️");set(w,{x:100,y:110});set(o,{x:260,y:110});await wait(400);
  hop(w,260,110,40,800);await hop(o,100,110,40,800);label(b,"Swap with players",180,60);await wait(900);
  var bank=mk(b,"av","🏦",{background:"#fff"});set(bank,{x:180,y:180,s:0});await go(bank,{s:1},300,{easing:BOUNCE});
  for(var i=0;i<4;i++){var s=mk(b,"rc","🐑");set(s,{x:60,y:150});go(s,{x:180,y:180,s:.3,o:0},500);await wait(110)}
  await wait(400);var g=mk(b,"rc","🌾");set(g,{x:180,y:180,s:.3});await go(g,{x:60,y:150,s:1},500,{easing:BOUNCE});
  label(b,"Or 4 of one kind to the bank for 1",180,212);await wait(1800)},
 async function(b){ var c1=mk(b,"rc","🌲"),c2=mk(b,"rc","🧱");set(c1,{x:120,y:60});set(c2,{x:150,y:60});
  var eq=mk(b,"lab","= road");set(eq,{x:220,y:60});var rd=mk(b,"road");set(rd,{x:290,y:60,s:0});await wait(400);
  go(c1,{x:290,y:60,s:.3,o:0},500);await go(c2,{x:290,y:60,s:.3,o:0},500);await go(rd,{s:1.6},350,{easing:BOUNCE});burst(b,290,60,["#E53935","#fff"],10);
  var cs=["🌲","🧱","🐑","🌾"].map(function(e,i){var c=mk(b,"rc",e);set(c,{x:90+i*30,y:150});return c});var eq2=mk(b,"lab","= settlement");set(eq2,{x:225,y:150});
  var hs=mk(b,"house");set(hs,{x:300,y:150,s:0});await wait(500);
  for(var i=0;i<4;i++){go(cs[i],{x:300,y:150,s:.3,o:0},450);await wait(80)}await wait(400);await go(hs,{s:2.2},350,{easing:BOUNCE});burst(b,300,150,["#E53935","#fff"],10);await wait(2200)},
 async function(b){ var hs=board(b);pieces(b);var d1=die(b,30,1),d2=die(b,30,1);set(d1,{x:40,y:60});set(d2,{x:80,y:60});
  roll(d1,3);await roll(d2,4);await stamp(b,"7!","60","110","#111");
  var rb=mk(b,"robber");set(rb,{x:208,y:-30});await drop(rb,60,600);hs[4].style.filter="grayscale(1) brightness(.6)";
  label(b,"Robber blocks + steals 1",250,200);var c=mk(b,"rc","❓");set(c,{x:330,y:20});await go(c,{x:300,y:185,r:-10},700);await wait(1800)},
 async function(b){ var n=mk(b,"",'<div style="font:900 80px/1 Georgia,serif;color:#fff;text-shadow:0 4px 0 #0004">7</div>');set(n,{x:180,y:100});
  for(var v=8;v<=10;v++){await wait(600);n.firstChild.textContent=v;await go(n,{s:1.35},120);await go(n,{s:1},200,{easing:BOUNCE})}
  label(b,"points",180,160);await wait(300);confetti(b);await trophy(b,290,100);await wait(2200)}
];

/* ---------- CONNECT 4 ---------- */
function c4(b){raw(b,{left:"96px",top:"62px",width:"170px",height:"146px",borderRadius:"8px",background:"radial-gradient(circle at 12px 12px,#0000 0 9.5px,#0d3d82 10px,#1E5BB8 11px) 1px 1px/24px 24px",boxShadow:"0 4px 0 #0d3d82",zIndex:3});
  raw(b,{left:"97px",top:"63px",width:"168px",height:"144px",background:"radial-gradient(circle at 12px 12px,#0b2a1d66 0 9.5px,#0000 10px) 0 0/24px 24px",zIndex:1})}
function cx(c){return 109+24*c}function cy(r){return 75+24*r}
function disc(b,col,c,r,anim){var e=mk(b,"disc "+col);set(e,anim?{x:cx(c),y:30,o:0}:{x:cx(c),y:cy(r)});e.style.zIndex=2;return e}
var C4=[
 async function(b){ var r=mk(b,"disc r",null,{width:"56px",height:"56px"}),y=mk(b,"disc y",null,{width:"56px",height:"56px"});
  set(r,{x:-40,y:100});set(y,{x:400,y:100});go(r,{x:120,r:720},800,{easing:BOUNCE});await go(y,{x:240,r:-720},800,{easing:BOUNCE});
  label(b,"You",120,150);label(b,"Friend",240,150);await wait(2400)},
 async function(b){ c4(b);var mv=[["r",3,5],["y",3,4],["r",2,5],["y",4,5],["r",4,4],["y",2,4]];
  for(var i=0;i<mv.length;i++){var d=disc(b,mv[i][0],mv[i][1],0,true);await drop(d,cy(mv[i][2]),560);await wait(220)}
  label(b,"Falls to the lowest spot",180,30);await wait(2200)},
 async function(b){ c4(b);[["r",0,5],["y",1,5],["r",1,4],["y",2,5],["y",2,4],["r",2,3],["y",3,5],["y",3,4],["y",3,3],["r",4,5]].forEach(function(m){disc(b,m[0],m[1],m[2])});
  await wait(500);var d=disc(b,"r",3,0,true);await drop(d,cy(2),600);
  var win=[[0,5],[1,4],[2,3],[3,2]];var line=raw(b,{left:cx(0)+"px",top:cy(5)+"px",width:"0px",height:"5px",background:"#fff",borderRadius:"3px",transformOrigin:"0 50%",transform:"rotate(-45deg)",zIndex:6,boxShadow:"0 0 10px #fff"});
  await done(line.animate([{width:"0px"},{width:Math.hypot(72,72)+"px"}],{duration:RM?1:500,fill:"forwards"}));
  win.forEach(function(p){var e=mk(b,"disc r",null,{zIndex:5,boxShadow:"0 0 0 3px #fff,0 0 16px #fff"});set(e,{x:cx(p[0]),y:cy(p[1])});e.animate([{transform:tf(e._t)},{transform:tf(e._t)+" scale(1.25)"},{transform:tf(e._t)}],{duration:600,iterations:3})});
  await stamp(b,"4 IN A ROW!","180","34","#1b6b35");confetti(b);await wait(2200)}
];

/* ---------- LUDO ---------- */
var LC=13,LOX=82.5,LOY=12.5;
function lc(c,r){return[LOX+c*LC+LC/2,LOY+r*LC+LC/2]}
var TRACK=(function(){var p=[],i;for(i=1;i<=5;i++)p.push([i,6]);for(i=5;i>=0;i--)p.push([6,i]);p.push([7,0]);for(i=0;i<=5;i++)p.push([8,i]);for(i=9;i<=14;i++)p.push([i,6]);p.push([14,7]);for(i=14;i>=9;i--)p.push([i,8]);for(i=9;i<=14;i++)p.push([8,i]);p.push([7,14]);for(i=14;i>=9;i--)p.push([6,i]);for(i=5;i>=0;i--)p.push([i,8]);p.push([0,7]);p.push([0,6]);return p})();
var LYC=[["#E53935",0,0],["#2E9E4F",9,0],["#F9C80E",9,9],["#1E6FD9",0,9]];
function ludo(b){raw(b,{left:LOX+"px",top:LOY+"px",width:LC*15+"px",height:LC*15+"px",background:"#fff",borderRadius:"6px",boxShadow:"0 4px 0 #0003"});
  LYC.forEach(function(y){raw(b,{left:LOX+y[1]*LC+"px",top:LOY+y[2]*LC+"px",width:LC*6+"px",height:LC*6+"px",background:y[0],borderRadius:"5px"},'<div style="position:absolute;inset:14px;background:#fff;border-radius:6px"></div>')});
  TRACK.forEach(function(p){raw(b,{left:LOX+p[0]*LC+"px",top:LOY+p[1]*LC+"px",width:LC+"px",height:LC+"px",boxShadow:"inset 0 0 0 .5px #0003"})});
  for(var i=1;i<=5;i++){[[i,7,0],[7,i,1],[14-i,7,2],[7,14-i,3]].forEach(function(q){raw(b,{left:LOX+q[0]*LC+"px",top:LOY+q[1]*LC+"px",width:LC+"px",height:LC+"px",background:LYC[q[2]][0],boxShadow:"inset 0 0 0 .5px #0003"})})}
  raw(b,{left:LOX+6*LC+"px",top:LOY+6*LC+"px",width:LC*3+"px",height:LC*3+"px",background:"conic-gradient(from 45deg,#2E9E4F 0 25%,#F9C80E 0 50%,#1E6FD9 0 75%,#E53935 0)"})}
function yard(i,k){var y=LYC[i],cx2=LOX+(y[1]+3)*LC,cy2=LOY+(y[2]+3)*LC;return[cx2+(k%2?LC:-LC),cy2+(k<2?-LC:LC)]}
function token(b,i,x,y){var e=mk(b,"tk",null,{background:LYC[i][0]});set(e,{x:x,y:y});e.style.zIndex=4;return e}
async function walk(e,from,n){for(var s=1;s<=n;s++){var p=lc.apply(null,TRACK[from+s]);await hop(e,p[0],p[1],10,230)}}
var LUDO=[
 async function(b){ ludo(b);var ts=[0,1,2,3].map(function(k){var p=yard(0,k);return token(b,0,p[0],p[1])});var d=die(b,38,1);set(d,{x:320,y:60});
  await wait(300);await roll(d,6);label(b,"6!",320,100,"ok");var s=lc.apply(null,TRACK[0]);await hop(ts[0],s[0],s[1],30,600);burst(b,s[0],s[1],["#E53935","#fff"],10);
  label(b,"Roll a 6 to come out",180,206);await wait(2200)},
 async function(b){ ludo(b);var p0=lc.apply(null,TRACK[0]);var t=token(b,0,p0[0],p0[1]);var d=die(b,38,1);set(d,{x:320,y:60});
  await roll(d,4);await walk(t,0,4);await wait(300);await roll(d,5);await walk(t,4,5);label(b,"Move what you roll",180,206);await wait(2000)},
 async function(b){ ludo(b);var a=lc.apply(null,TRACK[8]),bb=lc.apply(null,TRACK[10]);var t=token(b,0,a[0],a[1]),o=token(b,3,bb[0],bb[1]);var d=die(b,38,1);set(d,{x:320,y:60});
  await roll(d,2);await walk(t,8,2);shake(b);burst(b,bb[0],bb[1],["#1E6FD9","#fff"],12);var y=yard(3,0);await hop(o,y[0],y[1],60,700);
  await stamp(b,"CUT!","180","110","#1E6FD9");label(b,"Back to the yard",180,206);await wait(2000)},
 async function(b){ ludo(b);var ts=[];for(var k=0;k<4;k++){var p=lc(k+1,7);ts.push(token(b,0,p[0],p[1]))}await wait(400);
  var c=lc(7,7);for(k=3;k>=0;k--){go(ts[k],{x:c[0]-4+k*3,y:c[1]-2+k%2*4},600,{easing:BOUNCE});await wait(220)}
  var cr=mk(b,"","👑",{fontSize:"26px"});set(cr,{x:c[0],y:-30});await drop(cr,c[1]-22,600);confetti(b);label(b,"All 4 home = win",180,206);await wait(2200)}
];

/* ---------- TABOO ---------- */
function tabCard(b,x,y,s){var e=mk(b,"tab",'<div class="tt">CHAI</div><ul><li>TEA</li><li>MILK</li><li>CUP</li><li>HOT</li><li>MASALA</li></ul>');set(e,{x:x,y:y,s:s||1});return e}
var TABOO=[
 async function(b){ await teams(b,"#6A1B9A","#2E9E4F");var bz=mk(b,"",'<div style="font-size:44px">🔔</div>');set(bz,{x:180,y:110,s:0});await go(bz,{s:1},400,{easing:BOUNCE});
  bz.animate([{transform:tf(bz._t)+" rotate(0)"},{transform:tf(bz._t)+" rotate(18deg)"},{transform:tf(bz._t)+" rotate(-18deg)"},{transform:tf(bz._t)}],{duration:400,iterations:3});
  label(b,"One clue-giver per round",180,200);await wait(2400)},
 async function(b){ var c=tabCard(b,180,330);await go(c,{y:110,r:-3},600,{easing:BOUNCE});var lis=c.querySelectorAll("li");
  for(var i=0;i<lis.length;i++){lis[i].innerHTML="✕ "+lis[i].textContent;lis[i].className="x";lis[i].animate([{opacity:0,transform:"translateX(-12px)"},{opacity:1,transform:"none"}],{duration:300,fill:"forwards",easing:EASE});await wait(220)}
  label(b,"Never say these 5",290,60,"bad");label(b,"Get them to say this",70,40);await wait(2400)},
 async function(b){ var c=tabCard(b,90,110,.85);c.querySelectorAll("li").forEach(function(l){l.style.opacity=1});var li=c.querySelectorAll("li")[1];
  await typeBubble(b,"Indian drink...",250,40);await wait(300);await typeBubble(b,"Ginger, elaichi...",250,95);await wait(300);
  var e=await typeBubble(b,"...with MILK",250,150);li.style.background="#C62828";li.style.color="#fff";flash(b,"#C62828");shake(b);
  await stamp(b,"BZZT!","250","195","#C62828");label(b,"−1 point",90,205,"bad");await wait(2000)},
 async function(b){ var ring=raw(b,{left:"40px",top:"50px",width:"120px",height:"120px"},'<svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="50" fill="#fff2" stroke="#fff3" stroke-width="10"/><circle id="rg" cx="60" cy="60" r="50" fill="none" stroke="#F9C80E" stroke-width="10" stroke-linecap="round" stroke-dasharray="314" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font="" font-size="26" font-weight="900" fill="#fff" font-family="Georgia">60s</text></svg>');
  var arc=ring.querySelector("#rg");arc.animate([{strokeDashoffset:0},{strokeDashoffset:314}],{duration:RM?1:3600,easing:"linear",fill:"forwards"});
  var sc=mk(b,"",'<div style="font:900 64px/1 Georgia,serif;color:#fff">0</div>');set(sc,{x:270,y:110});
  for(var i=1;i<=3;i++){await wait(900);var p=mk(b,"lab ok","+1");set(p,{x:270,y:150});go(p,{y:60,o:0},800);sc.firstChild.textContent=i;go(sc,{s:1.3},120).then(function(){go(sc,{s:1},200,{easing:BOUNCE})})}
  await wait(600);label(b,"Most points wins",180,206);await wait(1800)}
];

/* ---------- generic fallbacks (new games without their own scenes) ---------- */
var GENERIC={
 deal:async function(b){for(var k=0;k<3;k++)set(uback(b),{x:180+k*1.5,y:110-k*1.5});for(var i=0;i<4;i++){var c=uback(b);set(c,{x:182,y:107});go(c,{x:SEATS[i][0],y:SEATS[i][1],r:i*20-30,s:.8},500,{easing:BOUNCE});await wait(150)}await wait(2400)},
 roll:async function(b){var d1=die(b,46,1),d2=die(b,46,1);set(d1,{x:150,y:110});set(d2,{x:215,y:110});roll(d1,1+Math.floor(Math.random()*6));await roll(d2,1+Math.floor(Math.random()*6));await wait(2400)},
 shout:async function(b,s){await bubble(b,s.say||"!",180,100);shake(b);await wait(2600)},
 team:async function(b){await teams(b,"#E53935","#1E6FD9");await stamp(b,"VS","180","110","#1b1b1b");await wait(2400)},
 draw:async function(b,s){var f=flipCard(b,50,72,"ekb","?","ek",(s.e||"✨")+"<small></small>");set(f,{x:180,y:110,s:1.4});await wait(400);await go(f,{ry:180,s:1.7},450);burst(b,180,110);await wait(2400)},
 win:async function(b){confetti(b);await trophy(b,180,110);await wait(2600)}
};
GENERIC.move=GENERIC.roll;GENERIC.stack=GENERIC.win;GENERIC.guess=GENERIC.team;GENERIC.drop=GENERIC.win;

var GAMES={uno:UNO,jenga:JENGA,"exploding-kittens":EK,codenames:CODENAMES,catan:CATAN,"connect-4":C4,ludo:LUDO,taboo:TABOO};

/* ---------- covers (static art for the game tiles) ---------- */
var COVERS={
 uno:function(b){[["r","7",-16,-34],["y","2",0,0],["b","⊘",16,34]].forEach(function(c){set(uno(b,c[0],c[1]),{x:180+c[3]*1.6,y:118,r:c[2],s:1.6})})},
 jenga:function(b){var g=tower(b,9);g.style.transform="translateY(-15px) scale(1.3)";g.style.transformOrigin="180px 210px"},
 "exploding-kittens":function(b){set(ek(b,"cat","🐱","Kitten"),{x:215,y:115,r:14,s:1.45});set(ek(b,"bomb","💣","Exploding"),{x:155,y:110,r:-10,s:1.6})},
 codenames:function(b){var t=grid(b);[0,1,4,8,12].forEach(function(i){t[i].style.background=KC.R;t[i].style.color="#fff"});[3,5,9,11].forEach(function(i){t[i].style.background=KC.B;t[i].style.color="#fff"})},
 catan:function(b){board(b);pieces(b)},
 "connect-4":function(b){c4(b);[["r",0,5],["y",1,5],["r",1,4],["y",2,5],["r",2,4],["y",3,5],["r",2,3],["y",4,5],["r",3,3],["y",4,4],["r",3,2]].forEach(function(m){disc(b,m[0],m[1],m[2])})},
 ludo:function(b){ludo(b);[0,1,2,3].forEach(function(i){var p=yard(i,0);token(b,i,p[0],p[1])});var a=lc.apply(null,TRACK[3]);token(b,0,a[0],a[1])},
 taboo:function(b){var c=tabCard(b,180,112,1.1);c.querySelectorAll("li").forEach(function(l){l.style.opacity=1;l.className="x"})}
};

/* ---------- home tile covers: bold animated infographics, one per game ---------- */
var cells=function(n){var s="";for(var i=0;i<n;i++)s+="<i></i>";return s};
var COVERART={
 uno:'<i class="uc a">7</i><i class="uc b">2</i><i class="uc c">+2</i>',
 jenga:'<span class="tw"><b></b><b></b><b></b><b></b><b></b><b class="out"></b></span>',
 "exploding-kittens":'<span class="cat">🐱</span><span class="bomb">💣</span><span class="spark"></span>',
 codenames:'<span class="cg">'+cells(12)+'</span>',
 catan:'<span class="hex"><b>8</b></span><span class="cdie">🎲</span>',
 "connect-4":'<span class="c4b">'+cells(12)+'<em class="disc"></em></span>',
 ludo:'<span class="lud"><i class="q q0"></i><i class="q q1"></i><i class="q q2"></i><i class="q q3"></i><em class="tok"></em></span>',
 taboo:'<span class="tcard"><u></u><u></u><u></u></span><span class="buzz">🔔</span>'
};

/* ---------- public API ---------- */
function makeBoard(host){var bd=document.createElement("div");bd.className="bd";var sh=document.createElement("div");sh.className="sh";bd.appendChild(sh);host.appendChild(bd);fit(host,bd);return sh}
function fit(host,bd){var k=Math.min(host.clientWidth/W,host.clientHeight/H);bd.style.transform="translate(-50%,-50%) scale("+k+")"}
window.addEventListener("resize",function(){document.querySelectorAll(".bd").forEach(function(bd){fit(bd.parentNode,bd)})});

window.Scenes={
 has:function(id){return!!GAMES[id]},
 cover:function(host,g){var m=COVERART[g.id];if(!m)return false;var d=document.createElement("div");d.className="cov cov-"+g.id;d.setAttribute("aria-hidden","true");d.innerHTML=m;host.appendChild(d);return true},
 play:function(host,g,i){
  cur.alive=false;var old=host.querySelector(".bd");if(old){old.getAnimations({subtree:true}).forEach(function(a){a.cancel()});old.remove()}
  var s=g.steps[i],fn=(GAMES[g.id]&&GAMES[g.id][i])||GENERIC[s.scene]||GENERIC.win,sh=makeBoard(host),t={alive:true};cur=t;
  (async function(){while(t.alive){sh.innerHTML="";try{await fn(sh,s,g)}catch(e){console.error(e)}if(!t.alive||RM)break;await wait(700)}})();
 },
 stop:function(){cur.alive=false},
 stamp:function(host,text,color){var sh=host.querySelector(".sh");if(sh){stamp(sh,text,"180","110",color);confetti(sh)}}
};
})();
