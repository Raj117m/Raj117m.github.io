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

  // Stable order whenever possible. Reserve one short between any two longs.
  // If impossible, leave the new request with the doctor for a decision.
  function spaced(items, afterLong) {
    const short = items.filter(p=>!p.long), long = items.filter(p=>p.long);
    if (long.length>short.length+(afterLong?0:1)) return null;
    const out = [];
    let s=0,l=0;
    for (const preferred of items) {
      const mustLong = long.length-l > short.length-s;
      const pickLong = !afterLong && l<long.length && (mustLong || preferred.long);
      const p = pickLong ? long[l++] : short[s++];
      out.push(p);
      afterLong=p.long;
    }
    return out;
  }

  class Evening {
    constructor() {
      this.time=0;
      this.current=null;
      this.line=[];
      this.seen=[];
      this.requests=[];
      this.tomorrow=[];
      this.next=1;
      // Leave one short turn open for reception to book.
      for (const d of lengths.slice(0,13)) this.line.push(this.make(d));
      // The first two answered their notices before the doors opened.
      Object.assign(this.line[0],{here:true,called:-17,arrival:0});
      Object.assign(this.line[1],{here:true,called:-9,arrival:0});
      Object.assign(this.line[2],{called:-1,arrival:5});
      this.sync();
    }
    make(minutes) {
      const id=this.next++;
      return {id,name:nameOf(id),minutes,long:minutes>20,late:false,moved:0,
        here:false,called:null,arrival:null,onWay:false};
    }
    find(id) { return this.everyone().find(p=>p.id===id); }
    everyone() {
      return [...this.seen,...(this.current?[this.current]:[]),...this.line,...this.requests,...this.tomorrow];
    }
    get close() { return this.line.length ? this.line[this.line.length-1].end : this.current ? this.current.end : this.time; }
    get finished() { return !this.current && !this.line.length && !this.requests.length; }
    get afterLong() { return !!(this.current || this.seen[this.seen.length-1] || {}).long; }
    get full() { return this.close+SHORT>CLOSE; }

    // One discrete clock. No background timer. Patients in the example journey
    // to the clinic automatically unless the user checks them in earlier.
    sync() {
      if (this.current && this.current.end<=this.time) {
        this.seen.push(this.current);
        this.current=null;
      }
      let cursor = this.current ? this.current.end : this.time;
      for (const p of this.line) {
        if (!p.here && p.called===null && cursor-this.time<=NOTICE) {
          p.called=this.time;
          p.arrival=Math.min(cursor,this.time+6);
        }
        // Another delay can bring an already called visitor forward. As for
        // a fresh call above, the sample journey ends by the revised turn.
        if (!p.here && p.arrival!==null) {
          p.arrival=Math.min(cursor,p.arrival);
          if(p.arrival<=this.time) p.here=true;
        }
        p.start=cursor;
        p.end=cursor+=p.minutes;
      }
      if (!this.current && this.line.length && this.line[0].here) {
        this.current=this.line.shift();
        this.current.started=this.time;
      }
    }
    advance(n) {
      // Stop at the last visit, even if the requested jump would overshoot it.
      for (let i=0;i<n && (this.current || this.line.length);i++) {
        this.time++;
        this.sync();
      }
    }
    finish() { if(this.current) this.advance(this.current.end-this.time); }
    extend() { if(this.current) { this.current.end+=5; this.sync(); } }
    status(p) {
      if (this.current===p) return 'doctor';
      if (this.seen.includes(p)) return 'done';
      if (this.tomorrow.includes(p)) return 'tomorrow';
      if (this.requests.includes(p)) return 'request';
      return p.here ? 'here' : p.onWay ? 'travel' : p.called!==null ? 'called' : 'home';
    }
    arrive(p) {
      if (!this.line.includes(p) || p.here) return false;
      p.here=true;
      p.arrival=this.time;
      this.sync();
      return true;
    }
    leave(p) {
      if(this.status(p)==='called') p.onWay=true;
    }
    late(p) {
      const i=this.line.indexOf(p);
      if (i<0 || p.here || p.late) return false;
      const rest=this.line.slice();
      rest.splice(i,1);
      const target=Math.min(i+2,rest.length);
      // Preserve the two places even if the delayed visit would touch a long.
      // First try the simple move, then rebalance the neighbours around that slot.
      const trial=rest.slice();
      trial.splice(target,0,p);
      let revised=spaced(trial,this.afterLong);
      if (revised.indexOf(p)!==target) {
        const slots=Array(this.line.length);
        slots[target]=p;
        let prev=this.afterLong;
        const reserved=[];
        for(let k=0;k<slots.length;k++) {
          if(k===target) { prev=p.long; continue; }
          if(!prev && !(k+1===target && p.long)) { reserved.push(k); prev=true; }
          else prev=false;
        }
        const longs=rest.filter(r=>r.long);
        if(reserved.length>=longs.length) {
          for(const q of longs) slots[reserved.shift()]=q;
          const shorts=rest.filter(r=>!r.long);
          for(let k=0;k<slots.length;k++) if(!slots[k]) slots[k]=shorts.shift();
          revised=slots;
        }
      }
      this.line=revised;
      p.moved=this.line.indexOf(p)-i;
      p.late=true;
      p.onWay=false;
      p.called=p.arrival=null;
      this.sync();
      return true;
    }
    // Prefer a gap between visits that haven't yet been called.
    plan(extra) {
      const list=this.line.concat(extra);
      const result=spaced(list,this.afterLong);
      if (!result) return null;
      // Never push a visitor already on the way or waiting behind a new arrival.
      const calledThrough=this.line.reduce((n,p,i)=>p.here || p.called!==null ? i : n,-1);
      if(result.slice(0,calledThrough+1).some((p,i)=>p!==this.line[i])) return null;
      return result;
    }
    book(isLong) {
      if(this.finished) return null;
      const p=this.make(isLong?LONG:SHORT);
      const ordered=this.plan([p]);
      if (this.requests.length || this.close+p.minutes>CLOSE || !ordered) this.requests.push(p);
      else this.line=ordered;
      this.sync();
      return p;
    }
    // A shortcut for demonstrating a full session. Same booking checks as above.
    busy() {
      if (this.requests.length || this.finished) return;
      while (!this.full) this.book(false);
      this.book(false);
      this.book(true);
    }
    review() {
      const when=this.close+this.requests.reduce((sum,p)=>sum+p.minutes,0);
      return {when,possible:!!this.plan(this.requests)};
    }
    decide(tonight) {
      if(!this.requests.length) return false;
      if (tonight) {
        const plan=this.plan(this.requests);
        if(!plan) return false;
        this.line=plan;
      } else this.tomorrow.push(...this.requests);
      this.requests=[];
      this.sync();
      return true;
    }
  }
  return {Evening,today,timed,frame,clock,nameOf,NOTICE,CLOSE,SHORT,LONG};
});
