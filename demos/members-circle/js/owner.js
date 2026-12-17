(function () {
  var h = ui.h, db = storageAdapter, PAGE = 25;
  var state = { tab: 'today', q: '', page: 0, selected: null, csv: null, error: {}, stamp: '', counted: false };
  var SAMPLE_CSV = 'name,phone,spend_rupees,visits\nDemo Guest One,0000070001,4500,2\n"=HYPERLINK(""x"")",0000070002,0,0\nNo Phone,123,abc,1\nDemo Guest Two,0000000001,,';
  var QUESTS = [
    { slug: 'welcome', title: 'Welcome', tail: 'who are still to visit', note: 'Your first ritual with us is waiting. Come by this week and begin your Circle card. (Demo message)' },
    { slug: 'near', title: 'Cheer on', tail: 'close to the next tier', note: 'You are very close to your next Circle tier. We would love to see you. (Demo message)' },
    { slug: 'away', title: 'Say hello to', tail: 'you haven’t seen lately', note: 'We have been thinking of you. Your ritual is here whenever you are ready. (Demo message)' }
  ];

  ui.views.owner = function (render) {
    var members = db.list('members'), ledger = db.list('ledger');
    var sums = logic.summarise(members, ledger);
    function pickTab(tab) { state.tab = tab; render(); }

    function today() {
      var now = new Date(), day = logic.dayKey(now);
      var circle = logic.circle(members, sums, ledger, db.list('checkins'), now);
      var from = state.counted ? undefined : 0;
      state.counted = true;
      var stats = h('dl', { class: 'stats' }, [['Members', members.length], ['Coins given', circle.given], ['Coins redeemed', circle.redeemed], ['Coins outstanding', circle.given - circle.redeemed]].map(function (s) {
        return h('div', { class: 'stat' }, h('dt', {}, s[0]), h('dd', {}, ui.odometer(s[1], from)));
      }));

      var done = QUESTS.filter(function (q) { return db.get('quests', day + ':' + q.slug); }).length;
      var quests = h('section', { class: 'panel quests' },
        h('h2', {}, 'Three warm things today'),
        h('div', { class: 'day-bloom' }, ui.flower(Math.round(done * 5 / 3)),
          h('p', {}, done === 3 ? 'All three done. Your Circle felt it.' : done + ' of 3 done. Each one opens the flower.'),
          done === 3 && h('span', { class: 'stamp', 'aria-hidden': 'true' }, 'Lovely day')),
        QUESTS.map(function (q) {
          var people = circle[q.slug], finished = db.get('quests', day + ':' + q.slug);
          var names = people.slice(0, 2).map(function (x) { return x.name; }).join(', ') + (people.length > 2 ? ' and ' + ui.num(people.length - 2) + ' more' : '');
          return h('article', { class: 'quest' + (finished ? ' done' : '') },
            h('h3', {}, q.title + ' ', h('b', {}, ui.num(people.length)), ' ' + (q.slug === 'welcome' && people.length === 1 ? 'who is still to visit' : q.tail)),
            h('p', { class: 'muted' }, finished ? 'Done today.' : names || 'Nobody today. Enjoy your tea.'),
            !finished && h('div', { class: 'row' },
              people.length > 0 && h('a', { class: 'bx bx-fill', href: 'https://wa.me/?text=' + encodeURIComponent(q.note), target: '_blank', rel: 'noopener' }, h('span', {}, 'Write a warm note')),
              h('button', { type: 'button', class: 'bx bx-slide', id: 'quest-' + q.slug, onclick: function () {
                db.upsert('quests', { id: day + ':' + q.slug }); render();
              } }, 'Mark done')));
        }));

      var goal = logic.RULES.monthlyVisitGoal, pct = Math.min(100, Math.round(circle.visits30 / goal * 100));
      var goalPanel = h('section', { class: 'panel' },
        h('h2', {}, 'Visit goal'),
        h('p', { class: 'voice' }, circle.visits30 >= goal ? 'Goal met. What a month.' : ui.num(goal - circle.visits30) + ' more visits to your goal.'),
        h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Monthly visit goal', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, h('span', { style: 'width:' + pct + '%' })),
        h('p', { class: 'muted' }, ui.num(circle.visits30) + ' of ' + ui.num(goal) + ' in the last 30 days · ' + ui.num(circle.weekRituals) + ' home rituals logged this week.'));

      var top = members.map(function (x) { return [x, sums.get(x.id).spendPaise]; }).filter(function (x) { return x[1] > 0; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
      var buyers = h('section', { class: 'panel' },
        h('h2', {}, 'Inner circle'),
        top.length ? h('ol', { class: 'podium' }, top.map(function (x, i) {
          return h('li', {}, h('b', {}, String(i + 1)), h('span', {}, x[0].name.split(' ')[0] + ' ' + (x[0].name.split(' ')[1] || '').slice(0, 1)), h('strong', {}, ui.rupees(x[1])));
        })) : h('p', { class: 'empty' }, 'No purchases recorded yet.'));

      var badges = h('section', { class: 'panel' },
        h('h2', {}, 'Milestones'),
        h('ul', { class: 'badges' }, circle.milestones.map(function (b) {
          var earned = b.have >= b.need;
          return h('li', { class: earned ? 'earned' : '' },
            h('span', { class: 'medal', 'aria-hidden': 'true' }, earned ? '✓' : Math.floor(b.have / b.need * 100) + '%'),
            h('div', {}, h('p', {}, b.title), h('p', { class: 'muted' }, earned ? 'Earned' : ui.num(b.have) + ' of ' + ui.num(b.need))));
        })));

      return [stats, h('div', { class: 'two today-grid' }, quests, h('div', {}, goalPanel, buyers), badges)];
    }

    function counter() {
      /* The table redraws on its own, so the search box keeps focus while typing. */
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
            }))) : h('p', { class: 'empty' }, members.length ? 'No member matches that search. Try a name, member code or mobile number.' : 'No members yet. Reset the demo to bring them back.'),
          h('div', { class: 'pager' },
            h('button', { type: 'button', class: 'bx bx-fill', disabled: state.page === 0, onclick: go(-1) }, h('span', {}, 'Previous')),
            h('span', {}, 'Page ' + ui.num(state.page + 1) + ' of ' + ui.num(pages) + ' · ' + ui.num(found.length) + ' found'),
            h('button', { type: 'button', class: 'bx bx-fill', disabled: state.page >= pages - 1, onclick: go(1) }, h('span', {}, 'Next'))));
      }
      drawTable();
      var table = h('section', { class: 'panel' },
        h('h2', {}, 'Find your guest'),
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
          ui.toast((kind === 'purchase' ? 'Awarded ' + ui.num(entry.coins) : 'Redeemed ' + ui.num(-entry.coins)) + ' coins on receipt ' + entry.receiptId + '.');
          render();
        };
      }
      function field(id, label, mode, hint) {
        return [h('label', { for: id }, label), h('input', { id: id, name: id.split('-')[1], inputmode: mode, autocomplete: 'off', placeholder: hint })];
      }
      var stamp = state.stamp; state.stamp = '';
      var desk = h('section', { class: 'panel desk', id: 'desk' },
        h('h2', {}, 'Counter desk'),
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
        ] : h('p', { class: 'empty' }, 'Choose a guest from the list to award or redeem coins.'));

      function preview(text) {
        state.csv = logic.checkImport(text, members.map(function (x) { return x.phone; }));
        render();
      }
      var csv = state.csv, good = csv ? csv.rows.filter(function (r) { return !r.problems.length; }) : [];
      var importer = h('details', { class: 'panel', open: !!csv, ontoggle: function (e) { if (!e.target.open) state.csv = null; } },
        h('summary', {}, 'Bring in your member list (CSV)'),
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
        h('div', {}, h('h1', {}, ui.greeting(now)), h('p', { class: 'voice' }, 'Here is how your Circle is blooming.')),
        ui.tabs([['today', 'Today'], ['counter', 'Counter']], state.tab, pickTab)),
      state.tab === 'today' ? today() : counter());
  };
})();
