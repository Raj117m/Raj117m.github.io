(()=>{
'use strict';
const P=Math.PI,F='#ffefd0',D='#24231e',R='#d63f32',Y='#f8bb38',B='#3376bc',G='#41915b',K='#291f28',C=[R,B,G,Y];
let x,front,gl,t,still,job,frame,active;
const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,p)=>a+(b-a)*p;
function at(a,d=.65){let p=clamp((t-a)/d);return p*p*(3-2*p)}
function local(X,H,a,draw){x.save();x.translate(X,H);x.rotate(a);draw();x.restore()}
function rect(X,H,w,h,c,r=4){x.beginPath();x.roundRect(X-w/2,H-h/2,w,h,r);x.fillStyle=c;x.fill()}
function dot(X,H,s,c){x.fillStyle=c;x.beginPath();x.arc(X,H,s,0,7);x.fill()}
function line(a,b,c,d,col,w=2){x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.lineWidth=w;x.lineCap='round';x.strokeStyle=col;x.stroke()}
function text(v,X,H,s=16,c=F){x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';x.font='bold '+s+'px system-ui';x.fillText(v,X,H)}
function shadow(X,H,w,h,lift=0){x.save();x.translate(X+2+lift*.24,H+3);x.scale(w*.78,h*.72);let s=x.createRadialGradient(0,0,0,0,0,1);s.addColorStop(0,'rgba(15,9,2,'+(.59/(1+lift*.04))+')');s.addColorStop(1,'#10090000');dot(0,0,1,s);x.restore()}
function top(f){let save=x;x=front;f();x=save}
function tag(v,X,H,c=F,fg=D,s=16){top(()=>{x.font='bold '+s+'px system-ui';const w=x.measureText(v).width+20;rect(X,H+2,w,s+12,'#0004',8);rect(X,H,w,s+12,c,8);text(v,X,H,s,fg)})}
function path(X,H,U,V,c=Y){let a=Math.atan2(V-H,U-X);line(X,H,U,V,c,3);for(let i of [-.6,.6])line(U,V,U-9*Math.cos(a+i),V-9*Math.sin(a+i),c,3)}
const cache=new Map();
function art(key,w,h,f){
 if(!cache.has(key)){
  const a=document.createElement('canvas');a.width=w*2;a.height=h*2;let old=x;x=a.getContext('2d');x.scale(2,2);f();x=old;cache.set(key,a)
 }return cache.get(key)
}
function cloth(){
 return art('felt',360,240,()=>{
  const l=x.createRadialGradient(115,45,8,150,85,260);l.addColorStop(0,'#38715a');l.addColorStop(1,'#10352e');rect(180,120,360,240,l,0);
  let n=2;const rand=()=>((n=n*16807%2147483647)/2147483647);
  for(let i=0;i<30000;i++)rect(rand()*360,rand()*240,1,.65,i%2?'#fff1':'#0001',0);
  for(let i of [4,356]){rect(i,120,9,240,'#88532f',0);for(let j=-3;j<5;j++)line(i+j,0,i+j,240,j%2?'#ffc98044':'#40281955',.6);line(i+(i===4?6:-6),0,i+(i===4?6:-6),240,'#e0be7755',1)}
 })
}
function face(v,c){
 return art('f'+v+c,80,114,()=>{
  rect(40,57,80,114,F,8);rect(40,57,73,107,c,6);
  if(v==='?'){for(let i=0;i<6;i++)for(let j=0;j<9;j++)text('◇',13+i*11,13+j*11,11,'#ffc58299');return}
  rect(40,57,60,54,F,20);text(v,40,57,Math.min(39,92/String(v).length),c);
  text(v,16,17,13);local(64,97,P,()=>text(v,0,0,13))
 })
}
function card(X,H,v,c=R,w=48,a=0,p=0,flip=false){
 let lift=Math.sin(P*p),turn=flip?(1-p)*P:0,skin=face(turn>P/2?'?':v,turn>P/2?K:c);
 shadow(X,H,w,w*1.4,lift*22);H-=lift*19;
 if(gl)return gl.card(X,H,w,skin,a,turn,lift*.5);
 local(X,H,a,()=>{x.scale(Math.max(.035,Math.abs(Math.cos(turn))),1);const h=w*1.42;for(let j=0;j<12;j++)x.drawImage(skin,0,19*j,160,19,-w/2+Math.sin(j*P/12)*lift*3,(j/12-.5)*h,w,h/12+.45)})
}
function deck(X,H,w=44){for(let j=3;j>0;j--)rect(X,H+j*2,w,w*1.42,j%2?'#cdbda3':'#fff8dd',5);card(X,H,'?',K,w)}
function pawn(X,H,c,s=28,lift=0){shadow(X,H,s,11,lift);H-=lift;if(gl)return gl.man(X,H,c,s);
 dot(X,H-s*.23,s*.43,c);rect(X,H-s*.38,s*.46,s*.5,c);dot(X,H-s*.76,s*.33,c);dot(X-s*.09,H-s*.85,s*.1,'#fffa')}
function roll(v,X,H,a=0,s=42){
 let p=clamp((t-a)/1.25);if(t<a)return;
 const sides=[[0],[1,6],[2,5],[3,4]].slice(1).filter(pair=>!pair.includes(v)).flat().concat(v,7-v);
 const faces=sides.map(n=>art('d'+n,60,60,()=>{
  rect(30,30,60,60,'#fff5de',0);
  for(const j of [[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n])dot(13+j%3*17,13+Math.floor(j/3)*17,5,n===1?R:D)
 }));
 let fall=p<.54?1-(p/.54)**2:p<.82?.28*Math.sin(P*(p-.54)/.28):.075*Math.sin(P*(p-.82)/.18);
 X-=17*(1-p)**2;shadow(X,H+s*.46,s*.85,s*.24,42*fall);H-=fall*40;
 if(gl)return gl.die(X,H,s,faces,p);
 local(X,H,6.28*(1-p)**2-.09,()=>{rect(0,3,s,s,'#baa989',6);x.beginPath();x.roundRect(-s/2,-s/2,s,s,6);x.clip();x.drawImage(faces[p>.62?4:Math.floor(p*9)%6],-s/2,-s/2,s,s)})
}
function turn(X,H){dot(X,H,6,Y);dot(X,H,3,D)}
function team(a=0,b=1){for(let k=0;k<2;k++)for(let j=0;j<3;j++){const X=k?278:82,H=85+j*51;pawn(X+(k?1:-1)*70*(1-at(k*.55+j*.09)),H,C[k?b:a],35)}}
function hand(X,H,n,w=33){for(let j=0;j<n;j++)card(X+(j-(n-1)/2)*w*.56,H,'?',K,w)}
function uno(i){
 if(i===0){
  deck(120,124,38);
  for(let j=0;j<14;j++){let p=at(.2+j*.21,.36);if(!p)break;
   card(mix(120,180+(Math.floor(j/2)-3)*32,p),mix(124,j%2?57:194,p),j%2?'?':[7,2,5,4,9,1,6][j/2],j%2?K:C[j/2%4],37,(j-6)*.02,p,!(j%2))}
  if(t>3.5)card(mix(120,202,at(3.5)),124,5,R,42,0,at(3.5),true)
 }else if(i===1){
  const k=Math.min(2,Math.floor(t/2)),p=at(k*2+.45);
  deck(84,95);card(196,96,5,R,58);
  if(k<2){card(mix(182,228,p),mix(191,96,p),k?5:8,k?B:R,50,.08,p);if(p===1)tag('✓',292,97,F,G,22)}
  else{card(182,190,2,G);card(mix(84,239,p),mix(95,190,p),'?',K,44,0,p)}
 }else if(i===2){
  let n=Math.min(3,Math.floor(t/1.8)),p=at(n*1.8+.12);
  card(96,126,['⊘','⇄','+2','W'][n],n===3?D:C[n],70,0,p,true);
  if(n<2){for(let j=0;j<3;j++)pawn(180+j*60,145,C[j],33);
   if(p===1){
     if(n){path(180,70,299,70,'#fffb');path(299,91,180,91)}
     else{path(178,88,300,88);tag('×',240,128,R,F,20)}
     turn(mix(n?300:180,n?180:300,at(n*1.8+.84,.68)),164)
    }}
  if(n===2){for(let j=0;j<2;j++){let q=at(4.3+j*.44,.42);card(223+j*34,70+88*q,'?',K,44,0,q)}}
  if(n===3){C.forEach((c,j)=>dot(181+j*40,129,j===1&&p===1?21:14,c));if(p===1)tag('✓',221,129,B,F)}
 }else if(i===3){
  card(158,143,3,B,60);if(t<2.7)tag('UNO!',192,61,Y,D,24);
  else{tag('×',180,60,R,F,21);for(let k=0;k<2;k++){let p=at(3.3+k*.65);if(p)card(289-p*(73-41*k),66+77*p,'?',K,49,0,p)}}
 }else{let p=at(.65);card(165,89,4,G);card(180,190-100*p,7,G,53,.09,p);if(p===1)tag('0   ✓',180,191,Y)}
}
function tower(i){
 // Project the same timber courses onto the screen in both renderers.
 const yaw=-.56, tilt=.25, cs=Math.cos(yaw),sn=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const pile=[],pull=i===1?at(.65,1.55):i===2?1:0,raise=i===2?at(.42,1.1):0,slide=i===2?at(1.48,.88):0;
 shadow(154,212,122,33);
 for(let j=0;j<18;j++)for(let k=0;k<3;k++){
  let n=j*3+k,q=i?1:at(.08+j*.236+k*.062,.3);
  if(q===0)continue;
  let held=j===8&&k===1,side=j%2===1;
  let u=side?0:(k-1)*23,v=side?(k-1)*23:0,up=j*8.8+(1-q)*29;
  if(held){v+=pull*80*(1-slide);up+=raise*97-slide*9;u+=slide*23}
  let depth=-sn*u+cs*v;
  let X=150+cs*u+sn*v,H=207-up*ct+depth*st;
  let rot=0;
  if(i===3){
   const drop=at(1.3+(17-j)*.03+k*.045,1.32),sway=.08*Math.sin(t*7)*at(.1,.9);
   X+=(1-drop)*(sway+at(.94,.74)*.38)*j*8+drop*(Math.sin(8*n)*93+37);
   H=mix(H,222-((n*17)%43),drop**1.7)-Math.sin(P*drop)*9;
   rot=mix(-sway-.36*at(.94,.74),Math.sin(n*8)*1.5,drop)
  }
  pile.push({X,H,rot,depth:depth*ct+up*st,side,n})
 }
 function poly(p,c){x.beginPath();for(let a of p)x.lineTo(...a);x.closePath();x.fillStyle=c;x.fill();x.strokeStyle='#663510';x.lineWidth=.5;x.stroke()}
 pile.sort((a,b)=>gl||i===3?a.depth-b.depth:Math.floor(a.n/3)-Math.floor(b.n/3)||a.depth-b.depth).forEach(({X,H,rot,depth,side,n})=>{
  const w=side?68:22,d=side?22:68,c=['#e3ae71','#facd86','#db9c57','#efb974'][n%4];
  if(gl)return gl.block(X,H,w,d,c,rot,depth);
  local(X,H,-rot,()=>{
   let a=w*cs/2,b=w*-sn*st/2,l=-sn*d/2,r=d*cs*st/2;
   const pt=(m,k,z)=>[a*m-l*k,b*m+r*k+z*4];
   poly([pt(-1,1,-1),pt(1,1,-1),pt(1,1,1),pt(-1,1,1)],c);
   poly([pt(1,1,-1),pt(1,-1,-1),pt(1,-1,1),pt(1,1,1)],'#b47a45');
   poly([pt(-1,-1,-1),pt(1,-1,-1),pt(1,1,-1),pt(-1,1,-1)],'#ffdc9c')
  })
 });
 if(i===1||i===2&&t<2.22)top(()=>{let X=150+sn*80*pull*(1-slide)+cs*23*slide,H=139+17*pull*(1-slide)-94*raise+8*slide;
  local(X-20,H+13,-.57,()=>{
   rect(-25,2,42,22,'#bf784b',10);rect(-14,-7,37,8,'#f1bb87');rect(-7,5,24,9,'#e7aa70');rect(-30,3,23,22,'#edb57e',10);rect(-44,2,14,25,'#273844')
  })});
 if(i===3&&t>3.35)tag('×',151,113,R,F,26)
}
function cats(i){
 if(i===0){for(let k=0;k<2;k++){hand(159,k?193:63,7,32);card(256,k?193:63,'✓',G,35,0,at(.3+k*.55),true)}
 deck(160,127,32);for(let j=0;j<2;j++){let p=at(1.8+j*.86);if(p<1)card(243-p*83,127,'!',R,37,0,1-p,true)}}
 if(i===1){deck(232,86);let p=t>3.3?0:at(.4),q=t>3.3?at(3.7):at(1.8);card(116,182-p*94,'◆',B,47,.1,p);card(170,182,'●',G);card(232,86+96*q,'▲',Y,46,0,q,true)}
 if(i===2||i===3){
  let p=at(.4),q=at(i===2?3.6:.45),r=i===3?at(2.3,1.2):0;
  deck(85,130);card(183-98*r,124,'!',R,60,0,i===2?p:1-r,true);
  if(i===2&&p===1&&t<3.25)tag('×',254,124,R,F,24);
  if(i===3||t>3.25){card(288-73*q+57*r,161-29*q,'✓',G,56,.14,q);if(q===1)tag('✓',213,60,Y)}
 }if(i===4)for(let k=0;k<4;k++){let X=72+72*k;pawn(X,155,C[k],48);if(k<3&&t>k+.7)tag('×',X,128,D,F,24);if(k===3&&t>3.1)tag('✓',X,74,Y)}
}

function names(i){
 if(i===0){team();if(t>1.3)for(let j of [82,278]){rect(j,54,40,6,K);rect(j,46,25,15,K)}return}
 const words='WAVE SHIP SALT KING MOON BANK TAJ ROCKET ICE SPY CHAI BAT FORK LION TRAIN CLOUD PIANO RING MASK BOLT ROSE FILM TOWER EGG DRUM'.split(' ');
 const key='RRNBRBANRBNBRNBRRBNBNRBNR',ink={R,B,N:'#c9b487',A:'#161717'};
 for(let j=0;j<25;j++){
  const X=64+j%5*58,H=85+Math.floor(j/5)*31;
  let hit=i===3&&j<3?at(.6+j*1.4,.4):i===4?(t<2.8?+(key[j]==='R'&&t>.1+j*.07):j===6?at(3.3):0):0;
  let active=i===2&&j<2&&t>1+j*.68;
  let w=Math.max(2,55*Math.abs(Math.cos(hit*P)));
  rect(X,H+2,w,27,'#473425');rect(X,H,w,27,hit>.5?ink[key[j]]:active?Y:F);
  if(w>45)text(hit>.5?(key[j]==='A'?'×':key[j]==='N'?'—':'✓'):words[j],X,H,hit>.5?16:10,hit>.5?F:D);
 }
 if(i===1){let p=at(.6)*(1-at(3.2));rect(180,136,116*p,116*p,D,7);if(p===1){for(let n=0;n<25;n++)rect(138+n%5*21,94+Math.floor(n/5)*21,19,19,ink[key[n]],3);tag('♟   ◉   ♟',180,51,Y)}}
 if(i===2)tag('OCEAN   2',180,48,Y);
 if(i===3){dot(155,48,10,t>3.8?B:R);if(t>3.8)path(172,48,198,48)}
 if(i===4&&t>1.9)tag(t<2.8?'✓':t>3.7?'×':'…',180,48,t<2.8?Y:R)
}
const hx=[[180,130,'#bf935b',0],[110,130,G,5],[250,130,'#e0ac43',8],[145,69,'#b35638',8],[215,69,'#818584',10],[145,191,'#91ad68',3],[215,191,G,11]];
function hexes(i){
 if(i===3&&t>4.9){
   deck(92,134,43);path(147,134,193,134);
   if(t<6.12){house(230,134,1.7);house(254,126,2.1)}
   else card(245,134,'◆',B,57,0,at(6.12,.46),true);
   return
 }
 if(i===2||i===3){
  const bank=i===2&&t>2.6;
  if(i===2&&!bank){
   pawn(55,162,R,36);pawn(305,162,B,36);
   for(let j=0;j<2;j++){let p=at(.4+j*.55,1);card(mix(j?246:114,j?114:246,p),j?169:90,j?'▲':'♠',j?'#666c75':G,44,0,p)}
  }else{
   const row=(y,items,a,type)=>{
    for(let j=0;j<items.length;j++){
     let p=at(a+j*.25,.46);if(p<1)card(mix(55+j*38,211,p),y,items[j],({ '♠':G,'▤':'#b35638','●':'#76964b','≋':'#bd8626'})[items[j]],35,0,p)
    }
    if(bank)rect(222,y,41,58,'#664738');
    path(211,y,245,y);
    if(t>a+items.length*.25+.22){
     if(type===0)card(281,y,'≋','#bd8626',42);
     if(type===1)line(260,y,304,y,R,12);
     if(type===2)house(280,y,1.5)
    }
   };
   if(bank)row(130,'●●●●',3.3,0);else{row(82,'♠▤',.6,1);row(179,'♠▤●≋',2.5,2)}
  }return
 }
 function house(X,H,s=1){local(X,H,0,()=>{x.scale(s,s);rect(0,3,19,15,R,2);line(-10,-4,0,-12,R,5);line(0,-12,10,-4,R,5);rect(0,7,5,7,F,0)})}
 if(i===4&&t<3.65){
  roll(3,127,80,0,35);roll(4,216,80,.15,35);
  if(t>1.5){for(let j=0;j<8;j++){let p=j<4?0:at(2+j*.07);card(53+j*36,151+46*p,'?',K,31,0,p)}tag('8   →   4',177,49,Y)}
  return
 }
 hx.forEach(([u,v,c,n],j)=>{
  x.beginPath();for(let k=0;k<6;k++)x.lineTo(u+39*Math.sin(k*P/3),v+39*Math.cos(k*P/3));x.closePath();x.fillStyle=i===4&&j===4&&t>4.6?D:c;x.fill();
  if(n){dot(u,v,14,i===1&&t>1.6&&n===8?Y:F);text(n,u,v,16,D)}
 });
 for(let j=0;j<2;j++){
  let X=180+j*35,H=90+60*j,p=i?1:at(.4+1.45*j),q=i?1:at(1.05+1.45*j);
  if(q)line(X,H-38*q,X,H,R,7);if(p)house(X,H-42*(1-p))
 }
 if(i===1){roll(3,47,79,0,32);roll(5,47,132,.16,32);
  if(t>1.5)tag('8',47,182,Y);
  for(let k=0;k<2;k++){let q=at(2+k*1.4,1.1);if(q)card(mix(k?250:145,310,q),mix(k?130:69,89+75*k,q),k?'≋':'▤',k?'#bd8626':'#b35638',34,0,q)}
 }
 if(i===4){pawn(215,83,'#675649',31,(1-at(3.8))*42);let p=at(5,1);card(305,66+p*125,'?',K,36,0,p)}
 if(i===5){let n=Math.min(10,7+Math.floor(t));tag(n===10?'10  ✓':n,180,135,Y,D,24);for(let k=0;k<10;k++)dot(317,48+k*17,6,k<n?Y:'#102820')}
}
function four(i){
 const win=Math.min(2,Math.floor(t/2.1)),a=win*2.1;
 rect(180,141,226,187,'#122f55',11);rect(180,137,226,187,'#27598a',11);
 let list=i===0?[0,1]:i===1?[3,3,4,3]:[];
 let h=[0,0,0,0,0,0,0];
 const X=k=>87+31*k,H=k=>212-30*k;
 for(let j=0;j<42;j++)dot(X(j%7),H(Math.floor(j/7)),12.9,'#102c2a');
 function disc(k,r,c,p=1){
  const y=H(r),v= p<.72?mix(32,y,(p/.72)**2):y-Math.sin((p-.72)/.28*P)*5;
  shadow(X(k),v,23,22);
  if(gl)gl.disc(X(k),v,c,24);else {dot(X(k),v,12,c);dot(X(k)-3,v-4,4,'#fffa')}
 }
 if(i<2){
  if(!i){pawn(39,130,R,36);pawn(320,130,Y,36)}
  list.forEach((k,j)=>{if(t>.25+j*1.08)disc(k,h[k]++,j%2?Y:R,clamp((t-.25-j*1.08)/.78))});return
 }
 for(let j=0;j<4;j++){let k=win===1?3:j+1,r=win===0?0:j;
  if(win===2)for(let b=0;b<r;b++)disc(k,b,Y);
  disc(k,r,R,j===3?clamp((t-a)/.63):1)
 }
 if(t-a>.72)top(()=>line(X(win===1?3:1),H(0),X(win===1?3:4),H(win===0?0:3),F,4))
}
function ludo(i){
 const X=n=>82+14*n,H=n=>34+14*n;
 rect(180,132,212,212,F);
 const track=[];
 for(let j=1;j<=5;j++)track.push([j,6]);
 for(let j=5;j>=0;j--)track.push([6,j]);
 track.push([7,0],[8,0]);
 for(let k=0;k<4;k++){
  const c=[R,G,Y,B][k],u=k===1||k===2?9:0,v=k>=2?9:0;
  rect(X(u+2.5),H(v+2.5),82,82,c);rect(X(u+2.5),H(v+2.5),61,61,F);
  for(let j=0;j<4;j++)dot(X(u+1.5+j%2*2),H(v+1.5+2*(j>>1)),8,c+'66');
  local(180,132,k*P/2,()=>{for(let j=0;j<6;j++)for(let b=-1;b<=1;b++)rect(-98+j*14,b*14,13,13,(b===0&&j||b===-1&&j===1)?c:'#e4dac4',1);text('★',-70,14,12,D)})
 }
 dot(180,132,22,D);
 const put=(a,b,c=R,l=0)=>pawn(X(a),H(b)+4,c,14,l);
 if(i===0){roll(6,39,136,.15,35);for(let j=1;j<4;j++)put(1.5+j%2*2,1.5+(j>>1)*2);
  let p=at(1.7,.86);put(1.5-p*.5,1.5+p*4.5,R,32*Math.sin(P*p))}
 if(i===1||i===2){
  let n=i===1?4:2,start=i===1?0:8;roll(n,39,136,0,32);
  let s=clamp((t-1.5)/(.46*n))*n,j=Math.floor(s),p=s-j,[u,v]=track[start+j],[b,d]=track[start+j+1];
  for(let k=1;k<=s;k++)dot(X(track[start+k][0]),H(track[start+k][1]),3,R);
  if(i===2&&t>=3.7){put(6,2,B);put(6,3,R,10*Math.sin(P*at(3.8)));top(()=>tag('★  ✓',318,94,Y,D,12));return}
  if(i===2){let q=at(2.51,.82);put(mix(6,3.5,q),mix(0,10.5,q),B,17*Math.sin(q*P));
   }
  put(mix(u,b,p),mix(v,d,p),R,10*Math.sin(P*p))
 }
 if(i===3){for(let j=0;j<4;j++){let p=at(.3+j*.73);put(mix(4-j,6.4+(j%2)*1.2,p),7+p*((j>>1)*1.2-.6),R,20*Math.sin(P*p))}
 if(t>3.3)tag('4 ✓',180,86,Y)}
}
function taboo(i){
 if(!i){team(2,3);let p=at(1.8);tag('…',84+193*p,48,F);dot(231-102*p,134,21,D);dot(231-102*p,130,16,R);return}
 if(i===3){let p=at(.3,5);dot(101,131,54,F);dot(101,131,46,D);line(101,131,101+37*Math.sin(6.28*p),131-37*Math.cos(6.28*p),Y,4);
 if(t>3){dot(249,86,23,D);dot(249,76+7*at(3,.22),21,R);text('×',249,80,23)}else tag('CHAI',249,83,F);
 tag(t<1?'0':t<3?'✓  +1':'×  −1',249,158,t<3?Y:R,t<3?D:F,24);return}
 const u=i===1?180:97;
 rect(u,133,138,181,F,9);rect(u,67,128,38,'#642f65',6);text('CHAI',u,67,22);
 ['TEA','MILK','CUP','HOT','MASALA'].forEach((w,j)=>{if(i===1&&t<.45+j*.36)return;
 const hit=i===2&&j===1&&t>2.9;if(hit)rect(u,126,118,24,R);text('×  '+w,u,101+j*25,15,hit?F:R)});
 if(i===2){tag(t<1.5?'Indian drink':t<3?'Ginger…':'MILK',254,82,F);if(t>3){dot(252,159,29,D);dot(252,148+8*at(3,.24),24,R);text('×',252,153,25)}else{tag('✓',248,143,Y);tag('×   ☝     ×   ♪♫',247,198,F,R,14)}}
}
const films={uno,'exploding-kittens':cats,jenga:tower,codenames:names,catan:hexes,'connect-4':four,ludo,taboo};
const durations={uno:[5.5,6,7.2,6,4],jenga:[6,4,4,4.5],'exploding-kittens':[5,5.4,5.5,5,4.5],codenames:[4,5,4,5,5],catan:[5,6,6,7.6,7.5,5],'connect-4':[4,5.4,6.3],ludo:[4,5,5.5,4.5],taboo:[4,4,5,6]};

const rm=matchMedia('(prefers-reduced-motion: reduce)');
function paint(host){
 const el=document.createElement('canvas');el.className='desk';el.width=720;el.height=480;el.setAttribute('aria-hidden','true');host.append(el);const ctx=el.getContext('2d');ctx.scale(2,2);return ctx
}
function draw(g,i,seconds,base,overlay,engine){
 x=base;front=overlay;t=seconds;gl=engine;
 if(overlay!==base)overlay.clearRect(0,0,360,240);
 x.drawImage(cloth(),0,0,360,240);
 if(gl)gl.begin(base.canvas.parentNode);
 let f=films[g.id];
 if(f&&i<durations[g.id].length)f(i);
 else{
  const s=g.steps[i],p=at(.4);switch(s.scene){
   case 'deal':hand(180,128,4);break;
   case 'roll':roll(4,180,128);break;
   case 'shout':tag(s.say||'!',180,133,Y);break;
   case 'team':team();break;
   case 'draw':card(180,130,s.e||'?',B,62,0,p,true);break;
   case 'stack':tower(0);break;
   case 'move':pawn(100+p*160,154,R,42,32*Math.sin(P*p));break;
   case 'drop':four(1);break;
   case 'guess':tag(s.words?.[0]||'?',180,130);break;
   default:tag('✓',180,130,Y)
  }
 }
 if(gl)gl.finish()
}
function stop(){
 cancelAnimationFrame(frame);if(!job)return;
 job.base.canvas.remove();job.overlay.canvas.remove();job.engine?.remove();job=null
}
// Sound follows the instant of contact, in seconds from the start of a lesson.
const hits={
 uno:[[.54,.75,.96,1.17,1.38,1.59,1.8,2.01,2.22,2.43,2.64,2.85,3.06,3.27,4.15],[1.1,3.1,5.1],[.77,2.57,4.37,6.17],[3.95,4.6],[1.3]],
 jenga:[Array.from({length:18},(_,j)=>.46+.236*j),[2.2],[2.36],[2.2,2.48,2.65,2.87,3.1]],
 'connect-4':[[.81,1.89],[.81,1.89,2.97,4.05],[.45,2.55,4.65]],
 catan:[[1.05,1.7,2.5,3.15],[.675,.835,3.1,4.5],[1.4,1.95,4.72],[1.52,3.72,5.18,6.58],[.675,.825,4.45,6],[1,2,3]],
 ludo:[[.825,2.56],[.675,1.96,2.42,2.88,3.34],[.675,1.96,2.42,3.33],[.95,1.68,2.41,3.14]],
 'exploding-kittens':[[.95,1.5,2.45,3.31],[1.05,2.45,4.35],[1.05,4.25],[1.1,3.5],[.7,1.7,2.7]],
 taboo:[[2.45],[.45,.81,1.17,1.53,1.89],[3.24],[1,3.22]],
 codenames:[[1.3],[1.2],[1,1.68],[1,2.4,3.8],[1.9,3.7]]
};
function tick(now){
 const j=job;if(!j||!j.host.isConnected||j.paused)return;
 const prev=j.time;
 if(j.last&&!document.hidden)j.time+=Math.min(100,now-j.last)/1000;
 j.last=now;
 let show=rm.matches?Math.floor(j.time/.85)*.85+.75:j.time;
 show=Math.min(show,j.length-.01);
 if(show!==j.drawn){
  draw(j.g,j.i,show,j.base,j.overlay,j.engine);j.drawn=show
 }
 if(!rm.matches&&hits[j.g.id]?.[j.i]?.some(a=>prev<a&&j.time>=a))j.engine?.tap(j.g.id==='jenga'||j.g.id==='connect-4');
 const bar=j.host.querySelectorAll('.segs b')[j.i];if(bar)bar.style.width=Math.min(100,j.time*100/j.length)+'%';
 if(j.time>=j.length){
   if(j.i===j.g.steps.length-1&&!rm.matches){j.time=0;j.last=0;frame=requestAnimationFrame(tick);return}
   j.ended=true;j.done?.();return
 }
 frame=requestAnimationFrame(tick)
}
function start(host,g,i,done,engine){
 stop();const base=paint(host),overlay=paint(host);overlay.canvas.style.zIndex=2;
 job={host,g,i,done,base,overlay,engine,time:0,last:0,length:durations[g.id]?.[i]||5};
 tick(performance.now())
}
window.Scenes={has:id=>!!films[id],start,play:(host,g,i,done)=>start(host,g,i,done,null),stop,
 flat(){if(job){job.engine?.remove();job.engine=null;job.drawn=-1}},
 pause(b){if(!job||job.ended)return;job.paused=b;cancelAnimationFrame(frame);job.last=0;if(!b)frame=requestAnimationFrame(tick)},
 stamp(host,label){if(job?.host===host){front=job.overlay;tag(label,180,124,Y)}},
 cover(host,g){
 if(!films[g.id])return false;
 const c=paint(host);x=front=c;gl=null;t=6;
 x.drawImage(cloth(),0,0,360,240);
 switch(g.id){
 case 'uno':case 'exploding-kittens':
  for(let j=0;j<3;j++)card(180+(j-1)*63,121+Math.abs(j-1)*12,(g.id==='uno'?[7,2,5]:['!','✓','◆'])[j],(g.id==='uno'?C:[R,G,K])[j],101,(j-1)*.29);break;
 case 'jenga':tower(0);break;
 case 'connect-4':four(2);break;
 case 'codenames':for(let j=0;j<6;j++){let a=87+(j%3)*93,b=83+(Math.floor(j/3))*76;rect(a,b,86,66,[R,F,B,F,B,F][j]);text(['','SHIP','','WAVE','','TAJ'][j],a,b,21,D)}break;
 case 'catan':hexes(0);break;
 case 'ludo':ludo(0);break;
 case 'taboo':taboo(1);break
 }return true
}};
window.Dice3D={make(host,size,v){
 const c=document.createElement('canvas');c.width=c.height=2*size;c.style.cssText='display:block;width:100%;height:100%';host.append(c);
 function render(value,sec){gl=null;x=c.getContext('2d');x.setTransform(size/50,0,0,size/50,0,0);x.clearRect(0,0,100,100);t=sec;roll(value,50,50,0,72)}
 render(v,2);
 return {roll(n=1+Math.floor(Math.random()*6)){return new Promise(resolve=>{let start=performance.now();function step(now){let time=rm.matches?2:(now-start)/650;render(n,time);if(time>=1.25||!host.isConnected)resolve();else requestAnimationFrame(step)}step(start)})}}
}};
})();
