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
  var money2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });
  var num = new Intl.NumberFormat('en-IN');
  function date(iso, withTime) {
    var o = withTime ? { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    return new Date(iso).toLocaleString('en-IN', o);
  }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /* Digit columns that roll from the old value to the new one. */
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
  function badge(tier) { return h('span', { class: 'badge badge-' + tier.toLowerCase() }, tier); }
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 5000);
  }
  root.ui = { h: h, rupees: function (paise) { return money.format(paise / 100); }, inr: function (n) { return money2.format(n); },
    num: function (n) { return num.format(n); }, date: date, odometer: odometer, badge: badge, toast: toast, views: {} };
})(window);
