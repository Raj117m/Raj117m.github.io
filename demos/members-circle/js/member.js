(function () {
  var h = ui.h, db = storageAdapter;
  var state = { step: 'phone', phone: '', error: '', tab: 'today', fresh: false, stamp: '', flipped: false, shown: {}, sheen: true, history: 5 };
  var SAMPLES = [
    { slug: 'first', title: 'Overnight lip mask', rule: 'Log your first ritual', met: function (c) { return c.checkins > 0; } },
    { slug: 'week', title: 'Scalp serum trial', rule: 'Bring one week to full bloom', met: function (c) { return c.streak.weeks > 0; } },
    { slug: 'gold', title: 'Complimentary ritual', rule: 'Yours at Gold', met: function (c) { return c.tier.index >= 1; } },
    { slug: 'black', title: 'Signature hair ritual', rule: 'Yours at Black', met: function (c) { return c.tier.index >= 2; } }
  ];
  var ROUTINES = {
    am: { title: 'Morning', steps: ['Skin: gentle cleanse, serum, sunscreen', 'Hair: detangle, light leave-in on the ends'] },
    pm: { title: 'Evening', steps: ['Skin: double cleanse, night moisturiser', 'Hair: scalp oil massage, loose braid'] }
  };
  var FEELING = { Silver: 'Your ritual has begun.', Gold: 'You are glowing.', Black: 'You are our inner circle.' };
  var PERKS = {
    Silver: ['Coins on every visit', 'Little gifts as you go'],
    Gold: ['First look at drops, 12 hours early', 'A complimentary ritual'],
    Black: ['First look at drops, 24 hours early', 'A signature hair ritual']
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
      Object.assign(state, { step: 'phone', phone: '', error: '', tab: 'today', history: 5, sheen: true, flipped: false });
      render();
    }
    var demos = [['1', 'Meera, Silver'], ['2', 'A Black member'], ['3', 'Brand new member']].map(function (d) {
      return h('button', { type: 'button', class: 'bx bx-fill', onclick: function () {
        Object.assign(state, { phone: seed.phone(+d[0]), step: 'code', error: '' }); render();
      } }, h('span', {}, d[1]));
    });
    return h('section', { class: 'login' },
      h('div', { class: 'arch' }, ui.flower(5)),
      h('h1', {}, 'Enter the Circle'),
      h('p', { class: 'voice' }, 'Your ritual, remembered. Your glow, rewarded.'),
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
      h('h2', {}, 'Or step in as'), h('div', { class: 'row' }, demos),
      h('p', { class: 'notice' }, 'Demo uses fictional data in your browser; the live version enforces real OTP and server-side checks.'));
  }

  function home(m, render) {
    var now = new Date();
    var ledger = db.query('ledger', function (e) { return e.memberId === m.id; });
    var t = logic.totals(m, ledger);
    var tier = logic.tierFor(t.spendPaise, t.visits);
    var checkins = db.query('checkins', function (c) { return c.memberId === m.id; });
    var streak = logic.streak(checkins.map(function (c) { return c.day; }), now);
    var context = { checkins: checkins.length, streak: streak, tier: tier };
    var first = m.name.split(' ')[0];

    var from = state.shown[m.id];
    state.shown[m.id] = t.coins;
    function coins() { return h('span', { class: 'coins' }, ui.odometer(t.coins, from), h('span', {}, 'coins')); }
    function pick(tab) { state.tab = tab; render(); window.scrollTo(0, 0); }

    function today() {
      var day = logic.dayKey(now);
      function checkIn(slot) {
        var at = new Date().toISOString();
        var award = logic.checkinAward(ledger, new Date());
        var opened = !checkins.some(function (c) { return c.day === day; }) && streak.thisWeek < logic.RULES.weekGoal;
        db.upsert('checkins', { memberId: m.id, day: day, slot: slot, at: at });
        db.upsert('ledger', { memberId: m.id, kind: 'checkin', coins: award, amountPaise: 0, receiptId: '', note: ROUTINES[slot].title + ' routine', at: at });
        state.fresh = opened;
        state.stamp = award ? '+' + award + ' coins' : 'Kept';
        ui.toast(award ? 'Logged. ' + award + ' coins added.' : 'Logged. This month’s coin cap is reached; your bloom still grows.');
        render();
      }
      var open = Math.min(logic.RULES.weekGoal, streak.thisWeek), left = logic.RULES.weekGoal - open;
      var line = left === 0 ? 'Full bloom. The other two days are yours to rest.'
        : open === 0 ? 'Log today’s ritual and watch the first petal open.'
          : left + (left === 1 ? ' more day' : ' more days') + ' and your bloom is full.';
      var fresh = state.fresh, stamp = state.stamp;
      state.fresh = false; state.stamp = '';
      var used = logic.monthCheckinCoins(ledger, now);
      return h('div', { class: 'two' },
        h('section', { class: 'today-card', 'aria-label': 'Your bloom this week' },
          h('h1', {}, ui.greeting(now) + ', ' + first),
          h('p', { class: 'voice' }, 'These ten minutes are only yours.'),
          h('div', { class: 'bloom-wrap' }, ui.flower(open, fresh), stamp && h('span', { class: 'stamp', 'aria-hidden': 'true' }, stamp)),
          h('ol', { class: 'week' }, streak.days.map(function (d) {
            return h('li', { class: (d.done ? 'done' : '') + (d.day === day ? ' today' : '') },
              h('span', { 'aria-hidden': 'true' }, 'MTWTFSS'[(d.date.getDay() + 6) % 7]),
              h('span', { class: 'sr' }, d.date.toLocaleDateString('en-IN', { weekday: 'long' }) + (d.done ? ': logged' : ': not logged')));
          })),
          h('p', { class: 'bloom-line' }, line),
          h('p', { class: 'muted' }, streak.weeks ? streak.weeks + (streak.weeks === 1 ? ' week' : ' weeks') + ' in bloom, one after another.' : 'Five days in seven. Rest days are part of it.')),
        h('div', {},
          h('div', { class: 'routines' }, ['am', 'pm'].map(function (slot) {
            var done = checkins.some(function (c) { return c.day === day && c.slot === slot; });
            return h('div', { class: 'routine' },
              h('h3', {}, ROUTINES[slot].title),
              h('ul', {}, ROUTINES[slot].steps.map(function (s) { return h('li', {}, s); })),
              h('button', { type: 'button', class: 'bx ' + (done ? 'bx-ok' : 'bx-slide'), disabled: done, onclick: function () { checkIn(slot); } },
                done ? ROUTINES[slot].title + ' logged' : 'Log ' + ROUTINES[slot].title.toLowerCase() + ' routine'));
          })),
          h('button', { type: 'button', class: 'strip', onclick: function () { pick('card'); } },
            h('span', {}, ui.badge(tier.name), ' ', FEELING[tier.name]), coins()),
          h('p', { class: 'muted' }, 'Routine coins this month: ' + used + ' of ' + logic.RULES.monthlyCap + '.')));
    }

    function gifts() {
      var claims = ledger.filter(function (e) { return e.kind === 'sample'; }).map(function (e) { return e.sample; });
      var vault = h('section', { class: 'panel vault' },
        h('h2', {}, 'Little gifts'),
        SAMPLES.map(function (s) {
          var claimed = claims.indexOf(s.slug) >= 0, open = s.met(context);
          return h('article', { class: 'gift' + (claimed ? ' claimed' : open ? ' open' : '') },
            h('span', { class: 'seal', 'aria-hidden': 'true' }),
            h('div', {}, h('h3', {}, s.title), h('p', { class: 'muted' }, claimed ? 'Claimed. Show this at the salon.' : open ? 'Unlocked for you.' : s.rule)),
            claimed ? h('span', { class: 'tag' }, 'Claimed') : open ? h('button', { type: 'button', class: 'bx bx-slide', onclick: function () {
              db.upsert('ledger', { memberId: m.id, kind: 'sample', sample: s.slug, coins: 0, amountPaise: 0, receiptId: '', note: s.title + ' claimed', at: new Date().toISOString() });
              ui.toast('Saved for you: ' + s.title + '.');
              render();
            } }, 'Claim') : null);
        }));

      var early = [0, 12, 24][tier.index];
      var drops = h('section', { class: 'panel drops' },
        h('h2', {}, 'Before anyone else'),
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
        h('h2', {}, 'Bring a friend into the glow'),
        h('p', {}, 'You earn 100 coins only after your friend completes a first verified purchase or visit.'),
        h('a', { class: 'bx bx-slide', href: 'https://wa.me/?text=' + encodeURIComponent(share), target: '_blank', rel: 'noopener' }, 'Share on WhatsApp'));

      return h('div', { class: 'two' }, h('div', {}, vault, refer), h('div', {}, drops));
    }

    function card() {
      var sheen = state.sheen; state.sheen = false;
      var flip = h('button', { type: 'button', class: 'flip', 'aria-pressed': String(state.flipped), onclick: function () {
        state.flipped = !state.flipped; flip.setAttribute('aria-pressed', String(state.flipped));
      } },
        h('span', { class: 'flip-in' },
          h('span', { class: 'face front' + (sheen ? ' sheen' : '') },
            h('span', { class: 'card-top' }, h('span', { class: 'wordmark' }, 'Monisha Sarage'), ui.badge(tier.name)),
            h('span', { class: 'card-name' }, m.name),
            h('span', { class: 'card-foot' }, coins(), h('span', { class: 'code' }, m.code))),
          h('span', { class: 'face back' },
            h('span', { class: 'card-name' }, FEELING[tier.name]),
            PERKS[tier.name].map(function (p) { return h('span', {}, p); }),
            h('span', { class: 'muted' }, 'Tap to turn back'))));

      var need = tier.next
        ? [tier.paiseLeft > 0 ? ui.rupees(tier.paiseLeft) + ' in purchases' : null, tier.visitsLeft > 0 ? ui.num(tier.visitsLeft) + (tier.visitsLeft === 1 ? ' visit' : ' visits') : null].filter(Boolean).join(' or ') + ' to reach ' + tier.next + '.'
        : 'You are in our highest tier. Thank you for being with us.';
      var pct = Math.round(((tier.index + (tier.next ? tier.progress : 0)) / 2) * 100);
      var progress = h('section', { class: 'panel progress' },
        h('h2', {}, 'Your path'),
        h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Tier progress', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) },
          h('span', { style: 'width:' + pct + '%' })),
        h('div', { class: 'marks' }, logic.TIERS.map(function (x) { return ui.badge(x.name); })),
        h('p', {}, need),
        h('p', { class: 'muted' }, 'Lifetime: ' + ui.rupees(t.spendPaise) + ' across ' + ui.num(t.visits) + (t.visits === 1 ? ' visit' : ' visits') + '.'));

      var rows = ledger.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var history = h('section', { class: 'panel coin-history' },
        h('h2', {}, 'Coin history'),
        rows.length ? h('ul', { class: 'list history' }, rows.slice(0, state.history).map(function (e) {
          return h('li', {}, h('div', {}, h('p', {}, e.note || e.kind), h('p', { class: 'muted' }, ui.date(e.at) + (e.receiptId ? ' · receipt ' + e.receiptId : ''))),
            h('strong', {}, e.kind === 'sample' ? 'Gift' : (e.coins > 0 ? '+' : '') + ui.num(e.coins)));
        })) : h('p', { class: 'muted' }, 'No coins yet. Your first salon visit or routine will appear here.'),
        rows.length > state.history && h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { state.history += 20; render(); } }, h('span', {}, 'Show older entries')),
        h('p', { class: 'muted' }, 'Entries are only ever added, never edited.'));

      return h('div', { class: 'two' },
        h('div', {}, flip, progress),
        h('div', {}, history,
          h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { setSession(null); state.tab = 'today'; render(); } }, h('span', {}, 'Sign out'))));
    }

    var screens = { today: today, gifts: gifts, card: card };
    return h('div', { class: 'member' },
      ui.tabs([['today', 'Today'], ['gifts', 'Gifts'], ['card', 'My card']], state.tab, pick),
      screens[state.tab]());
  }

  ui.views.member = function (render) { var m = session(); return m ? home(m, render) : login(render); };
})();
