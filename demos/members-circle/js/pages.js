(function () {
  var h = ui.h;
  var calc = { members: 2500, marketing: 4, utility: 2, vipPercent: 10, marketingRate: 0.8631, utilityRate: 0.115, gstPercent: 18, providerFee: 0, upkeep: 0 };

  ui.views.cost = function () {
    var out = h('div', { class: 'compare', 'aria-live': 'polite' });
    function draw() {
      var c = logic.costs(calc);
      var rows = [
        ['A. Official WhatsApp Business API', c.api, ui.num(c.messages) + ' messages a month, plus any provider fee'],
        ['B. Your own software', c.own, c.own ? 'Your upkeep only; no per-message charge for in-app messages' : 'No per-message charge, but not free: enter your upkeep quote'],
        ['C. Hybrid', c.hybrid, 'Your software, plus the API for ' + ui.num(c.vips) + ' top VIPs']
      ];
      out.replaceChildren.apply(out, rows.map(function (r) {
        return h('article', {}, h('h2', {}, r[0]), h('p', { class: 'big' }, ui.inr(r[1]), h('span', {}, ' a month')),
          h('p', {}, ui.inr(r[1] * 12) + ' a year'), h('p', { class: 'muted' }, r[2]));
      }));
    }
    function slider(id, label, max, step, suffix) {
      var val = h('output', { for: id }, ui.num(calc[id]) + suffix);
      return h('div', { class: 'slider' }, h('label', { for: id }, label), val,
        h('input', { id: id, type: 'range', min: '0', max: String(max), step: String(step), value: String(calc[id]),
          oninput: function (e) { calc[id] = +e.target.value; val.textContent = ui.num(calc[id]) + suffix; draw(); } }));
    }
    function rate(id, label) {
      return h('div', {}, h('label', { for: id }, label),
        h('input', { id: id, type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: String(calc[id]),
          oninput: function (e) { calc[id] = e.target.value === '' ? 0 : +e.target.value; draw(); } }));
    }
    draw();
    return h('div', { class: 'cost' },
      h('h1', {}, 'Cost Calculator'),
      h('p', { class: 'lead' }, 'What a month of member messages could cost, three ways.'),
      h('div', { class: 'cost-grid' },
        h('section', { class: 'panel' },
          h('h2', {}, 'Your circle'),
          slider('members', 'Members', 10000, 100, ''),
          slider('marketing', 'Marketing messages per member a month', 12, 1, ''),
          slider('utility', 'Utility messages per member a month', 12, 1, ''),
          slider('vipPercent', 'Top VIPs reached by API in option C', 100, 1, '%'),
          h('h2', {}, 'Rates you can edit'),
          h('p', { class: 'notice' }, 'These are list rates, verify in WhatsApp Manager before quoting. The starting figures come from an unverified third-party review.'),
          h('div', { class: 'rates' },
            rate('marketingRate', 'Marketing, ₹ per message'), rate('utilityRate', 'Utility, ₹ per message'), rate('gstPercent', 'GST, %'),
            rate('providerFee', 'API provider fee, ₹ a month'), rate('upkeep', 'Own software upkeep, ₹ a month')),
          h('p', { class: 'muted' }, 'Upkeep and provider fee start at 0. Enter real quotes for hosting, one-time codes and support.')),
        h('div', {}, out, h('p', { class: 'muted' }, 'WhatsApp usually gets higher open rates than web notifications, so the cheapest option is not always the one members read.'))));
  };

  ui.views.behind = function () {
    var rows = [
      ['Where data lives', 'Your own browser, all fictional', 'A protected server and database'],
      ['Signing in', 'A pretend code, 123456', 'Real one-time code or magic link, checked on the server'],
      ['Counter actions', 'Anyone viewing can do them', 'Staff PIN, with a record of who did what'],
      ['Coin ledger', 'Add-only in the screens, but a browser can be edited', 'Add-only on the server; corrections are new entries'],
      ['Messages', 'A share link you send yourself', 'Optional official WhatsApp API, with member consent']
    ];
    return h('div', { class: 'behind' },
      h('h1', {}, 'Behind the Scenes'),
      h('p', { class: 'lead' }, 'This demo shows how the software feels. The live version adds the parts that keep it safe.'),
      h('div', { class: 'vs' }, rows.map(function (r) {
        return h('section', {}, h('h2', {}, r[0]), h('dl', {}, h('div', {}, h('dt', {}, 'Demo'), h('dd', {}, r[1])), h('div', {}, h('dt', {}, 'Live'), h('dd', {}, r[2]))));
      })),
      h('section', { class: 'panel' },
        h('h2', {}, 'About your WhatsApp Community'),
        h('p', {}, 'Meta offers no official way to read or sync a WhatsApp Community. Tools that promise it risk a number ban.'),
        h('p', {}, 'You may have two communities, or a Channel. Let us confirm that together on the call.')));
  };

  var FEATURES = [
    ['Membership card', ['Silver, Gold, Black at glance', 'Shows exact amount to upgrade']],
    ['Coins', ['Every coin change stays recorded', 'One receipt ID counts once']],
    ['Daily ritual', ['Log morning and evening care routines', 'Five days in seven keeps streak']],
    ['Sample Vault', ['Milestones unlock complimentary samples and rituals']],
    ['Early-Access Drops', ['Black members first, then Gold', 'Real opening dates, no countdowns']],
    ['Refer a friend', ['Reward only after friend really visits']],
    ['Owner Dashboard', ['Find any member within seconds', 'Award and redeem at the counter', 'See top buyers and totals', 'Check member lists before importing']],
    ['Cost Calculator', ['Compare three ways of messaging members']],
    ['Behind the Scenes', ['Plain words on demo versus live']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'inside' },
      h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f) {
        return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); })));
      })),
      h('a', { class: 'bx bx-slide', href: '#member' }, 'Open the Member View'));
  };
})();
