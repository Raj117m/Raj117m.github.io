/* Owner, Manage: rules, challenges, online orders, friends, members, reward codes, reports and staff. */
(function () {
  var h = ui.h, db = storageAdapter, R = logic.RULES, P = programme;
  var MENU = [['Run it', [['orders', 'Online orders and refunds'], ['challenges', 'Start or stop a challenge'], ['friends', 'Who brought whom'], ['codes', 'Codes waiting, used or ended']]],
    ['See results', [['reports', 'Points given and used, Excel files'], ['goals', 'Your own goals and how close they are']]],
    ['Set up', [['rules', 'Points, limits, leagues and dates'], ['staff', 'Who can see what']]]];
  ui.managePart = function (p) { if (p !== undefined) state.part = p; return state.part; };
  ui.openMember = function (id) { state.part = 'members'; state.member = id; };
  var PARTS = { goals: 'Targets', rules: 'Rules', challenges: 'Challenges', orders: 'Online orders', friends: 'Friends', members: 'Members', codes: 'Reward codes', reports: 'Reports', staff: 'Staff' };
  var state = { part: '', member: '', days: 30, range: 0, refund: '', form: false };
  var ORDER = { pending: 'Waiting', completed: 'Completed', refunded: 'Refunded', cancelled: 'Cancelled' };
  function rows(list, empty) { return list.length ? h('ul', { class: 'rows' }, list) : h('p', { class: 'soft' }, empty); }
  function row(title, detail, end) { return h('li', {}, h('div', {}, h('p', {}, title), detail && h('p', { class: 'soft' }, detail)), end); }
  function btn(text, fn, quiet) { return h('button', { type: 'button', class: 'btn' + (quiet ? ' quiet' : ''), onclick: fn }, text); }
  function whole(v) { return /^\d{1,7}$/.test(String(v).trim()) ? +v : null; }
  function newest(a, b) { return a.at < b.at ? 1 : -1; }

  ui.manage = function (d, redraw, want) {
    var parts = P.ROLES[P.role].parts;
    if (want && PARTS[want]) state.part = want;
    if (parts.length === 1) state.part = parts[0]; else if (parts.indexOf(state.part) < 0) state.part = '';
    function name(id) { var m = d.byId.get(id); return m ? m.name : 'Unknown'; }
    function text(id, label, attrs) { return h('div', { class: 'field' }, h('label', { for: id }, label), h('input', Object.assign({ id: id, name: id, autocomplete: 'off' }, attrs))); }
    function pickMember(id, value) {
      return h('div', { class: 'field' }, h('label', { for: id }, 'Member'), h('input', { id: id, name: id, list: 'people-list', autocomplete: 'off', placeholder: 'Name or code', value: value || '' }),
        h('datalist', { id: 'people-list' }, d.members.slice(0, 200).map(function (m) { return h('option', { value: m.code + ' ' + m.name }); })));
    }
    function find(v) { var q = v.trim().toLowerCase(); return q.length > 2 && d.members.filter(function (m) { return (m.code + ' ' + m.name).toLowerCase() === q || m.code.toLowerCase() === q || m.name.toLowerCase().indexOf(q) === 0; })[0]; }
    function error() { return h('p', { class: 'error', role: 'alert' }); }
    function fail(ev, t) { ev.target.querySelector('.error').textContent = t; }
    function form(cls, submit, kids) { return h('form', { class: cls, novalidate: true, onsubmit: function (ev) { ev.preventDefault(); submit(ev, ev.target.elements); } }, kids); }

    /* ---- Rules ---- */
    var MAIN = [['pointsPer100', 'Points for every ₹100', 1, 100], ['paisePerPoint', 'Paise one point is worth', 1, 1000], ['minRedeem', 'Fewest points to use', 10, 10000], ['maxRedeemPct', 'Most of a bill points can pay (%)', 1, 100],
      ['expiryDays', 'Days before points expire', 30, 1000], ['holdDays', 'Return days before online points unlock', 0, 60], ['referralReg', 'Friend joins', 0, 5000], ['referralBuy', 'Friend’s first purchase', 0, 10000],
      ['referralMin', 'Friend must spend more than (₹)', 0, 100000], ['regCap', 'Friends paid per month, each member', 1, 500], ['contentBudget', 'Points for posts per month, all members', 0, 1000000], ['welcomeLaunch', 'Welcome points during launch', 0, 10000], ['welcomeNormal', 'Welcome points normally', 0, 10000]];
    function rules() {
      var value = function (k) { return k === 'referralMin' ? R.referralMinPaise / 100 : R[k]; };
      function save(ev, f) {
        var next = { rules: {}, acts: {}, bonus: null }, ch = [], bad = '';
        MAIN.forEach(function (x) {
          var n = whole(f[x[0]].value), old = value(x[0]);
          if (n === null || n < x[2] || n > x[3]) bad = bad || x[1] + ': use ' + ui.num(x[2]) + ' to ' + ui.num(x[3]) + '.';
          else if (n !== old) { ch.push(x[1] + ' ' + old + ' to ' + n); if (x[0] === 'referralMin') next.rules.referralMinPaise = n * 100; else next.rules[x[0]] = n; }
        });
        ['launchStart', 'launchEnd'].forEach(function (k) { if (f[k].value !== R[k]) { next.rules[k] = f[k].value; ch.push((k === 'launchStart' ? 'Launch starts ' : 'Launch ends ') + f[k].value); } });
        if (f.launchStart.value > f.launchEnd.value) bad = bad || 'The launch must start before it ends.';
        logic.EARN.forEach(function (a) {
          var o = {}, pts = f['p-' + a.slug], lim = f['l-' + a.slug], on = f['on-' + a.slug].checked;
          if (pts) { var n = whole(pts.value); if (n === null || n > 10000) bad = bad || a.title + ': enter whole points.'; else if (n !== a.pts) { o.pts = n; ch.push(a.title + ' ' + a.pts + ' to ' + n + ' points'); } }
          if (lim) { var l = whole(lim.value); if (!l || l > 100) bad = bad || a.title + ': the limit must be 1 to 100.'; else if (l !== a.limit) { o.limit = l; ch.push(a.title + ' limit ' + a.limit + ' to ' + l); } }
          if (on !== (a.on !== false)) { o.on = on; ch.push(a.title + (on ? ' switched on' : ' switched off')); }
          if (Object.keys(o).length) next.acts[a.slug] = Object.assign({}, (P.config().acts || {})[a.slug], o);
        });
        var bonus = logic.MILESTONES.map(function (m) { var n = whole(f['b-' + m[0]].value); if (n === null) bad = bad || 'Friend bonuses must be whole points.'; else if (n !== m[1]) ch.push(m[0] + ' friends bonus ' + m[1] + ' to ' + n); return n; });
        var leagues = logic.TIERS.map(function (t, i) { if (!i) return 0; var n = whole(f['t-' + i].value); if (n === null) bad = bad || 'League points must be whole numbers.'; else if (n !== t.at) ch.push(t.name + ' league from ' + t.at + ' to ' + n); return n; });
        if (!bad && leagues.some(function (n, i) { return i && n <= leagues[i - 1]; })) bad = 'Each league must need more points than the one before.';
        if (bad) { fail(ev, bad); return; }
        if (!ch.length) { ui.toast('Nothing was changed.'); return; }
        next.bonus = bonus; next.leagues = leagues;
        ui.toast('Saved as version ' + P.saveRules(next, ch) + '. It applies from now on.'); redraw();
      }
      var history = db.list('versions').sort(newest);
      function num(x) { return text(x[0], x[1], { inputmode: 'numeric', value: value(x[0]) }); }
      function fold(title, kids, opened) { return h('details', { class: 'fold', open: opened }, h('summary', {}, h('span', {}, title), ui.icon('next')), h('div', {}, kids)); }
      return [h('h1', {}, 'Rules'), h('p', { class: 'soft' }, 'Change any number yourself. Points already given stay as they are.'),
        form('rules', save, [
          fold('Points and bills', h('div', { class: 'grid' }, MAIN.slice(0, 6).map(num)), true),
          fold('Leagues', [h('p', { class: 'soft' }, 'Points a customer must earn in total to enter. Everyone starts in ' + logic.TIERS[0].name + '.'), h('div', { class: 'grid' }, logic.TIERS.slice(1).map(function (t, i) { return text('t-' + (i + 1), t.name, { inputmode: 'numeric', value: t.at }); }))]),
          fold('Welcome points', [h('div', { class: 'grid' }, MAIN.slice(11).map(num),
            text('launchStart', 'Launch starts', { type: 'date', value: R.launchStart }), text('launchEnd', 'Launch ends', { type: 'date', value: R.launchEnd })),
          h('p', { class: 'soft' }, 'New members get ' + R.welcome + ' points today' + (P.launchOn() ? ', because the launch is running.' : '.'))]),
          fold('Ways to earn', [h('div', { class: 'grid' }, MAIN.slice(10, 11).map(num)), h('ul', { class: 'rows acts-edit' }, logic.EARN.map(function (a) {
            return h('li', {}, h('label', { class: 'tick' }, h('input', { type: 'checkbox', name: 'on-' + a.slug, checked: a.on !== false }), a.title),
              h('div', { class: 'nums' }, typeof a.pts === 'number' && h('label', {}, 'Points', h('input', { name: 'p-' + a.slug, inputmode: 'numeric', value: a.pts })), a.limit && a.per === 'month' && h('label', {}, 'A month', h('input', { name: 'l-' + a.slug, inputmode: 'numeric', value: a.limit }))));
          }), h('li', {}, h('div', {}, h('p', {}, 'Likes, follows and shares'), h('p', { class: 'soft' }, 'Off. Instagram and Facebook give no safe way to check them.'))))]),
          fold('Friends', h('div', { class: 'grid' }, MAIN.slice(6, 10).map(num), logic.MILESTONES.map(function (m) { return text('b-' + m[0], 'Bonus at ' + m[0] + ' friends', { inputmode: 'numeric', value: m[1] }); }))),
          h('button', { type: 'submit', class: 'btn' }, 'Save rules'), error()]),
        h('h2', { class: 'gap' }, 'Earlier versions'), rows(history.map(function (v) { return row('Version ' + v.v, ui.date(v.at, true) + ' · ' + v.by + ' · ' + v.changes.join('; ')); }), 'This is version 1. Every change you save is kept here.')];
    }

    /* ---- Challenges ---- */
    function challenges() {
      function save(ev, f) {
        var t = f['c-title'].value.trim(), how = f['c-how'].value.trim(), pts = whole(f['c-pts'].value), budget = whole(f['c-budget'].value), each = whole(f['c-each'].value), a = f['c-start'].value, b = f['c-end'].value;
        var bad = t.length < 3 || t.length > 80 ? 'Give it a title of 3 to 80 letters.' : how.length < 5 ? 'Say what she has to do.' : !pts ? 'Enter the points for one entry.' : !budget || budget < pts ? 'The budget must cover at least one entry.' : !each || each > 20 ? 'Entries per member must be 1 to 20.' : !a || !b || a > b ? 'Pick a start and an end date.' : '';
        if (bad) { fail(ev, bad); return; }
        db.upsert('challenges', { title: t, how: how, pts: pts, budget: budget, each: each, start: a, end: b, proof: f['c-proof'].value, at: new Date().toISOString() });
        P.log('New challenge “' + t + '”'); state.form = false; ui.toast('The challenge is ready. Members see it under Earn.'); redraw();
      }
      var today = logic.dayKey(new Date()), week = logic.dayKey(new Date(Date.now() + 7 * 86400000));
      return [h('div', { class: 'head' }, h('h1', {}, 'Challenges'), btn(state.form ? 'Cancel' : 'New challenge', function () { state.form = !state.form; redraw(); }, state.form)),
        h('p', { class: 'soft' }, 'A challenge closes by itself on its last day, or when its points run out.'),
        state.form && form('', save, [
          text('c-title', 'Title', { placeholder: 'Show us your night ritual' }), h('label', { for: 'c-how' }, 'What she does'), h('textarea', { id: 'c-how', name: 'c-how', rows: 2, placeholder: 'Post a photo with your night cream.' }),
          h('div', { class: 'grid' }, text('c-pts', 'Points for one entry', { inputmode: 'numeric', value: 200 }), text('c-budget', 'Total points to give away', { inputmode: 'numeric', value: 10000 }), text('c-each', 'Entries per member', { inputmode: 'numeric', value: 1 }),
            h('div', { class: 'field' }, h('label', { for: 'c-proof' }, 'She sends'), h('select', { id: 'c-proof', name: 'c-proof' }, h('option', { value: 'photo' }, 'A photo'), h('option', { value: 'link' }, 'A link'), h('option', { value: 'text' }, 'A few words'))),
            text('c-start', 'Starts', { type: 'date', value: today }), text('c-end', 'Ends', { type: 'date', value: week })),
          h('button', { type: 'submit', class: 'btn' }, 'Start challenge'), error()]),
        rows(db.list('challenges').sort(newest).map(function (c) {
          var s = P.challenge(c);
          return row(h('b', {}, c.title), s.state + ' · ' + c.pts + ' points · ' + ui.date(c.start) + ' to ' + ui.date(c.end) + ' · ' + ui.num(s.used) + ' of ' + ui.num(c.budget) + ' points used',
            (s.state === 'Running' || c.paused) && btn(c.paused ? 'Resume' : 'Pause', function () { db.upsert('challenges', Object.assign({}, c, { paused: !c.paused })); P.log((c.paused ? 'Resumed “' : 'Paused “') + c.title + '”'); redraw(); }, true));
        }), 'No challenges yet.')];
    }

    /* ---- Online orders ---- */
    function orders() {
      function save(ev, f) {
        var m = find(f['o-who'].value), used = f['o-used'].value.trim() ? whole(f['o-used'].value) : 0;
        if (used === null) { fail(ev, 'Points used must be a whole number.'); return; }
        var r = P.newOrder(m && m.id, f['o-no'].value, logic.parseRupees(f['o-amount'].value), used);
        if (r.error) { fail(ev, r.error); return; }
        ui.toast('Order added. ' + r.points + ' points are waiting.'); redraw();
      }
      return [h('h1', {}, 'Online orders'),
        h('p', { class: 'note' }, h('b', {}, 'Your Shopify store is not connected yet. '), 'These are test orders. Once connected, orders and refunds arrive here by themselves.'),
        h('p', { class: 'soft' }, 'Points wait until the ' + R.holdDays + ' return days are over. A refund takes them back.'),
        rows(db.list('orders').sort(newest).slice(0, 30).map(function (o) {
          var open = o.status === 'pending' || o.status === 'completed';
          return h('li', { class: 'order', 'data-order': o.id }, h('div', {}, h('p', {}, h('b', {}, o.id), ' ' + name(o.memberId)),
            h('p', { class: 'soft' }, ORDER[o.status] + ' · ' + ui.rupees(o.net) + (o.refunded ? ' after ' + ui.rupees(o.refunded) + ' refund' : '') + ' · ' + logic.purchasePoints(o.net) + ' points' + (o.status === 'pending' ? ' waiting' : '')),
            state.refund === o.id && form('refund', function (ev, f) {
              var r = P.refundOrder(o.id, logic.parseRupees(f['r-amt'].value));
              if (r.error) { fail(ev, r.error); return; }
              state.refund = ''; ui.toast(r.back + ' points taken back' + (r.friend ? ', and ' + r.friend + ' from the friend who sent her' : '') + '.'); redraw();
            }, [text('r-amt', 'Refund (₹)', { inputmode: 'decimal', value: o.net / 100 }), h('button', { type: 'submit', class: 'btn' }, 'Refund'), error()])),
            open && h('div', { class: 'acts' }, o.status === 'pending' && btn('Complete', function () { ui.toast(P.completeOrder(o.id) + ' points added.'); redraw(); }), btn(state.refund === o.id ? 'Cancel' : 'Refund', function () { state.refund = state.refund === o.id ? '' : o.id; redraw(); }, true)));
        }), 'No orders yet.'),
        h('h2', { class: 'gap' }, 'Add a test order'), form('', save, [h('div', { class: 'grid' }, pickMember('o-who'), text('o-no', 'Order number', { placeholder: 'WEB-1050' }), text('o-amount', 'Order (₹), without delivery and tax', { inputmode: 'decimal', placeholder: '1500' }), text('o-used', 'Points used, if any', { inputmode: 'numeric', placeholder: '0' })), h('button', { type: 'submit', class: 'btn' }, 'Add order'), error()])];
    }

    /* ---- Friends ---- */
    function friends() {
      var regs = d.ledger.filter(function (e) { return e.ref === 'reg'; }).sort(newest), holds = db.query('holds', function (x) { return x.status === 'waiting'; }), all = P.report(0);
      return [h('h1', {}, 'Friends'), h('p', { class: 'soft' }, all.shopped + ' friends have shopped, ' + all.friendRate + '% of those who joined.'),
        h('h2', {}, 'Please check'), rows(holds.map(function (x) {
          return row(h('span', {}, h('b', {}, x.friend), ' sent by ' + name(x.memberId)), x.reason, h('div', { class: 'acts' }, btn('Allow', function () { P.decideHold(x.id, true); ui.toast(R.referralReg + ' points added.'); redraw(); }), btn('Block', function () { P.decideHold(x.id, false); ui.toast('Blocked. No points added.'); redraw(); }, true)));
        }), 'Nothing looks odd.'),
        h('h2', { class: 'gap' }, 'Everyone who joined through a friend'), rows(regs.map(function (e) {
          var s = logic.friendState(mine(e.memberId), e.of), friend = e.note.split(' ')[0];
          return row(h('span', {}, h('b', {}, friend), ' sent by ' + name(e.memberId)), s === 'shopped' ? 'Shopped' : s === 'joined' ? 'Joined, not shopped yet' : 'Points taken back', s !== 'back' && btn('Take back', function () { var n = P.takeBack(e.memberId, e.of, 'not a genuine friend', true); ui.toast(ui.num(n) + ' points taken back.'); redraw(); }, true));
        }), 'Nobody yet.')];
    }
    function mine(id) { return d.ledger.filter(function (e) { return e.memberId === id; }); }

    /* ---- One member, and corrections ---- */
    function members() {
      var m = state.member && d.byId.get(state.member) || d.members[0], list = mine(m.id).sort(newest), t = d.sums.get(m.id), exp = logic.nextExpiry(list, d.now), ref = logic.referrals(list);
      var wait = d.claims.filter(function (c) { return c.memberId === m.id && c.status === 'pending'; }).reduce(function (n, c) { return n + (c.pts || P.act(c.act).pts); }, 0) + db.query('orders', function (o) { return o.memberId === m.id && o.status === 'pending'; }).reduce(function (n, o) { return n + logic.purchasePoints(o.net); }, 0);
      var held = db.query('vouchers', function (v) { return v.memberId === m.id && v.status === 'reserved'; }).reduce(function (n, v) { return n + v.points; }, 0), asks = db.query('requests', function (q) { return q.status === 'waiting'; });
      var facts = [['League', logic.tierFor(t.earned).name], ['Points now', ui.num(t.coins)], ['All points earned', ui.num(t.earned)], ['Waiting', ui.num(wait)], ['Held by a code', ui.num(held)], ['Expiring next', exp ? ui.num(exp.points) + ' on ' + ui.date(exp.at) : 'None'], ['Friends who shopped', ref.purchased], ['Agreed to terms', m.consent ? 'Version ' + m.consent.v : 'Not recorded']];
      return [h('div', { class: 'title' }, ui.crest(logic.tierFor(t.earned).index, 60), h('h1', {}, m.name)),
        P.role === 'owner' && asks.length > 0 && [h('h2', {}, 'Support is asking'), rows(asks.map(function (q) { return row(h('span', {}, h('b', {}, name(q.memberId)), ' ' + (q.points > 0 ? '+' : '') + q.points), q.reason, h('div', { class: 'acts' }, btn('Approve', function () { P.decideRequest(q.id, true); redraw(); }), btn('Decline', function () { P.decideRequest(q.id, false); redraw(); }, true))); }))],
        P.role !== 'owner' && form('finder', function (ev, f) { var x = find(f['m-who'].value); if (!x) { fail(ev, 'No member matches.'); return; } state.member = x.id; redraw(); }, [pickMember('m-who', m.code + ' ' + m.name), h('button', { type: 'submit', class: 'btn' }, 'Open'), error()]),
        t.coins < 0 && h('p', { class: 'note' }, 'She is below zero after a refund. She cannot use points until this is cleared.'), m.paused && h('p', { class: 'note' }, 'Paused: ' + m.paused),
        h('ul', { class: 'pairs' }, facts.map(function (f) { return h('li', {}, h('span', {}, f[0]), h('b', {}, String(f[1]))); })),
        h('div', { class: 'cols' }, h('section', {}, h('h2', {}, 'Correct her points'),
          form('fix', function (ev, f) { var n = whole(f['x-pts'].value), r = P.correct(m.id, n && (f['x-dir'].value === 'less' ? -n : n), f['x-why'].value); if (r.error) { fail(ev, r.error); return; } ui.toast(r.asked ? 'Sent to the owner to approve.' : 'Corrected. She can see the reason.'); redraw(); }, [
            h('div', { class: 'two' }, h('div', {}, h('label', { for: 'x-dir' }, 'Change'), h('select', { id: 'x-dir', name: 'x-dir' }, h('option', { value: 'more' }, 'Add'), h('option', { value: 'less' }, 'Take away'))), text('x-pts', 'Points', { inputmode: 'numeric', placeholder: '100' })),
            text('x-why', 'Reason', { placeholder: 'Bill was entered twice' }), h('button', { type: 'submit', class: 'btn' }, P.role === 'owner' ? 'Save correction' : 'Ask the owner'), error()]),
          P.role === 'owner' && form('pause', function (ev, f) { var why = f['x-pause'] ? f['x-pause'].value.trim() : ''; if (!m.paused && why.length < 5) { fail(ev, 'Write the reason first.'); return; } P.pause(m.id, why); redraw(); }, [
            !m.paused && text('x-pause', 'Pause this member, because', { placeholder: 'Checking repeated accounts' }), h('button', { type: 'submit', class: 'btn quiet' }, m.paused ? 'Open her account again' : 'Pause member'), error()])),
          h('section', {}, h('h2', {}, 'Every change'), rows(list.slice(0, 12).map(function (e) { return row(e.note || e.kind, ui.date(e.at) + ' · rules version ' + (e.rule || 1), h('span', { class: 'amt' + (e.coins < 0 ? ' out' : '') }, (e.coins < 0 ? '−' : '+') + ui.num(Math.abs(e.coins)))); }), 'Nothing yet.')))];
    }

    /* ---- Reward codes ---- */
    function codes() {
      var S = { reserved: 'Waiting to be used', used: 'Used', released: 'Ran out, points returned' };
      var used = d.ledger.filter(function (e) { return e.kind === 'redeem' && !e.voucher; }).sort(newest).slice(0, 15);
      return [h('h1', {}, 'Reward codes'), h('p', { class: 'soft' }, 'A code holds her points for 30 minutes, then lets them go.'),
        rows(db.list('vouchers').sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).slice(0, 30).map(function (v) { return row(h('span', {}, h('b', {}, v.id), ' ' + name(v.memberId)), S[v.status] + ' · ' + ui.date(v.createdAt, true), h('b', {}, ui.rupees(v.creditPaise))); }), 'No codes yet. Make one on the Member page, under Redeem.'),
        h('h2', { class: 'gap' }, 'Used at the counter or online'), rows(used.map(function (e) { return row(name(e.memberId), ui.date(e.at) + ' · ' + (e.receiptId || e.order), h('b', {}, ui.rupees(logic.creditPaise(-e.coins)))); }), 'Nothing used yet.')];
    }

    /* ---- Reports ---- */
    function reports() {
      var r = P.report(state.range), worth = function (n) { return ui.num(n) + ' (' + ui.rupees(logic.creditPaise(n)) + ')'; };
      function save(kind) { return function () { var a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + P.sheet(kind)], { type: 'text/csv' })), download: 'ms-rewards-' + kind + '.csv' }); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); ui.toast('The file is in your downloads.'); }; }
      var list = [['Points given', worth(r.given)], ['Points used', worth(r.used)], ['Points expired', worth(r.expired)], ['Points taken back', worth(r.back)], ['Still to be used, today', worth(r.live)], ['Held by open codes, today', worth(r.held)]];
      var biz = [['Members who bought again', r.repeat + '%'], ['Friends who joined and then shopped', r.friendRate + '%'], ['Points paid for each friend who shopped', ui.num(r.friendEach)], ['Points paid for posts', worth(r.content)]];
      function pairs(x) { return h('ul', { class: 'pairs' }, x.map(function (f) { return h('li', {}, h('span', {}, f[0]), h('b', {}, f[1])); })); }
      return [h('h1', {}, 'Reports'), ui.seg([[0, 'All time'], [90, '90 days'], [30, '30 days'], [7, '7 days']], state.range, function (n) { state.range = n; redraw(); }, 'Period'),
        h('div', { class: 'cols gap' }, h('section', {}, h('h2', {}, 'Points'), pairs(list), h('h2', { class: 'gap' }, 'Is it working?'), pairs(biz)),
          h('section', {}, h('h2', {}, 'Where points came from'), pairs(Object.keys(r.by).sort(function (a, b) { return r.by[b] - r.by[a]; }).map(function (k) { return [k, ui.num(r.by[k])]; })))),
        h('h2', { class: 'gap' }, 'Download for Excel'), h('div', { class: 'acts top' }, btn('Members', save('members'), true), btn('All points', save('points'), true), btn('Activity log', save('activity'), true)),
        h('h2', { class: 'gap' }, 'Activity log'), rows(db.list('audit').sort(newest).slice(0, 15).map(function (x) { return row(x.what, ui.date(x.at, true) + ' · ' + x.by); }), 'Nothing yet.')];
    }

    /* ---- Staff ---- */
    function staff() {
      return [h('h1', {}, 'Staff'), h('p', { class: 'soft' }, 'Each person sees only their own work. In the live version each one signs in; here you can look through their eyes.'),
        rows(Object.keys(P.ROLES).map(function (k) { var x = P.ROLES[k]; return row(h('b', {}, x.name), x.can, k === P.role ? h('span', { class: 'soft' }, 'You') : btn('See it', function () { P.role = k; redraw(true); }, true)); }))];
    }

    return h('div', { class: 'manage' },
      !state.part && [h('h1', {}, 'More'), h('div', { class: 'menus' }, MENU.map(function (g) {
        var list = g[1].filter(function (x) { return parts.indexOf(x[0]) >= 0; });
        return list.length > 0 && h('section', {}, h('h2', {}, g[0]), h('ul', { class: 'go' }, list.map(function (x) { return h('li', {}, h('button', { type: 'button', 'data-go': x[0], onclick: function () { state.part = x[0]; redraw(true); window.scrollTo(0, 0); } }, h('span', {}, h('b', {}, PARTS[x[0]]), h('small', {}, x[1])), ui.icon('next'))); })));
      }))],
      state.part && parts.length > 1 && h('button', { type: 'button', class: 'back', onclick: function () { if (state.part === 'members') { d.toBoard(); return; } state.part = ''; redraw(true); window.scrollTo(0, 0); } }, ui.icon('back'), state.part === 'members' ? 'Customers' : 'More'),
      state.part && h('section', { 'data-part': state.part }, { goals: d.goals, rules: rules, challenges: challenges, orders: orders, friends: friends, members: members, codes: codes, reports: reports, staff: staff }[state.part]()));
  };
})();
