/* The member's wallet. She opens it from a WhatsApp message, so there is no password and no app.
   The wallet and the tab bar are built once. A tap only redraws the part under them. */
(function () {
  var h = ui.h, db = storageAdapter, R = logic.RULES;
  var state = { who: 1, tab: 'home', bill: 1000, pick: 0, filter: 'all', history: 5 };
  var TABS = [['home', 'Home'], ['earn', 'Earn'], ['league', 'League'], ['redeem', 'Redeem'], ['refill', 'Refill']];
  var GROUPS = [['Challenge', 'This week’s challenge'], ['Community', 'Community'], ['Create', 'Create'], ['Shop', 'Shop'], ['You', 'About you']];
  var STATE_TEXT = { pending: 'Being checked', clarify: 'One more thing', done: 'Done', limit: 'Done for now' };
  var product = {}, warmed = false, P = programme;
  logic.PRODUCTS.forEach(function (p) { product[p.slug] = p; });
  function first(name) { return name.split(' ')[0]; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function newest(a, b) { return a.at < b.at ? 1 : -1; }
  function toTop() { window.scrollTo({ top: 0, behavior: ui.reduced() ? 'auto' : 'smooth' }); }

  ui.views.member = function (tab) {
    var clock, m;
    if (TABS.some(function (x) { return x[0] === tab; })) state.tab = tab;
    function current() { var p = seed.phone(state.who); m = db.query('members', function (x) { return x.phone === p; })[0]; }
    current();

    /* Everything a tab needs, read once per change. */
    function read() {
      people.releaseCodes(m.id);
      var now = new Date(), ledger = db.query('ledger', function (e) { return e.memberId === m.id; });
      var claims = db.query('claims', function (c) { return c.memberId === m.id; }), t = logic.totals(m, ledger), snoozed = {};
      db.query('snoozes', function (s) { return s.id.indexOf(m.id + '|') === 0; }).forEach(function (s) { snoozed[s.id.split('|')[1]] = Date.parse(s.until); });
      var bottles = logic.refills(ledger.filter(function (e) { return e.kind === 'purchase'; }), now).map(function (r) {
        r.snoozed = snoozed[r.product] > now.getTime();
        return r;
      }).sort(function (a, b) { return a.daysLeft - b.daysLeft; });
      var orders = db.query('orders', function (o) { return o.memberId === m.id && o.status === 'pending'; });
      return { now: now, ledger: ledger, claims: claims, t: t, tier: logic.tierFor(t.earned), bottles: bottles,
        orders: orders, waiting: orders.reduce(function (n, o) { return n + logic.purchasePoints(o.net); }, 0), acts: P.acts(),
        pending: claims.reduce(function (n, c) { return n + (c.status === 'pending' ? c.pts || P.act(c.act).pts : 0); }, 0), expiry: logic.nextExpiry(ledger, now) };
    }
    function add(entry) { db.upsert('ledger', Object.assign({ memberId: m.id, amountPaise: 0, receiptId: '', at: new Date().toISOString() }, entry)); }

    /* ---- the wallet ---- */
    var points = h('span', { class: 'points' }), worth = h('p', { class: 'worth' }), note = h('p', { class: 'wallet-note' }), who = h('span', { class: 'wallet-who' });
    var wallet = h('section', { class: 'wallet', 'aria-label': 'Your wallet' },
      h('img', { class: 'wallet-pic', src: 'img/bloom.svg', alt: '', width: 860, height: 1000, fetchpriority: 'high' }),
      h('div', { class: 'wallet-in' },
        h('div', { class: 'wallet-top' }, h('span', { class: 'mark' }, ui.insignia('lotus'), 'MS Rewards'), who),
        h('p', { class: 'balance' }, points, h('span', { class: 'unit' }, ' points')),
        worth, note,
        h('button', { type: 'button', class: 'btn gold', onclick: function () { go('redeem'); } }, 'Use my points')));
    var body = h('div', { class: 'body' });
    var nav = h('nav', { class: 'bar', 'aria-label': 'Wallet' }, TABS.map(function (x) {
      return h('button', { type: 'button', id: 'tab-' + x[0], onclick: function () { go(x[0]); } }, ui.icon(x[0]), h('span', {}, x[1]));
    }));
    var root = h('div', { class: 'member' }, wallet, h('div', { class: 'side' }, nav, body));

    var SCREENS = { home: home, earn: earn, league: league, redeem: redeem, refill: refill };
    function balance(coins) {
      ui.count(points, coins);
      worth.textContent = ui.rupees(logic.creditPaise(coins)) + ' to spend with us';
    }
    function draw(entering) {
      clearInterval(clock);
      var d = read();
      balance(d.t.coins);
      who.textContent = first(m.name) + ' · ' + d.tier.name;
      note.textContent = [d.pending && ui.num(d.pending) + ' more points being checked.', d.waiting && ui.num(d.waiting) + ' on the way from an online order.', d.expiry && ui.num(d.expiry.points) + ' expire on ' + ui.date(d.expiry.at) + '.'].filter(Boolean).join(' ');
      root.dataset.tab = state.tab;
      nav.querySelectorAll('button').forEach(function (b) { if (b.id === 'tab-' + state.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      var fresh = h('div', { class: 'view' + (entering ? ' enter' : '') }, SCREENS[state.tab](d));
      body.replaceChildren(fresh);
    }
    function go(next) {
      if (next === state.tab) { toTop(); return; }
      state.tab = next;
      draw(true); window.scrollTo(0, 0);
    }

    /* ---- Home ---- */
    function home(d) {
      var r = d.bottles.filter(function (x) { return !x.snoozed && (x.state === 'due' || x.state === 'late'); })[0], hi = first(m.name);
      var last = d.ledger.filter(function (e) { return e.kind === 'purchase'; }).sort(newest)[0];
      var offer = db.list('offers').filter(function (o) { return o.sentAt && (o.audience === 'all' || logic.TIERS.findIndex(function (t) { return t.name === o.audience; }) <= d.tier.index); }).sort(function (a, b) { return a.sentAt < b.sentAt ? 1 : -1; })[0];
      var soon = d.expiry && d.expiry.at - d.now.getTime() < 30 * 86400000;
      return [
        r && h('button', { type: 'button', class: 'nudge', onclick: function () { go('refill'); } },
          ui.bottle(r.product, 1 - r.used, true),
          h('span', {}, h('strong', {}, product[r.product].name), h('span', {}, r.daysLeft < 0 ? 'Probably finished' : r.daysLeft === 0 ? 'Finishes about today' : 'About ' + ui.days(r.daysLeft) + ' left')),
          ui.icon('next')),
        h('button', { type: 'button', class: 'strip', onclick: function () { go('league'); } }, ui.crest(d.tier.index, 64),
          h('span', {}, h('strong', {}, d.tier.name + ' league'), h('span', {}, d.tier.next ? ui.num(d.tier.left) + ' points to ' + d.tier.next : 'The highest league'), h('span', { class: 'line' }, h('i', { style: 'transform:scaleX(' + d.tier.progress.toFixed(3) + ')' }))), ui.icon('next')),
        h('section', {},
          h('h2', {}, 'It all arrives on WhatsApp'),
          h('p', { class: 'soft' }, 'No app and no password. ' + hi + ' taps a message to open this page.'),
          h('div', { class: 'chat' },
            last ? ui.bubble([h('b', {}, '+' + ui.num(last.coins) + ' points'), ' for your ' + ui.rupees(last.amountPaise) + ' bill, ' + hi + '. You have ' + ui.num(d.t.coins) + ' points now, worth ' + ui.rupees(logic.creditPaise(d.t.coins)) + '.'], '10:12')
              : ui.bubble([h('b', {}, 'Welcome, ' + hi + '.'), ' ' + R.welcome + ' points are waiting in your wallet, worth ' + ui.rupees(logic.creditPaise(R.welcome)) + '.'], '10:12'),
            r && ui.bubble(['Your ' + product[r.product].name.toLowerCase() + ' should finish around ' + ui.date(r.dueAt) + '. Refill on time and earn ', h('b', {}, '+' + R.refillBonus + ' points'), '.'], '10:14'),
            soon && ui.bubble([h('b', {}, ui.num(d.expiry.points) + ' points'), ' will expire on ' + ui.date(d.expiry.at) + '. Use them before then.'], '10:14'),
            offer && !(m.consent && !m.consent.whatsapp) && ui.bubble([h('b', {}, offer.title), h('br'), offer.detail], '10:15'))),
        history(d),
        h('section', {}, h('h2', {}, 'Your choices'),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'c-wa', checked: !m.consent || m.consent.whatsapp, onchange: function (e) {
            db.upsert('members', Object.assign({}, m, { consent: Object.assign({ v: 1, at: new Date().toISOString() }, m.consent, { whatsapp: e.target.checked }) })); current();
            ui.toast(e.target.checked ? 'Offers are on.' : 'No more offers. You still hear about your points.');
          } }), 'Send me offers on WhatsApp'),
          h('p', {}, h('a', { class: 'link', href: '#help' }, 'Help and terms'))),
        h('section', {}, h('h2', {}, 'See it as another member'),
          ui.seg([[1, 'Meera'], [2, 'Lakshmi'], [3, 'Riya, new']], state.who, function (n) {
            state.who = n; points._n = undefined; state.pick = 0; state.history = 5; current(); draw(true); window.scrollTo(0, 0);
          }, 'Demo member'))
      ];
    }
    function history(d) {
      var rows = d.ledger.slice().sort(newest).filter(function (e) { return state.filter === 'all' || (state.filter === 'in' ? e.coins > 0 : state.filter === 'gone' ? e.kind === 'expire' : e.coins < 0 && e.kind !== 'expire'); });
      var box = h('section', { class: 'history' },
        h('div', { class: 'head' }, h('h2', {}, 'History'),
          ui.seg([['all', 'All'], ['in', 'Earned'], ['out', 'Used'], ['gone', 'Expired']], state.filter, function (f) { state.filter = f; state.history = 5; box.replaceWith(history(d)); }, 'Filter history')),
        rows.length ? h('ul', { class: 'rows' }, rows.slice(0, state.history).map(function (e) {
          return h('li', {}, h('div', {}, h('p', {}, e.note || e.kind), h('p', { class: 'soft' }, ui.date(e.at) + (e.receiptId || e.order ? ' · ' + (e.receiptId || e.order) : ''))), h('span', { class: 'amt' + (e.coins < 0 ? ' out' : '') }, (e.coins < 0 ? '−' : '+') + ui.num(Math.abs(e.coins))));
        })) : h('p', { class: 'soft' }, state.filter === 'gone' ? 'Nothing has expired.' : state.filter === 'out' ? 'No points used yet.' : 'No points yet.'),
        rows.length > state.history && h('button', { type: 'button', class: 'link', onclick: function () { state.history += 15; box.replaceWith(history(d)); } }, 'Show older'));
      return box;
    }

    /* ---- League: the five stones, and where she stands among everyone ---- */
    function shown(x) { var p = x.name.split(' '); return x.id === m.id ? 'You' : x.hideName ? 'A member' : p[0] + (p[1] ? ' ' + p[1].charAt(0) + '.' : ''); }
    function league(d) {
      var all = db.list('members'), list = logic.board(all, logic.summarise(all, db.list('ledger')), 'earned'), me = list.filter(function (x) { return x.m.id === m.id; })[0];
      function row(x) {
        return h('li', { class: x === me ? 'me' : '' }, h('span', { class: 'rank' }, String(x.rank)), ui.crest(x.tier.index, 34), h('span', { class: 'who' }, h('b', {}, shown(x.m)), h('small', {}, x.tier.name)), h('span', { class: 'amt' }, ui.num(x.earned)));
      }
      return [
        h('section', { class: 'league-top' }, ui.crest(d.tier.index, 148), h('h1', {}, d.tier.name),
          h('p', {}, d.tier.next ? ui.num(d.tier.left) + ' points to ' + d.tier.next : 'The highest league. Thank you for being with us.'),
          d.tier.next && h('div', { class: 'line', role: 'progressbar', 'aria-label': 'Progress to ' + d.tier.next, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': Math.round(d.tier.progress * 100) }, h('i', { style: 'transform:scaleX(' + d.tier.progress.toFixed(3) + ')' }))),
        h('section', {}, h('ol', { class: 'stones' }, logic.TIERS.map(function (t, i) { return h('li', { class: i > d.tier.index ? 'later' : i === d.tier.index ? 'now' : '' }, ui.crest(i, 46), h('b', {}, t.name), h('small', {}, t.at ? ui.num(t.at) : 'Start')); })),
          h('p', { class: 'soft' }, 'Every point you earn counts. Using points never moves you down.')),
        h('section', {}, h('h2', {}, 'Leaderboard'), h('ol', { class: 'board' }, list.slice(0, 10).map(row), me.rank > 10 && h('li', { class: 'dots', 'aria-hidden': 'true' }, '···'), me.rank > 10 && row(me)),
          h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'c-name', checked: !m.hideName, onchange: function (e) {
            db.upsert('members', Object.assign({}, m, { hideName: !e.target.checked })); current(); ui.toast(e.target.checked ? 'Others see your first name.' : 'Others now see “A member”.');
          } }), 'Show my first name to other members'))
      ];
    }

    /* ---- Earn ---- */
    function earn(d) {
      var invite = people.inviteCode(m), link = location.href.split('#')[0] + '#rewards/' + invite, ref = logic.referrals(d.ledger), both = '+' + (R.referralReg + R.referralBuy);
      var seats = d.ledger.filter(function (e) { return e.ref === 'reg' && logic.friendState(d.ledger, e.of) !== 'back'; }).slice(-4).map(function (e) {
        var name = first(e.note), shopped = logic.friendState(d.ledger, e.of) === 'shopped';
        return h('li', { class: shopped ? 'on' : '' }, h('span', { 'aria-hidden': 'true' }, shopped ? ui.icon('check') : name.slice(0, 1)), h('b', {}, name), h('small', {}, shopped ? both : 'Joined, +' + R.referralReg));
      });
      while (seats.length < 3) seats.push(h('li', { class: 'free' }, h('span', { 'aria-hidden': 'true' }, ui.icon('plus')), h('b', {}, 'A friend'), h('small', {}, both)));
      return [
        h('h1', {}, 'Earn points'),
        P.act('game').on !== false && scratch(d),
        h('section', { class: 'refer' },
          h('h2', {}, 'Bring a friend'),
          h('p', { class: 'soft' }, R.referralReg + ' points when she joins, ' + R.referralBuy + ' more when she first shops above ' + ui.rupees(R.referralMinPaise) + '.'),
          h('ul', { class: 'seats' }, seats),
          ref.next && h('p', {}, h('b', {}, ref.next.left + ' more'), (ref.next.left === 1 ? ' friend who shops brings' : ' friends who shop bring') + ' a bonus of ', h('b', {}, ui.num(ref.next.bonus) + ' points'), '.'),
          h('div', { class: 'acts' },
            h('a', { class: 'btn', href: ui.wa('Join MS Rewards with my link and start with ' + R.welcome + ' points: ' + link + ' (Demo message)'), target: '_blank', rel: 'noopener' }, 'Share on WhatsApp'),
            h('button', { type: 'button', class: 'btn quiet', onclick: function () {
              function plain() { ui.toast('Your code is ' + invite + '.'); }
              if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { ui.toast('Your link is copied.'); }, plain); else plain();
            } }, 'Copy my link')),
          h('p', { class: 'soft' }, 'Or she can say your code: ', h('b', {}, invite)),
          h('details', { class: 'more' }, h('summary', {}, 'All friend bonuses'), h('ul', { class: 'pairs' }, logic.MILESTONES.map(function (x) { return h('li', {}, h('span', {}, x[0] + ' friends'), h('b', {}, '+' + ui.num(x[1]))); })))),
        GROUPS.map(function (g) {
          var list = d.acts.filter(function (a) { return a.group === g[0]; });
          return list.length > 0 && h('section', {}, h('h2', {}, g[1]), h('ul', { class: 'ways' }, list.map(function (a) { return way(a, d); })));
        })
      ];
    }
    /* One row. It opens in place. */
    function way(a, d) {
      var s = a.kind === 'auto' ? { state: 'auto' } : logic.earnState(a, d.ledger, d.claims, d.now), ask = s.state === 'clarify' && s.claim, open = s.state === 'open' || ask, last = d.claims.filter(function (c) { return c.act === a.slug && (c.status === 'rejected' || c.status === 'reversed'); }).pop();
      function send(ev) {
        ev.preventDefault();
        var f = ev.target.elements.proof, file = f && f.type === 'file' && f.files[0], v = f && f.type !== 'file' ? f.value.trim() : '', error = '';
        if (a.proof === 'link' && (v.length < 8 || v.indexOf('.') < 0)) error = 'Paste the full link, for example instagram.com/p/…';
        if (a.proof === 'text' && v.length < 15) error = 'Tell us a little more, at least a sentence.';
        if (a.proof === 'photo') {
          if (!file) error = 'Choose a photo first.';
          else if (file.type.indexOf('image/') !== 0) error = 'That file is not a photo.';
          else if (file.size > 5 * 1024 * 1024) error = 'Choose a photo under 5 MB.';
          else v = file.name;
        }
        if (!error && m.paused) error = 'Your account is paused. Please ask the salon.';
        if (!error && a.proof !== 'none' && a.proof !== 'text' && P.repeated(v, ask && ask.id)) error = 'This one was already sent. Please share something new.';
        if (error) { ev.target.querySelector('.error').textContent = error; return; }
        db.upsert('claims', Object.assign({}, ask, { memberId: m.id, act: a.slug, pts: a.pts, proof: v || 'Says she has joined', reuse: ev.target.elements.reuse ? ev.target.elements.reuse.checked : undefined, status: 'pending', note: '', at: new Date().toISOString() }));
        ui.toast('Sent. Your ' + a.pts + ' points arrive once the salon has checked it.');
        draw();
      }
      return h('li', { 'data-way': a.slug }, h('details', { name: 'way' },
        h('summary', {}, h('span', {}, a.title), STATE_TEXT[s.state] && h('small', {}, STATE_TEXT[s.state]), h('b', {}, typeof a.pts === 'number' ? '+' + a.pts : a.pts)),
        h('div', { class: 'way-in' }, h('p', { class: 'soft' }, a.how + (a.end ? ' Open until ' + ui.date(a.end) + '.' : a.limit && a.per === 'month' ? ' Up to ' + a.limit + ' a month.' : '')),
          ask && h('p', { class: 'note' }, 'The salon asks: ' + ask.note), !ask && last && h('p', { class: 'note' }, 'Last time: ' + last.note),
          open && a.form && profile(a),
          open && a.kind === 'instant' && !a.form && h('button', { type: 'button', class: 'btn', onclick: function () {
            add({ kind: 'earn', act: a.slug, coins: a.pts, note: a.title }); ui.toast(a.pts + ' points added.'); draw();
          } }, 'Add ' + a.pts + ' points'),
          open && a.kind === 'review' && h('form', { onsubmit: send, novalidate: true }, proof(a),
            (a.proof === 'photo' || a.proof === 'link') && h('label', { class: 'tick' }, h('input', { type: 'checkbox', name: 'reuse' }), 'The salon may share this too (your choice)'),
            h('button', { type: 'submit', class: 'btn' }, a.proof === 'none' ? 'I have joined' : 'Send for checking'), h('p', { class: 'error', role: 'alert' })))));
    }
    function proof(a) {
      var id = 'proof-' + a.slug.replace(':', '-');
      if (a.proof === 'photo') return [h('label', { for: id }, 'Your photo (in this demo it stays on your phone)'), h('input', { id: id, name: 'proof', type: 'file', accept: 'image/*' })];
      if (a.proof === 'text') return [h('label', { for: id }, 'Your words'), h('textarea', { id: id, name: 'proof', rows: 3, placeholder: 'It softened my ends after two washes.' })];
      if (a.proof === 'link') return [h('label', { for: id }, 'Link'), h('input', { id: id, name: 'proof', autocomplete: 'off', inputmode: 'url', placeholder: 'instagram.com/p/…' })];
      return null;
    }
    function profile(a) {
      function pick(id, label, list, optional) { return [h('label', { for: id }, label), h('select', { id: id, name: id }, h('option', { value: '' }, optional ? 'Skip' : 'Choose'), list.map(function (x, i) { return h('option', { value: optional ? i + 1 : x }, x); }))]; }
      return h('form', { novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        var f = ev.target.elements;
        if (!f['b-skin'].value || !f['b-hair'].value || !f['b-care'].value) { ev.target.querySelector('.error').textContent = 'Please choose all three.'; return; }
        db.upsert('members', Object.assign({}, m, { profile: { skin: f['b-skin'].value, hair: f['b-hair'].value, care: f['b-care'].value }, birthMonth: +f['b-month'].value || undefined })); current();
        add({ kind: 'earn', act: a.slug, coins: a.pts, note: a.title }); P.daily(); ui.toast(a.pts + ' points added.'); draw();
      } }, pick('b-skin', 'Your skin', ['Dry', 'Oily', 'Mixed', 'Normal']), pick('b-hair', 'Your hair', ['Straight', 'Wavy', 'Curly', 'Coily']), pick('b-care', 'What you want help with', ['Dryness', 'Dullness', 'Hair fall', 'Frizz']),
        pick('b-month', 'Birthday month, for a gift (not needed)', ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], true),
        h('button', { type: 'submit', class: 'btn' }, 'Save, get ' + a.pts), h('p', { class: 'error', role: 'alert' }));
    }
    /* One scratch card a day. The day's points are fixed, so a refresh cannot change them. */
    function scratch(d) {
      var day = logic.dayKey(d.now), prize = logic.dailyPrize(m.id, day), LATER = 'Come back tomorrow for the next one.';
      var played = d.ledger.some(function (e) { return e.act === 'game' && logic.dayKey(new Date(e.at)) === day; }), won = played;
      var foil = h('canvas', { class: 'foil', 'aria-hidden': 'true' }), hint = h('span', { class: 'hint', 'aria-hidden': 'true' }, 'Scratch here');
      var reveal = h('button', { type: 'button', class: 'link', onclick: win }, 'Open without scratching');
      var text = h('p', { class: 'soft' }, played ? LATER : 'One card a day. Rub the gold with your finger.');
      var card = h('div', { class: 'scratch' + (played ? ' won' : '') }, h('p', {}, h('b', {}, '+' + prize), ' points'), !played && [foil, hint]);
      function win() {
        if (won) return;
        won = true; card.classList.add('won'); reveal.remove(); text.textContent = LATER;
        add({ kind: 'earn', act: 'game', coins: prize, note: 'Daily scratch card' });
        balance(points._n + prize);
        ui.toast(prize + ' points added.');
      }
      /* The gold you see first is plain CSS. The canvas is painted on the first touch, so opening this screen stays quick. */
      var x, w, H, seen = {}, n = 0, prev;
      function gild() {
        w = foil.width = foil.clientWidth * 2; H = foil.height = foil.clientHeight * 2; x = foil.getContext('2d');
        var g = x.createLinearGradient(0, 0, w, H);
        ['#B98A3C', '#EBCF93', '#C99C4E', '#F1DDAE', '#B98A3C'].forEach(function (c, i) { g.addColorStop(i / 4, c); });
        x.fillStyle = g; x.fillRect(0, 0, w, H);
        x.globalCompositeOperation = 'destination-out'; x.lineWidth = 68; x.lineCap = x.lineJoin = 'round';
        foil.classList.add('on'); hint.remove();
      }
      function rub(ev) {
        var b = foil.getBoundingClientRect(), px = (ev.clientX - b.left) * 2, py = (ev.clientY - b.top) * 2;
        prev = prev || [px, py];
        x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(px + 0.1, py); x.stroke(); prev = [px, py];
        var k = Math.floor(px / w * 8) + ':' + Math.floor(py / H * 3);
        if (!seen[k]) { seen[k] = 1; if (++n >= 9) win(); }
      }
      foil.addEventListener('pointerdown', function (ev) {
        if (!x) gild();
        try { foil.setPointerCapture(ev.pointerId); } catch (e) { /* a finger that already lifted */ }
        prev = null; rub(ev);
      });
      foil.addEventListener('pointermove', function (ev) { if (x && ev.buttons) rub(ev); });
      return h('section', { class: 'daily' }, card, h('div', {}, h('h2', {}, 'Today’s scratch card'), text, !played && reveal));
    }

    /* ---- Redeem ---- */
    function redeem(d) {
      var live = db.query('vouchers', function (v) { return v.memberId === m.id && v.status === 'reserved'; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })[0];
      var pay = h('output', { class: 'pay', for: 'bill use' }), off = h('p', { class: 'off' }), why = h('p', { class: 'soft' }), max = 0;
      var range = h('input', { id: 'use', type: 'range', min: R.minRedeem, step: 10, 'aria-label': 'Points to use', oninput: function () { state.pick = +range.value; show(); } });
      var low = h('span', {}, String(R.minRedeem)), high = h('span', {});
      var slide = h('div', { class: 'slide' }, range, h('div', { class: 'ends' }, low, high));
      var make = h('button', { type: 'button', class: 'btn wide', onclick: create }, 'Get my reward code');
      var bill = h('input', { id: 'bill', inputmode: 'numeric', autocomplete: 'off', value: ui.num(state.bill),
        oninput: function () { state.bill = Math.min(1000000, +bill.value.replace(/\D/g, '') || 0); state.pick = 0; limits(); },
        onblur: function () { bill.value = ui.num(state.bill); } });
      function limits() {
        max = Math.floor(logic.maxRedeem(d.t.coins, state.bill * 100) / 10) * 10;
        slide.hidden = make.hidden = off.hidden = !max;
        if (max) {
          range.max = max;
          if (!state.pick || state.pick > max) state.pick = max;
          range.value = state.pick; range.disabled = max === R.minRedeem;
          high.textContent = ui.num(max) + ' points';
        }
        why.textContent = max ? 'Points can cover up to ' + R.maxRedeemPct + '% of a bill.' : d.t.coins < R.minRedeem ? 'You need at least ' + R.minRedeem + ' points. You have ' + ui.num(d.t.coins) + '.'
          : 'Points start working on bills of ' + ui.rupees(Math.ceil(R.minRedeem * R.paisePerPoint / R.maxRedeemPct) * 100) + ' and above.';
        show();
      }
      function show() {
        var c = max ? logic.creditPaise(state.pick) : 0;
        pay.textContent = ui.rupees(state.bill * 100 - c);
        off.textContent = ui.rupees(c) + ' off with ' + ui.num(state.pick) + ' points';
        if (max) range.style.setProperty('--at', (max === R.minRedeem ? 100 : (state.pick - R.minRedeem) / (max - R.minRedeem) * 100) + '%');
      }
      function create() {
        if (m.paused) { ui.toast('Your account is paused. Please ask the salon.'); return; }
        var credit = logic.creditPaise(state.pick), at = new Date(), code;
        do { code = 'MSR-' + ulid().slice(-5); } while (db.get('vouchers', code));
        db.upsert('vouchers', { id: code, memberId: m.id, points: state.pick, creditPaise: credit, billPaise: state.bill * 100, createdAt: at.toISOString(), expiresAt: new Date(at.getTime() + 30 * 60000).toISOString(), status: 'reserved' });
        add({ kind: 'redeem', coins: -state.pick, receiptId: code, voucher: code, note: ui.rupees(credit) + ' off with code ' + code, at: at.toISOString() });
        state.pick = 0; draw(); toTop();
        ui.toast('Your code ' + code + ' is ready.');
      }
      limits();
      return [
        h('h1', {}, 'Use your points'),
        live && ticket(live),
        h('section', { class: 'calc' },
          h('label', { for: 'bill' }, 'If your bill is'),
          h('div', { class: 'big-in' }, h('span', { 'aria-hidden': 'true' }, '₹'), bill),
          h('p', { class: 'pay-line' }, h('span', {}, 'You pay'), pay),
          off, slide, why, make),
        h('section', {}, h('h2', {}, 'What points are worth'),
          h('ul', { class: 'pairs' }, logic.LADDER.map(function (x) { return h('li', { class: x <= d.t.coins ? 'have' : '' }, h('span', {}, ui.num(x) + ' points'), h('b', {}, ui.rupees(logic.creditPaise(x)))); })),
          h('p', { class: 'soft' }, 'Points last ' + R.expiryDays + ' days and are not paid out as cash.'))
      ];
    }
    function ticket(v) {
      var left = h('b', {});
      function tick() {
        var s = Math.max(0, Math.round((Date.parse(v.expiresAt) - Date.now()) / 1000));
        left.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        return s;
      }
      tick();
      clock = setInterval(function () { if (!left.isConnected) clearInterval(clock); else if (!tick()) draw(); }, 1000);
      return h('section', { class: 'ticket', 'aria-label': 'Your reward code' },
        h('p', { class: 'ticket-off' }, ui.rupees(v.creditPaise) + ' off'),
        h('p', { class: 'code' }, v.id),
        h('p', {}, 'Show it at the salon within ', left, '. If you don’t use it, your points come back.'));
    }

    /* ---- Refill: how long a bottle lasts HER ---- */
    function refill(d) {
      if (!d.bottles.length) return [h('h1', {}, 'Your bottles'), h('section', { class: 'none' }, ui.bottle('shampoo', 1, true),
        h('p', {}, 'Take a bottle home and it appears here. After your second one, we know how long it lasts you.'))];
      return [h('h1', {}, 'Your bottles'), h('div', { class: 'shelf' }, d.bottles.map(function (r) {
        var p = product[r.product], n = Math.abs(r.daysLeft), bonus = r.daysLeft <= R.refillWindow[1] && r.daysLeft >= R.refillWindow[0];
        return h('article', { class: 'item' + (r.state === 'ok' ? '' : ' low'), 'data-bottle': r.product }, ui.bottle(r.product, 1 - r.used),
          h('div', {},
            h('h2', {}, p.name),
            h('p', { class: 'left' }, h('b', {}, String(n)), ' ' + (n === 1 ? 'day' : 'days') + (r.daysLeft < 0 ? ' past empty' : ' left')),
            h('p', { class: 'soft' }, r.basis === 'estimate' ? 'Most people finish it in ' + r.gapDays + ' days. Your next refill teaches us your pace.' : 'It lasts you about ' + r.gapDays + ' days. Most people take ' + p.days + '.'),
            r.snoozed ? h('p', {}, 'We will ask again in a week.') : h('div', { class: 'acts' },
              h('a', { class: 'btn', href: ui.wa('Hello, I would like to refill my ' + p.name + ' (' + p.size + '). (Demo message)'), target: '_blank', rel: 'noopener' }, bonus ? 'Refill, earn +' + R.refillBonus : 'Refill'),
              r.state !== 'ok' && h('button', { type: 'button', class: 'btn quiet', onclick: function () {
                db.upsert('snoozes', { id: m.id + '|' + r.product, until: new Date(Date.now() + 7 * 86400000).toISOString() });
                ui.toast('We will ask again in a week.'); draw();
              } }, 'Still have some'))));
      }))];
    }

    draw(false);
    /* A phone's graphics chip is slow the first time it meets a new kind of drawing. So each other screen is drawn once,
       unseen, while she is still reading this one. After that every tab opens at full speed. */
    if (!warmed) {
      warmed = true;
      var next = TABS.map(function (x) { return x[0]; }).filter(function (x) { return x !== state.tab; });
      setTimeout(function warm() {
        var name = next.shift(), pick = state.pick;
        if (!name || !root.isConnected) return;
        var ghost = h('div', { class: 'ghost', inert: true, 'aria-hidden': 'true' }, h('div', { class: 'view' }, SCREENS[name](read())));
        ghost.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
        state.pick = pick;
        document.body.appendChild(ghost);
        setTimeout(function () { ghost.remove(); setTimeout(warm, 60); }, 360);
      }, 500);
    }
    return root;
  };
})();
