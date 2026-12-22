(function () {
  var h = ui.h, db = storageAdapter;
  var state = { step: 'phone', phone: '', error: '', tab: 'today', fresh: false, stamp: '', flipped: false, shown: {}, sheen: true, history: 5,
    join: false, name: '', ref: '', bill: 2000, pick: 0, open: '' };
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
    Silver: ['Points on every visit', 'Little gifts as you go'],
    Gold: ['First look at drops, 12 hours early', 'A complimentary ritual'],
    Black: ['First look at drops, 24 hours early', 'A signature hair ritual']
  };
  var GROUPS = [['Shop', 'Shop'], ['You', 'About you'], ['Play', 'Play'], ['Community', 'Community'], ['Create', 'Create']];
  var STATE_TEXT = { done: 'Done', pending: 'Under review', limit: 'Limit reached this month' };

  function session() { var s = db.get('session', 'member'); return s && db.get('members', s.memberId); }
  function setSession(id) { db.upsert('session', { id: 'member', memberId: id }); }
  function byPhone(text) {
    var phone = logic.phoneDigits(text);
    return db.query('members', function (m) { return m.phone === phone; })[0];
  }
  function first(name) { return name.split(' ')[0]; }
  function waLink(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }
  /* Sign in, or join. Joining gives the launch welcome once per mobile number. */
  function login(render) {
    function sendCode(e) {
      e.preventDefault();
      var found = byPhone(state.phone);
      if (state.join) {
        var name = state.name.trim(), friend = state.ref.trim().toUpperCase();
        if (name.length < 2 || name.length > 60) state.error = 'Enter your name, 2 to 60 characters.';
        else if (logic.phoneDigits(state.phone).length !== 10) state.error = 'Enter a 10 digit mobile number.';
        else if (found) state.error = 'This number is already a member. Choose Sign in instead.';
        else if (friend && !db.query('members', function (m) { return m.code === friend; }).length) state.error = 'We could not find that friend’s code. Leave it empty or check it.';
        else { state.error = ''; state.step = 'code'; }
      } else {
        state.error = found ? '' : 'No member has this number. Choose one of the demo members below.';
        if (found) state.step = 'code';
      }
      render();
    }
    function verify(e) {
      e.preventDefault();
      if (e.target.elements.code.value.trim() !== '123456') { state.error = 'That code does not match. In this demo the code is 123456.'; render(); return; }
      var m = byPhone(state.phone);
      if (!m && state.join) {
        var made = people.register(state.name, state.phone, state.ref);
        if (made.error) { state.error = made.error; state.step = 'phone'; render(); return; }
        m = made.member;
        ui.toast('Welcome. ' + logic.RULES.welcome + ' points are in your wallet.');
      }
      setSession(m.id);
      Object.assign(state, { step: 'phone', phone: '', error: '', tab: 'today', history: 5, sheen: true, flipped: false, join: false, name: '', ref: '', open: '' });
      render();
    }
    var demos = [['1', 'Meera, Silver'], ['2', 'A Black member'], ['3', 'Brand new member']].map(function (d) {
      return h('button', { type: 'button', class: 'bx bx-fill', onclick: function () {
        Object.assign(state, { phone: seed.phone(+d[0]), step: 'code', error: '', join: false }); render();
      } }, h('span', {}, d[1]));
    });
    var joining = state.join;
    return h('section', { class: 'login' },
      h('div', { class: 'arch' }, ui.flower(5)),
      h('h1', {}, joining ? 'Join MS Rewards' : 'MS Rewards'),
      h('p', { class: 'voice' }, joining ? 'Five hundred points, as a welcome.' : 'Every ritual, every share, every friend. It all counts.'),
      state.step === 'phone'
        ? h('form', { onsubmit: sendCode, novalidate: true },
          joining && [h('label', { for: 'jname' }, 'Your name'),
            h('input', { id: 'jname', name: 'jname', autocomplete: 'off', placeholder: 'Asha Rao', value: state.name, oninput: function (e) { state.name = e.target.value; } })],
          h('label', { for: 'phone' }, 'Mobile number'),
          h('input', { id: 'phone', name: 'phone', inputmode: 'numeric', autocomplete: 'off', placeholder: '00000 00001', value: state.phone,
            oninput: function (e) { state.phone = e.target.value; } }),
          joining && [h('label', { for: 'jref' }, 'A friend’s code (optional)'),
            h('input', { id: 'jref', name: 'jref', autocomplete: 'off', placeholder: 'MC-1001', value: state.ref, oninput: function (e) { state.ref = e.target.value; } })],
          h('button', { class: 'bx bx-slide', type: 'submit' }, 'Send code'))
        : h('form', { onsubmit: verify, novalidate: true },
          h('label', { for: 'code' }, 'One-time code (simulated, type 123456)'),
          h('input', { id: 'code', name: 'code', inputmode: 'numeric', autocomplete: 'off', maxlength: '6' }),
          h('button', { class: 'bx bx-slide', type: 'submit' }, joining ? 'Verify and join' : 'Verify and enter'),
          h('button', { class: 'bx bx-fill', type: 'button', onclick: function () { state.step = 'phone'; state.error = ''; render(); } }, h('span', {}, 'Change number'))),
      state.error && h('p', { class: 'error', role: 'alert' }, state.error),
      state.step === 'phone' && h('button', { type: 'button', class: 'bx bx-fill join-toggle', onclick: function () { state.join = !joining; state.error = ''; render(); } },
        h('span', {}, joining ? 'I already have an account' : 'New here? Join, get 500 points')),
      !joining && [h('h2', {}, 'Or step in as'), h('div', { class: 'row' }, demos)],
      h('p', { class: 'notice' }, 'Demo uses fictional data in your browser; the live version enforces real OTP and server-side checks.'));
  }

  function home(m, render) {
    var now = new Date();
    people.releaseCodes(m.id);
    var ledger = db.query('ledger', function (e) { return e.memberId === m.id; });
    var claims = db.query('claims', function (c) { return c.memberId === m.id; });
    var t = logic.totals(m, ledger);
    var tier = logic.tierFor(t.spendPaise, t.visits);
    var checkins = db.query('checkins', function (c) { return c.memberId === m.id; });
    var streak = logic.streak(checkins.map(function (c) { return c.day; }), now);
    var context = { checkins: checkins.length, streak: streak, tier: tier };
    var name = first(m.name);
    var act = {};
    logic.EARN.forEach(function (a) { act[a.slug] = a; });
    var pending = claims.filter(function (c) { return c.status === 'pending'; }).reduce(function (n, c) { return n + act[c.act].pts; }, 0);

    var snoozes = {};
    db.query('snoozes', function (s) { return s.id.indexOf(m.id + '|') === 0; }).forEach(function (s) { snoozes[s.id.split('|')[1]] = new Date(s.until).getTime(); });
    var bottles = logic.refills(ledger.filter(function (e) { return e.kind === 'purchase'; }), now).filter(function (r) { return r.memberId === m.id; }).map(function (r) {
      r.snoozed = snoozes[r.product] > now.getTime();
      return r;
    }).sort(function (a, b) { return a.daysLeft - b.daysLeft; });
    function product(slug) { return logic.PRODUCTS.filter(function (p) { return p.slug === slug; })[0]; }
    var needs = bottles.filter(function (r) { return !r.snoozed && (r.state === 'due' || r.state === 'late'); });

    var from = state.shown[m.id];
    state.shown[m.id] = t.coins;
    function points() { return h('span', { class: 'coins' }, ui.odometer(t.coins, from), h('span', {}, 'points')); }
    function pick(tab) { state.tab = tab; render(); window.scrollTo(0, 0); }
    function add(entry) { db.upsert('ledger', Object.assign({ memberId: m.id, amountPaise: 0, receiptId: '', at: new Date().toISOString() }, entry)); }

    function today() {
      var day = logic.dayKey(now);
      function checkIn(slot) {
        var at = new Date().toISOString();
        var award = logic.checkinAward(ledger, new Date());
        var opened = !checkins.some(function (c) { return c.day === day; }) && streak.thisWeek < logic.RULES.weekGoal;
        db.upsert('checkins', { memberId: m.id, day: day, slot: slot, at: at });
        add({ kind: 'checkin', coins: award, note: ROUTINES[slot].title + ' routine', at: at });
        state.fresh = opened;
        state.stamp = award ? '+' + award + ' points' : 'Kept';
        ui.toast(award ? 'Logged. ' + award + ' points added.' : 'Logged. This month’s routine points are used up; your bloom still grows.');
        render();
      }
      var open = Math.min(logic.RULES.weekGoal, streak.thisWeek), left = logic.RULES.weekGoal - open;
      var line = left === 0 ? 'Full bloom. The other two days are yours to rest.'
        : open === 0 ? 'Log today’s ritual and watch the first petal open.'
          : left + (left === 1 ? ' more day' : ' more days') + ' and your bloom is full.';
      var fresh = state.fresh, stamp = state.stamp;
      state.fresh = false; state.stamp = '';
      var used = logic.monthCheckinCoins(ledger, now);
      var nudge = needs[0];
      return h('div', { class: 'two' },
        h('section', { class: 'today-card', 'aria-label': 'Your bloom this week' },
          h('h1', {}, ui.greeting(now) + ', ' + name),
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
          nudge && h('button', { type: 'button', class: 'nudge', onclick: function () { pick('refill'); } },
            h('span', { class: 'voice' }, nudge.daysLeft < 0 ? 'Your ' + product(nudge.product).name.toLowerCase() + ' has probably run out.' : 'Your ' + product(nudge.product).name.toLowerCase() + ' is running low.'),
            h('span', {}, 'See your refill')),
          h('div', { class: 'routines' }, ['am', 'pm'].map(function (slot) {
            var done = checkins.some(function (c) { return c.day === day && c.slot === slot; });
            return h('div', { class: 'routine' },
              h('h3', {}, ROUTINES[slot].title),
              h('ul', {}, ROUTINES[slot].steps.map(function (s) { return h('li', {}, s); })),
              h('button', { type: 'button', class: 'bx ' + (done ? 'bx-ok' : 'bx-slide'), disabled: done, onclick: function () { checkIn(slot); } },
                done ? ROUTINES[slot].title + ' logged' : 'Log ' + ROUTINES[slot].title.toLowerCase() + ' routine'));
          })),
          h('button', { type: 'button', class: 'strip', onclick: function () { pick('card'); } },
            h('span', {}, ui.badge(tier.name), ' ', FEELING[tier.name]), points()),
          h('p', { class: 'muted' }, 'Routine points this month: ' + used + ' of ' + logic.RULES.monthlyCap + '.')));
    }

    /* Everything that gives points, in one place. Three kinds: automatic, one tap, or sent to the team to check. */
    function earn() {
      var ref = logic.referrals(ledger), link = 'I use MS Rewards. Join with my code ' + m.code + ' and we both earn points. (Demo message)';
      var waiting = ledger.filter(function (e) { return e.ref === 'reg' && !ledger.some(function (b) { return b.ref === 'buy' && b.of === e.of; }); });
      var target = ref.next ? ref.next.at : logic.MILESTONES[logic.MILESTONES.length - 1][0];
      var dots = [];
      for (var i = 0; i < Math.min(target, 10); i++) dots.push(h('i', { class: i < ref.purchased ? 'on' : i < ref.purchased + ref.waiting ? 'wait' : '' }));
      var refer = h('section', { class: 'panel refer' },
        h('h2', {}, 'Bring a friend into the glow'),
        h('p', {}, '50 points when she joins. 400 more when she shops above ₹999.'),
        h('div', { class: 'code-box' }, h('span', { class: 'sr' }, 'Your code'), m.code, h('a', { class: 'bx bx-slide', href: waLink(link), target: '_blank', rel: 'noopener' }, 'Share on WhatsApp')),
        h('div', { class: 'dots', role: 'img', 'aria-label': ref.purchased + ' of ' + target + ' friends have shopped' }, dots),
        h('p', {}, h('strong', {}, ref.purchased + ' of ' + target), ' friends have shopped.' + (ref.next ? ' ' + ref.next.left + (ref.next.left === 1 ? ' more brings' : ' more bring') + ' a bonus of ' + ui.num(ref.next.bonus) + ' points.' : ' You have reached every bonus.')),
        waiting.length > 0 && h('p', { class: 'muted' }, waiting.map(function (e) { return first(e.note); }).join(', ') + (waiting.length === 1 ? ' has' : ' have') + ' joined. Your 400 points arrive after the first purchase.'),
        h('ul', { class: 'miles' }, logic.MILESTONES.map(function (x) {
          return h('li', { class: ref.purchased >= x[0] ? 'earned' : '' }, h('b', {}, String(x[0])), h('span', {}, '+' + ui.num(x[1])));
        })));

      function collect(a) {
        add({ kind: 'earn', act: a.slug, coins: a.pts, note: a.title });
        ui.toast('Added ' + a.pts + ' points: ' + a.title + '.');
        render();
      }
      function submit(a) {
        return function (ev) {
          ev.preventDefault();
          var f = ev.target.elements, proof = '', error = '';
          if (a.proof === 'link') { proof = f.proof.value.trim(); if (proof.length < 8 || proof.indexOf('.') < 0) error = 'Paste the full link, for example instagram.com/p/…'; }
          else if (a.proof === 'text') { proof = f.proof.value.trim(); if (proof.length < 15) error = 'Tell us a little more, at least a sentence.'; }
          else if (a.proof === 'photo') {
            var file = f.proof.files[0];
            if (!file) error = 'Choose a photo first.';
            else if (file.type.indexOf('image/') !== 0) error = 'That file is not a photo.';
            else if (file.size > 5 * 1024 * 1024) error = 'Choose a photo under 5 MB.';
            else proof = file.name;
          } else proof = 'I have joined the community.';
          if (error) { ev.target.querySelector('.error').textContent = error; return; }
          db.upsert('claims', { memberId: m.id, act: a.slug, proof: proof, status: 'pending', at: new Date().toISOString() });
          state.open = '';
          ui.toast('Under review. Your ' + a.pts + ' points will be added after approval.');
          render();
        };
      }
      function proofField(a) {
        if (a.proof === 'photo') return [h('label', { for: 'proof-' + a.slug }, 'Your photo (demo: the file is not uploaded)'), h('input', { id: 'proof-' + a.slug, name: 'proof', type: 'file', accept: 'image/*' })];
        if (a.proof === 'text') return [h('label', { for: 'proof-' + a.slug }, 'Your words'), h('input', { id: 'proof-' + a.slug, name: 'proof', autocomplete: 'off', placeholder: 'It softened my ends after two washes.' })];
        if (a.proof === 'link') return [h('label', { for: 'proof-' + a.slug }, 'Link'), h('input', { id: 'proof-' + a.slug, name: 'proof', autocomplete: 'off', inputmode: 'url', placeholder: 'instagram.com/p/…' })];
        return h('p', { class: 'muted' }, 'The team will look for you in the community list.');
      }
      function petals() {
        var day = logic.dayKey(now), prize = logic.petalPrize(m.id, day);
        var played = ledger.filter(function (e) { return e.act === 'game' && logic.dayKey(new Date(e.at)) === day; })[0];
        if (played) return h('p', { class: 'voice' }, 'Today’s petal held ' + played.coins + ' points. Come back tomorrow.');
        return h('div', { class: 'pp-row' }, [0, 1, 2, 3, 4].map(function (i) {
          return h('button', { type: 'button', class: 'pp', 'aria-label': 'Open petal ' + (i + 1), onclick: function () {
            add({ kind: 'earn', act: 'game', coins: prize, note: 'Petal pick' });
            ui.toast('The petal held ' + prize + ' points.'); render();
          } }, '✿');
        }));
      }
      function card(a) {
        var s = logic.earnState(a, ledger, claims, now), full = s.state !== 'open';
        var body = null;
        if (a.slug === 'game') body = petals();
        else if (a.kind === 'instant' && !full) body = h('button', { type: 'button', class: 'bx bx-slide', onclick: function () { collect(a); } }, 'Collect ' + a.pts);
        else if (a.kind === 'review' && !full) {
          body = state.open === a.slug
            ? h('form', { onsubmit: submit(a), novalidate: true }, proofField(a),
              a.proof !== 'none' && a.proof !== 'text' && h('p', { class: 'muted' }, 'You keep the rights. You may let us share it on our page, only if you say so separately.'),
              h('button', { type: 'submit', class: 'bx bx-slide' }, 'Send for review'), h('p', { class: 'error', role: 'alert' }, ''))
            : h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { state.open = a.slug; render(); } }, h('span', {}, 'Add yours'));
        }
        var tag = a.slug === 'game' ? null : a.kind === 'auto' ? 'Automatic' : full ? STATE_TEXT[s.state] : null;
        return h('article', { class: 'act' + (s.state === 'done' ? ' done' : '') },
          h('div', {}, h('h3', {}, a.title), h('p', { class: 'muted' }, a.how)),
          h('span', { class: 'pts' }, typeof a.pts === 'number' ? '+' + a.pts : a.pts),
          tag && h('p', { class: 'tag-line' }, h('span', { class: 'tag' }, tag)),
          body && h('div', { class: 'act-body' }, body));
      }
      var list = GROUPS.map(function (g) {
        return h('section', { class: 'panel earn-group' }, h('h2', {}, g[1]),
          logic.EARN.filter(function (a) { return a.group === g[0]; }).map(card));
      });
      return h('div', {},
        h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Earn points'), h('p', { class: 'voice' }, 'Everything you do with us is a little reward.')),
          h('p', { class: 'muted' }, '1 point = ₹0.50 of shopping credit.')),
        h('div', { class: 'two' }, h('div', {}, refer, list.slice(0, 2)), h('div', {}, list.slice(2))));
    }

    /* The wallet and how a redemption looks: pick the points, see the rupees, get a one-use code. */
    function redeem() {
      var expiry = logic.nextExpiry(ledger, now);
      var wallet = h('div', { class: 'face wallet' },
        h('span', { class: 'card-top' }, h('span', { class: 'wordmark' }, 'MS Rewards'), ui.badge(tier.name)),
        h('span', { class: 'card-foot' }, points(), h('span', { class: 'worth' }, '= ' + ui.rupees(logic.creditPaise(t.coins)) + ' of credit')),
        h('span', { class: 'wallet-line' }, pending ? ui.num(pending) + ' points under review' : 'Nothing under review'),
        h('span', { class: 'wallet-line' }, expiry ? ui.num(expiry.points) + ' points expire on ' + ui.date(expiry.at) : 'No points expire soon'));

      var live = db.query('vouchers', function (v) { return v.memberId === m.id && v.status === 'reserved'; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })[0];
      var ticket = live && h('div', { class: 'ticket', 'aria-label': 'Your reward code' },
        h('p', { class: 'muted' }, 'Your reward code'),
        h('p', { class: 'code-big' }, live.id),
        h('p', {}, h('strong', {}, ui.rupees(live.creditPaise) + ' off'), ' · ' + ui.num(live.points) + ' points'),
        h('p', { class: 'muted' }, 'Show it at the salon or enter it at checkout. Held for you until ' + new Date(live.expiresAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + '; after that the points come back.'));

      var calc = h('div', { class: 'calc' });
      function draw() {
        var bill = Math.max(0, Math.floor(+state.bill || 0)) * 100, max = logic.maxRedeem(t.coins, bill);
        if (state.pick > max || !state.pick) state.pick = max ? logic.LADDER.filter(function (x) { return x <= max; }).pop() || max : 0;
        var credit = logic.creditPaise(state.pick), why = '';
        if (t.coins < logic.RULES.minRedeem) why = 'You need at least ' + logic.RULES.minRedeem + ' points to redeem. You have ' + t.coins + '.';
        else if (!max) why = '30% of this bill is under the ' + logic.RULES.minRedeem + '-point minimum. A larger bill unlocks it.';
        calc.replaceChildren(
          max ? h('p', {}, 'On this bill you can use up to ', h('strong', {}, ui.num(max) + ' points'), ' (' + ui.rupees(logic.creditPaise(max)) + ', 30% of the bill).') : h('p', { class: 'muted' }, why),
          max > 0 && h('div', { class: 'chips', role: 'group', 'aria-label': 'Points to use' },
            logic.LADDER.filter(function (x) { return x <= max; }).concat(logic.LADDER.indexOf(max) < 0 ? [max] : []).map(function (x) {
              return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(state.pick === x), onclick: function () { state.pick = x; draw(); } },
                ui.num(x) + (x === max && logic.LADDER.indexOf(max) < 0 ? ' (max)' : ''));
            })),
          max > 0 && h('div', { class: 'sum' },
            h('p', {}, ui.num(state.pick) + ' points'), h('p', { class: 'arrow', 'aria-hidden': 'true' }, '→'),
            h('p', {}, h('strong', {}, ui.rupees(credit) + ' off'))),
          max > 0 && h('p', { class: 'muted' }, 'You pay ' + ui.rupees(bill - credit) + ' instead of ' + ui.rupees(bill) + '.'),
          max > 0 && h('button', { type: 'button', class: 'bx bx-slide', onclick: function () {
            var code;
            do { code = 'MSR-' + ulid().slice(-5); } while (db.get('vouchers', code));
            var at = new Date();
            db.upsert('vouchers', { id: code, memberId: m.id, points: state.pick, creditPaise: credit, billPaise: bill, createdAt: at.toISOString(), expiresAt: new Date(at.getTime() + 30 * 60000).toISOString(), status: 'reserved' });
            add({ kind: 'redeem', coins: -state.pick, receiptId: code, voucher: code, note: 'Reward code ' + code + ' · ' + ui.rupees(credit) + ' off', at: at.toISOString() });
            state.pick = 0;
            ui.toast('Your code is ready: ' + code + '.');
            render();
          } }, 'Create my reward code'));
      }
      draw();
      var spend = h('section', { class: 'panel spend' },
        h('h2', {}, 'Use your points'),
        h('p', { class: 'muted' }, 'Tell us the size of your bill. We show what your points can take off it.'),
        h('label', { for: 'bill' }, 'Your bill (₹)'),
        h('input', { id: 'bill', type: 'number', inputmode: 'numeric', min: '0', max: '1000000', value: state.bill, oninput: function (e) { state.bill = e.target.value; state.pick = 0; draw(); } }),
        calc,
        h('p', { class: 'muted' }, 'Rules: at least 200 points, up to 30% of the bill, points last 180 days, no cash out.'));

      var steps = h('section', { class: 'panel ladder' },
        h('h2', {}, 'What points are worth'),
        h('ul', { class: 'rates' }, logic.LADDER.map(function (x) { return h('li', {}, h('span', {}, ui.num(x) + ' points'), h('strong', {}, ui.rupees(logic.creditPaise(x)))); })));

      var claimed = ledger.filter(function (e) { return e.kind === 'sample'; }).map(function (e) { return e.sample; });
      var vault = h('section', { class: 'panel vault' },
        h('h2', {}, 'Little gifts'),
        SAMPLES.map(function (s) {
          var done = claimed.indexOf(s.slug) >= 0, open = s.met(context);
          return h('article', { class: 'gift' + (done ? ' claimed' : open ? ' open' : '') },
            h('span', { class: 'seal', 'aria-hidden': 'true' }),
            h('div', {}, h('h3', {}, s.title), h('p', { class: 'muted' }, done ? 'Claimed. Show this at the salon.' : open ? 'Unlocked for you.' : s.rule)),
            done ? h('span', { class: 'tag' }, 'Claimed') : open ? h('button', { type: 'button', class: 'bx bx-slide', onclick: function () {
              add({ kind: 'sample', sample: s.slug, coins: 0, note: s.title + ' claimed' });
              ui.toast('Saved for you: ' + s.title + '.');
              render();
            } }, 'Claim') : null);
        }));
      var early = [0, 12, 24][tier.index];
      var drops = h('section', { class: 'panel drops' },
        h('h2', {}, 'Before anyone else'),
        db.list('drops').map(function (d) {
          var community = new Date(d.communityAt).getTime(), mine = community - early * 3600000;
          return h('article', { class: 'drop' },
            h('h3', {}, d.title), h('p', { class: 'muted' }, d.detail),
            h('p', { class: 'mine' }, (Date.now() >= mine ? 'Open to you since ' : 'Opens for you on ') + ui.date(mine, true) + '.'),
            h('dl', {}, [['Black', 24], ['Gold', 12], ['Community', 0]].map(function (r) {
              return h('div', {}, h('dt', {}, r[1] ? ui.badge(r[0]) : r[0]), h('dd', {}, ui.date(community - r[1] * 3600000, true)));
            })));
        }));
      return h('div', { class: 'two' }, h('div', {}, wallet, ticket, spend, steps), h('div', {}, vault, drops));
    }

    /* How long a bottle lasts HER, learned from her own refills. */
    function refill() {
      function snooze(r) {
        db.upsert('snoozes', { id: m.id + '|' + r.product, until: new Date(now.getTime() + 7 * 86400000).toISOString() });
        ui.toast('We will check in again in a week.'); render();
      }
      var cards = bottles.length ? bottles.map(function (r) {
        var p = product(r.product), left = Math.round((1 - r.used) * 100), when = ui.date(r.dueAt);
        var basis = r.basis === 'learned' ? 'Learned from your last ' + (r.gaps.length + 1) + ' refills.'
          : r.basis === 'one' ? 'Learned from one refill. Your next one makes it sharper.'
            : 'A typical bottle, for now. Your next refill teaches us your own pace.';
        var status = r.snoozed ? 'Snoozed. We will check again soon.' : r.daysLeft < 0 ? 'Probably finished ' + (-r.daysLeft) + (r.daysLeft === -1 ? ' day' : ' days') + ' ago.'
          : r.daysLeft === 0 ? 'Runs out about today.' : 'Runs out around ' + when + ', in ' + r.daysLeft + (r.daysLeft === 1 ? ' day.' : ' days.');
        var bonus = r.daysLeft <= 14 && r.daysLeft >= -10;
        return h('article', { class: 'panel bottle' },
          h('div', { class: 'bottle-head' }, h('div', {}, h('h3', {}, p.name), h('p', { class: 'muted' }, p.size)),
            h('span', { class: 'tag' }, r.snoozed ? 'Snoozed' : r.state === 'due' ? 'Due soon' : r.state === 'late' ? 'Overdue' : r.state === 'lapsed' ? 'Time to restart' : 'On track')),
          h('div', { class: 'gauge', role: 'img', 'aria-label': 'About ' + left + ' percent of the bottle left' },
            h('span', { class: left <= 15 ? 'low' : '', style: 'width:' + left + '%' })),
          h('p', {}, h('strong', {}, 'Lasts you about ' + r.gapDays + ' days.'), ' ' + basis),
          h('p', {}, status),
          bonus && h('p', { class: 'perk' }, 'Refill on time and earn +' + logic.RULES.refillBonus + ' bonus points.'),
          h('div', { class: 'row' },
            h('a', { class: 'bx bx-slide', href: waLink('Hello, I would like to refill my ' + p.name + ' (' + p.size + '). (Demo message)'), target: '_blank', rel: 'noopener' }, 'Refill on WhatsApp'),
            !r.snoozed && r.state !== 'ok' && h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { snooze(r); } }, h('span', {}, 'Still have some left'))));
      }) : [h('p', { class: 'empty' }, 'Your first take-home bottle will show up here, with how long it lasts you.')];
      return h('div', {},
        h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'Your refills'), h('p', { class: 'voice' }, 'The right bottle, right on time.')),
          h('p', { class: 'muted' }, 'Every woman uses a bottle at her own pace. We learn yours.')),
        h('div', { class: 'two' }, h('div', {}, cards.filter(function (x, i) { return i % 2 === 0; })), h('div', {}, cards.filter(function (x, i) { return i % 2 === 1; }))));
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
            h('span', { class: 'card-foot' }, points(), h('span', { class: 'code' }, m.code))),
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
        h('h2', {}, 'Points history'),
        pending > 0 && h('p', { class: 'muted' }, ui.num(pending) + ' points are under review and are not in your balance yet.'),
        rows.length ? h('ul', { class: 'list history' }, rows.slice(0, state.history).map(function (e) {
          return h('li', {}, h('div', {}, h('p', {}, e.note || e.kind), h('p', { class: 'muted' }, ui.date(e.at) + (e.receiptId ? ' · ' + e.receiptId : ''))),
            h('strong', {}, e.kind === 'sample' ? 'Gift' : (e.coins > 0 ? '+' : '') + ui.num(e.coins)));
        })) : h('p', { class: 'muted' }, 'No points yet. Your first salon visit or routine will appear here.'),
        rows.length > state.history && h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { state.history += 20; render(); } }, h('span', {}, 'Show older entries')),
        h('p', { class: 'muted' }, 'Entries are only ever added, never edited.'));

      return h('div', { class: 'two' },
        h('div', {}, flip, progress),
        h('div', {}, history,
          h('button', { type: 'button', class: 'bx bx-fill', onclick: function () { setSession(null); state.tab = 'today'; render(); } }, h('span', {}, 'Sign out'))));
    }

    var screens = { today: today, earn: earn, redeem: redeem, refill: refill, card: card };
    return h('div', { class: 'member' },
      ui.tabs([['today', 'Today'], ['earn', 'Earn'], ['redeem', 'Redeem'], ['refill', 'Refill'], ['card', 'Card']], state.tab, pick),
      screens[state.tab]());
  }

  ui.views.member = function (render) { var m = session(); return m ? home(m, render) : login(render); };
})();
