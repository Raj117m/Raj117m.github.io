const P=[
['Noir Dark Chocolate','Sweets',495,'80 g','A 72% cocoa bar with a bittersweet finish. Pair with coffee.'],
['Darjeeling Tea','Drinks',795,'100 g','Loose leaf black tea with a delicate floral aroma in a reusable tin.'],
['Wild Honey','Pantry',645,'250 g','Amber forest honey for toast, tea or a breakfast hamper.'],
['Roasted Cashews','Snacks',575,'150 g','Whole cashews roasted with a light sprinkle of salt.'],
['Butter Cookies','Sweets',850,'200 g','Classic buttery biscuits in a floral keepsake tin.'],
['Arabica Coffee','Drinks',995,'250 g','Whole roasted beans for a fragrant morning brew.'],
['Dried Blooms','Keepsakes',450,'Mini bouquet','Pink and ivory dried flowers wrapped in kraft paper.'],
['Monogram Mug','Keepsakes',725,'300 ml','Floral ceramic mug with your choice of gold initial. Specify it at checkout.'],
['Pistachio Spread','Pantry',1150,'200 g','A creamy pistachio spread for pastries, toast and desserts.']]
let mode=0,cat='All',sortBy=0,qty=1,cap=0,budget=2000,limit=2,approved=[0,1,4,5,8],personal=[],employee=[],locked=false
const money=n=>'₹'+n.toLocaleString('en-IN'),bag=()=>[personal,approved,employee][mode],sum=()=>bag().reduce((a,i)=>a+P[i][2],0),max=()=>mode?budget:cap,ids=()=>mode===2?approved:P.map((_,i)=>i),unique=a=>[...new Set(a)]
function home(){
 if(locked)return go(2)
 box.close();panel.classList.remove('open');document.body.classList.add('home');welcome.hidden=false;window.scrollTo(0,0)
}
function launch(m){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go(m)
 welcome.animate([{opacity:1},{opacity:0,transform:'scale(.96) translateY(-18px)'}],220).onfinish=()=>go(m)
}
function go(m){
 document.body.classList.remove('home');welcome.hidden=true
 let page=document.querySelector('main');page.classList.remove('enter');void page.offsetWidth;page.classList.add('enter')

 mode=m;cat='All';box.close();panel.classList.remove('open');window.scrollTo(0,0)
 nav.innerHTML=locked?'Employee gifting':['Build a hamper','Corporate gifting'].map((s,i)=>`<button class="${(!!mode===!!i)?'active':''}" onclick="go(${i})">${s}</button>`).join('')
 intro.innerHTML=['Build your <em>hamper.</em>','Curate a <em>shortlist.</em>','Choose your <em>gifts.</em>'].map((s,i)=>`<h1>${s}</h1><p>${['Pick your favourites and watch your crate fill up.','Select the products your team can choose from.', 'Choose up to '+limit+' gifts within '+money(budget)+'.'][i]}</p>`)[m]+(m===2&&!locked?'<button onclick="go(1)">← Edit shortlist</button>':'')
 list();side()
}
function why(i){if(mode===1||mode===2&&employee.includes(i))return ''
 if(mode===2&&employee.length>=limit)return 'Item limit reached'
 return max()&&sum()+P[i][2]>max()?'Over budget':''}
