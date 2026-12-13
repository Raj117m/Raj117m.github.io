(function () {
  var h = ui.h, db = storageAdapter;
  var state = { step: 'phone', phone: '', error: '', pulse: null, shown: {}, sheen: true, history: 8 };
  var SAMPLES = [
    { slug: 'first', title: 'Overnight lip mask', rule: 'Log your first routine', met: function (c) { return c.checkins > 0; } },
    { slug: 'week', title: 'Scalp serum trial', rule: 'Keep one week of 5 days in 7', met: function (c) { return c.streak.weeks > 0; } },
    { slug: 'gold', title: 'Complimentary Ritual', rule: 'Reach Gold', met: function (c) { return c.tier.index >= 1; } },
    { slug: 'black', title: 'Signature hair ritual', rule: 'Reach Black', met: function (c) { return c.tier.index >= 2; } }
  ];
  var ROUTINES = {
    am: { title: 'Morning', steps: ['Skin: gentle cleanse, serum, sunscreen', 'Hair: detangle, light leave-in on the ends'] },
    pm: { title: 'Evening', steps: ['Skin: double cleanse, night moisturiser', 'Hair: scalp oil massage, loose braid'] }
  };

  function session() { var s = db.get('session', 'member'); return s && db.get('members', s.memberId); }
  function setSession(id) { db.upsert('session', { id: 'member', memberId: id }); }
  function byPhone(text) {
    var phone = logic.phoneDigits(text);
    return db.query('members', function (m) { return m.phone === phone; })[0];
  }

  function login(render) {
    function sendCode(e) {
      e.preventDefault();
      var found = byPhone(state.phone);
      state.error = found ? '' : 'No member has this number. Choose one of the demo members below.';
      if (found) state.step = 'code';
      render();
    }
    function verify(e) {
      e.preventDefault();
      if (e.target.elements.code.value.trim() !== '123456') { state.error = 'That code does not match. In this demo the code is 123456.'; render(); return; }
      setSession(byPhone(state.phone).id);
      Object.assign(state, { step: 'phone', phone: '', error: '', history: 8 });
      render();
    }
    var demos = [['1', 'Meera, Silver'], ['2', 'A Black member'], ['3', 'Brand new member']].map(function (d) {
      return h('button', { type: 'button', class: 'bx bx-fill', onclick: function () {
        Object.assign(state, { phone: seed.phone(+d[0]), step: 'code', error: '' }); render();
      } }, h('span', {}, d[1]));
    });
    return h('section', { class: 'login panel' },
      h('p', { class: 'notice' }, 'Demo uses fictional data in your browser; the live version enforces real OTP and server-side checks.'),
      h('h1', {}, 'Enter the Circle'),
      state.step === 'phone'
        ? h('form', { onsubmit: sendCode, novalidate: true },
          h('label', { for: 'phone' }, 'Mobile number'),
          h('input', { id: 'phone', name: 'phone', inputmode: 'numeric', autocomplete: 'off', placeholder: '00000 00001', value: state.phone,
            oninput: function (e) { state.phone = e.target.value; } }),
          h('button', { class: 'bx bx-slide', type: 'submit' }, 'Send code'))
        : h('form', { onsubmit: verify, novalidate: true },
          h('label', { for: 'code' }, 'One-time code (simulated, type 123456)'),
          h('input', { id: 'code', name: 'code', inputmode: 'numeric', autocomplete: 'off', maxlength: '6' }),
          h('button', { class: 'bx bx-slide', type: 'submit' }, 'Verify and enter'),
          h('button', { class: 'bx bx-fill', type: 'button', onclick: function () { state.step = 'phone'; state.error = ''; render(); } }, h('span', {}, 'Change number'))),
      state.error && h('p', { class: 'error', role: 'alert' }, state.error),
      h('h2', {}, 'Demo members'), h('div', { class: 'row' }, demos));
  }

  function home(m, render) {
    var now = new Date();
    var ledger = db.query('ledger', function (e) { return e.memberId === m.id; });
    var t = logic.totals(m, ledger);
    var tier = logic.tierFor(t.spendPaise, t.visits);
    var checkins = db.query('checkins', function (c) { return c.memberId === m.id; });
    var streak = logic.streak(checkins.map(function (c) { return c.day; }), now);
    var context = { checkins: checkins.length, streak: streak, tier: tier };
    var from = state.shown[m.id];
    state.shown[m.id] = t.coins;
    var sheen = state.sheen; state.sheen = false;

    var card = h('section', { class: 'card' + (sheen ? ' sheen' : ''), 'aria-label': 'Membership card' },
      h('div', { class: 'card-top' }, h('span', { class: 'wordmark' }, 'Monisha Sarage'), ui.badge(tier.name)),
      h('p', { class: 'card-name' }, m.name),
      h('div', { class: 'card-foot' },
        h('p', { class: 'coins' }, ui.odometer(t.coins, from), h('span', {}, 'coins')),
        h('p', { class: 'code' }, m.code)));

    var need = tier.next
      ? [tier.paiseLeft > 0 ? ui.rupees(tier.paiseLeft) + ' in purchases' : null, tier.visitsLeft > 0 ? ui.num(tier.visitsLeft) + (tier.visitsLeft === 1 ? ' visit' : ' visits') : null].filter(Boolean).join(' or ') + ' to reach ' + tier.next + '.'
      : 'You are in our highest tier. Thank you for being with us.';
    var pct = Math.round(((tier.index + (tier.next ? tier.progress : 0)) / 2) * 100);
    var progress = h('section', { class: 'progress' },
      h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Tier progress', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) },
        h('span', { style: 'width:' + pct + '%' })),
      h('div', { class: 'marks' }, logic.TIERS.map(function (x) { return ui.badge(x.name); })),
      h('p', {}, need),
      h('p', { class: 'muted' }, 'Lifetime: ' + ui.rupees(t.spendPaise) + ' across ' + ui.num(t.visits) + (t.visits === 1 ? ' visit' : ' visits') + '.'));

    var today = logic.dayKey(now);
    function checkIn(slot) {
      var at = new Date().toISOString();
      var coins = logic.checkinAward(ledger, new Date());
      db.upsert('checkins', { memberId: m.id, day: today, slot: slot, at: at });
      db.upsert('ledger', { memberId: m.id, kind: 'checkin', coins: coins, amountPaise: 0, receiptId: '', note: ROUTINES[slot].title + ' routine', at: at });
      state.pulse = slot;
      ui.toast(coins ? 'Logged. ' + coins + ' coins added.' : 'Logged. This month’s coin cap is reached; your streak still counts.');
      render();
    }
    var routines = ['am', 'pm'].map(function (slot) {
      var done = checkins.some(function (c) { return c.day === today && c.slot === slot; });
      return h('div', { class: 'routine' },
        h('h3', {}, ROUTINES[slot].title + ' routine'),
        h('ul', {}, ROUTINES[slot].steps.map(function (s) { return h('li', {}, s); })),
        h('button', { type: 'button', class: 'bx ' + (done ? 'bx-ok' : 'bx-slide') + (state.pulse === slot ? ' ring' : ''), disabled: done, onclick: function () { checkIn(slot); } },
          done ? ROUTINES[slot].title + ' logged' : 'Log ' + ROUTINES[slot].title.toLowerCase() + ' routine'));
    });
    state.pulse = null;
    var used = logic.monthCheckinCoins(ledger, now);
    var ritual = h('section', { class: 'panel ritual' },
      h('h2', {}, 'Today’s ritual'),
      h('ol', { class: 'week' }, streak.days.map(function (d) {
        return h('li', { class: (d.done ? 'done' : '') + (d.day === today ? ' today' : '') },
          h('span', { 'aria-hidden': 'true' }, 'MTWTFSS'[(d.date.getDay() + 6) % 7]),
          h('span', { class: 'sr' }, d.date.toLocaleDateString('en-IN', { weekday: 'long' }) + (d.done ? ': logged' : ': not logged')));
      })),
      h('p', {}, streak.thisWeek + ' of 7 days this week. Five keeps the streak; two rest days are yours.'),
      h('p', { class: 'muted' }, 'Streak: ' + streak.weeks + (streak.weeks === 1 ? ' week.' : ' weeks.') + ' Routine coins this month: ' + used + ' of ' + logic.RULES.monthlyCap + '.'),
      routines);

    var claims = ledger.filter(function (e) { return e.kind === 'sample'; }).map(function (e) { return e.sample; });
    var vault = h('section', { class: 'panel vault' },
      h('h2', {}, 'Sample Vault'),
      h('ul', { class: 'list' }, SAMPLES.map(function (s) {
        var claimed = claims.indexOf(s.slug) >= 0, open = s.met(context);
        return h('li', {},
          h('div', {}, h('h3', {}, s.title), h('p', { class: 'muted' }, claimed ? 'Claimed. Show this at the salon.' : open ? 'Complimentary Ritual Unlocked' : s.rule)),
          claimed ? h('span', { class: 'tag' }, 'Claimed') : open ? h('button', { type: 'button', class: 'bx bx-slide', onclick: function () {
            db.upsert('ledger', { memberId: m.id, kind: 'sample', sample: s.slug, coins: 0, amountPaise: 0, receiptId: '', note: s.title + ' claimed', at: new Date().toISOString() });
            render();
          } }, 'Claim') : h('span', { class: 'tag' }, 'Locked'));
      })));

    var early = [0, 12, 24][tier.index];
    var drops = h('section', { class: 'panel drops' },
      h('h2', {}, 'Early-Access Drops'),
      db.list('drops').map(function (d) {
        var community = new Date(d.communityAt).getTime();
        var mine = community - early * 3600000;
        return h('article', { class: 'drop' },
          h('h3', {}, d.title), h('p', { class: 'muted' }, d.detail),
          h('p', { class: 'mine' }, (Date.now() >= mine ? 'Open to you since ' : 'Opens for you on ') + ui.date(mine, true) + '.'),
          h('dl', {}, [['Black', 24], ['Gold', 12], ['Community', 0]].map(function (r) {
            return h('div', {}, h('dt', {}, r[1] ? ui.badge(r[0]) : r[0]), h('dd', {}, ui.date(community - r[1] * 3600000, true)));
          })));
      }));

    var share = 'I am part of the Members’ Circle. Join me, and mention my code ' + m.code + ' at your first visit. (Demo message)';
    var refer = h('section', { class: 'panel refer' },
      h('h2', {}, 'Invite a friend'),
      h('p', {}, 'You earn 100 coins only after your friend completes a first verified purchase or visit.'),
      h('a', { class: 'bx bx-slide', href: 'https://wa.me/?text=' + encodeURIComponent(share), target: '_blank', rel: 'noopener' }, 'Share on WhatsApp'));

    var rows = ledger.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var history = h('section', { class: 'panel coin-history' },
      h('h2', {}, 'Coin history'),
      rows.length ? h('ul', { class: 'list history' }, rows.slice(0, state.history).map(function (e) {
        return h('li', {}, h('div', {}, h('p', {}, e.note || e.kind), h('p', { class: 'muted' }, ui.date(e.at) + (e.receiptId ? ' · receipt ' + e.receiptId : ''))),
          h('strong', {}, (e.coins > 0 ? '+' : '') + ui.num(e.coins)));
      })) : h('p', { class: 'muted' }, 'No coins yet. Your first salon visit or routine will appear here.'),
      rows.length > state.history && h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { state.history += 20; render(); } }, h('span', {}, 'Show older entries')),
      h('p', { class: 'muted' }, 'Entries are only ever added, never edited.'));

    return h('div', { class: 'member' },
      h('div', { class: 'welcome' }, h('h1', {}, 'Welcome back, ' + m.name.split(' ')[0]),
        h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { setSession(null); render(); } }, h('span', {}, 'Sign out'))),
      h('div', { class: 'cols' },
        h('div', {}, card, progress, refer),
        h('div', {}, ritual, history),
        h('div', {}, drops, vault)));
  }

  ui.views.member = function (render) { var m = session(); return m ? home(m, render) : login(render); };
})();
