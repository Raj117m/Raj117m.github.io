/* The working parts behind the owner's Manage screens: editable rules, challenges, online orders, corrections, expiry and records.
   No DOM here. Every change to points is a new ledger line; nothing is edited or deleted. */
(function (root) {
  var db = root.storageAdapter, logic = root.logic, R = logic.RULES, DAY = 86400000;
  var ROLES = {
    owner: { name: 'Owner', can: 'Everything, including rules and staff', tabs: ['today', 'counter', 'board', 'messages', 'manage'], parts: ['orders', 'challenges', 'friends', 'codes', 'reports', 'goals', 'rules', 'staff', 'members'] },
    review: { name: 'Review staff', can: 'Approves posts and friends', tabs: ['review', 'manage'], parts: ['friends'] },
    studio: { name: 'Studio staff', can: 'Adds bills and empties at the counter', tabs: ['counter', 'refills'], parts: [] },
    support: { name: 'Support', can: 'Looks up a member, asks the owner for corrections', tabs: ['manage'], parts: ['members'] },
    finance: { name: 'Finance', can: 'Reads and downloads reports, changes nothing', tabs: ['manage'], parts: ['codes', 'reports'] }
  };
  var self = { role: 'owner', ROLES: ROLES };
  function iso() { return new Date().toISOString(); }
  function config() { return db.get('settings', 'config') || {}; }
  function log(what) { db.upsert('audit', { at: iso(), by: ROLES[self.role].name, what: what }); }
  function add(memberId, entry) { return db.upsert('ledger', Object.assign({ memberId: memberId, amountPaise: 0, receiptId: '', at: iso() }, entry)); }
  function mine(memberId) { return db.query('ledger', function (e) { return e.memberId === memberId; }); }
  function name(id) { var m = db.get('members', id); return m ? m.name : 'Unknown'; }

  /* ---- Rules ---- */
  function launchOn() { var t = logic.dayKey(new Date()); return (!R.launchStart || t >= R.launchStart) && (!R.launchEnd || t <= R.launchEnd); }
  function apply() {
    var c = config();
    Object.assign(R, c.rules);
    logic.EARN.forEach(function (a) { Object.assign(a, (c.acts || {})[a.slug]); });
    (c.bonus || []).forEach(function (n, i) { logic.MILESTONES[i][1] = n; });
    (c.leagues || []).forEach(function (n, i) { logic.TIERS[i].at = n; });
    R.welcome = launchOn() ? R.welcomeLaunch : R.welcomeNormal;
    logic.EARN[0].pts = R.pointsPer100 + ' per ₹100';
    db.ruleVersion = c.version || 1;
  }
  /* next: { rules, acts, bonus }. Old versions stay on record. */
  function saveRules(next, changes) {
    if (!changes.length) return 0;
    var c = config(), v = (c.version || 1) + 1;
    db.upsert('settings', Object.assign({}, c, { version: v, rules: Object.assign({}, c.rules, next.rules), acts: Object.assign({}, c.acts, next.acts), bonus: next.bonus || c.bonus, leagues: next.leagues || c.leagues }));
    db.upsert('versions', { v: v, at: iso(), by: ROLES[self.role].name, changes: changes });
    log('Rules version ' + v + ': ' + changes.join('; '));
    apply();
    return v;
  }

  /* ---- Challenges ---- */
  function challenge(c) {
    var used = 0, today = logic.dayKey(new Date());
    db.query('claims', function (x) { return x.act === 'ch:' + c.id; }).forEach(function (x) { if (x.status === 'pending' || x.status === 'clarify' || x.status === 'approved') used += x.pts || c.pts; });
    return { used: used, state: c.paused ? 'Paused' : today < c.start ? 'Starts later' : today > c.end ? 'Ended' : used + c.pts > c.budget ? 'Budget used up' : 'Running' };
  }
  function asAct(c) { return { slug: 'ch:' + c.id, group: 'Challenge', title: c.title, pts: c.pts, kind: 'review', per: 'ever', limit: c.each, proof: c.proof, how: c.how, end: c.end }; }
  function act(slug) {
    slug = String(slug || '');
    if (slug.slice(0, 3) === 'ch:') { var c = db.get('challenges', slug.slice(3)); return c && asAct(c); }
    return logic.EARN.filter(function (a) { return a.slug === slug; })[0];
  }
  /* Everything a member can do now. Switched-off activities are left out. */
  function acts() {
    return db.list('challenges').filter(function (c) { return challenge(c).state === 'Running'; }).map(asAct)
      .concat(logic.EARN.filter(function (a) { return a.on !== false; }));
  }

  /* ---- Posts: one shared monthly budget, and the same link pays once ---- */
  var MEDIA = ['photo', 'unboxing', 'reel', 'tag'];
  function contentUsed() {
    var month = logic.dayKey(new Date()).slice(0, 7);
    return db.query('ledger', function (e) { return (e.kind === 'earn' || e.kind === 'reverse') && e.act && (MEDIA.indexOf(e.act) >= 0 || e.act.slice(0, 3) === 'ch:') && logic.dayKey(new Date(e.at)).slice(0, 7) === month; }).reduce(function (n, e) { return n + e.coins; }, 0);
  }
  function plainLink(v) { return String(v).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/$/, ''); }
  function repeated(proof, exceptId) {
    var key = plainLink(proof);
    return db.query('claims', function (c) { return c.id !== exceptId && c.status !== 'rejected' && plainLink(c.proof) === key; })[0];
  }
  function decide(id, status, note) {
    var c = db.get('claims', id), a = c && act(c.act), pts = c && (c.pts || a.pts);
    if (!c || (c.status !== 'pending' && !(c.status === 'approved' && status === 'reversed'))) return { error: 'This one was already decided.' };
    if (status !== 'approved' && !note) return { error: 'Write a short reason first. She will see it.' };
    if (status === 'approved' && (MEDIA.indexOf(c.act) >= 0 || c.act.slice(0, 3) === 'ch:') && contentUsed() + pts > R.contentBudget) return { error: 'This month’s budget for posts is used up. Raise it in Manage, Rules.' };
    db.upsert('claims', Object.assign({}, c, { status: status, note: note || '', decidedAt: iso(), by: ROLES[self.role].name, pts: pts, rule: db.ruleVersion }));
    if (status === 'approved') add(c.memberId, { kind: 'earn', act: c.act, claimId: id, coins: pts, note: a.title });
    if (status === 'reversed') add(c.memberId, { kind: 'reverse', act: c.act, claimId: id, coins: -pts, note: 'Taken back: ' + a.title + '. ' + note });
    log({ approved: 'Approved', rejected: 'Declined', clarify: 'Asked for more on', reversed: 'Took back' }[status] + ' “' + a.title + '” from ' + name(c.memberId) + (note ? ': ' + note : ''));
    return { pts: pts };
  }

  /* ---- Online orders. A real shop event would call the same functions. ---- */
  function newOrder(memberId, number, paise, used) {
    var m = db.get('members', memberId), id = logic.normaliseReceipt(number), have = mine(memberId).reduce(function (n, e) { return n + e.coins; }, 0);
    var error = !m ? 'Pick a member from the list.' : !paise ? 'Enter the order in rupees.' : m.paused ? 'This member is paused.' : db.get('orders', id) ? 'Order ' + id + ' is already here. Each order counts once.' : logic.receiptError(id, db.list('ledger'));
    if (!error && used && used < R.minRedeem) error = 'The least that can be used is ' + R.minRedeem + ' points.';
    if (!error && used > logic.maxRedeem(have, paise)) error = 'This order allows up to ' + logic.maxRedeem(have, paise) + ' points.';
    if (error) return { error: error };
    var net = paise - logic.creditPaise(used || 0);
    db.upsert('orders', { id: id, memberId: memberId, paise: paise, used: used || 0, net: net, status: 'pending', at: iso() });
    if (used) add(memberId, { kind: 'redeem', coins: -used, order: id, note: 'Points used on order ' + id });
    log('Order ' + id + ' paid by ' + m.name);
    return { points: logic.purchasePoints(net) };
  }
  function completeOrder(id) {
    var o = db.get('orders', id), m = o && db.get('members', o.memberId);
    if (!o || o.status !== 'pending') return 0;
    var pts = logic.purchasePoints(o.net);
    db.upsert('orders', Object.assign({}, o, { status: 'completed', earned: pts, doneAt: iso() }));
    add(o.memberId, { kind: 'purchase', coins: pts, amountPaise: o.net, receiptId: id, order: id, note: 'Online order ' + id });
    root.people.referralPurchase(m, o.net, id);
    log('Order ' + id + ' completed, ' + pts + ' points added');
    return pts;
  }
  function refundOrder(id, paise) {
    var o = db.get('orders', id);
    if (!o || o.status === 'refunded' || o.status === 'cancelled') return { error: 'This order is already closed.' };
    if (!paise || paise > o.net) return { error: 'Enter an amount up to ₹' + o.net / 100 + '.' };
    var net = o.net - paise, done = o.status !== 'pending', back = done ? logic.purchasePoints(o.net) - logic.purchasePoints(net) : 0, m = db.get('members', o.memberId);
    db.upsert('orders', Object.assign({}, o, { net: net, refunded: (o.refunded || 0) + paise, status: net ? o.status : done ? 'refunded' : 'cancelled' }));
    if (done) add(o.memberId, { kind: 'reverse', coins: -back, amountPaise: -paise, full: !net, order: id, note: 'Refund on order ' + id });
    if (!net && o.used) add(o.memberId, { kind: 'restore', coins: o.used, order: id, note: 'Points returned from order ' + id });
    var friend = 0;
    if (done && m.referredBy && net <= R.referralMinPaise && mine(m.referredBy).some(function (e) { return e.ref === 'buy' && e.of === m.id && e.order === id; })) friend = takeBack(m.referredBy, m.id, 'order refunded', false);
    log('Refund on order ' + id + ', ' + back + ' points taken back');
    return { back: back, friend: friend };
  }

  /* ---- Friends ---- */
  function takeBack(referrerId, friendId, reason, joinToo) {
    var total = 0;
    logic.referralBack(mine(referrerId), friendId, joinToo).forEach(function (r) { total -= r.coins; add(referrerId, Object.assign(r, { note: r.note + ': ' + reason })); });
    if (total) log('Took back ' + total + ' friend points from ' + name(referrerId) + ': ' + reason);
    return total;
  }
  function decideHold(id, ok) {
    var x = db.get('holds', id);
    if (!x || x.status !== 'waiting') return;
    db.upsert('holds', Object.assign({}, x, { status: ok ? 'allowed' : 'blocked' }));
    if (ok) add(x.memberId, { kind: 'referral', ref: 'reg', of: x.friendId, coins: R.referralReg, note: x.friend + ' joined with your link' });
    else { var f = db.get('members', x.friendId); if (f) db.upsert('members', Object.assign({}, f, { referredBy: undefined })); }
    log((ok ? 'Allowed' : 'Blocked') + ' friend ' + x.friend + ' for ' + name(x.memberId));
  }

  /* ---- Corrections. Always a new line with a reason. Support can only ask. ---- */
  function correct(memberId, points, reason) {
    var why = String(reason || '').trim();
    if (!db.get('members', memberId)) return { error: 'Pick a member from the list.' };
    if (!points || Math.abs(points) > 50000 || points % 1) return { error: 'Enter whole points, up to 50,000.' };
    if (why.length < 5) return { error: 'Write the reason, at least 5 letters.' };
    if (self.role !== 'owner') { db.upsert('requests', { memberId: memberId, points: points, reason: why, by: ROLES[self.role].name, at: iso(), status: 'waiting' }); log('Asked for a correction of ' + points + ' for ' + name(memberId) + ': ' + why); return { asked: true }; }
    add(memberId, { kind: 'adjust', coins: points, by: ROLES[self.role].name, note: 'Correction: ' + why });
    log('Corrected ' + name(memberId) + ' by ' + points + ': ' + why);
    return {};
  }
  function decideRequest(id, ok) {
    var q = db.get('requests', id);
    if (!q || q.status !== 'waiting' || self.role !== 'owner') return;
    db.upsert('requests', Object.assign({}, q, { status: ok ? 'approved' : 'declined' }));
    if (ok) correct(q.memberId, q.points, q.reason + ' (asked by ' + q.by + ')'); else log('Declined a correction for ' + name(q.memberId));
  }
  function pause(memberId, reason) {
    var m = db.get('members', memberId);
    db.upsert('members', Object.assign({}, m, { paused: reason || undefined }));
    log((reason ? 'Paused ' + m.name + ': ' + reason : 'Opened ' + m.name + ' again'));
  }

  /* ---- Once a day: expiry, birthdays, and orders whose return time is over ---- */
  function daily() {
    var now = Date.now(), by = new Map(), out = [], d = new Date(), month = d.getMonth() + 1, bday = act('birthday');
    db.query('orders', function (o) { return o.status === 'pending' && Date.parse(o.at) + R.holdDays * DAY < now; }).forEach(function (o) { completeOrder(o.id); });
    db.list('ledger').forEach(function (e) { if (!by.has(e.memberId)) by.set(e.memberId, []); by.get(e.memberId).push(e); });
    by.forEach(function (list, id) {
      var gone = logic.lots(list).filter(function (l) { return l.left > 0 && l.end <= now; });
      if (gone.length) out.push({ memberId: id, kind: 'expire', coins: -gone.reduce(function (n, l) { return n + l.left; }, 0), amountPaise: 0, receiptId: '', note: 'Points expired', at: new Date(gone[gone.length - 1].end).toISOString() });
    });
    if (bday.on !== false) db.query('members', function (m) { return m.birthMonth === month; }).forEach(function (m) {
      if (!(by.get(m.id) || []).some(function (e) { return e.act === 'birthday' && new Date(e.at).getFullYear() === d.getFullYear(); })) out.push({ memberId: m.id, kind: 'earn', act: 'birthday', coins: bday.pts, amountPaise: 0, receiptId: '', note: 'Birthday gift', at: iso() });
    });
    if (out.length) db.upsert('ledger', out);
    return out.length;
  }

  /* ---- Reports ---- */
  function report(days) {
    var from = days ? Date.now() - days * DAY : 0, r = { given: 0, used: 0, expired: 0, back: 0, by: {} }, buys = {}, regs = 0, shopped = 0, friendCost = 0, content = 0;
    db.list('ledger').forEach(function (e) {
      if (Date.parse(e.at) < from) return;
      if (e.kind === 'redeem') r.used -= e.coins;
      else if (e.kind === 'restore') r.used -= e.coins;
      else if (e.kind === 'expire') r.expired -= e.coins;
      else if (e.coins < 0) r.back -= e.coins;
      else {
        r.given += e.coins;
        var a = e.kind === 'earn' && act(e.act), k = e.kind === 'purchase' ? 'Shopping' : e.kind === 'referral' ? 'Friends' : e.kind === 'adjust' ? 'Corrections' : e.act === 'welcome' ? 'Welcome points' : e.act === 'refill' ? 'Refills on time' : a ? a.title : 'Other';
        r.by[k] = (r.by[k] || 0) + e.coins;
      }
      if (e.kind === 'purchase') buys[e.memberId] = (buys[e.memberId] || 0) + 1;
      if (e.kind === 'referral') { friendCost += e.coins; if (e.ref === 'reg') regs++; if (e.ref === 'buy') shopped++; if (e.ref === 'buyback') shopped--; }
      if (e.act && (MEDIA.indexOf(e.act) >= 0 || e.act.slice(0, 3) === 'ch:')) content += e.coins;
    });
    var who = Object.keys(buys);
    r.live = db.list('ledger').reduce(function (n, e) { return n + e.coins; }, 0);
    r.held = db.query('vouchers', function (v) { return v.status === 'reserved'; }).reduce(function (n, v) { return n + v.points; }, 0);
    r.repeat = who.length ? Math.round(who.filter(function (k) { return buys[k] > 1; }).length / who.length * 100) : 0;
    r.friendRate = regs ? Math.round(shopped / regs * 100) : 0; r.friendEach = shopped ? Math.round(friendCost / shopped) : 0; r.shopped = shopped; r.content = content;
    return r;
  }
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { var s = String(v === undefined || v === null ? '' : v); return '"' + (typeof v === 'number' ? s : logic.escapeCell(s)).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'); }
  function sheet(kind) {
    if (kind === 'members') { var sums = logic.summarise(db.list('members'), db.list('ledger')); return csv([['code', 'name', 'joined', 'points', 'spent_rupees', 'visits', 'paused']].concat(db.list('members').map(function (m) { var t = sums.get(m.id); return [m.code, m.name, m.joinedAt.slice(0, 10), t.coins, t.spendPaise / 100, t.visits, m.paused || '']; }))); }
    if (kind === 'points') { var codes = {}; db.list('members').forEach(function (m) { codes[m.id] = m.code; }); return csv([['id', 'date', 'member', 'type', 'points', 'bill_rupees', 'receipt', 'note', 'rule_version']].concat(db.list('ledger').map(function (e) { return [e.id, e.at, codes[e.memberId], e.kind, e.coins, e.amountPaise / 100, e.receiptId, e.note, e.rule || 1]; }))); }
    return csv([['date', 'who', 'what']].concat(db.list('audit').map(function (x) { return [x.at, x.by, x.what]; })));
  }

  root.programme = Object.assign(self, { apply: apply, launchOn: launchOn, saveRules: saveRules, challenge: challenge, act: act, acts: acts, contentUsed: contentUsed, repeated: repeated, decide: decide,
    newOrder: newOrder, completeOrder: completeOrder, refundOrder: refundOrder, takeBack: takeBack, decideHold: decideHold, correct: correct, decideRequest: decideRequest, pause: pause, daily: daily, report: report, sheet: sheet, log: log, config: config });
})(typeof window !== 'undefined' ? window : globalThis);
