/* Screens, routing, events. Layout changes are done by CSS container queries, so a fold or unfold never reloads anything. */
(function () {
  var TS = window.TS, S = TS.store, P = TS.can, esc = TS.esc, icon = TS.icon;
  var app = document.getElementById('app');
  var screen = document.getElementById('screen');
  var PRE = TS.PREFIX;

  var ui = {
    mode: null, shellUser: null, route: null,
    filter: { q: '', stage: 0, pending: false, overdue: false, balance: false, tailor: '' },
    view: localStorage.getItem(PRE + 'view') || 'auto',
    select: {}, selectMode: false,
    jump: null, override: null, lastMove: null,
    draft: null, step: 0, errors: {},
    loginUser: null, pin: '', pinMsg: '', size: 'phone', wide: false, desk: false, suppress: false
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function route() {
    var h = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
    return { name: h[0] || 'today', arg: decodeURIComponent(h[1] || '') };
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    var theme = t || localStorage.getItem(PRE + 'theme') || 'light';
    document.documentElement.dataset.theme = theme;
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', theme === 'dark' ? '#0b0b0b' : '#ffffff');
  }
  function toggleTheme() {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(PRE + 'theme', t); applyTheme(t);
    $$('[data-act=theme]').forEach(function (b) { b.innerHTML = themeIcon(); b.setAttribute('aria-label', themeLabel()); });
  }
  function themeIcon() { return icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'); }
  function themeLabel() { return document.documentElement.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'; }

  /* ---------- shell ---------- */
  function navItems(u) {
    var n = [['today', 'Today', 'Today', 'today'], ['orders', 'Orders', 'Orders', 'orders']];
    if (P.create(u)) n.push(['new', 'New', 'New order', 'plus']);
    if (P.manage(u)) n.push(['track', 'Track', 'Customer view', 'track']);
    if (P.settings(u)) n.push(['settings', 'Settings', 'Settings', 'settings']);
    return n;
  }
  function brandHTML(cls) {
    return '<a class="brand ' + cls + '" href="#/today">' + TS.logo() + '<span class="bn">' + esc(S.config().brand) + '</span></a>';
  }
  function mountShell(u) {
    ui.mode = 'shell'; ui.shellUser = u.id;
    var items = navItems(u).map(function (i) {
      return '<a class="nav-i" href="#/' + i[0] + '" data-nav="' + i[0] + '">' + icon(i[3]) + '<span class="s">' + i[1] + '</span><span class="l">' + i[2] + '</span></a>';
    }).join('');
    screen.innerHTML =
      '<div class="shell">' +
      '<header class="topbar">' + brandHTML('brand-top') +
      '<span class="who-chip"><b>' + esc(TS.first(u.name)) + '</b><i>' + TS.roleLabel(u.role) + '</i></span>' +
      '<button type="button" class="icon-btn" data-act="theme" aria-label="' + themeLabel() + '">' + themeIcon() + '</button>' +
      '<button type="button" class="icon-btn" data-act="logout" aria-label="Sign out">' + icon('logout') + '</button></header>' +
      '<nav class="nav" aria-label="Main">' + brandHTML('brand-side') + '<div class="nav-list">' + items + '</div></nav>' +
      '<main id="main" tabindex="-1"></main></div>';
  }
  function updateNav(r) {
    $$('.nav-i').forEach(function (a) {
      var on = a.dataset.nav === r.name;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- render ---------- */
  var queued = false;
  function renderSoon() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; render(); });
  }
  S.subscribe(function (info) {
    if (info.type === 'config' || info.type === 'staff') {
      var b = $$('.bn'); b.forEach(function (n) { n.textContent = S.config().brand; });
      if (route().name === 'settings') return;
    }
    renderSoon();
  });
  TS.auth.onLock(function () { ui.loginUser = null; ui.mode = null; render(); });

  function render() {
    var r = route();
    if (r.name === 'track') return renderTrack(r);
    var u = TS.auth.user();
    if (!u) return renderLogin();
    if (ui.mode !== 'shell' || ui.shellUser !== u.id) mountShell(u);
    if ((r.name === 'settings' && !P.settings(u)) || (r.name === 'new' && !P.create(u)) ||
      ['today', 'orders', 'new', 'settings'].indexOf(r.name) < 0) { go('#/today'); return; }
    updateNav(r);
    var main = $('#main');
    if (ui.route !== r.name && main.dataset.screen !== r.name) { main.dataset.screen = ''; }
    if (r.name === 'today') { main.dataset.screen = 'today'; main.innerHTML = todayHTML(u); document.title = 'Today · ' + S.config().brand; }
    else if (r.name === 'orders') ordersMount(u, r);
    else if (r.name === 'new') { main.dataset.screen = 'new'; renderNew(u); }
    else if (r.name === 'settings') { if (main.dataset.screen !== 'settings') { main.dataset.screen = 'settings'; main.innerHTML = settingsHTML(u); } document.title = 'Settings · ' + S.config().brand; }
    if (ui.route !== r.name) { main.scrollTop = 0; }
    ui.route = r.name;
  }

  /* ---------- Today ---------- */
  function todayHTML(u) {
    var orders = S.visible(u), cfg = S.config();
    var counts = {}, s;
    for (s = 1; s <= 11; s++) counts[s] = 0;
    orders.forEach(function (o) { counts[o.stage]++; });
    var pend = orders.filter(S.isPending).length, over = orders.filter(S.isOverdue).length;
    var bal = orders.filter(S.hasBalanceDue), balSum = bal.reduce(function (a, o) { return a + S.balance(o); }, 0);
    var d = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    var h = '<section class="today"><header class="pagehead"><h1>' + (u.role === 'tailor' ? 'My work' : 'Today') + '</h1><p class="sub">' + d + '</p></header><div class="today-grid">';
    h += '<section class="t-stages" aria-labelledby="hs"><h2 id="hs">Where every order is</h2><ol class="ruler">';
    for (s = 1; s <= 11; s++) {
      h += '<li><button type="button" class="rrow' + (counts[s] ? '' : ' empty') + '" data-act="go-stage" data-stage="' + s + '"><b class="rn">' + TS.pad(s) + '</b><span class="rname">' + esc(S.stageName(s)) + '</span>' + TS.tally(counts[s]) + '<span class="rc">' + counts[s] + '</span></button></li>';
    }
    h += '</ol></section><div class="t-side">';
    h += '<section aria-labelledby="ha"><h2 id="ha">Needs attention</h2><ul class="att">';
    var any = false;
    if (pend && u.role !== 'tailor') {
      any = true;
      var overBy = pend - cfg.capacity;
      h += '<li class="att-i' + (overBy > 0 ? ' warn' : '') + '">' + icon('scissors') + '<div><p class="at">' + pend + ' fabric' + (pend > 1 ? 's' : '') + ' waiting to be cut</p><p class="as">' +
        (overBy > 0 ? 'Over the limit of ' + cfg.capacity + ' by ' + overBy + '. You can still add orders.' : 'Limit is ' + cfg.capacity + '. ' + (cfg.capacity - pend) + ' to spare.') + '</p></div><button type="button" class="btn btn-sm" data-act="go-filter" data-f="pending">Show</button></li>';
    }
    if (over) { any = true; h += '<li class="att-i">' + icon('alert') + '<div><p class="at">' + over + ' order' + (over > 1 ? 's' : '') + ' past the due date</p><p class="as">Still not delivered.</p></div><button type="button" class="btn btn-sm" data-act="go-filter" data-f="overdue">Show</button></li>'; }
    if (bal.length && P.price(u)) { any = true; h += '<li class="att-i">' + icon('chat') + '<div><p class="at">' + bal.length + ' delivered with balance due</p><p class="as">' + TS.inr(balSum) + ' to collect.</p></div><button type="button" class="btn btn-sm" data-act="go-filter" data-f="balance">Show</button></li>'; }
    if (!any) h += '<li class="att-i quiet"><div><p class="at">Nothing needs attention.</p></div></li>';
    h += '</ul></section>';
    var ev = [];
    orders.forEach(function (o) { o.history.forEach(function (e) { if (e.kind === 'move' || e.kind === 'jump' || e.kind === 'undo') ev.push({ o: o, e: e }); }); });
    ev.sort(function (a, b) { return new Date(b.e.at) - new Date(a.e.at); });
    h += '<section aria-labelledby="hr"><h2 id="hr">Recent moves</h2><ul class="recent">';
    ev.slice(0, 6).forEach(function (x) {
      var p = S.person(x.e.by), verb = x.e.kind === 'undo' ? 'undid a move on' : x.e.kind === 'jump' ? 'jumped' : 'moved';
      h += '<li><a href="#/orders/' + x.o.code + '"><span class="code">' + x.o.code + '</span><span class="rt">' + esc(p ? TS.first(p.name) : 'Someone') + ' ' + verb + ' ' + (x.e.kind === 'undo' ? '' : 'to ') + '<b>' + esc(S.stageName(x.e.to)) + '</b></span><time>' + TS.ago(x.e.at) + '</time></a></li>';
    });
    h += '</ul></section></div></div></section>';
    return h;
  }

  /* ---------- Orders ---------- */
  function filtered(u) {
    var f = ui.filter, q = f.q.trim().toLowerCase();
    return S.visible(u).filter(function (o) {
      if (f.stage && o.stage !== f.stage) return false;
      if (f.pending && !S.isPending(o)) return false;
      if (f.overdue && !S.isOverdue(o)) return false;
      if (f.balance && !S.hasBalanceDue(o)) return false;
      if (f.tailor === 'none' ? o.tailorId : (f.tailor && o.tailorId !== f.tailor)) return false;
      if (q && (o.code + ' ' + o.customer.name + ' ' + o.garment + ' ' + o.fabric.name).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      if ((a.stage === 11) !== (b.stage === 11)) return a.stage === 11 ? 1 : -1;
      return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
    });
  }
  function resolvedView() { return ui.wide && (ui.view === 'board' || ui.view === 'auto') ? 'board' : 'list'; }

  function ordersMount(u, r) {
    var main = $('#main');
    if (main.dataset.screen !== 'orders') {
      main.dataset.screen = 'orders';
      main.innerHTML = '<section class="orders" id="orders"><div class="pane-list"><div class="toolbar" id="otool"></div><div class="olist" id="olist"></div><div class="obar" id="obar"></div></div><div class="pane-detail" id="odetail"></div></section>';
    }
    var o = r.arg ? S.byCode(r.arg) : null;
    if (o && !P.see(u, o)) o = null;
    ui.open = o;
    if (!o || (ui.jump && ui.jump.id !== o.id)) ui.jump = null;
    if (!o || (ui.override && ui.override.id !== o.id)) ui.override = null;
    var el = $('#orders');
    el.dataset.sel = o ? '1' : '0';
    el.dataset.mode = resolvedView();
    document.title = (o ? o.code + ' · ' : 'Orders · ') + S.config().brand;
    renderToolbar(u); renderList(u); renderDetail(u);
  }

  function renderToolbar(u) {
    var f = ui.filter, all = S.visible(u);
    var cp = all.filter(S.isPending).length, co = all.filter(S.isOverdue).length, cb = all.filter(S.hasBalanceDue).length;
    var h = '<div class="search">' + icon('search') + '<label class="sr" for="q">Search orders</label><input id="q" type="search" placeholder="Search orders" value="' + esc(f.q) + '" autocomplete="off" enterkeyhint="search"></div>';
    h += '<div class="filters" role="group" aria-label="Filters">';
    if (u.role !== 'tailor') h += '<button type="button" class="fchip" aria-pressed="' + f.pending + '" data-act="f-pending">' + icon('scissors') + 'Cutting pending <b>' + cp + '</b></button>';
    h += '<button type="button" class="fchip" aria-pressed="' + f.overdue + '" data-act="f-overdue">Overdue <b>' + co + '</b></button>';
    if (P.price(u)) h += '<button type="button" class="fchip" aria-pressed="' + f.balance + '" data-act="f-balance">Balance due <b>' + cb + '</b></button>';
    h += '</div><div class="selects"><label class="sel"><span class="fl">Stage</span><select id="fs"><option value="0">All stages</option>';
    for (var s = 1; s <= 11; s++) h += '<option value="' + s + '"' + (f.stage === s ? ' selected' : '') + '>' + TS.pad(s) + ' ' + esc(S.stageName(s)) + '</option>';
    h += '</select></label>';
    if (P.manage(u)) {
      h += '<label class="sel"><span class="fl">Tailor</span><select id="ft"><option value="">Everyone</option><option value="none"' + (f.tailor === 'none' ? ' selected' : '') + '>Unassigned</option>';
      S.tailors().forEach(function (t) { h += '<option value="' + t.id + '"' + (f.tailor === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; });
      h += '</select></label>';
    }
    h += '</div><div class="tools"><p class="count" id="ocount" aria-live="polite"></p><span class="tools-r">';
    if (ui.wide) {
      var v = resolvedView();
      h += '<span class="seg" role="group" aria-label="View"><button type="button" aria-pressed="' + (v === 'board') + '" data-act="view-board">' + icon('board') + '<span>Board</span></button><button type="button" aria-pressed="' + (v === 'list') + '" data-act="view-list">' + icon('list') + '<span>List</span></button></span>';
    }
    if (ui.desk && P.multi(u)) h += '<button type="button" class="btn btn-sm" aria-pressed="' + ui.selectMode + '" data-act="sel-toggle">' + icon('select') + (ui.selectMode ? 'Done' : 'Select') + '</button>';
    h += '</span></div>';
    $('#otool').innerHTML = h;
  }

  function renderList(u) {
    var box = $('#olist'), top = box.scrollTop, left = box.scrollLeft;
    var list = filtered(u), mode = resolvedView();
    $('#orders').dataset.mode = mode;
    var openId = ui.open && ui.open.id;
    var sel = ui.selectMode && ui.desk;
    var h = '';
    if (mode === 'board') {
      h = '<div class="board">';
      for (var s = 1; s <= 11; s++) {
        var col = list.filter(function (o) { return o.stage === s; });
        h += '<section class="col" aria-label="' + esc(S.stageName(s)) + '"><h3 class="colhead"><b>' + TS.pad(s) + '</b><span>' + esc(S.stageName(s)) + '</span><i>' + col.length + '</i></h3><ul class="tags compact">';
        col.forEach(function (o) { h += TS.tagHTML(o, u, { open: o.id === openId, compact: true, select: sel, selected: !!ui.select[o.id] }); });
        h += '</ul></section>';
      }
      h += '</div>';
    } else if (list.length) {
      h = '<ul class="tags">';
      list.forEach(function (o) { h += TS.tagHTML(o, u, { open: o.id === openId, select: sel, selected: !!ui.select[o.id] }); });
      h += '</ul>';
    } else {
      h = '<div class="empty"><p class="et">No orders match.</p><p>Clear a filter or search for something else.</p><button type="button" class="btn" data-act="f-clear">Clear filters</button></div>';
    }
    box.innerHTML = h;
    box.scrollTop = top; box.scrollLeft = left;
    $('#ocount').textContent = list.length + (list.length === 1 ? ' order' : ' orders');
    renderObar(u);
  }
  function renderObar(u) {
    var ids = Object.keys(ui.select).filter(function (k) { return ui.select[k]; });
    var bar = $('#obar');
    if (!ui.selectMode || !ui.desk) { bar.innerHTML = ''; bar.classList.remove('on'); return; }
    bar.classList.add('on');
    bar.innerHTML = '<p>' + ids.length + ' selected</p><button type="button" class="btn btn-primary" data-act="sel-move"' + (ids.length ? '' : ' disabled') + '>Move each one step on ' + icon('arrow') + '</button><button type="button" class="btn" data-act="sel-clear">Clear</button>';
  }

  /* ---------- Order detail ---------- */
  function renderDetail(u) {
    var box = $('#odetail'), o = ui.open;
    var prev = $('.d-scroll', box), top = prev ? prev.scrollTop : 0;
    var sameOrder = prev && box.dataset.id === (o && o.id);
    if (!o) { box.dataset.id = ''; box.innerHTML = '<div class="d-empty"><p class="et">Pick an order</p><p>Its stages, measurements and history open here.</p></div>'; return; }
    box.dataset.id = o.id;
    box.innerHTML = detailHTML(o, u);
    var sc = $('.d-scroll', box);
    if (sameOrder) sc.scrollTop = top;
    if (ui.lastMove) { var lm = ui.lastMove; setTimeout(function () { if (ui.lastMove === lm) ui.lastMove = null; }, 700); }
  }

  function detailHTML(o, u) {
    var manage = P.manage(u), tailor = u.role === 'tailor';
    var next = P.nextStage(o), canMove = next && P.moveTo(u, o, next);
    var alts = P.altStages(o).filter(function (a) { return P.moveTo(u, o, a); });
    var times = S.stageTimes(o), since = times[o.stage];
    var h = '<header class="d-head"><button type="button" class="icon-btn d-back" data-act="back" aria-label="Back to the order list">' + icon('back') + '</button>' +
      '<div class="d-id"><span class="code">' + esc(o.code) + '</span><h1 class="d-name">' + esc(o.customer.name) + '</h1></div>' +
      '<a class="icon-btn" href="#/track/' + o.code + '" aria-label="Open the customer view of ' + esc(o.code) + '">' + icon('track') + '</a>' +
      '<button type="button" class="icon-btn d-close" data-act="close" aria-label="Close this order">' + icon('x') + '</button></header>';
    h += '<div class="d-scroll"><section class="d-now"><p class="d-garment">' + esc(o.garment) + '</p><p class="d-fabric">' + esc(o.fabric.name) + (o.fabric.metres ? ' · ' + o.fabric.metres + ' m' : '') + ' · ' + (o.fabric.source === 'own' ? 'customer\'s own fabric' : 'from our store') + '</p>';
    h += '<div class="nowrow"><b class="bignum">' + TS.pad(o.stage) + '</b><div><p class="nowname">' + esc(S.stageName(o.stage)) + '</p><p class="nowsince">' + (since ? 'Since ' + TS.fmtDT(since) : '') + '</p></div></div>';
    var b = TS.badges(o, u);
    if (b) h += '<div class="l4">' + b + '</div>';
    h += '</section><hr class="seam">';
    h += '<section aria-labelledby="hst"><h2 id="hst">Stages</h2>';
    h += (ui.jump && ui.jump.id === o.id) ? '<p class="hint">Tap the stage to jump to. Every jump is written in the history.</p>' : '';
    h += '<div id="tape">' + TS.tapeHTML(o, u, ui.jump, ui.lastMove) + '</div></section><hr class="seam">';

    h += '<section aria-labelledby="hf"><h2 id="hf">Order</h2><dl class="facts">';
    h += '<div><dt>Due</dt><dd>' + TS.fmtDate(o.due) + (S.daysLate(o) > 0 ? ' · ' + S.daysLate(o) + ' d late' : '') + '</dd></div>';
    if (manage) {
      h += '<div><dt>Tailor</dt><dd><label class="sr" for="asg">Assign tailor</label><select id="asg" class="in-sel" data-act="assign"><option value="">Unassigned</option>';
      S.tailors().forEach(function (t) { h += '<option value="' + t.id + '"' + (o.tailorId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; });
      h += '</select></dd></div>';
      h += '<div><dt>Phone</dt><dd><a class="tel" href="tel:' + esc(o.customer.phone.replace(/\s/g, '')) + '">' + esc(o.customer.phone) + '</a></dd></div>';
    } else {
      var tp = S.person(o.tailorId);
      h += '<div><dt>Tailor</dt><dd>' + esc(tp ? tp.name : 'Not assigned') + '</dd></div>';
    }
    h += '</dl></section>';

    if (P.price(u)) {
      var bal = S.balance(o);
      h += '<hr class="seam"><section aria-labelledby="hm"><h2 id="hm">Money</h2><dl class="money"><div><dt>Price</dt><dd>' + TS.inr(o.price) + '</dd></div><div><dt>Advance</dt><dd>' + TS.inr(o.advance) + '</dd></div>' +
        (o.paid ? '<div><dt>Paid since</dt><dd>' + TS.inr(o.paid) + '</dd></div>' : '') + '<div class="bal"><dt>Balance</dt><dd>' + TS.inr(bal) + '</dd></div></dl>';
      if (bal > 0) {
        h += '<form class="payform" data-act="pay-form"><label class="field"><span class="fl">Record a payment (₹)</span><span class="inline"><input class="in" id="payamt" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="' + bal + '" autocomplete="off"><button type="submit" class="btn">Add</button></span></label></form>';
      }
      h += '</section>';
    }

    h += '<hr class="seam"><section aria-labelledby="hme"><h2 id="hme">Measurements <span class="unit">inches</span></h2><dl class="meas">';
    var keys = Object.keys(o.measurements);
    if (keys.length) keys.forEach(function (k) { h += '<div><dt>' + esc(k) + '</dt><dd>' + esc(o.measurements[k]) + '</dd></div>'; });
    else h += '<div class="none">None taken yet.</div>';
    h += '</dl></section>';

    h += '<hr class="seam"><section aria-labelledby="hn"><h2 id="hn">Notes</h2><ul class="notes">';
    if (!o.notes.length) h += '<li class="none">No notes yet.</li>';
    o.notes.forEach(function (n) { var p = S.person(n.by); h += '<li><p>' + esc(n.text) + '</p><span class="meta">' + esc(p ? TS.first(p.name) : '') + ' · ' + TS.fmtDT(n.at) + '</span></li>'; });
    h += '</ul><form class="noteform" data-act="note-form"><label class="field"><span class="fl">Add a note</span><span class="inline"><input class="in" id="newnote" type="text" maxlength="200" autocomplete="off"><button type="submit" class="btn">Add</button></span></label></form></section>';

    h += '<hr class="seam"><section aria-labelledby="hh"><h2 id="hh">History</h2><ol class="hist">';
    var undoable = P.undoEntry(o);
    o.history.slice().reverse().forEach(function (e) {
      var p = S.person(e.by), who = esc(p ? TS.first(p.name) : '');
      var text, tag = '';
      if (e.kind === 'created') text = 'Order created at <b>' + esc(S.stageName(e.to)) + '</b>';
      else if (e.kind === 'payment' || e.kind === 'assign') text = esc(e.note);
      else if (e.kind === 'undo') text = 'Undid a move: back to <b>' + esc(S.stageName(e.to)) + '</b>';
      else text = esc(S.stageName(e.from)) + ' → <b>' + esc(S.stageName(e.to)) + '</b>';
      if (e.kind === 'jump') tag = '<span class="badge">Jump</span>';
      h += '<li class="' + (e.undone ? 'undone' : '') + '"><div class="hl">' + tag + '<span class="ht">' + text + '</span></div><span class="meta">' + who + ' · ' + TS.fmtDT(e.at) + '</span>' +
        ((e.kind === 'jump' || (e.kind === 'move' && e.note)) && e.note ? '<span class="reason">' + esc(e.note) + '</span>' : '') +
        (undoable && e.id === undoable.id && P.undo(u, o) ? '<button type="button" class="btn btn-sm" data-act="undo">' + icon('undo') + 'Undo this move</button>' : '') + '</li>';
    });
    h += '</ol></section></div>';

    /* Footer: the one thing you do next, always in reach. */
    h += '<footer class="d-move">';
    if (ui.override && ui.override.id === o.id) {
      h += '<div class="override" role="alertdialog" aria-label="Close with balance due"><p class="ot">' + TS.inr(S.balance(o)) + ' is still due on this order.</p><p>Closing needs a short note. It is written in the history.</p>' +
        '<label class="field"><span class="fl">Why close it now?</span><input class="in" id="ovnote" type="text" maxlength="120" autocomplete="off"></label>' +
        '<div class="row"><button type="button" class="btn btn-primary" data-act="override-go">Close order anyway</button><button type="button" class="btn" data-act="override-cancel">Not yet</button></div></div>';
    } else {
      if (canMove) h += '<button type="button" class="btn btn-primary btn-big" data-act="move" data-to="' + next + '"><span>Move to ' + esc(S.stageName(next)) + '</span>' + icon('arrow') + '</button>';
      else h += '<p class="stuck">' + (o.stage === 11 ? 'This order is closed.' : tailor ? 'This order is not at your stage now. You can still add notes.' : '') + '</p>';
      if (alts.length) {
        h += '<div class="row alts">';
        alts.forEach(function (a) { h += '<button type="button" class="btn" data-act="move" data-to="' + a + '">' + (a < o.stage ? 'Back to ' : 'Send to ') + esc(S.stageName(a)) + '</button>'; });
        h += '</div>';
      }
      var jumpBtn = P.jump(u), undoBtn = P.undo(u, o);
      if (jumpBtn || undoBtn) {
        h += '<div class="row small">';
        if (jumpBtn) h += '<button type="button" class="btn" aria-pressed="' + !!(ui.jump && ui.jump.id === o.id) + '" data-act="jump-start">' + icon('jump') + '<span class="lg">Jump to any stage</span><span class="sm">Jump</span></button>';
        if (undoBtn) h += '<button type="button" class="btn" data-act="undo">' + icon('undo') + '<span class="lg">Undo last move</span><span class="sm">Undo</span></button>';
        h += '</div>';
      }
    }
    h += '</footer>';
    return h;
  }

  /* ---------- Moves ---------- */
  function doMove(id, to, opts) {
    var u = TS.auth.user(), o = S.byId(id);
    if (!o) return;
    var res = S.move(id, to, u, opts);
    if (res.needsOverride) {
      ui.override = { id: id, to: to };
      if (!ui.open || ui.open.id !== id) go('#/orders/' + o.code); else render();
      return;
    }
    if (!res.ok) { TS.toast({ text: res.error || 'Could not move this order', tone: 'warn' }); return; }
    ui.lastMove = { id: id, from: res.from, to: res.to };
    ui.override = null; ui.jump = null;
    TS.toast({
      text: TS.first(o.customer.name) + ' · ' + o.code + ' → ' + S.stageName(res.to),
      action: P.undo(u, o) ? { label: 'Undo', fn: function () { doUndo(id); } } : null
    });
  }
  function doUndo(id) {
    var u = TS.auth.user();
    var res = S.undo(id, u);
    if (res.ok) { ui.lastMove = null; TS.toast({ text: res.order.code + ' is back at ' + S.stageName(res.to), ms: 3500 }); }
  }

  /* ---------- New order ---------- */
  var NSTEPS = ['Customer', 'Garment and fabric', 'Measurements', 'Price', 'Due date'];
  function defaults() {
    var d = new Date(Date.now() + 14 * 864e5);
    return { name: '', phone: '', garment: 'Two-piece suit', source: 'store', fabricName: '', metres: '', needsWash: false, measurements: {}, price: '', advance: '', due: d.toISOString().slice(0, 10), tailorId: '', note: '' };
  }
  function renderNew(u) {
    if (!ui.draft) { ui.draft = defaults(); ui.step = 0; ui.errors = {}; }
    var main = $('#main');
    var h = '<section class="neworder"><header class="pagehead"><h1>New order</h1></header><ol class="steps" aria-label="Steps">';
    NSTEPS.forEach(function (n, i) {
      h += '<li class="' + (i < ui.step ? 'done' : i === ui.step ? 'cur' : '') + '"' + (i === ui.step ? ' aria-current="step"' : '') + '><span class="notch">' + (i + 1) + '</span><span class="sn">' + n + '</span></li>';
    });
    h += '</ol><form id="nform" novalidate><h2 class="step-title" tabindex="-1">' + NSTEPS[ui.step] + '</h2>' + stepHTML(ui.step, u) + '</form>';
    h += '<div class="nfoot">';
    if (ui.step > 0) h += '<button type="button" class="btn" data-act="step-back">' + icon('back') + 'Back</button>';
    if (ui.step < NSTEPS.length - 1) h += '<button type="button" class="btn btn-primary btn-big" data-act="step-next"><span>Next: ' + NSTEPS[ui.step + 1] + '</span>' + icon('arrow') + '</button>';
    else h += '<button type="button" class="btn btn-primary btn-big" data-act="create"><span>Create order</span>' + icon('check') + '</button>';
    h += '</div></section>';
    main.innerHTML = h;
    document.title = 'New order · ' + S.config().brand;
  }
  function fieldErr(k) { return ui.errors[k] ? '<p class="err" role="alert">' + esc(ui.errors[k]) + '</p>' : ''; }
  function stepHTML(i, u) {
    var d = ui.draft, h = '';
    if (i === 0) {
      h += '<label class="field"><span class="fl">Customer name</span><input class="in" data-d="name" type="text" value="' + esc(d.name) + '" autocomplete="off" aria-invalid="' + !!ui.errors.name + '"></label>' + fieldErr('name');
      h += '<label class="field"><span class="fl">Phone</span><input class="in" data-d="phone" type="tel" inputmode="tel" value="' + esc(d.phone) + '" autocomplete="off" aria-invalid="' + !!ui.errors.phone + '"></label>' + fieldErr('phone');
    } else if (i === 1) {
      var pend = S.pendingCount(), cap = S.config().capacity;
      h += '<fieldset class="field"><legend class="fl">Garment</legend><div class="chips">';
      Object.keys(TS.GARMENTS).forEach(function (g) { h += '<label class="chip"><input type="radio" name="g" value="' + esc(g) + '" data-d="garment"' + (d.garment === g ? ' checked' : '') + '><span>' + esc(g) + '</span></label>'; });
      h += '</div></fieldset><fieldset class="field"><legend class="fl">Fabric from</legend><div class="chips">' +
        '<label class="chip"><input type="radio" name="src" value="store" data-d="source"' + (d.source === 'store' ? ' checked' : '') + '><span>Our store</span></label>' +
        '<label class="chip"><input type="radio" name="src" value="own" data-d="source"' + (d.source === 'own' ? ' checked' : '') + '><span>Customer\'s own</span></label></div></fieldset>';
      h += '<label class="field"><span class="fl">Fabric name</span><input class="in" data-d="fabricName" type="text" value="' + esc(d.fabricName) + '" placeholder="e.g. Pure wool, charcoal" autocomplete="off"></label>';
      h += '<label class="field"><span class="fl">Metres</span><input class="in" data-d="metres" type="text" inputmode="decimal" value="' + esc(d.metres) + '" placeholder="3.2" autocomplete="off"></label>';
      h += '<label class="check"><input type="checkbox" data-d="needsWash"' + (d.needsWash ? ' checked' : '') + '><span class="cb" aria-hidden="true">' + icon('check') + '</span><span>Fabric goes for washing first</span></label>';
      if (pend >= cap) h += '<p class="soft-warn">' + icon('scissors') + '<span>' + pend + ' fabrics already wait to be cut (limit ' + cap + '). You can still add this order.</span></p>';
    } else if (i === 2) {
      h += '<p class="hint">In inches. Leave blank what you have not measured yet.</p><div class="mgrid">';
      TS.GARMENTS[d.garment].forEach(function (k) {
        h += '<label class="field"><span class="fl">' + esc(k) + '</span><input class="in mono" data-m="' + esc(k) + '" type="text" inputmode="decimal" value="' + esc(d.measurements[k] || '') + '" autocomplete="off"></label>';
      });
      h += '</div>';
    } else if (i === 3) {
      h += '<label class="field"><span class="fl">Price (₹)</span><input class="in mono" data-d="price" type="text" inputmode="numeric" value="' + esc(d.price) + '" autocomplete="off" aria-invalid="' + !!ui.errors.price + '"></label>' + fieldErr('price');
      h += '<label class="field"><span class="fl">Advance taken (₹)</span><input class="in mono" data-d="advance" type="text" inputmode="numeric" value="' + esc(d.advance) + '" autocomplete="off" aria-invalid="' + !!ui.errors.advance + '"></label>' + fieldErr('advance');
      h += '<p class="balline">Balance to collect: <b id="balnew">' + TS.inr(Math.max(0, (Number(d.price) || 0) - (Number(d.advance) || 0))) + '</b></p>';
    } else {
      h += '<label class="field"><span class="fl">Promised date</span><input class="in" data-d="due" type="date" value="' + esc(d.due) + '" aria-invalid="' + !!ui.errors.due + '"></label>' + fieldErr('due');
      h += '<label class="field"><span class="fl">Assign a tailor (optional)</span><select class="in" data-d="tailorId"><option value="">Decide later</option>';
      S.tailors().forEach(function (t) { h += '<option value="' + t.id + '"' + (d.tailorId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; });
      h += '</select></label><label class="field"><span class="fl">Note (optional)</span><input class="in" data-d="note" type="text" maxlength="200" value="' + esc(d.note) + '" autocomplete="off"></label>';
      h += '<dl class="review"><div><dt>Customer</dt><dd>' + esc(d.name) + ' · ' + esc(d.phone) + '</dd></div><div><dt>Garment</dt><dd>' + esc(d.garment) + '</dd></div><div><dt>Fabric</dt><dd>' + esc(d.fabricName || 'To be confirmed') + (d.source === 'own' ? ' (own)' : '') + '</dd></div><div><dt>Starts at</dt><dd>' + esc(S.stageName(d.needsWash ? 1 : 2)) + '</dd></div></dl>';
    }
    return h;
  }
  function validate(step) {
    var d = ui.draft, e = {};
    if (step === 0) {
      if (!d.name.trim()) e.name = 'Enter the customer\'s name.';
      if (d.phone.replace(/\D/g, '').length < 8) e.phone = 'Enter a phone number with at least 8 digits.';
    }
    if (step === 3) {
      if (!(Number(d.price) > 0)) e.price = 'Enter the price in rupees.';
      if (Number(d.advance) > Number(d.price)) e.advance = 'Advance cannot be more than the price.';
    }
    if (step === 4 && !d.due) e.due = 'Pick the promised date.';
    ui.errors = e;
    return !Object.keys(e).length;
  }
  function focusFirstErr() {
    var el = $('[aria-invalid=true]'); if (el) el.focus();
  }

  /* ---------- Settings ---------- */
  function settingsHTML(u) {
    var c = S.config(), h = '<section class="settings"><header class="pagehead"><h1>Settings</h1><p class="sub">Changes save as you type.</p></header>';
    h += '<section aria-labelledby="s1"><h2 id="s1">Studio</h2><div class="sgrid">' +
      '<label class="field"><span class="fl">Name shown in the app</span><input class="in" data-cfg="brand" type="text" value="' + esc(c.brand) + '" maxlength="40"></label>' +
      '<label class="field"><span class="fl">Cutting limit (fabrics waiting)</span><input class="in mono" data-cfg="capacity" type="number" min="1" max="99" value="' + c.capacity + '"></label>' +
      '<label class="field"><span class="fl">Lock after (minutes unused)</span><input class="in mono" data-cfg="lockMinutes" type="number" min="1" max="120" value="' + c.lockMinutes + '"></label>' +
      '<label class="field"><span class="fl">Studio WhatsApp number (digits)</span><input class="in mono" data-cfg="studioPhone" type="text" inputmode="numeric" value="' + esc(c.studioPhone) + '"></label></div></section>';
    h += '<hr class="seam"><section aria-labelledby="s2"><h2 id="s2">Stage names</h2><p class="hint">Rename any stage. Orders keep their place.</p><ol class="snames">';
    for (var s = 1; s <= 11; s++) h += '<li><label><span class="notch">' + TS.pad(s) + '</span><span class="sr">Stage ' + s + ' name</span><input class="in" data-stage-name="' + s + '" type="text" value="' + esc(c.stages[s - 1]) + '" maxlength="32"></label></li>';
    h += '</ol></section><hr class="seam"><section aria-labelledby="s3"><h2 id="s3">Words customers see</h2><details class="fold"><summary>Edit the customer-facing line for each stage</summary><ol class="snames">';
    for (s = 1; s <= 11; s++) h += '<li><label><span class="notch">' + TS.pad(s) + '</span><span class="sr">Customer words for stage ' + s + '</span><input class="in" data-friendly="' + s + '" type="text" value="' + esc(c.friendly[s - 1]) + '" maxlength="60"></label></li>';
    h += '</ol></details></section><hr class="seam"><section aria-labelledby="s4"><h2 id="s4">Staff</h2><p class="hint">Demo sign-in only. PINs are kept in this browser and are not real security.</p><ul class="staff">';
    S.staff().forEach(function (p) {
      h += '<li><label class="field"><span class="fl">' + TS.roleLabel(p.role) + '</span><input class="in" data-staff-name="' + p.id + '" type="text" value="' + esc(p.name) + '" maxlength="40"></label>' +
        '<label class="field pinf"><span class="fl">PIN</span><input class="in mono" data-staff-pin="' + p.id + '" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" value="' + esc(p.pin) + '"></label></li>';
    });
    h += '</ul></section><hr class="seam"><section aria-labelledby="s5"><h2 id="s5">Demo data</h2><p class="hint">Puts the 25 made-up orders back the way they started.</p><div id="resetbox"><button type="button" class="btn" data-act="reset-ask">' + icon('del') + 'Reset demo data</button></div></section></section>';
    return h;
  }

  /* ---------- Login ---------- */
  function renderLogin() {
    ui.mode = 'login'; ui.shellUser = null; ui.route = null;
    var lock = TS.auth.lockedMessage();
    if (lock) ui.pinMsg = lock;
    var cfg = S.config(), h = '<section class="login"><div class="login-art" aria-hidden="true"><div class="la-brand">' + TS.logo() + '<span>' + esc(cfg.brand) + '</span></div><ol class="la-tape">';
    for (var s = 1; s <= 11; s++) h += '<li><b>' + TS.pad(s) + '</b>' + esc(S.stageName(s)) + '</li>';
    h += '</ol></div><div class="login-main"><header class="login-top">' + TS.logo() + '<span>' + esc(cfg.brand) + '</span><button type="button" class="icon-btn" data-act="theme" aria-label="' + themeLabel() + '">' + themeIcon() + '</button></header>';
    if (!ui.loginUser) {
      h += '<h1>Who is signing in?</h1><ul class="people">';
      S.staff().forEach(function (p) {
        h += '<li><button type="button" class="person" data-act="login-pick" data-id="' + p.id + '"><span class="pn">' + esc(p.name) + '</span><span class="pr">' + TS.roleLabel(p.role) + '</span>' + icon('arrow') + '</button></li>';
      });
      h += '</ul>';
      if (ui.pinMsg) h += '<p class="notice" role="status">' + esc(ui.pinMsg) + '</p>';
    } else {
      var p = S.person(ui.loginUser);
      h += '<h1>Hello, ' + esc(TS.first(p.name)) + '</h1><p class="sub">Enter your 4-digit PIN.</p><div class="pin-dots" id="pdots" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="err" id="pmsg" role="alert"></p>' +
        '<div class="keys">';
      '123456789'.split('').forEach(function (k) { h += '<button type="button" class="key" data-act="pin-key" data-k="' + k + '">' + k + '</button>'; });
      h += '<button type="button" class="key key-aux" data-act="login-back" aria-label="Choose another person">' + icon('back') + '</button><button type="button" class="key" data-act="pin-key" data-k="0">0</button><button type="button" class="key key-aux" data-act="pin-del" aria-label="Delete last digit">' + icon('x') + '</button></div>' +
        '<label class="check"><input type="checkbox" id="remember"><span class="cb" aria-hidden="true">' + icon('check') + '</span><span>Keep me signed in on this device</span></label>';
    }
    h += '<p class="demo-note">Demo only. Sign-in runs in this browser and is not real security. A real version needs a backend.</p><p class="demo-note">Demo PINs: Owner 1111 · Manager 2222 · Tailor 3333</p></div></section>';
    screen.innerHTML = h;
    document.title = 'Sign in · ' + cfg.brand;
    if (ui.loginUser) updatePin();
  }
  function updatePin() {
    var dots = $('#pdots'); if (!dots) return;
    $$('i', dots).forEach(function (d, i) { d.className = i < ui.pin.length ? 'on' : ''; });
    $('#pmsg').textContent = ui.pinMsg || '';
  }
  function pinPress(k) {
    if (ui.pin.length >= 4) return;
    ui.pin += k; ui.pinMsg = ''; updatePin();
    if (ui.pin.length === 4) {
      var rem = $('#remember');
      var ok = TS.auth.login(ui.loginUser, ui.pin, rem && rem.checked);
      if (ok) { ui.loginUser = null; ui.pin = ''; ui.pinMsg = ''; ui.mode = null; render(); }
      else { ui.pin = ''; ui.pinMsg = 'That PIN is not right. Try again.'; updatePin(); }
    }
  }

  /* ---------- Customer view (public) ---------- */
  function renderTrack(r) {
    ui.mode = 'track'; ui.shellUser = null; ui.route = 'track';
    var u = TS.auth.user(), cfg = S.config(), o = r.arg ? S.byCode(r.arg) : null;
    var h = '<section class="track"><header class="track-top"><a class="brand" href="' + (u ? '#/today' : '#/track') + '">' + TS.logo() + '<span class="bn">' + esc(cfg.brand) + '</span></a>' +
      (u ? '<a class="btn btn-sm" href="#/orders' + (o ? '/' + o.code : '') + '">' + icon('back') + 'Back to staff view</a>' : '') +
      '<button type="button" class="icon-btn" data-act="theme" aria-label="' + themeLabel() + '">' + themeIcon() + '</button></header>';
    h += '<form class="code-form" data-act="track-form"><label class="field"><span class="fl">Order code</span><span class="inline"><input class="in mono" id="tcode" type="text" value="' + esc(r.arg) + '" placeholder="TS-1001" autocomplete="off" autocapitalize="characters"><button type="submit" class="btn btn-primary">Track</button></span></label></form>';
    if (u && !o && !r.arg) h += '<p class="hint">This is the page a customer sees. Enter a code, or open an order and tap the eye icon.</p>';
    if (r.arg && !o) h += '<p class="notice" role="status">No order found for ' + esc(r.arg) + '. Check the code on your receipt.</p>';
    if (o) {
      var times = S.stageTimes(o);
      h += '<article class="cust"><h1>' + esc(TS.first(o.customer.name)) + ', your ' + esc(o.garment.toLowerCase()) + '</h1>';
      h += '<div class="cust-now"><b class="bignum">' + TS.pad(o.stage) + '</b><p>' + esc(S.friendly(o.stage)) + '</p></div>';
      if (o.stage < 10) h += '<p class="cust-due">Promised for <b>' + TS.fmtDate(o.due) + '</b></p>';
      h += '<ol class="tape cust-tape">';
      for (var s = 1; s <= 11; s++) {
        if (s === 9 && !times[9] && o.stage !== 9) continue;
        var st = s === o.stage ? 'cur' : times[s] ? 'done' : 'todo';
        h += '<li class="st ' + st + (s < o.stage ? ' thread-on' : '') + '"><div class="st-btn"><span class="notch">' + TS.pad(s) + '</span><span class="tname"><span class="tn">' + esc(S.friendly(s)) + '</span>' + (times[s] ? '<span class="tm">' + TS.fmtDate(times[s]) + '</span>' : '') + '</span></div></li>';
      }
      h += '</ol><div class="row"><a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/' + esc(cfg.studioPhone) + '?text=' + encodeURIComponent('Hello, about my order ' + o.code) + '">' + icon('chat') + 'Message the studio</a>' +
        '<button type="button" class="btn" data-act="track-copy" data-code="' + o.code + '">' + icon('copy') + 'Copy link</button></div><p class="ref">Order code <span class="code">' + o.code + '</span></p></article>';
    }
    h += '</section>';
    screen.innerHTML = h;
    document.title = (o ? o.code + ' · ' : 'Track your order · ') + cfg.brand;
  }

  /* ---------- events ---------- */
  app.addEventListener('click', function (e) {
    if (ui.suppress) { e.preventDefault(); e.stopPropagation(); return; }
    var t = e.target.closest('[data-act]');
    if (!t || t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'FORM') return;
    var a = t.dataset.act, u = TS.auth.user(), f = ui.filter;
    switch (a) {
      case 'theme': toggleTheme(); break;
      case 'logout': TS.auth.logout(); ui.mode = null; ui.loginUser = null; ui.pinMsg = ''; ui.selectMode = false; ui.select = {}; render(); break;
      case 'login-pick': ui.loginUser = t.dataset.id; ui.pin = ''; ui.pinMsg = ''; renderLogin(); var k0 = $('.key'); if (k0) k0.focus(); break;
      case 'login-back': ui.loginUser = null; ui.pin = ''; ui.pinMsg = ''; renderLogin(); break;
      case 'pin-key': pinPress(t.dataset.k); break;
      case 'pin-del': ui.pin = ui.pin.slice(0, -1); updatePin(); break;
      case 'go-stage': f.stage = Number(t.dataset.stage); f.pending = f.overdue = f.balance = false; go('#/orders'); break;
      case 'go-filter': f.stage = 0; f.pending = f.overdue = f.balance = false; f[t.dataset.f] = true; go('#/orders'); break;
      case 'f-pending': case 'f-overdue': case 'f-balance': var key = a.slice(2); f[key] = !f[key]; renderToolbar(u); renderList(u); break;
      case 'f-clear': ui.filter = { q: '', stage: 0, pending: false, overdue: false, balance: false, tailor: '' }; renderToolbar(u); renderList(u); break;
      case 'view-board': ui.view = 'board'; localStorage.setItem(PRE + 'view', 'board'); ordersMount(u, route()); break;
      case 'view-list': ui.view = 'list'; localStorage.setItem(PRE + 'view', 'list'); ordersMount(u, route()); break;
      case 'sel-toggle': ui.selectMode = !ui.selectMode; if (!ui.selectMode) ui.select = {}; renderToolbar(u); renderList(u); break;
      case 'sel-clear': ui.select = {}; renderList(u); break;
      case 'sel-move': multiMove(u); break;
      case 'back': go('#/orders'); break;
      case 'close': go('#/orders'); break;
      case 'move': if (ui.open) doMove(ui.open.id, Number(t.dataset.to)); break;
      case 'undo': if (ui.open) doUndo(ui.open.id); break;
      case 'jump-start':
        ui.jump = ui.jump ? null : { id: ui.open.id, to: null, reason: '', note: '' };
        renderDetail(u);
        if (ui.jump) { var tp = $('#tape'); if (tp) tp.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
        break;
      case 'jump-pick': ui.jump.to = Number(t.dataset.stage); ui.jump.reason = ''; renderDetail(u); var jp = $('.jump-panel'); if (jp) jp.scrollIntoView({ block: 'nearest' }); break;
      case 'jump-cancel': ui.jump.to = null; renderDetail(u); break;
      case 'jump-go':
        if (ui.jump && ui.jump.reason) {
          var j = ui.jump, note = j.reason + (j.note ? ': ' + j.note : '');
          doMove(j.id, j.to, { kind: 'jump', note: note });
        }
        break;
      case 'override-go':
        var n = $('#ovnote');
        if (!n || !n.value.trim()) { if (n) { n.setAttribute('aria-invalid', 'true'); n.focus(); } break; }
        doMove(ui.override.id, ui.override.to, { override: true, note: n.value.trim() });
        break;
      case 'override-cancel': ui.override = null; renderDetail(u); break;
      case 'step-next': if (validate(ui.step)) { ui.step++; renderNew(u); var st = $('.step-title'); if (st) st.focus({ preventScroll: true }); } else { renderNew(u); focusFirstErr(); } break;
      case 'step-back': ui.errors = {}; ui.step--; renderNew(u); break;
      case 'create':
        if (!validate(4)) { renderNew(u); focusFirstErr(); break; }
        var o = S.create(ui.draft, u);
        if (o) {
          ui.draft = null; ui.step = 0;
          var pend = S.pendingCount(), cap = S.config().capacity;
          TS.toast({ text: o.code + ' created. It starts at ' + S.stageName(o.stage) + '.', ms: 4000 });
          if (pend > cap) setTimeout(function () { TS.toast({ text: pend + ' fabrics now wait for cutting, over the limit of ' + cap + '. The order was added anyway.', tone: 'warn', ms: 6000 }); }, 300);
          go('#/orders/' + o.code);
        }
        break;
      case 'track-copy':
        var url = location.href.split('#')[0] + '#/track/' + t.dataset.code;
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { TS.toast({ text: 'Link copied', ms: 2500 }); }, function () { TS.toast({ text: url, ms: 6000 }); });
        else TS.toast({ text: url, ms: 6000 });
        break;
      case 'reset-ask':
        $('#resetbox').innerHTML = '<p class="ot">Replace everything with the starting demo data?</p><div class="row"><button type="button" class="btn btn-primary" data-act="reset-go">Yes, reset</button><button type="button" class="btn" data-act="reset-no">Keep my data</button></div>'; break;
      case 'reset-no': $('#resetbox').innerHTML = '<button type="button" class="btn" data-act="reset-ask">' + icon('del') + 'Reset demo data</button>'; break;
      case 'reset-go': ui.draft = null; S.reset(); settingsReset(); TS.toast({ text: 'Demo data restored', ms: 3000 }); break;
    }
  });
  function settingsReset() { var m = $('#main'); if (m) m.dataset.screen = ''; renderSoon(); }

  function multiMove(u) {
    var ids = Object.keys(ui.select).filter(function (k) { return ui.select[k]; }), moved = [], skipped = 0;
    ids.forEach(function (id) {
      var o = S.byId(id), nx = o && P.nextStage(o);
      if (!nx) { skipped++; return; }
      var r = S.move(id, nx, u, {});
      if (r.ok) moved.push(id); else skipped++;
    });
    ui.select = {};
    TS.toast({
      text: moved.length + ' moved one step' + (skipped ? ', ' + skipped + ' need a closer look (balance due or closed)' : ''),
      action: moved.length ? { label: 'Undo', fn: function () { moved.forEach(function (id) { S.undo(id, TS.auth.user()); }); } } : null, ms: 6000
    });
  }

  app.addEventListener('input', function (e) {
    var t = e.target, u = TS.auth.user();
    if (t.id === 'q') { ui.filter.q = t.value; renderList(u); return; }
    if (t.dataset.act === 'jump-note' && ui.jump) { ui.jump.note = t.value; return; }
    if (t.dataset.d && ui.draft) {
      var k = t.dataset.d;
      if (t.type === 'checkbox') ui.draft[k] = t.checked;
      else if (t.type === 'radio') { if (t.checked) ui.draft[k] = t.value; }
      else ui.draft[k] = (k === 'price' || k === 'advance') ? t.value.replace(/[^\d]/g, '') : t.value;
      if (k === 'price' || k === 'advance') {
        if (t.value !== ui.draft[k]) t.value = ui.draft[k];
        var b = $('#balnew'); if (b) b.textContent = TS.inr(Math.max(0, (Number(ui.draft.price) || 0) - (Number(ui.draft.advance) || 0)));
      }
      if (ui.errors[k]) { delete ui.errors[k]; t.removeAttribute('aria-invalid'); var er = t.closest('.field').nextElementSibling; if (er && er.classList.contains('err')) er.remove(); }
    }
    if (t.dataset.m && ui.draft) ui.draft.measurements[t.dataset.m] = t.value;
    if (t.dataset.cfg) {
      var kk = t.dataset.cfg, val = t.value;
      if (kk === 'capacity' || kk === 'lockMinutes') { val = Math.max(1, Math.min(kk === 'capacity' ? 99 : 120, parseInt(val, 10) || 0)); if (!parseInt(t.value, 10)) return; }
      if (kk === 'brand' && !val.trim()) return;
      var patch = {}; patch[kk] = val; S.saveConfig(patch);
    }
    if (t.dataset.stageName) {
      var st = S.config().stages.slice(), i = Number(t.dataset.stageName) - 1;
      if (!t.value.trim()) return;
      st[i] = t.value.trim(); S.saveConfig({ stages: st });
    }
    if (t.dataset.friendly) {
      var fr = S.config().friendly.slice(); fr[Number(t.dataset.friendly) - 1] = t.value; S.saveConfig({ friendly: fr });
    }
    if (t.dataset.staffName && t.value.trim()) S.saveStaff(t.dataset.staffName, { name: t.value.trim() });
    if (t.dataset.staffPin && /^\d{4}$/.test(t.value)) S.saveStaff(t.dataset.staffPin, { pin: t.value });
  });

  app.addEventListener('change', function (e) {
    var t = e.target, u = TS.auth.user();
    if (t.id === 'fs') { ui.filter.stage = Number(t.value); renderList(u); }
    else if (t.id === 'ft') { ui.filter.tailor = t.value; renderList(u); }
    else if (t.dataset.act === 'assign' && ui.open) { S.assign(ui.open.id, t.value, u); }
    else if (t.dataset.act === 'jump-reason' && ui.jump) { ui.jump.reason = t.value; var g = $('[data-act=jump-go]'); if (g) g.disabled = false; }
    else if (t.dataset.act === 'pick') { if (t.checked) ui.select[t.dataset.id] = true; else delete ui.select[t.dataset.id]; t.closest('.tag').classList.toggle('is-picked', t.checked); renderObar(u); }
    else if (t.dataset.d === 'garment' && ui.draft) { ui.draft.garment = t.value; ui.draft.measurements = {}; }
  });

  app.addEventListener('submit', function (e) {
    var f = e.target, u = TS.auth.user(); e.preventDefault();
    var a = f.dataset.act;
    if (a === 'track-form') { var c = $('#tcode').value.trim().toUpperCase(); if (c) go('#/track/' + c); }
    else if (a === 'pay-form' && ui.open) {
      var inp = $('#payamt'), got = S.addPayment(ui.open.id, inp.value, u);
      if (got) TS.toast({ text: TS.inr(got) + ' recorded', ms: 3000 }); else { inp.setAttribute('aria-invalid', 'true'); inp.focus(); }
    } else if (a === 'note-form' && ui.open) {
      var n = $('#newnote'); if (S.addNote(ui.open.id, n.value, u)) TS.toast({ text: 'Note added', ms: 2500 }); else n.focus();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (ui.mode === 'login' && ui.loginUser) {
      if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); pinPress(e.key); }
      else if (e.key === 'Backspace') { ui.pin = ui.pin.slice(0, -1); updatePin(); }
    }
    if (e.key === 'Escape') {
      if (ui.jump) { ui.jump = null; var u = TS.auth.user(); if (u && ui.open) renderDetail(u); }
    }
  });

  /* Swipe a card left on a touch screen to move it one stage on. */
  var sw = null;
  app.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    var li = e.target.closest('.swipe[data-next]');
    if (!li || e.target.closest('.pick')) return;
    sw = { li: li, tag: li.querySelector('.tag'), x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
  });
  app.addEventListener('pointermove', function (e) {
    if (!sw || e.pointerId !== sw.id) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.6) { sw.on = true; sw.tag.style.transition = 'none'; sw.li.classList.add('dragging'); try { sw.li.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } }
      else if (Math.abs(dy) > 12) { sw = null; return; }
    }
    if (sw.on) { sw.dx = Math.max(-150, Math.min(0, dx)); sw.tag.style.transform = 'translateX(' + sw.dx + 'px)'; sw.li.classList.toggle('armed', sw.dx < -90); }
  });
  function endSwipe(e) {
    if (!sw || e.pointerId !== sw.id) return;
    var s = sw; sw = null;
    s.tag.style.transition = ''; s.tag.style.transform = ''; s.li.classList.remove('dragging', 'armed');
    if (s.on) {
      ui.suppress = true; setTimeout(function () { ui.suppress = false; }, 60);
      if (s.dx < -90 && e.type === 'pointerup') doMove(s.li.dataset.id, Number(s.li.dataset.next));
    }
  }
  app.addEventListener('pointerup', endSwipe);
  app.addEventListener('pointercancel', endSwipe);

  /* ---------- layout watcher: one size name for CSS hooks, two flags for JS ---------- */
  function measure() {
    var w = app.clientWidth, size = w < 600 ? 'phone' : w < 900 ? 'two' : w < 1200 ? 'side' : 'wide';
    var wide = w >= 1200, desk = w >= 900, changed = wide !== ui.wide || desk !== ui.desk;
    app.dataset.size = size; ui.size = size; ui.wide = wide; ui.desk = desk;
    if (changed && ui.mode === 'shell' && route().name === 'orders') {
      if (!desk && ui.selectMode) { ui.selectMode = false; ui.select = {}; }
      var u = TS.auth.user(); if (u) { $('#orders').dataset.mode = resolvedView(); renderToolbar(u); renderList(u); }
    }
  }
  if (window.ResizeObserver) new ResizeObserver(measure).observe(app); else window.addEventListener('resize', measure);

  var lastName = null;
  window.addEventListener('hashchange', function () {
    var r = route();
    render();
    if (r.name !== lastName) { var m = $('#main'); if (m) m.focus({ preventScroll: true }); lastName = r.name; }
  });

  applyTheme();
  measure();
  render();
  lastName = route().name;
})();
