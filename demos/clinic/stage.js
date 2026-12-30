'use strict';
// Everything that moves. The canvases are kept alive between screens, so one part flows into the next.
const Stage = (() => {
  const make = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const film = make('canvas'), shelf = make('canvas');
  film.setAttribute('role', 'img'); shelf.setAttribute('role', 'img');
  const ease = 'cubic-bezier(.22,.8,.24,1)', smooth = u => u * u * (3 - 2 * u);
  let calm = false, frameId = 0, liveId = 0;

  // ---- the story: one film of the same evening, shown shelf by shelf
  const parts = [
    { open: [1, 0], from: .4, to: 7.4, pace: 1.05 },
    { open: [1, 0], from: 3.2, to: 7.4, pace: .8 },
    { open: [0, 1], from: 3.2, to: 7.4, pace: .8 },
    { open: [1, 1], from: 7.4, to: 18, pace: 1.9 }
  ];
  let covers = [0, 0], from = [0, 0], at = 0, part = 0, begun = 0, done = false, tally = null;
  function paintFilm() {
    const { min, report } = Cabinet.film(film, at, calm, false, covers);
    const a = report[parts[part].open[0] ? 0 : 1], b = tally && tally.firstElementChild;
    let big, small;
    if (part === 3) { big = done ? '21 min' : Clinic.clock(min); small = done ? 'earlier, with nobody rushed' : 'the same evening, both ways'; }
    else if (part === 0 && min < 23) { big = Math.round(min); small = 'minutes alone'; }
    else { big = a.waiting.length; small = 'waiting at ' + Clinic.clock(min); }
    if (b) { b.textContent = big; tally.lastElementChild.textContent = small; }
    film.setAttribute('aria-label', big + ' ' + small);
  }
  function play(now) {
    const s = parts[part], roll = Math.min(1, (now - begun) / 900);
    covers = s.open.map((o, i) => from[i] + (1 - o - from[i]) * smooth(roll));
    at = Math.min(s.to, s.from + Math.max(0, now - begun - 700) / 1000 * s.pace);
    done = at >= s.to && roll === 1;
    paintFilm();
    if (!done && film.isConnected) frameId = requestAnimationFrame(play);
  }
  function story(i, box, line, quiet) {
    calm = quiet; part = i; tally = line; box.prepend(film);
    cancelAnimationFrame(frameId); from = covers.slice(); begun = performance.now(); done = false;
    if (calm) { covers = parts[i].open.map(o => 1 - o); at = parts[i].to; done = true; paintFilm(); }
    else frameId = requestAnimationFrame(play);
  }

  // ---- the clinic shelf: who is waiting, who is inside
  let last = null;
  function clinic(e, box) {
    box.append(shelf);
    const next = Cabinet.snapshot(e), prior = last || next; last = next;
    shelf.setAttribute('aria-label', next.end ? 'Clinic closed' : next.count + ' waiting outside, ' + (e.current ? e.current.name + ' is with the doctor' : 'the doctor is free'));
    cancelAnimationFrame(liveId);
    const start = performance.now(), long = next.end ? 1100 : 850;
    const step = now => { const f = calm || prior === next ? 1 : Math.min(1, Math.max(0, now - start) / long); Cabinet.live(shelf, prior, next, f); if (f < 1 && shelf.isConnected) liveId = requestAnimationFrame(step); };
    step(start);
  }

  // ---- the evening line: every visit is a block, as wide as it is long
  let spots = new Map(), flagAt = null;
  function evening(e, box) {
    const ask = e.request, end = ask ? e.proposal : e.close, span = Math.max(200, end + 14), pc = m => m / span * 100;
    const line = make('div', 'line'), now = new Map();
    const block = (id, a, b, cls) => {
      const n = make('i', cls), x = pc(a), w = Math.max(.8, pc(b - a) - .55); n.style.left = x + '%'; n.style.width = w + '%'; line.append(n);
      const old = spots.get(id); now.set(id, { x, w });
      if (calm || !spots.size) return;
      const width = box.clientWidth;
      if (!old) n.animate([{ transform: 'translateY(-44px) rotate(-7deg)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: .62 }, { transform: 'translateY(-3px)', offset: .8 }, { transform: 'none' }], { duration: 760, easing: 'ease-out', fill: 'backwards' });
      else if (Math.abs(old.x - x) > .05 || Math.abs(old.w - w) > .05) n.animate([{ transform: `translateX(${(old.x - x) * width / 100}px) scaleX(${old.w / w})` }, { transform: 'none' }], { duration: 900, delay: Math.min(260, now.size * 16), easing: ease, fill: 'backwards' });
    };
    e.seen.forEach(p => block(p.id, p.start, p.end, 'seen'));
    if (e.current) block(e.current.id, e.current.start, e.current.end, 'now');
    e.line.forEach(p => block(p.id, p.start, p.end, p.here ? 'here' : 'home'));
    if (ask) block(ask.id, end - ask.minutes, end, 'ask');
    const nine = make('b', 'nine'); nine.style.left = pc(180) + '%'; line.append(nine);
    const scale = make('div', 'scale');
    [0, 60, 120, 180].forEach(m => { const t = make('span'); t.textContent = Clinic.clock(m, false); t.style.left = pc(m) + '%'; if (m === 180) t.className = 'nine'; scale.append(t); });
    const legend = make('p', 'legend');
    (e.done ? [] : [['now', 'inside'], ['here', 'waiting'], ['home', 'at home'], ...(ask ? [['ask', 'extra']] : [])]).forEach(([c, w]) => legend.append(make('i', c), w));
    if (e.done) legend.textContent = 'Every visit tonight, one after another.';
    box.append(line, scale, legend); spots = now;
  }

  // ---- the patient: home, on the way, at the clinic
  let walked = null;
  function walk(e, q, box) {
    const inside = !q || q.here, u = inside ? 1 : q.called === null ? 0 : Math.min(.86, .12 + .74 * (e.time - q.called) / Math.max(1, q.trip));
    const road = make('div', 'road'), pic = (n, c) => { const m = make('img', c); m.src = 'assets/' + n + '.webp'; m.alt = ''; return m; };
    const b = pic('bottle', 'walker'); road.append(pic('home', 'from'), pic('doctor', 'to'), b); box.append(road);
    const x = v => (road.clientWidth * .60) * v, before = walked; walked = u;
    b.style.transform = `translateX(${x(u)}px)`;
    if (calm || before === null || before === u) return;
    const hops = 6, k = []; for (let i = 0; i <= hops * 2; i++) { const v = smooth(i / hops / 2); k.push({ transform: `translate(${x(before + (u - before) * v)}px,${i % 2 ? -9 : 0}px) rotate(${i % 2 ? (i % 4 === 1 ? 6 : -6) : 0}deg)` }); }
    b.animate(k, { duration: 700 + 900 * Math.abs(u - before), easing: 'linear' });
  }
  const forget = () => { last = null; spots = new Map(); flagAt = null; walked = null; };
  addEventListener('resize', () => { if (film.isConnected && done) paintFilm(); if (shelf.isConnected && last) Cabinet.live(shelf, last, last, 1); });
  const repaint = () => { Cabinet.refresh(); if (film.isConnected) paintFilm(); if (shelf.isConnected && last) Cabinet.live(shelf, last, last, 1); };
  return { story, clinic, evening, walk, forget, repaint, set calm(v) { calm = v; } };
})();
