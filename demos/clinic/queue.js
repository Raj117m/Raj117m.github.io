/* Saanjh • offline example. All times are whole minutes from 6 pm.
   Plain JS, no storage, browser APIs or timers. Use require('./queue.js') to test. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Clinic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const CLOSE = 180, NOTICE = 17, SHORT = 8, LONG = 40;
  const lengths = [8,8,39,8,8,8,8,8,8,39,8,8,8,8];
  const names = ['Mira','Dev','Kiran','Asha','Om','Neha','Jay','Leela','Anil','Tara','Ravi','Ira','Kabir','Diya','Aman','Sonal','Renu','Arun','Simran','Yash','Gita','Ronit','Alia','Suresh','Ishaan','Rani','Pooja','Sid','Aarti','Vijay','Kajal','Meera'];
  function nameOf(id) {
    return names[id-1] || 'Visitor ' + id;
  }
  function clock(m, suffix = true) {
    const n = ((Math.floor(m) + 18*60) % 1440 + 1440) % 1440;
    return (Math.floor(n / 60) % 12 || 12) + ':' + String(n%60).padStart(2,'0') +
      (suffix ? (n>=720 ? ' pm' : ' am') : '');
  }

  // The two replays share service times. Only the arrivals differ.
  function replay(arrivals) {
    let time = 0, idle = 0, waits = 0;
    const visits = lengths.map((duration,i) => {
      const arrival = arrivals[i], start = Math.max(time,arrival), end = start+duration;
      idle += start-time;
      waits += start-arrival;
      time = end;
      return {id:i+1, duration, arrival, start, end};
    });
    const peak = Math.max(...arrivals.map(t=>visits.filter(v=>v.arrival<=t && t<v.start).length));
    return { visits, close:time, peak, idle, average:Math.round(waits/visits.length) };
  }
  const today = replay([23,26,32,41,43,46,49,52,55,59,64,106,152,165]);
  // In the timed run, all patients leave 17 minutes before their turn.
  // The first calls happen before opening. Travel times in this example vary.
  let t = 2;
  const travel = [17,11,5,4,5,4,5,5,5,4,5,5,4,5];
  const timed = replay(lengths.map((d,i) => {
    const at = t - NOTICE + travel[i];
    t += d;
    return at;
  }));
  function frame(run, minute) {
    const waiting = [], finished = [];
    let current = null, busy = 0;
    for (const v of run.visits) {
      if (v.start<minute) busy += Math.min(minute,v.end)-v.start;
      if (v.end<=minute) finished.push(v);
      else if (v.start<=minute) current = v;
      else if (v.arrival<=minute) waiting.push(v);
    }
    return {waiting,current,finished,closed:minute>=run.close,
      idle:Math.floor(Math.min(minute,run.close)-busy+0.00001)};
  }

  // Practice evening. A journey already underway keeps its arrival time.
  // With two people checked in, hold further notices until a seat opens.
  class Evening {
    constructor(){
      this.time=-15; this.seen=[]; this.current=null; this.request=null;
      this.line=lengths.map((d,i)=>this.person(i+1,d));
      this.next=15; this.deferred=[]; this.sync(); this.advance(20);
    }
    person(id,minutes){
      return {id,name:nameOf(id),minutes,trip:travel[id-1]||6,called:null,arrival:null,here:false};
    }
    get done(){return !this.line.length&&!this.current&&!this.request}
    get close(){return this.line.at(-1)?.end??this.current?.end??this.time}
    get proposal(){
      if(!this.request)return this.close;
      return Math.max(this.close,this.time+this.request.trip)+this.request.minutes;
    }
    get idle(){return this.time-this.seen.reduce((s,p)=>s+p.minutes,0)-(this.current?this.time-this.current.start:0)}
    get average(){return Math.round(this.seen.reduce((s,p)=>s+p.start-p.arrival,0)/this.seen.length)}
    sync(){
      if(this.current&&this.time>=this.current.end){
        this.seen.push(this.current); this.current=null;
      }
      for(const p of this.line) if(p.arrival!==null&&p.arrival<=this.time)p.here=true;
      if(!this.current&&this.time>=0){
        const i=this.line.findIndex(p=>p.here);
        if(i>=0){
          const p=this.line.splice(i,1)[0];
          p.start=this.time; p.end=p.start+p.minutes; this.current=p;
        }
      }
      let cursor=this.current?.end??Math.max(2,this.time);
      const ready=this.line.filter(p=>p.here).length;
      for(const p of this.line){
        if(p.called===null&&cursor-this.time<=NOTICE&&ready<2){
          p.called=this.time; p.arrival=this.time+p.trip;
        }
        p.start=Math.max(cursor,p.arrival??cursor);
        cursor=p.end=p.start+p.minutes;
      }
    }
    advance(n){
      while(n-->0&&(this.current||this.line.length)){this.time++; this.sync()}
    }
    finish(){
      if(this.current)this.advance(this.current.end-this.time);
      while(!this.current&&this.line.length)this.advance(1);
    }
    late(p){
      const i=this.line.indexOf(p);
      if(i<0||p.here||p.late)return;
      this.line.splice(i,1);
      p.late=true; p.moved=Math.min(2,this.line.length-i);
      this.line.splice(i+p.moved,0,p);
      p.called=p.arrival=null; this.sync();
    }
    extend(){
      if(this.current){this.current.minutes+=5; this.current.end+=5; this.sync()}
    }
    book(long){
      if(this.request||this.done)return;
      const p=this.person(this.next++,long?LONG:SHORT);
      if(this.close+p.minutes>CLOSE)this.request=p;
      else this.add(p);
    }
    add(p){
      // Tuck a new long visit before a final short if this separates two longs.
      let at=this.line.length;
      if(p.minutes>20&&this.line.at(-1)?.minutes>20){
        for(let i=at-1;i>0;i--){
          if(this.line[i].called!==null)break;
          if(this.line[i].minutes<=20&&this.line[i-1].minutes<=20){at=i; break}
        }
      }
      this.line.splice(at,0,p); this.sync();
    }
    decide(yes){
      const p=this.request;
      if(!p)return;
      this.request=null;
      if(yes)this.add(p);
      else this.deferred.push(p);
    }
  }
  return {Evening,today,timed,clock,nameOf,frame,NOTICE,CLOSE};
});
