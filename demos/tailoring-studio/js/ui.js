/* Small view helpers and reusable pieces. They return HTML strings; app.js puts them on screen. */
(function () {
  var TS = window.TS;
  var S = TS.store, P = TS.can;

  TS.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var esc = TS.esc;
  var nf = new Intl.NumberFormat('en-IN');
  TS.inr = function (n) { return '₹' + nf.format(Math.round(n)); };
  TS.pad = function (n) { return n < 10 ? '0' + n : String(n); };
  TS.fmtDate = function (v) {
    var d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
    var o = { day: 'numeric', month: 'short' };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleDateString('en-IN', o);
  };
  TS.fmtDT = function (v) {
    var d = new Date(v);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' +
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  };
  TS.ago = function (v) {
    var m = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60);
    if (h < 24) return h + ' h ago';
    var d = Math.round(h / 24);
    return d + ' day' + (d > 1 ? 's' : '') + ' ago';
  };
  TS.first = function (name) { return String(name).split(' ')[0]; };
  TS.roleLabel = function (r) { return r === 'owner' ? 'Owner' : r === 'manager' ? 'Manager' : 'Tailor'; };

  /* One drawn icon set: 24 grid, 1.75 stroke, square ends. */
  var I = {
    today: '<path d="M3 7h18v10H3z"/><path d="M7 7v4M11 7v6M15 7v4M19 7v6"/>',
    orders: '<path d="M4 4h8l8 8-8 8-8-8z"/><path d="M8.5 8.5h.01"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    track: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    undo: '<path d="M9 5L4 10l5 5"/><path d="M4 10h9a6 6 0 010 12h-2"/>',
    jump: '<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"/>',
    logout: '<path d="M10 4H4v16h6"/><path d="M15 8l5 4-5 4M20 12H9"/>',
    copy: '<path d="M9 9h11v11H9z"/><path d="M5 15V4h11"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    scissors: '<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M8 8l12 9M8 16L20 7"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    board: '<path d="M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z"/>',
    select: '<path d="M4 4h16v16H4z"/><path d="M8 12l3 3 5-6"/>',
    lock: '<path d="M5 11h14v9H5z"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  TS.icon = function (name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">' + (I[name] || '') + '</svg>';
  };

  TS.logo = function () {
    return '<svg class="logo" viewBox="0 0 34 14" width="34" height="14" aria-hidden="true" focusable="false"><ellipse cx="4" cy="7" rx="2.2" ry="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7h4M15 7h4M22 7h4M29 7h4" stroke="currentColor" stroke-width="1.8"/></svg>';
  };

  /* A pocket tape measure: eleven ticks, one per stage, a long mark every fifth. */
  TS.miniRuler = function (stage) {
    var h = '<span class="mini" aria-hidden="true">';
    for (var s = 1; s <= 11; s++) {
      h += '<i class="' + (s < stage ? 'on' : s === stage ? 'cur' : '') + (s % 5 === 1 ? ' tall' : '') + '"></i>';
    }
    return h + '</span>';
  };

  /* Tally marks, grouped in fives. */
  TS.tally = function (n) {
    if (!n) return '';
    var shown = Math.min(n, 25), x = 2, out = '', i;
    for (i = 0; i < shown; i++) {
      var pos = i % 5;
      if (pos < 4) { out += '<path d="M' + x + ' 2v16"/>'; x += 5; }
      else { out += '<path d="M' + (x - 21) + ' 15L' + (x + 1) + ' 5"/>'; x += 9; }
    }
    if (n > shown) out += '<path d="M' + (x + 2) + ' 10h6M' + (x + 5) + ' 7v6"/>';
    var w = x + (n > shown ? 12 : 2);
    return '<svg class="tally" viewBox="0 0 ' + w + ' 20" width="' + w + '" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="butt" aria-hidden="true" focusable="false">' + out + '</svg>';
  };

  TS.badges = function (o, u) {
    var h = '';
    if (S.isPending(o)) h += '<span class="badge">Cutting pending</span>';
    var late = S.daysLate(o);
    if (late > 0) h += '<span class="badge badge-solid">Overdue ' + late + ' d</span>';
    if (P.price(u) && S.hasBalanceDue(o)) h += '<span class="badge badge-solid">' + TS.inr(S.balance(o)) + ' due</span>';
    return h;
  };

  /* A bolt-end ticket: stub with the stage number, perforation, then the order. */
  TS.tagHTML = function (o, u, ctx) {
    ctx = ctx || {};
    var next = P.nextStage(o), canMove = next && P.moveTo(u, o, next);
    var nm = canMove ? S.stageName(next) : '';
    var cls = 'tag' + (ctx.open ? ' is-open' : '') + (ctx.selected ? ' is-picked' : '');
    var h = '<li class="swipe' + (ctx.compact ? ' compact' : '') + '" data-id="' + o.id + '"' + (canMove ? ' data-next="' + next + '"' : '') + '>';
    if (canMove) h += '<div class="swipe-under" aria-hidden="true"><span>Move to ' + esc(nm) + '</span>' + TS.icon('arrow') + '</div>';
    h += '<div class="' + cls + '">';
    if (ctx.select) {
      h += '<label class="pick"><input type="checkbox" data-act="pick" data-id="' + o.id + '"' + (ctx.selected ? ' checked' : '') + '><span class="sr">Select ' + esc(o.code) + '</span><span class="box" aria-hidden="true">' + TS.icon('check') + '</span></label>';
    }
    h += '<a class="tag-main" href="#/orders/' + o.code + '"' + (ctx.open ? ' aria-current="true"' : '') + '>';
    h += '<span class="stub"><b class="stg">' + TS.pad(o.stage) + '</b></span>';
    h += '<span class="tbody">';
    h += '<span class="l1"><strong class="who">' + esc(TS.first(o.customer.name)) + '</strong><span class="code">' + esc(o.code) + '</span></span>';
    h += '<span class="l2">' + esc(o.garment) + ' · ' + esc(o.fabric.name) + '</span>';
    h += '<span class="l3"><span class="sname">' + esc(S.stageName(o.stage)) + '</span><span class="due">Due ' + TS.fmtDate(o.due) + '</span></span>';
    var b = TS.badges(o, u);
    if (b) h += '<span class="l4">' + b + '</span>';
    h += TS.miniRuler(o.stage);
    h += '</span></a></div></li>';
    return h;
  };

  /* The stage tape: a thread that stitches itself from stage to stage. */
  TS.tapeHTML = function (o, u, jump, lastMove) {
    var times = S.stageTimes(o), canJump = P.jump(u);
    var inJump = canJump && jump && jump.id === o.id;
    var h = '<ol class="tape' + (inJump ? ' is-jump' : '') + '">';
    for (var s = 1; s <= 11; s++) {
      var st = s === o.stage ? 'cur' : times[s] ? 'done' : s < o.stage ? 'skip' : 'todo';
      var thread = s < o.stage ? ' thread-on' : '';
      var fresh = lastMove && lastMove.id === o.id && lastMove.to > lastMove.from && s >= lastMove.from && s < lastMove.to ? ' fresh' : '';
      var name = esc(S.stageName(s));
      var meta = st === 'cur' ? 'Now' + (times[s] ? ' · since ' + TS.fmtDT(times[s]) : '')
        : st === 'done' ? TS.fmtDT(times[s]) : st === 'skip' ? 'Not needed' : s === P.nextStage(o) ? 'Next' : '';
      var inner = '<span class="notch">' + TS.pad(s) + '</span><span class="tname"><span class="tn">' + name + '</span>' + (meta ? '<span class="tm">' + meta + '</span>' : '') + '</span>';
      h += '<li class="st ' + st + thread + fresh + (jump && jump.to === s ? ' is-target' : '') + '">';
      if (inJump && s !== o.stage) {
        h += '<button type="button" class="st-btn" data-act="jump-pick" data-stage="' + s + '" aria-label="Jump to ' + name + '">' + inner + '</button>';
      } else {
        h += '<div class="st-btn">' + inner + '</div>';
      }
      if (inJump && jump.to === s) {
        var dir = s < o.stage ? 'back' : 'ahead';
        h += '<div class="jump-panel"><p class="jp-title">Jump ' + dir + ' to ' + name + '. Why?</p><div class="chips" role="radiogroup" aria-label="Reason for jump">';
        TS.JUMP_REASONS.forEach(function (r) {
          h += '<label class="chip"><input type="radio" name="jr" value="' + esc(r) + '"' + (jump.reason === r ? ' checked' : '') + ' data-act="jump-reason"><span>' + esc(r) + '</span></label>';
        });
        h += '</div><label class="field"><span class="fl">Note (optional)</span><input class="in" type="text" data-act="jump-note" value="' + esc(jump.note || '') + '" maxlength="120" autocomplete="off"></label>';
        h += '<div class="row"><button type="button" class="btn btn-primary" data-act="jump-go"' + (jump.reason ? '' : ' disabled') + '>Jump to ' + name + '</button><button type="button" class="btn" data-act="jump-cancel">Cancel</button></div></div>';
      }
      h += '</li>';
    }
    return h + '</ol>';
  };

  /* Toasts: one line, optional Undo, a thread that runs out. */
  TS.toast = function (opt) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var ms = opt.ms || 5000;
    var bar = document.querySelector('.d-move') || document.querySelector('.nav') || document.querySelector('.nfoot');
    var off = bar && bar.offsetParent !== null ? bar.getBoundingClientRect().height : 0;
    box.style.setProperty('--tb', (off + 12) + 'px');
    var el = document.createElement('div');
    el.className = 'toast' + (opt.tone ? ' toast-' + opt.tone : '');
    el.innerHTML = '<span class="tt">' + esc(opt.text) + '</span>' +
      (opt.action ? '<button type="button" class="tbtn">' + esc(opt.action.label) + '</button>' : '') +
      '<span class="tthread" style="animation-duration:' + ms + 'ms"></span>';
    box.appendChild(el);
    while (box.children.length > 2) box.removeChild(box.firstChild);
    var gone = false;
    function close() { if (gone) return; gone = true; el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200); }
    if (opt.action) el.querySelector('.tbtn').addEventListener('click', function () { opt.action.fn(); close(); });
    setTimeout(close, ms);
    return { close: close };
  };
})();
