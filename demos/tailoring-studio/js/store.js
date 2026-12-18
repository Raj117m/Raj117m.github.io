/* State, rules and permissions. Data lives in localStorage under the tailorstudio- prefix. */
(function () {
  var TS = window.TS;
  var KEY = TS.PREFIX + 'data';
  var state = null, subs = [], seq = 0;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.v === TS.DATA_VERSION) return d;
      }
    } catch (e) { /* fall through to seed */ }
    return fresh();
  }
  function fresh() {
    return { v: TS.DATA_VERSION, config: TS.defaultConfig(), staff: TS.defaultStaff(), orders: TS.seedOrders(Date.now()) };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked: keep working in memory */ }
  }
  function emit(info) { subs.forEach(function (f) { f(info || {}); }); }
  function uid() { seq += 1; return 'h' + Date.now().toString(36) + seq; }
  function nowIso() { return new Date().toISOString(); }

  state = load();

  var S = (TS.store = {});
  S.get = function () { return state; };
  S.subscribe = function (f) { subs.push(f); };
  S.config = function () { return state.config; };
  S.staff = function () { return state.staff; };
  S.person = function (id) { return state.staff.filter(function (s) { return s.id === id; })[0] || null; };
  S.tailors = function () { return state.staff.filter(function (s) { return s.role === 'tailor'; }); };
  S.stageName = function (n) { return state.config.stages[n - 1] || ('Stage ' + n); };
  S.friendly = function (n) { return state.config.friendly[n - 1] || S.stageName(n); };
  S.byCode = function (code) {
    code = String(code || '').trim().toUpperCase();
    return state.orders.filter(function (o) { return o.code === code; })[0] || null;
  };
  S.byId = function (id) { return state.orders.filter(function (o) { return o.id === id; })[0] || null; };

  /* ---- derived facts ---- */
  S.balance = function (o) { return Math.max(0, o.price - o.advance - o.paid); };
  S.isPending = function (o) { return o.stage === 2 && !o.cut; };
  S.todayStr = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString().slice(0, 10); };
  S.daysLate = function (o) {
    if (o.stage >= 10) return 0;
    var a = new Date(o.due + 'T00:00:00'), b = new Date(S.todayStr() + 'T00:00:00');
    return Math.round((b - a) / 864e5);
  };
  S.isOverdue = function (o) { return S.daysLate(o) > 0; };
  S.hasBalanceDue = function (o) { return o.stage >= 10 && S.balance(o) > 0; };
  S.pendingCount = function () { return state.orders.filter(S.isPending).length; };

  /* Orders a person may see. Tailors see only the orders assigned to them. */
  S.visible = function (u) {
    if (!u) return [];
    if (u.role === 'tailor') return state.orders.filter(function (o) { return o.tailorId === u.id; });
    return state.orders.slice();
  };

  /* When each stage was entered, and which stages the order has been through. */
  S.stageTimes = function (o) {
    var t = {};
    o.history.forEach(function (h) {
      if (h.to == null) return;
      if ((h.kind === 'undo' || h.kind === 'jump') && h.from != null && h.to < h.from) {
        for (var s = h.to + 1; s <= 11; s++) delete t[s];
      }
      t[h.to] = h.at;
    });
    return t;
  };

  /* ---- permissions ---- */
  var P = (TS.can = {});
  P.manage = function (u) { return !!u && (u.role === 'owner' || u.role === 'manager'); };
  P.price = P.manage;
  P.phone = P.manage;
  P.create = P.manage;
  P.assign = P.manage;
  P.pay = P.manage;
  P.settings = function (u) { return !!u && u.role === 'owner'; };
  P.jump = P.manage;
  P.multi = P.manage;
  P.see = function (u, o) { return !!u && (u.role !== 'tailor' || o.tailorId === u.id); };
  P.nextStage = function (o) { return TS.FLOW[o.stage] ? TS.FLOW[o.stage].next : null; };
  P.altStages = function (o) { return (TS.FLOW[o.stage] && TS.FLOW[o.stage].alt) || []; };
  P.moveTo = function (u, o, to) {
    if (!P.see(u, o)) return false;
    if (P.manage(u)) return true;
    if (u.role === 'tailor') return TS.TAILOR_STAGES.indexOf(o.stage) > -1 && to === P.nextStage(o);
    return false;
  };
  P.undoEntry = function (o) {
    for (var i = o.history.length - 1; i >= 0; i--) {
      var h = o.history[i];
      if ((h.kind === 'move' || h.kind === 'jump') && !h.undone) return h;
    }
    return null;
  };
  P.undo = function (u, o) {
    var h = P.undoEntry(o);
    if (!h || !P.see(u, o)) return false;
    return P.manage(u) || h.by === u.id;
  };

  /* ---- actions ---- */
  function applyMove(o, to, u, kind, note) {
    var from = o.stage;
    var entry = { id: uid(), at: nowIso(), by: u.id, from: from, to: to, kind: kind, note: note || '', prevCut: o.cut };
    o.history.push(entry);
    o.stage = to;
    o.cut = to >= 3;
    return entry;
  }

  /* opts: { kind: 'move'|'jump', note, override } */
  S.move = function (id, to, u, opts) {
    opts = opts || {};
    var o = S.byId(id);
    if (!o) return { ok: false, error: 'Order not found' };
    var kind = opts.kind || 'move';
    if (kind === 'jump' ? !P.jump(u) : !P.moveTo(u, o, to)) return { ok: false, error: 'You cannot move this order' };
    if (to === o.stage) return { ok: false, error: 'Already at that stage' };
    if (to === 11 && S.balance(o) > 0 && !(opts.override && P.manage(u) && opts.note)) {
      return { ok: false, needsOverride: true, balance: S.balance(o) };
    }
    var from = o.stage;
    var note = opts.note || '';
    if (to === 11 && S.balance(o) > 0) note = 'Closed with ' + TS.inr(S.balance(o)) + ' still due. ' + note;
    var entry = applyMove(o, to, u, kind, note);
    save(); emit({ type: kind, order: o, from: from, to: to, entry: entry });
    return { ok: true, order: o, from: from, to: to, entry: entry };
  };

  S.undo = function (id, u) {
    var o = S.byId(id);
    if (!o || !P.undo(u, o)) return { ok: false };
    var h = P.undoEntry(o), from = o.stage;
    h.undone = true;
    o.history.push({ id: uid(), at: nowIso(), by: u.id, from: from, to: h.from, kind: 'undo', note: '', ref: h.id });
    o.stage = h.from;
    o.cut = !!h.prevCut;
    save(); emit({ type: 'undo', order: o, from: from, to: h.from });
    return { ok: true, order: o, from: from, to: h.from };
  };

  S.create = function (d, u) {
    if (!P.create(u)) return null;
    var n = 1001;
    state.orders.forEach(function (o) { n = Math.max(n, parseInt(o.code.slice(3), 10) + 1); });
    var stage = d.needsWash ? 1 : 2;
    var o = {
      id: 'o' + Date.now().toString(36), code: 'TS-' + n,
      customer: { name: d.name.trim(), phone: d.phone.trim() },
      garment: d.garment, fabric: { name: d.fabricName.trim() || 'Fabric to be confirmed', source: d.source, metres: Number(d.metres) || 0 },
      measurements: d.measurements || {}, price: Number(d.price) || 0, advance: Number(d.advance) || 0, paid: 0,
      tailorId: d.tailorId || null, due: d.due, stage: stage, cut: false, notes: [], created: nowIso(),
      history: []
    };
    if (d.note && d.note.trim()) o.notes.push({ at: nowIso(), by: u.id, text: d.note.trim() });
    o.history.push({ id: uid(), at: nowIso(), by: u.id, from: null, to: stage, kind: 'created', note: '', prevCut: false });
    state.orders.unshift(o);
    save(); emit({ type: 'create', order: o });
    return o;
  };

  S.addPayment = function (id, amount, u) {
    var o = S.byId(id); amount = Math.round(Number(amount));
    if (!o || !P.pay(u) || !(amount > 0)) return false;
    amount = Math.min(amount, S.balance(o));
    if (!amount) return false;
    o.paid += amount;
    o.history.push({ id: uid(), at: nowIso(), by: u.id, from: null, to: null, kind: 'payment', note: TS.inr(amount) + ' received' });
    save(); emit({ type: 'payment', order: o });
    return amount;
  };
  S.assign = function (id, tailorId, u) {
    var o = S.byId(id);
    if (!o || !P.assign(u)) return false;
    o.tailorId = tailorId || null;
    var p = S.person(tailorId);
    o.history.push({ id: uid(), at: nowIso(), by: u.id, from: null, to: null, kind: 'assign', note: p ? 'Assigned to ' + p.name : 'Unassigned' });
    save(); emit({ type: 'assign', order: o });
    return true;
  };
  S.addNote = function (id, text, u) {
    var o = S.byId(id);
    if (!o || !P.see(u, o) || !text.trim()) return false;
    o.notes.push({ at: nowIso(), by: u.id, text: text.trim() });
    save(); emit({ type: 'note', order: o });
    return true;
  };
  S.saveConfig = function (patch) {
    Object.keys(patch).forEach(function (k) { state.config[k] = patch[k]; });
    save(); emit({ type: 'config' });
  };
  S.saveStaff = function (id, patch) {
    var p = S.person(id); if (!p) return;
    Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
    save(); emit({ type: 'staff' });
  };
  S.reset = function () {
    state = fresh(); save(); emit({ type: 'reset' });
  };
})();
