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
    next: 'm9 5 7 7-7 7', check: 'm5 12.500 4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14'
  };
  function icon(name) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONS[name]); s.appendChild(p);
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
  root.ui = { h: h, put: put, icon: icon, count: count, bottle: bottle, days: days, wa: wa, bubble: bubble, reduced: reduced, seg: seg,
    rupees: function (paise) { return money.format(paise / 100); }, num: function (n) { return num.format(n); },
    date: date, tabs: tabs, info: info, greeting: greeting, toast: toast, views: {} };
})(window);
