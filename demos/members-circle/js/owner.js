(function () {
  var h = ui.h, db = storageAdapter, PAGE = 25;
  var state = { q: '', page: 0, selected: null, csv: null, error: {} };
  var SAMPLE_CSV = 'name,phone,spend_rupees,visits\nDemo Guest One,0000070001,4500,2\n"=HYPERLINK(""x"")",0000070002,0,0\nNo Phone,123,abc,1\nDemo Guest Two,0000000001,,';

  ui.views.owner = function (render) {
    var members = db.list('members'), ledger = db.list('ledger');
    var sums = logic.summarise(members, ledger);
    var given = 0, redeemed = 0;
    ledger.forEach(function (e) { if (e.coins > 0) given += e.coins; else redeemed -= e.coins; });

    var summary = h('dl', { class: 'summary' }, [['Members', members.length], ['Coins given', given], ['Coins redeemed', redeemed], ['Coins outstanding', given - redeemed]].map(function (s) {
      return h('div', {}, h('dt', {}, s[0]), h('dd', {}, ui.num(s[1])));
    }));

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
      h('h2', {}, 'Members'),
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
        ui.toast((kind === 'purchase' ? 'Awarded ' + ui.num(entry.coins) : 'Redeemed ' + ui.num(-entry.coins)) + ' coins on receipt ' + entry.receiptId + '.');
        render();
      };
    }
    function field(id, label, mode, hint) {
      return [h('label', { for: id }, label), h('input', { id: id, name: id.split('-')[1], inputmode: mode, autocomplete: 'off', placeholder: hint })];
    }
    var desk = h('section', { class: 'panel desk', id: 'desk' },
      h('h2', {}, 'Counter desk'),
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

    var top = members.map(function (x) { return [x, sums.get(x.id).spendPaise]; }).filter(function (x) { return x[1] > 0; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
    var buyers = h('section', { class: 'panel' },
      h('h2', {}, 'Top buyers'),
      top.length ? h('ol', { class: 'list' }, top.map(function (x) {
        return h('li', {}, h('span', { class: 'who' }, x[0].name), h('strong', {}, ui.rupees(x[1])));
      })) : h('p', { class: 'empty' }, 'No purchases recorded yet.'));

    function preview(text) {
      state.csv = logic.checkImport(text, members.map(function (x) { return x.phone; }));
      render();
    }
    var csv = state.csv, good = csv ? csv.rows.filter(function (r) { return !r.problems.length; }) : [];
    var importer = h('section', { class: 'panel' },
      h('h2', {}, 'Import members (CSV)'),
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

    return h('div', { class: 'owner' },
      h('div', { class: 'welcome' }, h('h1', {}, 'Owner Dashboard'), summary),
      h('div', { class: 'desk-grid' }, table, desk, h('div', { class: 'side' }, buyers, importer)));
  };
})();
