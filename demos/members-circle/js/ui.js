/* Small DOM helpers. Text is always set as text, never as HTML. */
(function (root) {
  function put(el, kids) {
    kids.flat(4).forEach(function (c) {
      if (c === null || c === undefined || c === false || c === '') return;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    });
    return el;
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(function (pair) {
      var name = pair[0], v = pair[1];
      if (v === null || v === undefined || v === false) return;
      if (name.slice(0, 2) === 'on') el.addEventListener(name.slice(2), v);
      else if (name === 'class') el.className = v;
      else if (name === 'value') el.value = v;
      else el.setAttribute(name, v === true ? '' : v);
    });
    return put(el, Array.prototype.slice.call(arguments, 2));
  }
  /* One stroke weight, one size. The paths are fixed strings from this file only. */
  var ICONS = {
    home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z',
    earn: 'M12 21C6.5 15.500 6.500 9 12 3c5.500 6 5.500 12.500 0 18ZM5.500 18C3 14.500 3 11.500 4.500 8M18.500 18c2.500-3.500 2.500-6.500 1-10',
    redeem: 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v2M14 11v2M14 16v2',
    refill: 'M10 3h4v3h-4zM9 6h6v2c2 1 3 2 3 4v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8c0-2 1-3 3-4zM6 14h12',
    league: 'M7 4h10l4 5-9 11L3 9zM3 9h18M12 20 8.500 9 11 4M12 20l3.500-11L13 4',
    today: 'M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z', counter: 'M5 4h14v17l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6',
    board: 'M9 20V8h6v12M3 20v-7h6v7M15 20v-9h6v9M2 20h20', messages: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5', manage: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
    review: 'm5 12.500 4.500 4.500L19 7.500', refills: 'M10 3h4v3h-4zM9 6h6v2c2 1 3 2 3 4v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8c0-2 1-3 3-4zM6 14h12', back: 'm15 5-7 7 7 7',
    next: 'm9 5 7 7-7 7', check: 'm5 12.500 4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14'
  };
  Object.assign(ICONS,{
    home:'M3 10 12 3l9 7v9q0 2-2 2h-4v-6a3 3 0 0 0-6 0v6H5q-2 0-2-2zM11 9h2',
    league:'M4 18 2 6l6 5 4-8 4 8 6-5-2 12zM5 21h14',
    earn:'M2 9h20v4H2z M4 13v8h16v-8M12 9v12M12 9c-12 0-6-12.5 0 0Zm0 0c12 0 6-12.5 0 0Z',
    redeem:'M2 6h20v4a2 2 0 1 0 0 4v4H2v-4a2 2 0 1 0 0-4zM16 6v2m0 3v2m0 3v2M9 9q0 3-3 3 3 0 3 3 0-3 3-3-3 0-3-3Z',
    refill:'M10 2h4v5h-4zM8 7h8l2 4v9q0 2-2 2H8q-2 0-2-2v-9zM12 12q-4 6 0 6t0-6Z',
    today:'M3 6h7v15H3zM14 3h7v8h-7zM14 15h7v6h-7z',
    board:'M16 21v-2a6 6 0 0 0-12 0v2M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 5q5 3 0 6M18 14q4 1 4 6',
    messages:'M3 5h18v14H3ZM3 6l9 7 9-7'
  });
  function icon(name) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONS[name]); s.appendChild(p);
    return s;
  }
  /* One cut stone per league. Each league up has more facets and its own colour. */
  var STONES = [[6, [250, 251, 252], [118, 128, 134]], [8, [255, 240, 190], [150, 98, 22]], [10, [240, 253, 246], [72, 122, 108]], [12, [255, 255, 255], [62, 122, 176]], [16, [255, 190, 130], [120, 20, 24]]];
  function crest(i, size) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), n = STONES[i][0], hi = STONES[i][1], lo = STONES[i][2], ring = [], step = Math.PI * 2 / n;
    function at(k, r) { var a = k * step - Math.PI / 2; return (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); }
    /* light falls from the upper left; flip makes the inner facets catch it from the other side */
    function tone(k, flip) { var t = Math.max(0, Math.min(1, 0.5 + 0.5 * flip * Math.cos(k * step - Math.PI / 2 + Math.PI * 0.72))); return 'rgb(' + hi.map(function (h, c) { return Math.round(lo[c] + (h - lo[c]) * t); }).join() + ')'; }
    function face(points, color) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + points.join('L') + 'Z'); p.setAttribute('fill', color); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '.5'); s.appendChild(p); }
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'crest'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('width', size); s.setAttribute('height', size);
    for (var k = 0; k < n; k++) {
      face([at(k, 48), at(k + 1, 48), at(k + 0.5, 36)], tone(k + 0.5, 1));
      face([at(k, 48), at(k + 0.5, 36), at(k, 25), at(k - 0.5, 36)], tone(k, 0.8));
      face([at(k + 0.5, 36), at(k, 25), at(k + 1, 25)], tone(k + 0.5, -0.75));
      ring.push(at(k, 25));
    }
    face(ring, tone(n * 0.86, 0.75));
    face(ring.slice(0, n / 2 + 1), tone(n * 0.86, 0.45));
    return s;
  }
  var money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  var num = new Intl.NumberFormat('en-IN');
  function date(iso, withTime) {
    var o = withTime ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' };
    return new Date(iso).toLocaleString('en-IN', o);
  }
  function days(n) { return n + (n === 1 ? ' day' : ' days'); }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /* Counts one piece of text up or down on the screen's own frames. Nothing else on the page is touched. */
  function count(el, to) {
    var from = el._n === undefined ? to : el._n, start;
    var run = el._run = {};
    el._n = to;
    if (from === to || reduced() || document.hidden) { el.textContent = num.format(to); return; }
    requestAnimationFrame(function step(now) {
      if (el._run !== run) return;
      start = start || now;
      var t = Math.min(1, (now - start) / 650), e = 1 - Math.pow(1 - t, 4);
      el.textContent = num.format(Math.round(from + (to - from) * e));
      if (t < 1) requestAnimationFrame(step);
    });
  }
  /* The same picture twice, full and empty. The full one is cut at her own level.
     The numbers are the liquid heights and camera used in tools/render. */
  var LIQUID = { shampoo: 1.314, elixir: 0.882, serum: 0.882, night: 0.688, mask: 0.688, shield: 1.17 };
  function bottle(slug, left, still) {
    var y = 0.05 + (LIQUID[slug] - 0.05) * left, cut = 'inset(' + ((0.5 - (y - 0.98) / 2.591) * 100).toFixed(1) + '% 0 0 0)';
    var full = h('img', { src: 'img/' + slug + '.webp', alt: '', width: 360, height: 640, decoding: 'async', class: 'full' });
    if (still || reduced()) full.style.clipPath = cut;
    else {
      full.style.clipPath = 'inset(35% 0 0 0)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { full.style.clipPath = cut; }); });
    }
    return h('span', { class: 'bottle', role: 'img', 'aria-label': 'About ' + Math.round(left * 100) + ' percent left' },
      h('img', { src: 'img/' + slug + '-empty.webp', alt: '', width: 360, height: 640, decoding: 'async' }), full);
  }
  function tabs(list, current, pick, label) {
    return h('div', { class: 'tabs', role: 'tablist', 'aria-label': label || 'Sections' }, list.map(function (t) {
      return h('button', { type: 'button', role: 'tab', id: 'tab-' + t[0], 'aria-selected': String(t[0] === current), onclick: function () { pick(t[0]); } }, t[1]);
    }));
  }
  function seg(list, current, pick, label) {
    return h('div', { class: 'seg', role: 'group', 'aria-label': label }, list.map(function (x) {
      return h('button', { type: 'button', 'aria-pressed': String(x[0] === current), onclick: function () { pick(x[0]); } }, x[1]);
    }));
  }
  /* A small "i" that opens one line of explanation. */
  function info(text) {
    var note = h('span', { class: 'info-note', role: 'note', hidden: true }, text);
    var btn = h('button', { type: 'button', class: 'info-btn', 'aria-expanded': 'false', 'aria-label': 'What is this?',
      onclick: function () { note.hidden = !note.hidden; btn.setAttribute('aria-expanded', String(!note.hidden)); } }, h('span', {}, 'i'));
    return h('span', { class: 'info' }, btn, note);
  }
  function greeting(now) { var x = now.getHours(); return x < 12 ? 'Good morning' : x < 17 ? 'Good afternoon' : 'Good evening'; }
  function wa(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }
  function bubble(kids, time) { return h('div', { class: 'msg' }, h('p', {}, kids), h('time', {}, time)); }
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4000);
  }
  root.ui = { h: h, put: put, icon: icon, crest: crest, count: count, bottle: bottle, days: days, wa: wa, bubble: bubble, reduced: reduced, seg: seg,
    rupees: function (paise) { return money.format(paise / 100); }, num: function (n) { return num.format(n); },
    date: date, tabs: tabs, info: info, greeting: greeting, toast: toast, views: {} };
})(window);
