'use strict';
// Stages keep permanent numeric identities. Renaming a stage never changes its rules.
const Book = (() => {
  const stages = ['Sent for washing','Fabric at store','Cutting done','Cutting at workshop','Stitching','QC','Ready at workshop','Ready at studio','Alterations','Delivered','Closed'];
  const people = {
    Owner:   {name:'Mira Shah', pin:'1111'},
    Manager: {name:'Dev Rao', pin:'2222'},
    Tailor:  {name:'Kabir Ali', pin:'3333'}
  };
  const staff = role => role === 'Owner' || role === 'Manager';
  const visible = (o,role) => staff(role) || (role === 'Tailor' && o.tailor === people.Tailor.name);
  const due = o => o.price - o.advance - o.received;
  const day = (offset=0, time=new Date()) => {
    const d = new Date(time);
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  function paise(value) {
    const s=String(value).trim();
    if(!/^\d{1,9}(\.\d{0,2})?$/.test(s)) throw Error('Use a positive amount or zero, with up to two decimal places.');
    const [whole,part='']=s.split('.');
    return Number(whole)*100+Number(part.padEnd(2,'0'));
  }
  const newToken = () => Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('');
  const actor = role => people[role].name+' · '+role;
  function event(o,role,kind,info={},at=Date.now()){
    o.log.push({kind,who:actor(role),at,...info});
    o.updated=at;
  }
  function record(o,labels,role,to,kind,reason='',at=Date.now()){
    const from=o.stage;
    event(o,role,kind,{from,to,start:from==null?'Order created':labels[from],end:labels[to],reason},at);
    o.stage=to;
  }
  function next(o,role){
    if(!visible(o,role) || (!staff(role)&&![3,4,5].includes(o.stage))) return [];
    if(o.stage===10) return [];
    if(o.stage===8) return [7,4];
    if(o.stage===7) return [9,8]; // Only enter alterations when the fit needs attention.
    return [o.stage+1];
  }
  function lastStep(o){
    // Undo cancels one movement without deleting the original history.
    const steps=[];
    for(const l of o.log) if(l.from!=null){
      if(l.kind==='Undo') steps.pop(); else steps.push(l);
    }
    return steps.at(-1);
  }
  function move(db,o,role,to,kind,reason=''){
    reason=reason.trim();
    if(!Number.isInteger(to)||to<0||to>10||to===o.stage) throw Error('Choose a different stage.');
    if(kind==='Forward'){
      if(!next(o,role).includes(to)) throw Error('This move is unavailable.');
    }else{
      if(!staff(role)) throw Error('This action needs a manager or owner.');
      if(kind==='Jump'){
        if(!reason) throw Error('Please give a reason for this move.');
      }else if(kind!=='Undo'||lastStep(o)?.from!==to) throw Error('There is no move to undo.');
    }
    if(to===10 && due(o)>0){
      if(!staff(role)||!reason) throw Error('Enter a reason to close with a balance due.');
      reason='Closed with ₹'+(due(o)/100).toFixed(2)+' due. '+reason;
    }
    record(o,db.stages,role,to,kind,reason);
  }
  function save(db,o,role,fields){
    if(!staff(role)) throw Error('Only the manager or owner can edit orders.');
    const data={};
    for(const k of ['name','phone','garment','fabric','tailor','date','notes','measurements']){
      data[k]=String(fields[k]??'').trim();
    }
    if(!data.name||!data.garment||!data.date) throw Error('Enter a name, garment and due date.');
    if(!/^[+\d()\s-]+$/.test(data.phone)||!/^\d{7,15}$/.test(data.phone.replace(/\D/g,''))) throw Error('Enter a phone number with 7 to 15 digits.');
    data.price=paise(fields.price);
    data.advance=paise(fields.advance);
    data.received=o?.received??0;
    if(due(data)<0) throw Error('Total payments cannot exceed the order price.');
    if(o?.stage===10 && due(data)>due(o)) throw Error('Reopen this order before increasing the balance.');
    if(o){
      const changes=Object.keys(data).filter(k=>o[k]!==data[k]);
      if(!changes.length) return o;
      Object.assign(o,data);
      event(o,role,'Edited',{reason:'Changed '+changes.join(', ')+'.'});
    }else{
      o={...data,id:db.sequence++,token:newToken(),stage:null,log:[]};
      record(o,db.stages,role,0,'Created');
      db.orders.unshift(o);
    }
    return o;
  }
  function payment(o,role,amount){
    if(!staff(role)) throw Error('Only the manager or owner can record payments.');
    const n=paise(amount);
    if(!n||n>due(o)) throw Error('Enter an amount above zero and within the balance.');
    o.received+=n;
    event(o,role,'Payment',{amount:n});
  }
  function configure(db,role,labels,limit){
    if(role!=='Owner') throw Error('Only the owner can change settings.');
    labels=labels.map(s=>s.trim());
    if(labels.length!==11||labels.some(s=>!s)||new Set(labels.map(s=>s.toLowerCase())).size!==11)
      throw Error('Give every stage a different name.');
    if(!Number.isInteger(limit)||limit<0||limit>9999) throw Error('Use a whole number between 0 and 9,999.');
    db.stages=labels;db.limit=limit;
  }
  function seed(){
    const db={sequence:1051,stages:[...stages],orders:[],limit:10};
    const samples=[
      ['Anaya Sethi','Linen blazer',4,0,12500],['Rohan Batra','Two-piece suit',7,0,28500],
      ['Ishani Kale','Silk kurta',5,0,5800],['Vihaan Doshi','Dress shirt',1,0,3200],
      ['Tara Mehra','Waistcoat',8,1,7200],['Zain Kapur','Pleated trousers',3,1,5400],
      ['Naina Jha','Long coat',6,2,19200],['Aarav Dutt','Bandhgala',2,2,16500],
      ['Maya Sen','Linen trousers',1,3,4800],['Kian Roy','Dinner jacket',4,3,18500],
      ['Diya Nayak','Silk blouse',1,4,3800],['Arin Bose','Safari suit',1,4,14400],
      ['Rhea Kamat','Cotton dress',1,5,6700],['Yuvraj Vora','Nehru jacket',1,5,8400],
      ['Leena Puri','Wrap skirt',1,6,4650],['Neil Malhotra','Formal shirt',1,6,3200],
      ['Aditi Lulla','Tunic',1,7,3500],['Ishaan Nath','Wool blazer',1,7,13200],
      ['Mira Suri','Chanderi kurta',1,8,7600],['Arjun Ray','Tuxedo',1,8,32800],
      ['Anvi Patil','Silk dress',0,9,11000],['Rahul Ghai','Sherwani',0,10,24500],
      ['Siya Kothari','Linen suit',9,-1,14500],['Vikram Nair','Formal trousers',9,-2,5200],
      ['Kaira Bedi','Cropped jacket',10,-3,7300]
    ];
    samples.forEach(([name,garment,stage,offset,price],i)=>{
      const lower=/trousers|skirt/i.test(garment);
      const o={name,garment,id:1050-i,token:newToken(),phone:'90000 000'+String(i+1).padStart(2,'0'),
        fabric:i%3===1?'Customer’s own':'Store fabric',price:price*100,advance:Math.floor(price/200)*10000,received:0,
        measurements:lower?'Waist '+(30+i%6)+'″ · Hip '+(38+i%5)+'″ · Length '+(/skirt/.test(garment)?30:41)+'″':
          'Chest '+(36+i%6)+'″ · Waist '+(30+i%5)+'″ · Shoulder '+(15+i%4)+'″ · Sleeve '+(23+i%3)+'″',
        notes:['Keep the original buttons.','Allow a little room at the waist.','Call before the fitting.','Match the sample exactly.','Shorten by half an inch.','Press lightly before packing.'][i%6],
        tailor:[3,7,10,15,16,18,19,20,21].includes(i)?'':people.Tailor.name,date:day(offset),stage:null,log:[]};
      if(i===23||i===24||i===1) o.received=due(o);
      const path=Array.from({length:Math.min(stage,7)+1},(_,n)=>n);
      if(stage===8) path.push(8);
      if(stage>=9) path.push(9);
      if(stage===10) path.push(10);
      path.forEach((to,j)=>{
        const role=[4,5,6].includes(to)&&o.tailor?'Tailor':(i+j)%2?'Owner':'Manager';
        record(o,db.stages,role,to,j?'Forward':'Created','',Date.now()-(i*63+14+(path.length-1-j)*640)*60000);
      });
      db.orders.push(o);
    });
    return db;
  }
  // A link carries only public status fields, so it also works outside the originating browser.
  function snapshot(o){
    return [o.token,o.id,o.stage,o.date,o.updated].join('.');
  }
  function decode(raw,db){
    const [token,num,stage,date,time]=raw.split('.');
    if(!/^[a-z0-9]{3,24}$/.test(token)||!/^\d{4,12}$/.test(num)||!/^([0-9]|10)$/.test(stage)||!/^\d{4}-\d\d-\d\d$/.test(date)||!/^\d{13}$/.test(time)||!Number.isFinite(Date.parse(date))) return null;
    const live=db?.orders.find(o=>o.token===token && o.id===Number(num));
    return live?{id:live.id,stage:live.stage,date:live.date,updated:live.updated,live:true}:{id:Number(num),stage:Number(stage),date,updated:Number(time)};
  }
  return {stages,people,staff,visible,due,day,paise,next,lastStep,move,save,payment,configure,seed,snapshot,decode};
})();
