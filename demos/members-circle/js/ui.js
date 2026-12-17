/* Small DOM helpers. Text is always set as text, never as HTML. */
(function (root) {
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
    Array.prototype.slice.call(arguments, 2).flat(3).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    });
    return el;
  }
  var money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  var num = new Intl.NumberFormat('en-IN');
  function date(iso, withTime) {
    var o = withTime ? { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    return new Date(iso).toLocaleString('en-IN', o);
  }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /* Digit columns that tick from the old value to the new one. */
  function odometer(value, from) {
    var text = num.format(value), old = num.format(from === undefined ? value : from).padStart(text.length, ' ').slice(-text.length);
    var box = h('span', { class: 'odo' }, h('span', { class: 'sr' }, text));
    var cols = [];
    text.split('').forEach(function (ch, i) {
      if (!/\d/.test(ch)) { box.appendChild(h('span', { 'aria-hidden': 'true' }, ch)); return; }
      var col = h('span', { class: 'odo-col' }, '0123456789'.split('').map(function (d) { return h('span', {}, d); }));
      col.style.transform = 'translateY(' + -(/\d/.test(old[i]) ? +old[i] : 0) + 'em)';
      cols.push([col, +ch]);
      box.appendChild(h('span', { class: 'odo-win', 'aria-hidden': 'true' }, col));
    });
    function settle() { cols.forEach(function (c) { c[0].style.transform = 'translateY(' + -c[1] + 'em)'; }); }
    if (reduced() || from === undefined || from === value) settle();
    else setTimeout(settle, 60);
    return box;
  }
  /* A five-petal hibiscus. `open` petals are in bloom; `fresh` unfurls the newest one. Built from fixed numbers only. */
  function flower(open, fresh) {
    var petal = 'M100 100C70 84 46 54 62 30C72 15 90 19 100 30C110 19 128 15 138 30C154 54 130 84 100 100Z';
    var leaf = 'M100 100C60 112 20 96 -4 66C36 52 78 66 100 100Z';
    var petals = [0, 1, 2, 3, 4].map(function (i) {
      var cls = 'petal' + (i < open ? ' open' : '') + (fresh && i === open - 1 ? ' new' : '');
      return '<g transform="rotate(' + i * 72 + ' 100 100)"><g class="' + cls + '"><path d="' + petal + '"/><path class="vein" d="M100 88V46M100 80C92 70 86 62 80 52M100 80C108 70 114 62 120 52"/></g></g>';
    }).join('');
    var box = document.createElement('span');
    box.innerHTML = '<svg class="flower' + (open >= 5 ? ' full' : '') + '" viewBox="0 0 200 200" aria-hidden="true">' +
      '<path class="leaf" transform="rotate(-37 100 100)" d="' + leaf + '"/><path class="leaf" transform="rotate(179 100 100)" d="' + leaf + '"/>' +
      petals + '<circle class="heart" cx="100" cy="100" r="11"/><path class="stamen" d="M100 100Q118 82 128 62"/>' +
      '<g class="pollen"><circle cx="129" cy="60" r="5"/><circle cx="120" cy="62" r="3.5"/><circle cx="133" cy="70" r="3.5"/><circle cx="124" cy="72" r="3"/></g></svg>';
    return box.firstChild;
  }
  function badge(tier) { return h('span', { class: 'badge badge-' + tier.toLowerCase() }, tier); }
  function tabs(list, current, pick) {
    return h('div', { class: 'tabs', role: 'tablist' }, list.map(function (t) {
      return h('button', { type: 'button', role: 'tab', id: 'tab-' + t[0], 'aria-selected': String(t[0] === current), onclick: function () { pick(t[0]); } }, t[1]);
    }));
  }
  function greeting(now) { var h24 = now.getHours(); return h24 < 12 ? 'Good morning' : h24 < 17 ? 'Good afternoon' : 'Good evening'; }
  /* A small "i" button that reveals a one-line explanation. Keeps the dashboard uncluttered. */
  function info(text) {
    var note = h('span', { class: 'info-note', role: 'note', hidden: true }, text);
    var btn = h('button', { type: 'button', class: 'info-btn', 'aria-expanded': 'false', 'aria-label': 'What is this?',
      onclick: function () { var open = note.hidden; note.hidden = !open; btn.setAttribute('aria-expanded', String(open)); } }, 'i');
    return h('span', { class: 'info' }, btn, note);
  }
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4000);
  }
  root.ui = { h: h, rupees: function (paise) { return money.format(paise / 100); }, num: function (n) { return num.format(n); },
    date: date, odometer: odometer, flower: flower, badge: badge, tabs: tabs, greeting: greeting, toast: toast, info: info, views: {} };
})(window);
