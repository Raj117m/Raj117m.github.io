(function () {
  var h = ui.h, db = storageAdapter, PAGE = 25;
  var state = { tab: 'today', q: '', page: 0, selected: null, csv: null, error: {}, stamp: '', counted: false, product: 'shampoo' };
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
      var stats = h('dl', { class: 'stats' }, [['Members', members.length], ['Points given', circle.given], ['Points redeemed', circle.redeemed], ['Points outstanding', circle.given - circle.redeemed]].map(function (s) {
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

      var asks = db.list('claims').filter(function (c) { return c.status === 'pending'; }).length;
      var due = logic.refills(ledger.filter(function (e) { return e.kind === 'purchase' && e.product; }), now).filter(function (r) { return r.state === 'due' || r.state === 'late'; }).length;
      var callout = h('div', { class: 'callout' },
        h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { pickTab('review'); } }, h('span', {}, ui.num(asks) + (asks === 1 ? ' post or photo' : ' posts and photos') + ' waiting for you')),
        h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { pickTab('refills'); } }, h('span', {}, ui.num(due) + (due === 1 ? ' refill is' : ' refills are') + ' due this week')));
      return [stats, callout, h('div', { class: 'two today-grid' }, quests, h('div', {}, goalPanel, buyers), badges)];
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
            h('thead', {}, h('tr', {}, ['Member', 'Tier', 'Points', 'Lifetime spend'].map(function (c) { return h('th', { scope: 'col' }, c); }))),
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
          var error = logic.receiptError(f.receipt.value, db.list('ledger')), entry = null, extra = [];
          var balance = sums.get(m.id).coins;
          if (!error && kind === 'purchase') {
            var paise = logic.parseRupees(f.amount.value), points = paise ? logic.purchasePoints(paise) : 0;
            var item = logic.PRODUCTS.filter(function (x) { return x.slug === f.bottle.value; })[0];
            if (!paise) error = 'Enter the bill amount in rupees, for example 1850.';
            else if (!points) error = 'A bill under ₹100 earns no points.';
            else {
              entry = { kind: 'purchase', coins: points, amountPaise: paise, note: item ? item.name : 'Salon purchase' };
              if (item) {
                entry.product = item.slug;
                var mine = logic.refills(db.list('ledger').filter(function (e) { return e.kind === 'purchase' && e.memberId === m.id && e.product === item.slug; }), new Date())[0];
                if (mine && mine.daysLeft <= logic.RULES.refillWindow[1] && mine.daysLeft >= logic.RULES.refillWindow[0])
                  extra.push({ kind: 'earn', act: 'refill', coins: logic.RULES.refillBonus, note: 'On-time refill bonus' });
              }
            }
          } else if (!error) {
            var spend = /^\d+$/.test(f.points.value.trim()) ? Number(f.points.value) : 0, bill = logic.parseRupees(f.bill.value) || 0;
            var most = logic.maxRedeem(balance, bill);
            if (!bill) error = 'Enter the bill amount in rupees.';
            else if (!spend) error = 'Enter a whole number of points to redeem.';
            else if (spend < logic.RULES.minRedeem) error = 'The least that can be redeemed is ' + logic.RULES.minRedeem + ' points.';
            else if (spend > balance) error = 'Only ' + ui.num(balance) + ' points are available.';
            else if (spend > most) error = 'This bill allows up to ' + ui.num(most) + ' points, which is 30% of it.';
            else entry = { kind: 'redeem', coins: -spend, amountPaise: 0, note: 'Redeemed at the salon: ' + ui.rupees(logic.creditPaise(spend)) + ' off' };
          }
          state.error = {}; state.error[kind] = error;
          if (!entry) { ev.target.querySelector('.error').textContent = error; return; }
          var now = new Date().toISOString();
          Object.assign(entry, { memberId: m.id, receiptId: logic.normaliseReceipt(f.receipt.value), at: now });
          db.upsert('ledger', entry);
          extra.forEach(function (x) { db.upsert('ledger', Object.assign({ memberId: m.id, amountPaise: 0, receiptId: '', at: now }, x)); });
          if (kind === 'purchase') people.referralPurchase(m, entry.amountPaise);
          state.stamp = (entry.coins > 0 ? '+' : '') + ui.num(entry.coins) + ' points';
          ui.toast((kind === 'purchase' ? 'Awarded ' + ui.num(entry.coins) : 'Redeemed ' + ui.num(-entry.coins)) + ' points on receipt ' + entry.receiptId + (extra.length ? ', plus ' + logic.RULES.refillBonus + ' for refilling on time.' : '.'));
          render();
        };
      }
      function applyCode(ev) {
        ev.preventDefault();
        people.releaseCodes();
        var code = ev.target.elements.code.value.trim().toUpperCase(), v = code && db.get('vouchers', code), error = '';
        if (!v) error = 'No reward code matches that. Check the letters on the guest’s phone.';
        else if (v.status === 'used') error = 'This code was already used.';
        else if (v.status === 'released') error = 'This code ran out after 30 minutes and the points went back to the guest.';
        state.error = {}; state.error.code = error;
        if (error) { ev.target.querySelector('.error').textContent = error; return; }
        db.upsert('vouchers', Object.assign({}, v, { status: 'used', usedAt: new Date().toISOString() }));
        var who = db.get('members', v.memberId);
        state.stamp = ui.rupees(v.creditPaise) + ' off';
        state.selected = v.memberId;
        ui.toast('Applied. Take ' + ui.rupees(v.creditPaise) + ' off ' + who.name.split(' ')[0] + '’s bill.');
        render();
      }
      function register(ev) {
        ev.preventDefault();
        var f = ev.target.elements, made = people.register(f.name.value, f.phone.value, f.friend.value);
        state.error = {}; state.error.register = made.error || '';
        if (made.error) { ev.target.querySelector('.error').textContent = made.error; return; }
        state.selected = made.member.id; state.q = '';
        ui.toast(made.member.name.split(' ')[0] + ' is registered with ' + logic.RULES.welcome + ' welcome points.');
        render();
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
          h('p', { class: 'muted' }, ui.num(sums.get(m.id).coins) + ' points available · ' + ui.num(sums.get(m.id).visits) + ' visits'),
          h('form', { onsubmit: record('purchase'), novalidate: true },
            h('h3', {}, 'Add points for a bill'),
            field('a-receipt', 'Receipt ID', 'text', 'INV-2041'),
            field('a-amount', 'Bill amount (₹)', 'decimal', '1850'),
            h('label', { for: 'a-item' }, 'Take-home bottle (optional)'),
            h('select', { id: 'a-item', name: 'bottle' }, h('option', { value: '' }, 'None'), logic.PRODUCTS.map(function (x) { return h('option', { value: x.slug }, x.name + ', ' + x.size); })),
            h('button', { type: 'submit', class: 'bx bx-slide' }, 'Add points'),
            h('p', { class: 'error', role: 'alert' }, state.error.purchase || '')),
          h('form', { onsubmit: record('redeem'), novalidate: true },
            h('h3', {}, 'Redeem points on a bill'),
            field('r-receipt', 'Receipt ID', 'text', 'INV-2042'),
            field('r-bill', 'Bill amount (₹)', 'decimal', '1000'),
            field('r-points', 'Points to redeem', 'numeric', '600'),
            h('button', { type: 'submit', class: 'bx bx-fill' }, h('span', {}, 'Redeem points')),
            h('p', { class: 'error', role: 'alert' }, state.error.redeem || '')),
          h('p', { class: 'muted' }, 'Rules: 10 points per ₹100 · 1 point = ₹0.50 · at least 200 points, at most 30% of the bill · one entry per receipt.')
        ] : h('p', { class: 'empty' }, 'Choose a guest from the list to add or redeem points.'),
        h('form', { onsubmit: applyCode, novalidate: true },
          h('h3', {}, 'Apply a reward code'),
          field('c-code', 'Code from the guest’s phone', 'text', 'MSR-4K7Q'),
          h('button', { type: 'submit', class: 'bx bx-fill' }, h('span', {}, 'Apply code')),
          h('p', { class: 'error', role: 'alert' }, state.error.code || '')),
        h('form', { onsubmit: register, novalidate: true },
          h('h3', {}, 'Register a guest'),
          h('p', { class: 'muted' }, 'For a walk-in, or someone who only buys once. She gets ' + logic.RULES.welcome + ' welcome points and every bill after.'),
          field('g-name', 'Name', 'text', 'Asha Rao'),
          field('g-phone', 'Mobile number', 'numeric', '00000 70011'),
          field('g-friend', 'Friend’s code (optional)', 'text', 'MC-1001'),
          h('button', { type: 'submit', class: 'bx bx-slide' }, 'Register and give welcome points'),
          h('p', { class: 'error', role: 'alert' }, state.error.register || '')));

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

    /* Same bottle, different women: each reminder lands on her own day. */
    function refills() {
      var now = new Date(), byId = new Map(members.map(function (x) { return [x.id, x]; }));
      var all = logic.refills(ledger.filter(function (e) { return e.kind === 'purchase' && e.product; }), now);
      var p = logic.PRODUCTS.filter(function (x) { return x.slug === state.product; })[0];
      var learned = all.filter(function (r) { return r.product === p.slug && r.basis === 'learned'; }).sort(function (a, b) { return a.gapDays - b.gapDays; });
      var rows = learned.length > 8 ? [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return learned[Math.round(i * (learned.length - 1) / 7)]; }) : learned;
      var max = Math.max(p.days * 1.6, learned.length ? learned[learned.length - 1].gapDays : 0, 1);
      var early = learned.filter(function (r) { return r.gapDays > p.days; }).length, late = learned.filter(function (r) { return r.gapDays < p.days; }).length;
      function who(r) { var x = byId.get(r.memberId), parts = x.name.split(' '); return parts[0] + (parts[1] ? ' ' + parts[1].slice(0, 1) + '.' : ''); }

      var chart = h('section', { class: 'panel' },
        h('h2', {}, 'Same bottle, different women'),
        h('div', { class: 'chips', role: 'group', 'aria-label': 'Product' }, logic.PRODUCTS.map(function (x) {
          return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x.slug === p.slug), onclick: function () { state.product = x.slug; render(); } }, x.name);
        })),
        learned.length ? [
          h('p', { class: 'muted' }, 'How many days one ' + p.size + ' bottle lasts each woman, learned from her own refills. The gold line is the usual ' + p.days + ' days.'),
          h('ul', { class: 'bars', role: 'list' }, rows.map(function (r) {
            return h('li', {}, h('span', { class: 'who' }, who(r)),
              h('span', { class: 'bar' }, h('i', { style: 'width:' + Math.round(r.gapDays / max * 100) + '%' }), h('b', { style: 'left:' + Math.round(p.days / max * 100) + '%' })),
              h('strong', {}, r.gapDays + ' days'));
          })),
          h('p', {}, 'A reminder on day ' + p.days + ' for everyone would come ', h('strong', {}, 'too early for ' + early + ' of ' + learned.length), ' and ', h('strong', {}, 'too late for ' + late + ' of ' + learned.length), '. One reminder for each woman, on her own day, fixes both.')
        ] : h('p', { class: 'empty' }, 'Nobody has refilled this bottle yet. After a second purchase we learn her own pace.'));

      var list = all.filter(function (r) { return (r.state === 'due' || r.state === 'late') && !db.get('nudges', r.memberId + '|' + r.product + '|' + r.last); })
        .sort(function (a, b) { return a.daysLeft - b.daysLeft; });
      var reach = h('section', { class: 'panel' },
        h('h2', {}, 'Reach out today'),
        list.length ? [h('ul', { class: 'list' }, list.slice(0, 8).map(function (r) {
          var x = byId.get(r.memberId), item = logic.PRODUCTS.filter(function (q) { return q.slug === r.product; })[0], first = x.name.split(' ')[0];
          var note = 'Hello ' + first + ', your ' + item.name + ' is probably running low. A bottle usually lasts you about ' + r.gapDays + ' days, so now is a good time. Shall I keep one aside for you? (Demo message)';
          return h('li', {}, h('div', {}, h('p', {}, x.name), h('p', { class: 'muted' }, item.name + ' · lasts her ' + r.gapDays + ' days · ' + (r.daysLeft < 0 ? (-r.daysLeft) + ' days late' : r.daysLeft === 0 ? 'due today' : 'due in ' + r.daysLeft + (r.daysLeft === 1 ? ' day' : ' days')) + (r.basis === 'estimate' ? ' · estimate' : ''))),
            h('div', { class: 'row' },
              h('a', { class: 'bx bx-fill', href: 'https://wa.me/?text=' + encodeURIComponent(note), target: '_blank', rel: 'noopener' }, h('span', {}, 'Write')),
              h('button', { type: 'button', class: 'bx bx-slide', onclick: function () { db.upsert('nudges', { id: r.memberId + '|' + r.product + '|' + r.last }); render(); } }, 'Sent')));
        })), list.length > 8 && h('p', { class: 'muted' }, 'and ' + ui.num(list.length - 8) + ' more once these are done.')]
          : h('p', { class: 'empty' }, 'Nobody is due. Enjoy your tea.'));
      return h('div', { class: 'two' }, h('div', {}, chart), h('div', {}, reach));
    }

    /* The approval queue: a claim pays out once, only after somebody has looked at it. */
    function review() {
      var byId = new Map(members.map(function (x) { return [x.id, x]; })), act = {};
      logic.EARN.forEach(function (a) { act[a.slug] = a; });
      var all = db.list('claims').sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var waiting = all.filter(function (c) { return c.status === 'pending'; }), done = all.filter(function (c) { return c.status !== 'pending'; }).slice(0, 5);
      function decide(c, ok) {
        return function () {
          var cur = db.get('claims', c.id);
          if (!cur || cur.status !== 'pending') { render(); return; }
          var at = new Date().toISOString();
          db.upsert('claims', Object.assign({}, cur, { status: ok ? 'approved' : 'rejected', decidedAt: at, reason: ok ? '' : 'Not eligible this time' }));
          if (ok) db.upsert('ledger', { memberId: cur.memberId, kind: 'earn', act: cur.act, claimId: cur.id, coins: act[cur.act].pts, amountPaise: 0, receiptId: '', note: act[cur.act].title + ' approved', at: at });
          ui.toast(ok ? 'Approved. ' + act[cur.act].pts + ' points added.' : 'Declined. The member sees a kind note.');
          render();
        };
      }
      function row(c) {
        var x = byId.get(c.memberId), a = act[c.act];
        return h('li', { class: 'claim' },
          h('div', {}, h('p', {}, h('strong', {}, x ? x.name : 'Member'), ' · ' + a.title), h('p', { class: 'muted' }, c.proof + ' · ' + ui.date(c.at, true)),
            c.status !== 'pending' && h('p', { class: 'muted' }, c.status === 'approved' ? 'Approved' : 'Declined')),
          h('span', { class: 'pts' }, '+' + a.pts),
          c.status === 'pending' && h('div', { class: 'row' },
            h('button', { type: 'button', class: 'bx bx-slide', onclick: decide(c, true) }, 'Approve'),
            h('button', { type: 'button', class: 'bx bx-fill', onclick: decide(c, false) }, h('span', {}, 'Decline'))));
      }
      return h('div', { class: 'two' },
        h('section', { class: 'panel' }, h('h2', {}, 'Waiting for you'),
          h('p', { class: 'muted' }, 'Posts, photos, reviews and reels. Points are added only when you approve, and only once.'),
          waiting.length ? h('ul', { class: 'claims' }, waiting.map(row)) : h('p', { class: 'empty' }, 'Nothing waiting. Lovely.')),
        h('section', { class: 'panel' }, h('h2', {}, 'Recently decided'),
          done.length ? h('ul', { class: 'claims' }, done.map(row)) : h('p', { class: 'empty' }, 'Decisions will appear here.')));
    }

    var now = new Date();
    return h('div', { class: 'owner' },
      h('div', { class: 'head' },
        h('div', {}, h('h1', {}, ui.greeting(now)), h('p', { class: 'voice' }, 'Here is how your Circle is blooming.')),
        ui.tabs([['today', 'Today'], ['counter', 'Counter'], ['refills', 'Refills'], ['review', 'Review']], state.tab, pickTab)),
      { today: today, counter: counter, refills: refills, review: review }[state.tab]());
  };
})();