const groups=new Map()
function category(){
 pop('Add a category','<form onsubmit="event.preventDefault();saveGroup(this)"><label>Category name<input name="labelName" required maxlength=22 pattern="[A-Za-z0-9 ]+"></label><p>Group products for this session.</p>'+ids().map(i=>'<label><input style="display:inline;width:auto" type=checkbox name=items value='+i+'> '+P[i][0]+'</label>').join('')+'<p id=err></p><button class="full green">Save category</button></form>')
}
function saveGroup(f){
 let label=f.labelName.value.trim(),items=new FormData(f).getAll('items').map(Number)
 if(!label||!items.length||['All',...groups.keys(),...P.map(p=>p[1])].includes(label)){err.textContent='Choose a new name and at least one product.';return}
 groups.set(label,items);cat=label;box.close();list();tags.scrollLeft=tags.scrollWidth
}
function list(){
 tags.innerHTML=['All',...unique(ids().map(i=>P[i][1])),...(mode===2?[]:groups.keys())].map(c=>`<button class="${c===cat?'on':''}" onclick="cat='${c}';list()">${c}</button>`).join('')
 if(mode!==2)tags.innerHTML+='<button onclick="category()">+ Category</button>'
 let a=ids().filter(i=>cat==='All'||P[i][1]===cat||groups.get(cat)?.includes(i)).sort((i,j)=>sortBy*(P[i][2]-P[j][2]))
 result.textContent=a.length+' product'+(a.length===1?'':'s')
 grid.innerHTML=a.map((i,k)=>{let [n,c,p,w]=P[i],picked=mode&&bag().includes(i)
 return `<article tabindex=0 onkeydown="if(event.target===this&&event.key==='Enter')detail(${i})" onclick="detail(${i})" class="card ${picked?'chosen':''}" style="animation-delay:${k*.035}s"><div class=pic><img id=p${i} src="${i}.webp" alt="${n}"></div><div class=info><h3>${n}</h3><small>${c} · ${w}</small><div class=row><b>${money(p)}</b><button aria-label="${picked?'Remove':'Add'} ${n}" class="plus green" onclick="event.stopPropagation();pick(${i})">${picked?'✓':'+'}</button></div>${why(i)?'<small>'+why(i)+'</small>':''}</div></article>`}).join('')
}
function crate(){let a=unique(bag());return `<div class=crate><div class="wood back"></div><div class="wood floor"></div><div class="wood side"></div><div class="wood side left"></div>${a.map((i,k)=>`<img class=goods src="${i}.webp" style="left:${66+(k%4-(Math.min(4,a.length-4*Math.floor(k/4))-1)/2)*46}px;transform:translateZ(${-32+Math.floor(k/4)*38}px) translateY(${Math.floor(k/4)*22-15}px) rotate(${(k%4-1.5)*6}deg)">`).join('')}<div class="wood front"><b>Hamper World</b></div></div>`}
function rows(edit){return unique(bag()).map(i=>`<div class="row line"><span>${P[i][0]} ${!mode?'× '+personal.filter(x=>x===i).length:''}</span>${mode===1?'':money(P[i][2]*bag().filter(x=>x===i).length)}${edit?`<button aria-label="Remove ${P[i][0]}" class=mini onclick="removeOne(${i})">−</button>`:''}</div>`).join('')}
function side(){
 let n=bag().length
 panel.innerHTML=`<div class=row><h2>${mode===1?'Shortlist':'Your crate'}</h2><span class=count>${n} item${n===1?'':'s'}</span><button style="display:none" class="dismiss mini" onclick="panel.classList.remove('open')">×</button></div><div class=stage>${crate()}</div>${n?rows(true):'<div class=center><b>Ready to fill</b><p>Tap + to add your first product.</p></div>'}`+
 (mode===1?`<div class="row line">Budget per employee ₹ <input aria-label=Budget type=number value=${budget} min=1 onchange="budget=positive(this);resetTeam()"></div><div class="row line">Gift limit <select onchange="limit=+this.value;resetTeam()"><option>1</option><option ${limit===2?'selected':''}>2</option></select></div><button class="green full" onclick="go(2)" ${approved.some(i=>P[i][2]<=budget)?'':'disabled'}>Preview employee view →</button><button class=full onclick="share()" ${approved.some(i=>P[i][2]<=budget)?'':'disabled'}>Employee link ↗</button>${approved.some(i=>P[i][2]<=budget)?'':'Select at least one affordable item.'}`:
 (!mode?`<div class="row line">Hampers <input aria-label=Hampers type=number min=1 value=${qty} onchange="qty=positive(this);side()"></div><div class="row line">Budget each ₹ <input aria-label="Budget each" type=number placeholder="Any" min=0 value="${cap||''}" onchange="cap=Math.max(0,Math.floor(+this.value));side();list()"></div>`:'')+
 (max()?`<div class="row line">Remaining <b>${money(max()-sum())}</b></div>`:'')+`<div class="row line">Per hamper <b>${money(sum())}</b></div><button class="green full" onclick="review()" ${!n||max()&&sum()>max()?'disabled':''}>Review crate →</button>`)
 dock.innerHTML=crate()+'<b>'+ (mode===1?n+' shortlisted':money(sum())+(max()?' / '+money(max()):''))+'</b> '+(mode===1?'Settings':'View crate')+' ↑'
}
function positive(el){return Math.min(10000000,Math.max(1,Math.floor(+el.value)))}
function resetTeam(){employee=[];side();list()}
function removeOne(i){bag().splice(bag().indexOf(i),1);if(mode===1)employee=[];side();list()}
function pick(i){
 if(mode&&bag().includes(i))return removeOne(i)
 if(why(i))return pop(why(i),'<p>Remove an item first or choose a different product.</p>')
 let src=document.querySelector('#p'+i),r=src.getBoundingClientRect(),fly=src.cloneNode();fly.removeAttribute('id')
 bag().push(i);if(mode===1)employee=[]
 side();if(mode||cap)list()
 let dest=document.querySelector(innerWidth<=820?'.dock .crate':'.panel .crate'),d=dest.getBoundingClientRect()
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 Object.assign(fly.style,{position:'fixed',left:r.left+r.width/2-40+'px',top:r.top+r.height/2-55+'px',width:'80px',height:'110px',objectFit:'contain',zIndex:9,pointerEvents:'none'})
 document.body.append(fly)
 let x=d.left+d.width/2-r.left-r.width/2,y=d.top-r.top-r.height/2
 let target=dest.querySelector('.goods:last-of-type');if(target)target.style.opacity=0
 fly.animate([{transform:'scale(1.3)'},{transform:'translate('+x+'px,'+(y-85)+'px) rotate(14deg)',offset:.68},{transform:'translate('+x+'px,'+y+'px) scale(.65)'}],{duration:680,easing:'ease-in-out'}).onfinish=()=>{fly.remove();if(target)target.style.opacity=1;dest.animate([{translate:'0 0'},{translate:'0 8px'},{translate:'0 0'}],260)}
}
function pop(title,html){box.innerHTML='<div class=row><h2>'+title+'</h2><button aria-label=Close class=mini onclick="box.close()">×</button></div>'+html;box.showModal();box.scrollTop=0}
function detail(i){let [n,c,p,w,t]=P[i];pop(n,`<div class=pic style="margin-top:18px"><img src="${i}.webp"></div><p>${c} · ${w} · ${money(p)}<br>${t}</p><button class="full green" onclick="box.close();pick(${i})">${mode&&bag().includes(i)?'Remove':mode===1?'Shortlist':'Add to crate'}</button><button class=full onclick="contact(${i})">Ask about this product</button>`)}
function review(){pop('Your gift hamper',`<div class=stage><div class=reveal style="transform-style:preserve-3d">${crate()}</div></div>${rows(false)}<div class="row line">${mode?1:qty} × ${money(sum())}<b>${money(sum()*(mode?1:qty))}</b></div><button class="full green" onclick="checkout()">Continue →</button><button class=full onclick="box.close()">Keep editing</button>`)}
function summary(){return bag().map(i=>P[i][0]).join(', ')+(mode===1?' • '+money(budget)+' per employee, up to '+limit+' gifts':' • '+(mode?1:qty)+' hamper(s), total '+money(sum()*(mode?1:qty)))}
function checkout(){pop('Order details',`<p>Demo only. No payment or order will be sent.</p><form onsubmit="event.preventDefault();finish(this)"><label>Name<input required name=buyer maxlength=80></label><label>Email<input type=email required name=email></label>${bag().includes(7)?'<label>Mug initial<input required pattern="[a-zA-Z]" name=initial maxlength=1></label>':''}<label>Delivery or branding notes<textarea name=notes></textarea></label><button class="green full">Place demo order · ${money(sum()*(mode?1:qty))}</button></form>`)}
function finish(f){let msg='Hamper World • HW-'+Date.now().toString().slice(-6)+'\n'+summary()+'\n'+Array.from(new FormData(f).values()).join('\n');copyBox('Demo order complete','Copy your order for the sales team. Nothing was sent.',msg);bag().length=0;side();list()}
function copyBox(t,p,v){pop(t,'<p>'+p+'</p><textarea id=out></textarea><button class="green full" onclick="copyText(this)">Copy to clipboard</button>');out.value=v}
async function copyText(b){try{await navigator.clipboard.writeText(out.value);b.textContent='Copied ✓'}catch{out.select();b.textContent='Select Copy on your device'}}
function contact(i){copyBox('Talk to us','Edit and copy this enquiry for Hamper World. Live messaging is unavailable in this demo.','Hi Hamper World, could you share availability and pricing for '+(i!==undefined?P[i][0]:!document.body.classList.contains('home')&&bag().length?summary():'a custom gift hamper')+'?')}
function share(){copyBox('Employee link','Opens your approved list with the current limits. This private demo requires site access.',location.href.split('#')[0]+'#team/'+budget+'/'+limit+'/'+approved.join(''))}
function start(){let m=location.hash.match(/^#team\/(\d{1,8})\/([12])\/([0-8]{1,9})$/);locked=!!m;if(m){budget=+m[1];limit=+m[2];approved=unique([...m[3]].map(Number));employee=[]}m?go(2):home()}
onhashchange=start;start()
