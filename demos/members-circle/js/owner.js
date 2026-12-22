/* The owner's control room. The header and tabs stay; a tap redraws only the part under them. */
(function () {
  var h = ui.h, db = storageAdapter, R = logic.RULES;
  var state = { tab: 'today', q: '', page: 0, selected: null, desk: 'bill', csv: null, product: 'shampoo', editGoals: false, compose: false, by: 'coins', league: 'all', find: '', many: 10, type: 'all', ask: null,
    offer: { title: '', detail: '', audience: 'all' } };
  var SAMPLE_CSV = 'name,phone,spend_rupees,visits\nDemo Guest One,0000070001,4500,2\n"=HYPERLINK(""x"")",0000070002,0,0\nNo Phone,123,abc,1\nDemo Guest Two,0000000001,,';
  var NAMES = { today: 'Home', counter: 'Counter', board: 'Customers', messages: 'Messages', manage: 'More', review: 'Posts to check', refills: 'Running low' };
  var PARENT = { review: 'today', refills: 'messages' };
  var AUD = { all: 'All members' };
  logic.TIERS.slice(1).forEach(function (t, i, all) { AUD[t.name] = t.name + (i < all.length - 1 ? ' and above' : ' only'); });
  var REACH = [
    { slug: 'welcome', label: 'New, never visited', note: 'Welcome to MS Rewards. Your points are waiting; come by this week for your first ritual. (Demo message)' },
    { slug: 'near', label: 'Close to the next league', note: 'You are only a few points from your next league. Visit this week and it is yours. (Demo message)' },
    { slug: 'away', label: 'Not seen for 45 days', note: 'We have missed you. Your points are still here whenever you are ready. (Demo message)' }
  ];
  var product = {}, P = programme;
  logic.PRODUCTS.forEach(function (p) { product[p.slug] = p; });
  function first(name) { return name.split(' ')[0]; }
  function short(name) { var p = name.split(' '); return p[0] + (p[1] ? ' ' + p[1].charAt(0) + '.' : ''); }

  ui.views.owner = function (tab, part) {
    if (NAMES[tab]) state.tab = tab;
    if (tab === 'manage') ui.managePart(part || '');
    var body = h('div', { class: 'body' }), bar = h('nav', { class: 'onav', 'aria-label': 'Owner screens' }), d;
    function read() {
      var members = db.list('members'), ledger = db.list('ledger'), sums = logic.summarise(members, ledger), now = new Date();
      var refills = logic.refills(ledger.filter(function (e) { return e.kind === 'purchase' && e.product; }), now);
      return { members: members, ledger: ledger, sums: sums, now: now, refills: refills, cfg: db.get('settings', 'config'), byId: new Map(members.map(function (x) { return [x.id, x]; })),
        claims: db.list('claims'), waiting: db.query('claims', function (c) { return c.status === 'pending'; }),
        due: refills.filter(function (r) { return (r.state === 'due' || r.state === 'late') && !db.get('nudges', nudgeId(r)); }).sort(function (a, b) { return a.daysLeft - b.daysLeft; }) };
    }
    function nudgeId(r) { return r.memberId + '|' + r.product + '|' + r.last; }
    function draw(entering) {
      people.releaseCodes();
      d = read();
      var role = P.ROLES[P.role], home = role.tabs.indexOf(PARENT[state.tab]) >= 0 && PARENT[state.tab];
      if (role.tabs.indexOf(state.tab) < 0 && !home) state.tab = role.tabs[0];
      var at = home || (state.tab === 'manage' && P.role === 'owner' && ui.managePart() === 'members' ? 'board' : state.tab);
      bar.replaceChildren(ui.put(document.createDocumentFragment(), [h('span', { class: 'mark' }, 'Monisha Sarage'), role.tabs.map(function (t) {
        var n = t === 'today' ? todo().length : t === 'review' ? d.waiting.length : t === 'refills' ? d.due.length : 0;
        return h('button', { type: 'button', 'aria-current': t === at && 'page', onclick: function () { open(t); } }, ui.icon(t), h('span', {}, NAMES[t]), n > 0 && h('i', { class: 'n' }, n));
      })]));
      body.replaceChildren(ui.put(document.createDocumentFragment(), [
        P.role !== 'owner' && h('p', { class: 'as' }, 'You see what ' + role.name + ' sees.', h('button', { type: 'button', class: 'link', onclick: function () { P.role = 'owner'; state.tab = 'manage'; draw(true); } }, 'Back to owner')),
        h('div', { class: 'view' + (entering ? ' enter' : '') }, home && h('button', { type: 'button', class: 'back', onclick: function () { open(home); } }, ui.icon('back'), NAMES[home]),
          { today: today, counter: counter, board: board, messages: messages, refills: refills, review: review, manage: manage }[state.tab]())]));
    }
    function open(t, p) { if (t === 'manage') ui.managePart(p || ''); state.tab = t; draw(true); window.scrollTo(0, 0); }
    /* What needs her today, most useful first. */
    function todo() {
      var orders = db.query('orders', function (o) { return o.status === 'pending'; }).length, holds = db.query('holds', function (x) { return x.status === 'waiting'; }).length, asks = db.query('requests', function (q) { return q.status === 'waiting'; }).length;
      return [[d.waiting.length, 'Posts to check', 'Give points or decline', 'review'], [d.due.length, 'Bottles running low', 'Write before they run out', 'refills'], [holds, 'Odd friend sign-ups', 'Allow or block', 'manage', 'friends'],
        [asks, 'Corrections asked by support', 'Approve or decline', 'manage', 'members'], [orders, 'Online orders waiting', 'Points unlock after the return days', 'manage', 'orders']].filter(function (x) { return x[0]; });
    }
    function manage() { var want = part; part = ''; d.goals = function () { return goals(logic.circle(d.members, d.sums, d.ledger, d.now)); }; d.toBoard = function () { open('board'); }; return ui.manage(d, function (entering) { draw(entering === true); }, want); }

    /* ---- Home: what to do, three numbers, who leads ---- */
    function today() {
      var c = logic.circle(d.members, d.sums, d.ledger, d.now), jobs = todo(), top = logic.board(d.members, d.sums, state.by).slice(0, 3);
      return [h('section', { class: 'band' }, h('img', { class: 'band-pic', src: 'img/hero-wide.webp', alt: '', width: 1500, height: 760 }),
          h('div', { class: 'band-in' }, h('h1', {}, ui.greeting(d.now)), h('p', {}, jobs.length ? 'You have ' + jobs.length + (jobs.length === 1 ? ' thing' : ' things') + ' to look at.' : 'Nothing is waiting for you.'))),
        h('div', { class: 'cols' },
          h('section', {}, h('h2', {}, 'To do'), jobs.length ? h('ul', { class: 'go' }, jobs.map(function (j) {
            return h('li', {}, h('button', { type: 'button', onclick: function () { open(j[3], j[4]); } }, h('span', { class: 'big' }, String(j[0])), h('span', {}, h('b', {}, j[1]), h('small', {}, j[2])), ui.icon('next')));
          })) : h('p', { class: 'soft' }, 'All done for today.')),
          h('div', {}, h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'Top customers'), h('button', { type: 'button', class: 'link', onclick: function () { open('board'); } }, 'See all')), h('ol', { class: 'board' }, top.map(line))),
            h('section', {}, h('h2', {}, 'So far'), h('ul', { class: 'pairs' }, [['Points given', ui.num(c.given)], ['Points used', ui.num(c.redeemed)], ['Still to be used', ui.rupees(logic.creditPaise(c.live))]].map(function (f) { return h('li', {}, h('span', {}, f[0]), h('b', {}, f[1])); })))))];
    }

    /* ---- Customers: the leaderboard ---- */
    function line(x) {
      return h('li', {}, h('button', { type: 'button', onclick: function () { ui.openMember(x.m.id); state.tab = 'manage'; draw(true); window.scrollTo(0, 0); } },
        h('span', { class: 'rank' }, String(x.rank)), ui.crest(x.tier.index, 38), h('span', { class: 'who' }, h('b', {}, x.m.name), h('small', {}, x.tier.name)), h('span', { class: 'amt' }, ui.num(x[state.by]))));
    }
    function board() {
      var box = h('div', {}), all = logic.board(d.members, d.sums, state.by), count = logic.TIERS.map(function (t, i) { return all.filter(function (x) { return x.tier.index === i; }).length; });
      function fill() {
        var q = state.find.trim().toLowerCase(), list = all.filter(function (x) { return (state.league === 'all' || x.tier.name === state.league) && (!q || (x.m.name + ' ' + x.m.code + ' ' + x.m.phone).toLowerCase().indexOf(q) >= 0); });
        box.replaceChildren(list.length ? h('ol', { class: 'board' }, list.slice(0, state.many).map(line)) : h('p', { class: 'soft wait' }, 'Nobody here yet.'),
          list.length > state.many ? h('button', { type: 'button', class: 'link', onclick: function () { state.many += 20; fill(); } }, 'Show more') : '');
      }
      fill();
      return [h('div', { class: 'head' }, h('h1', {}, 'Customers'), ui.seg([['coins', 'Points now'], ['earned', 'All points earned']], state.by, function (k) { state.by = k; draw(); }, 'Order by')),
        h('div', { class: 'stones pick', role: 'group', 'aria-label': 'League' }, logic.TIERS.map(function (t, i) {
          return h('button', { type: 'button', 'aria-pressed': String(state.league === t.name), onclick: function () { state.league = state.league === t.name ? 'all' : t.name; state.many = 10; draw(); } }, ui.crest(i, 46), h('b', {}, t.name), h('small', {}, count[i] + (count[i] === 1 ? ' member' : ' members')));
        })),
        h('label', { for: 'b-find' }, 'Find a customer'), h('input', { id: 'b-find', type: 'search', autocomplete: 'off', placeholder: 'Name, code or mobile', value: state.find, oninput: function (e) { state.find = e.target.value; fill(); } }), box];
    }

    /* ---- Messages ---- */
    function messages() {
      return [h('div', { class: 'head' }, h('h1', {}, 'Messages'), h('button', { type: 'button', class: 'btn' + (state.compose ? ' quiet' : ''), onclick: function () { state.compose = !state.compose; draw(); } }, state.compose ? 'Close' : 'New offer')),
        offers(), reach(logic.circle(d.members, d.sums, d.ledger, d.now))];
    }
    function reachFor(aud, total) {
      var from = logic.TIERS.findIndex(function (t) { return t.name === aud; });
      return from < 1 ? total : Math.round(total * d.members.filter(function (x) { return logic.tierFor(d.sums.get(x.id).earned).index >= from; }).length / d.members.length);
    }
    function offers() {
      var o = state.offer, error = h('p', { class: 'error', role: 'alert' });
      var pv = h('div', { class: 'chat' });
      function preview() { pv.replaceChildren(ui.bubble([h('b', {}, o.title.trim() || 'Your offer'), h('br'), o.detail.trim() || 'The line she reads under it.'], 'now')); }
      function type(k) { return function (e) { o[k] = e.target.value; preview(); }; }
      function save(ev) {
        ev.preventDefault();
        var t = o.title.trim(), x = o.detail.trim();
        if (t.length < 3 || t.length > 80) { error.textContent = 'Give the offer a title of 3 to 80 characters.'; return; }
        if (x.length > 200) { error.textContent = 'Keep the message under 200 characters.'; return; }
        db.upsert('offers', { title: t, detail: x, audience: o.audience, createdAt: new Date().toISOString(), sentAt: '', reach: 0 });
        state.offer = { title: '', detail: '', audience: 'all' }; state.compose = false;
        ui.toast('Offer saved. Send it when you are ready.'); draw();
      }
      preview();
      return h('section', { class: 'offers' },
        state.compose && h('form', { class: 'compose', onsubmit: save, novalidate: true },
          h('div', {},
            h('label', { for: 'o-title' }, 'Offer'), h('input', { id: 'o-title', autocomplete: 'off', value: o.title, placeholder: '₹500 off a hair spa ritual', oninput: type('title') }),
            h('label', { for: 'o-detail' }, 'Message'), h('textarea', { id: 'o-detail', rows: 2, value: o.detail, placeholder: 'This week only. Show this message at the salon.', oninput: type('detail') }),
            h('label', { for: 'o-aud' }, 'Who gets it'),
            h('select', { id: 'o-aud', onchange: function (e) { o.audience = e.target.value; } }, Object.keys(AUD).map(function (k) { return h('option', { value: k, selected: o.audience === k }, AUD[k] + ' (' + ui.num(reachFor(k, d.cfg.whatsappMembers)) + ')'); })),
            h('button', { type: 'submit', class: 'btn' }, 'Save offer'), error),
          h('div', { class: 'pv' }, h('p', { class: 'soft' }, 'On her phone'), pv)),
        h('h2', {}, 'Offers'),
        h('ul', { class: 'rows' }, db.list('offers').sort(function (a, b) { return (b.sentAt || b.createdAt) < (a.sentAt || a.createdAt) ? -1 : 1; }).map(function (x) {
          return h('li', {}, h('div', {}, h('p', {}, x.title), h('p', { class: 'soft' }, AUD[x.audience] + (x.sentAt ? ' · sent to ' + ui.num(x.reach) + ' on ' + ui.date(x.sentAt) : ' · not sent yet'))),
            !x.sentAt && h('button', { type: 'button', class: 'btn', onclick: function () {
              db.upsert('offers', Object.assign({}, x, { sentAt: new Date().toISOString(), reach: reachFor(x.audience, d.cfg.whatsappMembers) }));
              ui.toast('Sent to ' + ui.num(reachFor(x.audience, d.cfg.whatsappMembers)) + ' members on WhatsApp (demo, nothing left this page).'); draw();
            } }, 'Send'));
        })));
    }
    function goals(c) {
      var tg = d.cfg.milestones;
      var list = [['redeemed', 'Rewards used', c.redemptions], ['given', 'Points given', c.given], ['top', logic.TIERS[4].name + ' members', c.top], ['spendRupees', 'Spent by members', c.spendRupees, true]];
      function fmt(n, money) { return money ? ui.rupees(n * 100) : ui.num(n); }
      var edit = state.editGoals;
      return h('section', { class: 'goals' }, h('div', { class: 'head' }, h('h1', {}, 'Targets'),
        h('button', { type: 'button', class: 'link', onclick: function () { state.editGoals = !edit; draw(); } }, edit ? 'Cancel' : 'Edit')),
        edit ? h('form', { onsubmit: function (ev) {
          ev.preventDefault();
          var next = {};
          list.forEach(function (g) { var v = parseInt(ev.target.elements[g[0]].value.replace(/\D/g, ''), 10); next[g[0]] = v > 0 ? v : tg[g[0]]; });
          db.upsert('settings', Object.assign({}, d.cfg, { milestones: next })); state.editGoals = false; ui.toast('Targets saved.'); draw();
        } }, list.map(function (g) { return [h('label', { for: 'g-' + g[0] }, g[1] + (g[3] ? ' (₹)' : '')), h('input', { id: 'g-' + g[0], name: g[0], inputmode: 'numeric', value: tg[g[0]] })]; }),
          h('button', { type: 'submit', class: 'btn' }, 'Save targets'))
          : h('ul', {}, list.map(function (g) {
            var part = Math.min(1, g[2] / tg[g[0]]);
            return h('li', {}, h('p', {}, h('span', {}, g[1]), h('b', {}, part === 1 ? 'Reached' : fmt(g[2], g[3]) + ' of ' + fmt(tg[g[0]], g[3]))), h('div', { class: 'line' }, h('i', { style: 'transform:scaleX(' + part.toFixed(3) + ')' })));
          })));
    }
    function reach(c) {
      return h('section', {}, h('h2', {}, 'Worth a message'), h('ul', { class: 'rows' }, h('li', {}, h('div', {}, h('p', {}, 'Bottle running low'), h('p', { class: 'soft' }, d.due.length ? d.due.length + ' customers' : 'Nobody right now.')), d.due.length > 0 && h('button', { type: 'button', class: 'btn quiet', onclick: function () { open('refills'); } }, 'See them')), REACH.map(function (q) {
        var list = c[q.slug];
        return h('li', {}, h('div', {}, h('p', {}, q.label), h('p', { class: 'soft' }, list.length ? list.slice(0, 2).map(function (x) { return first(x.name); }).join(', ') + (list.length > 2 ? ' and ' + (list.length - 2) + ' more' : '') : 'Nobody right now.')),
          list.length > 0 && h('a', { class: 'btn quiet', href: ui.wa(q.note), target: '_blank', rel: 'noopener' }, 'Write'));
      })));
    }

    /* ---- Counter ---- */
    function counter() {
      var results = h('div', {}), desk = h('section', { class: 'desk', id: 'desk' });
      function table() {
        var PAGE = window.innerWidth < 960 ? 5 : 8;
        var q = state.q.trim().toLowerCase(), digits = q.replace(/\s/g, '');
        var found = !q ? d.members : d.members.filter(function (m) {
          return m.name.toLowerCase().indexOf(q) >= 0 || m.code.toLowerCase().indexOf(q) >= 0 || (/^\d+$/.test(digits) && m.phone.indexOf(digits) >= 0);
        });
        var pages = Math.max(1, Math.ceil(found.length / PAGE));
        state.page = Math.min(state.page, pages - 1);
        function turn(n) { return function () { state.page += n; table(); }; }
        results.replaceChildren(
          found.length ? h('ul', { class: 'people' }, found.slice(state.page * PAGE, state.page * PAGE + PAGE).map(function (m) {
            var t = d.sums.get(m.id);
            return h('li', {}, h('button', { type: 'button', 'aria-pressed': String(state.selected === m.id), onclick: function () {
              state.selected = m.id; if (state.desk !== 'redeem') state.desk = 'bill'; table(); drawDesk();
              if (window.innerWidth < 900) desk.scrollIntoView({ block: 'start', behavior: ui.reduced() ? 'auto' : 'smooth' });
            } }, h('span', {}, h('b', {}, m.name), h('small', {}, m.code + ' · ' + logic.tierFor(t.earned).name)), h('span', { class: 'amt' }, ui.num(t.coins))));
          })) : h('p', { class: 'soft' }, 'No member matches. Try a name, member code or mobile number.'),
          pages > 1 && h('div', { class: 'pager' },
            h('button', { type: 'button', class: 'btn quiet', disabled: state.page === 0, onclick: turn(-1) }, 'Back'),
            h('span', { class: 'soft' }, (state.page + 1) + ' of ' + ui.num(pages)),
            h('button', { type: 'button', class: 'btn quiet', disabled: state.page >= pages - 1, onclick: turn(1) }, 'Next')) || '');
      }
      function field(id, label, mode, hint, input) { return h('div', { class: 'field' }, h('label', { for: id }, label), h('input', { id: id, name: id.split('-')[1], inputmode: mode, autocomplete: 'off', placeholder: hint, oninput: input })); }
      function fail(ev, text) { ev.target.querySelector('.error').textContent = text; }
      function saved(text) { d = read(); table(); drawDesk(); ui.toast(text); }

      function bill(m) {
        var live = h('p', { class: 'gain' }, 'Type the bill and see her points.');
        return h('form', { novalidate: true, onsubmit: function (ev) {
          ev.preventDefault();
          var f = ev.target.elements, error = logic.receiptError(f.receipt.value, d.ledger), paise = logic.parseRupees(f.amount.value), points = paise ? logic.purchasePoints(paise) : 0, item = product[f.bottle.value], extra = 0, at = new Date().toISOString();
          if (!error && !paise) error = 'Enter the bill in rupees, for example 1850.';
          if (!error && m.paused) error = 'This member is paused: ' + m.paused;
          if (!error && !points) error = 'A bill under ₹100 earns no points.';
          if (error) { fail(ev, error); return; }
          var mine = item && d.refills.filter(function (r) { return r.memberId === m.id && r.product === item.slug; })[0];
          if (mine && mine.daysLeft <= R.refillWindow[1] && mine.daysLeft >= R.refillWindow[0]) extra = R.refillBonus;
          db.upsert('ledger', { memberId: m.id, kind: 'purchase', coins: points, amountPaise: paise, product: item ? item.slug : undefined, note: item ? item.name : 'Salon visit', receiptId: logic.normaliseReceipt(f.receipt.value), at: at });
          if (extra) db.upsert('ledger', { memberId: m.id, kind: 'earn', act: 'refill', coins: extra, amountPaise: 0, receiptId: '', note: 'Refilled on time', at: at });
          var paid = people.referralPurchase(m, paise).length;
          saved(ui.num(points) + ' points added' + (extra ? ', plus ' + extra + ' for refilling on time' : '') + (paid ? '. Her friend’s reward was added too' : '') + '.');
        } },
          h('div', { class: 'two' }, field('a-amount', 'Bill (₹)', 'decimal', '1850', function (e) {
            var p = logic.parseRupees(e.target.value), n = p ? logic.purchasePoints(p) : 0;
            live.replaceChildren(n ? h('b', {}, '+' + ui.num(n) + ' points') : 'Type the bill and see her points.');
          }), field('a-receipt', 'Receipt number', 'text', 'INV-2041')),
          h('label', { for: 'a-item' }, 'Bottle she is taking home'),
          h('select', { id: 'a-item', name: 'bottle' }, h('option', { value: '' }, 'None'), logic.PRODUCTS.map(function (x) { return h('option', { value: x.slug }, x.name + ', ' + x.size); })),
          live, h('button', { type: 'submit', class: 'btn wide' }, 'Add points'), h('p', { class: 'error', role: 'alert' }));
      }
      function use(m) {
        var have = d.sums.get(m.id).coins, live = h('p', { class: 'gain' }, 'At least ' + R.minRedeem + ' points, up to ' + R.maxRedeemPct + '% of the bill.');
        return h('form', { novalidate: true, onsubmit: function (ev) {
          ev.preventDefault();
          var f = ev.target.elements, error = logic.receiptError(f.receipt.value, d.ledger), pts = /^\d+$/.test(f.points.value.trim()) ? +f.points.value : 0, paise = logic.parseRupees(f.bill.value) || 0, most = logic.maxRedeem(have, paise);
          if (!error && !paise) error = 'Enter the bill in rupees.';
          if (!error && m.paused) error = 'This member is paused: ' + m.paused;
          if (!error && !pts) error = 'Enter a whole number of points.';
          if (!error && pts < R.minRedeem) error = 'The least that can be used is ' + R.minRedeem + ' points.';
          if (!error && pts > have) error = 'She has ' + ui.num(have) + ' points.';
          if (!error && pts > most) error = 'This bill allows up to ' + ui.num(most) + ' points, which is ' + R.maxRedeemPct + '% of it.';
          if (error) { fail(ev, error); return; }
          db.upsert('ledger', { memberId: m.id, kind: 'redeem', coins: -pts, amountPaise: 0, note: ui.rupees(logic.creditPaise(pts)) + ' off at the salon', receiptId: logic.normaliseReceipt(f.receipt.value), at: new Date().toISOString() });
          saved('Take ' + ui.rupees(logic.creditPaise(pts)) + ' off ' + first(m.name) + '’s bill.');
        } },
          h('div', { class: 'two' }, field('r-bill', 'Bill (₹)', 'decimal', '1000', function (e) {
            var most = logic.maxRedeem(have, logic.parseRupees(e.target.value) || 0);
            live.replaceChildren(most ? h('b', {}, 'Up to ' + ui.num(most) + ' points, ' + ui.rupees(logic.creditPaise(most)) + ' off') : 'This bill is too small to use points on.');
          }), field('r-receipt', 'Receipt number', 'text', 'INV-2042')),
          field('r-points', 'Points to use', 'numeric', '600'),
          live, h('button', { type: 'submit', class: 'btn wide' }, 'Use points'), h('p', { class: 'error', role: 'alert' }));
      }
      function empties(m) {
        var a = P.act('empties');
        return h('form', { novalidate: true, onsubmit: function (ev) {
          ev.preventDefault();
          var n = +ev.target.elements.empties.value || 0;
          if (a.on === false) { fail(ev, 'Empties are switched off in Rules.'); return; }
          if (m.paused) { fail(ev, 'This member is paused: ' + m.paused); return; }
          if (n < 5 || n % 5) { fail(ev, 'Points are given for every 5 empties. Count again.'); return; }
          db.upsert('ledger', { memberId: m.id, kind: 'earn', act: 'empties', coins: a.pts * n / 5, amountPaise: 0, receiptId: '', note: 'Brought back ' + n + ' empties', at: new Date().toISOString() });
          P.log('Checked ' + n + ' empties from ' + m.name);
          saved(a.pts * n / 5 + ' points added for ' + n + ' empties.');
        } }, h('p', { class: 'soft' }, 'Look at each bottle first. Every 5 bring ' + a.pts + ' points.'), field('e-empties', 'Empty bottles', 'numeric', '5'), h('button', { type: 'submit', class: 'btn wide' }, 'Add points'), h('p', { class: 'error', role: 'alert' }));
      }
      function code() {
        return h('form', { novalidate: true, onsubmit: function (ev) {
          ev.preventDefault();
          people.releaseCodes();
          var v = db.get('vouchers', ev.target.elements.code.value.trim().toUpperCase());
          var error = !v ? 'No reward code matches that. Check the letters on her phone.' : v.status === 'used' ? 'This code was already used.' : v.status === 'released' ? 'This code ran out after 30 minutes. The points went back to her.' : '';
          if (error) { fail(ev, error); return; }
          db.upsert('vouchers', Object.assign({}, v, { status: 'used', usedAt: new Date().toISOString() }));
          state.selected = v.memberId;
          saved('Take ' + ui.rupees(v.creditPaise) + ' off ' + first(d.byId.get(v.memberId).name) + '’s bill.');
        } }, h('p', { class: 'soft' }, 'She makes this code on her phone. Type it here to take the money off.'),
          field('c-code', 'Reward code', 'text', 'MSR-4K7QP'), h('button', { type: 'submit', class: 'btn wide' }, 'Apply code'), h('p', { class: 'error', role: 'alert' }));
      }
      function guest() {
        return h('form', { novalidate: true, onsubmit: function (ev) {
          ev.preventDefault();
          var f = ev.target.elements;
          if (!f.agree.checked) { fail(ev, 'Show her the terms first, then tick the box.'); return; }
          var made = people.register(f.guest.value, f.phone.value, f.friend.value, { whatsapp: f.wa.checked });
          if (made.error) { fail(ev, made.error); return; }
          state.selected = made.member.id; state.desk = 'bill';
          saved(first(made.member.name) + ' has joined with ' + R.welcome + ' points.');
        } }, h('p', { class: 'soft' }, 'For a walk-in, or someone who only comes once. She starts with ' + R.welcome + ' points.'),
          field('g-guest', 'Name', 'text', 'Asha Rao'), field('g-phone', 'Mobile number', 'numeric', '00000 70011'), field('g-friend', 'Friend’s code, if she has one', 'text', 'MC-1001'),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', name: 'agree' }), h('span', {}, 'She has read the ', h('a', { href: '#help' }, 'terms'), ' and agrees')),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', name: 'wa' }), 'She wants offers on WhatsApp'),
          h('button', { type: 'submit', class: 'btn wide' }, 'Join her up'), h('p', { class: 'error', role: 'alert' }));
      }
      function drawDesk() {
        var m = state.selected && db.get('members', state.selected), needs = state.desk === 'bill' || state.desk === 'redeem' || state.desk === 'empties';
        desk.replaceChildren(ui.put(document.createDocumentFragment(), [
          ui.seg([['bill', 'Add'], ['redeem', 'Use'], ['empties', 'Empties'], ['code', 'Code'], ['guest', 'New']], state.desk, function (x) { state.desk = x; drawDesk(); }, 'Counter'),
          needs && m && h('div', { class: 'whois' }, h('h2', {}, m.name), h('p', { class: 'soft' }, ui.num(d.sums.get(m.id).coins) + ' points · ' + d.sums.get(m.id).visits + (d.sums.get(m.id).visits === 1 ? ' visit' : ' visits'))),
          needs && !m ? h('p', { class: 'soft wait' }, 'Pick a member from the list first.') : { bill: bill, empties: empties, redeem: use, code: code, guest: guest }[state.desk](m)
        ]));
      }
      if (!state.selected && d.members[0]) state.selected = d.members[0].id;
      table(); drawDesk();
      return h('div', { class: 'cols counter' },
        h('section', {}, h('h1', {}, 'Counter'),
          h('label', { for: 'search' }, 'Find a member'),
          h('input', { id: 'search', type: 'search', autocomplete: 'off', placeholder: 'Name, code or mobile', value: state.q, oninput: function (e) { state.q = e.target.value; state.page = 0; table(); } }),
          results, importer()), desk);
    }
    function importer() {
      var csv = state.csv, good = csv ? csv.rows.filter(function (r) { return !r.problems.length; }) : [];
      function preview(text) { state.csv = logic.checkImport(text, d.members.map(function (x) { return x.phone; })); draw(); }
      return h('details', { class: 'more', open: !!csv }, h('summary', {}, 'Bring in a member list (CSV)'),
        h('p', { class: 'soft' }, 'Columns: name, phone, then spend_rupees and visits if you have them. The file is read here and goes nowhere.'),
        h('label', { for: 'csvfile' }, 'Choose a CSV file'),
        h('input', { id: 'csvfile', type: 'file', accept: '.csv,text/csv', onchange: function (e) {
          var file = e.target.files[0];
          if (!file) return;
          if (file.size > 1024 * 1024) { state.csv = { error: 'Choose a file under 1 MB for this demo.', rows: [] }; draw(); return; }
          file.text().then(preview);
        } }),
        h('button', { type: 'button', class: 'btn quiet', onclick: function () { preview(SAMPLE_CSV); } }, 'Try a sample file'),
        csv && csv.error && h('p', { class: 'error', role: 'alert' }, csv.error),
        csv && !csv.error && [h('p', {}, good.length + ' ready, ' + (csv.rows.length - good.length) + ' need fixing.'),
          h('ul', { class: 'rows' }, csv.rows.slice(0, 25).map(function (r) {
            return h('li', {}, h('div', {}, h('p', {}, r.name || '(no name)'), h('p', { class: 'soft' }, 'Line ' + r.line + (r.escaped ? ' · formula made safe' : '')), r.problems.length > 0 && h('p', { class: 'error' }, r.problems.join('; '))), h('span', { class: 'soft' }, r.problems.length ? 'Skipped' : 'Ready'));
          })),
          h('button', { type: 'button', class: 'btn', disabled: !good.length, onclick: function () {
            var last = d.members.reduce(function (max, x) { return Math.max(max, +x.code.slice(3) || 0); }, 0);
            db.upsert('members', good.map(function (r, i) { return { code: 'MC-' + (last + i + 1), name: r.name, phone: r.phone, openingSpendPaise: r.spendPaise, openingVisits: r.visits, joinedAt: new Date().toISOString() }; }));
            state.csv = null; ui.toast(good.length + (good.length === 1 ? ' member' : ' members') + ' added.'); draw();
          } }, 'Add ' + good.length + ' ready')]);
    }

    /* ---- Refills: same bottle, different women, each on her own day ---- */
    function refills() {
      var list = h('ul', { class: 'due' });
      function fill() {
        list.replaceChildren(ui.put(document.createDocumentFragment(), d.due.length ? d.due.slice(0, 8).map(function (r) {
          var x = d.byId.get(r.memberId), p = product[r.product], n = Math.abs(r.daysLeft);
          var note = 'Hello ' + first(x.name) + ', your ' + p.name.toLowerCase() + ' is probably running low. A bottle lasts you about ' + r.gapDays + ' days. Shall I keep one aside for you? (Demo message)';
          return h('li', {}, ui.bottle(r.product, 1 - r.used, true),
            h('div', {}, h('p', {}, h('b', {}, x.name)), h('p', { class: 'soft' }, p.name + '. ' + (r.daysLeft < 0 ? 'Empty ' + ui.days(n) + ' ago' : r.daysLeft === 0 ? 'Empty today' : 'Empty in ' + ui.days(n)) + '; lasts her ' + r.gapDays + ' days' + (r.basis === 'estimate' ? ' (our guess)' : '') + '.')),
            h('div', { class: 'acts' }, h('a', { class: 'btn', href: ui.wa(note), target: '_blank', rel: 'noopener' }, 'Write'),
              h('button', { type: 'button', class: 'btn quiet', onclick: function () { db.upsert('nudges', { id: nudgeId(r) }); draw(); } }, 'Done')));
        }) : [h('li', { class: 'soft' }, 'Nobody is running low today.')]));
      }
      fill();
      var pace = h('section', { class: 'pace' });
      function chart() {
        var p = product[state.product], own = d.refills.filter(function (r) { return r.product === p.slug && r.basis === 'learned'; }).sort(function (a, b) { return a.gapDays - b.gapDays; });
        var rows = own.length > 8 ? [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return own[Math.round(i * (own.length - 1) / 7)]; }) : own;
        var max = Math.max(p.days * 1.5, own.length ? own[own.length - 1].gapDays : 0), usual = 'calc(' + (p.days / max * 100).toFixed(1) + '% - 1px)';
        var early = own.filter(function (r) { return r.gapDays > p.days; }).length, late = own.filter(function (r) { return r.gapDays < p.days; }).length;
        pace.replaceChildren(ui.put(document.createDocumentFragment(), [
          h('h2', {}, 'One bottle, different women'),
          h('label', { for: 'p-item' }, 'Bottle'),
          h('select', { id: 'p-item', onchange: function (e) { state.product = e.target.value; chart(); } }, logic.PRODUCTS.map(function (x) { return h('option', { value: x.slug, selected: x.slug === p.slug }, x.name); })),
          own.length ? [
            h('ul', { class: 'bars' }, rows.map(function (r) { return h('li', {}, h('span', {}, short(d.byId.get(r.memberId).name)), h('span', { class: 'track' }, h('i', { style: 'width:' + (r.gapDays / max * 100).toFixed(1) + '%' }), h('em', { style: 'left:' + usual })), h('b', {}, r.gapDays + ' days')); })),
            h('p', {}, 'The line marks the usual ' + p.days + ' days. One reminder on that day is ', h('b', {}, 'too early for ' + early), ' and ', h('b', {}, 'too late for ' + late), ' of ' + own.length + ' women. Each woman here gets hers on her own day.')
          ] : h('p', { class: 'soft' }, 'Nobody has refilled this one twice yet. We learn her pace from her second refill.')
        ]));
      }
      chart();
      return h('div', { class: 'cols' }, h('section', {}, h('h1', {}, 'Running low'), h('p', { class: 'soft' }, d.due.length > 8 ? 'The first 8 of ' + d.due.length + '.' : 'Write to her before she runs out.'), list), pace);
    }

    /* ---- Review: a post pays once, and only after somebody has looked at it ---- */
    var WORD = { approved: 'Approved', rejected: 'Declined', clarify: 'Asked for more', reversed: 'Taken back' };
    function review() {
      function keep(c) { return state.type === 'all' || c.act === state.type; }
      var done = d.claims.filter(function (c) { return c.status !== 'pending' && keep(c); }).sort(function (a, b) { return a.decidedAt < b.decidedAt ? 1 : -1; }).slice(0, 8);
      var kinds = d.claims.map(function (c) { return c.act; }).filter(function (x, i, all) { return all.indexOf(x) === i; }), wait = d.waiting.filter(keep), spent = P.contentUsed();
      function go(c, status, note, say) {
        var r = P.decide(c.id, status, note);
        if (r.error) { ui.toast(r.error); return; }
        state.ask = null; ui.toast(say || r.pts + ' points added for ' + first(d.byId.get(c.memberId).name) + '.'); draw();
      }
      function open(c, status) { return function () { state.ask = state.ask && state.ask.id === c.id && state.ask.status === status ? null : { id: c.id, status: status }; draw(); }; }
      function row(c) {
        var x = d.byId.get(c.memberId), a = P.act(c.act), pts = c.pts || a.pts, live = c.status === 'pending', twin = live && c.act !== 'whatsapp' && P.repeated(c.proof, c.id), asked = state.ask && state.ask.id === c.id && state.ask;
        return h('li', { class: 'claim' }, h('div', {}, h('p', {}, h('b', {}, x.name)), h('p', {}, a.title), h('p', { class: 'soft proof' }, c.proof),
          live && h('p', { class: 'soft' }, ui.date(c.at, true) + (c.reuse === undefined ? '' : c.reuse ? ' · you may repost it' : ' · do not repost it')), twin && h('p', { class: 'error' }, 'The same thing was sent before.'),
          c.note && h('p', { class: 'soft' }, 'Reason: ' + c.note),
          asked && h('form', { novalidate: true, onsubmit: function (ev) { ev.preventDefault(); go(c, asked.status, ev.target.elements.note.value.trim(), asked.status === 'clarify' ? 'She has been asked. It comes back here when she answers.' : asked.status === 'reversed' ? 'Points taken back.' : 'Declined. No points added.'); } },
            h('label', { for: 'note' }, asked.status === 'clarify' ? 'What is missing?' : 'Reason, she will see it'), h('input', { id: 'note', name: 'note', autocomplete: 'off', placeholder: asked.status === 'clarify' ? 'The product is not visible' : 'Not an original photo' }), h('button', { type: 'submit', class: 'btn' }, 'Send'))),
          live ? h('div', { class: 'acts' }, h('button', { type: 'button', class: 'btn', onclick: function () { go(c, 'approved', ''); } }, 'Give ' + pts), h('button', { type: 'button', class: 'btn quiet', onclick: open(c, 'clarify') }, 'Ask'), h('button', { type: 'button', class: 'btn quiet', onclick: open(c, 'rejected') }, 'Decline'))
            : h('div', { class: 'acts' }, h('span', { class: c.status === 'approved' ? 'amt' : 'soft' }, c.status === 'approved' ? '+' + pts : WORD[c.status]), c.status === 'approved' && h('button', { type: 'button', class: 'link', onclick: open(c, 'reversed') }, 'Take back')));
      }
      return h('div', { class: 'cols' },
        h('section', {}, h('h1', {}, 'Posts and reviews'), h('p', { class: 'soft' }, 'She gets points only after you say yes, and only once. Posts have used ' + ui.num(spent) + ' of ' + ui.num(R.contentBudget) + ' points this month.'),
          h('label', { for: 'r-type' }, 'Show'), h('select', { id: 'r-type', onchange: function (e) { state.type = e.target.value; draw(); } }, h('option', { value: 'all' }, 'Everything'), kinds.map(function (k) { return h('option', { value: k, selected: state.type === k }, P.act(k).title); })),
          wait.length ? h('ul', { class: 'rows' }, wait.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).map(row)) : h('p', { class: 'soft wait' }, 'Nothing to check.')),
        h('section', {}, h('h2', {}, 'Already decided'), done.length ? h('ul', { class: 'rows' }, done.map(row)) : h('p', { class: 'soft' }, 'Your decisions show up here.')));
    }

    draw(false);
    return h('div', { class: 'owner' }, bar, body);
  };
})();
