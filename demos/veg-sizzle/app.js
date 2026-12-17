/* Veg Sizzle inventory demo. Plain JS, no libraries. Sample data only, stored on this device. */
(function () {
 "use strict";
 var K = "demo_v1_vs_state";
 var D = window.VS;
 var S, view = { cal: null, day: null, filter: "all", q: "", cat: "all", lf: "all", all: false, form: null, sheet: null };

 /* ---------- helpers ---------- */
 var $ = function (s, r) { return (r || document).querySelector(s); };
 var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
 var rs = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
 var num = function (n) { n = Math.round(n * 100) / 100; return String(n); };
 var pad = function (n) { return String(n).padStart(2, "0"); };
 var ys = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
 var pd = function (s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
 var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
 var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
 var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
 var nice = function (d) { return DOW[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()]; };
 var clock = function (iso) { var d = new Date(iso); var h = d.getHours(), a = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + ":" + pad(d.getMinutes()) + " " + a; };
 var today = function () { var t = new Date(); t.setHours(0, 0, 0, 0); return addD(t, S.off || 0); };

 /* ---------- items ---------- */
 function mkItems() {
  return D.items.map(function (r) {
   return { id: r[0], en: r[1], gu: r[2], cat: r[3], unit: r[4], qty: r[5], rate: r[6], reorder: r[7], pc: r[8], lead: r[9], shelf: r[10], step: r[11], sup: r[12] };
  });
 }
 function item(id) { return S.items.filter(function (i) { return i.id === id; })[0]; }

 /* ---------- seed ledger (relative to the real today) ---------- */
 function seedLedger() {
  var rows = [
   ["in", "onion", 50, 31, "Staff · Mahesh", 1, -2, 9, "Bill 4417"],
   ["in", "potato", 60, 27, "Staff · Mahesh", 1, -2, 9, "Bill 4417"],
   ["in", "paneer", 10, 335, "Staff · Mahesh", 1, -2, 10, "Dairy bill 982"],
   ["used", "onion", 21, 31, "Staff · Ramu", 1, -2, 22, ""],
   ["used", "paneer", 6, 335, "Staff · Ramu", 1, -2, 22, ""],
   ["waste", "tomato", 2, 40, "Staff · Ramu", 1, -2, 22, "Spoiled"],
   ["in", "tomato", 20, 38, "Staff · Mahesh", 1, -1, 8, "Bill 4429"],
   ["in", "milk", 24, 56, "Staff · Mahesh", 1, -1, 8, ""],
   ["in", "pav", 300, 4, "Staff · Mahesh", 1, -1, 8, "Bakery bill 77"],
   ["used", "onion", 16, 31, "Staff · Ramu", 1, -1, 22, ""],
   ["used", "tomato", 12, 38, "Staff · Ramu", 1, -1, 22, ""],
   ["used", "oil", 9, 150, "Staff · Ramu", 1, -1, 22, ""],
   ["waste", "cori", 0.4, 60, "Staff · Ramu", 1, -1, 22, "Dried up"],
   ["fix", "paneer", -0.5, 335, "Owner", 1, -1, 23, "Daily count: counted 4.5, system 5"],
   ["used", "onion", 14, 31, "Staff · Ramu", 0, 0, 14, ""],
   ["used", "paneer", 4, 335, "Staff · Ramu", 0, 0, 14, ""],
   ["used", "tomato", 11, 38, "Staff · Ramu", 0, 0, 14, ""],
   ["waste", "curd", 1.5, 70, "Staff · Ramu", 0, 0, 15, "Turned sour"],
   ["in", "cori", 1, 60, "Staff · Mahesh", 0, 0, 10, ""],
   ["used", "cream", 1.2, 280, "Staff · Ramu", 0, 0, 15, ""]
  ];
  var now = today0();
  return rows.map(function (r, i) {
   var d = addD(now, r[6]); d.setHours(r[7], (i * 7) % 60, 0, 0);
   return { id: i + 1, ts: d.toISOString(), type: r[0], it: r[1], q: r[2], rate: r[3], by: r[4], ok: !!r[5], note: r[8] || "", was: null };
  });
 }
 function today0() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }

 /* ---------- state ---------- */
 function fresh() { var l = seedLedger(); return { v: 1, items: mkItems(), ledger: l, seq: l.length + 1, off: 0, role: "owner", tab: "today" }; }
 function load() { try { var s = JSON.parse(localStorage.getItem(K)); if (s && s.v === 1 && s.items && s.ledger) return s; } catch (e) {} return fresh(); }
 function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }

 /* ---------- calendar and forecast ---------- */
 function eventsOn(ds) { return D.events.filter(function (e) { return e.start <= ds && ds <= (e.end || e.start); }); }
 function dayInfo(d) {
  var ds = ys(d), ev = eventsOn(ds), up = 0, b = {};
  ev.forEach(function (e) {
   up = Math.max(up, e.up || 0);
   for (var k in (e.boosts || {})) {
    var v = e.boosts[k];
    b[k] = b[k] === undefined ? v : (v >= 1 && b[k] >= 1 ? Math.max(b[k], v) : Math.min(b[k], v));
   }
  });
  var base = D.base[d.getDay()];
  return { ds: ds, ev: ev, up: up, b: b, base: base, covers: Math.round(base * (1 + up / 100)) };
 }
 function usage(it, info) { var m = info.b[it.id]; return it.pc * info.covers * (m === undefined ? 1 : m); }
 function need(it, days, from) {
  var s = 0, t0 = from === undefined ? today() : from;
  for (var i = 0; i < days; i++) s += usage(it, dayInfo(addD(t0, i)));
  return s;
 }
 function daysLeft(it) {
  var r = it.qty;
  for (var i = 0; i < 30; i++) {
   var u = usage(it, dayInfo(addD(today(), i)));
   if (r < u) return i + (u > 0 ? r / u : 0);
   r -= u;
  }
  return 30;
 }
 function status(it) {
  var l = daysLeft(it);
  if (it.qty <= it.reorder || l < it.lead + 1) return "buy";
  if (l < Math.max(it.lead + 1, Math.min(it.lead + 3, it.shelf))) return "low";
  return "ok";
 }
 function suggest(it) {
  var cov = it.shelf <= 5 ? it.lead + 1 : it.shelf <= 20 ? it.lead + 3 : it.lead + 5;
  var n = need(it, cov) * 1.05 - it.qty;
  if (n <= 0) return status(it) === "buy" ? it.step : 0;
  return Math.ceil(n / it.step - 1e-9) * it.step;
 }
 function lefttxt(it) {
  var l = daysLeft(it);
  if (l >= 30) return "30+ days";
  if (l < 1) return "under 1 day";
  return Math.floor(l) + (Math.floor(l) === 1 ? " day" : " days");
 }
 function baseNeed(it, startD, n) { var s = 0; for (var i = 0; i < n; i++) s += it.pc * D.base[addD(startD, i).getDay()]; return s; }

 /* plan lines for one event */
 function plan(ev) {
  var start = pd(ev.start), end = pd(ev.end || ev.start);
  var span = Math.round((end - start) / 864e5) + 1;
  var from = addD(start, -1);
  var until = Math.round((start - today()) / 864e5);
  var lines = [], less = [];
  S.items.forEach(function (it) {
   var fn = 0, bn = 0;
   for (var i = 0; i < span + 1; i++) { var d = addD(from, i); fn += usage(it, dayInfo(d)); bn += it.pc * D.base[d.getDay()]; }
   var extra = fn - bn;
   var have = Math.max(0, it.qty - it.reorder);
   var order = Math.max(0, Math.ceil((extra * 1.15 - have) / it.step - 1e-9) * it.step);
   var by = addD(start, -(it.lead + 1));
   var o = { it: it, extra: extra, fn: fn, have: have, order: order, by: by < today() ? today() : by, value: Math.abs(extra) * it.rate };
   if (extra > 0.05) lines.push(o); else if (extra < -0.05) less.push(o);
  });
  var bo = function (o) { return (ev.boosts && ev.boosts[o.it.id] > 1 ? 2 : 0) + (o.order > 0 ? 1 : 0); };
  lines.sort(function (a, b) { return bo(b) - bo(a) || b.value - a.value; });
  less.sort(function (a, b) { return b.value - a.value; });
  return { lines: lines.slice(0, 5), less: less.slice(0, 2), until: until };
 }

 /* ---------- ledger ---------- */
 function delta(e) { return e.type === "in" ? e.q : e.type === "fix" ? e.q : -e.q; }
 function addEntry(type, id, q, rate, by, note, ok) {
  var it = item(id);
  var e = { id: S.seq++, ts: new Date().toISOString(), type: type, it: id, q: q, rate: rate === undefined ? it.rate : rate, by: by, ok: !!ok, note: note || "", was: null };
  it.qty = Math.max(0, Math.round((it.qty + delta(e)) * 1000) / 1000);
  if (type === "in") it.rate = e.rate;
  S.ledger.unshift(e);
  save();
  return e;
 }
 function typeName(t) { return { in: "Stock in", used: "Used", waste: "Wasted", fix: "Count fix" }[t]; }
 function typeGu(t) { return { in: "માલ આવ્યો", used: "વપરાયો", waste: "બગડ્યો", fix: "સુધારો" }[t]; }
 function entryTotal(e) { return Math.abs(e.q) * e.rate; }
 function sortedLedger() { return S.ledger.slice().sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); }); }
 function unverified() { return S.ledger.filter(function (e) { return !e.ok; }); }

 /* ---------- small views ---------- */
 var ICON = {
  today: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/></svg>',
  stock: '<svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5-9 5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>',
  ledger: '<svg viewBox="0 0 24 24"><path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
 };
 function pill(s) { return s === "buy" ? '<span class="pill buy">Buy today</span>' : s === "low" ? '<span class="pill low">Getting low</span>' : '<span class="pill ok">OK</span>'; }
 function nameHtml(it) { return '<b>' + esc(it.en) + '</b> <span class="gu">' + esc(it.gu) + '</span>'; }

 function buyList() {
  return S.items.filter(function (i) { return status(i) === "buy"; }).map(function (i) { return { it: i, q: suggest(i) }; })
   .sort(function (a, b) { return daysLeft(a.it) - daysLeft(b.it); });
 }

 function nextBig() {
  var t = today();
  var all = D.events.filter(function (e) { return e.kind !== "season" && (e.up >= 10 || Object.keys(e.boosts || {}).length) && pd(e.end || e.start) >= t; })
   .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  return all[0] || null;
 }
 function untilTxt(ev) {
  var n = Math.round((pd(ev.start) - today()) / 864e5);
  if (n < 0) return "on now";
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  return "in " + n + " days";
 }

 function planHtml(ev, compact) {
  var p = plan(ev), h = "";
  if (!p.lines.length && !p.less.length) return '<p class="muted">No big change in stock use expected.</p>';
  if (p.lines.length) {
   h += '<ul class="plan">';
   p.lines.forEach(function (o) {
    var ok = o.order <= 0;
    h += '<li><span class="pn">' + esc(o.it.en) + ' <span class="gu">' + esc(o.it.gu) + '</span></span>' +
     '<span class="pd">Extra ' + num(o.extra) + ' ' + o.it.unit + ' for the rush · spare stock ' + num(o.have) + '</span>' +
     (ok ? '<span class="pill ok">Enough</span>' : '<span class="pill buy">Order ' + num(o.order) + ' ' + o.it.unit + '</span>') +
     (ok ? "" : '<span class="by">by ' + (ys(o.by) === ys(today()) ? "today" : nice(o.by)) + ' · about ' + rs(o.order * o.it.rate) + '</span>') + '</li>';
   });
   h += "</ul>";
  }
  if (p.less.length) {
   h += '<p class="lessh">Buy less of</p><ul class="plan less">';
   p.less.forEach(function (o) { h += '<li><span class="pn">' + esc(o.it.en) + ' <span class="gu">' + esc(o.it.gu) + '</span></span><span class="pd">about ' + num(-o.extra) + ' ' + o.it.unit + ' less than usual</span></li>'; });
   h += "</ul>";
  }
  return h;
 }

 /* ---------- OWNER: Today ---------- */
 function vToday() {
  var t = today(), i0 = dayInfo(t), i1 = dayInfo(addD(t, 1));
  var buy = buyList(), un = unverified(), nb = nextBig();
  var val = S.items.reduce(function (s, i) { return s + i.qty * i.rate; }, 0);
  var wk = S.ledger.filter(function (e) { return e.type === "waste" && new Date(e.ts) >= addD(today0(), -7); }).reduce(function (s, e) { return s + entryTotal(e); }, 0);
  var low = S.items.filter(function (i) { return status(i) === "low"; }).length;
  var cost = buy.reduce(function (s, b) { return s + b.q * b.it.rate; }, 0);
  var h = '<div class="grid2"><section class="col">';
  h += '<div class="card hero"><div class="hl"><span class="kick">' + nice(t) + '</span><h2>Namaste, boss</h2>' +
   '<p>Expect about <b>' + i0.covers + ' guests</b> today and <b>' + i1.covers + '</b> tomorrow.</p></div>' +
   (i0.ev.concat(i1.ev).filter(function (e, i, a) { return a.indexOf(e) === i && e.kind !== "season"; }).slice(0, 2).map(function (e) { return '<span class="chip hot">' + esc(e.name) + ' +' + e.up + '%</span>'; }).join("")) + '</div>';
  h += '<div class="card"><div class="ch"><h3>Buy today <span class="gu">આજે ખરીદો</span></h3><span class="count">' + buy.length + '</span></div>';
  if (!buy.length) h += '<p class="muted pad">Everything is stocked for the coming days.</p>';
  else {
   h += '<ul class="rows">';
   buy.forEach(function (b) {
    h += '<li class="row"><div class="rl">' + nameHtml(b.it) + '<small>' + num(b.it.qty) + ' ' + b.it.unit + ' left · lasts ' + lefttxt(b.it) + '</small></div>' +
     '<div class="rr"><b>' + num(b.q) + ' ' + b.it.unit + '</b><small>about ' + rs(b.q * b.it.rate) + '</small></div></li>';
   });
   h += '</ul><div class="foot"><span>Total about <b>' + rs(cost) + '</b></span><button class="btn pri" data-act="supplier">Make supplier list</button></div>';
  }
  h += "</div></section>";
  h += '<section class="col">';
  if (nb) {
   h += '<div class="card fest"><div class="ch"><h3>Coming up</h3><span class="chip">' + untilTxt(nb) + '</span></div>' +
    '<p class="ftitle">' + esc(nb.name) + ' <span class="gu">' + esc(nb.gu) + '</span></p>' +
    '<p class="muted">' + nice(pd(nb.start)) + ' · about +' + nb.up + '% guests</p><p>' + esc(nb.tip) + '</p>' + planHtml(nb) +
    '<button class="btn" data-act="tab" data-v="cal">Open smart calendar</button></div>';
  }
  h += '<div class="card"><div class="ch"><h3>To check <span class="gu">તપાસવાનું</span></h3><span class="count' + (un.length ? " warn" : "") + '">' + un.length + '</span></div>' +
   (un.length ? '<p>Staff entries waiting for your tick. ' + un.length + ' of them.</p><button class="btn" data-act="tab" data-v="ledger">Verify now</button>' : '<p class="muted">All entries are verified.</p>') + '</div>';
  h += '<div class="stats"><div class="stat"><small>Stock value</small><b>' + rs(val) + '</b></div><div class="stat"><small>Wasted, 7 days</small><b>' + rs(wk) + '</b></div><div class="stat"><small>Getting low</small><b>' + low + '</b></div></div>';
  h += "</section></div>";
  return h;
 }

 /* ---------- OWNER: Stock ---------- */
 function vStock() {
  var list = S.items.filter(function (i) {
   var s = status(i);
   if (view.cat === "low" && s === "ok") return false;
   if (view.cat !== "all" && view.cat !== "low" && i.cat !== view.cat) return false;
   if (view.q) { var q = view.q.toLowerCase(); return (i.en + " " + i.gu).toLowerCase().indexOf(q) > -1; }
   return true;
  });
  var total = list.reduce(function (s, i) { return s + i.qty * i.rate; }, 0);
  var chips = [["all", "All"], ["low", "Low"]].concat(D.cats).map(function (c) { return '<button class="fc' + (view.cat === c[0] ? " cur" : "") + '" data-act="cat" data-v="' + c[0] + '">' + c[1] + "</button>"; }).join("");
  var h = '<div class="bar"><input class="search" type="search" placeholder="Search item · શોધો" value="' + esc(view.q) + '" data-live="q" aria-label="Search stock"><button class="btn" data-act="count">Daily count</button></div><div class="chips">' + chips + '</div>';
  h += '<div class="card tight"><div class="thead"><span>Item</span><span>In stock</span><span>Rate</span><span>Value</span><span>Lasts</span></div><ul class="trows">';
  if (!list.length) h += '<li class="empty">No item matches.</li>';
  list.forEach(function (i) {
   var s = status(i), l = Math.min(daysLeft(i), 14) / 14;
   h += '<li class="tr ' + s + '" data-act="item" data-v="' + i.id + '" tabindex="0" role="button"><span class="c1">' + nameHtml(i) + '</span>' +
    '<span class="c2">' + num(i.qty) + " " + i.unit + '</span><span class="c3">' + rs(i.rate) + "/" + i.unit + '</span><span class="c4">' + rs(i.qty * i.rate) + '</span>' +
    '<span class="c5"><i class="meter"><u style="width:' + Math.max(4, Math.round(l * 100)) + '%"></u></i><em>' + lefttxt(i) + '</em></span><span class="c6">' + pill(s) + '</span></li>';
  });
  h += '</ul><div class="foot"><span>' + list.length + ' items</span><span>Total value <b>' + rs(total) + '</b></span></div></div>';
  return h;
 }

 /* ---------- OWNER: Ledger ---------- */
 function vLedger() {
  var all = sortedLedger(), un = unverified();
  var list = all.filter(function (e) {
   if (view.lf === "un") return !e.ok;
   if (view.lf === "all") return true;
   return e.type === view.lf;
  });
  var f = [["all", "All"], ["un", "To verify (" + un.length + ")"], ["in", "Stock in"], ["used", "Used"], ["waste", "Wasted"], ["fix", "Count fix"]];
  var h = '<div class="chips">' + f.map(function (c) { return '<button class="fc' + (view.lf === c[0] ? " cur" : "") + '" data-act="lf" data-v="' + c[0] + '">' + c[1] + "</button>"; }).join("") + "</div>";
  if (un.length) h += '<div class="note"><span><b>' + un.length + ' entries</b> by staff wait for your check. Tick to accept, or fix the number.</span><button class="btn pri" data-act="verifyall">Tick all</button></div>';
  h += '<div class="card ledgerpage"><ul class="lrows">';
  if (!list.length) h += '<li class="empty">Nothing here.</li>';
  var lastDay = "";
  list.forEach(function (e) {
   var it = item(e.it), d = new Date(e.ts), dk = ys(d);
   if (dk !== lastDay) { h += '<li class="day">' + (dk === ys(today0()) ? "Today" : dk === ys(addD(today0(), -1)) ? "Yesterday" : nice(d)) + "</li>"; lastDay = dk; }
   var sign = e.type === "in" ? "+" : e.type === "fix" ? (e.q > 0 ? "+" : "−") : "−";
   h += '<li class="le ' + e.type + '"><div class="lt"><span class="tag ' + e.type + '">' + typeName(e.type) + '</span><b>' + esc(it.en) + ' <span class="gu">' + esc(it.gu) + '</span></b><small>' + clock(e.ts) + " · " + esc(e.by) + (e.note ? " · " + esc(e.note) : "") + '</small>' +
    (e.was !== null ? '<small class="was">Corrected by owner: staff wrote ' + num(e.was) + " " + it.unit + ", now " + num(e.q) + '</small>' : "") + '</div>' +
    '<div class="lq"><b>' + sign + num(Math.abs(e.q)) + " " + it.unit + '</b><small>' + (e.type === "in" ? num(e.q) + " × " + rs(e.rate) + " = " : "") + rs(entryTotal(e)) + '</small></div>' +
    '<div class="la">' + (e.ok ? '<span class="ok-badge">Verified</span>' : '<button class="ic yes" data-act="verify" data-v="' + e.id + '" aria-label="Verify entry">✓</button><button class="ic" data-act="edit" data-v="' + e.id + '" aria-label="Change the number">✎</button>') + '</div></li>';
  });
  h += "</ul></div>";
  return h;
 }

 /* ---------- OWNER: Calendar ---------- */
 function vCal() {
  var t = today();
  if (!view.cal) view.cal = t.getFullYear() + "-" + pad(t.getMonth() + 1);
  var p = view.cal.split("-").map(Number), y = p[0], m = p[1] - 1;
  var first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  var sel = view.day || ys(t);
  var h = '<div class="grid2 cal"><section class="col"><div class="card"><div class="ch"><button class="ic" data-act="mon" data-v="-1" aria-label="Previous month">‹</button><h3>' + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m] + " " + y + '</h3><button class="ic" data-act="mon" data-v="1" aria-label="Next month">›</button></div>';
  h += '<div class="cg"><div class="cw">' + ["S", "M", "T", "W", "T", "F", "S"].map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div><div class=\"cd\">";
  for (var b = 0; b < first.getDay(); b++) h += "<i></i>";
  for (var d = 1; d <= days; d++) {
   var dt = new Date(y, m, d), info = dayInfo(dt), cls = "";
   var big = info.ev.filter(function (e) { return e.kind !== "season"; });
   if (big.length) cls += info.up >= 30 ? " h3" : info.up >= 15 ? " h2" : " h1";
   else if (info.ev.length) cls += " hs";
   if (info.ds === ys(t)) cls += " tod";
   if (info.ds === sel) cls += " sel";
   h += '<button class="dc' + cls + '" data-act="day" data-v="' + info.ds + '" aria-label="' + nice(dt) + '"><span>' + d + "</span>" + (big.length ? "<em>" + info.up + "%</em>" : "") + "</button>";
  }
  h += '</div></div><div class="legend"><span><i class="h1"></i>Small rush</span><span><i class="h2"></i>Busy</span><span><i class="h3"></i>Very busy</span><span><i class="hs"></i>Season</span></div>';
  var si = dayInfo(pd(sel));
  h += '<div class="selday"><b>' + nice(pd(sel)) + "</b> · about " + si.covers + " guests" + (si.ev.length ? "" : " (normal day)") + si.ev.map(function (e) { return '<p class="muted"><b>' + esc(e.name) + "</b> " + esc(e.gu) + "<br>" + esc(e.tip) + "</p>"; }).join("") + "</div></div>";
  h += '<div class="card demo"><div class="ch"><h3>Demo: jump in time</h3></div><p class="muted">See how the advice changes when a festival is near. Your stock stays the same.</p><div class="jumps">' +
   '<button class="fc' + (S.off === 0 ? " cur" : "") + '" data-act="jump" data-v="0">Today</button>' +
   '<button class="fc" data-act="jump" data-v="uttar">5 days before Uttarayan</button><button class="fc" data-act="jump" data-v="dhuleti">5 days before Dhuleti</button><button class="fc" data-act="jump" data-v="diwali">5 days before Diwali</button></div></div></section>';

  var ev = D.events.filter(function (e) { return pd(e.end || e.start) >= t && (view.all || (pd(e.start) - t) / 864e5 <= 75); }).sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  ev = ev.filter(function (e) { return e.kind !== "season"; });
  h += '<section class="col"><div class="ch plain"><h3>What to stock <span class="gu">શું સ્ટોક કરવું</span></h3></div>';
  if (!ev.length) h += '<p class="muted">Nothing big in the next 75 days.</p>';
  ev.slice(0, view.all ? 40 : 6).forEach(function (e) {
   var n = Math.round((pd(e.start) - t) / 864e5);
   h += '<article class="card ev k-' + e.kind + '"><div class="ch"><div><h3>' + esc(e.name) + ' <span class="gu">' + esc(e.gu) + '</span></h3><p class="muted">' + nice(pd(e.start)) + (e.end ? " to " + nice(pd(e.end)) : "") + " · " + untilTxt(e) + '</p></div>' +
    (e.up ? '<span class="chip hot">+' + e.up + "%</span>" : '<span class="chip">Buy less</span>') + '</div><p>' + esc(e.tip) + "</p>" + (e.kind === "season" ? "" : planHtml(e)) + "</article>";
  });
  h += '<button class="btn" data-act="allev">' + (view.all ? "Show next 75 days only" : "Show the whole year") + '</button>';
  h += '<p class="fine">Dates come from public holiday lists. Festival dates that follow the moon (Navratri, Janmashtami) should be checked with your panchang. The rush % are sample estimates; the real app learns them from your own sales.</p></section></div>';
  return h;
 }

 /* ---------- STAFF ---------- */
 function vStaff() {
  var t = today(), buy = buyList();
  var mine = S.ledger.filter(function (e) { return ys(new Date(e.ts)) === ys(today0()) && e.by.indexOf("Staff") === 0; });
  var h = '<div class="staff"><div class="card hero"><div class="hl"><span class="kick">' + nice(t) + '</span><h2>What do you want to enter?</h2><p class="gu big">શું લખવું છે?</p></div></div>';
  h += '<div class="big3"><button class="bigbtn in" data-act="start" data-v="in"><b>Stock in</b><span>માલ આવ્યો</span><small>New goods came</small></button>' +
   '<button class="bigbtn used" data-act="start" data-v="used"><b>Used</b><span>વપરાયો</span><small>Taken for cooking</small></button>' +
   '<button class="bigbtn waste" data-act="start" data-v="waste"><b>Wasted</b><span>બગડ્યો</span><small>Spoiled or spilled</small></button></div>';
  if (buy.length) h += '<div class="card"><div class="ch"><h3>Almost finished <span class="gu">ખૂટે છે</span></h3></div><div class="tags">' + buy.slice(0, 8).map(function (b) { return '<span class="chip warn">' + esc(b.it.en) + " " + esc(b.it.gu) + "</span>"; }).join("") + '</div><p class="muted pad">Tell the owner. He will place the order.</p></div>';
  h += '<div class="card"><div class="ch"><h3>My entries today <span class="gu">આજની એન્ટ્રી</span></h3></div>';
  if (!mine.length) h += '<p class="muted pad">Nothing yet.</p>';
  else {
   h += '<ul class="rows">';
   mine.slice(0, 10).forEach(function (e) { var it = item(e.it); h += '<li class="row"><div class="rl"><b>' + esc(it.en) + ' <span class="gu">' + esc(it.gu) + '</span></b><small>' + typeName(e.type) + " · " + clock(e.ts) + '</small></div><div class="rr"><b>' + num(e.q) + " " + it.unit + '</b><small>' + (e.ok ? "Checked" : "Waiting") + '</small></div></li>'; });
   h += "</ul>";
  }
  return h + "</div></div>";
 }

 /* ---------- sheets ---------- */
 function sheet(html) {
  var s = $("#sheet"), was = !s.hidden;
  s.innerHTML = '<div class="sh-back" data-act="close"></div><div class="sh-box'+(was?" still":"")+'" role="dialog" aria-modal="true"><button class="sh-x" data-act="close" aria-label="Close">×</button>' + html + "</div>";
  s.hidden = false; document.body.classList.add("lock");
  var f = s.querySelector("[autofocus],input:not([type=search])"); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
 }
 function closeSheet() { var s = $("#sheet"); s.hidden = true; s.innerHTML = ""; document.body.classList.remove("lock"); view.form = null; }
 function toast(msg) {
  var t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600);
 }

 /* pick an item, then fill the quantity */
 function pickItem(type) {
  view.form = { type: type, step: "pick", q: "", cat: "all" };
  renderPick();
 }
 function renderPick() {
  var F = view.form, q = (F.search || "").toLowerCase();
  var list = S.items.filter(function (i) { return (F.cat === "all" || i.cat === F.cat) && (!q || (i.en + " " + i.gu).toLowerCase().indexOf(q) > -1); });
  var title = { in: "Which goods came?", used: "What was used?", waste: "What was wasted?" }[F.type];
  var gu = { in: "શું આવ્યું?", used: "શું વપરાયું?", waste: "શું બગડ્યું?" }[F.type];
  var chips = [["all", "All"]].concat(D.cats).map(function (c) { return '<button class="fc' + (F.cat === c[0] ? " cur" : "") + '" data-act="fcat" data-v="' + c[0] + '">' + c[1] + "</button>"; }).join("");
  var h = '<h3 class="sh-t">' + title + ' <span class="gu">' + gu + '</span></h3><input class="search" type="search" placeholder="Search · શોધો" value="' + esc(F.search || "") + '" data-live="fsearch" aria-label="Search item"><div class="chips">' + chips + '</div><div class="pick">' +
   list.map(function (i) { return '<button class="pk" data-act="pickit" data-v="' + i.id + '"><b>' + esc(i.en) + '</b><span class="gu">' + esc(i.gu) + '</span></button>'; }).join("") + (list.length ? "" : '<p class="muted">No item matches.</p>') + "</div>";
  var keep = $("#sheet .search") && document.activeElement === $("#sheet .search");
  sheet(h);
  if (keep) { var s = $("#sheet .search"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
 }
 function renderForm() {
  var F = view.form, it = item(F.item);
  var quick = it.unit === "pcs" ? [10, 50, 100] : it.unit === "L" ? [1, 2, 5, 10] : (it.qty < 5 && it.step < 1) ? [0.25, 0.5, 1] : [1, 2, 5, 10];
  var tt = { in: "Stock in", used: "Used", waste: "Wasted" }[F.type];
  var h = '<h3 class="sh-t">' + tt + " <span class='gu'>" + typeGu(F.type) + "</span></h3><p class='fi'><b>" + esc(it.en) + "</b> <span class='gu'>" + esc(it.gu) + "</span><small>In stock now: " + num(it.qty) + " " + it.unit + "</small></p>";
  h += '<label class="fl">How much? <span class="gu">કેટલું?</span></label><div class="qrow"><button class="sq" data-act="qd" aria-label="Less">−</button><input id="fq" type="number" inputmode="decimal" min="0" step="any" value="' + esc(F.q) + '" data-live="fq" placeholder="0" autofocus><b class="u">' + it.unit + '</b><button class="sq" data-act="qu" aria-label="More">+</button></div>';
  h += '<div class="quick">' + quick.map(function (n) { return '<button class="fc" data-act="qadd" data-v="' + n + '">+' + n + "</button>"; }).join("") + "</div>";
  if (F.type === "in") {
   h += '<label class="fl">Price per ' + it.unit + ' (₹) <span class="gu">ભાવ</span></label><input id="fr" class="in" type="number" inputmode="decimal" min="0" step="any" value="' + esc(F.rate !== undefined ? F.rate : it.rate) + '" data-live="fr">';
   h += '<div class="totalbox"><span>Total bill <span class="gu">કુલ</span></span><b id="ftot">₹0</b></div><p id="fcmp" class="muted"></p>';
  } else if (F.type === "waste") {
   h += '<label class="fl">Why? <span class="gu">કેમ?</span></label><div class="quick">' + ["Spoiled", "Spilled", "Expired", "Overcooked", "Returned"].map(function (r) { return '<button class="fc' + (F.reason === r ? " cur" : "") + '" data-act="reason" data-v="' + r + '">' + r + "</button>"; }).join("") + "</div>";
  }
  h += '<p id="fwarn" class="warnline"></p><div class="sh-foot"><button class="btn" data-act="back">Back</button><button class="btn pri" data-act="save">Save entry</button></div>';
  sheet(h); calcForm();
 }
 function calcForm() {
  var F = view.form; if (!F || F.step !== "form") return; var it = item(F.item);
  var q = parseFloat(F.q), ok = q > 0;
  var tot = $("#ftot");
  if (tot) {
   var r = parseFloat(F.rate !== undefined ? F.rate : it.rate) || 0;
   tot.textContent = rs((ok ? q : 0) * r);
   var c = $("#fcmp");
   if (c) c.textContent = r && it.rate && Math.abs(r - it.rate) / it.rate > 0.08 ? "Last price was " + rs(it.rate) + "/" + it.unit + ". This is " + (r > it.rate ? "higher" : "lower") + " by " + Math.round(Math.abs(r - it.rate) / it.rate * 100) + "%." : "About the same as last price (" + rs(it.rate) + "/" + it.unit + ").";
  }
  var w = $("#fwarn");
  if (w) w.textContent = (F.type !== "in" && ok && q > it.qty) ? "The app shows only " + num(it.qty) + " " + it.unit + " in stock. Saving will make it zero and the owner will check." : "";
 }
 function saveForm() {
  var F = view.form, it = item(F.item), q = parseFloat(F.q);
  if (!(q > 0)) { toast("Type how much first"); return; }
  var by = S.role === "staff" ? "Staff · Ramu" : "Owner", ok = S.role === "owner";
  if (F.type === "in") {
   var r = parseFloat(F.rate !== undefined ? F.rate : it.rate);
   if (!(r >= 0)) { toast("Type the price"); return; }
   addEntry("in", it.id, q, r, by, "", ok);
   toast("Saved: " + num(q) + " " + it.unit + " " + it.en + " in. Bill " + rs(q * r));
  } else {
   var qq = Math.min(q, it.qty);
   addEntry(F.type, it.id, qq, undefined, by, F.type === "waste" ? (F.reason || "") : "", ok);
   toast("Saved: " + num(qq) + " " + it.unit + " " + it.en + (F.type === "used" ? " used" : " wasted"));
  }
  closeSheet(); render();
 }

 function openItem(id) {
  var it = item(id), s = status(it), l = lefttxt(it), sg = suggest(it);
  var h = '<h3 class="sh-t">' + nameHtml(it) + '</h3><div class="kv"><div><small>In stock</small><b>' + num(it.qty) + " " + it.unit + '</b></div><div><small>Last price</small><b>' + rs(it.rate) + "/" + it.unit + '</b></div><div><small>Value</small><b>' + rs(it.qty * it.rate) + '</b></div><div><small>Lasts</small><b>' + l + "</b></div></div>" + pill(s);
  if (sg > 0) h += '<p class="sug">Order <b>' + num(sg) + " " + it.unit + "</b> (about " + rs(sg * it.rate) + ") from " + esc(D.sup[it.sup]) + ", ready " + (it.lead === 1 ? "tomorrow" : "in " + it.lead + " days") + ".</p>";
  h += '<label class="fl">Count it and correct <span class="gu">ગણીને સુધારો</span></label><div class="qrow"><input id="cq" type="number" inputmode="decimal" min="0" step="any" placeholder="Counted quantity" data-live="cq"><b class="u">' + it.unit + '</b></div><p id="cdiff" class="muted">Type what you counted. The app shows the difference.</p>';
  h += '<label class="fl">Alert me below <span class="gu">ચેતવણી</span></label><div class="qrow"><input id="rl" type="number" inputmode="decimal" min="0" step="any" value="' + it.reorder + '"><b class="u">' + it.unit + '</b></div>';
  h += '<div class="sh-foot"><button class="btn" data-act="close">Close</button><button class="btn pri" data-act="savecount" data-v="' + id + '">Save</button></div>';
  sheet(h);
 }
 function countDiff() {
  var id = view.itemOpen; if (!id) return;
 }
 function openEdit(id) {
  var e = S.ledger.filter(function (x) { return x.id === Number(id); })[0], it = item(e.it);
  var h = '<h3 class="sh-t">Fix the number <span class="gu">સુધારો</span></h3><p class="fi"><b>' + esc(it.en) + "</b> <span class='gu'>" + esc(it.gu) + "</span><small>" + typeName(e.type) + " by " + esc(e.by) + ": " + num(e.q) + " " + it.unit + "</small></p>";
  h += '<label class="fl">Right quantity</label><div class="qrow"><input id="eq" type="number" inputmode="decimal" min="0" step="any" value="' + e.q + '" autofocus><b class="u">' + it.unit + '</b></div>';
  h += '<label class="fl">Note (optional)</label><input id="en" class="in" type="text" maxlength="60" placeholder="e.g. weighed again">';
  h += '<div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="saveedit" data-v="' + id + '">Fix and verify</button></div>';
  sheet(h);
 }
 function openCount() {
  var top = S.items.slice().sort(function (a, b) { return b.qty * b.rate - a.qty * a.rate; }).slice(0, 8);
  var h = '<h3 class="sh-t">Daily count <span class="gu">ગણતરી</span></h3><p class="muted">Count the big items on the shelf. Leave blank what you did not count. The app fixes the stock and writes it in the ledger.</p><ul class="cnt">';
  top.forEach(function (i) { h += '<li><span>' + nameHtml(i) + '<small>App says ' + num(i.qty) + " " + i.unit + '</small></span><input type="number" inputmode="decimal" min="0" step="any" data-cnt="' + i.id + '" placeholder="Counted" aria-label="Counted ' + esc(i.en) + '"><b class="u">' + i.unit + "</b></li>"; });
  h += '</ul><div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="savecnt">Save count</button></div>';
  sheet(h);
 }
 function openSupplier() {
  var buy = buyList(), groups = {};
  buy.forEach(function (b) { (groups[b.it.sup] = groups[b.it.sup] || []).push(b); });
  var tmr = nice(addD(today(), 1));
  var h = '<h3 class="sh-t">Supplier lists <span class="gu">ઓર્ડર લિસ્ટ</span></h3><p class="muted">Demo only: nothing is sent. Copy the text and paste it in WhatsApp.</p>';
  Object.keys(groups).forEach(function (k) {
   var txt = "Namaste, order for " + tmr + " morning:\n" + groups[k].map(function (b) { return "• " + b.it.en + " " + b.it.gu + " - " + num(b.q) + " " + b.it.unit; }).join("\n") + "\nPlease confirm rate and time. Thank you.\n- Veg Sizzle";
   var tot = groups[k].reduce(function (s, b) { return s + b.q * b.it.rate; }, 0);
   h += '<div class="sup"><div class="ch"><h4>' + esc(D.sup[k]) + '</h4><span class="muted">about ' + rs(tot) + '</span></div><pre>' + esc(txt) + '</pre><button class="btn" data-act="copy" data-txt="' + esc(encodeURIComponent(txt)) + '">Copy text</button></div>';
  });
  if (!Object.keys(groups).length) h += '<p class="muted">Nothing to order today.</p>';
  sheet(h);
 }

 /* ---------- render ---------- */
 function render() {
  var o = S.role === "owner";
  document.body.classList.toggle("is-staff", !o);
  $("#roles").innerHTML = '<button class="' + (o ? "cur" : "") + '" data-act="role" data-v="owner">Owner</button><button class="' + (!o ? "cur" : "") + '" data-act="role" data-v="staff">Staff</button>';
  var tabs = [["today", "Today"], ["stock", "Stock"], ["ledger", "Ledger"], ["cal", "Calendar"]];
  var un = unverified().length;
  $("#tabs").hidden = !o;
  $("#tabs").innerHTML = tabs.map(function (t) { return '<button class="' + (S.tab === t[0] ? "cur" : "") + '" data-act="tab" data-v="' + t[0] + '">' + ICON[t[0]] + "<span>" + t[1] + "</span>" + (t[0] === "ledger" && un ? '<i class="dot">' + un + "</i>" : "") + "</button>"; }).join("");
  var body = !o ? vStaff() : S.tab === "stock" ? vStock() : S.tab === "ledger" ? vLedger() : S.tab === "cal" ? vCal() : vToday();
  var keep = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("search");
  var pos = keep ? document.activeElement.selectionStart : 0;
  $("#app").innerHTML = body;
  if (keep) { var s = $("#app .search"); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }
  $("#off").hidden = !S.off; if (S.off) $("#off").textContent = "Demo time: " + nice(today()) + " · tap to return to today";
 }

 /* ---------- events ---------- */
 document.addEventListener("click", function (ev) {
  var el = ev.target.closest("[data-act]"); if (!el) return;
  var a = el.dataset.act, v = el.dataset.v;
  if (a === "role") { S.role = v; save(); closeSheet(); render(); window.scrollTo(0, 0); }
  else if (a === "tab") { S.tab = v; save(); render(); window.scrollTo(0, 0); }
  else if (a === "cat") { view.cat = v; render(); }
  else if (a === "lf") { view.lf = v; render(); }
  else if (a === "item") openItem(v);
  else if (a === "close") closeSheet();
  else if (a === "count") openCount();
  else if (a === "supplier") openSupplier();
  else if (a === "start") pickItem(v);
  else if (a === "fcat") { view.form.cat = v; renderPick(); }
  else if (a === "pickit") { view.form.item = v; view.form.step = "form"; view.form.q = ""; view.form.rate = undefined; renderForm(); }
  else if (a === "back") { view.form.step = "pick"; renderPick(); }
  else if (a === "qd") { var F = view.form, it = item(F.item), n = parseFloat(F.q) || 0; F.q = String(Math.max(0, Math.round((n - (it.unit === "pcs" ? 10 : 1)) * 100) / 100)); $("#fq").value = F.q; calcForm(); }
  else if (a === "qu") { var F2 = view.form, it2 = item(F2.item), n2 = parseFloat(F2.q) || 0; F2.q = String(Math.round((n2 + (it2.unit === "pcs" ? 10 : 1)) * 100) / 100); $("#fq").value = F2.q; calcForm(); }
  else if (a === "qadd") { var F3 = view.form, n3 = parseFloat(F3.q) || 0; F3.q = String(Math.round((n3 + parseFloat(v)) * 100) / 100); $("#fq").value = F3.q; calcForm(); }
  else if (a === "reason") { view.form.reason = v; el.parentNode.querySelectorAll(".fc").forEach(function (b) { b.classList.toggle("cur", b === el); }); }
  else if (a === "save") saveForm();
  else if (a === "verify") { var e = S.ledger.filter(function (x) { return x.id === Number(v); })[0]; e.ok = true; save(); render(); toast("Verified"); }
  else if (a === "verifyall") { unverified().forEach(function (x) { x.ok = true; }); save(); render(); toast("All entries verified"); }
  else if (a === "edit") openEdit(v);
  else if (a === "saveedit") {
   var en = S.ledger.filter(function (x) { return x.id === Number(v); })[0], itx = item(en.it), nq = parseFloat($("#eq").value);
   if (!(nq >= 0)) { toast("Type the right quantity"); return; }
   var oldD = delta(en); en.was = en.q; en.q = nq; itx.qty = Math.max(0, Math.round((itx.qty - oldD + delta(en)) * 1000) / 1000); en.ok = true;
   var nt = ($("#en").value || "").trim(); if (nt) en.note = nt;
   save(); closeSheet(); render(); toast("Fixed and verified");
  }
  else if (a === "savecount") {
   var i3 = item(v), c = $("#cq").value, rl = parseFloat($("#rl").value);
   if (rl >= 0) i3.reorder = rl;
   if (c !== "" && parseFloat(c) >= 0) {
    var diff = Math.round((parseFloat(c) - i3.qty) * 1000) / 1000;
    if (diff !== 0) addEntry("fix", v, diff, undefined, "Owner", "Counted " + num(parseFloat(c)) + ", app said " + num(i3.qty), true);
   }
   save(); closeSheet(); render(); toast("Saved");
  }
  else if (a === "savecnt") {
   var n = 0, tot = 0;
   document.querySelectorAll("[data-cnt]").forEach(function (inp) {
    if (inp.value === "") return;
    var itn = item(inp.dataset.cnt), cnt = parseFloat(inp.value); if (!(cnt >= 0)) return;
    var df = Math.round((cnt - itn.qty) * 1000) / 1000;
    if (df !== 0) { addEntry("fix", itn.id, df, undefined, "Owner", "Daily count: counted " + num(cnt) + ", app said " + num(itn.qty), true); n++; tot += df * itn.rate; }
   });
   closeSheet(); render(); toast(n ? n + " items fixed · " + (tot < 0 ? "missing " : "extra ") + rs(Math.abs(tot)) : "Count matches the app");
  }
  else if (a === "mon") { var p = view.cal.split("-").map(Number); var d = new Date(p[0], p[1] - 1 + Number(v), 1); view.cal = d.getFullYear() + "-" + pad(d.getMonth() + 1); render(); }
  else if (a === "day") { view.day = v; render(); }
  else if (a === "allev") { view.all = !view.all; render(); }
  else if (a === "jump") {
   var ids = { uttar: "uttar", dhuleti: "dhuleti", diwali: "diwali" };
   if (v === "0") S.off = 0; else { var evn = D.events.filter(function (e) { return e.id === ids[v]; })[0]; var rt = new Date(); rt.setHours(0, 0, 0, 0); S.off = Math.round((addD(pd(evn.start), -5) - rt) / 864e5); }
   var tt = today(); view.cal = tt.getFullYear() + "-" + pad(tt.getMonth() + 1); view.day = ys(tt); save(); render(); window.scrollTo(0, 0);
  }
  else if (a === "back0") { S.off = 0; save(); render(); }
  else if (a === "reset") { if (el.dataset.arm) { S = fresh(); save(); view.cal = null; view.day = null; closeSheet(); render(); toast("Sample data restored"); } else { el.dataset.arm = "1"; el.textContent = "Tap again to reset"; setTimeout(function () { el.dataset.arm = ""; el.textContent = "Reset sample data"; }, 3000); } }
  else if (a === "copy") {
   var txt = decodeURIComponent(el.dataset.txt);
   var done = function () { toast("Copied. Paste it in WhatsApp"); };
   if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
   else { fallbackCopy(txt); done(); }
  }
 });
 function fallbackCopy(t) { var x = document.createElement("textarea"); x.value = t; x.style.position = "fixed"; x.style.opacity = "0"; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(x); }

 document.addEventListener("input", function (ev) {
  var el = ev.target, k = el.dataset && el.dataset.live; if (!k) return;
  if (k === "q") { view.q = el.value; render(); }
  else if (k === "fsearch") { view.form.search = el.value; renderPick(); }
  else if (k === "fq") { view.form.q = el.value; calcForm(); }
  else if (k === "fr") { view.form.rate = el.value; calcForm(); }
  else if (k === "cq") {
   var id = $("[data-act=savecount]").dataset.v, it = item(id), c = parseFloat(el.value), d = $("#cdiff");
   d.textContent = el.value === "" ? "Type what you counted. The app shows the difference." : c >= it.qty ? (c === it.qty ? "Matches the app." : "Extra " + num(c - it.qty) + " " + it.unit + " (" + rs((c - it.qty) * it.rate) + ")") : "Missing " + num(it.qty - c) + " " + it.unit + " (" + rs((it.qty - c) * it.rate) + ")";
  }
 });
 document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape" && !$("#sheet").hidden) closeSheet();
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("tr")) { ev.preventDefault(); openItem(ev.target.dataset.v); }
 });
 $("#off").addEventListener("click", function () { S.off = 0; save(); view.cal = null; view.day = null; render(); });

 S = load();
 render();
 window.VSDEBUG = { S: function () { return S; }, daysLeft: daysLeft, status: status, buyList: buyList };
})();
