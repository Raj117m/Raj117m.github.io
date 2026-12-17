(function () {
  var h = ui.h, db = storageAdapter, PAGE = 25;
  var state = { tab: 'today', q: '', page: 0, selected: null, csv: null, error: {}, stamp: '', counted: false,
    offer: { title: '', detail: '', audience: 'all', error: '' }, editGoals: false };
  var SAMPLE_CSV = 'name,phone,spend_rupees,visits\nDemo Guest One,0000070001,4500,2\n"=HYPERLINK(""x"")",0000070002,0,0\nNo Phone,123,abc,1\nDemo Guest Two,0000000001,,';
  var AUD = { all: 'All members', Gold: 'Gold & Black', Black: 'Black only' };
  var NUDGE = [
    { slug: 'welcome', label: 'New — never visited', note: 'Welcome to the Members’ Circle! Your first ritual is waiting — come by this week and start earning coins. (Demo message)' },
    { slug: 'near', label: 'Close to the next tier', note: 'You are so close to your next Circle tier. Visit this week and unlock it. (Demo message)' },
    { slug: 'away', label: 'Not seen in 45 days', note: 'We have missed you! Your ritual is here whenever you are ready, and your coins are waiting. (Demo message)' }
  ];

  function settings() { return db.get('settings', 'config') || { whatsappMembers: 2500, milestones: { redeemed: 1, coinsGiven: 5000, black: 5, spendRupees: 1000000 } }; }
  function reachFor(aud, total) { return aud === 'Black' ? Math.round(total * 0.08) : aud === 'Gold' ? Math.round(total * 0.35) : total; }

  ui.views.owner = function (render) {
    var members = db.list('members'), ledger = db.list('ledger'), cfg = settings();
    var sums = logic.summarise(members, ledger);
    function pickTab(tab) { state.tab = tab; render(); }

    function today() {
      var now = new Date();
      var circle = logic.circle(members, sums, ledger, now);
      var live = circle.given - circle.redeemed;
      var from = state.counted ? undefined : 0;
      state.counted = true;

      /* ---- the numbers that matter ---- */
      var STAT = [
        ['On WhatsApp', cfg.whatsappMembers, 'Members already in the salon’s WhatsApp group. Coins and offers reach them here.'],
        ['Coins given', circle.given, 'All coins ever awarded to members for their visits and referrals.'],
        ['Coins redeemed', circle.redeemed, 'Coins members have spent back at the salon. 1 coin = ₹1.'],
        ['Coins live', live, 'Coins members are holding right now. This is what they can still spend.']
      ];
      var stats = h('dl', { class: 'stats' }, STAT.map(function (s) {
        return h('div', { class: 'stat' }, h('dt', {}, s[0], ui.info(s[2])), h('dd', {}, ui.odometer(s[1], from)));
      }));

      /* ---- Offers: write once, send to WhatsApp ---- */
      function sendOffer(o) {
        o.sentAt = new Date().toISOString(); o.reach = reachFor(o.audience, cfg.whatsappMembers);
        db.upsert('offers', o);
        ui.toast('Offer sent to ' + ui.num(o.reach) + ' members on WhatsApp.');
        render();
      }
      function saveOffer(ev) {
        ev.preventDefault();
        var t = state.offer.title.trim(), d = state.offer.detail.trim();
        if (t.length < 3 || t.length > 80) { state.offer.error = 'Give the offer a title of 3 to 80 characters.'; render(); return; }
        if (d.length > 200) { state.offer.error = 'Keep the detail under 200 characters.'; render(); return; }
        db.upsert('offers', { title: t, detail: d, audience: state.offer.audience, createdAt: new Date().toISOString(), sentAt: '', reach: 0 });
        state.offer = { title: '', detail: '', audience: 'all', error: '' };
        ui.toast('Offer saved. Send it whenever you are ready.');
        render();
      }
      var compose = h('form', { class: 'compose', onsubmit: saveOffer, novalidate: true },
        h('label', { for: 'o-title' }, 'New offer'),
        h('input', { id: 'o-title', value: state.offer.title, placeholder: '₹500 off a hair-spa ritual', oninput: function (e) { state.offer.title = e.target.value; } }),
        h('input', { id: 'o-detail', value: state.offer.detail, placeholder: 'Short line members will read on WhatsApp', oninput: function (e) { state.offer.detail = e.target.value; } }),
        h('div', { class: 'compose-row' },
          h('select', { id: 'o-aud', 'aria-label': 'Who receives it', onchange: function (e) { state.offer.audience = e.target.value; } },
            Object.keys(AUD).map(function (k) { return h('option', { value: k, selected: state.offer.audience === k }, AUD[k] + ' (' + ui.num(reachFor(k, cfg.whatsappMembers)) + ')'); })),
          h('button', { type: 'submit', class: 'bx bx-slide' }, 'Save offer')),
        state.offer.error && h('p', { class: 'error', role: 'alert' }, state.offer.error));
      var offers = db.list('offers').sort(function (a, b) { return (b.sentAt || b.createdAt) < (a.sentAt || a.createdAt) ? -1 : 1; });
      var offersPanel = h('section', { class: 'panel offers' },
        h('h2', {}, 'Offers → WhatsApp', ui.info('Write an offer once, choose who gets it, and send it straight to members’ WhatsApp.')),
        compose,
        h('div', { class: 'offer-list' }, offers.map(function (o) {
          return h('article', { class: 'offer' + (o.sentAt ? ' sent' : '') },
            h('div', { class: 'offer-main' },
              h('h3', {}, o.title),
              o.detail && h('p', { class: 'muted' }, o.detail),
              h('p', { class: 'offer-meta' }, ui.badge ? null : null, h('span', { class: 'aud' }, AUD[o.audience]),
                o.sentAt ? h('span', { class: 'ok' }, 'Sent · ' + ui.num(o.reach) + ' reached · ' + ui.date(o.sentAt)) : h('span', { class: 'draft' }, 'Draft'))),
            o.sentAt ? null : h('button', { type: 'button', class: 'bx bx-slide', onclick: function () { sendOffer(o); } }, 'Send to WhatsApp'));
        })));

      /* ---- Top members ---- */
      var top = members.map(function (x) { return [x, sums.get(x.id).spendPaise]; }).filter(function (x) { return x[1] > 0; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
      var buyers = h('section', { class: 'panel' },
        h('h2', {}, 'Top members', ui.info('Your biggest spenders. These are the members worth a personal thank-you.')),
        top.length ? h('ol', { class: 'podium' }, top.map(function (x, i) {
          return h('li', {}, h('b', {}, String(i + 1)), h('span', {}, x[0].name.split(' ')[0] + ' ' + (x[0].name.split(' ')[1] || '').slice(0, 1)), h('strong', {}, ui.rupees(x[1])));
        })) : h('p', { class: 'empty' }, 'No purchases recorded yet.'));

      /* ---- Milestones, with editable targets ---- */
      var tg = cfg.milestones;
      var marks = [
        { title: 'First coins redeemed', have: circle.redemptions, need: tg.redeemed, key: 'redeemed' },
        { title: 'Coins given to members', have: circle.given, need: tg.coinsGiven, key: 'coinsGiven' },
        { title: 'Black members', have: circle.black, need: tg.black, key: 'black' },
        { title: '₹ loyalty spend', have: circle.spendRupees, need: tg.spendRupees, key: 'spendRupees', money: true }
      ];
      function fmt(n, money) { return money ? ui.rupees(n * 100) : ui.num(n); }
      var milestones = h('section', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', {}, 'Milestones', ui.info('Goals for your salon. Tap Edit to set your own targets.')),
          h('button', { type: 'button', class: 'linkbtn', onclick: function () { state.editGoals = !state.editGoals; render(); } }, state.editGoals ? 'Done' : 'Edit')),
        state.editGoals
          ? h('form', { class: 'goals', onsubmit: function (ev) {
              ev.preventDefault(); var f = ev.target.elements, next = {};
              marks.forEach(function (b) { var v = parseInt(String(f[b.key].value).replace(/\D/g, ''), 10); next[b.key] = v > 0 ? v : tg[b.key]; });
              cfg.milestones = next; db.upsert('settings', cfg); state.editGoals = false; ui.toast('Targets saved.'); render();
            } },
            marks.map(function (b) { return h('div', { class: 'goal-row' }, h('label', { for: 'g-' + b.key }, b.title), h('input', { id: 'g-' + b.key, name: b.key, inputmode: 'numeric', value: b.need })); }),
            h('button', { type: 'submit', class: 'bx bx-slide' }, 'Save targets'))
          : h('ul', { class: 'badges' }, marks.map(function (b) {
              var earned = b.have >= b.need, pct = Math.min(100, Math.floor(b.have / b.need * 100));
              return h('li', { class: earned ? 'earned' : '' },
                h('span', { class: 'medal', 'aria-hidden': 'true' }, earned ? '✓' : pct + '%'),
                h('div', {}, h('p', {}, b.title), h('p', { class: 'muted' }, earned ? 'Reached' : fmt(b.have, b.money) + ' of ' + fmt(b.need, b.money))));
            })));

      /* ---- Who to reach out to ---- */
      var nudge = h('section', { class: 'panel nudge' },
        h('h2', {}, 'Who to reach out to', ui.info('Members worth a quick WhatsApp today. The button opens a ready-written message.')),
        NUDGE.map(function (q) {
          var list = circle[q.slug], names = list.slice(0, 2).map(function (x) { return x.name.split(' ')[0]; }).join(', ');
          return h('div', { class: 'nudge-row' },
            h('div', {}, h('p', {}, q.label, ' ', h('b', {}, ui.num(list.length))),
              h('p', { class: 'muted' }, list.length ? names + (list.length > 2 ? ' and ' + ui.num(list.length - 2) + ' more' : '') : 'Nobody right now.')),
            list.length ? h('a', { class: 'bx bx-fill', href: 'https://wa.me/?text=' + encodeURIComponent(q.note), target: '_blank', rel: 'noopener' }, h('span', {}, 'Send')) : null);
        }));

      return [stats, h('div', { class: 'today-grid' }, offersPanel, h('div', { class: 'side' }, buyers, milestones, nudge))];
    }

    function counter() {
      var results = h('div', {});
      function drawTable() {
        var q = state.q.trim().toLowerCase(), digits = q.replace(/\s/g, '');
        var found = !q ? members : members.filter(function (m) {
          return m.name.toLowerCase().indexOf(q) >= 0 || m.code.toLowerCase().indexOf(q) >= 0 || (/^\d+$/.test(digits) && m.phone.indexOf(digits) >= 0);
        });
        var pages = Math.max(1, Math.ceil(found.length / PAGE));
        state.page = Math.min(state.page, pages - 1);
        function go(n) { return function () { state.page += n; drawTable(); }; }
        results.replaceChildren(
          found.length ? h('table', {},
            h('thead', {}, h('tr', {}, ['Member', 'Tier', 'Coins', 'Lifetime spend'].map(function (c) { return h('th', { scope: 'col' }, c); }))),
            h('tbody', {}, found.slice(state.page * PAGE, state.page * PAGE + PAGE).map(function (m) {
              var t = sums.get(m.id);
              return h('tr', { class: state.selected === m.id ? 'on' : '' },
                h('td', {}, h('button', { type: 'button', class: 'pick', 'aria-pressed': String(state.selected === m.id), onclick: function () {
                  state.selected = m.id; state.error = {}; render();
                  if (window.innerWidth < 1100) document.getElementById('desk').scrollIntoView({ block: 'start' });
                } }, h('span', {}, m.name), h('small', {}, m.code + ' · ' + m.phone))),
                h('td', {}, ui.badge(logic.tierFor(t.spendPaise, t.visits).name)),
                h('td', { class: 'n' }, ui.num(t.coins)),
                h('td', { class: 'n' }, ui.rupees(t.spendPaise)));
            }))) : h('p', { class: 'empty' }, members.length ? 'No member matches that search. Try a name, member code or mobile number.' : 'No members yet.'),
          h('div', { class: 'pager' },
            h('button', { type: 'button', class: 'bx bx-fill', disabled: state.page === 0, onclick: go(-1) }, h('span', {}, 'Previous')),
            h('span', {}, 'Page ' + ui.num(state.page + 1) + ' of ' + ui.num(pages) + ' · ' + ui.num(found.length) + ' shown'),
            h('button', { type: 'button', class: 'bx bx-fill', disabled: state.page >= pages - 1, onclick: go(1) }, h('span', {}, 'Next'))));
      }
      drawTable();
      var table = h('section', { class: 'panel' },
        h('h2', {}, 'Find a member', ui.info('A sample of members synced here for the counter. Your full group stays in WhatsApp.')),
        h('label', { for: 'search' }, 'Search by name, code or mobile'),
        h('input', { id: 'search', type: 'search', autocomplete: 'off', value: state.q, oninput: function (e) { state.q = e.target.value; state.page = 0; drawTable(); } }),
        results);

      var m = state.selected && db.get('members', state.selected);
      function record(kind) {
        return function (ev) {
          ev.preventDefault();
          var f = ev.target.elements;
          var error = logic.receiptError(f.receipt.value, db.list('ledger')), entry = null;
          var balance = sums.get(m.id).coins;
          if (!error && kind === 'purchase') {
            var paise = logic.parseRupees(f.amount.value);
            if (!paise) error = 'Enter the bill amount in rupees, for example 1850.';
            else entry = { kind: 'purchase', coins: Math.floor(paise / logic.RULES.paisePerCoin), amountPaise: paise, note: 'Salon purchase' };
          } else if (!error) {
            var coins = /^\d+$/.test(f.coins.value.trim()) ? Number(f.coins.value) : 0;
            if (!coins) error = 'Enter a whole number of coins to redeem.';
            else if (coins > balance) error = 'Only ' + ui.num(balance) + ' coins are available.';
            else entry = { kind: 'redeem', coins: -coins, amountPaise: 0, note: 'Redeemed at the salon' };
          }
          state.error = {}; state.error[kind] = error;
          if (!entry) { ev.target.querySelector('.error').textContent = error; return; }
          Object.assign(entry, { memberId: m.id, receiptId: logic.normaliseReceipt(f.receipt.value), at: new Date().toISOString() });
          db.upsert('ledger', entry);
          state.stamp = (entry.coins > 0 ? '+' : '') + ui.num(entry.coins) + ' coins';
          ui.toast((kind === 'purchase' ? 'Awarded ' + ui.num(entry.coins) : 'Redeemed ' + ui.num(-entry.coins)) + ' coins. WhatsApp update sent to ' + m.name.split(' ')[0] + '.');
          render();
        };
      }
      function field(id, label, mode, hint) {
        return [h('label', { for: id }, label), h('input', { id: id, name: id.split('-')[1], inputmode: mode, autocomplete: 'off', placeholder: hint })];
      }
      var stamp = state.stamp; state.stamp = '';
      var desk = h('section', { class: 'panel desk', id: 'desk' },
        h('h2', {}, 'Counter desk', ui.info('Award coins when a member pays, or redeem them. Each entry sends a WhatsApp update.')),
        stamp && h('span', { class: 'stamp', 'aria-hidden': 'true' }, stamp),
        m ? [
          h('p', { class: 'desk-name' }, m.name),
          h('p', { class: 'muted' }, ui.num(sums.get(m.id).coins) + ' coins available · ' + ui.num(sums.get(m.id).visits) + ' visits'),
          h('form', { onsubmit: record('purchase'), novalidate: true },
            h('h3', {}, 'Award coins'),
            field('a-receipt', 'Receipt ID', 'text', 'INV-2041'),
            field('a-amount', 'Bill amount (₹)', 'decimal', '1850'),
            h('button', { type: 'submit', class: 'bx bx-slide' }, 'Award coins'),
            h('p', { class: 'error', role: 'alert' }, state.error.purchase || '')),
          h('form', { onsubmit: record('redeem'), novalidate: true },
            h('h3', {}, 'Redeem coins'),
            field('r-receipt', 'Receipt ID', 'text', 'INV-2042'),
            field('r-coins', 'Coins to redeem', 'numeric', '100'),
            h('button', { type: 'submit', class: 'bx bx-fill' }, h('span', {}, 'Redeem coins')),
            h('p', { class: 'error', role: 'alert' }, state.error.redeem || '')),
          h('p', { class: 'muted' }, 'Demo rule: 1 coin per ₹100 billed; 1 coin is worth ₹1; one entry per receipt.')
        ] : h('p', { class: 'empty' }, 'Choose a member from the list to award or redeem coins.'));

      function preview(text) { state.csv = logic.checkImport(text, members.map(function (x) { return x.phone; })); render(); }
      var csv = state.csv, good = csv ? csv.rows.filter(function (r) { return !r.problems.length; }) : [];
      var importer = h('details', { class: 'panel', open: !!csv, ontoggle: function (e) { if (!e.target.open) state.csv = null; } },
        h('summary', {}, 'Bring in a member list (CSV)'),
        h('p', { class: 'muted' }, 'Columns: name, phone, then optional spend_rupees and visits. The file is read in this browser and goes nowhere.'),
        h('label', { for: 'csvfile' }, 'Choose a CSV file'),
        h('input', { id: 'csvfile', type: 'file', accept: '.csv,text/csv', onchange: function (e) {
          var file = e.target.files[0];
          if (!file) return;
          if (file.size > 1024 * 1024) { state.csv = { error: 'Choose a file under 1 MB for this demo.', rows: [] }; render(); return; }
          file.text().then(preview);
        } }),
        h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { preview(SAMPLE_CSV); } }, h('span', {}, 'Preview a sample file')),
        csv && csv.error && h('p', { class: 'error', role: 'alert' }, csv.error),
        csv && !csv.error && [
          h('p', {}, good.length + ' ready, ' + (csv.rows.length - good.length) + ' need attention' + (csv.rows.length > PAGE ? ' (first ' + PAGE + ' shown)' : '') + '.'),
          h('ul', { class: 'list' }, csv.rows.slice(0, PAGE).map(function (r) {
            return h('li', {}, h('div', {}, h('p', {}, r.name || '(no name)'),
              h('p', { class: 'muted' }, 'Line ' + r.line + ' · ' + (r.phone || 'no phone') + (r.escaped ? ' · formula neutralised' : '')),
              r.problems.length ? h('p', { class: 'error' }, r.problems.join('; ')) : null),
              h('span', { class: 'tag' }, r.problems.length ? 'Skipped' : 'Ready'));
          })),
          h('button', { type: 'button', class: 'bx bx-slide', disabled: !good.length, onclick: function () {
            var last = members.reduce(function (max, x) { return Math.max(max, +x.code.slice(3) || 0); }, 0);
            db.upsert('members', good.map(function (r, i) {
              return { code: 'MC-' + (last + i + 1), name: r.name, phone: r.phone, openingSpendPaise: r.spendPaise, openingVisits: r.visits, joinedAt: new Date().toISOString() };
            }));
            ui.toast(good.length + (good.length === 1 ? ' member' : ' members') + ' imported.');
            state.csv = null; render();
          } }, 'Import ' + good.length + ' ready')
        ]);

      return h('div', { class: 'desk-grid' }, h('div', { class: 'two-rows' }, table, importer), desk);
    }

    var now = new Date();
    return h('div', { class: 'owner' },
      h('div', { class: 'head' },
        h('div', {}, h('h1', {}, ui.greeting(now)), h('p', { class: 'voice' }, 'Your control room. Coins and offers reach your members on WhatsApp.')),
        ui.tabs([['today', 'Dashboard'], ['counter', 'Counter']], state.tab, pickTab)),
      state.tab === 'today' ? today() : counter());
  };
})();
